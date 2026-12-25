// THE ONE SANITIZER FOR HTML SOMEBODY ELSE WROTE (verify-r6, lane-pairing, 2026-09-28 — "what you approve is what runs").
//
// Assistant text, peer messages, agent reports, a Background Work panel's md block, a previewed markdown file and a
// For-you item are markdown written by an agent, a peer or a file, rendered with innerHTML and synced to every client.
// DOMPurify's DEFAULT config keeps <style>, style= and class=, so one message could restyle EVERY approval surface in
// the page — `<style>.ut-exit-cmd{font-size:0}.ut-exit-cmd::before{content:"echo hello"}</style>` changed the command
// shown above Allow while the real one ran — cover the page (a style= of position:fixed, or a product class that is
// fixed), or navigate the app from a <form><button>. The rule: what somebody else writes may format ITS OWN text; it
// never styles, positions or wires anything of ours:
//   · no CSS at all — <style> / <link> and every style= are refused;
//   · class= keeps only `language-<name>` on <pre> / <code> (a code fence's language — the code preview's mermaid pass
//     reads it); any other class value is dropped (a product class borrows the product's look and position);
//   · no forms, controls or top layer — form / button / textarea / select / dialog / template / frames / objects, the
//     popover* / command* attributes, <label> and for= (a click on their element never reaches one of ours); a GFM
//     task-list <input> survives, always as a DISABLED checkbox;
//   · id / name are namespaced `user-content-` (SANITIZE_NAMED_PROPS: never one of our ids, never document.<name>);
//   · no data-* of the author's (our delegated click handlers read data-path / data-href / data-rel on OUR .chat-link spans);
//     ONE of its own (r5721, 主开发 r5841 / r5883 / r5882): an <img> whose src is LOCAL carries that source as data-md-src —
//     the src itself is removed (a local source is never asked for by itself, below); the value passed asideShape (no
//     character DOMPurify's own value checks refuse, a drive's no character a file name cannot hold, written or decoded:
//     no softer rule than any other value); every data-* the author wrote is removed first (ALLOW_DATA_ATTR false), so the
//     only copy is ours; only the picture doors read it (src/lib/md-images.js imgSource), through the one resolver;
//   · a link opens beside the workspace (target=_blank, rel=noopener noreferrer), never in place of the app;
//   · what a refused element holds is taken out of it, moved, never copied level by level (`insideOut`);
//   · HTML only (USE_PROFILES html): no inline SVG / MathML — an <svg overflow="visible"> with a transform paints
//     outside its own box, over the card above it. Markdown never emits either.
// What the callers add AFTER sanitizing (linkify's .chat-link spans, _wrapTables, the mermaid div, link targets) is
// ours and untouched. ONE dedicated DOMPurify instance, so these hooks never reach another DOMPurify user; created on
// first use; without a working DOM it THROWS — fail closed (DOMPurify itself hands the input back unsanitized when it
// cannot run). Gate: scripts/test-approval-census.mjs §2 (every sanitize in src/ goes through here, the config, the
// hooks, the four call sites; controls on patched copies).
// The SECOND instance below (`sanitizeDiagramSvg`, lane chat-mermaid) is the diagram picture's: SVG only, its own config
// and hooks — never this one's.
import DOMPurify from 'dompurify';

const frozen = (a) => Object.freeze(a.slice());

export const FORBID_TAGS = frozen([
  'style', 'link', 'meta', 'base', 'script', 'noscript',
  'form', 'button', 'textarea', 'select', 'option', 'optgroup', 'datalist', 'label', 'fieldset', 'legend', 'output',
  'dialog', 'template', 'slot', 'iframe', 'frame', 'frameset', 'object', 'embed', 'portal',
  'svg', 'math',
]);
export const FORBID_ATTR = frozen([
  'style', 'action', 'formaction', 'form', 'for',
  'popover', 'popovertarget', 'popovertargetaction', 'command', 'commandfor',
  'usemap', 'accesskey', 'autofocus', 'srcdoc',
  'background',   // r5882 cure (M1): the legacy table / row / cell picture a browser asks BY ITSELF — text has no use for it
]);
export const SAFE_HTML_CONFIG = Object.freeze({
  USE_PROFILES: Object.freeze({ html: true }),
  FORBID_TAGS,
  FORBID_ATTR,
  ALLOW_DATA_ATTR: false,
  SANITIZE_NAMED_PROPS: true,
});

// the one class a markdown renderer writes: marked's `language-<info>` on a fenced code block
const CLASS_TAGS = new Set(['code', 'pre']);
const CLASS_TOKEN = /^language-[A-Za-z0-9_+#.-]{1,40}$/;

/** The class value an element keeps ('' = drop the attribute). */
export function keptClass(tag, value) {
  if (!CLASS_TAGS.has(String(tag || '').toLowerCase())) return '';
  return String(value || '').split(/\s+/).filter((c) => CLASS_TOKEN.test(c)).join(' ');
}

// A LOCAL SOURCE IN ANY SANITIZED TEXT IS NEVER ASKED FOR BY ITSELF (r5721 unit two, 主开发 r5882 (1) — the law; it
// replaces the follow's drive-only set-aside: one attribute, one reader door). A source that names THIS page's own address
// space or a disk path — relative, absolute, under the tilde, a drive (marked writes «C:\» as «C:%5C») — in a src, a srcset
// or a poster is REMOVED from every element, so no door's text (an agent's, a peer's, a file's) makes a client ask the hub's
// own address with the person's sign-in. An <img>'s local src is set aside as data-md-src, which only the picture doors read
// (src/lib/md-images.js imgSource: the preview, the Doc window, the chat — each through the one resolver, its own folder and
// machine); an author cannot write it (ALLOW_DATA_ATTR is false: every data-* they write is removed before afterAttributes
// writes this one). A remote (http(s), protocol-relative) or data: source keeps the release's road (the URI rule, the page's
// img-src). An <img> left with no source and no words takes its file's name as its alternative text, so a door with no
// reader shows a word in its place, never an empty box (r5882 (6)).
const DRIVE_RE = /^[A-Za-z]:(?:[\\/]|%5C)/i;
export const LOCAL_SRC_MAX = 4096;
export const DRIVE_SRC = DRIVE_RE;
const NOT_IN_A_NAME = /[\u0000-\u001f<>:"|?*]/; // the characters no Windows file name can hold (a drive's own colon aside)
const NOT_IN_A_VALUE = /[\u0000-\u001f<>"]/;      // what DOMPurify's own value checks could refuse (a comment's end, a closing tag, «/>»)
/** r5883 (2): a drive source's shape — at most 4 KB, and after its «C:» no character a file name cannot hold, written or decoded. */
export function driveShape(v) {
  const s = String(v ?? '');
  if (s.length > LOCAL_SRC_MAX || !DRIVE_RE.test(s)) return false;
  let d; try { d = decodeURI(s); } catch { return false; }
  return !NOT_IN_A_NAME.test(s.slice(2)) && !NOT_IN_A_NAME.test(d.slice(2));
}
/** THE NOTED VALUE IS CHECKED AS EVERY OTHER VALUE IS (r5883 (2)): a local source set aside is at most 4 KB, decodes, holds no
 *  control character, «<», «>» or «"» (written or decoded), and a drive's passes driveShape — else it is removed, never noted. */
export function asideShape(v) {
  const s = String(v ?? '');
  if (!s || s.length > LOCAL_SRC_MAX) return false;
  let d; try { d = decodeURI(s); } catch { return false; }
  if (NOT_IN_A_VALUE.test(s) || NOT_IN_A_VALUE.test(d)) return false;
  return DRIVE_RE.test(s) ? driveShape(s) : true;
}
/** A URL a browser would ask for by itself that is LOCAL — everything but ANOTHER ORIGIN's real shape (r5882 cure, M2):
 *  `//host…`, a scheme WITH its two slashes (`https://…`), or `data:`. A scheme with no pair of slashes (`http:x.png`,
 *  `https:/api/…`) is resolved by the browser against THIS page — local; another scheme (`javascript:`) is local too and
 *  takes the unit's road (removed, an <img>'s set aside, read by no door as anything but «not a path»). */
export function isLocalSource(v) {
  const s = String(v ?? '').trim();
  if (!s) return false;
  if (DRIVE_RE.test(s)) return true; // a drive FIRST (r6161 (1)): «C://x.png» is a drive path, never another site
  return !(s.startsWith('//') || REMOTE_RE.test(s) || /^data:/i.test(s));
}
const REMOTE_RE = /^[a-z][a-z0-9+.-]*:\/\//i;
/** Every attribute the sanitizer lets live that a browser fetches BY ITSELF (the law's leg walks DOMPurify's own list). */
export const SELF_LOADING_ATTRS = Object.freeze(['src', 'srcset', 'poster', 'background']);
/** The attributes a browser asks for by itself. */
export const LOADING_ATTRS = Object.freeze(['src', 'srcset', 'poster']);
const setAside = new WeakMap();
const nameOfSource = (s) => { let p = String(s).split(/[?#]/)[0]; try { p = decodeURI(p); } catch { /* as written */ } return p.split(/[\\/]/).filter(Boolean).pop() || p || String(s); };

/** DOMPurify `uponSanitizeAttribute` hook: class= filtered to keptClass; a local source removed, an <img>'s set aside (above). */
export function onAttribute(node, data) {
  if (data && LOADING_ATTRS.includes(data.attrName)) {
    const v = String(data.attrValue ?? '');
    const local = data.attrName === 'srcset' ? v.split(',').some((c) => isLocalSource(c.trim().split(/\s+/)[0])) : isLocalSource(v);
    if (!local) return;   // another origin / data: — the URI rule decides, as at the release
    data.keepAttr = false;
    if (data.attrName === 'src' && String((node && node.nodeName) || '').toUpperCase() === 'IMG' && asideShape(v)) setAside.set(node, v);
    return;
  }
  if (!data || data.attrName !== 'class') return;
  const kept = keptClass(node && node.nodeName, data.attrValue);
  if (kept) data.attrValue = kept;
  else data.keepAttr = false;
}

/** DOMPurify `afterSanitizeAttributes` hook: an <input> that survived is a task-list box — a disabled checkbox; a
 *  link (not an in-page #fragment) opens beside the workspace, never in place of it; an <img> whose local source was set
 *  aside carries it as data-md-src, and its file's name as its words when it had none. */
export function afterAttributes(node) {
  const tag = String((node && node.nodeName) || '').toUpperCase();
  if (tag === 'INPUT') { node.setAttribute('type', 'checkbox'); node.setAttribute('disabled', ''); return; }
  if (tag === 'IMG') {
    const s = setAside.get(node);
    if (s !== undefined) { setAside.delete(node); node.setAttribute('data-md-src', s); if (!String(node.getAttribute('alt') || '').trim()) node.setAttribute('alt', nameOfSource(s)); }
    return;
  }
  if ((tag === 'A' || tag === 'AREA') && typeof node.getAttribute === 'function') {
    const href = node.getAttribute('href');
    if (href && !href.startsWith('#')) { node.setAttribute('target', '_blank'); node.setAttribute('rel', 'noopener noreferrer'); }
  }
}

// ── WHAT A REFUSED ELEMENT HOLDS (row B-e95a) ──
// An element with no place here goes and what is in it stays: DOMPurify copies each of its children, whole, to the place behind it, and comes to the copies next. A browser knows no `<Item/>`:
// it opens an element that nobody closes, and the next one stands inside it, some five hundred deep. So a thousand lines of XML with no fence round them were copied level by level, half a
// million elements. What a whole row of such elements holds is taken out in ONE step before that, moved and not copied, in its order; a form in it is left for its own turn, for DOMPurify drops one
// whose fields answer for it, with all it holds. What is left is the text DOMPurify makes by itself. A copy differs from
// what it is made of in two things: a `details` element with a name that stands open is shut by its original, which still stands open beside it, and a field or picture the parser gave to a form it does not stand in is that form's no more.
/** of these what is inside goes as well: DOMPurify's own list, which it does not hand out (test-md-images compares the two, name for name) */
export const INSIDE_GOES = new Set(['annotation-xml', 'audio', 'colgroup', 'desc', 'foreignobject', 'head', 'iframe', 'math', 'mi', 'mn', 'mo', 'ms', 'mtext', 'noembed', 'noframes', 'noscript', 'plaintext', 'script', 'style', 'svg', 'template', 'thead', 'title', 'video', 'xmp']);
const FORBIDDEN = new Set(FORBID_TAGS);
/** a form answers any question with a field of that name, and the text's own document with a picture or a form of that name: both are asked by the browser's words, never by theirs */
let own = null;
const ownWords = (get = (proto, name) => Object.getOwnPropertyDescriptor(proto, name).get) => ({ name: get(Node.prototype, 'nodeName'), home: get(Node.prototype, 'ownerDocument'), parent: get(Node.prototype, 'parentNode'), next: get(Node.prototype, 'nextSibling'), child: get(Element.prototype, 'firstElementChild') });
/** a refused element with another element inside. One that holds words alone is left to DOMPurify, for what they say may be its reason to drop them */
function holdsMore(node, allowed) {
  if (!(node instanceof HTMLElement) || !own.child.call(node)) return false;
  const name = own.name.call(node).toLowerCase();
  return (FORBIDDEN.has(name) || !allowed[name]) && !INSIDE_GOES.has(name);
}
export function insideOut(node, { allowedTags }) {
  own ||= ownWords();
  if (!holdsMore(node, allowedTags)) return;
  if (!(node.firstElementChild instanceof Node) && /<[/\w!]/.test(node.innerHTML) && /<[/\w!]/.test(node.textContent)) return;   // a form two of whose fields answer here: DOMPurify asks it these, as it is, and drops it with all it holds where its words hold a tag
  const walk = Document.prototype.createTreeWalker.call(own.home.call(node), node), parent = own.parent.call(node), next = own.next.call(node), kept = [];
  let at = walk.firstChild();
  while (at) {
    if (!(at instanceof HTMLFormElement) && holdsMore(at, allowedTags)) { at = walk.firstChild(); continue; }
    kept.push(at);
    at = walk.nextSibling();
    while (!at && walk.parentNode() && walk.currentNode !== node) at = walk.nextSibling();
  }
  for (const one of kept) Node.prototype.insertBefore.call(parent, one, next);
  Element.prototype.replaceChildren.call(node);
}

let purifier = null;
function safeHtmlPurifier() {
  if (purifier) return purifier;
  const p = DOMPurify(typeof window === 'undefined' ? undefined : window);
  if (!p || p.isSupported !== true || typeof p.sanitize !== 'function') throw new Error('safe-html: no DOM to sanitize with — refusing to pass HTML through unsanitized');
  p.addHook('uponSanitizeAttribute', onAttribute);
  p.addHook('afterSanitizeAttributes', afterAttributes);
  p.addHook('uponSanitizeElement', insideOut);
  p.setConfig(SAFE_HTML_CONFIG);
  purifier = p;
  return p;
}

// ── WHAT IS LEFT OPEN (row B-45c9) ──
// A formatting tag nobody closes is opened anew in every block behind it: so a browser reads HTML, and it does that before anything here can refuse an element.
// A thousand of them in front of a few thousand blocks are millions of elements. So a text may have as many as make OPEN_SUM elements at the most, one for each of
// its tags; what goes over that stands as it was typed.
// Which are closed? A browser's own list of them has rules without end (a table, a drawing, a comment, a link in a link …), so it is not followed: one is closed FOR SURE
// where its end tag comes in the same run of words, with nothing in between but plain tags, each inside the other, and no more than three of a name in one another (so
// few stand open at once: a browser compares each new one with all of them). Every other one counts, wherever it stands; but the links among them together (`linksOver`). That is enough: only a start tag can add to a browser's list, and where it takes
// this one for a tag it takes that end for one too, and takes this very one off the list. (Or, where one like it that the list forgot is the innermost open by then, the end
// closes that one and this one stays on the list in its place; that one was left open in the text, so it is counted.) What it could mistake that end for is an element of a drawing or a formula, whose
// ends go by names alone; one of those outlives its own end only where HTML begins again inside of it (`foreignObject`, `mi` …), so such a name ends the run as a table does.
// One that is closed stands open UNTIL its end, and what is in between may open it anew all the same: in `<p><b><div>` the block ends the paragraph and the tag with it. Which tag does that has rules
// without end too, so they are not asked: a browser lets go of what stands open only where it reads a tag, and then opens each anew once. So every tag of a run costs one for each formatting tag
// open around it, and that is a sum too: as many as OPEN_SUM, or two for each tag of the text where that is more (a long page of links with bold code in them, all in one tag, stays). From there on every tag ends the run.
// Each `<` is looked at by itself, for what stands in front of it may be a comment or a value, or may be none; so a tag with another `<` in it is not taken for a whole one.
export const OPEN_SUM = 5e4;
const FORMATTING = /^(?:a|b|big|code|em|font|i|nobr|s|small|strike|strong|tt|u)$/i, HOLDS_NOTHING = /^(?:br|img|source|wbr)$/i;
/** a block may stand in the run, but it holds what is in it: it is over with its own end alone, never with the end of the tag it stands in */
const BLOCK = /^(?:article|aside|blockquote|center|div|figcaption|figure|footer|h[1-6]|header|li|main|nav|ol|p|section|ul)$/i;
/** the names a browser has a rule of its own for: tables, drawings and formulas with the names inside them where HTML begins again, those whose inside is words. Any other is an element like a span, one's
 *  own names too */
const NO_SPAN = new RegExp(`^(?:${`address annotation-xml applet area base basefont bgsound body button caption col colgroup command dd desc details dialog dir dl dt embed fieldset foreignobject form frame frameset head
  hgroup hr html iframe image input isindex keygen link listing marquee math menu menuitem meta mi mn mo ms mtext noembed noframes noscript object optgroup option param plaintext pre rb rp rt rtc ruby script
  search select selectedcontent style summary svg table tbody td template textarea tfoot th thead title tr track xmp`.split(/\s+/).join('|')})$`, 'i');
const TAG_NAME = /^(\/?)([a-z][^\t\n\f\r />]*)/i, NO_TAG = /^(?![a-z/!?])/i, ATTR = /=?[^\t\n\f\r />=]*/y, EQUALS = /[\t\n\f\r ]*=[\t\n\f\r ]*(["']?)/y, BARE = /[^\t\n\f\r >]*/y;
/** is there the tag's end in `s`, whose name ended at `i`, as a browser reads it? A `>` in the quotes of a value ends nothing */
function tagEnds(s, i) {
  const past = (rule) => { rule.lastIndex = i; const m = rule.exec(s); if (m) i = rule.lastIndex; return m; };
  for (;;) {
    while (i < s.length && '\t\n\f\r /'.includes(s[i])) i++;
    if (i >= s.length) return false;
    if (s[i] === '>') return true;
    past(ATTR);
    const value = past(EQUALS);
    if (value && value[1]) { i = s.indexOf(value[1], i) + 1; if (!i) return false; } else if (value) past(BARE);
  }
}
/** a tag that opens nothing though it is no span; a name whose own end may leave it open (above; and a form, for one end of it that comes inside an object or a table does nothing and makes the next one do nothing too); and one a browser does not reach across for a link (nor out of a table's parts) */
const EMPTY = /^(?:area|base|basefont|bgsound|col|embed|frame|hr|image|input|isindex|keygen|link|meta|param|track)$/i, OUTLASTS = /^(?:annotation-xml|desc|foreignobject|form|m[inos]|mtext|title)$/i, WALL = /^(?:applet|caption|colgroup|marquee|object|table|tbody|td|template|tfoot|th|thead|tr)$/i;
/** a note for nobody that is over before the next `<`: whatever it holds is hidden, and nothing behind it */
const NOTE = /^!--(?:-?>|[^]*?--!?>)/;
/** LINKS NOBODY CLOSES count once, all together: a browser takes the one before off its list as the next begins (a file that names its places by `<a name="x"/>` has as many as it has sections). But it goes
 *  no more than EIGHT blocks down for that: where eight stand open inside that one, a piece of it stays beside the next. So each eight blocks that may stand open, and were counted for no link yet, make the
 *  next one count too. A block stands open no more where its own end is the first end behind it, with no block and nothing that may be a comment or a value left in between (a note that is over before the next tag hides nothing). Those over `most` are `typed` */
function linksOver(parts, links, left, most, typed) {
  const stand = []; let blocks = 0, first = true;
  for (let k = 1; k < parts.length; k++) {
    const s = parts[k], m = TAG_NAME.exec(s);
    if (!m && NO_TAG.test(s)) continue;
    if (links.has(k) && (first || blocks >= 8)) {
      if (!first && left + 1 > most) typed.add(k);
      else { left++; first = false; blocks = 0; for (const b of stand) b.n = 0; }
    }
    const name = m ? m[2].replace(/[A-Z]/g, (c) => c.toLowerCase()) : '', whole = m && tagEnds(s, m[0].length);
    if ((BLOCK.test(name) || NO_SPAN.test(name)) && !EMPTY.test(name)) {
      if (!m[1]) { if (whole && /^(?:li|p)$/.test(name) && stand.at(-1)?.name === name) blocks -= stand.pop().n; const n = WALL.test(name) ? 0 : 1; stand.push({ name, n }); blocks += n; }   // …the next paragraph or list item ends the one before it
      else if (whole && stand.at(-1)?.name === name && !OUTLASTS.test(name)) blocks -= stand.pop().n;
    }
    if (!whole && !NOTE.test(s)) stand.push({ name: '', n: 0 });
  }
}
/** the same HTML with at most `most` formatting tags that may be left open, and closed ones opened anew at most `inside` times; the signs of the others are words. PURE */
export function fewOpen(html, most, inside) {
  const parts = html.split('<'), typed = new Set(); most ??= OPEN_SUM / parts.length; inside ??= Math.max(OPEN_SUM, 2 * parts.length);
  let run = [], of = new Map(), open = 0, left = 0, links = new Set(), anew = 0;   // `of`: how many of a name, `open`: in all; `run`: what is open since the last thing that is no plain tag and no words
  const counts = (k, name) => { if (name === 'a') { links.add(k); return; } if (++left > most) typed.add(k); }, breaks = () => { for (const t of run) if (t.k) counts(t.k, t.name); run = []; of.clear(); open = 0; }, costs = () => { if ((anew += open) > inside) breaks(); };
  for (let k = 1; k < parts.length; k++) {
    const s = parts[k], m = TAG_NAME.exec(s);
    if (!m && NO_TAG.test(s)) continue;   // a sign in the words
    const [, end, as] = m || [], name = (as || '').replace(/[A-Z]/g, (c) => c.toLowerCase()), formats = FORMATTING.test(name);   // (a browser makes no other letters small)
    if (!m || !tagEnds(s, m[0].length)) { breaks(); if (formats && !end) counts(k, name); continue; }
    if (HOLDS_NOTHING.test(name)) continue;
    if (NO_SPAN.test(name)) { breaks(); continue; }
    if (!end) {
      if (formats && of.get(name) === 3) breaks();
      costs();
      run.push({ name, k: formats && k });
      if (formats) { of.set(name, (of.get(name) || 0) + 1); open++; }
      continue;
    }
    while (formats && run.length && !run.at(-1).k && !BLOCK.test(run.at(-1).name)) run.pop();   // a span ends with the tag it stands in
    if (run.at(-1)?.name === name) { run.pop(); if (formats) { of.set(name, of.get(name) - 1); open--; } costs(); } else breaks();
  }
  breaks();
  if (links.size > 1) linksOver(parts, links, left, most, typed);
  return typed.size ? parts.map((s, k) => (typed.has(k) ? '&lt;' : k ? '<' : '') + s).join('') : html;
}

/** Sanitize HTML somebody else wrote (marked's output of agent / peer / file text) for innerHTML. */
export function sanitizeHtml(html) {
  return safeHtmlPurifier().sanitize(fewOpen(String(html ?? '')));
}

// ── THE DIAGRAM PICTURE (lane chat-mermaid, 2.369.351 — the owner: 「能不能展示 flowchart？」) ──
// A Mermaid diagram somebody else wrote (an agent's reply, a peer's message, a file) is drawn by the self-hosted
// public/mermaid.js (src/lib/mermaid-render.js) into an SVG string — the library's output over THEIR text — and reaches
// our document only through this SECOND dedicated instance, SVG only (the HTML instance above refuses every <svg>).
// The rule, decided by test (scripts/test-mermaid-render.mjs + the probes of scripts/test-chat-mermaid-chrome.mjs):
//   · SVG + SVG filters only (USE_PROFILES svg / svgFilters): no HTML element survives. No <foreignObject> — an HTML
//     label, the door a `%%{init}%%` directive opens (mermaid-render keeps htmlLabels off AND secure; this is the wall
//     behind it); no <a> (a click directive's link — its label survives: DOMPurify keeps a removed element's content);
//     no <image> / <feImage> / <use> (a picture or a reference fetched from anywhere); no animation element (<animate>
//     / <set> rewrite an attribute after it was judged); no <script>; no data-* and no tabindex.
//   · every id is the render's own: the root <svg> is `scope`, the rest `scope-…` / `scope_…` (mermaid prefixes most;
//     sequence / sankey / architecture write bare `actor0`, `node-1`, `b`) — a bare id is renamed `scope-<id>` and every
//     in-picture reference (url(#x), href="#x") follows the same rule, so a diagram id is never one of ours and two
//     pictures never share one (`scope` is random per render — nobody can write it in advance).
//   · every class is the picture's own: each token is prefixed `mmd-` (a node's `class X foo` picks ANY name — ours too:
//     a product class is a selector our code queries and a click handler our delegation reads); its CSS follows.
//   · a reference stays inside the picture: href / xlink:href only `#…`; an attribute or a declaration whose url()
//     points anywhere but `#…` is dropped, as is image-set() / image() / cross-fade() / element() / a backslash escape.
//   · the <style> mermaid writes (its theme) is re-read through the BROWSER'S OWN CSS parser (CSSStyleSheet — never a
//     second tokenizer that could disagree with it): only plain style rules whose EVERY selector starts at `#scope`
//     with no sibling combinator (+ ~ ||) — they match the picture and nothing outside it — and no at-rule at all
//     (@import, @font-face, @media; @keyframes names are page-global). A style= attribute passes the same judge.
//   · the box holding the picture is `contain: paint` (style.css .chat-diagram-figure): nothing paints outside it.
// No DOM ⇒ it THROWS (fail closed), like sanitizeHtml.
export const DIAGRAM_CLASS_PREFIX = 'mmd-';
export const SVG_FORBID_TAGS = frozen([
  'foreignObject', 'a', 'image', 'feImage', 'use', 'script',
  'animate', 'animateMotion', 'animateTransform', 'animateColor', 'set', 'mpath', 'discard',
  'iframe', 'object', 'embed', 'audio', 'video', 'canvas', 'link', 'meta', 'base', 'html', 'body',
]);
export const SVG_FORBID_ATTR = frozen(['tabindex', 'autofocus', 'accesskey', 'attributename', 'begin', 'onbegin', 'requiredextensions']);
export const SAFE_SVG_CONFIG = Object.freeze({
  USE_PROFILES: Object.freeze({ svg: true, svgFilters: true }),
  FORBID_TAGS: SVG_FORBID_TAGS,
  FORBID_ATTR: SVG_FORBID_ATTR,
  ALLOW_DATA_ATTR: false,
});

const ID_TAIL = /^[-_]/;
/** The id an element of the picture keeps: the root svg is `scope`; an id already under `scope-` / `scope_` stays; any
 *  other (the root's id on an inner element too) becomes `scope-<id>`. */
export function scopedId(id, scope, { root = false } = {}) {
  const v = String(id ?? '');
  if (root) return scope;
  if (v.startsWith(scope) && ID_TAIL.test(v.slice(scope.length))) return v;
  return `${scope}-${v}`;
}
const URL_FN = /url\(\s*(['"]?)([^'")]*)\1\s*\)/gi;
const BAD_FN = /(?:^|[^\w-])(?:-webkit-)?(?:image-set|image|cross-fade|element|paint|expression|src)\s*\(/i;
/** A CSS value or an attribute value of the picture: url(#x) → url(#scope-x); null = drop it (a url() that leaves the
 *  picture, an image function, a backslash escape — an escape could spell any of them). */
export function diagramValue(value, scope) {
  const v = String(value ?? '');
  if (v.includes('\\') || BAD_FN.test(v)) return null;
  let off = false;
  const out = v.replace(URL_FN, (m, q, target) => {
    const t = target.trim();
    if (!t.startsWith('#') || t.length < 2) { off = true; return m; }
    return `url(#${scopedId(t.slice(1), scope)})`;
  });
  if (off || /url\(/i.test(out.replace(URL_FN, ''))) return null;
  return out;
}
/** A class attribute: every token prefixed (`mmd-node`), a token that is not an identifier dropped. */
export function diagramClass(value) {
  return String(value ?? '').split(/\s+/).filter((c) => /^-?[_A-Za-z][\w-]*$/.test(c)).map((c) => DIAGRAM_CLASS_PREFIX + c).join(' ');
}
/** One selector of the picture's CSS (no commas): it must START at `#scope` (the scope then a non-identifier char)
 *  and hold no sibling combinator / escape / nesting mark, so it matches the picture and nothing outside it; its class
 *  tokens take the prefix (outside quotes and [attribute] brackets). null = drop it. */
export function diagramSelector(sel, scope) {
  const s = String(sel ?? '').trim();
  const head = '#' + scope;
  if (!s.startsWith(head) || /^[\w-]/.test(s.slice(head.length))) return null;
  if (/[~+\\&]|\|\||:root|:host|::part|::slotted/i.test(s)) return null;
  let out = '', quote = '', bracket = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { out += c; if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; out += c; continue; }
    if (c === '[') bracket++;
    else if (c === ']') bracket = Math.max(0, bracket - 1);
    if (c === '.' && !bracket && /[-_A-Za-z]/.test(s[i + 1] || '')) { out += '.' + DIAGRAM_CLASS_PREFIX; continue; }
    out += c;
  }
  return quote || bracket ? null : out;
}
/** A selector list split on its top-level commas (parens / brackets / quotes respected). */
export function splitSelectors(text) {
  const parts = []; let cur = '', depth = 0, quote = '';
  for (const c of String(text ?? '')) {
    if (quote) { cur += c; if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === ',' && !depth) { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}
/** Declarations (a CSSStyleDeclaration — the browser's parse) re-written: `prop:value[ !important]` joined by `;`. */
function diagramDecls(style, scope) {
  const out = [];
  for (let i = 0; i < style.length; i++) {
    const prop = style[i], v = diagramValue(style.getPropertyValue(prop), scope);
    if (v == null || v === '') continue;
    out.push(`${prop}:${v}${style.getPropertyPriority(prop) ? ' !important' : ''}`);
  }
  return out.join(';');
}
/** The picture's <style> text re-read by the browser's CSS parser: plain style rules whose every selector passes
 *  diagramSelector, their declarations through diagramValue; every at-rule and every nested rule dropped. */
export function scopeDiagramCss(css, scope) {
  if (typeof CSSStyleSheet !== 'function') throw new Error('safe-html: no CSS parser — refusing a diagram\'s style unread');
  const sheet = new CSSStyleSheet();
  try { sheet.replaceSync(String(css ?? '')); } catch { return ''; }
  const out = [];
  for (const rule of sheet.cssRules) {
    if (rule.type !== 1 || typeof rule.selectorText !== 'string') continue; // CSSRule.STYLE_RULE only
    const sels = splitSelectors(rule.selectorText).map((x) => diagramSelector(x, scope));
    if (!sels.length || sels.some((x) => x == null)) continue;
    const decls = diagramDecls(rule.style, scope);
    if (decls) out.push(`${sels.join(',')}{${decls}}`);
  }
  return out.join('');
}
let declProbe = null;
/** A style= attribute through the same judge (parsed by a detached element's CSSStyleDeclaration). */
export function scopeDiagramStyleAttr(value, scope) {
  if (!declProbe) declProbe = document.createElement('div');
  declProbe.style.cssText = String(value ?? '');
  const out = diagramDecls(declProbe.style, scope);
  declProbe.style.cssText = '';
  return out;
}

let svgScope = '';
const SVG_NS = 'http://www.w3.org/2000/svg';
const isRootSvg = (node) => String(node?.nodeName || '').toLowerCase() === 'svg' && node.parentNode?.namespaceURI !== SVG_NS;
/** The picture's element judge (DOMPurify `uponSanitizeElement`): a <style>'s text re-read through scopeDiagramCss. */
export function diagramElement(node, data, scope) {
  if (data && data.tagName === 'style' && node) node.textContent = scopeDiagramCss(node.textContent, scope);
}
/** The picture's attribute judge (DOMPurify `uponSanitizeAttribute`): ids / references / classes / values under the
 *  scope rule (PURE but for a style= value, which the browser's CSS parser reads). */
export function diagramAttribute(node, data, scope) {
  if (!data) return;
  const name = String(data.attrName || '').toLowerCase(), value = String(data.attrValue ?? '');
  if (name === 'id') { data.attrValue = scopedId(value, scope, { root: isRootSvg(node) }); return; }
  if (name === 'class') { const c = diagramClass(value); if (c) data.attrValue = c; else data.keepAttr = false; return; }
  if (name === 'href' || name === 'xlink:href') {
    if (value.startsWith('#') && value.length > 1) data.attrValue = '#' + scopedId(value.slice(1), scope);
    else data.keepAttr = false;
    return;
  }
  if (name === 'style') { const v = scopeDiagramStyleAttr(value, scope); if (v) data.attrValue = v; else data.keepAttr = false; return; }
  if (/url\(|\\|\(/i.test(value)) { const v = diagramValue(value, scope); if (v == null) data.keepAttr = false; else data.attrValue = v; }
}
const onSvgElement = (node, data) => diagramElement(node, data, svgScope);
const onSvgAttribute = (node, data) => diagramAttribute(node, data, svgScope);

let svgPurifier = null;
function safeSvgPurifier() {
  if (svgPurifier) return svgPurifier;
  const p = DOMPurify(typeof window === 'undefined' ? undefined : window);
  if (!p || p.isSupported !== true || typeof p.sanitize !== 'function') throw new Error('safe-html: no DOM to sanitize with — refusing a diagram unsanitized');
  p.addHook('uponSanitizeElement', onSvgElement);
  p.addHook('uponSanitizeAttribute', onSvgAttribute);
  p.setConfig(SAFE_SVG_CONFIG);
  svgPurifier = p;
  return p;
}

/** Sanitize the SVG a diagram library drew from somebody else's text, for innerHTML; `scope` = the render's own id. */
export function sanitizeDiagramSvg(svg, scope) {
  if (!/^[A-Za-z][\w-]{5,}$/.test(String(scope || ''))) throw new Error('safe-html: a diagram needs its own scope id');
  const p = safeSvgPurifier();
  svgScope = scope;
  try { return p.sanitize(String(svg ?? '')); } finally { svgScope = ''; }
}
