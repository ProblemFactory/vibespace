'use strict';
// WHAT EACH LAYER OF A TEAM SETS, AND WHAT A CONVERSATION HAS BY IT (the owner's words of 2026-12-30 and -31: each value says who gave it, and nobody gives more than they have). PURE (CJS). How a value passes down and which word holds: ./team-tree.js, which the page reads too.
//   IN THE RECORD (src/team-record.js, the group's `led`): `values`: [{ at, k, place, v, by, set }]. `at`: where it stands, 'team', `label:<id>`, or one conversation by its key. `place`: whose word it is, 'you' the person, 'team' whoever leads the team, `label:<id>` whoever leads that one, and 'own' what
//   was picked for one conversation alone by whoever may (`by`): there the person's is 'you' too. One row an `at`, value and place: several words can stand at one layer, and the smallest holds; the person's stands over all others there, until the person takes it back (TREE.countAt). A team without any has no such field, and every answer here is then what it was before.
//   A WORD OUTLIVES WHO SAID IT: it is said from a place, and stands when another one leads there. It goes with its place: a label that is put away, or that the layer stands below no more.
//   WHAT WAS PICKED FOR ONE ALONE stays with it wherever it is moved, and holds as far as its layer lets it. Out of the team it holds nothing and is kept (`out`); back in it, it is whose word it was.
//   WHAT CANNOT BE READ COUNTS FOR LESS: a row whose value is not of its form is the smallest there is (LEAST).
// THE PERSON'S LIMITS OF A TEAM (`limits`) ARE NOT HERE and stand over all of this: how many, and for each program its models, its effort and its accounts.
const TREE = require('./team-tree.js');
const LAB = require('./team-labels.js');

/** what a layer may set, and what may be picked for one conversation. `many`: how many of all in it are at work at the same time (./team-at-once.js) · `money`: how many percent of a week of all accounts all in it may use a day (./team-day.js); the spend gate asks both */
const LAYER = Object.freeze(['mode', 'models', 'effort', 'money', 'many', 'told', 'below']), OWN = Object.freeze(['mode', 'model', 'effort']);
/** of a layer as a whole, shared out within it: the word of whoever leads above it */
const WHOLE = Object.freeze(['money', 'many', 'below']), MANY_MAX = 999;
const LEAST = Object.freeze({ mode: 'plan', models: Object.freeze([]), model: null, effort: 'low', money: 0, many: 1, told: 'off', below: false });
/** the program by whose modes a layer speaks (./team-tree.js MODES) */
const MODES_OF = 'claude';
const MODELS_MAX = 12, TOLD_MAX = 400, ROWS_MAX = 2000, FOLLOW = 'follow';
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), keyOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const modelOk = (v) => typeof v === 'string' && /^[\w@~][\w.:/ @+~,=()[\]-]{0,119}$/.test(v), uniq = (l) => [...new Set(l)];
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const isLayer = (at) => at === TREE.TOP || LAB.isPlace(at), labelOf = (at) => LAB.labelOf(at);

/** what whoever leads can do about a word of the person's (主开发 r20059): a refusal names the next step, and the page has a press of that name */
const ASK_BACK = 'To change it, ask the person to press "Give back to the lead" beside it on the page of this team';
/** a value of its form → it, as it is kept | undefined */
function form(k, v) {
  switch (k) {
    case 'mode': return TREE.MODES.includes(v) ? v : undefined;
    case 'effort': return TREE.EFFORTS.includes(v) ? v : undefined;
    case 'model': return modelOk(v) ? v : undefined;
    case 'models': return Array.isArray(v) && v.length && v.length <= MODELS_MAX && v.every(modelOk) ? uniq(v) : undefined;
    case 'told': return v === 'all' || v === 'off' ? v : Array.isArray(v) && v.length <= TOLD_MAX && v.every((x) => typeof x === 'string' && x && x.length <= 5000) ? uniq(v) : undefined;
    case 'money': return v === TREE.NOLIMIT ? v : typeof v === 'number' && v >= 0 && v <= 100 ? Math.round(v * 100) / 100 : undefined;
    case 'many': return v === TREE.NOLIMIT || (Number.isInteger(v) && v >= 0 && v <= MANY_MAX) ? v : undefined;
    case 'below': return typeof v === 'boolean' ? v : undefined;
    default: return undefined;
  }
}
/** a row as it holds, or null: it names no place, or a value that this hub does not know */
function row(r) {
  if (!isObj(r) || !keyOk(r.at) || r.out === true) return null; const at = r.at, layer = isLayer(at); if (!(layer ? LAYER : OWN).includes(r.k) || !(layer ? r.place === TREE.YOU || r.place === TREE.TOP || LAB.isPlace(r.place) : r.place === 'own' || r.place === TREE.YOU)) return null;
  const v = form(r.k, r.v); return { at, k: r.k, place: r.place, v: v === undefined ? LEAST[r.k] : v, by: keyOk(r.by) ? r.by : null, set: Number(r.set) || 0, ...(r.lock === true ? { lock: true } : {}) };   // (`lock`: a model that the person locked and did not pick: it goes with the lock)
}
const sameRow = (a, b) => a.at === b.at && a.k === b.k && a.place === b.place;
/** the rows of a record as they hold: of two of one place the later */
function rows(list) { const out = []; for (const r of Array.isArray(list) ? list.map(row) : []) if (r) { const i = out.findIndex((x) => sameRow(x, r)); if (i < 0) out.push(r); else if (r.set >= out[i].set) out[i] = r; } return out; }

/** …of rows as they are written: the later one of two of one place. One that cannot be read stays as it is */
const once = (l) => l.filter((r, i) => !isObj(r) || !l.some((x, j) => j !== i && isObj(x) && sameRow(x, r) && ((Number(x.set) || 0) > (Number(r.set) || 0) || ((Number(x.set) || 0) === (Number(r.set) || 0) && j > i))));

// ── in the tree (LAB.treeOf has laid them in) ──
/** …and what the word that holds stands over, where it is the person's: kept, and it holds again once the person takes theirs back */
const overOf = (x) => { const l = x.others.filter((w) => w.covered && x.word.place === TREE.YOU && w.at0 === x.word.at0); return l.length ? { over: l } : {}; };
/** WHAT A LAYER ITSELF SAYS, in words, with whose word it is where it is the person's → words | null: nobody said one there */
function saysIn(tree, id, k) { const all = (id === TREE.TOP ? tree : TREE.byId(tree, id)).set[k] || []; if (!all.length) return null; const you = all.some((w) => w.place === TREE.YOU), rest = all.filter((w) => w.place !== TREE.YOU), v = valueSaid(k, TREE.saysAt(tree, id, k)); return !you ? v : `${v} (set by the user${rest.length ? `, over ${valueSaid(k, rest.reduce((x, w) => TREE.less(k, x, w.v), null))}` : ''})`; }
/** WHAT ONE CONVERSATION HAS → { v, word } where somebody said a word about it, else null: nothing of the team's layers holds it there */
function hasOf(tree, key, k) { const m = tree.ones.find((x) => x.key === key); if (!m) return null; const x = TREE.has(tree, m, k); return x.word ? { v: x.v, word: x.word, ...overOf(x) } : null; }
/** …what its layer alone lets it have: of `mode`, `models`, `effort`, `told`. `lid`: a label's id | null, the team itself */
function atLayer(tree, lid, k) { const x = TREE.holds(tree, lid || TREE.TOP, k); return x.word ? { v: x.v, word: x.word, ...overOf(x) } : null; }
/** …the value alone, null: nobody said a word about it */
const holdsAt = (tree, id, k) => { const x = atLayer(tree, id === TREE.TOP ? null : id, k); return x ? x.v : null; };
/** where a word stands, in words: «"Web"», «the whole team» */
const layerName = (tree, id) => (!id || id === TREE.TOP ? 'the whole team' : `"${(TREE.byId(tree, id) || {}).name || 'a label'}"`);

/** may labels be made below this one → { ok: true } | a refusal. The person always may */
function belowFits(tree, id, by) { const x = by === TREE.YOU ? null : atLayer(tree, id, 'below'); return !x || x.v ? { ok: true } : no('none_below', `no label is made below ${layerName(tree, id)}: that is set at ${layerName(tree, x.word.at0)}`); }

// ── a word said ──
/** from which place one speaks: the person, whoever leads the team, or the label that it leads → a place | null: it speaks for no layer */
const placeOf = (tree, by) => { if (by === TREE.YOU) return TREE.YOU; const K = TREE.leadsWhat(tree, by); return !K ? null : K === TREE.TOP ? TREE.TOP : LAB.placeOf(K); };
const SAID = Object.freeze({ mode: 'the permission mode', models: 'the models', model: 'the model', effort: 'the effort', money: 'how much is used a day', many: 'how many are at work at the same time', told: 'what it is told of the team\'s material', below: 'whether labels may be made below it' });
const valueSaid = (k, v) => (k === 'models' ? v.join(', ') || 'none' : k === 'told' ? (Array.isArray(v) ? `${v.length} row${v.length === 1 ? '' : 's'} of it` : v === 'off' ? 'nothing' : 'all of it') : k === 'below' ? (v ? 'yes' : 'no') : ['money', 'many'].includes(k) && v === TREE.NOLIMIT ? 'no limit' : k === 'money' ? `${v}% of a week of all accounts` : String(v));
/** what comes to a layer from above that place, and from the person → { v, word } | null: nobody said a word there, so nothing bounds it (the tree's `given` says then what holds where nobody ever spoke, and that is no bound) */
function givenAt(tree, id, k, place) {
  const own = LAB.isPlace(place) ? labelOf(place) : place, path = [...TREE.pathOf(tree, id)].reverse(), rank = (p) => (p === TREE.YOU ? -1 : path.indexOf(p)), strip = (l) => ({ ...l, set: { ...l.set, [k]: (l.set[k] || []).filter((w) => rank(w.place) < rank(own)) } });
  const x = TREE.holds(id === TREE.TOP ? strip(tree) : { ...tree, labels: tree.labels.map((l) => (l.id === id ? strip(l) : l)) }, id, k); return x.word ? { v: x.v, word: x.word } : null;
}
/** how a value of a kind is named by whoever gets it wrong */
const FORMS = Object.freeze({ mode: TREE.MODES.join(', '), effort: TREE.EFFORTS.join(', '), model: 'the name of a model', models: `up to ${MODELS_MAX} names of models, the first is what a new one gets`, money: 'percent of a week of all accounts, from 0 to 100, or none for no limit', many: `a whole number from 0 to ${MANY_MAX}, or none for no limit`, told: 'all, off, or rows of the team\'s material', below: 'yes or no' });
/** MAY `by` SET THIS AT A LAYER, AND DOES THE VALUE STAY WITHIN WHAT WAS GIVEN THERE → { ok, row } (`v` null: its own word is taken back, `gone` says that there was one) | a refusal. `at`: 'team' | `label:<id>` */
function plan(tree, by, { at, k, v, now = 0 }) {
  const id = at === TREE.TOP ? TREE.TOP : labelOf(at), l = id === TREE.TOP ? tree : TREE.byId(tree, id); if (!l || l.away) return no('no_label', 'there is no such label in this team'); if (!LAYER.includes(k)) return no('bad_args', `"${String(k).slice(0, 40)}" is nothing that a label sets: ${LAYER.join(', ')}`);
  const place = placeOf(tree, by), K = place && place !== TREE.YOU ? (place === TREE.TOP ? TREE.TOP : labelOf(place)) : null, name = layerName(tree, id); if (!place) return no('no_right', `${SAID[k]} of ${name} is set by whoever leads there or above it`);
  if (K && !TREE.isIn(tree, id, K)) return no('no_right', `${name} is not below the label that this conversation leads`); if (K && K !== TREE.TOP && K === id && WHOLE.includes(k)) return no('no_right', `${SAID[k]} of ${name} is the word of whoever leads above it: share out what there is within`);
  // (the person's word at a layer stands until the person takes it back: whoever leads says less a layer further down)
  const you = by === TREE.YOU ? null : (l.set[k] || []).find((w) => w.place === TREE.YOU); if (you) return no('set_by_person', `the person set ${SAID[k]} of ${name} to ${valueSaid(k, you.v)}, and that stands. ${ASK_BACK}; or set less for a label below it, or for one member`, { is: you.v });
  const had = (l.set[k] || []).find((w) => w.place === (LAB.isPlace(place) ? labelOf(place) : place)) || null; if (v === null) return had ? { ok: true, row: { at, k, place, v: null }, gone: had } : no('nothing_set', `${by === TREE.YOU ? 'the person' : 'this conversation'} set nothing of that at ${name}: it follows what is above it already`);
  const val = form(k, v); if (val === undefined) return no('bad_args', `${SAID[k]} is one of: ${FORMS[k]}`);
  // (nobody gives more than they have: what comes to this layer from above, and from the person. The person's own word is bound by nothing here)
  if (by !== TREE.YOU) { const bound = givenAt(tree, id, k, place); if (bound && !TREE.fits(k, val, bound.v)) return no('beyond', `${name} has ${SAID[k]} at ${valueSaid(k, bound.v)} from above, and nobody gives more than that`, { bound: bound.v }); }
  if (had && same(had.v, val)) return no('set_already', `${SAID[k]} of ${name} is ${valueSaid(k, val)} already`); return { ok: true, row: { at, k, place, v: val, by: by === TREE.YOU ? null : by, set: now } };
}
/** whose word a pick for one conversation is */
const pickedBy = (by) => (by === TREE.YOU ? TREE.YOU : 'own');
/** …FOR ONE CONVERSATION ALONE, of what its layer lets it have → the same answer. Who may do it is asked before this (src/team-rights.js `set`); nobody's pick but the person's goes beyond the layer */
function pickPlan(tree, by, { key, k, v, now = 0 }) {
  const m = tree.ones.find((x) => x.key === key); if (!m) return no('no_member', 'that conversation is not in this team'); const had = (m.own || {})[k] || null, theirs = !!had && had.by === TREE.YOU, place = pickedBy(by); if (by !== TREE.YOU && theirs) return no('set_by_person', `the person picked ${SAID[k]} of that one, and that stands. ${ASK_BACK}`, { is: had.v });
  if (v === null) return had && (theirs || by !== TREE.YOU) ? { ok: true, row: { at: key, k, place, v: null }, gone: had } : no('nothing_set', had ? 'the person picked nothing of that for it alone: what stands there is the word of whoever leads' : `nothing of that was picked for it alone: it follows ${layerName(tree, m.lid)} already`);
  const val = form(k, v); if (val === undefined) return no('bad_args', `${SAID[k]} is one of: ${FORMS[k]}`); if (by !== TREE.YOU) { const f = pickFits(tree, m.lid, k, val); if (!f.ok) return f; } return { ok: true, row: { at: key, k, place, v: val, by: by === TREE.YOU ? null : by, set: now } };
}
/** does a mode or an effort stay within what that layer lets one have. Models are told apart by their program's own list (src/team-opening.js), not by their letters */
function pickFits(tree, lid, k, v) { const x = k === 'model' ? null : atLayer(tree, lid, k); return !x || TREE.fits(k, v, x.v) ? { ok: true } : no('beyond', `${layerName(tree, lid)} has ${SAID[k]} at ${valueSaid(k, x.v)}${x.word.at0 !== (lid || TREE.TOP) ? `, from ${layerName(tree, x.word.at0)}` : ''}, and nobody gives more than that`, { bound: x.v, at: x.word.at0 }); }

// ── the record, changed ──
const list = (raw) => (isObj(raw) && Array.isArray(raw.values) ? raw.values : []);
/** one word in the place of the one before it, or none there any more (`v` null). `is(a, b)`: are these one conversation */
function withValue(raw, r, is = (a, b) => a === b) {
  const its = (x) => isObj(x) && x.k === r.k && x.place === r.place && keyOk(x.at) && (x.at === r.at || (!isLayer(r.at) && !isLayer(x.at) && is(x.at, r.at))), had = list(raw), rest = had.filter((x) => !its(x)); if (r.v === null) { if (rest.length === had.length) return raw; const { values: _, ...bare } = raw; return rest.length ? { ...raw, values: rest } : bare; }
  return rest.length >= ROWS_MAX ? raw : { ...(isObj(raw) ? raw : {}), values: [...rest, r] };
}
/** is there room for one more word */
const roomIn = (raw) => list(raw).length < ROWS_MAX;
/** AT EVERY WRITE OF THE GROUPS: what was said from a place that stands above that layer no more is gone. What was picked for one that left waits for it (`out`), by whom it was: put away and brought back it would else have it as somebody else's word, or as nobody's */
function kept(raw, here, is) {
  const had = list(raw); if (!had.length) return raw; const labels = LAB.rows(raw.labels), T = { labels: labels.filter((l) => !l.away), ones: [] }, there = (at) => at === TREE.TOP || TREE.byId(T, labelOf(at));
  const stays = (r) => { if (!isObj(r) || !keyOk(r.at)) return true; if (!isLayer(r.at)) return true; const gone = labels.find((l) => l.id === labelOf(r.at)); if (gone && gone.away) return r.place === TREE.YOU || r.place === TREE.TOP; return !!there(r.at) && (!LAB.isPlace(r.place) || (r.at !== TREE.TOP && TREE.pathOf(T, labelOf(r.at)).includes(labelOf(r.place)))); };
  const at = (r) => { if (!isObj(r) || !keyOk(r.at) || isLayer(r.at)) return r; const inIt = here.some((x) => is(x, r.at)); if (inIt === !r.out) return r; const { out: _, ...bare } = r; return inIt ? bare : { ...bare, out: true }; };
  const left = had.filter(stays).map(at); if (left.length === had.length && left.every((r, i) => r === had[i])) return raw; if (left.length) return { ...raw, values: left }; const { values: _, ...bare } = raw; return bare;
}

module.exports = { ASK_BACK, MODES_OF, LAYER, OWN, WHOLE, LEAST, FOLLOW, SAID, form, rows, once, hasOf, atLayer, holdsAt, saysIn, pickedBy, layerName, belowFits, placeOf, valueSaid, plan, pickPlan, pickFits, withValue, roomIn, kept, isLayer };
