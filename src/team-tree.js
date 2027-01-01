'use strict';
// A TEAM IN LAYERS, AND EVERY RIGHT IN IT TRACED (the owner's words of 2026-12-31). PURE (CJS): no page, no clock, no file; the hub and the page read the same.
// THE TREE. The team is the top layer (`TOP`), labels stand below it and below each other (`up`: the id of the one above, null: the top), a conversation stands under one label (`lid`) or under none. Nothing here knows the name of any label: none exists before somebody makes it.
//   { lead, leadN, set, labels: [{ id, name, up, by, at, n, lead, leadN, set, away }], ones: [{ key, name, lid, by, n, own, ended }], rights: [{ to, act, over: 'team' | { lid } | { key } | null, pass, by, at, n }], pays, went }
//   `went`: what one had and has no more, as it was, with who took it and when: [{ to, act: a right | 'lead', over, overName, by, at, n }], the oldest first.
// A VALUE PASSES DOWN AND ONLY GETS SMALLER. Each layer has its own word at it, what nobody set follows the one above, and the smallest holds; but the person's word at a layer stands in the place of every other one there, larger or smaller, and of all that comes from above it, until the person takes it back: what it stands over is kept, and holds again then. `set[k]`: the words there, [{ place: 'you' or
//   the label whose lead said it, v, by, at, n }]; `own[k]`: what was picked for one conversation alone, `under` it what whoever leads had picked before the person did. «No limit» (NOLIMIT) is a word that somebody said, never a large number and never «nothing set».
// THE BOOK. A line an act: { n, at, by, name: what whoever did it was called then, act, on: { kind, id, name }, k, from, to, as: 'lead' | 'right' | 'maker' | 'own', right: the number of the line that gave that right, of, why, list, room }. So where a right comes from is a walk through
//   those numbers up to the person, and it holds after the conversation, the label and the right are gone. `treeAt` reads the same lines from the first one on: how the team stood at any moment.
const TOP = 'team', YOU = 'you', NOLIMIT = 'none';
const MODES = Object.freeze(['plan', 'default', 'acceptEdits', 'auto', 'bypassPermissions']), EFFORTS = Object.freeze(['low', 'medium', 'high', 'xhigh', 'max']);
/** what a layer can say, in the order it is read; `whole`: of a layer as a whole, shared by all in it */
const KEYS = Object.freeze(['mode', 'models', 'effort', 'money', 'many', 'told', 'below']), WHOLE = Object.freeze(['money', 'many', 'below']);
/** what a right is for */
const ACTS = Object.freeze(['open', 'task', 'set', 'move', 'stop', 'archive', 'label', 'say', 'ask', 'billed']);
/** …where nobody ever said a word */
const BEGINS = Object.freeze({ mode: 'auto', models: null, effort: 'xhigh', money: NOLIMIT, many: NOLIMIT, told: 'all', below: true });

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), list = (l) => (Array.isArray(l) ? l : []), step = (l, v) => (l.indexOf(v) < 0 ? l.length : l.indexOf(v));
/** which of two is the smaller. Models: what is in both, in the order of the first one, for the first model named is what a conversation gets without a word */
function less(k, a, b) {
  if (a === undefined || a === null) return b; if (b === undefined || b === null) return a;
  if (k === 'mode') return step(MODES, a) <= step(MODES, b) ? a : b; if (k === 'effort') return step(EFFORTS, a) <= step(EFFORTS, b) ? a : b; if (k === 'models') return a.filter((x) => b.includes(x)); if (k === 'below') return a && b;
  if (k === 'told') return a === 'all' ? b : b === 'all' ? a : a === 'off' || b === 'off' ? 'off' : typeof a === 'number' ? Math.min(a, b) : a.filter((x) => b.includes(x)); return a === NOLIMIT ? b : b === NOLIMIT ? a : Math.min(a, b);
}
/** does `v` stay within `bound` */
const fits = (k, v, bound) => (k === 'models' ? bound === null || bound === undefined || list(v).every((x) => bound.includes(x)) : same(less(k, v, bound), v));

// ── the layers ──
const byId = (T, id) => T.labels.find((l) => l.id === id) || null;
/** the label and all above it, the team last. A label that is not there is the team */
function pathOf(T, id) { const out = []; for (let l = byId(T, id); l && !out.includes(l.id); l = byId(T, l.up)) out.push(l.id); return [...out, TOP]; }
const isIn = (T, id, root) => root === TOP || pathOf(T, id).includes(root), depthOf = (T, id) => pathOf(T, id).length - 1;
/** the labels right below one, in the order they were made; all below it */
const kidsOf = (T, id) => T.labels.filter((l) => !l.away && (l.up || TOP) === (id || TOP)), below = (T, id) => kidsOf(T, id).flatMap((l) => [l, ...below(T, l.id)]);
/** …all of them as they are written down: each behind the one it stands below */
const inOrder = (T) => below(T, TOP);
const leadOf = (T, id) => (id === TOP || !id ? T.lead : (byId(T, id) || {}).lead) || null;
/** what this one leads: the team, a label, null */
const leadsWhat = (T, key) => (!key ? null : T.lead === key ? TOP : (T.labels.find((l) => l.lead === key && !l.away) || {}).id || null);
/** who leads next above this place, `not` left out; null: the person */
function above(T, id, not = null) { for (const x of pathOf(T, id)) { const c = leadOf(T, x); if (c && c !== not) return c; } return null; }

// ── a value ──
const wordsAt = (T, id, k) => list(((id === TOP ? T.set : (byId(T, id) || {}).set) || {})[k]);
/** …those that count there: the person's alone, where there is one */
const countAt = (T, id, k) => { const all = wordsAt(T, id, k), you = all.filter((w) => w.place === YOU); return you.length ? you : all; };
/** what a layer itself says, whatever stands above it → a value | null: nobody said a word there */
const saysAt = (T, id, k) => countAt(T, id, k).reduce((v, w) => less(k, v, w.v), null);
/** how far above a word was said: the lower the number the higher */
const rank = (T, id, place) => (place === YOU ? -1 : pathOf(T, id).reverse().indexOf(place));
/** WHAT HOLDS AT A LAYER → { v, word: the one that says so, with `at0`: at which layer it stands | null: nobody ever said a word, others: the ones that do not hold }, the nearest first; `covered`: the person's word at that layer stands over it */
function holds(T, id, k) {
  const words = [], under = []; let v = null; const path = pathOf(T, id), top = path.findIndex((x) => wordsAt(T, x, k).some((w) => w.place === YOU)), upTo = top < 0 ? path : path.slice(0, top + 1);
  for (const x of upTo) { const its = countAt(T, x, k); for (const w of [...wordsAt(T, x, k)].sort((a, b) => rank(T, x, b.place) - rank(T, x, a.place))) if (its.includes(w)) words.push({ ...w, at0: x }); else under.push({ ...w, at0: x, covered: true }); }
  for (const w of words) v = less(k, v, w.v); if (v === null) return { v: BEGINS[k], word: null, others: [] };
  const word = words.find((w) => same(w.v, v)) || words.find((w) => k === 'models') || words[words.length - 1]; return { v, word, others: [...words.filter((w) => w !== word), ...under] };
}
/** two picks for one conversation: the person's stands over the other one, which is kept under it */
const pickOver = (had, x) => { const you = [x, had].find((p) => p && p.by === YOU), other = [x, had, had && had.under].find((p) => p && p.by !== YOU); if (!you) return x; const { under: _, ...bare } = you; return other ? { ...bare, under: other } : bare; };
/** …one taken back by `by` → what stands then | null */
const pickLess = (had, by) => { if (!had) return null; if (by === YOU) return had.under || null; if (had.by !== YOU) return null; const { under: _, ...bare } = had; return bare; };
/** …AND OF ONE CONVERSATION: what was picked for it alone stands first; what the person picked for it stands whatever its label says; anybody else's never goes beyond what was said of its label (where nobody said a word, nothing bounds it). `model`: the one it runs on */
function has(T, m, k) {
  const own = (m.own || {})[k], up = holds(T, m.lid || TOP, k === 'model' ? 'models' : k), under = own && own.under ? [{ ...own.under, place: 'lead', at0: 'own', covered: true }] : [], at = { ...up, others: [...under, ...up.others] }, mine = own ? { ...own, place: own.by === YOU ? YOU : 'lead', at0: 'own' } : null; if (mine) delete mine.under;
  if (k !== 'model') { const v = mine ? (own.by === YOU || !at.word ? own.v : less(k, own.v, at.v)) : at.v, hit = mine && same(v, own.v); return { v, word: hit ? mine : at.word, others: hit ? (at.word ? [at.word, ...at.others] : at.others) : mine ? [mine, ...at.others] : at.others }; }
  const may = at.v || [], v = mine && (own.by === YOU || !may.length || may.includes(own.v)) ? own.v : may[0] || (own && own.v) || null, hit = mine && v === own.v; return { v, word: hit ? mine : at.word, others: hit ? (at.word ? [at.word, ...at.others] : at.others) : mine ? [mine, ...at.others] : at.others };
}
/** what comes to a layer from above it and from the person: its own lead goes no further. `place`: whose word is asked about */
function given(T, id, k, place = id) { const strip = (l) => ({ ...l, set: { ...l.set, [k]: list((l.set || {})[k]).filter((w) => w.place === YOU || rank(T, id, w.place) < rank(T, id, place)) } }); return holds(id === TOP ? strip(T) : { ...T, labels: T.labels.map((l) => (l.id === id ? strip(l) : l)) }, id, k).v; }

// ── who may ──
/** does a right given over `over` reach that: { one } a conversation, { inside } within a layer, { whole } a label as a whole */
function covers(T, r, t) {
  const o = r.over, tops = pathOf(T, (T.ones.find((x) => x.key === r.to) || {}).lid).map((x) => leadOf(T, x)); if (!o) return !t.one && !t.inside && !t.whole;
  if (t.one) { const m = T.ones.find((x) => x.key === t.one); return !!m && t.one !== r.to && t.one !== T.lead && !tops.includes(t.one) && (o === 'team' || (o.key ? o.key === t.one : isIn(T, m.lid, o.lid))); }
  if (o.key) return false; const id = t.inside || t.whole; return !!id && !(t.whole && id === TOP) && (o === 'team' || (id !== TOP && isIn(T, id, o.lid) && !(t.whole && id === o.lid && o.inside)));
}
/** MAY `by` DO THIS HERE → { as: 'you' | 'lead' | 'maker' | 'right', of, n: the line of the book that says so } | null */
function may(T, by, act, t = {}) {
  if (by === YOU) return { as: YOU, of: null, n: null }; if (act === 'billed') { const p = list(T.pays).find((x) => x.to === by && !x.ended); return p ? { as: 'right', of: { act }, n: p.n } : null; } if (t.one && (t.one === by || t.one === T.lead)) return null; const K = leadsWhat(T, by), m = t.one && T.ones.find((x) => x.key === t.one);
  if (K && (m ? isIn(T, m.lid, K) : t.whole ? t.whole !== K && isIn(T, t.whole, K) : t.inside ? isIn(T, t.inside, K) : true)) return { as: 'lead', of: { id: K }, n: K === TOP ? T.leadN : byId(T, K).leadN };
  const l = t.whole && byId(T, t.whole); if (act === 'label' && l && l.by === by && may(T, by, 'open', { inside: l.up || TOP })) return { as: 'maker', of: { id: l.id }, n: l.n }; const r = T.rights.find((x) => x.to === by && x.act === act && covers(T, x, t)); return r ? { as: 'right', of: { act, over: r.over }, n: r.n } : null;
}
/** WHO MAY DO IT → [{ who, as, of, n }]: whoever leads, the nearest last, then whoever has a single right. The person always may and is not among them */
const whoMay = (T, act, t = {}) => { const all = T.ones.filter((m) => !m.ended).map((m) => ({ who: m.key, r: may(T, m.key, act, t) })).filter((x) => x.r).map((x) => ({ who: x.who, ...x.r })), deep = (x) => (x.as === 'lead' ? depthOf(T, x.of.id) : 99); return all.sort((a, b) => deep(a) - deep(b)); };
/** what one may do to others → [{ act, over, by, at, n }], its own rights as they were given */
const rightsOf = (T, key) => T.rights.filter((r) => r.to === key);

// ── the book ──
const lineOf = (book, n) => { const l = book[n - 1]; return l && l.n === n ? l : book.find((x) => x.n === n) || null; };
/** THE WAY UP from a line: by which right it was done, who gave that, and so on to the person. The first is the line itself, the last one the person's; where it does not end there the book does not know more */
function chainOf(book, n) { const out = []; for (let x = n && lineOf(book, n); x && !out.includes(x); x = x.right && lineOf(book, x.right)) { out.push(x); if (x.by === YOU) break; } return out; }
/** what is told of whom: a line's own subject, and whoever its list names */
const isAbout = (x, what) => (what.key ? (x.on.kind === 'one' && x.on.id === what.key) || (x.act === 'lead' && (x.to === what.key || x.from === what.key)) : what.lid ? (x.on.kind === 'label' && x.on.id === what.lid) || (x.act === 'move' && (x.to === what.lid || x.from === what.lid)) : x.on.kind === 'team');
/** WHAT IT WAS BEFORE: every other line that set this, the newest first. `k`: a value, 'lead', 'lid' (under which label), 'name', or a right. `not`: the line that holds now */
function beforeOf(book, what, k, not = null) {
  const sets = (x) => (k === 'lead' ? x.act === 'lead' && isAbout(x, what) : k === 'lid' ? what.key && ['open', 'takein', 'move'].includes(x.act) && isAbout(x, what) : k === 'up' ? ['label', 'relabel'].includes(x.act) && isAbout(x, what) : k === 'name' ? ['label', 'rename'].includes(x.act) && isAbout(x, what) : ACTS.includes(k) ? ['give', 'take', 'pay', 'unpay'].includes(x.act) && x.k === k && isAbout(x, what) : (x.act === 'set' && x.k === k && isAbout(x, what)) || (x.act === 'open' && !!x.pick && Object.hasOwn(x.pick, k) && isAbout(x, what)));
  return book.filter((x) => x.n !== not && sets(x)).reverse();
}
/** WHAT ONE HAD AND HAS NO MORE → its rows of `went`, the newest first, less what was given to it again */
const wentOf = (T, key) => list(T.went).filter((r) => r.to === key && !(r.act === 'lead' ? (r.over === TOP ? T.lead === key : (byId(T, r.over.lid) || {}).lead === key) : r.act === 'billed' ? list(T.pays).some((p) => p.to === key && !p.ended) : T.rights.some((x) => x.to === key && x.act === r.act && same(x.over, r.over)))).reverse().filter((r, i, l) => l.findIndex((x) => x.act === r.act && same(x.over, r.over)) === i);
/** THE TEAM AS IT STOOD AT AN INSTANT, read from the first line on → a tree */
function treeAt(book, at = Infinity) {
  const T = { lead: null, leadN: null, set: {}, labels: [], ones: [], rights: [], pays: [], went: [], at }, one = (k) => T.ones.find((x) => x.key === k), layer = (on) => (on.kind === 'team' ? T : byId(T, on.id));
  const stands = (r) => { const to = one(r.to); if (!to || to.ended || r.to === T.lead) return false; const o = r.over; if (o && o.key && (!one(o.key) || one(o.key).ended || o.key === T.lead)) return false; if (o && o.lid && (byId(T, o.lid) || { away: true }).away) return false; if (!r.of || r.as === YOU) return true; if (r.as === 'right') return T.rights.some((x) => x !== r && x.n === r.right); const K = r.of.id || TOP; return K === TOP || (!(byId(T, K) || { away: true }).away && (!o || (o !== 'team' && isIn(T, o.key ? one(o.key).lid : o.lid, K)))); };
  const names = new Map(), gone = (r, x) => T.went.push({ to: r.to, act: r.act, over: r.over, overName: r.over && r.over.lid ? (byId(T, r.over.lid) || {}).name || '' : r.over && r.over.key ? names.get(r.over.key) || '' : '', by: x.by, name: x.name, at: x.at, n: x.n });
  const fall = (x) => { for (let n = -1; n !== T.rights.length;) { n = T.rights.length; const l = T.rights.filter(stands); for (const r of T.rights) if (!l.includes(r)) gone(r, x); T.rights = l; } };
  for (const x of book) {
    if (x.at > at) break; if (x.on.kind === 'one') names.set(x.on.id, x.on.name); const put = (bag, k, v, place) => { const l = list(bag[k]).filter((w) => w.place !== place); if (v !== null && v !== undefined) l.push({ place, v, by: x.by, at: x.at, n: x.n }); if (l.length) bag[k] = l; else delete bag[k]; };
    if (x.act === 'label') T.labels.push({ id: x.on.id, name: x.on.name, up: x.up || null, by: x.by, at: x.at, n: x.n, lead: null, leadN: null, set: {} });
    else if (x.act === 'open' || x.act === 'takein') T.ones.push({ key: x.on.id, name: x.on.name, lid: x.lid || null, by: x.by, at: x.at, n: x.n, own: Object.fromEntries(Object.entries(x.pick || {}).map(([k, v]) => [k, { v, by: x.by, at: x.at, n: x.n }])) });
    else if (x.act === 'lead') { const l = layer(x.on); if (l) { if (l.lead && l.lead !== x.to) gone({ to: l.lead, act: 'lead', over: l === T ? TOP : { lid: l.id } }, x); l.lead = x.to; l.leadN = x.n; l.leadBy = x.by; l.leadAt = x.at; } } else if (x.act === 'set') { if (x.on.kind === 'one') { const m = one(x.on.id); if (m) { const is = x.to === null ? pickLess(m.own[x.k], x.by) : pickOver(m.own[x.k], { v: x.to, by: x.by, at: x.at, n: x.n }); if (is) m.own[x.k] = is; else delete m.own[x.k]; } } else { const l = layer(x.on); if (l) put(l.set, x.k, x.to, x.by === YOU ? YOU : (x.of || {}).id || TOP); } }
    else if (x.act === 'move') { const m = one(x.on.id); if (m) { m.lid = x.to; m.lidN = x.n; } } else if (x.act === 'end') { const m = one(x.on.id); if (m) { m.ended = x.at; m.endedN = x.n; } for (const l of T.labels) if (l.lead === x.on.id) { gone({ to: l.lead, act: 'lead', over: { lid: l.id } }, x); l.lead = null; l.leadN = null; } } else if (x.act === 'back') { const m = one(x.on.id); if (m) { delete m.ended; delete m.endedN; if (x.lid !== undefined) m.lid = x.lid; } }
    else if (x.act === 'rename') { const l = x.on.kind === 'one' ? one(x.on.id) : byId(T, x.on.id); if (l) l.name = x.to; } else if (x.act === 'relabel') { const l = byId(T, x.on.id); if (l) Object.assign(l, { up: x.to, upBy: x.by, upAt: x.at, upN: x.n }); } else if (x.act === 'away') { const l = byId(T, x.on.id); if (l) { if (l.lead) gone({ to: l.lead, act: 'lead', over: { lid: l.id } }, x); l.away = true; l.lead = null; } }
    else if (x.act === 'give') T.rights.push({ to: x.on.id, act: x.k, over: x.over === undefined ? null : x.over, pass: !!x.pass, by: x.by, at: x.at, n: x.n, as: x.as || YOU, right: x.right, of: x.of }); else if (x.act === 'take') { const i = T.rights.findIndex((r) => r.to === x.on.id && r.act === x.k && same(r.over, x.over === undefined ? null : x.over)); if (i >= 0) { gone(T.rights[i], x); T.rights.splice(i, 1); } } else if (x.act === 'pay' || x.act === 'unpay') { if (x.act === 'unpay' && T.pays.some((p) => p.to === x.on.id)) gone({ to: x.on.id, act: 'billed', over: null }, x); T.pays = T.pays.filter((p) => p.to !== x.on.id); if (x.act === 'pay') T.pays.push({ to: x.on.id, ...x.to, by: x.by, at: x.at, n: x.n }); }
    if (['end', 'move', 'lead', 'away', 'relabel', 'take'].includes(x.act)) fall(x);
  }
  return T;
}

module.exports = { TOP, YOU, NOLIMIT, KEYS, WHOLE, ACTS, MODES, EFFORTS, BEGINS, less, fits, same, byId, pathOf, isIn, depthOf, kidsOf, below, inOrder, leadOf, leadsWhat, above, countAt, saysAt, pickOver, holds, has, given, covers, may, whoMay, rightsOf, wentOf, lineOf, chainOf, beforeOf, isAbout, treeAt };
