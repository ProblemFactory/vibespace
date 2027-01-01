'use strict';
// THE LABELS OF A TEAM ON ITS CHART (the picture that the person accepted on 2027-01-01). PURE (CJS). Where each thing stands is ./team-chart.js's accepted law, and no law of its own here: a label is one more thing on that picture, with a box of its own size (`boxOf`).
//   WHAT STANDS THERE BY ITSELF is whoever leads the team, a label at the top, or a conversation without a label that runs. Whoever is under a label is not drawn by itself: the box says how many they are, and what they wrote and what was given to them counts for it.
//   A LABEL BELOW ANOTHER ONE is a box in that one's frame. Between a frame and what stands in it goes no line: that it stands there says who may do what. Whoever leads a label may act in it by that, and it is no arrow.
//   WHOEVER HAS NO LINE, among others who have, stands in a row below the picture (`quiet`): strewn round the others with no line they were asked about by three of three who looked once. Where hardly anybody has a line yet they stand round whoever leads, as the law has it.
//   A team without labels does not come here, and its chart is what it was.
const { pathOf, kidsOf, byId } = require('./team-tree.js');
const CHART = require('./team-chart.js');

const TALKS = 4, SAYS = 34;   // so many have a line before whoever has none is set apart; and what is free above those for the words that say why
const UNDER = 8, IN = 14, GAP = 20;   // …what is free below the head of a frame, how far its edge is from what stands in it, and what is free between two of those
const last = (l) => l[l.length - 1], pair = (a, b) => [a, b].sort().join(' ');

const sizeOf = (T, l, called) => CHART.boxOf(l.name, l.lead ? called(l.lead) : '');
/** A LABEL AS A FRAME round those below it: they stand in two columns, in one where the picture is upright, in the order they were made; null: there is none below it */
function frameFor(T, id, called, form = 'wide') {
  const kids = kidsOf(T, id); if (!kids.length) return null;
  const size = kids.map((l) => ({ id: l.id, ...(frameFor(T, l.id, called, form) || sizeOf(T, l, called)) })), cols = form === 'tall' || kids.length < 2 || size.some((z) => z.kids) ? 1 : 2, wide = Math.max(...size.map((z) => z.w)), rows = [];
  size.forEach((z, i) => { if (i % cols === 0) rows.push([]); last(rows).push(z); });
  const own = sizeOf(T, byId(T, id), called), w = Math.max(cols * wide + (cols - 1) * GAP + 2 * IN, own.w), high = rows.map((r) => Math.max(...r.map((z) => z.h))), head = own.h + UNDER, h = head + high.reduce((n, x) => n + x + GAP, 0) + IN - GAP, at = []; let y = -h / 2 + head;
  rows.forEach((r, i) => { r.forEach((z, c) => at.push({ ...z, dx: -w / 2 + IN + wide / 2 + c * (wide + GAP), dy: y + high[i] / 2 })); y += high[i] + GAP; }); return { w, h, head, kids: at };
}
/** THOSE WITH NO LINE, IN A ROW BELOW THE PICTURE `box`, in as many lines as its width asks for, each line in its middle → { at, quiet, box: with them in it } */
function rowBelow(box, keys, sizes) {
  const most = box.w - 2 * CHART.EDGE, lines = [[]]; let w = 0; for (const k of keys) { const z = sizes[k].w; if (w && w + GAP + z > most) { lines.push([]); w = 0; } last(lines).push(k); w += (w ? GAP : 0) + z; }
  const at = {}, wide = lines.map((l) => l.reduce((n, k) => n + sizes[k].w, (l.length - 1) * GAP)), W = Math.max(box.w, Math.max(...wide) + 2 * CHART.EDGE), x0 = Math.round(box.x - (W - box.w) / 2), top = box.y + box.h; let y = top + SAYS;
  lines.forEach((l, i) => { const h = Math.max(...l.map((k) => sizes[k].h)); let x = x0 + (W - wide[i]) / 2; for (const k of l) { at[k] = { x: Math.round(x + sizes[k].w / 2), y: Math.round(y + h / 2), w: sizes[k].w, h: sizes[k].h }; x += sizes[k].w + GAP; } y += h + GAP; });
  const H = Math.round(y - GAP + CHART.EDGE - box.y); return { at, quiet: { x: x0, y: top, w: W, h: Math.round(y - GAP + CHART.EDGE - top), head: SAYS, keys }, box: { x: x0, y: box.y, w: W, h: H } };
}

/**
 * WHAT IS LAID OUT, and by which lines. `T`: src/team-labels.js treeOf · `pairs`: who wrote to whom, each between two conversations ([{ a, b, direct, named, handed }]) · `rights`: { key: [{ act, whole, now: [keys] }] }, what was given to each by itself · `runs(key)`; `called(key)`; `beside`: { key: who opened it }
 * → { here: what the law places, lines: theirs, sizes, beside, form: FORMS' name, all: what is drawn, told: [{ a, b, talk, ab, ba, can: { ab, ba } }] between any two of those, whole, may: { one of these: [acts] over the whole team }, quiet: [keys], frames: Map }
 */
function factsOf({ T, pairs, rights, runs, called, beside = {}, form = 'wide' }) {
  const labels = T.labels.filter((l) => !l.away), tops = labels.filter((l) => !l.up || !byId(T, l.up) || byId(T, l.up).away).map((l) => l.id), one = (k) => T.ones.find((m) => m.key === k), node = (k) => { const m = one(k); return !m ? null : k === T.lead || !m.lid ? (k === T.lead || runs(k) ? k : null) : m.lid; }, top = (k) => { const p = byId(T, k) ? pathOf(T, k) : null; return p ? p[p.length - 2] : k; };
  const small = T.ones.filter((m) => !m.lid && m.key !== T.lead && runs(m.key)).map((m) => m.key), by1 = [...(T.lead ? [T.lead] : []), ...tops, ...small], all = [...by1, ...labels.map((l) => l.id).filter((id) => !tops.includes(id))];
  const may = {}, over = {}, can = {}; for (const [k, rows] of Object.entries(rights)) { const a = node(k); if (!a || k === T.lead) continue; for (const r of rows) for (const b of r.whole ? [null] : new Set(r.now.map(node))) { if (!r.whole && (!b || b === a)) continue; const at = r.whole ? (may[a] ||= []) : (can[`${a} ${b}`] ||= []); if (!at.includes(r.act)) at.push(r.act); (over[a] ||= []).push({ act: r.act, whole: r.whole, now: b ? [b] : [] }); } }
  const sums = new Map(); for (const p of pairs) { const a = node(p.a), b = node(p.b); if (a && b && a !== b) sums.set(pair(a, b), (sums.get(pair(a, b)) || 0) + (Number(p.direct) || 0) + (Number(p.named) || 0) + (Number(p.handed) || 0)); }
  const found = CHART.linesOf({ here: all, lead: T.lead, rights: over, pairs: [...sums].map(([k, n]) => ({ a: k.split(' ')[0], b: k.split(' ')[1], direct: n })) }), inside = (a, b) => pathOf(T, a).includes(b) || pathOf(T, b).includes(a), told = found.lines.filter((l) => !(byId(T, l.a) && byId(T, l.b) && inside(l.a, l.b))).map((l) => ({ ...l, can: { ab: can[`${l.a} ${l.b}`] || [], ba: can[`${l.b} ${l.a}`] || [] } }));
  // …and as the law sees them: between what stands by itself on the picture
  const outer = new Map(); for (const l of told) { const a = top(l.a), b = top(l.b); if (a === b) continue; const k = pair(a, b), had = outer.get(k) || { a: k.split(' ')[0], b: k.split(' ')[1], talk: 0, ab: false, ba: false }, turned = had.a !== a; had.talk += l.talk; had.ab = had.ab || (turned ? l.ba : l.ab); had.ba = had.ba || (turned ? l.ab : l.ba); outer.set(k, had); }
  const ends = new Set([...outer.values()].flatMap((l) => [l.a, l.b])), quiet = ends.size >= TALKS ? by1.filter((k) => k !== T.lead && !ends.has(k)) : [], frames = new Map(tops.map((id) => [id, frameFor(T, id, called, form)]));
  const sizes = Object.fromEntries(by1.map((k) => { const l = byId(T, k), f = frames.get(k); return [k, f ? { w: f.w, h: f.h } : l ? sizeOf(T, l, called) : CHART.cardOf(called(k), found.whole.includes(k), k === T.lead)]; }));
  return { here: by1.filter((k) => !quiet.includes(k)), lines: [...outer.values()], sizes, beside: Object.fromEntries([...small.map((k) => [k, node(beside[k])]), ...tops.map((id) => [id, node(byId(T, id).by)])].filter(([, x]) => x && by1.includes(x))), form, all, told, whole: found.whole, may, quiet, frames };
}
/** …AND THE PICTURE, once the law has placed them (`p`: src/team-chart.js layout) → { box, at: { key | label: { x, y, w, h, head?: it is a frame, so high is its head } }, quiet, lines: with the `way` of each } */
function laidOut(T, f, p) {
  const row = f.quiet.length ? rowBelow(p.box, f.quiet, f.sizes) : null, at = { ...p.at, ...(row ? row.at : {}) }, put = (id, x) => { const c = at[id]; at[id] = { ...c, head: x.head }; for (const k of x.kids) { at[k.id] = { x: Math.round(c.x + k.dx), y: Math.round(c.y + k.dy), w: k.w, h: k.h }; if (k.kids) put(k.id, k); } }; for (const [id, x] of f.frames) if (x && at[id]) put(id, x);
  // a line that ends in a frame goes round what else stands there, and round all that stands by itself
  const up = (k) => (byId(T, k) ? pathOf(T, k).slice(-2)[0] : k), by = new Map(f.lines.map((l, i) => [pair(l.a, l.b), i])), ways = { ways: 0 };
  const way = (l) => { const i = l.a === up(l.a) && l.b === up(l.b) ? by.get(pair(l.a, l.b)) : undefined; if (i !== undefined) return (p.roads[i] || []).slice(); const its = [l.a, l.b].flatMap((k) => (byId(T, k) ? pathOf(T, k) : [k])); return CHART.road(l.a, l.b, Object.fromEntries(Object.entries(at).filter(([k]) => k === l.a || k === l.b || (!its.includes(k) && (!byId(T, k) || up(k) === k || its.includes(byId(T, k).up))))), ways); };
  return { box: row ? row.box : p.box, at, quiet: row ? row.quiet : null, lines: f.told.map((l) => ({ ...l, way: way(l) })) };
}
module.exports = { factsOf, laidOut, frameFor, rowBelow };
