// WHAT IS NOT HERE YET, SAID AT ITS SPOT (rows B-7169 and B-24f6) — one shape, one line, for a conversation's window and for a thread's pane.
// The hub names the spots (src/channel-stretch.js `spots`, `threadSpots`); the rule of where one is drawn is that module's `spotIn`. Times and a count alone,
// never a name. Every word is textContent.
import * as Stretch from '../channel-stretch.js';
import { t } from './i18n.js';
import { stampAt } from './page-time.js';

/** The words of a spot. */
export function gapText(spot) {
  if (spot.state !== 'done' && spot.you) return t('{line} ({m} of those that came name you)', { line: gapText({ ...spot, you: 0 }), m: spot.you });
  if (spot.later) return spot.state === 'ended' ? t('Later replies of this thread are missing here: the service does not give them') : spot.state === 'waits' ? t('Later replies of this thread are missing here: they come once this conversation is read again') : t('Later replies of this thread are still being brought…');
  const span = { from: stampAt(spot.from, { words: true }), to: stampAt(spot.to, { words: true }) };
  if (spot.state === 'done') return spot.you ? t('{n} messages from {from} to {to} were brought later, {m} naming you', { n: spot.n, m: spot.you, ...span }) : t('{n} messages from {from} to {to} were brought later', { n: spot.n, ...span });
  if (Stretch.gaveUp(spot)) return t('Messages from {from} to {to} are missing here: VibeSpace stopped asking for them', span);   // the service lists them; the hub ended its own walk (a topic's alone: one read from its first reply on goes on where it was)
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
 * WHAT LINE STOOD BEFORE THE PERSON'S EYES (主开发 r17365), a finished one or one that says how many name the person: conversation → what was seen (`Stretch.sightOf`), as long as this
 * page lives. A Mark read hands it to the hub, which lets go of those words, or of the mark on the chat's row, only then: opening a busy chat marks it read at once, before anybody scrolled up to that line.
 */
const seenIn = new Map(), toldIn = new Map();   // …and the keys that a Mark read has told: each is told once
const inView = new Map();   // line → its conversation: where it stands is inside its list's view, whoever looks at it
const SEEN_MAX = 16;   // as many as the hub takes with one Mark read (src/routes/channels.js)
const put = (m, conv, key) => { if (!m.has(conv)) m.set(conv, new Set()); m.get(conv).add(key); };
/** A window on another desktop, or a page behind another, keeps its lines where they are: no observer calls when it is shown again. So the lines in view are asked once more here. */
export function seenGaps(conv) {
  for (const [line, c] of inView) if (c === conv && shown(line)) noteSeen(conv, line._key);
  return [...(seenIn.get(conv) || [])].slice(0, SEEN_MAX);
}
/** …a Mark read has told the hub: these are done with. */
export function gapsTold(conv, keys) { const s = seenIn.get(conv); for (const k of keys) { put(toldIn, conv, k); if (s) s.delete(k); } if (s && !s.size) seenIn.delete(conv); }
const noteSeen = (conv, key) => { if (!(toldIn.get(conv) || new Set()).has(key)) put(seenIn, conv, key); };
/** a page that is looked at, and the line in a window that is shown */
const shown = (line) => !document.hidden && line.isConnected && (typeof line.checkVisibility !== 'function' || line.checkVisibility({ visibilityProperty: true }));
/** A line came into its list's view, or left it (the observer's word; one taken away has left). */
function heed(conv, line, inside) {
  if ((inside || inView.has(line)) && shown(line)) noteSeen(conv, line._key);   // one that leaves a window that is shown was looked at until now
  if (inside && line.isConnected) inView.set(line, conv); else inView.delete(line);
}
/**
 * THE SPOTS OF ONE LIST. `heard(spots)` = what a page's answer says (each names every spot of the conversation), `draw()` = after rows came. A finished
 * one that this list heard of keeps its line as long as the list lives: the Mark read that clears it at the hub is the opening of this very window.
 * `show(row)` = bring the messages right before `row` that are held and not drawn; `conv` = whose list it is (`seenGaps`).
 */
const isRow = (x) => x.classList.contains('chanmsg') && !!x.dataset.vid;
const rowsIn = (list) => [...list.children].filter(isRow);
/** the row that stands right behind a line now */
const rowAfter = (line) => { let x = line.nextElementSibling; while (x && !isRow(x)) x = x.nextElementSibling; return x; };
/**
 * `act()` puts rows or lines in: the row at the view's top keeps its place, so that nothing moves under the reader's eyes. WHERE THEY ARE IS ASKED HERE, in the moment the rows go in
 * (B-9506): an older page waited for reads for a second, and who scrolled on meanwhile was thrown back to the top they had asked from. `behind` = the head of the list that the rows go in
 * after (a thread's first message and its rule): the row that keeps its place is the first one in view behind it; where the head alone fills the view, that one is. With no
 * message in view (an empty list's own line, the drafts at the end) it is whatever of the list stands there.
 */
export function keepView(list, act, { behind = null } = {}) {
  const boxOf = (x) => x.getBoundingClientRect(), box = boxOf(list), rows = rowsIn(list), kids = [...list.children], later = behind ? kids.slice(kids.indexOf(behind) + 1).filter(isRow) : [];
  const inView = (x) => boxOf(x).bottom > box.top, seen = later.find((x) => inView(x) && boxOf(x).top < box.bottom) || rows.find(inView) || kids.find(inView), was = seen ? boxOf(seen).top : 0;
  act();
  const moved = seen && seen.isConnected !== false ? boxOf(seen).top - was : 0;
  if (moved) list.scrollTop += moved / (box.height / list.offsetHeight || 1);   // a box is told in the screen's pixels, a place in the list's own
}
export function createGapLines(list, { show = null, conv = null } = {}) {
  let spots = [];
  const io = conv && typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => { for (const x of entries) heed(conv, x.target, x.isIntersecting); }, { threshold: 0.5 }) : null;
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
      const key = keyOf(spot), was = lines.get(key), sight = Stretch.sightOf({ ...spot, key }), sign = `${gapText(spot)} ${p.behind}`;
      stands.add(key);
      let line = was;
      if (!was || was._sign !== sign) { const made = gapLine(spot, { behind: p.behind, show: show && (() => show(rowAfter(made))) }); line = made; line._sign = sign; if (was) { heed(conv, was, false); was.remove(); } lines.set(key, line); if (io && sight) { line._key = sight; io.observe(line); } }
      const head = headOf(rows[p.i]);
      if (line.nextElementSibling !== head) list.insertBefore(line, head);
    }
    for (const [key, line] of lines) if (!stands.has(key)) { heed(conv, line, false); line.remove(); lines.delete(key); }
  }
  /** The rows that stand right behind a line whose spot moved down or went (`gone`): what was brought there is held and not drawn. */
  function stale() {
    const out = [];
    for (const [key, line] of lines) {
      const spot = spots.find((s) => !s.later && keyOf(s) === key);
      const row = rowAfter(line);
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
    cleared() { for (const line of lines.values()) inView.delete(line); lines.clear(); if (io) io.disconnect(); },
  };
}
