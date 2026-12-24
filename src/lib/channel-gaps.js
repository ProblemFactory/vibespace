// WHAT IS NOT HERE YET, SAID AT ITS SPOT (rows B-7169 and B-24f6) — one shape, one line, for a conversation's window and for a thread's pane.
// The hub names the spots (src/channel-stretch.js `spots`, `threadSpots`); the rule of where one is drawn is that module's `spotIn`. Times and a count alone,
// never a name. Every word is textContent.
import * as Stretch from '../channel-stretch.js';
import { t } from './i18n.js';
import { stampAt } from './page-time.js';

/** The words of a spot. */
export function gapText(spot) {
  if (spot.later) return spot.state === 'ended' ? t('Later replies of this thread are missing here: the service does not give them') : spot.state === 'waits' ? t('Later replies of this thread are missing here: they come once this conversation is read again') : t('Later replies of this thread are still being brought…');
  const span = { from: stampAt(spot.from, { words: true }), to: stampAt(spot.to, { words: true }) };
  if (spot.state === 'done') return t('{n} messages from {from} to {to} were brought later', { n: spot.n, ...span });
  if (spot.state === 'ended') return t('Messages from {from} to {to} are missing here: the service does not give them', span);
  if (spot.state === 'waits') return t('Messages from {from} to {to} are missing here: they come once this conversation is read again', span);
  return t('Messages from {from} to {to} are still being brought…', span);
}
/** The line of a spot; `show` (optional) = what its press does: the messages brought since these rows were drawn. */
export function gapLine(spot, { behind = false, show = null } = {}) {
  const line = document.createElement('div');
  line.className = 'chan-gap';
  line.dataset.gap = spot.later ? 'later' : spot.state;
  line.appendChild(document.createElement('span')).textContent = gapText(spot);
  if (behind && show) {
    const b = line.appendChild(document.createElement('button'));
    b.type = 'button'; b.className = 'chan-gap-show'; b.textContent = t('Show them');
    b.addEventListener('click', () => { b.disabled = true; Promise.resolve(show()).catch(() => {}).then(() => { b.disabled = false; }); });
  }
  return line;
}
/**
 * THE SPOTS OF ONE LIST. `heard(spots)` = what a page's answer says (each names every spot of the conversation), `draw()` = after rows came. A finished
 * one that this list heard of keeps its line as long as the list lives: the Mark read that clears it at the hub is the opening of this very window.
 * `show(row)` = bring the messages right before `row` that are held and not drawn.
 */
const rowsIn = (list) => [...list.children].filter((x) => x.classList.contains('chanmsg') && x.dataset.vid);
/** `act()` puts rows or lines in: the row at the view's top keeps its place, so that nothing moves under the reader's eyes. */
export function keepView(list, act) {
  const topOf = (x) => x.getBoundingClientRect(), edge = topOf(list).top, seen = rowsIn(list).find((x) => topOf(x).bottom > edge), was = seen ? topOf(seen).top : 0;
  act();
  const moved = seen && seen.isConnected !== false ? topOf(seen).top - was : 0;
  if (moved) list.scrollTop += moved;
}
export function createGapLines(list, { show = null } = {}) {
  let spots = [];
  const told = new Map(), lines = new Map();   // by the spot's key: that one stays while it is brought
  const keyOf = (s) => String(s.key || s.from);
  const headOf = (row) => { const p = row.previousElementSibling; return p && p.classList.contains('chanmsg-day') ? p : row; };
  function draw() {
    if (spots.length || lines.size) keepView(list, drawNow);
  }
  function drawNow() {
    const rows = rowsIn(list), at = rows.map((x) => ({ at: Number(x.dataset.at) || 0, id: x.dataset.vid })), stands = new Set();
    for (const spot of spots) {
      if (spot.later) continue;   // a thread's end: the pane's own
      const p = Stretch.spotIn(at, spot);
      if (!p) continue;
      const key = keyOf(spot), was = lines.get(key), sign = `${gapText(spot)} ${p.behind}`;
      stands.add(key);
      let line = was;
      if (!was || was._sign !== sign) { line = gapLine(spot, { behind: p.behind, show: show && (() => show(list.querySelector(`:scope > .chanmsg[data-vid="${CSS.escape(at[p.i].id)}"]`))) }); line._sign = sign; if (was) was.remove(); lines.set(key, line); }
      const head = headOf(rows[p.i]);
      if (line.nextElementSibling !== head) list.insertBefore(line, head);
    }
    for (const [key, line] of lines) if (!stands.has(key)) { line.remove(); lines.delete(key); }
  }
  /** The rows that stand right behind a line whose spot moved down or went (`gone`): what was brought there is held and not drawn. */
  function stale() {
    const out = [];
    for (const [key, line] of lines) {
      const spot = spots.find((s) => !s.later && keyOf(s) === key);
      let row = line.nextElementSibling;
      while (row && !(row.classList.contains('chanmsg') && row.dataset.vid)) row = row.nextElementSibling;
      if (row && !(spot && String(spot.before) === row.dataset.vid)) out.push({ row, gone: !spot });
    }
    return out;
  }
  return {
    draw,
    stale,
    before: (vid) => spots.some((s) => s.before === String(vid)),
    heard(named) {
      const now = Array.isArray(named) ? named : [], keys = new Set(now.map(keyOf));
      for (const s of now) if (s.state === 'done') told.set(keyOf(s), s);
      spots = [...now, ...[...told].filter(([k]) => !keys.has(k)).map(([, s]) => s)];
    },
    cleared() { lines.clear(); },
  };
}
