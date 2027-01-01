// WHAT WAS DONE IN A FOLDER (the person's question of 2027-01-01 at the Usage window's «By project»: a row was one path of another computer, and nothing said of which computer, which program, which conversation). A look at a row names the three
// conversations that used most there; a press opens a small menu of the three, for a tip cannot be pressed. Who they are the hub picks (only=folder: src/usage-history.js _folderEnd). PURE: imports nothing, touches no DOM; the window
// (./usage-window.js) asks, draws the menu and opens.

/** how long a hand stays at a folder before who used it is asked: one that only passes asks nothing */
export const FOLDER_DWELL_MS = 500;
/** the measure that the three are picked by, where a panel shows `metric`: of a ratio, or of how many conversations, one conversation has no part; and a price that is not known is none to pick by */
export const folderMeasure = (metric, pricesHeld = false) => ({ cacheHitRatio: 'totalTokens', sessions: 'requests', ...(pricesHeld ? { cost: 'totalTokens' } : {}) })[metric] || metric;
/** the hub's three, by the names that this page has for them (`sessions`: its rows by conversation; of a team its members); one that is not among those keeps the hub's */
export function namedHere(top, sessions) {
  const want = new Set((top || []).map((x) => x.key)), had = new Map(); for (const r of sessions || []) for (const m of r.team ? r.members || [] : [r]) if (want.has(m.key) && (r.team || !had.has(m.key))) had.set(m.key, m.name);
  return (top || []).map((x) => ({ ...x, name: had.get(x.key) || x.name || null }));
}
const NAME_MAX = 36;
/** a part in per cent, in whole ones: something is never «0%», and not all of it never «100%» */
export const percent = (v) => (v >= 1 ? '100%' : v < 0.01 ? '<1%' : `${Math.min(99, Math.round(v * 100))}%`);
/** one of the three in words: «Quay drawings · Codex · 63% of it · its helpers 40% of that» (two bare per cents side by side were read twice). `program(be)`: what the program is called */
export function usedWords(x, t, program) {
  const name = x.name || t('Unnamed conversation · {id}', { id: String(x.key).slice(0, 8) });
  return [name.length > NAME_MAX ? `${name.slice(0, NAME_MAX - 1)}…` : name, program(x.be), x.share === null ? null : t('{part} of it', { part: percent(x.share) }), x.helpers === null ? null : t('its helpers {part} of that', { part: percent(x.helpers) })].filter(Boolean).join(' · ');
}
/** how wide words stand in a chart's letters of 12 px, near enough: a Chinese or Japanese sign is as wide as it is high */
const wide = (s) => [...s].reduce((n, c) => n + (c.codePointAt(0) > 0x2e7f ? 12 : 6.8), 0);
/** THE NAME AT THE SIDE OF A BAR, IN `px`: a chart cuts a name that is too long at its front, and there stands the computer. So the path gives way, in its middle: «Workshop · …\comic». A folder of this machine is left as it is */
export function folderFit(r, px) {
  const full = r.name || r.key; if (!r.path || !full.endsWith(r.path) || wide(full) <= px) return full;
  const head = full.slice(0, full.length - r.path.length); let tail = [...r.path]; while (tail.length > 8 && wide(head) + wide(tail.join('')) + 12 > px) tail = tail.slice(1);
  const cut = tail.length < r.path.length ? tail.findIndex((c) => c === '/' || c === '\\') : -1; if (cut > 0 && cut < tail.length - 1) tail = tail.slice(cut);   // (not in the middle of a folder's name, where a whole one still has room)
  return `${head}…${tail.join('')}`;
}
/** A FOLDER'S ROW IN SHORT: the last two parts of its path, as ever, and before them the computer where it is another one (the row's `name`: «Workshop · C:\work\comic») */
export function folderShort(r) {
  if (!r.path) return r.key === 'unknown' ? r.key : r.key.split('/').slice(-2).join('/');
  const two = r.path.split(/[\\/]+/).filter(Boolean).slice(-2).join('/'), full = r.name || r.key; return full.endsWith(r.path) ? `${full.slice(0, full.length - r.path.length)}${two}` : two;
}
