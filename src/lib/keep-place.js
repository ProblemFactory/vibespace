// keep-place.js — A FORM THAT IS DRAWN ANEW STAYS WHERE IT IS READ (2.369.468; imports nothing). Manage agents empties itself and fills again at every change of the accounts, a person's own press among them: the page
// jumped to its top, the row just answered was out of sight with what it said, and on a phone the button that installs a program lay under the finger. While the new rows come the old height is kept
// (one element without a size, at the old end), so the place holds; at the end the first row that was in view stands where it stood, whatever has grown above it. A person who scrolls meanwhile has it.
//   placeKeeper(body, rows) → { hold(what), room(), end() }: hold before the old rows go (`what`: another part of the form is another place), room once they went, end when the last pass is drawn
const scrollerOf = (el) => { for (let p = el; p && p.nodeType === 1; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return p; return null; };
const nameOf = (el) => el.dataset.id || el.dataset.host || '';

export function placeKeeper(body, rows) {
  let held = null;
  const clear = () => { if (!held) return; held.end.remove(); if (held.placed) body.style.position = ''; };
  const topOf = (el, s) => { const b = s.getBoundingClientRect(); return (el.getBoundingClientRect().top - b.top) / (b.height / s.offsetHeight || 1); };   // (the page may be drawn larger: a box is then larger than what a scroll counts)
  return {
    hold(what) {
      if (held && held.what === what) return;   // the pass before this one never ended: the place it held stands
      clear(); held = null;
      const s = scrollerOf(body);
      if (!s || s.scrollTop < 1 || body.dataset.keptPlace !== what) { body.dataset.keptPlace = what; return; }
      const first = [...body.querySelectorAll(rows)].find((r) => nameOf(r) && topOf(r, s) + r.offsetHeight > 0), end = document.createElement('div');
      end.setAttribute('aria-hidden', 'true'); end.style.cssText = `position:absolute;left:0;width:1px;height:1px;pointer-events:none;top:${(s === body ? body.scrollHeight : body.offsetHeight) - 1}px`;
      held = { what, s, end, top: s.scrollTop, name: first ? nameOf(first) : null, at: first ? topOf(first, s) : 0, placed: false };
    },
    room() {
      if (!held) return;
      if (getComputedStyle(body).position === 'static') { body.style.position = 'relative'; held.placed = true; }
      body.appendChild(held.end); held.s.scrollTop = held.top;
    },
    end() {
      if (!held) return;
      const { s, top, name, at } = held, still = Math.abs(s.scrollTop - top) <= 1; clear(); held = null;
      const row = still && name && [...body.querySelectorAll(rows)].find((r) => nameOf(r) === name);
      if (row) s.scrollTop += topOf(row, s) - at;
    },
  };
}
