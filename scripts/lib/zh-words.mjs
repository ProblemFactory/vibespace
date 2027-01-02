// WHAT THE PAGE SAYS IN CHINESE, BY ITS ENGLISH (主开发 r20173). A suite that looks for a Chinese sentence takes it from the dictionary the page itself has, so a name that is changed in the whole product at once
// (src/lib/i18n-zh.js, by scripts/zh-names.mjs) changes here with it, and no suite holds a second copy of the older one.
//   zhSays('Try again')                      → the value, as it is; a key the dictionary has not is an error that names it
//   zhSays('{n} machines', { n: 2 })         → with its parameters put in, as t() does
//   zhLike('{n} machines')                   → a pattern of it: what stands for a parameter may be anything (`.+?`) or what `{ as: { n: '(\\d+)' } }` says; `{ whole: true }` from its start to its end
//   zhQuoted('Night crew')                → a pattern of a name between the page's Chinese quotes: “ ” since r20204, 「 」 before the run that gives them
//   zhClause('The agent is starting. What …') → its first clause (1, 2 … the later ones; then its parameters): a long sentence that a suite knows by one part of it
// PURE but for the one import. Used by suites that run under Node and, through JSON.stringify(zhSays(…)) or String(zhLike(…)), by what they evaluate in a page.
import zh from '../../src/lib/i18n-zh.js';
const PARAM = /\{([a-zA-Z_]\w*)\}/g;
export function zhSays(key, params = null) {
  const v = zh[key];
  if (typeof v !== 'string') throw new Error(`zhSays: the Chinese dictionary has no «${key}»`);
  return params ? v.replace(PARAM, (m, name) => (name in params ? String(params[name]) : m)) : v;
}
export function zhLike(key, { whole = false, as = {} } = {}) {
  const body = zhSays(key).split(PARAM).map((x, i) => (i % 2 ? as[x] || '.+?' : x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))).join('');
  return new RegExp(whole ? `^${body}$` : body);
}
export const zhQuoted = (name) => new RegExp(`[「“]${String(name).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}[」”]`);
export function zhClause(key, n = 0, params = {}) {
  const c = zhSays(key).split(/\s*——\s*|\s+—\s+|[。；：]/)[n];
  if (!c) throw new Error(`zhClause: «${key}» has no clause ${n}`);
  return c.replace(PARAM, (m, name) => (name in params ? String(params[name]) : m));
}
