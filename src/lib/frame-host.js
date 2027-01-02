// THE FRAME HOST — the client half (lane design-frame-host, backlog B-8679; the hub half and the why:
// src/server/frame-host.js). A frame whose document the PAGE makes (the Design window's artboards, print and print all;
// the channels' mail frame; lane frame-host-preview: the code editor's HTML preview, an .eml's HTML body, a Word
// document's embedded HTML) is never a srcdoc frame on the app page — Chrome gives a srcdoc frame the PARENT's policy —
// and never `allow-same-origin` (test-csp-report ⑧'s census). It NAVIGATES to the hub's host document (the address is
// its builder's: design-canvas-model.js FRAME_HOST, mail-frame.js frameHostSrc, `hostAddress` below for the foreign
// documents the viewers show) and its document is POSTED in:
//   · `writeFrame(f, html, src)` keeps the document on the element (`f.__frameDoc` — what the srcdoc attribute held) and
//     leads it there: a NEW navigation per document (a fresh window — an artboard's top-level `let` never meets its previous
//     version);
//   · THE HOST ASKS (`vsFrameReady`) BY THE MARK OF ITS WRITE, which stands in its own address (`&w=`), and only the mark of
//     the newest write is answered: a host that was overtaken is not, the one at the end of the last navigation is, each
//     time it asks (a frame taken out of the page and put back loads its host anew). Nothing is told by the frame's
//     `load`: the host fires one, the written document another, and which is which cannot be known (until 2027-01-02 the
//     first load after a write was taken for the host's: where the document before it was just finishing, the new one
//     went to the page on its way out, and the frame stayed white). The mark is random, for whoever asks gets the
//     document: a link in there may bring another site's page into the frame, of the same opaque origin;
//   · A NAVIGATION CAN BE LOST, and an overtaken host that speaks is how one hears of it: Chrome swallows a `src` set in the moment in which the page before it arrives (measured: the hub is never asked), and a document that
//     was on its way when the newer write began stops a navigation under way by its `document.open` (the HTML standard). So an overtaken host that asks, or that takes its document before the newest is taken, sends the newest address
//     again; if that one was under way all the same, it only begins anew. (A frame that was taken out and put back begins at its first address: it asks, and the newest comes);
//   · the caller's `load` listener hears ONE load a write: that of the document written last (`vsFrameShown`). The
//     browser's own, of the host, of a document that was overtaken, are kept from it here — a capture listener;
//   · the sandbox is the caller's, on the element BEFORE `writeFrame` (the host's header sandboxes it as well).
// Imports nothing (the canvas core takes it as its `writeFrame` option; the published page's viewer never does).

/** the browser's own loads of a hosted frame tell nothing (above): only the one said below reaches the caller */
function ownLoad(e) { if (!e.currentTarget.__frameSays) e.stopImmediatePropagation(); }

let hearing = false;
const hosted = new Set();   // every hosted frame, held weakly (a Word document's stands in a shadow tree, where no look over the page finds it)
const weak = (f) => (typeof WeakRef === 'function' ? new WeakRef(f) : { deref: () => f });   // (a browser without it keeps the frame)
/** To the newest address. Only the first time by `src`, which adds a step to the browser's history at each later time: one Back for every drawing, and behind the rule above no Back at all, for each older host would push the newest
 *  address on top again (a phone closes a window by that gesture). `replace` adds none. So the attribute keeps the first address and `__frameAt` the newest */
const go = (f) => { const w = f.__frameUp && f.contentWindow; if (w) w.location.replace(new URL(f.__frameAt, location.href).href); else { f.__frameUp = true; f.src = f.__frameAt; } };
/** What a hosted frame says to this page: its host asks for the document, has taken it, or what it wrote has loaded. */
function hear(e) {
  const d = e.data, w = d && typeof d === 'object' ? d.vsFrameReady || d.vsFrameTaken || d.vsFrameShown : ''; if (!w || typeof w !== 'string') return;
  const f = e.source && [...hosted].map((r) => r.deref()).find((x) => x && x.contentWindow === e.source); if (!f) return;
  if (w !== f.__frameMark) { if (d.vsFrameReady || (d.vsFrameTaken && !f.__frameTaken)) go(f); return; }   // (overtaken: the newest goes again, for its navigation may be gone — see above)
  if (d.vsFrameReady) f.contentWindow.postMessage({ vsFrameDoc: 1, html: f.__frameDoc }, '*');   // ('*': the host is an opaque origin)
  else if (d.vsFrameTaken) f.__frameTaken = true;
  else { f.__frameSays = true; try { f.dispatchEvent(new Event('load')); } finally { f.__frameSays = false; } }
}

/** The host's address for a FOREIGN document a viewer shows (lane frame-host-preview): `preview` — the code editor's
 *  HTML preview; `base` = the file's LOCAL folder (the hub judges it on this navigation and gives the frame that folder's
 *  files at the folder's own address — never /api/file/serve, whose cookie an opaque frame does not send); `eml` — an
 *  .eml's HTML body, remote pictures only with `pictures` (the mail rule); `docx` — a Word document's embedded HTML. */
export function hostAddress(kind, { base = '', pictures = false } = {}) {
  if (kind === 'preview') return '/frame-host?kind=preview' + (base ? '&base=' + encodeURIComponent(base) : '');
  if (kind === 'eml') return '/frame-host?kind=eml' + (pictures ? '&pictures=1' : '');
  if (kind === 'docx') return '/frame-host?kind=docx';
  throw new Error('no such frame kind: ' + kind);
}

const markOf = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Hand `html` to the sandboxed frame `f` through the host at `src` (a builder's address). */
export function writeFrame(f, html, src) {
  if (!hearing) { hearing = true; window.addEventListener('message', hear); }
  if (!f.__frameMark) { f.addEventListener('load', ownLoad, true); for (const r of hosted) if (!r.deref()) hosted.delete(r); hosted.add(weak(f)); }
  f.__frameMark = markOf(); f.__frameTaken = false;
  f.__frameDoc = String(html == null ? '' : html);
  f.__frameAt = `${src}${src.includes('?') ? '&' : '?'}w=${f.__frameMark}`;
  go(f);
}
