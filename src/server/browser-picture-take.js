'use strict';
/**
 * row B-98ea unit 2d, C3 + its follow (ORCH; 主开发 r9077 / r9191 (3), (6), (7); r9750) — THE CAPTURE ON THE HOLDER's SCOPED ROAD.
 * THE LAW (the aim, not the claim): nothing typed leaves the machine in a picture; where a cover cannot be proven for the state at the
 * capture, NOT TAKEN by name. WHAT THE COVER DOES: every form field's box is covered; what a page draws outside its fields is the page's.
 *
 * ONE picture of a linked holder's current tab, over ONE CDP socket on the url the keeper hands — the lease's SCOPE grant (cdp-mediator:
 * its tabs only), never the browser's own endpoint (the keeper's pictureForLease refuses a url equal to it):
 *   · attach (flatten) to the holder's tab; the Page domain and the auto-attach of its frames on that session (the browser's own frame
 *     and target events); one isolated world of its own on the top frame;
 *   · THE BRACKET (r9191 (3)): read 1 (the PURE read in that world — frames of every kind by their elements — + the frame tree's
 *     children + the pierced document's closed shadow roots and frame owners) → readVerdict; the layout metrics and
 *     Page.captureScreenshot (png, fromSurface, captureBeyondViewport false) → the header's size BEFORE any decode → the ratio; read 2,
 *     JUDGED as read 1 is (r9750 (a)), and the two reads agree (bracketVerdict: a field's kind or type too); 5 s whole, 800 ms a read.
 *     A FRAME THAT CAME OR WENT inside the bracket is witnessed by the BROWSER's OWN WORD (r9750 — F3: a second read cannot see one of
 *     another site): a frame or target event on the session from read 1's start to read 2's end, or a bracket that moved ⇒ taken again
 *     ONCE, then NOT TAKEN (frame / moved);
 *   · THE INPUT STATE READ AFTER THE CAPTURE (2c's premise): a takeover inside the bracket answers browser_interrupted, never a picture;
 *   · THE COVER on the bytes, off the loop (browser-picture-cover.js: one worker) — the boxes of BOTH reads, each padded by boxSlackPx;
 *   · ONE PICTURE AT A TIME HUB-WIDE (r9191 (6)): a second ask while one stands answers picture_busy (the keeper holds one taker).
 * THE LOOP (r9750 (d)): the socket's work — every pierced document and the capture's base64, parsed — runs in ONE worker a picture
 * (browser-picture-take-worker.js, its heap bound PICTURE_BOUNDS.workerHeapMb.take); the hub's loop receives the PNG's bytes and the
 * boxes only. A suite that hands its own stand-in socket runs the same bracket in process (a socket class cannot cross into a worker).
 * The capture claims its frame for every live watch of the tab (browser-viewport.js noteCapture, B-4de8), from the worker by message.
 * UNIT 2e (主开发 r10255, r10301 (2), r10432, r10433): A PICTURE OF ONE PART — the ref's spec (role, name, nth: the holder's snapshot as the
 * owning side noted it) resolved ON THIS SESSION by the fill's own lookup (browser-login-fill.js resolveRefOnSession: a name, never the
 * generic role; the top frame only) and READ BACK on it (readBackRef: its own role and name) before the bracket; its box model read in
 * BOTH reads (partVerdict: a field's box or inside one ⇒ field, by THE ONE TABLE the cover reads; outside the visible window ⇒ outside;
 * moved between the reads ⇒ once more, then NOT TAKEN); the page's whole law judged first, unchanged; cover first, then the crop.
 * → {ok:true, png, width, height, ratio, painted} | {ok:false, code, why?}; never throws.
 */
const path = require('path');
const P = require('../browser-peer-picture.js');
const PNG = require('../browser-peer-png.js');

const WORLD = 'vibespace-picture';
const SETUP_MS = 3000;   // the attach, the domains, the frame tree and the world, before the bracket's clock starts
/** the capture's base64 and its JSON; past it the socket closes (ws: 1009) ⇒ picture_too_large, never a decode */
const MAX_PAYLOAD = Math.ceil((P.PICTURE_BOUNDS.maxPngBytes * 4) / 3) + 1048576;
const ATTEMPTS = 2;      // a bracket that moved, or a frame the browser said came or went: once more, then NOT TAKEN
/** the browser's own word that a frame came, went or navigated (r9750): its frame events and its target events on the taker's session */
const FRAME_EVENTS = Object.freeze(['Page.frameAttached', 'Page.frameDetached', 'Target.attachedToTarget', 'Target.detachedFromTarget']);
/** a frame's event, never a worker's: the auto-attach also attaches a page's workers (dedicated, shared, service) and its worklets —
 *  those are no frames (r9834: a page with no frame is never refused as one) */
const notWorker = (m) => !/worker|worklet/i.test(String((m.params && m.params.targetInfo && m.params.targetInfo.type) || ''));
const frameEventOf = (m) => (FRAME_EVENTS.includes(m.method) && (m.method !== 'Target.attachedToTarget' || notWorker(m))) || (m.method === 'Page.frameNavigated' && !!(m.params && m.params.frame && m.params.frame.parentId));

const no = (code, why = null) => (why ? { ok: false, code, why } : { ok: false, code });
const unreadable = (why) => no('picture_unreadable', why);

/** ONE CDP socket on a browser endpoint: calls by id, each bounded; a message past MAX_PAYLOAD ends every call `too_large`; an event (no
 *  id) is handed to onEvent. Never throws. → Promise<{ok:true, call(method, params, sessionId, ms), close()} | {ok:false, why}> */
function openCdp(url, { WebSocketImpl, timeoutMs = SETUP_MS, onEvent = () => {} } = {}) {
  return new Promise((resolve) => {
    let ws = null, seq = 0, opened = false, dead = null;
    const pend = new Map();
    const failAll = (why) => { dead = dead || why; for (const [, p] of pend) { clearTimeout(p.timer); p.resolve({ ok: false, why }); } pend.clear(); };
    const close = () => { failAll('closed'); try { if (ws) ws.close(); } catch { /* closed */ } };
    const call = (method, params = {}, sessionId = null, ms = SETUP_MS) => new Promise((res) => {
      if (dead) { res({ ok: false, why: dead }); return; }
      const id = ++seq;
      const timer = setTimeout(() => { pend.delete(id); res({ ok: false, why: 'slow' }); }, Math.max(1, ms));
      pend.set(id, { resolve: res, timer });
      try { ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params })); }
      catch { clearTimeout(timer); pend.delete(id); res({ ok: false, why: 'read_failed' }); }
    });
    const timer = setTimeout(() => { if (!opened) { try { if (ws) ws.terminate(); } catch { /* */ } resolve({ ok: false, why: 'slow' }); } }, timeoutMs);
    try { ws = new WebSocketImpl(url, { maxPayload: MAX_PAYLOAD, handshakeTimeout: timeoutMs, perMessageDeflate: false }); }
    catch { clearTimeout(timer); resolve({ ok: false, why: 'read_failed' }); return; }
    ws.on('open', () => { opened = true; clearTimeout(timer); resolve({ ok: true, call, close }); });
    ws.on('message', (d) => {
      let m = null; try { m = JSON.parse(String(d)); } catch { return; }
      if (!m) return;
      if (m.id == null) { if (typeof m.method === 'string') { try { onEvent(m); } catch { /* the event's reader's own */ } } return; }
      if (!pend.has(m.id)) return;   // an answer past its bound
      const p = pend.get(m.id); pend.delete(m.id); clearTimeout(p.timer);
      p.resolve(m.error ? { ok: false, why: 'read_failed', error: String(m.error.message || 'cdp error').slice(0, 200) } : { ok: true, result: m.result || {} });
    });
    ws.on('error', (e) => {
      const big = !!e && (e.code === 'WS_ERR_UNSUPPORTED_MESSAGE_LENGTH' || /max payload/i.test(String(e.message || '')));
      failAll(big ? 'too_large' : 'read_failed');
      if (!opened) { clearTimeout(timer); resolve({ ok: false, why: 'read_failed' }); }
    });
    ws.on('close', () => { failAll(dead || 'closed'); if (!opened) { clearTimeout(timer); resolve({ ok: false, why: 'read_failed' }); } });
  });
}

/** ONE READ, bounded as a whole (800 ms): the PURE read in the picture's own world, the frame tree's children, the pierced document's
 *  closed shadow roots and frame owners (the browser's own word: r9750). → {ok:true, read, ms} | {ok:false, why} */
async function readPage(cdp, sid, contextId, clock) {
  const t0 = clock(), left = () => Math.max(1, P.PICTURE_BOUNDS.readMs - (clock() - t0));
  const ev = await cdp.call('Runtime.evaluate', { expression: P.pictureReadSource(), contextId, returnByValue: true, silent: true }, sid, left());
  if (!ev.ok) return { ok: false, why: ev.why === 'slow' ? 'slow' : 'read_failed' };
  const value = ev.result && !ev.result.exceptionDetails && ev.result.result ? ev.result.result.value : null;
  if (!value || typeof value !== 'object') return { ok: false, why: 'read_failed' };
  const ft = await cdp.call('Page.getFrameTree', {}, sid, left());
  if (!ft.ok || !ft.result || !ft.result.frameTree) return { ok: false, why: ft.why === 'slow' ? 'slow' : 'read_failed' };
  const kids = Array.isArray(ft.result.frameTree.childFrames) ? ft.result.frameTree.childFrames.length : 0;
  const doc = await cdp.call('DOM.getDocument', { depth: -1, pierce: true }, sid, left());
  if (!doc.ok || !doc.result || !doc.result.root) return { ok: false, why: doc.why === 'slow' ? 'slow' : 'read_failed' };
  const pf = P.pierceFacts(doc.result.root, { top: ft.result.frameTree.frame ? ft.result.frameTree.frame.id : null });   // C6 fact A: a frame id of its OWN (r10078)
  return { ok: true, read: { ...value, childFrames: kids, closed: pf.closed, owners: pf.owners }, ms: clock() - t0 };
}

/** both reads' boxes, each padded by boxSlackPx (a box that moved within the slack is covered where either read saw it) */
const padded = (boxes) => boxes.map((b) => { const s = P.PICTURE_BOUNDS.boxSlackPx; return { x: b.x - s, y: b.y - s, w: b.w + 2 * s, h: b.h + 2 * s }; });

/** the taker's call as the fill's lookup reads a socket's answer: {result} | {timeout} | {tooLarge} | {error} */
const sendOf = (cdp, sid, ms = SETUP_MS) => async (method, params) => { const r = await cdp.call(method, params, sid, ms); return r.ok ? { result: r.result } : r.why === 'slow' ? { timeout: true } : r.why === 'too_large' ? { tooLarge: true } : { error: { message: String(r.why || 'cdp error') } }; };
/** unit 2e: THE PART's box in a read's own space — its node's border quad (DOM.getBoxModel by its backend id: measure (b), the rect's own
 *  numbers, CSS px from the window's top left), the visual viewport's offset taken off as every field's box is → a box | null (no box:
 *  the part draws nothing — outside) */
async function partBox(cdp, sid, bid, read, ms) {
  const bm = await cdp.call('DOM.getBoxModel', { backendNodeId: bid }, sid, ms);
  if (!bm.ok) return bm.why === 'slow' ? { slow: true } : null;
  const q = bm.result && bm.result.model && Array.isArray(bm.result.model.border) ? bm.result.model.border.map(Number) : null;
  if (!q || q.length !== 8 || !q.every(Number.isFinite)) return null;
  const xs = [q[0], q[2], q[4], q[6]], ys = [q[1], q[3], q[5], q[7]], vx = Number(read && read.viewport && read.viewport.x) || 0, vy = Number(read && read.viewport && read.viewport.y) || 0;
  return { x: Math.min(...xs) - vx, y: Math.min(...ys) - vy, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}
/** unit 2e: the part judged on one read — its box against the visible window and the read's covered boxes (THE ONE TABLE) */
async function partOn(cdp, sid, bid, read, cover, left) {
  const box = await partBox(cdp, sid, bid, read, left());
  if (box && box.slow) return unreadable('slow');
  if (!box) return no('picture_part_outside');
  const pv = P.partVerdict({ box, win: { w: read.viewport.w, h: read.viewport.h }, cover, view: { scale: read.viewport.scale, x: read.viewport.x, y: read.viewport.y } });   // r10646 R3: a pinch refused by name
  return pv.ok ? { ok: true, box, crop: pv.crop } : pv.code === 'picture_unreadable' ? unreadable(pv.why || 'read_failed') : no(pv.code);
}

/** ONE BRACKET: read, capture, read. → {ok:true, png, header, ratio, cover, crop?} | {ok:false, code?, why?, again?} */
async function bracketOnce(cdp, sid, contextId, { clock, noteCapture, targetId, events, standing = () => 0, partNode = null }) {
  const t0 = clock(), left = () => Math.max(1, P.PICTURE_BOUNDS.wholeMs - (clock() - t0));
  const mark = events.length;   // the browser's frame and target events from read 1's start
  const a = await readPage(cdp, sid, contextId, clock);
  if (!a.ok) return unreadable(a.why);
  a.read.targets = standing();   // C6 fact C (r10078): the frame targets attached and standing — another site's document is in no frame tree
  const v = P.readVerdict(a.read);
  if (!v.ok) return unreadable(v.why);   // THE PAGE's LAW WHOLE, before any part (r10255 line 4)
  const pa = partNode ? await partOn(cdp, sid, partNode, a.read, v.cover, left) : null;
  if (pa && !pa.ok) return pa;
  const m = await cdp.call('Page.getLayoutMetrics', {}, sid, left());
  if (!m.ok) return unreadable(m.why === 'slow' ? 'slow' : 'read_failed');
  const done = noteCapture(targetId);
  const shot = await cdp.call('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false }, sid, left());
  done(!!(shot.ok && shot.result && typeof shot.result.data === 'string'));
  if (!shot.ok) return shot.why === 'too_large' ? no('picture_too_large') : unreadable(shot.why === 'slow' ? 'slow' : 'read_failed');
  const png = Buffer.from(String((shot.result && shot.result.data) || ''), 'base64');
  const h = PNG.headerOf(png);
  if (!h.ok) return unreadable('read_failed');
  const sv = P.sizeVerdict({ width: h.width, height: h.height, bytes: png.length });   // BEFORE any decode (r9191 (6))
  if (!sv.ok) return sv.code === 'picture_too_large' ? no('picture_too_large') : unreadable(sv.why || 'read_failed');
  const vv = (m.result && (m.result.cssVisualViewport || m.result.visualViewport)) || {};
  const av = a.read.viewport || {};
  const rv = P.ratioVerdict({ scale: vv.scale, readScale: av.scale, dpr: a.read.dpr, viewportH: av.h, innerH: av.ih, innerW: av.iw, imageH: h.height, imageW: h.width });   // r9891: the WINDOW, both axes; r9999: the metrics' scale against the read's own
  if (!rv.ok) return { ...unreadable('ratio'), detail: { scale: Number(vv.scale) || null, readScale: Number(av.scale) || null, dpr: Number(a.read.dpr) || null, viewportH: Number(av.h) || null, innerW: Number(av.iw) || null, innerH: Number(av.ih) || null, imageW: h.width, imageH: h.height } };   // r9854: its numbers, said on the owning side only (the door answers the code)
  const b = await readPage(cdp, sid, contextId, clock);
  if (!b.ok) return unreadable(b.why);
  const vb = P.readVerdict(b.read);   // r9750 (a): THE SECOND READ JUDGED — a list that opened, a field turned invalid, a frame, design mode
  if (!vb.ok) return unreadable(vb.why);
  const bv = P.bracketVerdict(a.read, b.read, { wholeMs: clock() - t0, readsMs: [a.ms, b.ms] });
  if (!bv.ok) return { ...unreadable(bv.why), ...(bv.why === 'moved' || bv.why === 'frame' ? { again: true } : {}) };
  if (events.length > mark) return { ...unreadable('frame'), again: true };   // the browser's own word: a frame came, went or navigated
  let crop = null;
  if (partNode) {
    const pb = await partOn(cdp, sid, partNode, b.read, vb.cover, left);
    if (!pb.ok) return pb;
    if (!P.partStill(pa.box, pb.box)) return { ...unreadable('moved'), again: true };   // r10255 line 5: the part moved between the reads
    crop = pa.crop;
  }
  return { ok: true, png, header: h, ratio: rv.ratio, cover: padded([...v.cover, ...vb.cover]), ...(crop ? { crop } : {}) };
}

/** THE SOCKET's WORK, whole: open, attach, the domains, the world, the brackets, let go. Run in the take's worker (the hub's road) or in
 *  process (a suite's stand-in socket). → {ok:true, png, ratio, cover} | {ok:false, code, why?} */
async function bracketRun({ url, targetId, part = null, WebSocketImpl, clock = () => Date.now(), noteCapture = () => () => {} } = {}) {
  let cdp = null, sid = null;
  const events = [], frameSessions = new Set();   // the frame targets attached and STANDING (C6 fact C); a detach counts only when its attach did (a worker's carries no kind)
  const onEvent = (m) => {
    if (!sid || m.sessionId !== sid) return;
    if (m.method === 'Target.detachedFromTarget') { const gone = m.params && m.params.sessionId; if (frameSessions.has(gone)) { frameSessions.delete(gone); events.push(m.method); } return; }
    if (!frameEventOf(m)) return;
    if (m.method === 'Target.attachedToTarget' && m.params && m.params.sessionId) frameSessions.add(m.params.sessionId);
    events.push(m.method);
  };
  try {
    if (!url || !targetId) return unreadable('read_failed');
    const o = await openCdp(url, { WebSocketImpl, onEvent });
    if (!o.ok) return unreadable(o.why === 'slow' ? 'slow' : 'read_failed');
    cdp = o;
    const at = await cdp.call('Target.attachToTarget', { targetId: String(targetId), flatten: true }, null, SETUP_MS);
    sid = at.ok && at.result ? at.result.sessionId : null;
    if (!sid) return unreadable('read_failed');
    // the browser's own frame and target events on this session (r9750): without them no frame that comes inside the bracket is witnessed
    const pe = await cdp.call('Page.enable', {}, sid, SETUP_MS);
    const aa = await cdp.call('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sid, SETUP_MS);
    if (!pe.ok || !aa.ok) return unreadable('read_failed');
    const ft = await cdp.call('Page.getFrameTree', {}, sid, SETUP_MS);
    const frameId = ft.ok && ft.result && ft.result.frameTree && ft.result.frameTree.frame ? ft.result.frameTree.frame.id : null;
    if (!frameId) return unreadable('read_failed');
    const w = await cdp.call('Page.createIsolatedWorld', { frameId, worldName: WORLD, grantUniveralAccess: false }, sid, SETUP_MS);
    const contextId = w.ok && w.result ? w.result.executionContextId : null;
    if (!contextId) return unreadable('read_failed');
    // unit 2e: THE PART, found and confirmed ON THIS SESSION before the bracket — the fill's own lookup and its read-back (one function each)
    let partNode = null;
    if (part) {
      const LF = require('./browser-login-fill.js'), send = sendOf(cdp, sid);
      const rr = await LF.resolveRefOnSession(send, { parsedRef: part.spec || null, topFrameId: frameId });
      if (!rr.ok) return rr.code === 'login_ref_unconfirmed' ? no('picture_part_unconfirmed', rr.why) : rr.why === 'not_found' ? no('picture_part_not_found') : unreadable(rr.why === 'ax_timeout' ? 'slow' : 'read_failed');
      const rb = await LF.readBackRef(send, rr.entry.backendNodeId, part.spec);
      if (!rb.ok) return no('picture_part_unconfirmed', rb.why);
      partNode = rr.entry.backendNodeId;
    }
    let r = null;
    for (let i = 0; i < ATTEMPTS; i++) {
      r = await bracketOnce(cdp, sid, contextId, { clock, noteCapture, targetId, events, standing: () => frameSessions.size, partNode });
      if (r.ok || !r.again) break;
    }
    if (!r.ok) { const { again, ...out } = r; return out; }
    return { ok: true, png: r.png, ratio: r.ratio, cover: r.cover, ...(r.crop ? { crop: r.crop } : {}) };
  } catch {
    return unreadable('read_failed');
  } finally {
    if (cdp) {
      if (sid) { try { cdp.call('Target.detachFromTarget', { sessionId: sid }, null, 500).catch(() => {}); } catch { /* let go */ } }
      cdp.close();
    }
  }
}

/** THE HUB's ROAD: the socket's work in ONE worker a picture, bounded whole (PICTURE_BOUNDS.takeMs), its heap bounded; the frame claims
 *  answered here by message. → the bracketRun answer (png a Buffer) */
function inWorker({ url, targetId, part = null }, { workerFile = null, claimOf, timeoutMs = P.PICTURE_BOUNDS.takeMs } = {}) {
  return new Promise((resolve) => {
    let w = null, done = false, timer = null;
    const claims = new Map();
    const end = (r) => { if (done) return; done = true; clearTimeout(timer); for (const [, settle] of claims) { try { settle(false); } catch { /* */ } } claims.clear(); try { if (w) w.terminate(); } catch { /* ended */ } resolve(r); };
    try { const { Worker } = require('worker_threads'); w = new Worker(workerFile || path.join(__dirname, 'browser-picture-take-worker.js'), { resourceLimits: { maxOldGenerationSizeMb: P.PICTURE_BOUNDS.workerHeapMb.take } }); } catch { resolve(unreadable('read_failed')); return; }
    try { require('../worker-memory.js').trackWorker('picture-take', w); } catch { /* the census's own */ }
    timer = setTimeout(() => end(unreadable('slow')), timeoutMs);
    w.on('message', (msg) => {
      if (msg && msg.ev === 'memory') return;   // the memory census's answer, not ours
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'claim') { let settle = () => {}; try { settle = claimOf(msg.targetId); } catch { /* no watch */ } claims.set(msg.id, settle); return; }
      if (msg.type === 'claimed') { const settle = claims.get(msg.id); claims.delete(msg.id); if (settle) { try { settle(!!msg.ok); } catch { /* */ } } return; }
      if (msg.type === 'done' && msg.seq === 1) end(msg.result && msg.result.ok ? { ...msg.result, png: Buffer.from(msg.png || []) } : (msg.result || unreadable('read_failed')));
    });
    w.on('error', () => end(unreadable('read_failed')));
    w.on('exit', () => end(unreadable('read_failed')));
    w.postMessage({ type: 'take', seq: 1, url, targetId, ...(part ? { part } : {}) });
  });
}

/**
 * The keeper holds ONE taker (one picture at a time hub-wide).
 * @param WebSocketImpl  a suite's stand-in socket ⇒ the bracket runs IN PROCESS; none (the hub) ⇒ in its worker, on ws
 * @param cover          (png, boxes, ratio) → the cover's answer (the default: browser-picture-cover.js coverPicture — one worker)
 * @param noteCapture    (targetId) → done(ok) (the default: browser-viewport.js noteCapture — the watches' frame claim)
 * @param clock          ms (the bracket's bounds in process; a suite hands its own)
 */
function createTaker({ WebSocketImpl = null, cover = null, noteCapture = null, clock = () => Date.now(), log = console, workerFile = null, takeMs = P.PICTURE_BOUNDS.takeMs } = {}) {
  let busy = false;
  const coverOf = () => cover || require('./browser-picture-cover.js').coverPicture;
  const claimOf = () => noteCapture || require('./browser-viewport.js').noteCapture;
  const run = (o) => (WebSocketImpl ? bracketRun({ ...o, WebSocketImpl, clock, noteCapture: claimOf() }) : inWorker(o, { workerFile, claimOf: claimOf(), timeoutMs: takeMs }));
  /** @param road         async () → {ok:true, url, targetId} | a refusal (answered as it is): the lease's SCOPED url (its grant's —
   *                      the keeper refuses the browser's own endpoint) and the holder's current tab, resolved INSIDE the one hold
   *  @param interrupted  async () → true when the person took the browser since the ask began (read AFTER the capture) */
  async function take({ road, interrupted = async () => false } = {}) {
    if (busy) return no('picture_busy');
    busy = true;
    try {
      let rd = null; try { rd = typeof road === 'function' ? await road() : null; } catch { rd = null; }
      if (!rd || !rd.ok) return rd && rd.code ? rd : unreadable('read_failed');
      const { url, targetId, part = null } = rd;
      if (!url || !targetId) return unreadable('read_failed');
      const r = await run({ url, targetId, ...(part ? { part } : {}) });
      if (!r || !r.ok) return r || unreadable('read_failed');
      if (part && !r.crop) return unreadable('read_failed');   // r10646 R4: a part asked never comes back as the whole picture unsaid
      // 2c's premise: the paused verdict held at the ask's start only — THE INPUT STATE READ AFTER THE CAPTURE
      let gone = true; try { gone = !!(await interrupted()); } catch { gone = true; }
      if (gone) return no('browser_interrupted');
      const c = await coverOf()(r.png, r.cover, r.ratio, r.crop ? { crop: r.crop } : {});   // unit 2e: COVER FIRST, then the crop (in the cover's worker)
      if (!c || !c.ok) return no((c && c.code) || 'picture_unreadable', (c && c.why) || null);
      return { ok: true, png: c.png, width: c.width, height: c.height, ratio: r.ratio, painted: c.painted };
    } catch (e) {
      log.warn?.(`[browser] a picture could not be taken — ${e && e.message}`);
      return unreadable('read_failed');
    } finally {
      busy = false;
    }
  }
  return { take, busy: () => busy };
}

module.exports = { createTaker, bracketRun, openCdp, readPage, WORLD, MAX_PAYLOAD, ATTEMPTS, SETUP_MS, FRAME_EVENTS };
