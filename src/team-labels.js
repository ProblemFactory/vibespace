'use strict';
// THE LABELS OF A TEAM (the owner's words of 2026-12-29 to 31): a name that conversations stand under, one at a time, given and changed freely. None exists before somebody makes it, and nothing here knows the name of any. PURE (CJS); the tree itself, who leads what and who may shape it: ./team-tree.js, which the page reads too.
//   IN THE RECORD (src/team-record.js, the group's `led`): `labels`: [{ id, name, for, up: the one it stands below | null, by, at, lead: one of its own conversations | null, away }] and `lid` on a member's row. A team without any has neither field, and every answer here is then what it was before there were labels.
//   A PLACE OUTLIVES WHO STANDS IN IT. What the lead of a label gives as its lead is given from that place (`label:<id>`, as `null` is the place of the team's lead), and stands when another one leads there.
//   WHOEVER LEADS A LABEL may in it and below it what the team's lead may in the whole team (ACTS here), never over itself or over whoever leads above it, and nothing outside.
//   WHAT CANNOT BE READ COUNTS FOR LESS: a label whose `up` is not there, or leads back to itself, stands at the top; a lead that is not under its label leads nothing.
const TREE = require('./team-tree.js');

const NAME_MAX = 60, FOR_MAX = 300, MOST = 200, PLACE = 'label:';
/** what comes with the lead of a label. Not to speak first to the person: that stays with the team's lead, and whom it is given to */
const ACTS = Object.freeze(['open', 'end', 'set', 'give', 'context', 'words', 'counts', 'ask']);
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), idOk = (v) => typeof v === 'string' && /^l-[a-z0-9]{4,20}$/.test(v), keyOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200;
const words = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max), same = (a, b) => a.toLowerCase() === b.toLowerCase();
const isPlace = (by) => typeof by === 'string' && by.startsWith(PLACE), placeOf = (id) => `${PLACE}${id}`, labelOf = (by) => (isPlace(by) ? by.slice(PLACE.length) : null);

const row = (r) => (isObj(r) && idOk(r.id) && words(r.name, NAME_MAX) ? { id: r.id, name: words(r.name, NAME_MAX), for: words(r.for, FOR_MAX), up: idOk(r.up) ? r.up : null, by: keyOk(r.by) ? r.by : null, at: Number(r.at) || 0, lead: keyOk(r.lead) ? r.lead : null, ...(r.away === true ? { away: true } : {}) } : null);
/** the labels of a record as they hold */
function rows(list) {
  const out = []; for (const r of Array.isArray(list) ? list.map(row) : []) if (r && !out.some((x) => x.id === r.id)) out.push(r);
  for (const l of out) { const seen = new Set([l.id]); let x = l; while (x && x.up) { const up = out.find((y) => y.id === x.up); if (!up || seen.has(up.id) || (up.away && !l.away)) { l.up = null; break; } seen.add(up.id); x = up; } } return out;
}
/** …WITH WHAT IS SET IN IT (./team-values.js has the rows), as the tree has it: `set` of the team and of each label, `own` of a conversation, the person's pick for it over that of whoever leads (`under`). There a place is called by its label's id */
function laidIn(tree, list, is) {
  const put = (bag, r) => { (bag[r.k] ||= []).push({ place: isPlace(r.place) ? labelOf(r.place) : r.place, v: r.v, by: r.by, at: r.set }); };
  for (const r of list || []) { if (r.at === TREE.TOP) put(tree.set, r); else if (isPlace(r.at)) { const l = TREE.byId(tree, labelOf(r.at)); if (l) put(l.set, r); } else { const m = tree.ones.find((x) => is(x.key, r.at)); if (m) { const own = (m.own ||= {}), had = own[r.k]; own[r.k] = TREE.pickOver(had, { v: r.v, by: r.place === TREE.YOU || r.by === null ? TREE.YOU : r.by, at: r.set }); } } }
  return tree;
}
/** THE TEAM AS ./team-tree.js HAS ONE. `team`: src/team-record.js read · `here`: the group's list · `is(a, b)`: are these one conversation */
function treeOf(team, here, is = (a, b) => a === b) {
  const at = (k) => (k ? here.find((x) => is(x, k)) || null : null), labels = (team.labels || []).map((l) => ({ ...l, set: {} })), lead = at(team.lead);
  const ones = here.map((key) => { const m = team.members.find((r) => is(r.key, key)) || {}, l = m.lid && labels.find((x) => x.id === m.lid && !x.away); return { key, name: '', lid: l && key !== lead ? l.id : null }; });
  for (const l of labels) { const k = at(l.lead), m = k && ones.find((x) => x.key === k); l.lead = m && m.lid === l.id && !l.away ? k : null; l.by = at(l.by); } return laidIn({ lead, set: {}, labels, ones, rights: [], pays: [], went: [] }, team.values, is);
}
const lidOf = (T, key) => (T.ones.find((m) => m.key === key) || {}).lid || null;
/** whoever stands in a label or below it */
const inside = (T, id) => T.ones.filter((m) => m.lid && TREE.isIn(T, m.lid, id)).map((m) => m.key);
/** WHO LEADS ONE OF THEM, the nearest first and the team's lead last. Whoever leads a label is led from above it */
const leadsOver = (T, key) => [...new Set(TREE.pathOf(T, lidOf(T, key)).map((id) => TREE.leadOf(T, id)).filter((k) => k && k !== key))];
/** …the nearest of them, null: the person */
const leadOver = (T, key) => leadsOver(T, key)[0] || null;
/** THE TEAM AS IT IS FOR ONE OF IT: whoever leads that one is the nearest above it, the lead of its label before the team's. A team without labels is as it was */
function forOne(team, here, key, is = (a, b) => a === b) { if (!team || !team.labels) return team; const me = here.find((k) => is(k, key)), by = me && leadOver(treeOf(team, here, is), me); return by ? { ...team, lead: by } : team; }
/** …does `by` lead that one, from any place above it */
function leadsOne(team, here, by, key, is = (a, b) => a === b) { if (!team) return false; if (team.lead && is(team.lead, by)) return true; const me = team.labels ? here.find((k) => is(k, key)) : null; return !!me && leadsOver(treeOf(team, here, is), me).some((k) => is(k, by)); }
/** THE PLACES OF THE LABELS THAT STAND → [{ id, place, name, lead, above: who leads above it, reach: whom whoever leads there may act on }] */
const placesOf = (T) => T.labels.filter((l) => !l.away).map((l) => { const over = new Set(TREE.pathOf(T, l.id).slice(1).map((id) => TREE.leadOf(T, id)).filter(Boolean)); return { id: l.id, place: placeOf(l.id), name: l.name, lead: l.lead, above: [...over], reach: inside(T, l.id).filter((k) => !over.has(k)) }; });

// ── the record, changed ──
const over = (raw) => (isObj(raw) ? raw : {}), list = (raw) => (Array.isArray(over(raw).labels) ? raw.labels : []);
/** one label anew, or another word on one: `patch` of name, for, up, lead, away */
function withLabel(raw, id, patch) {
  const had = list(raw).find((r) => isObj(r) && r.id === id); if (!had) { const one = row({ id, ...patch }); return one ? { ...over(raw), labels: [...list(raw), one] } : raw; }
  const next = { ...had, ...patch }; if (!next.away) delete next.away; return Object.keys({ ...had, ...next }).every((k) => next[k] === had[k]) ? raw : { ...raw, labels: list(raw).map((r) => (r === had ? next : r)) };
}
/** AT EVERY WRITE OF THE GROUPS: whoever leads a label is here, stands under it, and is not the team's lead; what was put away is led by nobody. A label that is not there holds nobody */
function kept(raw, here, is) {
  if (!isObj(raw) || (!Array.isArray(raw.labels) && !(Array.isArray(raw.members) && raw.members.some((m) => isObj(m) && m.lid)))) return raw; let next = raw;
  const there = new Set(list(raw).filter((l) => isObj(l) && !l.away).map((l) => l.id)), on = (k) => keyOk(k) && here.some((x) => is(x, k)), leads = (k) => keyOk(raw.lead) && is(raw.lead, k), mine = Array.isArray(raw.members) ? raw.members : [];
  const loose = (m) => isObj(m) && m.lid !== undefined && (!there.has(m.lid) || leads(m.key)); if (mine.some(loose)) next = { ...next, members: mine.map((m) => { if (!loose(m)) return m; const { lid: _, ...rest } = m; return rest; }) };
  const lid = (k) => { const m = (next.members || []).find((r) => isObj(r) && keyOk(r.key) && is(r.key, k)); return m ? m.lid : undefined; }, wrong = (l) => isObj(l) && keyOk(l.lead) && (l.away || !on(l.lead) || leads(l.lead) || lid(l.lead) !== l.id); if (list(raw).some(wrong)) next = { ...next, labels: list(raw).map((l) => (wrong(l) ? { ...l, lead: null } : l)) };
  const gone = (r) => isObj(r) && isPlace(r.by) && !there.has(labelOf(r.by)); if (Array.isArray(next.manage) && next.manage.some(gone)) next = { ...next, manage: next.manage.filter((r) => !gone(r)) }; return next;
}

// ── what may be done with one ──
/** WHICH LABEL A WORD MEANS, by its name or its id → { ok, id } | a refusal. `none`: under none */
function named(T, word, { away = false } = {}) {
  const w = words(word, NAME_MAX), all = T.labels.filter((l) => away || !l.away), hit = all.find((l) => l.id === w) || all.find((l) => same(l.name, w)); if (!w) return no('label_missing', 'say which label');
  return hit ? { ok: true, id: hit.id, label: hit } : no('no_label', `there is no label "${w}" in this team${all.length ? `: ${all.slice(0, 20).map((l) => `"${l.name}"`).join(', ')}` : ': none was made yet'}`);
}
const may = (T, by, what, act = 'label') => by === TREE.YOU || !!TREE.may(T, by, act, what);
const refuse = (what) => no('no_right', `${what}: whoever leads above it does that`);
/** ONE ACT ON A LABEL, JUDGED → { ok, patches: [[id, patch]], under: [[key, lid]] } | a refusal. `by`: a key or YOU; `id`: a new one's, minted by the caller. `T`: treeOf */
function plan(T, act, { by, id = null, name = '', for: about = null, up = undefined, lead = undefined, into = null, at = 0 }) {
  const l = TREE.byId(T, id), n = words(name, NAME_MAX), taken = (x) => T.labels.find((y) => !y.away && y.id !== id && same(y.name, x)), twice = (x) => no('name_taken', `there is a label "${taken(x).name}" already. Two that look after the same are joined: vibespace-team label join "<this one>" --into "${taken(x).name}"`);
  if (act === 'new') {
    if (!n) return no('name_missing', 'a label is named after what it looks after'); if (String(name).trim().length > NAME_MAX) return no('name_too_long', `the name of a label has at most ${NAME_MAX} characters`); if (taken(n)) return twice(n); if (T.labels.length >= MOST) return no('too_many', `this team has had ${MOST} labels: bring one back, or rename one`);
    if (!may(T, by, { inside: up || TREE.TOP }, 'open')) return refuse(up ? 'a label below that one is not yours to make' : 'a label at the top of the team is not yours to make'); return { ok: true, patches: [[id, { name: n, for: words(about || '', FOR_MAX), up: up || null, by: by === TREE.YOU ? null : by, at, lead: null }]], under: [] };
  }
  if (!l) return no('no_label', 'there is no such label in this team'); const own = by === TREE.YOU || (l.lead && l.lead === by), shape = may(T, by, { whole: l.id });
  if (act === 'rename') { if (!shape && !own) return refuse(`"${l.name}" is not yours to rename`); if (!n && about === null) return no('name_missing', 'say its new name'); if (n && taken(n)) return twice(n); return { ok: true, patches: [[l.id, { ...(n ? { name: n } : {}), ...(about === null ? {} : { for: words(about, FOR_MAX) }) }]], under: [] }; }   // (`for`: null, nothing was said of it; empty, it is taken away)
  if (!shape) return refuse(`"${l.name}" is not yours to ${{ move: 'move', lead: 'give a lead', away: 'put away', back: 'bring back', join: 'join' }[act] || 'change'}`);
  switch (act) {
    case 'move': if (up && (up === l.id || TREE.isIn(T, up, l.id))) return no('circle', `"${l.name}" cannot stand below itself`); if (up && !may(T, by, { inside: up }, 'open')) return refuse('that place is not yours'); if (!up && !may(T, by, { inside: TREE.TOP }, 'open')) return refuse('the top of the team is not yours'); return { ok: true, patches: [[l.id, { up: up || null }]], under: [] };
    case 'lead': {
      if (!lead) return { ok: true, patches: [[l.id, { lead: null }]], under: [] }; const m = T.ones.find((x) => x.key === lead); if (!m) return no('no_member', 'that conversation is not in this team'); if (lead === T.lead) return no('on_lead', 'that one leads the whole team, and every label below it'); const has = T.labels.find((x) => x.lead === lead && !x.away && x.id !== l.id);
      if (has) return no('leads_one', `it leads "${has.name}" already, and one leads one label: put both below one label and let it lead that`); if (m.lid !== l.id && !may(T, by, { one: lead }, 'move')) return refuse('that conversation is not yours to move in here'); return { ok: true, patches: [[l.id, { lead }]], under: m.lid === l.id ? [] : [[lead, l.id]] };
    }
    case 'away': { const kids = TREE.kidsOf(T, l.id), ones = T.ones.filter((m) => m.lid === l.id); if (kids.length || ones.length) return no('not_empty', `"${l.name}" still holds ${[ones.length && `${ones.length} conversation${ones.length === 1 ? '' : 's'}`, kids.length && `${kids.length} label${kids.length === 1 ? '' : 's'} below it`].filter(Boolean).join(' and ')}: move them first (vibespace-team move … --to none), or join it to another`); return { ok: true, patches: [[l.id, { away: true, lead: null }]], under: [] }; }
    case 'back': if (!l.away) return no('not_away', `"${l.name}" is not put away`); if (taken(l.name)) return twice(l.name); return { ok: true, patches: [[l.id, { away: false, up: TREE.pathOf(T, l.id).slice(1).find((x) => x !== TREE.TOP && !(TREE.byId(T, x) || {}).away) || null }]], under: [] };   // (below the nearest of those it stood below that stands: one at the top of the team is its lead's to make)
    case 'join': { const to = TREE.byId(T, into); if (!to || to.away) return no('no_label', 'say into which label: --into "<label>"'); if (to.id === l.id || TREE.isIn(T, to.id, l.id)) return no('circle', `"${l.name}" cannot be joined to one that stands in it`); if (!may(T, by, { inside: to.id }, 'open')) return refuse(`"${to.name}" is not yours`);
      return { ok: true, patches: [...TREE.kidsOf(T, l.id).map((k) => [k.id, { up: to.id }]), [l.id, { away: true, lead: null }]], under: T.ones.filter((m) => m.lid === l.id).map((m) => [m.key, to.id]) }; }
    default: return no('bad_args', `there is no act "${words(act, 40)}" on a label`);
  }
}
/** CONVERSATIONS PUT UNDER A LABEL, or under none (`to` null) → the same answer. One that leads a label leads it no more once it stands elsewhere; whoever moves one may act on it where it stands and where it goes */
function movePlan(T, { by, keys, to }) {
  const ends = [], under = []; if (!keys.length) return no('member_missing', 'say whom'); if (!(by === TREE.YOU || TREE.may(T, by, 'open', { inside: to || TREE.TOP }))) return refuse(to ? `"${(TREE.byId(T, to) || {}).name}" is not yours to put anybody under` : 'to stand under no label is the team\'s lead to say');
  for (const key of new Set(keys)) { const m = T.ones.find((x) => x.key === key); if (!m) return no('no_member', 'one of those is not in this team'); if (key === T.lead) return no('on_lead', 'whoever leads the team stands under no label'); if (by !== TREE.YOU && !TREE.may(T, by, 'move', { one: key })) return refuse(key === by ? 'nobody moves itself' : 'one of those is not yours to move'); if (m.lid === (to || null)) continue; const l = T.labels.find((x) => x.lead === key && !x.away); if (l) ends.push([l.id, { lead: null }]); under.push([key, to || null]); }
  return under.length ? { ok: true, patches: ends, under } : no('stands_there', `${keys.length === 1 ? 'it stands' : 'they stand'} there already`);
}
/** …a plan, laid into the record. `put(raw, key, lid)`: src/team-record.js withUnder */
const laid = (raw, p, put) => p.under.reduce((r, [key, lid]) => put(r, key, lid), p.patches.reduce((r, [id, patch]) => withLabel(r, id, patch), raw));

module.exports = { ACTS, NAME_MAX, FOR_MAX, PLACE, isPlace, placeOf, labelOf, rows, treeOf, lidOf, inside, leadsOver, leadOver, forOne, leadsOne, placesOf, withLabel, kept, named, plan, movePlan, laid };
