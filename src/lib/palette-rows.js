// PURE (no imports, no globals) — THE CTRL+K PALETTE's ROWS (主开发 r12618, the owner's report: «the list refreshes wildly, Enter picks
// the wrong row»). src/lib/session-palette.js asks it; its fast suite is scripts/test-session-palette-rows.mjs.
//   L1 WHAT A PERSON SELECTED STAYS SELECTED: the selection is the ROW, by its identity (paletteKeyOf) — never a number. A refresh keeps
//      it where that row is still listed; where it left the list, the row now at its place; only the person's own typing moves it to
//      the top (keepSelected).
//   L2 A REFRESH THAT CHANGES NOTHING TOUCHES NOTHING: rows are patched by their identity (patchRows — the house's keyed-row pattern,
//      docs/kb-patterns.md): a row whose identity and shown words (paletteSigOf) stand keeps its node; a changed one is made again; the
//      order is fixed by moving only what stands out of place; what left goes. A change of selection moves one mark (markSelected).

/** A row's identity: a session by its id ON ITS MACHINE, a «new session here» row by its folder, the search row by its kind. */
export function paletteKeyOf(it) {
  if (!it) return '';
  if (it.searchAll) return 'search';
  if (it.newSession) return 'new:' + String(it.cwd || '');
  const s = it.s || {};
  return 'session:' + String(s.host || '') + ':' + String(s.webuiId || s.backendSessionId || s.claudeSessionId || s.sessionId || s.cwd || '');
}

/** What a row SHOWS (its words and its live dot): the same identity with other words is made again, nothing else is. */
export function paletteSigOf(it) {
  if (!it) return '';
  if (it.searchAll) return 'q\u0000' + String(it.q || '');
  if (it.newSession) return ['n', it.cwd || '', it.display || '', it.chip || '', it.isNew ? 1 : 0].join('\u0000');
  const s = it.s || {};
  const live = s.status === 'live' || s.status === 'tmux' || s.status === 'external';
  return ['s', live ? 1 : 0, it.label || '', s.hostName || '', s.cwd || ''].join('\u0000');
}

/** Each row's key in the list's order — a key met twice keeps the first and numbers the next (one node a key). */
export function paletteKeys(items) {
  const seen = new Map();
  return (items || []).map((it) => {
    const k = paletteKeyOf(it), n = seen.get(k) || 0;
    seen.set(k, n + 1);
    return n ? `${k}#${n}` : k;
  });
}

/** L1 — the selection after a refresh → the selected row's key (null on an empty list).
 *  `typed`: the person's own typing made this list (the first row is selected); else the SAME row where it is still listed, else the
 *  row now at the old one's place (`prevIndex`, clamped). */
export function keepSelected({ prevKey = null, prevIndex = 0, items = [], typed = false } = {}) {
  const keys = paletteKeys(items);
  if (!keys.length) return null;
  if (typed || prevKey == null) return keys[0];
  if (keys.includes(prevKey)) return prevKey;
  return keys[Math.min(Math.max(0, Number(prevIndex) || 0), keys.length - 1)];
}

/** L2 — the list's rows patched by identity → { made, moved, removed } (what this call touched; all 0 when nothing changed).
 *  `listEl`: an element (its `children`, `insertBefore`, `replaceChild`; each row its `dataset`, `classList`, `remove`). `make(it)`
 *  builds one row's element (the page's own words). The selected row's mark is set by `selKey`. */
export function patchRows(listEl, items, { selKey = null, make } = {}) {
  const keys = paletteKeys(items);
  const have = new Map();
  for (const el of Array.from(listEl.children)) have.set(el.dataset.key, el);
  let made = 0, moved = 0, removed = 0;
  const keep = new Set();
  (items || []).forEach((it, i) => {
    const key = keys[i], sig = paletteSigOf(it);
    let el = have.get(key), fresh = false;
    if (el && el.dataset.sig !== sig) { const nu = make(it); nu.dataset.key = key; nu.dataset.sig = sig; listEl.replaceChild(nu, el); el = nu; fresh = true; made++; }
    else if (!el) { el = make(it); el.dataset.key = key; el.dataset.sig = sig; fresh = true; made++; }
    keep.add(key);
    const at = listEl.children[i];
    if (at !== el) { listEl.insertBefore(el, at || null); if (!fresh) moved++; }
  });
  for (const el of Array.from(listEl.children)) if (!keep.has(el.dataset.key)) { el.remove(); removed++; }
  markSelected(listEl, selKey);
  return { made, moved, removed };
}

/** One mark moves: the row whose key is `selKey` carries `active`, no other (a row already right is left as it is). */
export function markSelected(listEl, selKey) {
  for (const el of Array.from(listEl.children)) {
    const on = el.dataset.key === selKey;
    if (el.classList.contains('active') !== on) el.classList.toggle('active', on);
  }
}
