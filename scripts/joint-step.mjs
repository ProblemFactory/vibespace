// scripts/joint-step.mjs — THE JOINT STEP, ONE helper for the four suites whose roads follow ONE link inside an embedded page of
// ANOTHER SITE (the joint history step the Navigation API never shows): test-exit-slow-chrome (scripts/lib/exit-slow-world.mjs
// iframeRoad), test-exit-hop-chrome, test-exit-late-chrome and test-mobile-back-chrome (its G7 road). 主开发 r12016 / r12102, lane
// bl-tests-chrome.
// MEASURED (scripts/test-exit-forward-measure.mjs; the kit's runs 1d418d8ae-20261214114910-box, bfccfbd1f-20261214134908-box and
// 6a47bbbaa-20261214151456-box on Chrome 159.0.8154.58; the hub box's rows 3176 and 3177 on 154.0.8037.57): under the phone's device
// metrics (mobile, devicePixelRatio 2.75) Chrome 159 lays a frame of another site out at its box divided by the pixel ratio
// (380×220 → 138×80) while a press reaches the frame at the page's own point, so the suites' old press at 150,100 landed outside the
// frame's own size and followed nothing; 154 does not shrink the frame. A press inside BOTH the link and the frame's own size follows
// the link on both (159: the page's 62,44). A real phone is NOT MEASURED (no machine of ours is one).
// SO the helper appends the frame as the suites did, reads the frame's OWN size and its link's box FROM THE FRAME (its own target
// through the browser's /json; else an isolated world of the frame), presses with the SUITE'S OWN tapAt at the centre of their
// overlap, and reads the step's forming as a FACT: the tab's entries up by one and the frame off its link page. A step that did not
// form is the suite's red BY ITS OWN NAME — «THE JOINT STEP DID NOT FORM», the Chrome named (主开发 r12016) — never green, never a
// skip, never the product's red: each suite's jointRed carries that law.
// WHAT IT STARTS, AND HOW EACH IS ENDED BY THE HANDLE IT HOLDS: ONE WebSocket to the frame's own target (fc.ws), closed in its
// finally (its handshake and every message bounded at 5 s, each bound's timer cleared). No process, no server, no timer that outlives
// its own await. It presses nothing of its own: the press is the suite's tapAt (test-still-press counts the suites' own sites).
import WebSocket from 'ws';

/** The frame as the four suites placed it: fixed at the page's 0,0, 380×220, above everything. */
export const JOINT_FRAME_CSS = 'position:fixed;left:0;top:0;width:380px;height:220px;z-index:2147483647;border:0';
const LOOK = `(() => { const a = document.querySelector('a'), r = a ? a.getBoundingClientRect() : null; return { iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio, link: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null }; })()`;
const BOUND_MS = 5000;
/** r14403 (2): the joint step's waits are facts, each with its own bound (the frame's link read twice alike; the step formed) */
const POLL_MS = 100, LOOK_BOUND_MS = 10000, STEP_BOUND_MS = 6000;

const bounded = (p) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r({ error: { message: `no answer in ${BOUND_MS / 1000} s` } }), BOUND_MS); })]).finally(() => clearTimeout(t)); };

/** The frame's own target in the browser's /json (a frame of another site stands as one on 154 and 159 alike), or null. */
const frameTarget = (cdpPort, linkUrl) => fetch(`http://127.0.0.1:${cdpPort}/json`).then((r) => r.json())
  .then((l) => l.find((t) => t.type === 'iframe' && String(t.url) === linkUrl) || null).catch(() => null);

/** ONE WebSocket to the frame's own target: { ws, send } once open, { ws, error } if it never opens. */
const frameClient = (url) => new Promise((res) => {
  const ws = new WebSocket(url, { maxPayload: 16 * 1024 * 1024, handshakeTimeout: BOUND_MS }), pend = new Map(); let n = 0;
  ws.on('message', (d) => { let m = null; try { m = JSON.parse(d); } catch { return; } if (m && m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  ws.once('open', () => res({ ws, send: (method, params = {}) => bounded(new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); })) }));
  ws.on('error', (e) => res({ ws, error: String((e && e.message) || e) }));   // held for the socket's life: a late error is never unhandled
});

/** The frame's own numbers, read FROM THE FRAME: through its own target, else an isolated world of it in the page's process. */
async function frameLook({ cdp, cdpPort, linkUrl }) {
  const ft = await frameTarget(cdpPort, linkUrl);
  if (ft && ft.webSocketDebuggerUrl) {
    const fc = await frameClient(ft.webSocketDebuggerUrl);
    try {
      if (!fc.send) return { own: true, error: fc.error };
      const m = await fc.send('Runtime.evaluate', { expression: LOOK, returnByValue: true });
      const v = m && m.result && m.result.result ? m.result.result.value : undefined;
      return v !== undefined ? { own: true, ...v } : { own: true, error: JSON.stringify((m && m.error) || m).slice(0, 160) };
    } finally { try { fc.ws.close(); } catch { } }
  }
  try {
    const child = ((await cdp('Page.getFrameTree')).frameTree.childFrames || []).map((c) => c.frame).find((f) => String(f.url) === linkUrl);
    if (!child) return { own: false, error: 'no frame on the link page in the page\'s frame tree' };
    const w = await cdp('Page.createIsolatedWorld', { frameId: child.id, worldName: 'joint-step' });
    const r = await cdp('Runtime.evaluate', { expression: LOOK, contextId: w.executionContextId, returnByValue: true });
    return r.result && r.result.value !== undefined ? { own: false, ...r.result.value } : { own: false, error: JSON.stringify(r.exceptionDetails || r).slice(0, 160) };
  } catch (e) { return { own: false, error: String((e && e.message) || e) }; }
}


// ── THE BOOT'S FACT (主开发 r14627 (a), round 367 / r14632): ONE copy for the same four suites — exit-slow-world's roads,
// test-exit-late-chrome, test-exit-hop-chrome and test-mobile-back-chrome import it, so no copy drifts from another. (Not
// exit-slow-world.mjs: importing that module builds its whole world — a worktree, a hub, an aux server, a watchdog.)
// All four PLACE the autosave gate after this fact (bootPlaced, below; it opens by itself 5 s after the restore, src/lib/layout.js
// loadAutoSave); the boots whose claim is an absence wait the gate first (mobile-back's afterBootWhole, exit-slow-world's afterBoot). The fixed sleep that followed the gate (900 ms in afterBoot, 1200 ms
// in mobile-back's boot()) is THIS: the facts below hold and read the SAME twice, a turn of the page apart (one read, a frame — requestAnimationFrame, 50 ms if none comes — then a
// task, then the rest of the millisecond waited out — the two performance.now stamps at least 1 ms apart BY CONSTRUCTION, never two
// reads inside one act; measured on the box (aeba03597-20261221132128-box): a frame and a task alone can pass in 0.3 ms). The old sleep
// is the CEILING: a ceiling reached prints ONE line (a fact that never comes true is otherwise unseen) and the road goes on as it did.
//  · restored — the restore ended (B-c87d's _bootRestoring, read as exactly false: a renamed field never holds). Behind the gate it
//    holds at once; before it (bootPlaced) it is the boot's own word that the restore is over.
//  · splash — the loading screen is out of the page (src/client.js fades it at app.ready and removes it 300 ms later): the one thing on
//    the page the gate's 5 s still changed after the restore (bootPlaced's table, below). Behind the gate it is long gone.
//  · sentinel — on a phone with the back guard on, history.state in back-guard.js isSentinel's shape: the guard's own arming
//    (installMobileBack, App's constructor, pushes it at once; a later push only when the setting turns on).
//  · home — the phone's first screen has run. THE ORDER IT LEANS ON: the inbox's first snapshot sets the loaded field and emits in
//    ONE task (src/lib/user-todos-actions.js setTodos: «loaded = true; emit('todos', todos)»), and bootHome's go() — show the page,
//    close the sidebar — runs inside that emit (src/lib/user-todos-panel.js bootHome: «model.on('todos', () => { off(); go(); })»,
//    or at once when the snapshot came first). A deep link (a query in the address) skips it.
//  · still — no animation running on the sidebar or the main wrapper: the close that go() starts SLIDES (public/style.css .sidebar —
//    «transition: transform 0.2s ease», its .open «transform: translateX(0)»; #main-wrapper's «transition: margin-left 0.2s ease»,
//    held at margin 0 on a phone by the compact rule «#main-wrapper { margin-left: 0 !important; }»), so the next tap waits it out
//    as the old sleep did (each element's OWN animations — a running spinner inside the list is not the sidebar moving).
//  · len · at · st — the history (its length, the entry, its state), equal in both reads: a late history write shows as a change.
//    (The service worker's control is not read: the client registers none — only published pages do — so it judged nothing.)
const BOOT_FACTS = `(() => { const a = window.app, phone = !!(a && a.isMobile), guard = phone && a.settings?.get?.('mobile.backGuard') !== false; const moving = (el) => !!el && el.getAnimations().some((x) => x.playState === 'running' || x.pending); return { restored: !!a && a.layoutManager?._bootRestoring === false, splash: !document.getElementById('loading-screen'), sentinel: !guard || !!(history.state && typeof history.state === 'object' && history.state.vs === 1), home: !phone || !!location.search || !!(a && a._inboxModel && a._inboxModel.loaded), still: !moving(a && a.sidebar && a.sidebar.el) && !moving(document.getElementById('main-wrapper')), len: history.length, at: globalThis.navigation?.currentEntry?.index ?? null, st: JSON.stringify(history.state), loc: location.pathname + location.search }; })()`;
/** The boot's fact (above), the suite's old sleep its ceiling → true when settled, false when the ceiling was reached (its line printed). */
export async function bootSettled({ evalJs, sleep, ceiling, where, log = console.log, now = Date.now }) {   // `now` injectable (r14973: the shared loader's fake-page legs run on an injected clock; every suite's call keeps Date.now)
  const t0 = now(); let last = null;
  while (now() - t0 < ceiling) {
    last = await evalJs(`(async () => { const read = () => ${BOOT_FACTS}; const a = read(), t1 = performance.now(); await new Promise((res) => { let d = false; const go = () => { if (!d) { d = true; setTimeout(res, 0); } }; requestAnimationFrame(go); setTimeout(go, 50); }); while (performance.now() - t1 < 1) await new Promise((res) => setTimeout(res, 1)); const b = read(); return { a, b, gap: Math.round((performance.now() - t1) * 10) / 10 }; })()`).catch((e) => ({ error: String((e && e.message) || e) }));
    if (last && last.a && last.gap >= 1 && last.a.restored && last.a.splash && last.a.sentinel && last.a.home && last.a.still && JSON.stringify(last.a) === JSON.stringify(last.b)) return true;
    await sleep(50);
  }
  log(`  · after a boot (${where}): its facts did not settle within the ${ceiling} ms ceiling — ${JSON.stringify(last).replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?/g, '<addr>')}`);   // a page error's words never print an address
  return false;
}

// ── THE GATE PLACED (主开发 r15086): the app holds its AUTOSAVE back for 5 s after a restore (GATE_LINE, src/lib/layout.js
// loadAutoSave: _restoring and _booting go false in one timer) and the exit suites waited it out at each of a road's two boots. What else
// reads the two flags: another client's record (deferred), a desktop switch, a window's open over the sidebar, a window's close — and
// these roads have one page, one desktop and open or close no window, so none of it runs. bootPlaced() waits the boot's OWN fact instead (above: read twice, a turn apart) and then
// does what that timer does. THREE LAWS:
//  1. the flags go only AFTER the fact; a boot that does not reach it inside the OLD time (the timer's 5 s and the 900 ms that
//     followed it) is RED BY NAME — it throws, never goes on as the ceiling did.
//  2. it reads both flags as TRUE first. A flag that is not there, or stands open before the app's own timer can have run (GATE_MS from
//     the page's start), is refused by name: a renamed field is a red, never a silent no-cut. A gate the app's own timer opened first
//     (a boot slower than 5 s) is said in one line and the road goes on: the old wait's own end.
//  3. scripts/test-desktop-record-pins.mjs §9 holds GATE_LINE, GATE_FLAGS and GATE_MS to layout.js's own text.
// The app's timer still fires later and sets both false again (nothing raises them meanwhile: one page, no record of another client).
// WHAT THE 5 s COVERED, READ ON THE PAGE'S OWN CLOCK (the never-lined probe dbg-exit-boot-five, run 1c1c2dfe0-20261222022845-box: this
// world's hub and phone, both boots of a road, the back/forward cache off and on; ms from the restore's settled read): the splash
// removed at about 290 — IN THE FACT above. NOT WAITED, because none of them changed an element, the history, the focus, a toast or a
// storage key in any of the four boots, and no judge counts what they ask: three body classes set again from the settings (about 450),
// parked telemetry looked for (1300), the Stage's stray windows looked for (1570; these hubs have no window), the GPU's name read (2300),
// the session list asked again (3550, then every 5 s, during a road as ever), the hub's own model-list and channel words. NO layout save
// left the page, the gate waited or placed; one that did would be a socket frame (layout-sync), or at the leave a POST of it — never a
// Document request (what the Fetch domain holds and counts), a main-frame load, a visit of the other site or an incident.
// A BOOT THAT RESTORES WINDOWS (test-mobile-back-chrome; `chains`): one more act of the restore is a fact of its own — the CHAIN STEP
// (layout.js restoreState re-forms the record's tab groups, then settles `restoreChainsQueued`: in the turn the windows are laid since row
// B-b8f0, a second behind it before). An autosave before it could write the windows without their groups, so the helper waits that promise, inside
// the same old time, and reads the boot's fact again after it. Windows on show and no promise there = refused by name (law 2). The same
// probe, before row B-b8f0, over that suite's 47 boots (dbg-mobile-back-boots, run c81d24e56-20261222024459-box): the step at 615 to 667 ms after the fact;
// then only what is not waited — a redraw asked of each restored window's TERMINAL at 2 s (these are file windows, they have none), the
// session poll with its redraw of the phone's bar (1.8 to 3.2 s, then every 5 s, in a road as ever), parked telemetry (2.1 s). The
// windows, the sidebar and the focus read the same before and after the old wait in all 47.
export const GATE_LINE = 'setTimeout(() => { this._restoring = false; this._booting = false; }, 5000);';
export const GATE_FLAGS = ['_restoring', '_booting'];
export const GATE_MS = 5000;
/** In the page: both flags read true → set false, { placed }; both false once the app's own timer can have run → { opened }; else { refused }. */
export const GATE_PLACE = `(() => { const m = window.app && window.app.layoutManager, names = ${JSON.stringify(GATE_FLAGS)}, was = names.map((k) => (m ? m[k] : undefined)), at = Math.round(performance.now());
  const read = names.map((k, i) => k + ' ' + String(was[i])).join(', ');
  if (was.some((v) => typeof v !== 'boolean')) return { refused: 'a flag of the gate is not there', read, at };
  if (was.every((v) => v === false) && at >= ${GATE_MS}) return { opened: true, read, at };
  if (!was.every((v) => v === true)) return { refused: 'the gate does not stand closed', read, at };
  for (const k of names) m[k] = false;
  return names.every((k) => m[k] === false) ? { placed: true, read, at } : { refused: 'a flag of the gate did not take its value', read, at }; })()`;
/** In the page: the restore's chain step waited, at most `ms` → { done } / { none } (no window restored) / { open } (the gate stands open: nothing to wait) / { late } / { refused }. */
export const chainStep = (ms) => `(async () => { const a = window.app, m = a && a.layoutManager, n = (a && a.wm && a.wm.windows && a.wm.windows.size) || 0;
  if (m && m._restoring === false) return { open: true };
  const p = m && m.restoreChainsQueued;
  if (!p || typeof p.then !== 'function') return n ? { refused: n + ' window(s) on show and no restoreChainsQueued' } : { none: true };
  return Promise.race([p.then(() => ({ done: true })), new Promise((r) => setTimeout(() => r({ late: true }), ${ms}))]); })()`;
/** After a boot: its own fact inside the old wait's time (`chains`: the restore's chain step too, the fact read again after it), then the
 *  autosave gate placed (the laws above). Throws by name. */
export async function bootPlaced({ evalJs, sleep, where, ceiling = GATE_MS + 900, chains = false, log = console.log }) {
  const t0 = Date.now(), left = () => Math.max(0, ceiling - (Date.now() - t0)), fact = () => bootSettled({ evalJs, sleep, ceiling: left(), where, log });
  let ok = await fact();
  if (ok && chains) {
    const c = await evalJs(chainStep(left()));
    if (!c || c.refused || c.late) throw new Error(`THE RESTORE'S CHAIN STEP WAS NOT READ (${where}): ${!c ? 'no answer from the page' : c.late ? `not inside the ${ceiling} ms the old wait took` : c.refused} (src/lib/layout.js restoreState)`);
    if (c.done) ok = await fact();
  }
  if (!ok) throw new Error(`THE BOOT'S FACT WAS NOT REACHED (${where}): not inside the ${ceiling} ms the old wait took — the facts it read last stand in the line above`);
  const g = await evalJs(GATE_PLACE);
  if (g && g.opened) { log(`  · after a boot (${where}): the app's own timer had opened the autosave gate (${g.read}, ${g.at} ms from the page's start) — nothing was placed`); return g; }
  if (!g || g.placed !== true) throw new Error(`THE AUTOSAVE GATE WAS NOT PLACED (${where}): ${g ? `${g.refused} — read ${g.read} at ${g.at} ms from the page's start` : 'no answer from the page'} (src/lib/layout.js loadAutoSave, its 5 s timer)`);
  return g;
}

/** THE JUDGED FACTS, ONE ROAD A LINE AND WHOLE (主开发 r15086 must 3): what a road's judgment reads, printed for every road of both rule
 *  sets on every run, so two runs compare road by road (the suites' own table lines are cut at a length: their last roads never
 *  printed). `sets` = [[words, { road: result }], …]; the joint step stands as its forming, the kept intent as its hop, ⑦'s probe is out
 *  (it has its own line); `names` = [[address, word], …] stand in for the two sites' addresses. No judge reads it. */
export function factsLines(half, sets, names = []) {
  const plain = (s) => names.reduce((t, [a, w]) => t.split(a).join(w), s);
  const intentOf = (v) => { try { const i = JSON.parse(v); return i && typeof i === 'object' ? { hop: i.hop, to: i.to } : v; } catch { return v; } };
  return sets.flatMap(([words, X]) => Object.entries(X || {}).map(([road, x]) => {
    if (!x || typeof x !== 'object') return `  · FACTS ${half} ${words} ${road}: ${JSON.stringify(x)}`;
    const { probe, joint, ...f } = x;
    if (joint) f.joint = joint.formed;
    if (typeof f.intent === 'string') f.intent = intentOf(f.intent);
    return plain(`  · FACTS ${half} ${words} ${road}: ${JSON.stringify(f)}`);
  }));
}

/** The point inside BOTH the link and the frame's own size (the centre of their overlap), or null. The frame stands at the page's
 *  0,0 and hears the page's point unchanged, so the frame's point is the page's. */
export function jointPoint(look) {
  const k = look && look.link;
  if (!k || !(look.iw > 0) || !(look.ih > 0)) return null;
  const x0 = Math.max(k.x, 0), x1 = Math.min(k.x + k.w, look.iw), y0 = Math.max(k.y, 0), y1 = Math.min(k.y + k.h, look.ih);
  return x1 > x0 && y1 > y0 ? [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)] : null;
}

/** THE JOINT STEP, in the page the suite stands on: the frame appended, read, pressed, and its forming read as a fact.
 *  Returns { formed, chrome, point, frame, entries: [before, after], on, words }. */
export async function jointStep({ cdp, evalJs, tapAt, sleep, cdpPort, linkUrl }) {
  const chrome = await cdp('Browser.getVersion').then((v) => (v && v.product) || '?').catch(() => '?');
  const e0 = (await cdp('Page.getNavigationHistory')).entries.length;
  await evalJs(`(() => { const f = document.createElement('iframe'); f.src = ${JSON.stringify(linkUrl)}; f.style.cssText = ${JSON.stringify(JOINT_FRAME_CSS)}; document.body.appendChild(f); return true; })()`);
  // 主开发 r14403 (2), a speed unit of the heavy tier: the two fixed waits (1.5 s, then 1.2 s) are the facts they stood for, each
  // asked again every POLL_MS up to its own bound — the frame's own link read the same twice in a row (its layout settled: Chrome 159
  // lays it out at its box ÷ the pixel ratio), then, after the press, the tab's entries up by one with the frame off its link page.
  // A bound that runs out reads as before: no point, or the step not formed — the suite's red by its own name
  const t0 = Date.now();
  let frame = null, seen = null;
  for (;;) {
    frame = await frameLook({ cdp, cdpPort, linkUrl });
    const p = jointPoint(frame), key = p ? JSON.stringify([frame.iw, frame.ih, frame.link]) : null;
    if (key && key === seen) break;
    seen = key;
    if (Date.now() - t0 >= LOOK_BOUND_MS) break;
    await sleep(POLL_MS);
  }
  const point = jointPoint(frame), lookMs = Date.now() - t0;
  if (point) await tapAt(point[0], point[1]);
  const t1 = Date.now();
  let e1 = e0, left = null;
  for (;;) {
    e1 = (await cdp('Page.getNavigationHistory')).entries.length;
    left = frame.own ? !(await frameTarget(cdpPort, linkUrl)) : null;   // the frame's own target no longer on its link page
    if (!point || (e1 === e0 + 1 && left !== false) || Date.now() - t1 >= STEP_BOUND_MS) break;
    await sleep(POLL_MS);
  }
  const stepMs = Date.now() - t1;
  const formed = !!point && e1 === e0 + 1 && left !== false;
  const size = frame.error ? `the frame not read (${frame.error})` : `the frame's own ${frame.iw}×${frame.ih} at devicePixelRatio ${frame.dpr}, its link ${frame.link ? `at ${frame.link.x},${frame.link.y} ${frame.link.w}×${frame.link.h}` : 'none'}`;
  const words = `${size}; ${point ? `pressed at ${point[0]},${point[1]}` : 'NOT PRESSED (no point inside both the link and the frame\'s own size)'}; the tab's entries ${e0} → ${e1}${left === null ? '' : left ? ', the frame off its link page' : ', the frame STILL on its link page'}`;
  return { formed, chrome, point, frame, entries: [e0, e1], on: left, words, ms: { look: lookMs, step: stepMs } };
}
