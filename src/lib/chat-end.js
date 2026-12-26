/**
 * A VIEW THAT STANDS AT ITS END STAYS AT ITS END (row B-7b3d). The live tail's follow answers CARDS: every create and edit asks for it. Two things
 * asked for nothing, and a person at the end lost the last lines until the next card came:
 *   · THE LIST'S OWN BOX CHANGED ITS HEIGHT: the message box grows while a long message is typed, the running line comes, an attachment strip, the
 *     resume bar, the search bar, the window drawn lower, a keyboard where the browser makes the page smaller for it. The list keeps its scroll, so what it
 *     loses it loses at the bottom;
 *   · A LINE OF THE PAGE'S OWN was added below the edge («Stop did not reach the agent», «the new model waits»): it stood where nobody saw it.
 * ONE place each, never one a cause: the box is watched (a ResizeObserver, told after the frame's layout and before its paint), and the page's own lines
 * all pass one door (chat-renderers `appendSystem` → `line`). Neither waits for a timer.
 *
 * WHO STANDS AT THE END is read off the page, not off the pin alone (a pin holds up to 50 px short of it): the distance to the end as it was BEFORE the
 * change. A line's door reads it before the line is there; the box's observer comes after the fact and counts with the box the list had then. Anything
 * between is somebody reading, and stays to the pixel: a view a little above the end, a card opened by hand below the text being read, a search or a
 * jump that landed. So does a reader whom a TALLER box brought to the end (the browser cuts the scroll; a chat shorter than that box is in view whole): over
 * the same cards, with no act of theirs and no follow of the view's own since, the box small again leaves them where it puts them. A hidden view does nothing.
 *
 * WHO IS MOVING THE VIEW is not taken back: the first frame of a notch still stands at the end. What came meanwhile is OWED until the hand has been off
 * the list for HAND_MS (the one clock here, and it runs only then), and given only to a view that did not go up, over cards that did not grow.
 *
 * NOT ITS OWN: a change of the list's WIDTH (a window drawn by its corner changes both) wraps the text anew, and the distance before it is not to be known
 * from here: nothing is done.
 */

/** Less than this is «at the end»: the three numbers are rounded each for itself (scrollTop is a fraction on a scaled screen). */
export const AT_END_PX = 2;
/** The person moves the view: their last act on it (a wheel, a finger, a paging key, the scrollbar taken) is younger than this. */
export const HAND_MS = 150;

/**
 * Did the view stand at its end before its box changed? `sh`, `st` as they are now, `chWas` = the box's height before, `shSeen` = the scroll height at the
 * view's last scroll. A DISTANCE BELOW NOTHING has three causes. A conversation shorter than its box: all of it was in view. The browser put back a scroll it
 * had cut when the box was taller (its scroll anchoring, measured in a page: 23 px of a 36 px line): it stood at that box's end, and the cards are as long as
 * they were. Or the cards got shorter in this very frame: where the view stood is not known, and nobody is moved.
 */
export const stoodAtEnd = ({ sh, st, chWas, shSeen }) => { const d = sh - st - chWas; return Math.abs(d) < AT_END_PX || (d < 0 && (st < 1 || sh >= shSeen)); };

/**
 * `may()` = the view follows its live tail and is on the screen; `moving()` = the person moves it just now; `keep()` = write the end now, in this frame;
 * `follow()` = the view's ordinary follow, before the next paint; `seen()` = its last scroll as it was told, `{st, sh, ch, t}`; `acted(t)` = the person positioned
 * the view after `t`; `followed(t)` = the view asked for its own end since `t`; `drawn()` = the box, or a line of the page's own, has changed, whoever reads. → { line(change), stays(shSeen), dispose() }. `ResizeObs`, `later`, `never`:
 * a suite's stand-ins.
 */
export function keepEnd(list, { may, moving = () => false, keep, follow = keep, seen = () => null, acted = () => false, followed = () => false, drawn = () => { }, ResizeObs = globalThis.ResizeObserver, later = (f, ms) => setTimeout(f, ms), never = (t) => clearTimeout(t) }) {
  // `box`, `wide` = the list's height and width on the last frame it was shown; `owed` = where the view stood, and how high the cards were, when something
  // came under a moving hand; `stand` = where a reader stood, over cards how high, and when that was told, whom a taller box then brought to the end
  let box = 0, wide = 0, owed = null, stand = null, clock = null, inLine = false, over = false;
  const gap = () => list.scrollHeight - list.scrollTop - list.clientHeight;
  const holds = () => !!owed && list.scrollTop - owed.st > -AT_END_PX && list.scrollHeight - owed.sh < AT_END_PX;
  /** how high the cards are: the list's own measure, but where all of them are in view that is the box's; then as they were told, if they fit */
  const cards = (told) => (list.scrollHeight > list.clientHeight ? list.scrollHeight : Math.min(told, list.clientHeight));
  /** a reader still: the same cards, no further down than they stood, no act of theirs and no follow of the view's own since */
  const reader = () => { if (stand && (cards(stand.sh) !== stand.sh || list.scrollTop - stand.st >= AT_END_PX || acted(stand.t) || followed(stand.t))) stand = null; return !!stand; };
  const stood = (chWas, shSeen = seen()?.sh) => stoodAtEnd({ sh: list.scrollHeight, st: list.scrollTop, chWas, shSeen });
  const again = () => { never(clock); clock = later(settled, HAND_MS); };
  const give = (how) => { if (moving()) { owed = { st: list.scrollTop, sh: list.scrollHeight }; again(); } else { owed = null; how(); } };
  function settled() {
    if (!owed || over) return;
    const can = may() && list.clientHeight > 0;   // asked first: a debt nobody can be given waits for no hand
    if (can && moving()) { again(); return; }
    const due = can && holds();
    owed = null; never(clock);
    if (due) keep();
  }
  /** at its end now; or it was until the box changed in this very frame (its observer is told later); or its end is still owed */
  const stands = (shSeen) => !reader() && (gap() < AT_END_PX || holds() || (box > 0 && list.clientHeight !== box && list.offsetWidth === wide && stood(box, shSeen)));
  const ro = typeof ResizeObs === 'function' ? new ResizeObs(() => {
    if (over || !(list.clientHeight > 0)) return;   // hidden: the box it had on the screen is the one that counts when it is shown again
    const was = box, same = list.offsetWidth === wide, debt = !!owed;
    box = list.clientHeight; wide = list.offsetWidth;
    settled(); if (was > 0 && (box !== was || !same)) drawn();
    if (!(was > 0) || box === was || !same || reader()) return;
    if (gap() < AT_END_PX) {   // by the box THEY were told with, never by `was` (one that grows over two frames is told of its first cut in the second), and by the
      // cards as they are now: a card opened by hand tells no scroll
      const at = box > was && !debt ? seen() : null, sh = at && cards(at.sh);
      if (at && !followed(at.t) && sh - at.st - at.ch >= AT_END_PX) stand = { st: at.st, sh, t: at.t };
    } else if (may() && stood(was)) give(keep);
  }) : null;
  ro?.observe(list);
  return {
    /** lines of the page's own come, go or take each other's place in `change()`: who stood at the end before it stands there after it */
    line(change) {
      if (inLine || over || !may() || !(list.clientHeight > 0)) { const put = change(); if (!inLine && !over) drawn(); return put; }
      const at = stands();
      inLine = true;
      try { return change(); } finally { inLine = false; if (at && may()) give(follow); }
    },
    /** asked by the view's own scroll handler before it takes the pin off: with no hand on the list, does it stand at the end of the box as it was a frame ago
     *  (or is its end still owed)? A scroll the browser made is told in the next frame, beside a box that may have got smaller since: that is no reader who
     *  left the end. `shSeen` = the scroll height told BEFORE this scroll: `seen()` is this one by then. Yes = the asker follows, and nothing is owed any more */
    stays(shSeen) { const yes = !over && may() && !moving() && stands(shSeen); if (yes) { owed = null; never(clock); } return yes; },
    dispose() { over = true; owed = null; never(clock); ro?.disconnect(); },
  };
}
