// B-eece (主开发 r10085, lane card-door-in-chat) — A TASKBAR TILE's SECOND LINE, PURE (imports nothing). A line that is a PATH keeps
// its END: src/lib/taskbar.js draws it as two spans — the HEAD (a machine's label, then the path before its last folder) and the TAIL
// (the last folder with its separator) — and style.css lets the head give way: the last folder stays whole while the tile has room
// for it, the cut («…») falls right before it, the machine's label at the line's start stays longest. The home folder is written
// «~». No width is measured by script: the layout cuts. A line that is no path (a kind's words, a group's count) is null here and
// drawn as one text, as before.

/** The product's home form (artifacts-list-model.js HOME), used where the page's own home is not the path's: a paired machine's
 *  folder, or this machine's before the page has read its home. */
const HOME_FORM = /^\/(?:home|Users)\/[^/]+(?=\/|$)|^\/root(?=\/|$)/;

/** `text` = the second line as the window's title gives it; `home` = this machine's home (the page's /api/home), '' when not read
 *  → null (no path) | { head, tail }. A path: «~», «~/…», «/…», a drive's «C:\…» — optionally after a machine's label «<name>: »
 *  (a paired machine's conversation: sidebar.js's display form of its folder). Its trailing separators are dropped (the folder's
 *  own name is its end, never the root's «/»); this machine's home → «~» (exactly the page's home; a paired machine's, and this
 *  machine's before its home is read, by the product's home form). head = the label + the path before its last separator ('' when
 *  none); tail = the rest («/acme-portal», «/tmp», «~», «/»). */
export function pathLine(text, { home = '' } = {}) {
  const s = String(text ?? '');
  if (!s || s.length > 4096 || /[\n\r]/.test(s)) return null;
  const m = /^[^/\\:\n]{1,80}: (?=[~/]|[A-Za-z]:[\\/])/.exec(s);
  const lead = m ? m[0] : '';
  let p = s.slice(lead.length);
  const drive = /^[A-Za-z]:[\\/]/.test(p);
  if (!(drive || p === '~' || p.startsWith('~/') || p.startsWith('/'))) return null;
  if (drive) { const q = p.replace(/[\\/]+$/, ''); if (q.length > 2) p = q; }
  else {
    p = p.replace(/\/+$/, '') || '/';
    const h = String(home || '').replace(/\/+$/, '');
    if (!lead && h.startsWith('/')) { if (p === h || p.startsWith(h + '/')) p = '~' + p.slice(h.length); }
    else { const hm = HOME_FORM.exec(p); if (hm) p = '~' + p.slice(hm[0].length); }
  }
  const at = Math.max(p.lastIndexOf('/'), drive ? p.lastIndexOf('\\') : -1);
  return at > 0 && !(drive && at < 3) ? { head: lead + p.slice(0, at), tail: p.slice(at) } : { head: lead, tail: p };
}
