// WHAT WAS DONE IN A FOLDER (the person's question of 2027-01-01 at the Usage window's «By project»: a row was one path of another computer, and nothing said of which computer, which program, which conversation). A look at a row names the three
// conversations that used most there; a press opens a small menu of the three, for a tip cannot be pressed. PURE: imports nothing but PURE, touches no DOM; the window (./usage-window.js) asks, draws the menu and opens.
import { unpricedOf } from './usage-cost-words.js';

/** the two crosses that say it: asked for at the first look at a folder, never with a load */
export const FOLDER_CROSSES = 'session:project,session:origin';
const NAME_MAX = 36;
/** a cross with the conversations down its side, one entry a conversation: of a team its members, and one that was also by itself (before it came in) once, with both added */
function byConversation(rows) {
  const out = new Map(); for (const r of (rows || []).flatMap((x) => (x.members && x.members.length ? x.members : [x]))) { const its = out.get(r.key) || out.set(r.key, {}).get(r.key); for (const [k, c] of Object.entries(r.cells || {})) (its[k] = its[k] || []).push(c); }
  return out;
}
/** THE THREE THAT USED MOST IN `folder` → [{ key, be, name, share, helpers }], the most first. `share`: its part of all that was done there; `helpers`: the part of the conversation that its helpers did (they are counted in the conversation that
 *  started them) — null where it has none, or where a part of it has no price. `pivots`: the two crosses · `sessions`: the answer's rows by conversation, which have the names · `val`: a cell's figure by the measure that is looked at */
export function topIn(folder, { pivots, sessions }, val) {
  const facts = new Map(); for (const r of sessions || []) for (const m of r.team ? r.members || [] : [r]) facts.set(m.key, m);
  const sum = (cells) => (cells || []).reduce((n, c) => n + (val(c) || 0), 0), parts = byConversation(pivots && pivots['session:origin']);
  const all = [...byConversation(pivots && pivots['session:project'])].filter(([, its]) => its[folder]).map(([key, its]) => ({ key, used: sum(its[folder]), unpriced: its[folder].some(unpricedOf) })), whole = all.reduce((n, x) => n + x.used, 0);
  return all.sort((a, b) => b.used - a.used || (a.key < b.key ? -1 : 1)).slice(0, 3).map(({ key, used, unpriced }) => {
    const f = facts.get(key) || {}, its = parts.get(key) || {}, total = Object.values(its).reduce((n, cells) => n + sum(cells), 0), helped = sum(its.subagent) + sum(its.workflow);
    return { key, be: f.be || 'claude', name: f.name || null, share: unpriced || !(whole > 0) ? null : used / whole, helpers: unpriced || !(total > 0) || !(helped > 0) ? null : helped / total };
  });
}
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
