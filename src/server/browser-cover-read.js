'use strict';
/**
 * Row B-8b15 (主开发 r7994 / r7995 / r8038): THE READ before a press — on a short CDP session of its own (never the watch's standing
 * socket: the fill's rule), it gathers the facts PURE src/browser-cover.js `coverVerdict` judges. It READS ONLY (r7995 (3)): DOM reads,
 * one isolated world of its own per frame it reads in, and two evaluated functions there (the target's rect; the walk) — no scroll, no
 * focus, no highlight, nothing the page can see.
 *
 *   send(method, params)  — the top page's session (the conversation's tab)
 *   attach(targetId)      — a flattened session of a frame in a process of its own → { send } | null
 *   topFrameId            — the tab's own frame id (its target id)
 *   entry                 — a resolved snapshot ref ({ backendNodeId, frameId, inFrame, frameTargetId, parentFrameId }), or
 *   selector              — a CSS selector, judged in the TOP document only and only when it matches exactly one element
 *   deadline              — the absolute time past which the read stops (then «not judged», its bound)
 *   worlds                — { get(frameId), set(frameId, contextId) }: the isolated world made ONCE a page (r8201 (4)), kept by the
 *                           watch by the tab and its navigation count
 *   close                 — the session's own close, called on EVERY way out (r8201 (7))
 * → facts for coverVerdict (never a page's value: booleans, the frame kind, the hit's kind)
 */
const CV = require('../browser-cover.js');

const RECT_FN = 'function () { const r = this.getBoundingClientRect(); const v = (this.ownerDocument && this.ownerDocument.defaultView) || window; return { x: r.x, y: r.y, w: r.width, h: r.height, vw: v.innerWidth, vh: v.innerHeight }; }';
const WORLD = 'vibespace-cover';

async function readCover({ send, attach = null, topFrameId = '', entry = null, selector = null, deadline = Infinity, now = Date.now, worlds = null, close = null } = {}) {
  const facts = { resolved: false, placed: false, inView: false, targetFrame: null, hit: null };
  const late = () => now() > deadline;
  const ok = (r) => r && !r.timeout && !r.error && r.result ? r.result : null;
  const top = String(topFrameId || '');
  let frameSend = send, fsess = null;
  try {
    try { await send('DOM.enable', {}); } catch { /* optional */ }
    // 0. r8201 (1): THE TOP PAGE SCROLLED OR ZOOMED — not judged until the box measures which coordinates the node-at-a-location
    //    call takes (test-browser-x-picture ⑩'s scrolled scenes); the layout metrics say the page's own scroll and scale
    const lm0 = ok(await send('Page.getLayoutMetrics', {}));
    const lv0 = lm0 && (lm0.cssLayoutViewport || lm0.layoutViewport), vv0 = lm0 && (lm0.cssVisualViewport || lm0.visualViewport);
    if (!lv0) return facts;
    // (r8212: the visual viewport's `zoom` carries the device scale factor under zoom-for-DSF — a HiDPI screen is no zoom: not read here;
    //  a page zoomed by CSS is box ⑩'s measured scene)
    if (Number(lv0.pageX) || Number(lv0.pageY) || (vv0 && ((vv0.scale != null && Number(vv0.scale) !== 1) || Number(vv0.offsetX) || Number(vv0.offsetY)))) return { ...facts, scrolled: true };
    // 1. THE TARGET and the frame it stands in
    let bid = null, fid = top, kind = 'top';
    if (entry && Number.isInteger(Number(entry.backendNodeId)) && Number(entry.backendNodeId) > 0) {
      bid = Number(entry.backendNodeId);
      if (entry.frameTargetId) { kind = 'oop'; fid = String(entry.frameTargetId); }
      else if (entry.inFrame || (entry.frameId && String(entry.frameId) !== top)) { kind = 'child'; fid = String(entry.frameId || ''); }
      // a frame inside another frame is not placed (the fill's own rule: a direct child of the page only)
      if (kind !== 'top' && String(entry.parentFrameId || '') !== top) { facts.targetFrame = kind; return { ...facts, resolved: true }; }
    } else if (typeof selector === 'string' && selector) {
      const d = ok(await send('DOM.getDocument', { depth: 0 }));
      const q = d && d.root ? ok(await send('DOM.querySelectorAll', { nodeId: d.root.nodeId, selector })) : null;
      const ids = q && Array.isArray(q.nodeIds) ? q.nodeIds : [];
      if (ids.length !== 1) return facts; // none or several: the driver's own pick is not known — not judged
      const dn = ok(await send('DOM.describeNode', { nodeId: ids[0] }));
      bid = dn && dn.node && Number(dn.node.backendNodeId) > 0 ? Number(dn.node.backendNodeId) : null;
    }
    if (!bid || !fid || late()) return { ...facts, timedOut: late() };
    facts.resolved = true; facts.targetFrame = kind;
    // 2. THE TARGET's frame session (a frame in a process of its own: attached flat, released by the session's close)
    if (kind === 'oop') { fsess = attach ? await attach(fid) : null; if (!fsess || !fsess.send) return facts; frameSend = fsess.send; try { await frameSend('DOM.enable', {}); } catch { /* optional */ } }
    // r8201 (4): ONE isolated world a page — a kept one is used when it still answers, else one is made and kept
    // r8212: the kept world's key carries the frame's own process kind (a same-site frame that moves to another site keeps its frame id)
    const wkey = (frameId, s) => `${frameId}|${s === send ? 'top' : 'oop'}`;
    const world = async (s, frameId, fresh = false) => {
      const kept = !fresh && worlds && typeof worlds.get === 'function' ? worlds.get(wkey(frameId, s)) : null;
      if (kept) return { id: kept, kept: true };
      const w = ok(await s('Page.createIsolatedWorld', { frameId, worldName: WORLD, grantUniveralAccess: false }));
      const id = w && Number(w.executionContextId) > 0 ? Number(w.executionContextId) : null;
      if (id && worlds && typeof worlds.set === 'function') worlds.set(wkey(frameId, s), id);
      return { id, kept: false };
    };
    const resolveIn = async (s, frameId, backendNodeId) => {
      let c = await world(s, frameId);
      let o = c.id ? ok(await s('DOM.resolveNode', { backendNodeId, executionContextId: c.id })) : null;
      if (!(o && o.object && o.object.objectId) && c.kept) { c = await world(s, frameId, true); o = c.id ? ok(await s('DOM.resolveNode', { backendNodeId, executionContextId: c.id })) : null; } // a KEPT world gone: made again once (a new one is never made twice)
      return { ctx: c.id, objectId: o && o.object && o.object.objectId ? o.object.objectId : null };
    };
    const tr = await resolveIn(frameSend, fid, bid);
    const tctx = tr.ctx;
    const tobj = tr.objectId ? { object: { objectId: tr.objectId } } : null;
    const toid = tobj && tobj.object && tobj.object.objectId;
    if (!toid || late()) return { ...facts, timedOut: late() };
    const rr = ok(await frameSend('Runtime.callFunctionOn', { objectId: toid, functionDeclaration: RECT_FN, returnByValue: true }));
    const rect = rr && rr.result && rr.result.value && typeof rr.result.value === 'object' ? rr.result.value : null;
    if (!rect) return facts;
    // 3. THE POINT in the TOP page's own coordinates
    let P = null, ownerBid = null, origin = { x: 0, y: 0 };
    if (kind === 'top') {
      const c = CV.centreInView(rect, { w: rect.vw, h: rect.vh });
      facts.placed = true; if (!c) return facts; P = c;
    } else {
      const fo = ok(await send('DOM.getFrameOwner', { frameId: fid }));
      ownerBid = fo && Number(fo.backendNodeId) > 0 ? Number(fo.backendNodeId) : null;
      const bm = ownerBid ? ok(await send('DOM.getBoxModel', { backendNodeId: ownerBid })) : null;
      const q = bm && bm.model && Array.isArray(bm.model.content) ? bm.model.content : null;
      const pl = CV.placeInTop({ owner: q, local: rect, frame: { w: rect.vw, h: rect.vh } });
      if (!pl.placed) return facts; // a transform, a frame of another size than its box, not wholly in the frame's view: not placed
      facts.placed = true; origin = { x: Number(q[0]), y: Number(q[1]) };
      if (!CV.centreInView(pl.rect, { w: Number(lv0.clientWidth), h: Number(lv0.clientHeight) })) return facts; // r8201 (3): wholly in the top's view
      P = { x: pl.x, y: pl.y };
    }
    facts.inView = true;
    if (late()) return { ...facts, timedOut: true };
    // 4. THE TOP PAGE's OWN HIT at the point (the element that takes the press: pointer-events honoured)
    const loc = ok(await send('DOM.getNodeForLocation', { x: P.x, y: P.y, includeUserAgentShadowDOM: true, ignorePointerEventsNone: false }));
    const hb = loc && Number(loc.backendNodeId) > 0 ? Number(loc.backendNodeId) : null;
    if (!hb) return facts;
    const hf = String(loc.frameId || top);
    // the role of a cover read from its own node, in its own frame's world (another frame's node: the hit's frame, same process)
    const roleOf = async () => {
      const dn = ok(await send('DOM.describeNode', { backendNodeId: hb }));
      if (dn && dn.node && dn.node.pseudoType) return false;
      const ho = await resolveIn(send, hf, hb);
      const oid = ho.objectId;
      if (!oid) return false;
      const w = ok(await send('Runtime.callFunctionOn', { objectId: oid, functionDeclaration: CV.COVER_WALK_FN, arguments: [{ objectId: oid }, { value: 0 }, { value: 0 }, { value: false }], returnByValue: true }));
      return !!(w && w.result && w.result.value && w.result.value.dialog === true);
    };
    if (kind === 'oop') {
      if (ownerBid && hb === ownerBid) { facts.hit = { kind: 'owner' }; return facts; }
      facts.hit = { kind: 'other_frame', dialog: await roleOf() }; return facts;
    }
    if (hf !== fid) { facts.hit = { kind: 'other_frame', dialog: await roleOf() }; return facts; }
    // 5. THE WALK in the target's frame (one function, reads only)
    const dn = ok(await send('DOM.describeNode', { backendNodeId: hb }));
    const pseudo = !!(dn && dn.node && dn.node.pseudoType);
    let hitArg = { value: null };
    if (!pseudo) {
      const ho = tctx ? ok(await send('DOM.resolveNode', { backendNodeId: hb, executionContextId: tctx })) : null;
      const oid = ho && ho.object && ho.object.objectId;
      if (!oid) return facts;
      hitArg = { objectId: oid };
    }
    const lx = P.x - origin.x, ly = P.y - origin.y;
    const wr = ok(await send('Runtime.callFunctionOn', { objectId: toid, functionDeclaration: CV.COVER_WALK_FN, arguments: [hitArg, { value: lx }, { value: ly }, { value: pseudo }], returnByValue: true }));
    const v = wr && wr.result && wr.result.value && typeof wr.result.value === 'object' ? wr.result.value : null;
    if (!v || (pseudo && v.owner !== true)) return facts;
    // r8212 (d): a pseudo-element owned by an ancestor — its OWN box against the target's (a backdrop lies wholly over it), by measure
    let pseudoCoversTarget = false;
    if (pseudo && v.pseudoOwnerAncestor === true) {
      const pb = ok(await send('DOM.getBoxModel', { backendNodeId: hb }));
      const pq = pb && pb.model && Array.isArray(pb.model.border) ? pb.model.border.map(Number) : null;
      const tr0 = { x: origin.x + rect.x, y: origin.y + rect.y, w: rect.w, h: rect.h };
      pseudoCoversTarget = !!(pq && pq.length === 8 && pq[0] <= tr0.x && pq[1] <= tr0.y && pq[4] >= tr0.x + tr0.w && pq[5] >= tr0.y + tr0.h);
    }
    facts.hit = { kind: 'same_frame', inside: v.inside === true, label: v.label === true, pseudo, pseudoOwnerInside: v.pseudoOwnerInside === true, pseudoOwnerAncestor: v.pseudoOwnerAncestor === true, pseudoCoversTarget, dialog: v.dialog === true, ancestor: v.ancestor === true, hostLight: v.hostLight === true };
    return facts;
  } catch {
    return facts;
  } finally {
    if (typeof close === 'function') { try { await close(); } catch { /* best effort */ } } // r8201 (7): the session closed on every way out
  }
}

module.exports = { readCover, RECT_FN, WORLD };
