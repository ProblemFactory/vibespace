'use strict';
/**
 * Row B-8b15 (主开发 r7994 / r7995 / r8038): A PRESS ON A COVERED TARGET IS REFUSED BY NAME BEFORE THE DRIVER RUNS. PURE (imports
 * nothing; CJS: the hub's read, the route, the CLI's words, the steps window and the suites share ONE rule).
 *
 * THE MEASURE (rows 2314 / 2321, agent-browser 0.38.2, Google Chrome 154.0.8037.57, the X display): the driver refuses by itself in
 * seven covered scenes, and says «Done» over a cover in two:
 *   - the target inside a frame of the SAME site under the top page's dialog: the press LANDED ON THE DIALOG;
 *   - a backdrop drawn as `body::after`: the press landed on the body;
 *   - and the target inside a frame of ANOTHER site under the top page's dialog: the press went THROUGH the dialog to the target.
 * The browser's own hit (`DOM.getNodeForLocation`, the top page's session) names the cover in every covered scene.
 *
 * THE ONE RULE (r8038), from the TOP page's own hit at the target's centre:
 *   - the hit is the target, inside it (composed: through shadow roots), its label, or a pseudo-element of the target or inside it
 *     ⇒ CLEAR, the driver runs;
 *   - the hit is the frame (in a process of its own) that holds the target ⇒ NOT JUDGED inside it (the top page cannot see there),
 *     the driver runs, the step says so — never a refusal on a doubt;
 *   - anything else (another element, another frame's node, a pseudo-element owned outside the target) ⇒ COVERED, refused by name.
 *   - every doubt (the target not resolved or not placed, out of view, the read past its bound, the driver put in a frame) ⇒ NOT
 *     JUDGED (r7995 (1): a wrong refusal stops every press of an agent on that page — the worse error of the two).
 * The cover is named by a CLOSED word read from the cover's own node: «a dialog» or «another element» (r7995 (4)).
 */

// r7995 (5): THE VERBS. Guarded: the presses the measure proved (the driver locates the target and presses at its centre).
// `check` / `uncheck` may press with the pointer too: said «not judged» in the step until the box leg measures a covered box.
// Left, each in one line: hover and focus press nothing; fill and type send keys to a focused field; select sets the options by
// script; scrollintoview moves the page; a batch is not looked into.
const PRESS_GUARDED = Object.freeze(['click', 'dblclick']);
const PRESS_UNMEASURED = Object.freeze(['check', 'uncheck']);
function guardOf(verb) {
  const v = String(verb == null ? '' : verb);
  return PRESS_GUARDED.includes(v) ? 'guarded' : PRESS_UNMEASURED.includes(v) ? 'unmeasured' : null;
}

const NOT_JUDGED_WHYS = Object.freeze(['no_read', 'unmeasured_verb', 'frame_context', 'bound', 'unresolved', 'unplaced', 'out_of_view', 'no_hit', 'other_site_frame', 'not_watched', 'scrolled', 'ancestor', 'host_light', 'too_large']);
const STATES = Object.freeze(['clear', 'covered', 'not_judged']);

/** THE VERDICT from the read's facts. `facts`:
 *    { frameContext, timedOut, resolved, placed, inView, targetFrame: 'top' | 'child' | 'oop',
 *      hit: { kind: 'same_frame' | 'other_frame' | 'owner', inside, label, pseudo, pseudoOwnerInside, dialog } }
 *  → { state: 'clear' | 'covered' | 'not_judged', role: 'dialog' | 'element' | null, why } */
function coverVerdict(facts) {
  const nj = (why) => ({ state: 'not_judged', role: null, why });
  const f = facts && typeof facts === 'object' ? facts : null;
  if (!f) return nj('no_read');
  if (f.notWatched) return nj('not_watched');
  if (f.frameContext) return nj('frame_context');
  if (f.tooLarge) return nj('too_large');   // B-8b15 stage 1 (主开发 r9092): a page's answer past the read's own socket bound (4 MiB), refused by that name
  if (f.timedOut) return nj('bound');
  // r8201 (1): a top page scrolled or zoomed — whether the browser's node-at-a-location call takes the viewport's or the document's
  // coordinates is MEASURED on the box (test-browser-x-picture ⑩'s scrolled scenes) before it is stood on; until then not judged
  if (f.scrolled) return nj('scrolled');
  if (f.resolved !== true) return nj('unresolved');
  if (f.placed !== true) return nj('unplaced');
  if (f.inView !== true) return nj('out_of_view');
  const h = f.hit && typeof f.hit === 'object' ? f.hit : null;
  if (!h || !h.kind) return nj('no_hit');
  const covered = () => ({ state: 'covered', role: h.dialog === true ? 'dialog' : 'element', why: null });
  if (h.kind === 'owner') return f.targetFrame === 'oop' ? nj('other_site_frame') : nj('no_hit');
  if (h.kind === 'other_frame') return covered();
  if (h.kind !== 'same_frame') return nj('no_hit');
  // r8212 (d): a pseudo-element owned by an ANCESTOR of the target (a backdrop, or a decoration) is told apart only by a measured fact —
  // the pseudo's own box wholly over the target's box (a backdrop) ⇒ covered; else not judged. Owned by the target or inside ⇒ clear
  if (h.pseudo === true) return h.pseudoOwnerInside === true ? { state: 'clear', role: null, why: null } : h.pseudoOwnerAncestor === true ? (h.pseudoCoversTarget === true ? covered() : nj('ancestor')) : covered();
  if (h.inside === true || h.label === true) return { state: 'clear', role: null, why: null };
  // r8201 (2): a hit that is an ANCESTOR of the target in the flat tree (a component's host, the target's own container) is a doubt,
  // never a cover — the press may well land inside
  if (h.ancestor === true) return nj('ancestor');
  // r8212 (2): a hit in the LIGHT tree of a host on the target's own chain (a closed root's slotted element answers no slot) is a doubt
  if (h.hostLight === true) return nj('host_light');
  return covered();
}

/** THE WALK, run ONCE in the watch's own isolated world of the hit's frame (r7995 (3): it reads only — no scroll, no focus, nothing
 *  the page can see). `this` = the target; `hit` = the hit node (null for a pseudo-element: its owner is the element at the point). It climbs the FLAT tree (r8201 (2)): a slotted
 *  node climbs to the slot it is assigned to (a component's button whose words are slotted text), else its parent, else a shadow root's host.
 *  r8212: a pseudo-element's owner is asked of the TARGET's OWN ROOT (its shadow root, a closed one too); a hit in the light tree of a
 *  host on the target's own chain is said (`hostLight`).
 *  → { inside, label, dialog, pseudoOwnerInside } — booleans only, never a value of the page (r7995 (4)). */
const COVER_WALK_FN = [
  'function (hit, px, py, pseudo) {',
  '  const t = this;',
  '  const up = (n) => (n ? (n.assignedSlot ? n.assignedSlot : n.parentNode ? n.parentNode : (n.nodeType === 11 && n.host ? n.host : null)) : null);',
  '  const within = (a, n) => { for (let x = n, i = 0; x && i < 4096; x = up(x), i++) if (x === a) return true; return false; };',
  '  const hosts = []; for (let x = t, i = 0; x && i < 4096; x = (x.parentNode || (x.nodeType === 11 ? x.host : null)), i++) if (x.nodeType === 11 && x.host) hosts.push(x.host);',
  '  const lightWithin = (a, n) => { for (let x = n, i = 0; x && i < 4096; x = x.parentNode, i++) if (x === a) return true; return false; };',
  '  let h = hit;',
  '  if (pseudo) { try { const root = t.getRootNode ? t.getRootNode() : null; h = root && typeof root.elementFromPoint === \'function\' ? root.elementFromPoint(px, py) : (t.ownerDocument || document).elementFromPoint(px, py); } catch (e) { h = null; } }',
  '  const inside = !!h && within(t, h);',
  '  let label = false;',
  '  try { const ls = t.labels ? Array.from(t.labels) : []; label = !!h && ls.some((l) => within(l, h)); } catch (e) { label = false; }',
  '  let dialog = false;',
  '  for (let x = h, i = 0; x && i < 4096; x = up(x), i++) {',
  '    if (x.nodeType !== 1 || !x.getAttribute) continue;',
  "    const ln = String(x.localName || '').toLowerCase(), r = String(x.getAttribute('role') || '').toLowerCase(), m = String(x.getAttribute('aria-modal') || '').toLowerCase();",
  "    if (ln === 'dialog' || r === 'dialog' || r === 'alertdialog' || m === 'true') { dialog = true; break; }",
  '  }',
  '  const ancestor = !!h && !inside && within(h, t);',
  '  const hostLight = !!h && !inside && hosts.some((H) => H !== h && lightWithin(H, h));',
  '  return { inside: pseudo ? false : inside, label: pseudo ? false : label, dialog, pseudoOwnerInside: pseudo ? inside : false, pseudoOwnerAncestor: pseudo ? ancestor : false, owner: !!h, ancestor: pseudo ? false : ancestor, hostLight: pseudo ? false : hostLight };',
  '}',
].join('\n');

/** THE PLACE of a child frame's target in the top page (probe ⑪'s, measured: the owner's content box + the target's centre in its
 *  frame's own viewport). Judged only when the owner's quad is upright, its size is the frame's own viewport (no transform) and the
 *  centre lies inside the frame's viewport. `owner` = a content quad [x1,y1,x2,y2,x3,y3,x4,y4] (top page); `local` = {x,y,w,h} the
 *  target's rect in the frame; `frame` = {w,h} its viewport → {placed, x, y} */
function placeInTop({ owner = null, local = null, frame = null } = {}) {
  const q = Array.isArray(owner) && owner.length === 8 && owner.every((v) => Number.isFinite(Number(v))) ? owner.map(Number) : null;
  const l = local && Number.isFinite(local.x) && Number.isFinite(local.y) && local.w > 0 && local.h > 0 ? local : null;
  const fr = frame && frame.w > 0 && frame.h > 0 ? frame : null;
  if (!q || !l || !fr) return { placed: false };
  const upright = q[1] === q[3] && q[2] === q[4] && q[5] === q[7] && q[0] === q[6];
  const w = q[2] - q[0], h = q[5] - q[1];
  if (!upright || Math.abs(w - fr.w) > 1 || Math.abs(h - fr.h) > 1) return { placed: false };
  if (!(l.x >= 0 && l.y >= 0 && l.x + l.w <= fr.w && l.y + l.h <= fr.h)) return { placed: false }; // r8201 (3): wholly in the frame's view
  const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
  return { placed: true, x: Math.round(q[0] + cx), y: Math.round(q[1] + cy), rect: { x: q[0] + l.x, y: q[1] + l.y, w: l.w, h: l.h } };
}
/** IN VIEW, WHOLLY (r8201 (3)): a non-empty rect lying wholly inside the viewport → its centre; else null (the driver may scroll a
 *  target not wholly in view before it presses, after the hub's look: not judged) */
function centreInView(rect, view) {
  const r = rect && rect.w > 0 && rect.h > 0 ? rect : null, v = view && view.w > 0 && view.h > 0 ? view : null;
  if (!r || !v) return null;
  if (!(r.x >= 0 && r.y >= 0 && r.x + r.w <= v.w && r.y + r.h <= v.h)) return null;
  return { x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2) };
}

// THE WORDS — closed: the cover's role only, never a site's name, a class word, a page's text or an address (r7995 (4)). The
// agent's sentence says what the driver's own refusal says (deal with the cover first), never where a press «would land» (r8038).
const COVER_WORD = Object.freeze({ dialog: 'a dialog', element: 'another element' });
function coverText(role) {
  const w = COVER_WORD[role] || COVER_WORD.element;
  return `The target is covered at its click point by ${w}: dismiss it or deal with it first, then press again. Nothing was pressed.`;
}
const STEP_WORDS = Object.freeze({
  dialog: 'Covered by a dialog — not pressed',
  element: 'Covered by another element — not pressed',
  not_judged: 'Not judged whether the target was covered',
  // r8576 (4): a read that did not end inside its bound (another site's frame that did not reply in time) — the person meets it on the step
  not_judged_bound: 'Not judged in time whether the target was covered',
});
function stepWord(cover) {
  const c = cover && typeof cover === 'object' ? cover : null;
  if (!c || !STATES.includes(c.state)) return '';
  if (c.state === 'covered') return STEP_WORDS[c.role === 'dialog' ? 'dialog' : 'element'];
  if (c.state === 'not_judged') return c.why === 'bound' ? STEP_WORDS.not_judged_bound : STEP_WORDS.not_judged;
  return '';
}
/** the record a step / an audit carries, bounded and closed (never a page's value) */
function coverRecord(v, ms) {
  const c = v && typeof v === 'object' ? v : null;
  if (!c || !STATES.includes(c.state)) return null;
  return { state: c.state, role: c.state === 'covered' ? (c.role === 'dialog' ? 'dialog' : 'element') : null, why: c.state === 'not_judged' && NOT_JUDGED_WHYS.includes(c.why) ? c.why : null, ms: Number.isFinite(Number(ms)) ? Math.max(0, Math.round(Number(ms))) : null };
}

/** THE REF ROAD's FRESHNESS (r8201 (7)): a ref is read only from the conversation's NEWEST snapshot, of THIS tab, not navigated since
 *  — the slot (`{ unknown, tid, seq }`) names this tab and the tab's refs are that snapshot's, taken at its present navigation */
function refsFresh({ slot = null, tabId = '', refs = null, navSeq = 0 } = {}) {
  return !!(slot && !slot.unknown && slot.tid && slot.tid === tabId && refs && refs.seq === slot.seq && (refs.navSeq ?? 0) === (navSeq || 0));
}

/** A PENDING snapshot's refs, read AS THEY STAND (r8478 (1): the cover read never writes the fill's record — no adoption): the slot names no
 *  tab yet, no tab mover came since its note (its epoch, before and after the read's own tab look), and THIS tab was in its scope at the
 *  note and has not navigated since (`navSeqAtNote`, the slot's own count for this tab) */
function pendingFresh({ slot = null, epoch0 = null, epoch1 = null, navSeqAtNote = null, navSeq = 0 } = {}) {
  return !!(slot && !slot.unknown && !slot.tid && Number.isInteger(slot.epoch) && slot.epoch === epoch0 && epoch0 === epoch1 && Number.isInteger(navSeqAtNote) && navSeqAtNote >= 0 && navSeqAtNote === (navSeq || 0));
}

module.exports = {
  PRESS_GUARDED, PRESS_UNMEASURED, guardOf, NOT_JUDGED_WHYS, STATES,
  coverVerdict, COVER_WALK_FN, placeInTop, centreInView, refsFresh, pendingFresh,
  COVER_WORD, coverText, STEP_WORDS, stepWord, coverRecord,
};
