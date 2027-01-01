// THE NAMING OF AN APP'S POPUPS, JUDGED BY WHERE THEY STAND (B-dbb4; 主开发 r15494, lane bl-design). The heavy leg on a real
// Chrome (test-desktop-app-rung-chrome) once asked that a NAMED window BE one of its popups: true only while the main window
// stood off its display's corner. With the main at 0,0 both popups are inside the pinned image, none is named, and that is the
// right answer. So the answer is judged against the display's own window tree, read right before and right after the picture:
//   a popup that is not wholly inside the image's box (the main window's corner + the pinned size), or has no pixels, must be
//   named, once, with exactly its own handle, at its place;  one wholly inside must not be named, and is counted in the picture.
// The handle is formed HERE from the X id the tree gives and the box from the tree's numbers, never from the answer that is
// judged. A count says how many windows the picture was PLANNED with, not what it shows: drawnShares compares each popup's own
// pixels with the app's picture at the popup's place. PURE (bytes in, a verdict out); test-desktop-pin §DBB4 runs it all over the
// product's own plan and words, and with the product broken.
import zlib from 'node:zlib';

export const MAIN_TITLE = 'Popups';
export const POPUP_TITLE = (n) => `Sign in – stand-in ${n}`;
export const POPUPS = [1, 2];

/** A page's title as a window bar has it: alone, or with the browser's own suffix behind « - ». */
const titled = (title, want) => typeof title === 'string' && (title === want || title.startsWith(`${want} - `));
export const popupHandle = (app, id) => `${app}.w${Number(id).toString(16)}`;
const at = (r) => `${r.w}x${r.h}+${r.x}+${r.y}`;

/** The main window of the page among the app's rows, by its title (the largest of that title), or null. */
export function mainWindowOf(rows) {
  return (rows || []).filter((r) => titled(r.title, MAIN_TITLE)).sort((a, b) => b.w * b.h - a.w * a.h)[0] || null;
}
/** Does this window stand at the display's corner at exactly this size? */
export const standsAt = (row, size) => !!row && row.x === 0 && row.y === 0 && row.w === size.w && row.h === size.h;

/** Each popup by its title: its X id, its own handle and its place against the image's box. A popup the tree does not hold
 *  exactly once is a fault by name; its handle is then one no window has, so a leg that goes on with it is refused, never skipped. */
export function placesOf(rows, { app, pin }) {
  const main = mainWindowOf(rows), faults = [];
  if (!main) faults.push(`no window titled «${MAIN_TITLE}» on the display`);
  const box = main ? { x: main.x, y: main.y, right: main.x + pin.w, bottom: main.y + pin.h } : null;
  const pops = POPUPS.map((n) => {
    const found = (rows || []).filter((r) => titled(r.title, POPUP_TITLE(n)));
    if (found.length !== 1) { faults.push(`«${POPUP_TITLE(n)}» is ${found.length} windows of the display, not one`); return { n, id: null, handle: `${app}.w0`, row: null, place: null }; }
    const row = found[0];
    const inside = !!box && row.x >= box.x && row.y >= box.y && row.x + row.w <= box.right && row.y + row.h <= box.bottom;
    return { n, id: row.id, handle: popupHandle(app, row.id), row, place: row.mapped === false ? 'without pixels' : inside ? 'inside' : 'not wholly inside' };
  });
  return { main, box, pops, faults };
}

/** What a screenshot's words say: how many windows are composed, where the image begins, its size, and every window named. */
export function sayingOf(text) {
  const out = String(text || '');
  const head = /, (\d+)x(\d+) — the window's own pixels \(origin (-?\d+),(-?\d+) on its display/.exec(out);
  return {
    composed: Number((/^ +(\d+) windows of the app composed in this image/m.exec(out) || [])[1] || 1),
    image: head ? { w: +head[1], h: +head[2], x: +head[3], y: +head[4] } : null,
    named: [...out.matchAll(/«([^»]*)» (\d+)x(\d+) at (-?\d+),(-?\d+) of this image: [^;]*? — its own handle `([^`]+)`/g)]
      .map((m) => ({ title: m[1], w: +m[2], h: +m[3], x: +m[4], y: +m[5], handle: m[6] })),
  };
}

/** The whole verdict on one picture: `faults` names every parting; `pops[i].accounted` = this popup is named by its own handle, or
 *  stands inside the box of a picture that counts every window there (THE LAW: never a silent stay on the first window). A count
 *  tells no window from another: that an inside popup's own pixels are there is drawnShares' word. */
export function judgeNaming({ rows, app, pin, said }) {
  const { main, box, pops, faults } = placesOf(rows, { app, pin });
  if (!main) return { ok: false, faults, main, pops: pops.map((p) => ({ ...p, named: false, accounted: false })), shown: 0 };
  const image = { w: pin.w, h: pin.h, x: box.x, y: box.y };
  if (!said.image || at(said.image) !== at(image)) faults.push(`the image is ${said.image ? at(said.image) : 'not described'}, its box on the display ${at(image)}`);
  const shown = rows.filter((r) => r.mapped !== false && r.x < box.right && r.y < box.bottom && r.x + r.w > box.x && r.y + r.h > box.y).length;
  const counted = said.composed === shown;
  if (!counted) faults.push(`it says ${said.composed} window(s) composed, the display holds ${shown} in its box`);
  const judged = pops.map((p) => {
    if (!p.row) return { ...p, named: false, accounted: false };
    const claims = said.named.filter((x) => x.handle === p.handle || titled(x.title, POPUP_TITLE(p.n)));
    const c = claims.length === 1 ? claims[0] : null;
    const named = !!c && c.handle === p.handle && titled(c.title, POPUP_TITLE(p.n)) && at(c) === at({ ...p.row, x: p.row.x - box.x, y: p.row.y - box.y });
    if (p.place === 'inside' ? claims.length !== 0 : !named) faults.push(`«${POPUP_TITLE(p.n)}» (${p.handle}, ${at(p.row)}) is ${p.place}: ${p.place === 'inside' ? 'it must not be named' : 'it must be named once, by this handle'}; the image says ${claims.length ? claims.map((x) => `«${x.title}» ${at(x)} ${x.handle}`).join(' and ') : 'nothing of it'}`);
    return { ...p, named, accounted: named || (p.place === 'inside' && counted) };
  });
  return { ok: !faults.length, faults, main, pops: judged, shown };
}

/** A key on the APP's own handle (M3's shape): one page heard it, and the reply names that page's window exactly when it is a
 *  popup the image does not wholly show — never for the main page, never for a popup inside, never another window. */
export function noteFault({ who, note, places }) {
  if (!who) return 'no one page heard the key';
  const p = who === 'main' ? null : places.pops.find((x) => `p${x.n}` === who);
  if (who !== 'main' && !(p && p.row)) return `the page «${who}» heard it, and its window is not on the display`;
  if (!p || p.place === 'inside') return note ? `the reply names a window, and the key went to ${who}, which the image shows` : null;
  const names = new Set([...String(note || '').matchAll(/`([^`\s]+\.w[0-9a-f]+)`/g)].map((m) => m[1]));
  if (!names.has(p.handle)) return `the key went to ${who} (${p.handle}), which is ${p.place}, and the reply does not name it`;
  return names.size === 1 ? null : `the key went to ${who} (${p.handle}), and the reply names another window too: ${[...names].filter((h) => h !== p.handle).join(', ')}`;
}

/** The pixels of an 8-bit RGB or RGBA PNG (what the product writes): { w, h, n, px }; null for anything else. */
export function pngPixels(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 33 || buf.readUInt32BE(12) !== 0x49484452 || buf[24] !== 8 || (buf[25] !== 2 && buf[25] !== 6) || buf[28] !== 0) return null;
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), n = buf[25] === 6 ? 4 : 3, stride = w * n, idat = [];
  for (let p = 8; p + 12 <= buf.length; p += 12 + buf.readUInt32BE(p)) if (buf.toString('latin1', p + 4, p + 8) === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + buf.readUInt32BE(p)));
  let raw = null; try { raw = zlib.inflateSync(Buffer.concat(idat)); } catch { return null; }
  if (raw.length !== (stride + 1) * h) return null;
  const px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const from = y * (stride + 1), to = y * stride, filter = raw[from];
    if (filter > 4) return null;
    for (let i = 0; i < stride; i++) {
      const a = i >= n ? px[to + i - n] : 0, b = y ? px[to - stride + i] : 0, c = y && i >= n ? px[to - stride + i - n] : 0;
      let near = 0;
      if (filter === 1) near = a; else if (filter === 2) near = b; else if (filter === 3) near = (a + b) >> 1;
      else if (filter === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); near = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[to + i] = (raw[from + 1 + i] + near) & 0xff;
    }
  }
  return { w, h, n, px };
}
/** How much of each popup's OWN picture (0 to 1) stands in the app's picture at the popup's place, over the popup's pixels that lie in
 *  the image and under no window above it (the tree lists the topmost first). A popup hidden under another window, left undrawn, or
 *  not on the display has 0. Only inside the popup's own box: another window's larger picture, laid at the same corner, once found
 *  that window itself around the popup (both popups at 0,0: 60.7 % of a picture that was nowhere in the popup's place). */
export function drawnShares({ rows, places, app, owns }) {
  return places.pops.map((p, k) => {
    const own = owns[k];
    if (!p.row || !app || !own) return 0;
    const dx = p.row.x - places.box.x, dy = p.row.y - places.box.y;
    const above = rows.slice(0, rows.findIndex((r) => r.id === p.id)).filter((r) => r.mapped !== false).map((r) => ({ x: r.x - p.row.x, y: r.y - p.row.y, w: r.w, h: r.h }));
    let seen = 0, same = 0;
    for (let y = Math.max(0, -dy); y < Math.min(own.h, p.row.h) && y + dy < app.h; y++) for (let x = Math.max(0, -dx); x < Math.min(own.w, p.row.w) && x + dx < app.w; x++) {
      if (above.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) continue;
      const i = (y * own.w + x) * own.n, j = ((y + dy) * app.w + x + dx) * app.n;
      seen++;
      if (Math.abs(own.px[i] - app.px[j]) <= 8 && Math.abs(own.px[i + 1] - app.px[j + 1]) <= 8 && Math.abs(own.px[i + 2] - app.px[j + 2]) <= 8) same++;
    }
    return seen ? same / seen : 0;
  });
}

/** The app's windows stood still between two reads of the tree (what a picture between them can be judged against). */
export const sameRows = (a, b) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
