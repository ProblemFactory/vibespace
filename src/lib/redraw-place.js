// A PAGE THAT DRAWS ITSELF ANEW KEEPS ITS PLACE (row B-6631). Manage agents is drawn again by each press on it (a «Re-check», a star) and by what the hub says: all its rows go, and
// come back one after the other. The page was as short as its head for that moment, so the browser threw whoever stood at its last row to its top, and the button that was pressed was
// gone from under the keyboard. Here the page holds its length, the row that stood at the top of the view stands there again, whatever has grown or come above it meanwhile, and the
// focus is on the button that was pressed. SINCE ROW B-6631'S SECOND ROUND THE LONG BLOCK OF IT DOES NOT GO AT ALL: it stands until the new one is ready and gives way to it in one step (`swap`), for
// what a person typed into a note, or pressed, in those 150 to 220 ms fell on the empty page. The first half is PURE (rows as numbers), the second the page's.

/** what a person takes for a row of that page, the inner ones as well */
const KINDS = ['.acct-key-row', '.prog-head', '.ob-backend', '.agents-tabs'], ROWS = KINDS.join(', ');

/** `rows`: [{ key, top, bottom, of }] in the page's order (`of`: the number of the row it lies in, or -1) · `edge`: the top of the view → the innermost row that stands there and all behind
 *  it, each with its distance from that edge */
export function standing(rows, edge) {
  let at = -1;
  rows.forEach((r, i) => { if (r.bottom > edge + 1 && (at < 0 || r.of === at)) at = i; });
  return at < 0 ? [] : rows.slice(at).map((r) => ({ key: r.key, off: r.top - edge }));
}

/** how far the page has to go for the row that stood at the top to stand there again → a length, or null: it is not back. `all`: every row is back, so one that is gone for good gives its
 *  place to the next that stood below it */
export function wayBack(was, rows, edge, all) {
  for (const w of all ? was : was.slice(0, 1)) { const r = rows.find((x) => x.key === w.key); if (r) return r.top - edge - w.off; }
  return null;
}

/** the control that was pressed, among those of its row now → its number, or -1. By its name alone (its words; the kind of a wordless one, and of one whose word says how it stands, «Set as default» and then «Default»: `aria-pressed`): never another act in its place */
export const sameControl = (was, names) => (names[was.n] === was.name ? was.n : names.indexOf(was.name));

/** `word()`: what the empty page says meanwhile, where the person looks · `scale()`: the page's own zoom (a rect is on the screen, a scroll in the page) → { redraw, stop } */
export function placeKeeper(body, { word = () => '', scale = () => 1 } = {}) {
  let now = null;
  const box = (el) => el.getBoundingClientRect(), controls = (el) => [...el.querySelectorAll('button, summary, input, select, a[href]')];
  const nameOf = (b) => { const w = b.hasAttribute('aria-pressed') ? '' : (b.textContent || '').trim(); return `${b.tagName} ${w || '.' + [...b.classList].slice(0, 2).join('.')}`; };
  const rowsOf = () => {
    const els = [...body.querySelectorAll(ROWS)], met = new Map();
    return els.map((el) => {
      const own = el.dataset.id || el.dataset.provider || el.dataset.program || el.querySelector('b')?.textContent || '', name = [el.closest('[data-host]')?.dataset.host || '', KINDS.find((k) => el.matches(k)), own].join('|'), n = met.get(name) || 0, q = box(el), top = el.matches('.prog-head') ? box(el.parentElement).top : q.top;   // (a card's head stays at the top of the view while its rows go by under it: its place is its card's)
      met.set(name, n + 1);
      return { el, key: `${name}|${n}`, top, bottom: q.height ? top + q.height : -Infinity, of: els.indexOf(el.parentElement.closest(ROWS)) };
    });
  };
  const scrolled = () => { for (let el = body; el; el = el.parentElement) if (el.scrollTop > 0) return el; return null; };
  const pressed = (rows, stays) => {
    const f = document.activeElement, r = f && !(stays && stays.contains(f)) ? rows.filter((x) => x.el !== f && x.el.contains(f)).pop() : null, n = r ? controls(r.el).indexOf(f) : -1;
    return n < 0 ? null : { row: r.key, n, name: nameOf(f) };
  };
  const hold = (p, all = false) => {
    p.asked = 0;
    const rows = rowsOf(), view = p.view;
    if (view && Math.abs(view.scrollTop - p.y) > 1) { p.at = []; p.y = view.scrollTop; }   // the person scrolled meanwhile: where they went is their place
    const way = view ? wayBack(p.at, rows, box(view).top, all) : null;
    if (way !== null) { p.back = true; if (Math.abs(way) >= 1) view.scrollTop += way / scale(); p.y = view.scrollTop; }
    // the strut fills what is missing: the page's old length, and once the row is back no more than the view needs
    const at = (y) => (y - box(body).top) / scale() + body.scrollTop, need = p.back ? at(box(view).bottom) : p.length;
    p.strut.style.height = `${Math.max(0, Math.ceil(need - at(box(p.strut).top)))}px`;
    if (!p.focus) return;
    const f = document.activeElement;
    if (f && f !== document.body) { if (f !== p.given) p.focus = null; return; }   // the person went on elsewhere
    if (p.given && p.given.isConnected) { p.focus = null; return; }
    const row = rows.find((r) => r.key === p.focus.row), list = row ? controls(row.el) : [], i = sameControl(p.focus, list.map(nameOf));
    if (i >= 0 && !list[i].disabled) { p.given = list[i]; p.given.focus({ preventScroll: true }); }
  };
  const letGo = () => { const p = now; now = null; if (!p) return; p.seen.disconnect(); cancelAnimationFrame(p.asked); if (p.view) p.view.style.overflowAnchor = ''; p.strut.remove(); };
  /** A BLOCK THAT IS READY TAKES THE PLACE OF THE ONE THAT STOOD THERE, in one step (`put`): no moment without it, so no key and no press falls between the two. The focus is on the same control as in the old one */
  const swap = (put) => { const p = now, at = p && pressed(rowsOf(), p.stays); if (at) { p.focus = at; p.given = null; } if (p) p.strut.style.height = `${p.length}px`; put(); if (p) hold(p); };   // (the new block may be shorter until its figures are drawn: the length is held through the step)
  /** all that stands in `body` goes, but `stays` and `holds` (a block that stands until the new one is ready: `swap`). `keep`: the same page again (another tab begins at its top) → call what it gives back once every row is there */
  const redraw = ({ keep, stays = null, holds = null }) => {
    const was = now; let p = null;
    if (keep) {
      const rows = rowsOf(), early = !!was && !!was.view && !was.back && Math.abs(was.view.scrollTop - was.y) <= 1, view = early ? was.view : scrolled();   // early: the pass before this one had not brought the row back
      p = { view, at: early ? was.at : view ? standing(rows, box(view).top) : [], y: view ? view.scrollTop : 0, back: false, length: was ? was.length : body.scrollHeight, given: null, asked: 0,
        focus: pressed(rows, stays) || (was && document.activeElement === document.body ? was.focus : null), strut: document.createElement('div'), seen: null, stays };
      p.strut.className = 'agents-strut'; p.strut.setAttribute('aria-hidden', 'true'); p.strut.style.height = `${p.length}px`;   // (all of the old length until the first look, `holds` or not: a page that is shorter for a moment is scrolled by the browser itself, which reads as the person's own scroll)
      const says = document.createElement('span'); says.textContent = holds ? '' : word(); p.strut.appendChild(says); body.appendChild(p.strut);
    }
    if (was) { was.seen.disconnect(); cancelAnimationFrame(was.asked); if (was.view && !(p && p.view === was.view)) was.view.style.overflowAnchor = ''; }
    if (p && p.view) p.view.style.overflowAnchor = 'none';   // one hand on the scroll, not the browser's as well: from before the rows go (with the focus in one of them it would move the page by what stands over it)
    for (const n of [...body.childNodes]) if (n !== stays && n !== holds && !(p && n === p.strut)) n.remove();
    now = p; if (!p) return () => { };
    p.seen = new MutationObserver(() => { if (now === p && !p.asked) p.asked = requestAnimationFrame(() => hold(p)); }); p.seen.observe(body, { childList: true, subtree: true });
    return () => { if (now === p) { hold(p, true); letGo(); } };
  };
  return { redraw, swap, stop: letGo };
}
