// keep-place.js — A FORM THAT IS DRAWN ANEW STAYS WHERE IT IS READ (2.369.468; imports nothing). Manage agents empties itself and fills again at every change of the accounts, a person's own press among them: the page
// jumped to its top, the row just answered was out of sight with what it said, and on a phone the button that installs a program lay under the finger. While the new rows come the old height is kept
// (one element without a size, at the old end OF WHAT SCROLLS: in the side panel that is the list, and the form inside it has a scroll of its own, which such an element lengthened instead), so the place holds;
// at the end the first row that was in view stands where it stood, whatever has grown above it. WHOEVER SCROLLS MEANWHILE HAS IT, a person or a door that led to a machine: a pass that begins while the one before it
// has not ended takes the place anew where the scroll has moved since, else the next change of the accounts put it back to where it had been
//   placeKeeper(body, rows) → { hold(what), room(), end() }: hold before the old rows go (`what`: another part of the form is another place), room once they went, end when the last pass is drawn
const scrollerOf = (el) => { for (let p = el; p && p.nodeType === 1; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return p; return null; };
const nameOf = (el) => el.dataset.id || el.dataset.host || '';

export function placeKeeper(body, rows) {
  let held = null;
  const clear = () => { if (!held) return; held.end.remove(); if (held.placed) held.s.style.position = ''; held = null; };
  const topOf = (el, s) => { const b = s.getBoundingClientRect(); return (el.getBoundingClientRect().top - b.top) / (b.height / s.offsetHeight || 1); };   // (the page may be drawn larger: a box is then larger than what a scroll counts)
  const still = () => Math.abs(held.s.scrollTop - held.top) <= 1;
  return {
    hold(what) {
      if (held && held.what === what && still()) return;   // the pass before this one never ended: the place it held stands
      if (held && held.what !== what) clear();
      const s = held ? held.s : scrollerOf(body), top = s ? s.scrollTop : 0;   // (read while the old end still stands: without it a list half drawn is shorter, and its scroll with it)
      if (!s || top < 1 || body.dataset.keptPlace !== what) { clear(); body.dataset.keptPlace = what; return; }
      const first = [...body.querySelectorAll(rows)].find((r) => nameOf(r) && topOf(r, s) + r.offsetHeight > 0), end = document.createElement('div');
      end.setAttribute('aria-hidden', 'true'); end.style.cssText = `position:absolute;left:0;width:1px;height:1px;pointer-events:none;top:${s.scrollHeight - 1}px`;
      const next = { what, s, end, top, name: first ? nameOf(first) : null, at: first ? topOf(first, s) : 0, placed: false };
      clear(); held = next;
    },
    room() {
      if (!held) return;
      if (getComputedStyle(held.s).position === 'static') { held.s.style.position = 'relative'; held.placed = true; }
      held.s.appendChild(held.end); held.s.scrollTop = held.top;
    },
    end() {
      if (!held) return;
      const { s, name, at } = held, kept = still(); clear();
      const row = kept && name && [...body.querySelectorAll(rows)].find((r) => nameOf(r) === name);
      if (row) s.scrollTop += topOf(row, s) - at;
    },
  };
}
