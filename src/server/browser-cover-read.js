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
 * → facts for coverVerdict (never a page's value: booleans, the frame kind, the hit's kind)
 */
const CV = require('../browser-cover.js');

const RECT_FN = 'function () { const r = this.getBoundingClientRect(); const v = (this.ownerDocument && this.ownerDocument.defaultView) || window; return { x: r.x, y: r.y, w: r.width, h: r.height, vw: v.innerWidth, vh: v.innerHeight }; }';
const WORLD = 'vibespace-cover';

async function readCover({ send, attach = null, topFrameId = '', entry = null, selector = null, deadline = Infinity, now = Date.now } = {}) {
  const facts = { resolved: false, placed: false, inView: false, targetFrame: null, hit: null };
  const late = () => now() > deadline;
  const ok = (r) => r && !r.timeout && !r.error && r.result ? r.result : null;
  const top = String(topFrameId || '');
  let frameSend = send, fsess = null;
  try {
    try { await send('DOM.enable', {}); } catch { /* optional */ }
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
    const world = async (s, frameId) => { const w = ok(await s('Page.createIsolatedWorld', { frameId, worldName: WORLD, grantUniveralAccess: false })); return w && Number(w.executionContextId) > 0 ? Number(w.executionContextId) : null; };
    const tctx = await world(frameSend, fid);
    const tobj = tctx ? ok(await frameSend('DOM.resolveNode', { backendNodeId: bid, executionContextId: tctx })) : null;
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
      if (!pl.placed) return facts; // a transform, a frame of another size than its box, the centre outside the frame: not placed
      facts.placed = true; origin = { x: Number(q[0]), y: Number(q[1]) };
      const lm = ok(await send('Page.getLayoutMetrics', {}));
      const vp = lm && (lm.cssLayoutViewport || lm.layoutViewport);
      if (!vp || !(pl.x >= 0 && pl.y >= 0 && pl.x < Number(vp.clientWidth) && pl.y < Number(vp.clientHeight))) return facts;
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
      const c = await world(send, hf);
      const ho = c ? ok(await send('DOM.resolveNode', { backendNodeId: hb, executionContextId: c })) : null;
      const oid = ho && ho.object && ho.object.objectId;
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
      const ho = ok(await send('DOM.resolveNode', { backendNodeId: hb, executionContextId: tctx }));
      const oid = ho && ho.object && ho.object.objectId;
      if (!oid) return facts;
      hitArg = { objectId: oid };
    }
    const lx = P.x - origin.x, ly = P.y - origin.y;
    const wr = ok(await send('Runtime.callFunctionOn', { objectId: toid, functionDeclaration: CV.COVER_WALK_FN, arguments: [hitArg, { value: lx }, { value: ly }, { value: pseudo }], returnByValue: true }));
    const v = wr && wr.result && wr.result.value && typeof wr.result.value === 'object' ? wr.result.value : null;
    if (!v || (pseudo && v.owner !== true)) return facts;
    facts.hit = { kind: 'same_frame', inside: v.inside === true, label: v.label === true, pseudo, pseudoOwnerInside: v.pseudoOwnerInside === true, dialog: v.dialog === true };
    return facts;
  } catch {
    return facts;
  }
}

module.exports = { readCover, RECT_FN, WORLD };
