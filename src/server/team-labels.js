'use strict';
/**
 * THE LABELS OF A TEAM, MADE AND CHANGED (the owner's words of 2026-12-29 to 31) — ORCH. What may be done and by whom: PURE src/team-labels.js over src/team-tree.js; where it is written: the team's record (src/task-groups.js writeLed), whose one save says it in the book of decisions. Asked by the agents' verbs `label` and `move` and by the
 * person's doors (src/routes/teams.js).
 *   ONE ACT IS ONE WRITE: a label joined to another one takes its people and the labels below it along, and nobody stands nowhere in between.
 *   JUDGED AND WRITTEN IN ONE TURN OF THE LOOP, over the record as it stands: a right that was taken back meanwhile does nothing.
 *   WHO IS TOLD: whoever begins or ceases to lead a label, and whoever was put under another one, hears it with its next turn by the words of its place (src/team-told.js). No message is sent and nobody is woken.
 */
const crypto = require('crypto');
const TREE = require('../team-tree.js');
const LAB = require('../team-labels.js');
const VAL = require('../team-values.js');
const TR = require('../team-record.js');
const TT = require('../trail-team.js');
const { K } = require('../trail.js');
const { sameConversation } = require('../task-membership.js');
const TRAIL = require('./trail.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more }), WHY_MAX = 300;
const mint = () => `l-${crypto.randomBytes(5).toString('hex')}`;

/**
 * @param {() => object|null} o.tasks     the Task Group store
 * @param {(key: string) => string} o.called   a member as another one reads it, in quotes
 * @param {(text: string) => string} o.mask    words of an agent, masked before they are kept
 */
function create({ tasks, called = (k) => k, mask = (t) => t, now = () => Date.now(), log = () => { } }) {
  const treeIn = (team, here) => LAB.treeOf(team, here, sameConversation);
  /** the team as it stands now → { tk, T, team, here, tree } | a refusal. `by`: a key of its list, or YOU */
  function at(T) { const tk = tasks(); if (!tk || tk.isHeldUnread()) return no('not_ready', 'the Task Groups are not read yet: nothing was done, ask again in a moment'); const team = tk.ledOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const raw = tk.get(T); if (raw.archived) return no('team_put_away', 'this team is put away: bring it back first'); const here = raw.sessions || []; return { ok: true, tk, T, team, here, tree: treeIn(team, here) }; }
  /** by which right it is done: whoever leads the team, or the label that it leads */
  const underOf = (w, by) => { if (by === TREE.YOU) return []; const l = TREE.leadsWhat(w.tree, by); return l === TREE.TOP ? [K.lead(w.T, TT.mid(by))] : l ? [K.labelLead(w.T, l, TT.mid(by))] : []; };
  /** WHAT THE LAYERS LET (src/team-values.js): may labels be made where this one goes. The person is bound by none of it */
  function lets(tree, by, p, verb) {
    if (by === TREE.YOU) return { ok: true }; const up = verb === 'new' || verb === 'move' ? p.patches.find(([, x]) => x.up !== undefined && x.lead !== null) || (verb === 'new' ? p.patches[0] : null) : null; if (up && up[1].up !== undefined) { const b = VAL.belowFits(tree, up[1].up || TREE.TOP, by); if (!b.ok) return b; } return { ok: true };
  }
  async function write(w, by, p, what, why) {
    const t = now(); TRAIL.saying({ under: underOf(w, by), ...(why ? { why } : {}) }, () => w.tk.writeLed(w.T, what, (led) => LAB.laid(led, p, (raw, key, lid) => TR.withUnder(raw, key, lid, t)))); log(`${w.T}: ${by === TREE.YOU ? 'the person' : by}: ${what}`);
    return (await w.tk.persisted()) ? {} : { notOnDisk: true };
  }
  const said = (w, id) => { const l = TREE.byId(w.tree, id); return l ? { id: l.id, name: l.name, ...(l.for ? { for: l.for } : {}), ...(l.up ? { up: (TREE.byId(w.tree, l.up) || {}).name } : {}), ...(l.lead ? { lead: l.lead, leadName: called(l.lead) } : {}), ...(l.away ? { away: true } : {}) } : null; };

  /** `label`: the one it is about, by its name or id · `up`, `into`: another one, null = none · `lead`: a key, null = nobody → { ok, label } | a refusal */
  async function act(T, by, verb, { label = null, name = '', for: about = null, up, lead, into = null, why = '' } = {}) {
    const w = at(T); if (!w.ok) return w; const find = (word, o) => LAB.named(w.tree, word, o), id = verb === 'new' ? mint() : null; let one = null; if (verb !== 'new') { one = find(label, { away: verb === 'back' }); if (!one.ok) return one; }
    let upId; if (up !== undefined) { const u = up === null ? { id: null } : find(up); if (u.ok === false) return u; upId = u.id; } let intoId = null; if (into !== null) { const i = find(into); if (!i.ok) return i; intoId = i.id; }
    const p = LAB.plan(w.tree, verb, { by, id: id || one.id, name: mask(String(name || '')), for: about === null ? null : mask(String(about)), up: upId, lead, into: intoId, at: now() }); if (!p.ok) return p; const let1 = lets(w.tree, by, p, verb); if (!let1.ok) return let1;
    const r = await write(w, by, p, 'the labels of a team', mask(String(why || '')).slice(0, WHY_MAX)), is = at(T); return { ok: true, label: is.ok ? said(is, id || one.id) : null, ...(p.under.length ? { moved: p.under.map(([k]) => ({ key: k, name: called(k) })) } : {}), ...(intoId && is.ok ? { into: said(is, intoId) } : {}), ...r };
  }
  /** conversations put under a label (`to`: its name or id, null: none). `make`: that label is made where it is not there, as the person's page does */
  async function move(T, by, { keys = [], to = null, why = '', make = false } = {}) {
    let w = at(T); if (!w.ok) return w; let id = null, fresh = null; if (to !== null) { const l = LAB.named(w.tree, to); if (l.ok) id = l.id; else if (!make) return l; else { const p = LAB.plan(w.tree, 'new', { by, id: mint(), name: to, at: now() }); if (!p.ok) return p; fresh = p; id = p.patches[0][0]; } }
    const tree = fresh ? { ...w.tree, labels: [...w.tree.labels, { id, set: {}, ...fresh.patches[0][1] }] } : w.tree, p = LAB.movePlan(tree, { by, keys, to: id }); if (!p.ok) return p; const all = fresh ? { ...p, patches: [...fresh.patches, ...p.patches] } : p;
    const r = await write(w, by, all, 'who stands under which label', mask(String(why || '')).slice(0, WHY_MAX)); w = at(T); return { ok: true, label: id && w.ok ? said(w, id) : null, moved: p.under.map(([k]) => ({ key: k, name: called(k) })), ...(p.patches.length ? { leadsNoMore: p.patches.map(([x]) => (TREE.byId(tree, x) || {}).name) } : {}), ...r };
  }
  /** under which label one that is opened now will stand: the one that was said, else its opener's, if it may open there → { ok, lid } | a refusal. `mayOpen`: it has the right to open by itself */
  function forNew(T, by, word, mayOpen = false) {
    const w = at(T); if (!w.ok) return w; const own = by === w.tree.lead ? null : LAB.lidOf(w.tree, by); let lid = own; if (word !== null && word !== undefined) { const none = /^none$/i.test(String(word).trim()), l = none ? { id: null } : LAB.named(w.tree, word); if (l.ok === false) return l; lid = l.id; }
    if (by === TREE.YOU || TREE.may(w.tree, by, 'open', { inside: lid || TREE.TOP }) || (mayOpen && lid === own)) return { ok: true, lid }; return no('no_right', `you do not open anybody there: ${lid ? `"${TREE.byId(w.tree, lid).name}" is led by another one` : 'under no label is the team\'s lead to say'}`);
  }
  /** for `show` and the page: every label with who leads it, who stands right under it, how deep it stands → null: there is none */
  function shown(T, { away = false } = {}) { const w = at(T); if (!w.ok || !w.tree.labels.some((l) => away || !l.away)) return null; return TREE.inOrder(w.tree).map((l) => ({ ...said(w, l.id), depth: TREE.depthOf(w.tree, l.id), members: w.tree.ones.filter((m) => m.lid === l.id).map((m) => m.key) })); }
  /** whom one leads, and who leads it → { leads: 'team' | { id, name } | null, over: [keys], by: the nearest that leads it | null, label: { id, name } | null } */
  function placeOf(T, key) {
    const w = at(T); if (!w.ok) return null; const k = w.here.find((x) => sameConversation(x, key)); if (!k) return null; const what = TREE.leadsWhat(w.tree, k), lid = LAB.lidOf(w.tree, k), l = lid && TREE.byId(w.tree, lid), led = what && what !== TREE.TOP ? TREE.byId(w.tree, what) : null;
    return { leads: what === TREE.TOP ? 'team' : led ? { id: led.id, name: led.name } : null, over: what === TREE.TOP ? w.here.filter((x) => x !== k) : led ? LAB.inside(w.tree, led.id).filter((x) => x !== k) : [], by: k === w.tree.lead ? null : LAB.leadOver(w.tree, k), chain: LAB.leadsOver(w.tree, k), of: ((x) => (x && x !== TREE.TOP ? (TREE.byId(w.tree, x) || {}).name : null))(k === w.tree.lead ? null : TREE.leadsWhat(w.tree, LAB.leadOver(w.tree, k))), label: l ? { id: l.id, name: l.name } : null };
  }
  /** does that label stand below this one, or is it the same */
  const isUnder = (T, id, top) => { const w = at(T); return w.ok && TREE.isIn(w.tree, id, top); };
  return { act, move, forNew, shown, placeOf, isUnder };
}
module.exports = { create };
