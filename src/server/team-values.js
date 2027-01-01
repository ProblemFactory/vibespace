'use strict';
/**
 * WHAT A LAYER OF A TEAM SETS, WRITTEN AND HELD (the owner's words of 2026-12-30 and -31) — ORCH. What may be set, by whom and how far: PURE src/team-values.js over src/team-tree.js; where it is written: the team's record (src/task-groups.js writeLed), whose one save says it in the book of decisions. Asked by the verb `set` of the agents
 * (`--label`, `--team`) and by the person's door (src/routes/teams.js).
 *   AN OPENING, A MOVE AND A CHANGE ARE JUDGED BY IT (src/server/team-acts.js asks `layer`); nothing that runs is stopped for it.
 *   WHOEVER RUNS IS PUT UNDER IT where its program takes that while it runs (`follow`): its effort, and its model where it stands in no list any more. The mode is src/server/team-acts.js `tighten`, as under a lead that may do less. No turn is begun for it, and whoever does not take it has it from its next start on.
 *   WHAT IT RAN IN BEFORE COMES BACK when that layer lets it again: the record keeps it (`eased`), as long as nobody picked another one since.
 *   WHAT THE PERSON PICKED in a conversation's own window stands, whatever its label says: it is written down as the person's own pick for that one (`handPicked`).
 */
const TREE = require('../team-tree.js');
const LAB = require('../team-labels.js');
const VAL = require('../team-values.js');
const TR = require('../team-record.js');
const TT = require('../trail-team.js');
const OPENING = require('../team-opening.js');
const CEILING = require('../team-ceiling.js');
const { K } = require('../trail.js');
const { sameConversation } = require('../task-membership.js');
const TRAIL = require('./trail.js');
const WHO = require('./who-acts.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more }), WHY_MAX = 300;

/**
 * @param {() => object|null} o.tasks       the Task Group store
 * @param {(key: string) => {id: string, s: object}|null} o.liveOf   the running conversation of a member
 * @param {(agent: string) => object|null} o.facts   what is known of an agent program (src/server/team-acts.js factsOver)
 * @param {(s: object) => string|null} o.modelOf     which model it runs on
 * @param {(frame: object, o?: object) => Promise<object>} o.press   the one press that changes a running conversation
 */
function create({ tasks, liveOf = () => null, facts = () => null, modelOf = () => null, press = async () => no('not_ready', 'the hub is still starting: nothing was changed'), mask = (t) => t, now = () => Date.now(), log = () => { } }) {
  function at(T) { const tk = tasks(); if (!tk || tk.isHeldUnread()) return no('not_ready', 'the Task Groups are not read yet: nothing was done, ask again in a moment'); const team = tk.ledOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const raw = tk.get(T); if (raw.archived) return no('team_put_away', 'this team is put away: bring it back first'); const here = raw.sessions || []; return { ok: true, tk, T, team, here, tree: LAB.treeOf(team, here, sameConversation) }; }
  const treeIn = (T) => { const tk = tasks(), team = tk && !tk.isHeldUnread() ? tk.ledOf(T) : null; return team ? LAB.treeOf(team, tk.get(T).sessions || [], sameConversation) : null; };
  const oneOf = (tree, key) => tree.ones.find((m) => sameConversation(m.key, key)) || null;
  /** …is it on the disk, as an answer says it */
  const landed = async (w) => ((await w.tk.persisted()) ? {} : { notOnDisk: true });
  /** by which right a word is said: whoever leads there */
  const underOf = (w, by) => { if (by === TREE.YOU) return []; const l = TREE.leadsWhat(w.tree, by); return l === TREE.TOP ? [K.lead(w.T, TT.mid(by))] : l ? [K.labelLead(w.T, l, TT.mid(by))] : []; };
  const write = (w, rows, what, { under = [], why = '', and = (led) => led } = {}) => TRAIL.saying({ ...(under.length ? { under } : {}), ...(why ? { why: mask(String(why)).slice(0, WHY_MAX) } : {}) }, () => w.tk.writeLed(w.T, what, (led) => and(rows.reduce((r, row) => VAL.withValue(r, row, sameConversation), led))));

  /** WHAT A LAYER IS TO SET, all of it or nothing. `label`: its name or id, null: the whole team · `values`: { k: a value | null: its own word there is taken back } → { ok, at, said: [{ k, v, holds }], held: whom it reaches } | a refusal */
  async function set(T, by, { label = null, values = {}, why = '' } = {}) {
    const w = at(T); if (!w.ok) return w; let id = TREE.TOP; if (label !== null) { const l = LAB.named(w.tree, label); if (!l.ok) return l; id = l.id; } const where = id === TREE.TOP ? TREE.TOP : LAB.placeOf(id), keys = Object.keys(values); if (!keys.length) return no('nothing_to_set', `say what to set there: ${VAL.LAYER.join(', ')}`);
    const t = now(), rows = []; for (const k of keys) { const p = VAL.plan(w.tree, by, { at: where, k, v: values[k], now: t }); if (!p.ok) { if (p.code === 'set_already' && keys.length > 1) continue; return p; } rows.push(p.row); }
    if (!rows.length) return no('set_already', 'all of that is set there already'); if (rows.some((r) => r.v !== null) && !VAL.roomIn(w.tk.get(T).led)) return no('too_many', 'this team has as many values as it can hold: take some back first');
    write(w, rows, 'what a layer sets', { under: underOf(w, by), why }); log(`${T}: ${by === TREE.YOU ? 'the person' : by}: ${rows.map((r) => `${r.k} ${r.v === null ? 'taken back' : 'set'}`).join(', ')} at ${where}`);
    const disk = await landed(w), moved = await follow(T), is = treeIn(T); return { ok: true, label: id === TREE.TOP ? null : { id, name: TREE.byId(w.tree, id).name }, said: rows.map((r) => ({ k: r.k, v: r.v, holds: is ? VAL.holdsAt(is, id, r.k) : null })), ...(moved.length ? { moved } : {}), ...disk };
  }

  /** WHAT ITS LAYER LETS ONE HAVE → { mode, models, effort, told }, each { v, at: where that stands, in words } where a word was said. `lid`: of a label, null: of the team itself; `key`: of a member, by where it stands and by what was picked for it */
  function layer(T, { lid = null, key = null } = {}) {
    const tree = treeIn(T); if (!tree) return {}; const m = key ? oneOf(tree, key) : null, id = m ? m.lid : lid, out = {}; if (key && m && m.key === tree.lead) return out;
    for (const k of ['mode', 'models', 'effort', 'told']) { const x = VAL.atLayer(tree, id, k); if (x) out[k] = { v: x.v, at: VAL.layerName(tree, x.word.at0) }; } return out;
  }
  /** WHAT IS SET AT EACH LAYER, in words, for `show` → { team: [[k, words]], <label's id>: […] }: a layer at which nothing was said is not in it */
  function shownAt(T) { const tree = treeIn(T), out = {}; if (!tree) return out; for (const l of [{ id: TREE.TOP, set: tree.set }, ...tree.labels.filter((x) => !x.away)]) { const its = VAL.LAYER.filter((k) => (l.set[k] || []).length).map((k) => [k, VAL.valueSaid(k, l.set[k].reduce((v, w) => TREE.less(k, v, w.v), null))]); if (its.length) out[l.id] = its; } return out; }
  const belowFits = (T, id, by) => { const tree = treeIn(T); return tree ? VAL.belowFits(tree, id, by) : { ok: true }; };
  /** what was picked for one alone → the value | null */
  const ownOf = (T, key, k) => { const tree = treeIn(T), m = tree && oneOf(tree, key); return (m && (m.own || {})[k]) || null; };
  /** A PICK FOR ONE ALONE IS WRITTEN DOWN, once its program took it (src/server/team-acts.js `set`), or taken back (`v` null): it follows its layer again. `under`: by which right */
  function pick(T, by, key, picks, { under = [], why = '', was = {} } = {}) { const w = at(T); if (!w.ok) return w; const m = oneOf(w.tree, key); if (!m) return no('no_member', 'that conversation is not in this team'); const rows = Object.entries(picks).map(([k, v]) => ({ at: m.key, k, place: 'own', v, ...(v === null ? {} : { by: by === TREE.YOU ? null : by, set: now() }) })); write(w, rows, 'what was picked for one of a team', { under, why, and: (led) => easedBy(led, m.key, picks, was, by === TREE.YOU) }); return { ok: true }; }
  /** …and what it ran in until then is kept for when that pick is taken back: the first time, for a later pick goes over an earlier one. What the person picks is the later word, and nothing older comes back over it */
  function easedBy(led, key, picks, was, person) { const row = ((led && led.members) || []).find((r) => r && sameConversation(r.key, key)) || {}, next = { ...(row.eased || {}) }; for (const k of ['model', 'effort']) if (picks[k] !== undefined && person) delete next[k]; else if (picks[k] && next[k] === undefined && was[k] !== undefined) next[k] = was[k]; return JSON.stringify(next) === JSON.stringify(row.eased || {}) ? led : TR.withEased(led, key, Object.keys(next).length ? next : null); }

  // ── whoever runs ──
  /** in which effort and on which model it is to run by its layer, where that is another one than it runs in → { effort?, model? } | null. What the person picked for it stands */
  function due(tree, m, hit) {
    const s = hit.s, agent = s.backend || 'claude', F = facts(agent), own = m.own || {}, kept = m.eased || {}, out = {}; if (!F || s.mode !== 'chat') return null; const runs = modelOf(s), top = VAL.atLayer(tree, m.lid, 'effort'), list = VAL.atLayer(tree, m.lid, 'models');
    if (!(own.model && own.model.by === TREE.YOU) && s._modelLocked !== true) { const want = own.model ? own.model.v : kept.model || null, fits = (x) => !list || OPENING.layerModel(list.v, x, F.rows).ok; if (!fits(runs) || (want && want !== runs && fits(want))) { const to = want && fits(want) ? want : OPENING.layerModel(list ? list.v : [], null, F.rows).model; if (to && to !== runs) out.model = to; } }
    if (!(own.effort && own.effort.by === TREE.YOU)) { const on = out.model || runs, has = s._effort || '', want = own.effort ? own.effort.v : kept.effort !== undefined ? kept.effort : has, to = OPENING.layerEffort(top && top.v, want, { takes: F.takesOf(on), fixed: F.fixedOf(on) }).effort; if (to !== null && to !== has && !(top && !want && !['low', 'medium'].includes(top.v))) out.effort = to; }   // (one that runs as its program begins is not named a level for a bound that lies at «high» or above)
    return Object.keys(out).length ? out : null;
  }
  const trying = new Map();   // (one is asked once for the same: a program that does not take it goes on, and has it from its next start on)
  /** EVERYBODY OF A TEAM WHO RUNS IS PUT UNDER WHAT ITS LAYER SAYS → [{ key, effort?, model?, waits? }] */
  async function follow(T = null) {
    const tk = tasks(), done = []; if (!tk || tk.isHeldUnread()) return done;
    for (const id of T ? [T] : tk.teams()) {
      const team = tk.ledOf(id); if (!team || !(team.values || (team.members || []).some((m) => m.eased))) continue;
      for (const key of [...(tk.get(id).sessions || [])]) {
        const tree = treeIn(id), m = tree && oneOf(tree, key), hit = m && m.key !== tree.lead ? liveOf(key) : null; if (!hit) continue; const row = ((tk.ledOf(id) || {}).members || []).find((r) => sameConversation(r.key, key)) || {}, want = due(tree, { ...m, eased: row.eased }, hit); if (!want) { trying.delete(hit.s); continue; }
        const mark = JSON.stringify(want); if (trying.get(hit.s) === mark) continue; trying.set(hit.s, mark); const was = { ...(want.model ? { model: modelOf(hit.s) } : {}), ...(want.effort !== undefined ? { effort: hit.s._effort || '' } : {}) }, got = {}; let waits = false;
        for (const [k, type] of [['model', 'set-model'], ['effort', 'set-effort']]) if (want[k] !== undefined) { const r = await WHO.as(WHO.hub('team-layer'), () => press({ type, sessionId: hit.id, [k]: want[k] }), 'team'); if (r.ok) got[k] = want[k]; else waits = true; }
        // (what it ran in before is kept the first time it is made smaller, and is gone once it has that again)
        const next = { ...(row.eased || {}) }; for (const k of Object.keys(got)) { if (next[k] === undefined && was[k] !== undefined) next[k] = was[k]; if (next[k] === got[k]) delete next[k]; }
        if (JSON.stringify(next) !== JSON.stringify(row.eased || {}) && Object.keys(got).length) tk.writeLed(id, 'what one ran in before its label said less', (led) => TR.withEased(led, key, Object.keys(next).length ? next : null));
        done.push({ key, ...got, ...(waits ? { waits: true } : {}) }); log(`${id}: ${key} follows its label: ${Object.entries(got).map(([k, v]) => `${k} ${v}`).join(', ') || 'from its next start on'}`);
      }
    }
    return done;
  }
  /** THE PERSON PICKED IT IN THE WINDOW OF THAT CONVERSATION (src/server/conversation-ops.js handPick, for an act of the person alone): its own word for that one, which stands whatever its label says. `patch`: { effort } | { model } */
  function handPicked(key, patch) {
    const tk = tasks(); if (!key || !tk || tk.isHeldUnread()) return false; const T = (tk.teamsWith(key) || [])[0], team = T && tk.ledOf(T); if (!team || (team.lead && sameConversation(team.lead, key))) return false;   // (also where no layer says anything yet: one that does later does not go over it)
    const own = ownOf(T, key, 'effort'), ownModel = ownOf(T, key, 'model'), stood = { effort: own, model: ownModel }, picks = Object.fromEntries(['effort', 'model'].filter((k) => patch[k] !== undefined).map((k) => [k, VAL.form(k, patch[k]) === undefined ? null : patch[k]]).filter(([k, v]) => (v === null ? !!stood[k] : !(stood[k] && stood[k].by === TREE.YOU && stood[k].v === v)))); return Object.keys(picks).length ? pick(T, TREE.YOU, key, picks).ok : false;
  }
  /** THE PERSON SETS IT FOR ONE CONVERSATION, on the team's page: as if it had been picked in that one's own window, and it stands whatever its label says. `v` null: it follows its label again */
  async function setOne(T, key, k, v, why = '') {
    const w = at(T); if (!w.ok) return w; const p = VAL.pickPlan(w.tree, TREE.YOU, { key: (oneOf(w.tree, key) || {}).key, k, v, now: now() }); if (!p.ok) return p; if (!VAL.OWN.includes(k)) return no('bad_args', `${k} is nothing that is picked for one conversation here`); const one = p.row.at, hit = liveOf(one);
    if (k === 'mode') {
      if (v === null) return no('in_its_window', 'a permission mode that was picked by hand is given back in that conversation\'s own window'); if (!hit) return no('not_running', 'it does not run: its permission mode is picked as it starts'); const agent = hit.s.backend || 'claude', c = CEILING.ceiling({ agent, want: agent === VAL.MODES_OF ? v : null, bounds: [CEILING.stepOf({ agent: VAL.MODES_OF, mode: v, bound: true })] }); if (!c.ok) return c;
      const r = await press({ type: 'set-permission-mode', sessionId: hit.id, mode: c.mode, person: true }); if (!r.ok) return r; return { ...pick(T, TREE.YOU, one, { mode: v }, { why }), ...(await landed(w)) };
    }
    if (v !== null && hit) { const r = await press({ type: k === 'model' ? 'set-model' : 'set-effort', sessionId: hit.id, [k]: v }); if (!r.ok) return r; } const r = pick(T, TREE.YOU, one, { [k]: v }, { why }); if (!r.ok) return r; await follow(T); return { ok: true, ...(hit ? {} : { next: true }), ...(await landed(w)) };
  }
  return { set, setOne, shownAt, layer, belowFits, ownOf, pick, follow, handPicked };
}
module.exports = { create };
