'use strict';
// HOW MANY OF A TEAM ARE AT WORK AT THE SAME TIME (the word «at work in it at once, at most» of the page that the person accepted on 2027-01-01; 主开发 r19973: at work, and not how many stand there). PURE (CJS).
//   A layer of a team (./team-tree.js: the team itself, a label) may say `many`. It counts all who stand in it, and in the labels below it, and whose turn runs now: whoever leads there too, and whoever began the turn. So one is bound by each layer above it that says a number: its own label's, and the whole team's.
//   WHAT IT HOLDS BACK is a turn that nobody typed. What the person types or presses begins at once, and a turn that runs is never stopped for it; both count.
//   THE LINE: whoever may not begin yet waits, the first come first, and whoever leads before those they lead: others stand still for their answer. One whose label is full is passed over by another one that has room, and keeps its place: the next room that it can use is its own.
const TREE = require('./team-tree.js');
const LAB = require('./team-labels.js');

/** the number that a layer itself says → n | null: none there, or «no limit» */
function saysAt(tree, id) { const l = id === TREE.TOP ? tree : TREE.byId(tree, id), v = ((l && l.set && l.set.many) || []).reduce((x, w) => TREE.less('many', x, w.v), null); return typeof v === 'number' ? v : null; }
/** does any layer of a record say one: asked before a tree is laid, for most teams have none */
const bounds = (raw) => !!raw && Array.isArray(raw.values) && raw.values.some((r) => r && r.k === 'many');
/** where one stands → a label's id | null */
const standsIn = (tree, key) => (tree.ones.find((x) => x.key === key) || {}).lid || null;
/** the layers that bind one who stands there → [{ id, n }], the nearest first */
const over = (tree, lid) => TREE.pathOf(tree, lid).map((id) => ({ id, n: saysAt(tree, id) })).filter((x) => x.n !== null);

/** those who wait, in the order in which they go: whoever leads the team, then whoever leads a label, from the top down, then the others as they came */
function inOrder(tree, keys) { const rank = (k) => { const at = TREE.leadsWhat(tree, k); return at === TREE.TOP ? 0 : at ? TREE.depthOf(tree, at) : Infinity; }, its = keys.map((k, i) => ({ k, i, r: rank(k) })); return its.sort((a, b) => (a.r === b.r ? a.i - b.i : a.r - b.r)).map((x) => x.k); }
/** WHO OF THOSE THAT WAIT MAY BEGIN NOW. `works`: the keys of those at work (or let go a moment ago) · `line`: the keys of those that wait, in order → { goes: Set of keys, full: Map key → the nearest layer that has no room for it: { id, n, works } } */
function whoGoes(tree, { works, line }) {
  const used = new Map(), takes = (key) => { for (const id of TREE.pathOf(tree, standsIn(tree, key))) used.set(id, (used.get(id) || 0) + 1); }, goes = new Set(), full = new Map();
  for (const key of works) takes(key);
  for (const key of line) { if (goes.has(key)) continue; const no = over(tree, standsIn(tree, key)).find((x) => (used.get(x.id) || 0) >= x.n); if (no) full.set(key, { ...no, works: used.get(no.id) || 0 }); else { goes.add(key); takes(key); } }
  return { goes, full };
}
/** a layer in words, for whoever waits there */
const layerName = (tree, id) => (id === TREE.TOP ? 'its team' : `the label "${(TREE.byId(tree, id) || {}).name || ''}"`);
/** …the tree of a record */
const treeOf = (team, here, same) => LAB.treeOf(team, here, same);
module.exports = { saysAt, bounds, over, inOrder, whoGoes, layerName, treeOf, standsIn };
