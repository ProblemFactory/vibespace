// A MARKDOWN PREVIEW SHOWS ITS PICTURES (the owner, 2026-11-28: «let the preview show pictures, so that a whole flow can be
// shown as one Markdown file with its pictures»). An <img> whose source is a LOCAL PATH — relative to the previewed file's
// folder, absolute, or under the tilde — is drawn through the files route the product already has for opening that file
// (/api/file/raw, the SAME permission as opening it: nothing new becomes readable), on this machine or on a paired one
// (the host is a parameter, never a branch). Sized to the pane; a press opens the product's own image viewer; a path that
// cannot be read says so in place (which path, why), never a broken icon.
// THE PAGE's LAWS: the preview's text is untrusted (a cloned repository's file). The markup is the one sanitizer's, parsed
// INERT first (a <template>: nothing loads there), and a local picture's source is set through the element's own property
// after it — never written into markup; a picture on another origin (http(s), protocol-relative, data:) keeps the release's
// road (the sanitizer keeps it, the page's img-src policy decides), and this unit fetches nothing new for it.
// THE FOLLOW (主开发 r5841) + UNIT TWO (r5882): every local source reaches the resolver set aside by the one sanitizer as
// data-md-src (src/lib/safe-html.js — never asked for by itself) and imgSource reads it back; a picture is asked for when it comes
// into view (loading=lazy); a picture that failed is asked WHY by the head of its address, never fetched whole again; a
// Windows device name (CON, COM1 …) is never a picture; a control character is refused after the decode too; a picture by
// its source set only, and a picture inside a link, keep the release's road. UNIT TWO: the chat's Markdown draws its pictures
// (mountChatPictures) — the folder and the machine from the conversation's record, a picture's ending only, at most 12 a
// message, never while the text is still arriving.
// The rules are PURE (no import, no DOM at load): scripts/test-md-images.mjs reads them in node.

const SCHEME = /^([a-z][a-z0-9+.-]*):/i, DRIVE = /^[A-Za-z]:[\\/]/;
// a drive's shape as a source carries it — written, or a backslash as marked encodes it (%5C): the drive decision is made on
// this BEFORE the remote road (r5841 (1): «C:%5Cshots%5Ca.png» read as a scheme was kept, and never drawn)
export const DRIVE_ANY = /^[A-Za-z]:(?:[\\/]|%5C)/i;
const CONTROL = /[\u0000-\u001f]/;
// a Windows device name as a path segment (with any extension): a device, never a file to read
const DEVICE = /^(?:con|prn|aux|nul|com[0-9\u00b9\u00b2\u00b3]|lpt[0-9\u00b9\u00b2\u00b3])(?:\..*)?$/i;

/** Dots of a path folded ('.' dropped, '..' takes one back; never above its root). `sep` is the path's own separator. */
function fold(root, rest, sep) {
  const out = [];
  for (const seg of String(rest).split(/[\\/]+/)) { if (!seg || seg === '.') continue; if (seg === '..') { out.pop(); continue; } out.push(seg); }
  return root + out.join(sep);
}

/** The folder of a previewed file's path ('' = none: a file served by URL has no folder on any machine). */
export function folderOf(filePath) {
  const p = String(filePath || '');
  if (!(p.startsWith('/') || DRIVE.test(p) || p.startsWith('~'))) return '';
  const i = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\'));
  return i < 0 ? '' : (i === 0 ? '/' : p.slice(0, i));
}

/**
 * Where an <img> source points, for a Markdown preview of the file at `filePath` (its machine's own path; '' = a file served
 * by URL). → { kind: 'keep' } (a remote or data: picture: the release's road, untouched)
 *          | { kind: 'local', path } (a path on the file's machine, dots folded; a tilde path as written, for the machine to expand)
 *          | { kind: 'none', why } ('empty' | 'unsafe' | 'no-folder' | 'device': nothing is requested; the place says why)
 */
export function mdImageTarget(src, { filePath = '', folder = '' } = {}) {
  let s = String(src == null ? '' : src).trim();
  if (!s) return { kind: 'none', why: 'empty' };
  if (CONTROL.test(s)) return { kind: 'none', why: 'unsafe' };
  // another origin by its REAL shape only (r5882 cure, M2): `//…`, a scheme with its two slashes, `data:`; a scheme with no
  // pair of slashes (`http:x.png` — the browser would resolve it against the hub) or any other scheme names no path: refused
  if (s.startsWith('//') || /^[a-z][a-z0-9+.-]*:\/\//i.test(s) || /^data:/i.test(s)) return { kind: 'keep' };
  if (SCHEME.test(s) && !DRIVE_ANY.test(s)) return { kind: 'none', why: 'not-a-path' };
  s = s.split(/[?#]/)[0];
  try { s = decodeURI(s); } catch { /* a stray % stays as written */ }
  if (!s) return { kind: 'none', why: 'empty' };
  if (CONTROL.test(s)) return { kind: 'none', why: 'unsafe' }; // the decode can make one (%00, %0A)
  const tg = placeOf(s, filePath, folder);
  const windows = tg.kind === 'local' && (DRIVE.test(tg.path) || DRIVE.test(String(filePath || '')));
  return windows && tg.path.split(/[\\/]/).some((seg) => DEVICE.test(seg)) ? { kind: 'none', why: 'device' } : tg;
}

/** A decoded local source's place on the file's machine (mdImageTarget's last step). */
function placeOf(s, filePath, folder = '') {
  if (s === '~' || s.startsWith('~/')) return { kind: 'local', path: s === '~' ? '~' : fold('~/', s.slice(2), '/') };
  if (s.startsWith('/')) return { kind: 'local', path: fold('/', s, '/') };
  if (DRIVE.test(s)) return { kind: 'local', path: fold(s.slice(0, 3).replace('/', '\\'), s.slice(3), '\\') };
  const dir = folder ? String(folder).replace(/(.)[\\/]+$/, '$1') : folderOf(filePath); // a conversation's folder is given whole
  if (!dir) return { kind: 'none', why: 'no-folder' };
  if (DRIVE.test(dir)) return { kind: 'local', path: fold(dir.slice(0, 3), dir.slice(3) + '\\' + s, '\\') };
  if (dir.startsWith('~')) return { kind: 'local', path: dir === '~' ? fold('~/', s, '/') : fold('~/', dir.slice(2) + '/' + s, '/') };
  return { kind: 'local', path: fold('/', dir + '/' + s, '/') };
}

/** The files route that opens the picture (the one the image viewer uses), on its machine. */
export function mdImageUrl(p, host = '') {
  return `/api/file/raw?path=${encodeURIComponent(p)}${host ? '&host=' + encodeURIComponent(host) : ''}`;
}

/** Why a picture is not shown, in the reader's words: the target's own reason, or the route's answer to the path. */
export function mdImageWhy(t, why, detail = '') {
  if (why === 'no-folder') return t('this file was opened from an address, not from a folder, so a picture beside it is not looked for');
  if (why === 'by-url') return t('this file was opened from an address, not from a machine, so no picture on a disk is looked for');
  if (why === 'unsafe') return t('its address holds characters a path cannot');
  if (why === 'empty') return t('it names no picture');
  if (why === 'not-found') return t('no such file');
  if (why === 'not-picture') return t('that file is not a picture');
  if (why === 'cannot-show') return t('its format cannot be shown here');
  if (why === 'not-regular') return t('it is not a regular file (a pipe, a device or a folder)');
  if (why === 'device') return t('it names a device, not a file');
  if (why === 'not-picture-name') return t('its name does not end as a picture\'s does (png, jpg, gif, webp, bmp, avif)');
  if (why === 'capped') return t('more pictures than one message draws (12): press to open it');
  if (why === 'peer') return t('a message from another session: no picture on a disk is looked for');
  if (why === 'machine') return t('the pictures of this message could not be read on that machine');
  if (why === 'not-a-path') return t('its address names neither a file nor a picture on another site');
  if (why === 'not-agent') return t('this text was not written by this conversation\'s agent: no picture on a disk is looked for');
  return detail ? t('it could not be read: {why}', { why: detail }) : t('it could not be read');
}

/** An <img>'s source as the doors read it: its src, else the local source the one sanitizer set aside (data-md-src — only
 *  the sanitizer writes it; null = none). */
export function imgSource(img) {
  const s = img.getAttribute('src');
  if (s != null) return s;
  const d = img.getAttribute('data-md-src');
  return d != null ? d : null;
}

/** A picture's ending (r5882 (2)): the path's last segment after the decode, case folded — a query or a hash is no part of
 *  it (the resolver dropped them); no svg (a document, not a picture). */
export const PICTURE_ENDING = /\.(?:png|jpe?g|gif|webp|bmp|avif)$/i;
export function pictureEnding(p) { return PICTURE_ENDING.test(String(p || '').split(/[\\/]/).pop() || ''); }
export const CHAT_PICTURES_MAX = 12; // r5882: N is 12

/** WHOSE TEXT MOUNTS PICTURES (r5882 cure (b)): only text the conversation's OWN AGENT wrote — an assistant row. A peer's
 *  message (a session's, a job's report, a channel wake: originKind 'peer-message') → 'peer'; every other row (the person's
 *  side, which carries mail, channel and job bodies; a tool's output; a system row; no record) → 'not-agent'. PURE. */
export function pictureOrigin(msg) {
  if (!msg || typeof msg !== 'object') return 'not-agent';
  if (msg.originKind === 'peer-message' || msg.peerFrom) return 'peer';
  return msg.role === 'assistant' ? 'agent' : 'not-agent';
}

/** Why a local picture the page could not draw failed: the HEAD of its address (the route's stat, then no byte of the file —
 *  r5841 (2): never fetched whole a second time). A paired machine's road streams the whole file even for a head, so it is
 *  not asked there: the note says it could not be read. → { why, detail } */
export async function whyFailed(url, host = '') {
  if (host) return { why: 'read' };
  try {
    const r = await fetch(url, { method: 'HEAD' });
    if (r.status === 404) return { why: 'not-found' };
    if (r.status === 415) return { why: 'not-regular' };
    if (r.ok) return { why: /^image\//i.test(r.headers.get('content-type') || '') ? 'cannot-show' : 'not-picture' };
    return { why: 'read', detail: String(r.status) };
  } catch { return { why: 'read' }; }
}

/** The sanitized Markdown HTML into `root`, its local pictures drawn (see the head). `html` is the ONE sanitizer's output.
 *  `local: false` = a file served BY URL (an attachment: no machine, no folder): no local path is drawn, each says why. */
export function mountMdImages(root, html, { filePath = '', host = '', app = null, t = (s) => s, local = true } = {}) {
  const tpl = document.createElement('template'); tpl.innerHTML = String(html || ''); // inert: no picture loads in a template
  for (const img of tpl.content.querySelectorAll('img')) {
    const raw = imgSource(img); img.removeAttribute('data-md-src');
    if (raw == null && img.hasAttribute('srcset')) continue; // a picture by its source set only: the release's road
    const tg = mdImageTarget(raw, { filePath });
    if (tg.kind === 'keep') continue;
    img.removeAttribute('src'); img.removeAttribute('srcset');
    if (tg.kind === 'none' || !local) { img.replaceWith(noteFor(tg.kind === 'local' ? tg.path : (raw || ''), mdImageWhy(t, local ? tg.why : 'by-url'), t)); continue; }
    const url = mdImageUrl(tg.path, host), name = tg.path.split(/[\\/]/).pop() || tg.path;
    img.classList.add('md-local-img'); img.dataset.mdPath = tg.path;
    img.loading = 'lazy'; // asked for when it comes into view, not all at the open (r5841 (2))
    img.addEventListener('error', () => {
      whyFailed(url, host).then((w) => { if (img.isConnected) img.replaceWith(noteFor(tg.path, mdImageWhy(t, w.why, w.detail), t)); });
    }, { once: true });
    // a press opens the product's own viewer — a picture inside a link keeps its link (r5841 (4))
    if (!img.closest('a')) img.addEventListener('click', (e) => { e.preventDefault(); app?.openFile?.(tg.path, name, host ? { host } : {}); });
    img.title = img.title || name;
    img.src = url; // the element's own property, after the sanitizer — never markup (it loads once adopted into the page)
  }
  root.replaceChildren(tpl.content);
}

/** UNIT TWO — THE CHAT's MARKDOWN SHOWS ITS PICTURES (主开发 r5882). In place, in a drawn message `root`: each picture the one
 *  sanitizer set aside is drawn through the files route of the CONVERSATION's folder and machine (`folder`, `host` — from its
 *  record, never from the text); only a picture's ending is asked for; at most CHAT_PICTURES_MAX a message, the rest named
 *  (a press opens one); a peer's message draws none. The caller runs it at a CLOSED frame only (never while the text arrives).
 *  A paired machine's failure is said once a message. */
export function mountChatPictures(root, { folder = '', host = '', app = null, t = (s) => s, refuse = '' } = {}) {
  let drawn = 0, machineSaid = false;
  for (const img of [...root.querySelectorAll('img[data-md-src]')]) {
    const raw = img.getAttribute('data-md-src'); img.removeAttribute('data-md-src');
    const tg = refuse || !folder ? { kind: 'none', why: refuse || 'no-folder' } : mdImageTarget(raw, { folder });
    const shown = tg.kind === 'local' ? tg.path : raw;
    const name = String(shown || '').split(/[\\/]/).filter(Boolean).pop() || shown || '?';
    if (tg.kind !== 'local') { img.replaceWith(noteFor(name, mdImageWhy(t, tg.why), t)); continue; }
    if (!pictureEnding(tg.path)) { img.replaceWith(noteFor(name, mdImageWhy(t, 'not-picture-name'), t)); continue; }
    const open = (e) => { e.preventDefault(); app?.openFile?.(tg.path, name, host ? { host } : {}); };
    if (++drawn > CHAT_PICTURES_MAX) { const n = noteFor(name, mdImageWhy(t, 'capped'), t); n.classList.add('md-image-capped'); n.setAttribute('role', 'button'); n.tabIndex = 0; n.addEventListener('click', open); n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(e); }); img.replaceWith(n); continue; }
    const url = mdImageUrl(tg.path, host);
    // r5882 cure (c): A LATE PICTURE MOVES NOTHING — a chat picture holds a fixed box before it loads (md-chat-pic: its
    // height is the box's, the picture contained in it), and a picture that fails leaves a note of the SAME height
    img.classList.add('md-local-img', 'md-chat-pic'); img.dataset.mdPath = tg.path;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      if (host) { // a paired machine: not asked why (its road streams the whole file); said once for the message
        if (img.isConnected) img.replaceWith(boxed(machineSaid ? noteName(name, t) : noteFor(name, mdImageWhy(t, 'machine'), t)));
        machineSaid = true; return;
      }
      whyFailed(url, host).then((w) => { if (img.isConnected) img.replaceWith(boxed(noteFor(name, mdImageWhy(t, w.why, w.detail), t))); });
    }, { once: true });
    if (!img.closest('a')) img.addEventListener('click', open);
    img.title = img.title || name;
    img.src = url; // the element's own property, after the sanitizer — never markup
  }
}

/** A late picture's note keeps the picture's box (r5882 cure (c)). */
function boxed(n) { n.classList.add('md-image-boxed'); return n; }

function noteName(name, t) {
  const n = document.createElement('span'); n.className = 'md-image-note';
  n.textContent = t('Picture not shown: {path}', { path: name || '?' });
  return n;
}

function noteFor(p, why, t) {
  const n = document.createElement('span'); n.className = 'md-image-note';
  n.textContent = t('Picture not shown: {path} — {why}', { path: p || '?', why });
  return n;
}
