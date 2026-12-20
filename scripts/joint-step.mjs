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
