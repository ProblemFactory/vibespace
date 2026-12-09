'use strict';
/**
 * row B-98ea unit 2d — THE VIEWPORT PICTURE of a linked holder's page, its PURE half (主开发 r9077 / r9191; the measures F1–F3).
 * THE LAW (the aim, not the claim — 主开发 r9750 (c)): nothing typed leaves the machine in a picture; where a cover cannot be proven for
 * the state at the capture, NOT TAKEN by name. WHAT THE COVER DOES: every form field's box is covered; what a page draws outside its
 * fields is the page's. Its named limits: an editor that draws its own text (a hidden field, lines painted in other elements, a
 * canvas), a page that echoes what was typed (a preview, a greeting, suggestions), a field that came and went inside the bracket.
 *
 *   · PICTURE_FIELDS — the closed DOM table of what holds a person's text or choice (every HTML input type named, textarea, select,
 *     an editable region, a designMode document): each «cover» (its box painted over before the picture leaves) or «shown» with its
 *     reason; a type the table does not name is refused (FIELD_UNKNOWN), never shown.
 *   · pictureReadSource() — the ONE read, run in an isolated world of its own: the visual viewport, the device ratio, every field's box,
 *     the focused field, an open list or picker (`:open`), a focused field the page marks invalid (its bubble paints inside the picture
 *     and no read sees it — measure F2/F2b), the frames by their names (iframe, frame, fencedframe, portal) and every object whose own
 *     window is set (C6 fact D — read in the page's world, so it only ever ADDS a refusal).
 *   · ratioVerdict / bracketVerdict / sizeVerdict / readVerdict — the numbers a picture must hold before and after its capture.
 *   · closedShadowRoots / pierceFacts — the pierced document's closed shadow roots and FRAME OWNERS (the browser's own word, r9750);
 *     a TEMPLATE's content is inert (never drawn, in no frame tree): nothing inside it counts (r9999). C6 (主开发 r10078): an object or
 *     an embed is a DOCUMENT when ANY of the browser's facts says so — A a frame id of its OWN in the pierce (never the top's), B a child
 *     in the top's frame tree, C an attached frame target standing, D (the page's world) an object's own window; one no fact names (a
 *     picture, a plugin with nothing, its fallback) is the page's and is taken, its fallback fields covered as any field.
 *   · PICTURE_BOUNDS.workerHeapMb — the two workers' memory bound, in ONE place (the take's socket, the cover).
 * No I/O here: the capture, the cover on the bytes and the road are the keeper's and the door's (units C2–C4).
 */

/** THE HTML STANDARD's input types, every one (its `type` attribute's states) — the census holds PICTURE_FIELDS to exactly these */
const INPUT_TYPES = Object.freeze(['hidden', 'text', 'search', 'tel', 'url', 'email', 'password', 'date', 'month', 'week', 'time',
  'datetime-local', 'number', 'range', 'color', 'checkbox', 'radio', 'file', 'submit', 'image', 'reset', 'button']);

/** what each kind shows in its own box: «cover» = a person's typed text or choice (painted over), «shown» = the page's own words or a
 *  state with no text (left as painted), each with its reason */
const PICTURE_FIELDS = Object.freeze({
  input: Object.freeze({
    hidden: { as: 'shown', why: 'it paints nothing' },
    text: { as: 'cover', why: 'typed text' }, search: { as: 'cover', why: 'typed text' }, tel: { as: 'cover', why: 'typed text' },
    url: { as: 'cover', why: 'typed text' }, email: { as: 'cover', why: 'typed text' }, password: { as: 'cover', why: 'a secret' },
    date: { as: 'cover', why: 'a chosen date' }, month: { as: 'cover', why: 'a chosen month' }, week: { as: 'cover', why: 'a chosen week' },
    time: { as: 'cover', why: 'a chosen time' }, 'datetime-local': { as: 'cover', why: 'a chosen date and time' },
    number: { as: 'cover', why: 'typed digits' }, range: { as: 'cover', why: 'a chosen value' }, color: { as: 'cover', why: 'a chosen colour' },
    file: { as: 'cover', why: 'a chosen file\'s name' },
    checkbox: { as: 'shown', why: 'a state, no text' }, radio: { as: 'shown', why: 'a state, no text' },
    submit: { as: 'shown', why: 'the page\'s own label' }, image: { as: 'shown', why: 'the page\'s own picture' },
    reset: { as: 'shown', why: 'the page\'s own label' }, button: { as: 'shown', why: 'the page\'s own label' },
  }),
  textarea: { as: 'cover', why: 'typed text' },
  select: { as: 'cover', why: 'a chosen option' },
  editable: { as: 'cover', why: 'an editable region (contenteditable)' },
  designMode: { as: 'cover', why: 'a document in design mode (the whole viewport)' },
});

/** the field a read names → its row; an input type the table does not name (a new one, a typo the page wrote) → FIELD_UNKNOWN */
const FIELD_UNKNOWN = Object.freeze({ as: 'unknown', why: 'a kind of field this table does not name' });
function fieldRow(kind, type = '') {
  if (kind === 'input') { const t = String(type || 'text').toLowerCase(); return Object.prototype.hasOwnProperty.call(PICTURE_FIELDS.input, t) ? PICTURE_FIELDS.input[t] : FIELD_UNKNOWN; }
  return Object.prototype.hasOwnProperty.call(PICTURE_FIELDS, kind) && kind !== 'input' ? PICTURE_FIELDS[kind] : FIELD_UNKNOWN;
}

/** THE BOUNDS (r9191 (3), (6)) */
const PICTURE_BOUNDS = Object.freeze({
  wholeMs: 5000,          // the bracket whole: reads, the capture, reads
  readMs: 800,            // one read
  maxPixels: 4194304,     // 2048² — the header read before any decode (the largest measured capture, 2560 × 1600 = 4 096 000, passes)
  maxPngBytes: 12 * 1048576,   // before any inflate
  maxCoveredBytes: 4 * 1048576, // the picture after its cover, as it leaves
  ratioTolerance: 0.005,  // ±0.5 % — the image's height over the viewport's against dpr × scale (F1)
  boxSlackPx: 1,          // a field's box between the two reads, CSS px (and the pad of every cover box: both reads' boxes are painted)
  // 主开发 r9750 (f): THE WORKERS' MEMORY BOUND, one place — the take's socket (a pierced document and the capture's base64 parsed
  // there, never on the hub's loop: (d)) and the cover (≤ 2048² px decoded)
  workerHeapMb: Object.freeze({ take: 256, cover: 128 }),
  takeMs: 30000,          // the take's worker whole (the setup, two brackets, the socket's close) — past it: slow
});

/** the codes a refused picture answers (the asking side words each from its own table, src/peer-link.js CODE_WORDS) */
const PICTURE_CODES = Object.freeze(['picture_busy', 'picture_too_large', 'picture_unreadable']);
/** why a picture was NOT TAKEN (picture_unreadable's closed reasons: logged and counted on the owning side, never page text) */
const UNREADABLE_WHYS = Object.freeze({
  ratio: 'the picture\'s pixels do not match the page\'s own window at its device ratio (a scroll bar is inside the window: a page that scrolls sideways is taken), or the scale that places the cover is not the page\'s own (the layout metrics and the read saw two scales)',
  moved: 'the page changed between the reads around the capture',
  slow: 'a read or the bracket passed its bound',
  open_field: 'a list or picker is open — it may paint outside its own box',
  invalid_focus: 'a field the page marks invalid is focused — its bubble paints inside the picture and no read sees it',
  unknown_field: 'a kind of field the table does not name is on the page',
  design_mode: 'the page is a document in design mode',
  read_failed: 'the page could not be read before the capture',
  frame: 'the page holds a frame (an iframe, a frame, a fenced frame or a portal; an object or an embed the browser says holds a document — a frame id of its own, a child frame, a frame target, an object\'s own window — or the browser said one came or went inside the bracket): its fields are out of this read\'s reach until frames are read',
  field_changed: 'a field changed its kind or type between the reads around the capture',
  shadow: 'a closed part of the page (a closed shadow root) holds what no read can see',
  secret_on_page: 'a secret the vault filled stands on this profile — the page may paint it where no field\'s box covers it',
});

/** the ratio of one capture (F1; 主开发 r9891): the picture is the WINDOW — the page's inner width and height (a scroll bar on either axis
 *  INSIDE it) times its device ratio, on BOTH axes, ±0.5 %; a true mismatch (another session's emulation, a picture of something else) is
 *  refused. A read with no inner size judges the visual viewport × its scale (the measured pinch: 346.5 × 2 = the window's 693). Each
 *  box is mapped by the scale × the device ratio (`ratio`). The visual viewport alone left a horizontal scroll bar out of the window
 *  and refused every page that scrolls sideways (the fourth real read: 798 against 813).
 *  主开发 r9999: THE SCALE THAT PLACES THE COVER IS CHECKED — the window holds the picture whatever the scale, so the layout metrics'
 *  scale (`scale`, the one that maps every box) must be the read's own visual viewport scale (`readScale`), ±0.5 %, whenever the
 *  window judges or the read's scale is handed: a pinch the two readers saw apart is refused (ratio), never mapped */
function ratioVerdict({ scale, dpr, viewportH, imageH, innerH, innerW, imageW, readScale } = {}) {
  const s = Number(scale), d = Number(dpr), ih = Number(imageH);
  const winH = Number(innerH) > 0 ? Number(innerH) : Number(viewportH) * s;
  if (!(s > 0) || !(d > 0) || !(winH > 0) || !(ih > 0)) return { ok: false, why: 'ratio', error: 'a number of the capture was not read' };
  const rs = Number(readScale), scaleOff = rs > 0 ? Math.abs(s - rs) / rs : Infinity;
  if ((Number(innerH) > 0 || readScale !== undefined) && !(scaleOff <= PICTURE_BOUNDS.ratioTolerance)) return { ok: false, why: 'ratio', error: 'the scale that places the cover is not the read\'s own', scale: s, readScale: rs > 0 ? rs : null };
  const offH = Math.abs(ih / winH - d) / d;
  const winW = Number(innerW), iw = Number(imageW);
  const offW = winW > 0 && iw > 0 ? Math.abs(iw / winW - d) / d : 0;
  const off = Math.max(offH, offW);
  return off <= PICTURE_BOUNDS.ratioTolerance ? { ok: true, ratio: s * d, want: d, got: ih / winH } : { ok: false, why: 'ratio', ratio: ih / winH, want: d, off };
}

/** the size of a capture from its PNG header, BEFORE any decode; and of the covered picture as it leaves */
function sizeVerdict({ width, height, bytes, covered = false } = {}) {
  const w = Number(width), h = Number(height), b = Number(bytes);
  if (!(w > 0) || !(h > 0) || !(b > 0)) return { ok: false, code: 'picture_unreadable', why: 'read_failed' };
  if (!covered && (w * h > PICTURE_BOUNDS.maxPixels || b > PICTURE_BOUNDS.maxPngBytes)) return { ok: false, code: 'picture_too_large' };
  if (covered && b > PICTURE_BOUNDS.maxCoveredBytes) return { ok: false, code: 'picture_too_large' };
  return { ok: true };
}

/** ONE READ judged alone: a field the table does not name, an open list or picker, a focused field marked invalid, design mode —
 *  each refuses (NOT TAKEN by name); else the boxes to cover */
function readVerdict(read) {
  const r = read && typeof read === 'object' ? read : null;
  if (!r || !r.viewport || !(Number(r.dpr) > 0)) return { ok: false, why: 'read_failed' };
  if (r.designMode) return { ok: false, why: 'design_mode' };
  // a frame is read by C6 (the top's pierce or its own session): until then NOT TAKEN
  if (Array.isArray(r.frames) && r.frames.length) return { ok: false, why: 'frame' };
  // 主开发 r9750: THE BROWSER's OWN WORD — the frame tree's children and every frame owner of the pierced document (the owning side's);
  // C6 (r10078): an attached frame target STANDING at the read (another site's document lives in its own process, in no frame tree)
  if (Number(r.childFrames) > 0 || Number(r.owners) > 0 || Number(r.targets) > 0) return { ok: false, why: 'frame' };
  // C3: a CLOSED shadow root (counted by the owning side's pierce of the document, never by the page world, which cannot see one) may
  // hold a field no read reaches — NOT TAKEN by name. Judged AFTER the frames (C6, the rule's read at 02bb51790: the PDF viewer keeps a
  // closed root inside its OWN frame's document — that root is the frame's, and the page is refused as a frame, by its true name)
  if (Number(r.closed) > 0) return { ok: false, why: 'shadow' };
  const fields = Array.isArray(r.fields) ? r.fields : [];
  // C3: a box is read in the LAYOUT viewport's space; the capture is of the VISUAL viewport (F1: a pinch ×2 pictured 525 × 346.5 CSS
  // px) — its offset is taken off, so the box lands where the picture shows it
  const vx = Number(r.viewport.x) || 0, vy = Number(r.viewport.y) || 0;
  const cover = [];
  for (const f of fields) {
    const row = fieldRow(f && f.kind, f && f.type);
    if (row === FIELD_UNKNOWN) return { ok: false, why: 'unknown_field' };
    if (f.open === true) return { ok: false, why: 'open_field' };
    if (f.focused === true && f.invalid === true) return { ok: false, why: 'invalid_focus' };
    if (row.as === 'cover' && f.box && Number(f.box.w) > 0 && Number(f.box.h) > 0) cover.push({ x: Number(f.box.x) - vx, y: Number(f.box.y) - vy, w: Number(f.box.w), h: Number(f.box.h) });
  }
  return { ok: true, cover };
}

/** UNIT 2e (主开发 r10255, r10301 (2), r10432): A PICTURE OF ONE PART — the codes it is refused by, each crossing to the asking side,
 *  which words each with what to ask instead (src/peer-link.js CODE_WORDS): the part could not be confirmed (no name, the generic role,
 *  a read-back that differs or fails), was not found (Chrome's own roles of six input kinds are never found by a ref), is a field or
 *  lies inside one, is outside the window, or the snapshot that named it no longer stands for the tab (no snapshot, the tab changed or
 *  navigated, a ref it does not hold) */
const PART_CODES = Object.freeze(['picture_part_unconfirmed', 'picture_part_not_found', 'picture_part_field', 'picture_part_outside', 'picture_part_stale', 'picture_part_zoomed']);   // r10646 R3: + zoomed (a pinch: not measured, not served)
/** ONE PART judged on ONE read (PURE): `box` the part's border box in the read's own space (the visual viewport's offset taken off, as
 *  every field's box is), `win` the window a person sees (the visual viewport's own width and height: the scroll bars taken — measure
 *  (b), r10432: a crop is clipped by the layout metrics' visible window, never by the page's inner size), `cover` the boxes readVerdict
 *  covers — THE ONE TABLE (PICTURE_FIELDS by fieldRow): a part is judged by the rows the whole picture reads, never by a second list.
 *  A part whose box IS a covered field's box or lies INSIDE one (within boxSlackPx) is refused (field); a part that holds or meets a
 *  covered field is taken, that field covered inside the crop as the whole picture covers it; a part with no box in the window is
 *  refused (outside); else the crop = the box cut to the window. → {ok:true, crop} | {ok:false, code} */
function partVerdict({ box, win, cover, view = null } = {}) {
  const b = box && typeof box === 'object' ? { x: Number(box.x), y: Number(box.y), w: Number(box.w), h: Number(box.h) } : null;
  const W = Number(win && win.w), H = Number(win && win.h);
  if (!b || ![b.x, b.y, b.w, b.h].every(Number.isFinite) || !(W > 0) || !(H > 0)) return { ok: false, code: 'picture_unreadable', why: 'read_failed' };
  // r10646 R3: WHAT WAS NOT MEASURED IS NOT SERVED — measure (b) read the box model against the window at three device ratios and two
  // scroll places, never under a pinch: where the visual viewport's scale is not one or its offset not nought, a part is refused by name
  // (the whole picture stands as 2d takes it). A view not handed (an older caller) is judged as one at nought
  if (view && (Number(view.scale) !== 1 || (Number(view.x) || 0) !== 0 || (Number(view.y) || 0) !== 0)) return { ok: false, code: 'picture_part_zoomed' };
  const x0 = Math.max(0, b.x), y0 = Math.max(0, b.y), x1 = Math.min(W, b.x + b.w), y1 = Math.min(H, b.y + b.h);
  if (!(b.w > 0) || !(b.h > 0) || !(x1 > x0) || !(y1 > y0)) return { ok: false, code: 'picture_part_outside' };
  const s = PICTURE_BOUNDS.boxSlackPx;
  const within = (a, c) => a.x >= c.x - s && a.y >= c.y - s && a.x + a.w <= c.x + c.w + s && a.y + a.h <= c.y + c.h + s;
  for (const c0 of Array.isArray(cover) ? cover : []) {
    const c = { x: Number(c0 && c0.x), y: Number(c0 && c0.y), w: Number(c0 && c0.w), h: Number(c0 && c0.h) };
    if ([c.x, c.y, c.w, c.h].every(Number.isFinite) && within(b, c)) return { ok: false, code: 'picture_part_field' };
  }
  return { ok: true, crop: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}
/** the part's box in the two reads around the capture (r10255 line 5): within boxSlackPx on every edge, or it moved (once more, then
 *  NOT TAKEN by 2d's own word) */
function partStill(a, b) {
  const s = PICTURE_BOUNDS.boxSlackPx, near = (p, q) => Number.isFinite(Number(p)) && Number.isFinite(Number(q)) && Math.abs(Number(p) - Number(q)) <= s;
  return !!a && !!b && near(a.x, b.x) && near(a.y, b.y) && near(a.w, b.w) && near(a.h, b.h);
}

/** THE BRACKET (r9191 (3)): the two reads around the capture agree — the viewport, its scale, the device ratio, the focused field, every
 *  field's box (within one CSS px), the frames — and kept to their bounds; else NOT TAKEN (moved / slow) */
function bracketVerdict(before, after, { wholeMs = 0, readsMs = [] } = {}) {
  if (!(Number(wholeMs) <= PICTURE_BOUNDS.wholeMs) || (Array.isArray(readsMs) ? readsMs : []).some((m) => !(Number(m) <= PICTURE_BOUNDS.readMs))) return { ok: false, why: 'slow' };
  const a = before || {}, b = after || {};
  const va = a.viewport || {}, vb = b.viewport || {};
  if (va.w !== vb.w || va.h !== vb.h || va.scale !== vb.scale || a.dpr !== b.dpr || (Number(va.iw) || 0) !== (Number(vb.iw) || 0) || (Number(va.ih) || 0) !== (Number(vb.ih) || 0)) return { ok: false, why: 'moved' };
  if ((Number(va.x) || 0) !== (Number(vb.x) || 0) || (Number(va.y) || 0) !== (Number(vb.y) || 0)) return { ok: false, why: 'moved' };   // C3: a pan of the visual viewport
  if ((Number(a.closed) || 0) !== (Number(b.closed) || 0)) return { ok: false, why: 'moved' };
  if ((Number(a.childFrames) || 0) !== (Number(b.childFrames) || 0) || (Number(a.owners) || 0) !== (Number(b.owners) || 0)) return { ok: false, why: 'frame' };
  if ((a.focus || null) !== (b.focus || null)) return { ok: false, why: 'moved' };
  const fa = Array.isArray(a.fields) ? a.fields : [], fb = Array.isArray(b.fields) ? b.fields : [];
  if (fa.length !== fb.length) return { ok: false, why: 'moved' };
  const near = (x, y) => Math.abs(Number(x) - Number(y)) <= PICTURE_BOUNDS.boxSlackPx;
  for (let i = 0; i < fa.length; i++) {
    const p = (fa[i] && fa[i].box) || {}, q = (fb[i] && fb[i].box) || {};
    if (!near(p.x, q.x) || !near(p.y, q.y) || !near(p.w, q.w) || !near(p.h, q.h)) return { ok: false, why: 'moved' };
    if ((fa[i] && fa[i].kind) !== (fb[i] && fb[i].kind) || ((fa[i] && fa[i].type) || null) !== ((fb[i] && fb[i].type) || null)) return { ok: false, why: 'field_changed' };   // r9750 (a)
  }
  const fra = JSON.stringify(Array.isArray(a.frames) ? a.frames : []), frb = JSON.stringify(Array.isArray(b.frames) ? b.frames : []);
  if (fra !== frb) return { ok: false, why: 'moved' };
  return { ok: true };
}

/** 主开发 r9750 / r9834: ONE WALK of a pierced document → { closed, owners, named }: its CLOSED shadow roots and its FRAME OWNERS — an
 *  element of a frame element's name, or one that holds a document — counted through every shadow root and frame. A frame id ALONE is
 *  no owner: the real browser puts its frame's id on every document's own root element (r9834: on a real Chrome every page was refused
 *  as a frame) — A PAGE WITH NO FRAME IS NEVER REFUSED AS ONE. 主开发 r9999: a TEMPLATE's content is inert — never drawn, in no frame
 *  tree, nothing typed shows from it — so it is never walked: an iframe kept in a template until a click (a shop's video, a consent
 *  embed) is no frame owner. C6 (主开发 r10078, measured on Chrome 158 at dd2d4f25a): an OBJECT or EMBED is an owner only by FACT A —
 *  a frame id of its OWN on the element (the top's is `top`; not read ⇒ any frame id counts) — or a document it holds; never by its
 *  name (a picture draws with no frame). `named`: the owners' names (≤ 8), said on the owning side only */
const FRAME_OWNER_NAMES = Object.freeze(['IFRAME', 'FRAME', 'FENCEDFRAME', 'PORTAL']);   // frames by their names
const DOC_HOLDER_NAMES = Object.freeze(['OBJECT', 'EMBED']);   // C6: a document or a picture, by the browser's own facts
function pierceFacts(root, { top = null } = {}) {
  let closed = 0, owners = 0; const named = [];
  const st = root && typeof root === 'object' ? [root] : [];
  while (st.length) {
    const x = st.pop();
    if (!x || typeof x !== 'object') continue;
    const nm = String(x.nodeName || '').toUpperCase();
    const ownFrame = DOC_HOLDER_NAMES.includes(nm) && !!x.frameId && x.frameId !== top;   // C6 fact A (r10078)
    if (FRAME_OWNER_NAMES.includes(nm) || ownFrame || (x.contentDocument && nm !== '#DOCUMENT')) { owners++; if (named.length < 8) named.push(nm); }
    for (const c of (Array.isArray(x.children) ? x.children : [])) st.push(c);
    for (const sr of (Array.isArray(x.shadowRoots) ? x.shadowRoots : [])) { if (sr && sr.shadowRootType === 'closed') closed++; st.push(sr); }
    if (x.contentDocument) st.push(x.contentDocument);
  }
  return { closed, owners, named };
}
/** C3: the CLOSED shadow roots of a document read with pierce (CDP DOM.getDocument depth -1) — the page world cannot see one; the
 *  user agent's own (a field's insides) are not counted, nor one inside a template's inert content. Walked with a stack (no depth limit of the call's own) */
function closedShadowRoots(root) {
  let n = 0;
  const st = root && typeof root === 'object' ? [root] : [];
  while (st.length) {
    const x = st.pop();
    if (!x || typeof x !== 'object') continue;
    for (const c of (Array.isArray(x.children) ? x.children : [])) st.push(c);
    for (const sr of (Array.isArray(x.shadowRoots) ? x.shadowRoots : [])) { if (sr && sr.shadowRootType === 'closed') n++; st.push(sr); }
    if (x.contentDocument) st.push(x.contentDocument);   // a template's content: inert, never walked (r9999)
  }
  return n;
}

/** THE ONE READ's source, for an isolated world of its own (returns a plain object by value): no page script runs it, none sees it */
function pictureReadSource() {
  return `(() => {
  const vv = window.visualViewport;
  const m = (el, s) => { try { return el.matches(s); } catch (e) { return false; } };
  const out = { viewport: { w: vv ? vv.width : innerWidth, h: vv ? vv.height : innerHeight, scale: vv ? vv.scale : 1, x: vv ? vv.offsetLeft : 0, y: vv ? vv.offsetTop : 0, iw: innerWidth, ih: innerHeight }, dpr: devicePixelRatio, designMode: String(document.designMode).toLowerCase() === 'on', focus: null, fields: [], frames: [] };
  let a = document.activeElement;
  while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
  const roots = [document];
  for (let k = 0; k < roots.length; k++) for (const el of roots[k].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const kindOf = (el) => { const n = el.nodeName.toLowerCase(); if (n === 'input' || n === 'textarea' || n === 'select') return n; if (el.isContentEditable && (!el.parentElement || !el.parentElement.isContentEditable)) return 'editable'; return null; };
  let i = 0;
  for (const root of roots) for (const el of root.querySelectorAll('input, textarea, select, [contenteditable]')) {
    const kind = kindOf(el); if (!kind) continue;
    const r = el.getBoundingClientRect();
    const f = { kind, type: kind === 'input' ? String(el.type || 'text').toLowerCase() : null, box: { x: r.left, y: r.top, w: r.width, h: r.height }, open: m(el, ':open'), invalid: m(el, ':invalid'), focused: el === a };
    if (f.focused) out.focus = 'f' + i;
    out.fields.push(f); i++;
  }
  for (const root of roots) for (const fr of root.querySelectorAll('iframe, frame, fencedframe, portal')) { const r = fr.getBoundingClientRect(); out.frames.push({ x: r.left, y: r.top, w: r.width, h: r.height, src: (() => { try { return new URL(fr.src, location.href).origin; } catch (e) { return null; } })() }); }
  for (const root of roots) for (const ob of root.querySelectorAll('object')) { let w = true; try { w = ob.contentWindow; } catch (e) { w = true; } if (w !== null && w !== undefined) { const r = ob.getBoundingClientRect(); out.frames.push({ x: r.left, y: r.top, w: r.width, h: r.height, src: (() => { try { return new URL(ob.data, location.href).origin; } catch (e) { return null; } })() }); } }   // C6 fact D: only ever ADDS a refusal
  return out;
})()`;
}

module.exports = { INPUT_TYPES, PICTURE_FIELDS, FIELD_UNKNOWN, fieldRow, PICTURE_BOUNDS, PICTURE_CODES, PART_CODES, partVerdict, partStill, UNREADABLE_WHYS, ratioVerdict, sizeVerdict, readVerdict, bracketVerdict, closedShadowRoots, pierceFacts, FRAME_OWNER_NAMES, DOC_HOLDER_NAMES, pictureReadSource };
