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
// The rules are PURE (no import, no DOM at load): scripts/test-md-images.mjs reads them in node.

const SCHEME = /^([a-z][a-z0-9+.-]*):/i, DRIVE = /^[A-Za-z]:[\\/]/;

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
 *          | { kind: 'none', why } ('empty' | 'unsafe' | 'no-folder': nothing is requested; the place says why)
 */
export function mdImageTarget(src, { filePath = '' } = {}) {
  let s = String(src == null ? '' : src).trim();
  if (!s) return { kind: 'none', why: 'empty' };
  if (/[\u0000-\u001f]/.test(s)) return { kind: 'none', why: 'unsafe' };
  if (s.startsWith('//') || (SCHEME.test(s) && !DRIVE.test(s))) return { kind: 'keep' };
  s = s.split(/[?#]/)[0];
  try { s = decodeURI(s); } catch { /* a stray % stays as written */ }
  if (!s) return { kind: 'none', why: 'empty' };
  if (s === '~' || s.startsWith('~/')) return { kind: 'local', path: s === '~' ? '~' : fold('~/', s.slice(2), '/') };
  if (s.startsWith('/')) return { kind: 'local', path: fold('/', s, '/') };
  if (DRIVE.test(s)) return { kind: 'local', path: fold(s.slice(0, 3).replace('/', '\\'), s.slice(3), '\\') };
  const dir = folderOf(filePath);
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
  return detail ? t('it could not be read: {why}', { why: detail }) : t('it could not be read');
}

/** The sanitized Markdown HTML into `root`, its local pictures drawn (see the head). `html` is the ONE sanitizer's output.
 *  `local: false` = a file served BY URL (an attachment: no machine, no folder): no local path is drawn, each says why. */
export function mountMdImages(root, html, { filePath = '', host = '', app = null, t = (s) => s, local = true } = {}) {
  const tpl = document.createElement('template'); tpl.innerHTML = String(html || ''); // inert: no picture loads in a template
  for (const img of tpl.content.querySelectorAll('img')) {
    const raw = img.getAttribute('src') || '';
    const tg = mdImageTarget(raw, { filePath });
    if (tg.kind === 'keep') continue;
    img.removeAttribute('src'); img.removeAttribute('srcset');
    if (tg.kind === 'none' || !local) { img.replaceWith(noteFor(tg.kind === 'local' ? tg.path : raw, mdImageWhy(t, local ? tg.why : 'by-url'), t)); continue; }
    const url = mdImageUrl(tg.path, host), name = tg.path.split(/[\\/]/).pop() || tg.path;
    img.classList.add('md-local-img'); img.dataset.mdPath = tg.path;
    img.addEventListener('error', () => { // the route's own answer names why (its status, its words); a file it serves is no picture
      const ac = new AbortController(); // (whose bytes are not read: the ask stops at its head)
      fetch(url, { signal: ac.signal }).then(async (r) => (r.status === 404 ? 'not-found' : r.ok ? (ac.abort(), 'not-picture') : ['read', String((await r.json().catch(() => ({}))).error || r.status)]),
        () => ['read', '']).then((w) => { if (img.isConnected) img.replaceWith(noteFor(tg.path, Array.isArray(w) ? mdImageWhy(t, w[0], w[1]) : mdImageWhy(t, w), t)); });
    }, { once: true });
    img.addEventListener('click', (e) => { e.preventDefault(); app?.openFile?.(tg.path, name, host ? { host } : {}); });
    img.title = img.title || name;
    img.src = url; // the element's own property, after the sanitizer — never markup (it loads once adopted into the page)
  }
  root.replaceChildren(tpl.content);
}

function noteFor(p, why, t) {
  const n = document.createElement('span'); n.className = 'md-image-note';
  n.textContent = t('Picture not shown: {path} — {why}', { path: p || '?', why });
  return n;
}
