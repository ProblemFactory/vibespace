'use strict';
/**
 * row B-98ea unit 2d, C3 — THE CAPTURE ON THE HOLDER's SCOPED ROAD (ORCH; 主开发 r9077 / r9191 (3), (6), (7); the measures F1–F3).
 * THE LAW: nothing typed leaves the machine in a picture; where a cover cannot be proven for the state at the capture, NOT TAKEN by name.
 *
 * ONE picture of a linked holder's current tab, over ONE CDP socket on the url the keeper hands — the lease's SCOPE grant (cdp-mediator:
 * its tabs only), never the browser's own endpoint (the keeper's pictureForLease refuses a url equal to it):
 *   · attach (flatten) to the holder's tab; one isolated world of its own on the top frame;
 *   · THE BRACKET (r9191 (3)): read 1 (the PURE read in that world + the document's closed shadow roots by pierce) → readVerdict; the
 *     layout metrics and Page.captureScreenshot (png, fromSurface, captureBeyondViewport false) → the header's size BEFORE any decode →
 *     the ratio (F1: the metrics' scale × the device ratio against the image's height over the visual viewport's); read 2 → the two
 *     reads agree (bracketVerdict), 5 s whole, 800 ms a read. A bracket that MOVED is taken once more, then NOT TAKEN (moved);
 *   · THE INPUT STATE READ AFTER THE CAPTURE (2c's premise: the paused verdict holds at the ask's start only): a takeover inside the
 *     bracket answers browser_interrupted, never a picture;
 *   · THE COVER on the bytes, off the loop (browser-picture-cover.js: one worker) — every field's box of read 1, in device px;
 *   · ONE PICTURE AT A TIME HUB-WIDE (r9191 (6)): a second ask while one stands answers picture_busy (the keeper holds one taker).
 * The capture claims its frame for every live watch of the tab (browser-viewport.js noteCapture, B-4de8): a person watching does not
 * read the picture's frame as a paint. → {ok:true, png, width, height, ratio, painted} | {ok:false, code, why?}; never throws.
 */
const P = require('../browser-peer-picture.js');
const PNG = require('../browser-peer-png.js');

const WORLD = 'vibespace-picture';
const SETUP_MS = 3000;   // the attach, the frame tree and the world, before the bracket's clock starts
/** the capture's base64 and its JSON; past it the socket closes (ws: 1009) ⇒ picture_too_large, never a decode */
const MAX_PAYLOAD = Math.ceil((P.PICTURE_BOUNDS.maxPngBytes * 4) / 3) + 1048576;
const ATTEMPTS = 2;      // a bracket that moved: once more, then NOT TAKEN (moved)

const no = (code, why = null) => (why ? { ok: false, code, why } : { ok: false, code });
const unreadable = (why) => no('picture_unreadable', why);

/** ONE CDP socket on a browser endpoint: calls by id, each bounded; a message past MAX_PAYLOAD ends every call `too_large`. Never throws.
 *  → Promise<{ok:true, call(method, params, sessionId, ms) → Promise<{ok, result}|{ok:false, why}>, close()} | {ok:false, why}> */
function openCdp(url, { WebSocketImpl, timeoutMs = SETUP_MS } = {}) {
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
      if (!m || m.id == null || !pend.has(m.id)) return;   // an event, or an answer past its bound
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

/** ONE READ, bounded as a whole (800 ms): the PURE read in the picture's own world, then the document's CLOSED shadow roots by pierce
 *  (the page world cannot see one). → {ok:true, read, ms} | {ok:false, why} */
async function readPage(cdp, sid, contextId, clock) {
  const t0 = clock(), left = () => Math.max(1, P.PICTURE_BOUNDS.readMs - (clock() - t0));
  const ev = await cdp.call('Runtime.evaluate', { expression: P.pictureReadSource(), contextId, returnByValue: true, silent: true }, sid, left());
  if (!ev.ok) return { ok: false, why: ev.why === 'slow' ? 'slow' : 'read_failed' };
  const value = ev.result && !ev.result.exceptionDetails && ev.result.result ? ev.result.result.value : null;
  if (!value || typeof value !== 'object') return { ok: false, why: 'read_failed' };
  const doc = await cdp.call('DOM.getDocument', { depth: -1, pierce: true }, sid, left());
  if (!doc.ok || !doc.result || !doc.result.root) return { ok: false, why: doc.why === 'slow' ? 'slow' : 'read_failed' };
  return { ok: true, read: { ...value, closed: P.closedShadowRoots(doc.result.root) }, ms: clock() - t0 };
}

/** ONE BRACKET: read, capture, read. → {ok:true, png, header, ratio, cover} | {ok:false, code?, why?} */
async function bracketOnce(cdp, sid, contextId, { clock, noteCapture, targetId }) {
  const t0 = clock(), left = () => Math.max(1, P.PICTURE_BOUNDS.wholeMs - (clock() - t0));
  const a = await readPage(cdp, sid, contextId, clock);
  if (!a.ok) return unreadable(a.why);
  const v = P.readVerdict(a.read);
  if (!v.ok) return unreadable(v.why);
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
  const rv = P.ratioVerdict({ scale: vv.scale, dpr: a.read.dpr, viewportH: a.read.viewport && a.read.viewport.h, imageH: h.height });
  if (!rv.ok) return unreadable('ratio');
  const b = await readPage(cdp, sid, contextId, clock);
  if (!b.ok) return unreadable(b.why);
  const bv = P.bracketVerdict(a.read, b.read, { wholeMs: clock() - t0, readsMs: [a.ms, b.ms] });
  if (!bv.ok) return unreadable(bv.why);
  return { ok: true, png, header: h, ratio: rv.ratio, cover: v.cover };
}

/**
 * The keeper holds ONE taker (one picture at a time hub-wide).
 * @param WebSocketImpl  the socket (the default: ws)
 * @param cover          (png, boxes, ratio) → the cover's answer (the default: browser-picture-cover.js coverPicture — one worker)
 * @param noteCapture    (targetId) → done(ok) (the default: browser-viewport.js noteCapture — the watches' frame claim)
 * @param clock          ms (the bracket's bounds; a suite hands its own)
 */
function createTaker({ WebSocketImpl = null, cover = null, noteCapture = null, clock = () => Date.now(), log = console } = {}) {
  let busy = false;
  const WS = () => WebSocketImpl || require('ws').WebSocket;
  const coverOf = () => cover || require('./browser-picture-cover.js').coverPicture;
  const claimOf = () => noteCapture || require('./browser-viewport.js').noteCapture;
  /** @param road         async () → {ok:true, url, targetId} | a refusal (answered as it is): the lease's SCOPED url (its grant's —
   *                      the keeper refuses the browser's own endpoint) and the holder's current tab, resolved INSIDE the one hold
   *  @param interrupted  async () → true when the person took the browser since the ask began (read AFTER the capture) */
  async function take({ road, interrupted = async () => false } = {}) {
    if (busy) return no('picture_busy');
    busy = true;
    let cdp = null, sid = null;
    try {
      let rd = null; try { rd = typeof road === 'function' ? await road() : null; } catch { rd = null; }
      if (!rd || !rd.ok) return rd && rd.code ? rd : unreadable('read_failed');
      const { url, targetId } = rd;
      if (!url || !targetId) return unreadable('read_failed');
      const o = await openCdp(url, { WebSocketImpl: WS() });
      if (!o.ok) return unreadable(o.why === 'slow' ? 'slow' : 'read_failed');
      cdp = o;
      const at = await cdp.call('Target.attachToTarget', { targetId: String(targetId), flatten: true }, null, SETUP_MS);
      sid = at.ok && at.result ? at.result.sessionId : null;
      if (!sid) return unreadable('read_failed');
      const ft = await cdp.call('Page.getFrameTree', {}, sid, SETUP_MS);
      const frameId = ft.ok && ft.result && ft.result.frameTree && ft.result.frameTree.frame ? ft.result.frameTree.frame.id : null;
      if (!frameId) return unreadable('read_failed');
      const w = await cdp.call('Page.createIsolatedWorld', { frameId, worldName: WORLD, grantUniveralAccess: false }, sid, SETUP_MS);
      const contextId = w.ok && w.result ? w.result.executionContextId : null;
      if (!contextId) return unreadable('read_failed');
      let r = null;
      for (let i = 0; i < ATTEMPTS; i++) {
        r = await bracketOnce(cdp, sid, contextId, { clock, noteCapture: claimOf(), targetId });
        if (r.ok || r.why !== 'moved') break;
      }
      if (!r.ok) return r;
      // 2c's premise: the paused verdict held at the ask's start only — THE INPUT STATE READ AFTER THE CAPTURE
      let gone = true; try { gone = !!(await interrupted()); } catch { gone = true; }
      if (gone) return no('browser_interrupted');
      const c = await coverOf()(r.png, r.cover, r.ratio);
      if (!c || !c.ok) return no((c && c.code) || 'picture_unreadable', (c && c.why) || null);
      return { ok: true, png: c.png, width: c.width, height: c.height, ratio: r.ratio, painted: c.painted };
    } catch (e) {
      log.warn?.(`[browser] a picture could not be taken — ${e && e.message}`);
      return unreadable('read_failed');
    } finally {
      if (cdp) {
        if (sid) { try { cdp.call('Target.detachFromTarget', { sessionId: sid }, null, 500).catch(() => {}); } catch { /* let go */ } }
        cdp.close();
      }
      busy = false;
    }
  }
  return { take, busy: () => busy };
}

module.exports = { createTaker, openCdp, readPage, WORLD, MAX_PAYLOAD, ATTEMPTS, SETUP_MS };
