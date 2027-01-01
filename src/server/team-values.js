'use strict';
/**
 * WHAT A LAYER OF A TEAM SETS, WRITTEN AND HELD (the owner's words of 2026-12-30 and -31) — ORCH. What may be set, by whom and how far: PURE src/team-values.js over src/team-tree.js; where it is written: the team's record (src/task-groups.js writeLed), whose one save says it in the book of decisions. Asked by the verb `set` of the agents
 * (`--label`, `--team`) and by the person's door (src/routes/teams.js).
 *   AN OPENING, A MOVE AND A CHANGE ARE JUDGED BY IT (src/server/team-acts.js asks `layer`); nothing that runs is stopped for it.
 *   WHOEVER RUNS IS PUT UNDER IT where its program takes that while it runs (`follow`): its effort, and its model where it stands in no list any more. The mode is src/server/team-acts.js `tighten`, as under a lead that may do less. No turn is begun for it, and whoever does not take it has it from its next start on.
 *   THE PERSON'S LIMITS OF THE TEAM STAND OVER ALL OF IT: what a layer's word comes to for one that runs is asked of them as a change by hand is, and what they do not allow is pressed on nobody. A list of models of which they allow none is refused as it is set.
 *   WHAT IT RAN IN BEFORE COMES BACK when that layer lets it again: the record keeps it (`eased`), as long as nobody picked another one since.
 *   WHAT THE PERSON PICKED in a conversation's own window stands, whatever its label says: it is written down as the person's own pick for that one (`handPicked`), also what they picked before it came into the team (`cameIn`).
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
const { linkOf } = require('../internal-link.js');
const WHO = require('./who-acts.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more }), WHY_MAX = 300;

/**
 * @param {() => object|null} o.tasks       the Task Group store
 * @param {(key: string) => {id: string, s: object}|null} o.liveOf   the running conversation of a member
 * @param {(agent: string) => object|null} o.facts   what is known of an agent program (src/server/team-acts.js factsOver)
 * @param {() => string[]} o.programs   the agent programs that a team may have
 * @param {(s: object) => string|null} o.modelOf     which model it was told to run on, null: nobody named one
 * @param {(key: string) => object|null} o.saved   what is saved for the next start of one that does not run: { model, effort }
 * @param {(frame: object, o?: object) => Promise<object>} o.press   the one press that changes a running conversation
 * @param {(T: string, key: string, why: string) => Promise<object>} o.modeBack   a permission mode that the person picked for one, given back to whoever leads (src/server/team-acts.js)
 */
function create({ tasks, liveOf = () => null, facts = () => null, programs = () => [], modelOf = () => null, saved = () => null, press = async () => no('not_ready', 'the hub is still starting: nothing was changed'), modeBack = async () => no('not_ready', 'the hub is still starting: nothing was changed'), mask = (t) => t, now = () => Date.now(), log = () => { } }) {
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
    const list = rows.find((r) => r.k === 'models' && r.v !== null), none = list ? noneOf(w, list.v, by) : null; if (none) return none;
    write(w, rows, 'what a layer sets', { under: underOf(w, by), why }); log(`${T}: ${by === TREE.YOU ? 'the person' : by}: ${rows.map((r) => `${r.k} ${r.v === null ? 'taken back' : 'set'}`).join(', ')} at ${where}`);
    const disk = await landed(w), moved = await follow(T), is = treeIn(T); return { ok: true, label: id === TREE.TOP ? null : { id, name: TREE.byId(w.tree, id).name }, said: rows.map((r) => ({ k: r.k, v: r.v, holds: is ? VAL.holdsAt(is, id, r.k) : null })), ...(moved.length ? { moved } : {}), ...disk };
  }

  /** HAS THE PERSON LEFT ANY OF THESE MODELS TO THIS TEAM → null: there is one, or no program here is known to have any of them | a refusal, as an opening gets it */
  function noneOf(w, models, by) {
    let first = null; for (const agent of programs()) {
      const F = facts(agent); if (!F || !F.chat) continue; const its = models.filter((m) => OPENING.layerModel([m], null, F.rows).ok); if (!its.length) continue;
      const row = TR.agentLimits(w.team.limits, agent), said = its.map((m) => (row.on ? OPENING.modelFits(row, agent, m, F.rows) : no('agent_off', `the person does not allow ${agent} in this team`))); if (said.some((r) => r.ok)) return null; first = first || { r: said[0], agent };
    }
    return first && (by === TREE.YOU ? { ...first.r, door: linkOf('team', `${w.T}:settings.${first.agent}`) } : OPENING.withDoor(first.r, w.T, first.agent));
  }

  /** WHAT ITS LAYER LETS ONE HAVE → { mode, models, effort, told }, each { v, at: where that stands, in words, k: that word's key in the book of decisions } where a word was said. `lid`: of a label, null: of the team itself; `key`: of a member, by where it stands. A team in which no value is set asks nothing of its labels */
  const layer = (T, o = {}) => layers(T)(o);
  /** …of all of them in one pass: the team is laid out once → ({ lid, key }) => the same */
  function layers(T) {
    const tk = tasks(), team = tk && !tk.isHeldUnread() ? tk.ledOf(T) : null, tree = team && team.values ? LAB.treeOf(team, tk.get(T).sessions || [], sameConversation) : null, place = (p) => (p === TREE.YOU || p === TREE.TOP ? p : LAB.placeOf(p)); if (!tree) return () => ({});
    return ({ lid = null, key = null } = {}) => {
      const m = key ? oneOf(tree, key) : null, id = m ? m.lid : lid, out = {}; if (key && m && m.key === tree.lead) return out;
      for (const k of ['mode', 'models', 'effort', 'told']) { const x = VAL.atLayer(tree, id, k); if (x) out[k] = { v: x.v, at: VAL.layerName(tree, x.word.at0), k: TT.valueKey(T, { at: x.word.at0 === TREE.TOP ? TREE.TOP : LAB.placeOf(x.word.at0), k, place: place(x.word.place) }) }; } return out;
    };
  }
  /** WHAT IS SET AT EACH LAYER, in words, for `show` → { team: [[k, words]], <label's id>: […] }: a layer at which nothing was said is not in it */
  function shownAt(T) { const tree = treeIn(T), out = {}; if (!tree) return out; for (const id of [TREE.TOP, ...tree.labels.filter((x) => !x.away).map((l) => l.id)]) { const its = VAL.LAYER.map((k) => [k, VAL.saysIn(tree, id, k)]).filter(([, says]) => says !== null); if (its.length) out[id] = its; } return out; }
  const belowFits = (T, id, by) => { const tree = treeIn(T); return tree ? VAL.belowFits(tree, id, by) : { ok: true }; };
  /** what was picked for one alone → { v, by: 'you' | who, at, under?: what whoever leads had picked, where the person's stands over it } | null */
  const ownOf = (T, key, k) => { const tree = treeIn(T), m = tree && oneOf(tree, key); return (m && (m.own || {})[k]) || null; };
  /** A PICK FOR ONE ALONE IS WRITTEN DOWN, once its program took it (src/server/team-acts.js `set`), or taken back (`v` null): it follows its layer again, or what the person's word stood over holds. `under`: by which right · `both`: nobody's pick is left there */
  function pick(T, by, key, picks, { under = [], why = '', was = {}, both = false, lock = false } = {}) { const w = at(T); if (!w.ok) return w; const m = oneOf(w.tree, key); if (!m) return no('no_member', 'that conversation is not in this team'); const place = VAL.pickedBy(by), rows = Object.entries(picks).flatMap(([k, v]) => (v !== null ? [{ at: m.key, k, place, v, by: by === TREE.YOU ? null : by, set: now(), ...(lock ? { lock: true } : {}) }] : (both ? [place, VAL.pickedBy('')] : [place]).map((p) => ({ at: m.key, k, place: p, v })))), left = Object.fromEntries(['model', 'effort'].map((k) => { const x = (m.own || {})[k]; return [k, !both && !!x && !!(x.by !== TREE.YOU || x.under)]; }));
    write(w, rows, 'what was picked for one of a team', { under, why, and: (led) => easedBy(led, m.key, picks, was, (k) => by === TREE.YOU && !left[k]) }); return { ok: true }; }
  /** …and what it ran in until then is kept for when that pick is taken back: the first time, for a later pick goes over an earlier one. What the person picks is the later word, and nothing older comes back over it, but where a pick of whoever leads stands under it still. `last(k)`: is it the last word there */
  function easedBy(led, key, picks, was, last) { const row = ((led && led.members) || []).find((r) => r && sameConversation(r.key, key)) || {}, next = { ...(row.eased || {}) }; for (const k of ['model', 'effort']) if (picks[k] !== undefined && last(k)) delete next[k]; else if (picks[k] && next[k] === undefined && was[k] !== undefined) next[k] = was[k]; return JSON.stringify(next) === JSON.stringify(row.eased || {}) ? led : TR.withEased(led, key, Object.keys(next).length ? next : null); }

  // ── whoever runs ──
  /** on which model one runs: the one it was told, else the one its program served, else the one the settings give | null: nobody can say. One that was started with none named runs in some model all the same, and a list of models is for it too */
  const runsOn = (s, F) => modelOf(s) || s._servedModel || F.model || null;
  /** in which effort and on which model it is to run by its layer, where that is another one than it runs in → { effort?, model? } | null. What the person picked for it stands. WHAT THE PERSON'S LIMITS OF THE TEAM DO NOT ALLOW IS PRESSED ON NOBODY: of a list the first model that they allow, and of the efforts the
   *  highest under both. By the limits alone nobody who runs is changed: that is an opening's, and a change's, to ask */
  function due(limits, tree, m, hit) {
    const s = hit.s, agent = s.backend || 'claude', F = facts(agent), own = m.own || {}, kept = m.eased || {}, out = {}; if (!F || s.mode !== 'chat') return null; const row = TR.agentLimits(limits, agent), runs = runsOn(s, F), top = VAL.atLayer(tree, m.lid, 'effort'), list = VAL.atLayer(tree, m.lid, 'models');
    if (!(own.model && own.model.by === TREE.YOU) && s._modelLocked !== true) {
      const want = own.model ? own.model.v : kept.model || null, has = (x) => OPENING.layerModel([x], null, F.rows).ok, fits = (x) => !list || OPENING.layerModel(list.v, x, F.rows).ok, may = (x) => row.on && OPENING.modelFits(row, agent, x, F.rows).ok, stays = runs ? fits(runs) : !list;
      const to = want && want !== runs && fits(want) && may(want) ? want : stays ? null : list.v.find((x) => has(x) && may(x)) || null; if (to && to !== runs) out.model = to;
    }
    if (!(own.effort && own.effort.by === TREE.YOU)) {
      const on = out.model || runs, has = s._effort || '', want = own.effort ? own.effort.v : kept.effort !== undefined ? kept.effort : has, of = { takes: F.takesOf(on), fixed: F.fixedOf(on) }, bound = top ? top.v : null, under = (b) => OPENING.layerEffort(b, want, of).effort;
      let to = under(bound); if (to !== null && !want && bound && !['low', 'medium'].includes(bound)) to = '';   // (one that runs as its program begins is not named a level for a bound that lies at «high» or above)
      if (to !== null && to !== has && row.effort) to = under(TREE.less('effort', bound, row.effort)); if (to !== null && to !== has) out.effort = to;
    }
    return Object.keys(out).length ? out : null;
  }
  const trying = new WeakMap();   // (one is asked once for the same: a program that does not take it goes on, and has it from its next start on)
  /** EVERYBODY OF A TEAM WHO RUNS IS PUT UNDER WHAT ITS LAYER SAYS → [{ key, effort?, model?, waits? }] */
  async function follow(T = null) {
    const tk = tasks(), done = []; if (!tk || tk.isHeldUnread()) return done;
    for (const id of T ? [T] : tk.teams()) {
      let team = tk.ledOf(id), tree = null; if (!team || !(team.values || (team.members || []).some((m) => m.eased))) continue;
      for (const key of [...(tk.get(id).sessions || [])]) {
        const hit = liveOf(key); if (!hit) continue; if (!tree) { team = tk.ledOf(id); tree = team ? treeIn(id) : null; if (!tree) break; }   // (laid out once, and anew behind each press: the record may be another one by then)
        const m = oneOf(tree, key); if (!m || m.key === tree.lead) continue; const row = (team.members || []).find((r) => sameConversation(r.key, key)) || {}, want = due(team.limits, tree, { ...m, eased: row.eased }, hit); if (!want) { trying.delete(hit.s); continue; }
        const mark = JSON.stringify(want); if (trying.get(hit.s) === mark) continue; trying.set(hit.s, mark); const on = runsOn(hit.s, facts(hit.s.backend || 'claude') || {}), was = { ...(want.model && on ? { model: on } : {}), ...(want.effort !== undefined ? { effort: hit.s._effort || '' } : {}) }, got = {}; let waits = false;
        for (const [k, type] of [['model', 'set-model'], ['effort', 'set-effort']]) if (want[k] !== undefined) { const r = await WHO.as(WHO.hub('team-layer'), () => press({ type, sessionId: hit.id, [k]: want[k] }), 'team'); if (r.ok) got[k] = want[k]; else waits = true; }
        // (what it ran in before is kept the first time it is made smaller, and is gone once it has that again)
        const next = { ...(row.eased || {}) }; for (const k of Object.keys(got)) { if (next[k] === undefined && was[k] !== undefined) next[k] = was[k]; if (next[k] === got[k]) delete next[k]; }
        if (JSON.stringify(next) !== JSON.stringify(row.eased || {}) && Object.keys(got).length) tk.writeLed(id, 'what one ran in before its label said less', (led) => TR.withEased(led, key, Object.keys(next).length ? next : null));
        done.push({ key, ...got, ...(waits ? { waits: true } : {}) }); log(`${id}: ${key} follows its label: ${Object.entries(got).map(([k, v]) => `${k} ${v}`).join(', ') || 'from its next start on'}`); tree = null;
      }
    }
    return done;
  }
  const picker = new WeakMap();   // whose press it was that a running one has its model, or its effort, from: 'person' | 'other'. What was pressed before this run of VibeSpace is not in it
  /** SOMEBODY PICKED IT IN THE WINDOW OF THAT CONVERSATION, or by a word typed there (src/server/conversation-ops.js handPick). The person: its own word for that one, which stands whatever its label says. Another one's press is that one's own to write down. `patch`: { effort } | { model } */
  function handPicked(key, patch, { s = null, person = true, lock = false } = {}) {   // (`lock`: it was locked there, and no other one picked; with `patch.model` null: it is locked no more)
    if (s && !(lock && patch.model === null)) picker.set(s, { ...picker.get(s), ...Object.fromEntries(['effort', 'model'].filter((k) => patch[k] !== undefined).map((k) => [k, person ? 'person' : 'other'])) }); if (!person) return false;
    const tk = tasks(); if (!key || !tk || tk.isHeldUnread()) return false; const T = (tk.teamsWith(key) || [])[0], team = T && tk.ledOf(T); if (!team || (team.lead && sameConversation(team.lead, key))) return false;   // (also where no layer says anything yet: one that does later does not go over it)
    const own = ownOf(T, key, 'effort'), ownModel = ownOf(T, key, 'model'), stood = { effort: own, model: ownModel }, r = (team.values || []).find((v) => v.k === 'model' && v.place === TREE.YOU && sameConversation(v.at, key)), forLock = lock && (!r || !!r.lock), picks = Object.fromEntries(['effort', 'model'].filter((k) => patch[k] !== undefined).map((k) => [k, VAL.form(k, patch[k]) === undefined ? null : patch[k]]).filter(([k, v]) => (v === null ? !!stood[k] : !(stood[k] && stood[k].by === TREE.YOU && stood[k].v === v && (k !== 'model' || lock || !(r && r.lock)))))); if (lock && patch.model === null) return r && r.lock ? pick(T, TREE.YOU, key, { model: null }).ok : false; return Object.keys(picks).length ? pick(T, TREE.YOU, key, picks, { both: !lock, lock: forLock }).ok : false;   // (`both`: what is given back to its program in that window is a choice too, and no pick of whoever leads comes over it)
  }
  /** ONE THAT WAS THERE BEFORE COMES INTO THE TEAM: what the person had picked for it is written down as their own word for that one, as if it had been picked here, and stands whatever its label says. One that was opened in the team (`opened`) has what that one picked, or its label: no word of the person's. ONE THAT COMES BACK has in the record whose word each was (`out`, src/team-values.js): only what the person switched in its window meanwhile is another. Of one that does not run it is what is saved for its next start */
  function cameIn(T, keys, { opened = false } = {}) {
    if (opened) return 0; let n = 0; const tk = tasks(), led = tk && !tk.isHeldUnread() ? tk.ledOf(T) : null;
    for (const key of keys) {
      const back = ((((led || {}).members || []).find((m) => sameConversation(m.key, key)) || {}).stays || []).length > 0, hit = liveOf(key), s = hit && hit.s, who = (s && picker.get(s)) || {}, of = s ? { model: modelOf(s), effort: s._effort || null } : saved(key) || {}, theirs = (k, origin) => (back ? who[k] === 'person' : !s || (who[k] ? who[k] === 'person' : origin === 'chosen' && !(s._openedMode && s._openedMode.ofTeam === true))); if (s && s.mode !== 'chat') continue;
      const patch = { ...(of.model && theirs('model', s && s._modelOrigin) ? { model: of.model } : {}), ...(of.effort && theirs('effort', s && s._effortOrigin) ? { effort: of.effort } : {}) }; if (Object.keys(patch).length && handPicked(key, patch)) { n++; log(`${T}: what the person picked for ${key} before it came in stands: ${Object.keys(patch).join(', ')}`); }
    }
    return n;
  }
  /** THE PERSON SETS IT FOR ONE CONVERSATION, on the team's page: as if it had been picked in that one's own window, and it stands whatever its label says. `v` null: what whoever leads had picked for it holds again, else it follows its label */
  async function setOne(T, key, k, v, why = '') {
    const w = at(T); if (!w.ok) return w; if (k === 'mode' && v === null && oneOf(w.tree, key)) return modeBack(T, oneOf(w.tree, key).key, why); const p = VAL.pickPlan(w.tree, TREE.YOU, { key: (oneOf(w.tree, key) || {}).key, k, v, now: now() }), lock = k === 'model' && v === null && oneOf(w.tree, key) ? liveOf(oneOf(w.tree, key).key) : null, bare = !p.ok && p.code === 'nothing_set' && !!lock && lock.s._modelLocked === true; if (!p.ok && !bare) return p; if (!VAL.OWN.includes(k)) return no('bad_args', `${k} is nothing that is picked for one conversation here`); const one = bare ? oneOf(w.tree, key).key : p.row.at, hit = liveOf(one);   // (`bare`: a lock with no pick beside it, from before such a lock was written down as one)
    if (k === 'mode') {
      if (!hit) return no('not_running', 'it does not run: its permission mode is picked as it starts'); const agent = hit.s.backend || 'claude', c = CEILING.ceiling({ agent, want: agent === VAL.MODES_OF ? v : null, bounds: [CEILING.stepOf({ agent: VAL.MODES_OF, mode: v, bound: true })] }); if (!c.ok) return c;
      const r = await press({ type: 'set-permission-mode', sessionId: hit.id, mode: c.mode, person: true }); if (!r.ok) return r; return { ...pick(T, TREE.YOU, one, { mode: v }, { why }), ...(await landed(w)) };
    }
    if (v !== null && hit) { const r = await press({ type: k === 'model' ? 'set-model' : 'set-effort', sessionId: hit.id, [k]: v }); if (!r.ok) return r; } if (v === null && k === 'model' && hit && hit.s._modelLocked === true) { const r = await press({ type: 'set-model', sessionId: hit.id, lock: false }); if (!r.ok) return r; }   // (a lock on it is the same word of the person's)
    const r = bare ? { ok: true } : pick(T, TREE.YOU, one, { [k]: v }, { why }); if (!r.ok) return r; await follow(T); return { ok: true, ...(hit ? {} : { next: true }), ...(await landed(w)) };
  }
  return { set, setOne, shownAt, layer, layers, belowFits, ownOf, pick, follow, handPicked, cameIn };
}
module.exports = { create };
