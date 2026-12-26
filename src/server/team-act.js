'use strict';
/**
 * A READY-MADE TEAM, MADE AND UNMADE (row B-5418; the ORCH half of src/team-plan.js; design bl-design 04 §10, 主开发 r16006 / r16113 / r16127, lane bl-design).
 *
 * A team is four things in three stores: its Task Group T and the lead's place M (src/task-groups.js), its key K (src/server/automation-engine.js, value in the vault), and
 * the grant of K to M. Each is handed to its store's writer and lands a moment later, the disk may refuse one and take the next, and what a key or a grant gave is taken back then. So
 * THE ORDER IS THE DISK'S, AND THE RIGHT COMES LAST: (1) T and M, M marked as being made, awaited on disk · (2) K, whose record names T, awaited · (3) M names K, and the lead is in M,
 * awaited · (4) the grant, awaited · (5) the mark goes, awaited, and only then the press is answered.
 * A step that fails takes back what stands (`takeBack`, which the delete is too); a team's end waits for the grants' rows it takes away itself and for no other, so a grant that could not be written holds nothing of it up. A team that is not whole, in its making or in its end, carries the mark: no door but the delete
 * takes it, its key does nothing, and the next start's `look` takes the whole of it away. So a press nobody was told of made nothing, and the second one makes one team with one
 * key. The look revokes a team's key too that was never given whole (a renewal cut short): its team is not there, does not name it, or never got it. Nothing is guessed while a
 * store is held unread: the look is asked again until both have been read (src/server/team-wiring.js).
 * ONE ACT AT A TIME: two presses at once are done one after the other, each over what the first left.
 * Who may press is the route's (src/routes/teams.js: a person). A conversation leads one team, and no worker of a team leads one: asked before anything is made.
 */
const P = require('../team-plan.js');
const { planRowOf } = require('../team-line.js');
const { LIMITS_SPARE } = require('../automation-keys.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const NAME_MAX = 54;   // a key's name has 60 letters (src/automation-keys.js NAME_MAX), and room for a number behind it
/** a refusal thrown through the steps of one act, answered by its own name */
const stop = (r) => Object.assign(new Error(r.why || r.code), { refusal: r });
const must = (r) => { if (!r || !r.ok) throw stop(r || no('failed', 'no answer')); return r; };
/** a failure by its code, for the journal */
const codeOf = (e) => (e && ((e.refusal && e.refusal.code) || e.code)) || 'an error';
const said = (e) => (e && e.refusal) || (e && e.code ? no(e.code, e.message) : no('failed', String((e && e.message) || e).slice(0, 200)));

/**
 * @param {object} o
 * @param {() => object|null} o.tasks       the Task Group store
 * @param {object} o.engine                 the automation keys' engine: mintLanded, editLanded, grantLanded (each answers behind the disk), revoke, workerOf, keysFor, teamKeys
 * @param {(agent: string, folder: string) => Promise<object>} o.lineOf   src/server/team-line-read.js
 * @param {(sessionKey: string) => object|null} o.liveOf   a conversation that runs here → { backend, mode, elsewhere, caller } (`caller`: as a key's use would see it)
 * @param {() => string[]} o.agents         the agents this hub can start
 * @param {(agent: string) => {caps: object, words: boolean, account: string|null, model: string|null}} o.agentOf   its row, and what an opening that names no account and no model uses
 */
function create({ tasks, engine, lineOf, liveOf = () => null, agents = () => [], agentOf = () => ({ caps: {}, words: false }), log = () => { } } = {}) {
  let tail = Promise.resolve();
  const one = (fn) => { const p = tail.then(fn).catch(said); tail = p; return p; };
  /** the store, or the act stops by the hold's own name */
  const store = (act) => { const tk = typeof tasks === 'function' ? tasks() : null; if (!tk) throw stop(no('not_ready', 'the server is still starting: try again in a moment')); if (tk.isHeldUnread()) throw stop(no('TASK_GROUPS_UNREAD', tk.unreadRefusal(act))); return tk; };
  const placeOf = (tk, team) => { const m = tk.leadPlaceOf(String(team || '')); if (!m) throw stop(no('team_none', 'that Task Group is no team')); return m; };
  /** …of a team that is whole: what is said to one that is not would be gone with it at the next start */
  const wholeOf = (tk, team) => { const m = placeOf(tk, team); if (tk.teamOf(m).making) throw stop(no('team_unfinished', 'that team is not whole: its making or its end was cut short. It holds no right and can only be deleted; the next start of VibeSpace does it by itself')); return m; };
  const onDisk = async (tk) => { if (!(await tk.persisted())) throw stop(no('not_on_disk', 'the Task Groups could not be written to disk, so no team was made: try again once the disk takes writes')); };
  /** the live keys of teams, or the act stops by the hold's own name: «no key» of a list nobody could read would leave a right standing */
  const teamKeys = () => { const ks = engine.teamKeys(), held = engine.held(); if (held) throw stop(no(held.code, held.why)); return ks; };
  const keyOfTeam = (team) => teamKeys().find((k) => k.team === team) || null;
  /** …and is it whole: its place names it, and has it */
  const given = (tk, M, k) => !!k && tk.teamOf(M).key === k.id && k.holders.includes(`group:${M}`);
  const vaultOpen = () => { const s = engine.list().state; if (s !== 'unlocked') throw stop(no(s === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked', 'the team\'s key is kept in the vault: open it first, and press again')); };
  const removed = (go) => new Promise((done, fail) => { go((err) => (err ? fail(err) : done())); });
  const isWorker = (key) => engine.workerOf(key);

  /** WHAT A TEAM OF THESE PICKS WOULD BE, nothing written: what the page draws, and what the press is held against. `lead`: who will lead (a page that has none yet leaves it out) */
  async function plan({ lead = null, team = null, ...raw } = {}) {
    const p = P.picksOf(raw, { known: agents() }); if (!p.ok) return p;
    if (team && p.picks.running === undefined) { const k = keyOfTeam(team); if (k) p.picks.running = k.limits.running; }   // (how many may run at a time stands until it is said: the plan names it, as the key keeps it)
    const lines = await P.linesOf(p.picks, lineOf), key = P.keyOf(p.picks, (list) => list.map(agentOf)); if (!key.ok) return key;
    const s = lead ? liveOf(lead) : null, holds = (caller) => engine.keysFor(caller).filter((k) => !k.team).map((k) => ({ id: k.id, name: k.name })), of = team ? store('a team').grantGroupsOf([team]) : { ids: [], inherited: [] };
    return { ok: true, vault: engine.list().state, key: { scopes: key.scopes, reach: key.reach, limits: key.limits }, lines, ticked: s ? P.comesTicked(s.backend, lines) : null,
      // what else they hold is outside this team's limits, and goes on when the lead is taken back: the page says it by name
      alsoHolds: { lead: s && s.caller && s.caller.conversationId ? holds(s.caller) : [], workers: holds({ conversationId: 'a-worker', groups: of.ids, inherited: of.inherited }) } };
  }
  /** the plan of a press: every line as the page drew it, or nothing is done */
  async function confirmed(raw) { vaultOpen(); const p = must(await plan(raw)), moved = P.unconfirmed(p.lines, raw.lines); if (moved) throw stop({ ...moved, plan: p }); return { ...p.key, plan: p.lines.map(planRowOf) }; }
  /** the conversation a person says shall lead → its name on the list, or a refusal: it hears nothing, leads another team, or is a worker of one */
  function leader(tk, key, team = null) {
    const k = typeof key === 'string' ? key : '', s = k ? liveOf(k) : null, a = s ? agentOf(s.backend) : { caps: {}, words: false }, why = P.noLead(s, a.caps, a.words);
    if (why) throw stop(no('cannot_lead', `that conversation can not lead: ${why}`));
    teamKeys();   // (while the keys are not read nobody can say whose worker it is: refused by the hold's name. The take-back asks nothing here)
    const other = tk.teamsLedBy(k).find((t) => t !== team), of = isWorker(k);
    if (other) throw stop(no('leads_already', 'that conversation already leads a team: a conversation leads one team at most', { team: other }));
    if (of) throw stop(no('is_worker', 'that conversation is a worker of a team: take it out of the team\'s group first, then it can lead one', { team: of }));
    return k;
  }
  /** a name no live key has: the title, and a number behind it where that is taken */
  function freeName(title) {
    const had = new Set((engine.list().keys || []).filter((k) => !k.revokedAt).map((k) => k.name)), base = `Team ${String(title).replace(/\s+/g, ' ').trim()}`.slice(0, NAME_MAX);
    let n = base; for (let i = 2; had.has(n); i++) n = `${base} ${i}`; return n;
  }
  /** (2) to (4): the key of a team whose place stands. `led`: who leads from now on, null where that stays as it is */
  async function giveKey(tk, { team, M, title, held, led = null, by }) {
    const K = must(await engine.mintLanded({ name: freeName(title), scopes: held.scopes, limits: held.limits, plan: held.plan, team, by })).key.id;   // (on the disk before its place names it: one the disk refused is gone with its value by now)
    tk.setTeamKey(M, K); if (led) tk.setLead(M, led, { isWorker });
    await onDisk(tk);
    must(await engine.grantLanded(K, [`group:${M}`], { by, reach: held.reach, door: 'team' }));   // (on the disk before the mark goes: one that did not land is none, and the team is not made)
    return K;
  }
  /** A TEAM IS TAKEN AWAY, THE RIGHT FIRST: its key with the grants, who leads, its own Task Group, and the lead's place last, which bears the mark until then. Each step is done over what
   *  stands, so it may begin anywhere; one that fails ends it, and what is left holds no right and is found by the next press or the next start. The conversations and their files stay.
   *  `whole`: a team that stands; when its key cannot be revoked nothing of it moves. One that never came to stand (`whole` false) loses its lead and its name for the key all the same */
  async function takeBack(tk, { team, whole = true, by }) {
    const M = tk.leadPlaceOf(team), nobody = () => { if (M) { tk.placeMade(M, false); tk.setLead(M, null); tk.setTeamKey(M, null); } };
    if (!whole) nobody();
    for (const k of teamKeys()) if (k.team === team) must(engine.revoke(k.id, { by }));
    nobody();
    if (has(tk, team)) await removed((answer) => tk.remove(team, { answer, team: true }));
    if (M) await removed((answer) => tk.dropLeadPlace(M, { answer }));
  }
  const has = (tk, id) => { try { return tk.get(id); } catch { return null; } };

  /** A TEAM IN ONE ACT: { title, objective, words (what the lead is told), lead, folders, agents, accounts, models, lines (as the page drew them) } → { ok, team, place, key } | a refusal, and then nothing of it stands */
  const make = (raw = {}, { by = 'user' } = {}) => one(async () => {
    const tk = store('a new team'), title = String(raw.title || '').trim(); if (!title) return no('bad_args', 'a team needs a title');
    const led = leader(tk, raw.lead), held = await confirmed(raw);
    const T = tk.create({ title, objective: typeof raw.objective === 'string' ? raw.objective : '' }).id;
    try {
      const M = tk.makeLeadPlace(T, { making: true }).id; if (raw.words) tk.setLeadWords(M, raw.words);
      await onDisk(tk);
      const K = await giveKey(tk, { team: T, M, title, held, led, by });
      tk.placeMade(M); await onDisk(tk);
      return { ok: true, team: T, place: M, key: K, lead: tk.leadOf(T) };
    } catch (e) {
      try { await takeBack(tk, { team: T, whole: false, by }); } catch (e2) {
        const why = codeOf(e), then = codeOf(e2);
        log(`the team ${T} was not made (${why}) and could not be taken back whole (${then}): what is left of it holds no right, and the next start looks again`);
        const { grantHalf, ...r } = said(e);   // (`grantHalf` says of the key alone that it is as it was before, in the person's language: here something does stand)
        throw stop({ ...r, team: T, why: `${grantHalf ? 'the team was not made: the storage did not write its key (it is slow or failing)' : r.why}. And what stood of it already could not be taken back (${then}): nobody leads it and it holds no right. Delete it, or the next start of VibeSpace does` });
      }
      throw e;
    }
  });
  /** THE KEY OF A TEAM THAT STANDS: confirmed anew (its lines, its limits), or made where the team has none. The workers of the former key are the team's still (automation-engine workerOf) */
  const renew = (team, raw = {}, { by = 'user' } = {}) => one(async () => {
    const tk = store('a team\'s key'), M = wholeOf(tk, team), was = keyOfTeam(team), held = await confirmed({ ...raw, team });
    if (raw.base != null && !given(tk, M, was)) return no('key_revoked', 'the key this page read is not the team\'s any more (it was revoked, or taken back), so nothing was made: read the team again and confirm there');   // row B-acf4: a page that read a key confirms that one, and makes none anew
    if (given(tk, M, was)) { const r = must(await engine.editLanded(was.id, { limits: { ...LIMITS_SPARE, ...held.limits }, plan: held.plan }, { by, door: 'team', base: raw.base })); return { ok: true, team, key: r.key.id, renewed: false }; }
    if (was) must(engine.revoke(was.id, { by }));   // (one that was never given whole)
    try { return { ok: true, team, key: await giveKey(tk, { team, M, title: tk.get(team).title, held, by }), renewed: true }; }
    catch (e) { for (const k of engine.teamKeys()) if (k.team === team) engine.revoke(k.id, { by }); tk.setTeamKey(M, null); throw e; }
  });
  /** WHO LEADS (`key` null: nobody, the take-back; `out`: and the former lead leaves the team's group). The key stays the team's: the next lead has every worker of the last one */
  const lead = (team, key, { out = false } = {}) => one(async () => {
    const tk = store('who leads a team'), M = wholeOf(tk, team), next = key === null ? null : leader(tk, key, team), r = tk.setLead(M, next, { isWorker });
    if (out && r.was && r.was !== next) tk.unbind(team, r.was, { by: 'person' });
    return { ok: true, team, ...r, ...((await tk.persisted()) ? {} : { notOnDisk: true }) };   // (taken back in memory at once; not on disk ⇒ said: a restart now would bring the former lead back)
  });
  /** what whoever leads is told */
  const words = (team, text) => one(async () => { const tk = store('what a team\'s lead is told'); tk.setLeadWords(wholeOf(tk, team), text); return { ok: true, team, ...((await tk.persisted()) ? {} : { notOnDisk: true }) }; });
  /** THE TEAM GOES: its key and grants, the lead's place, its Task Group. `ok` names what went */
  const drop = (team, { by = 'user' } = {}) => one(async () => {
    const tk = store('deleting a team'), was = stateOf(tk, team);
    try { await takeBack(tk, { team, by }); } catch (e) {
      const r = said(e); if (tk.isHeldUnread()) throw stop({ ...r, why: `${r.why}. Whether anything of the team went before that is told once the Task Groups are read again: look at it then, and delete it again` });
      const M = tk.leadPlaceOf(team); if (!M || !tk.teamOf(M).making) throw e;   // (nothing of it moved)
      throw stop({ ...r, why: `${r.why}. The team is half deleted: nobody leads it and it holds no right. Delete it again, or the next start of VibeSpace does` });
    }
    return { ok: true, was, ...((await tk.persisted()) ? {} : { notOnDisk: true }) };
  });
  /** the parts of a team, by name: what a page draws and what a delete's confirm says */
  function stateOf(tk, team) {
    const M = placeOf(tk, team), t = has(tk, team) || { ...tk.get(M), id: team, sessions: [] }, k = keyOfTeam(team);   // (its own group may be gone already, where its end was cut short)
    return { team: t.id, title: t.title, archived: !!t.archived, ...(tk.teamOf(M).making ? { unfinished: true } : {}), place: M, lead: tk.leadOf(team), words: tk.get(M).objective || '', key: given(tk, M, k) ? { id: k.id, name: k.name, limits: k.limits, lines: k.plan, stamp: k.stamp } : null,   // stamp (row B-acf4): a confirm of the page hands it back as `base`
      workers: (t.sessions || []).filter((s) => isWorker(s) === team) };
  }
  const state = (team) => { try { return { ok: true, ...stateOf(store('a team'), String(team || '')) }; } catch (e) { return said(e); } };

  /** THE START'S LOOK, once both stores are read: a team whose making was cut short goes whole, and a live key that was never given whole is revoked, each with one line in the journal
   *  → how many | null: a store is held, nothing is judged */
  const look = () => one(async () => {
    const tk = typeof tasks === 'function' ? tasks() : null; if (!tk || tk.isHeldUnread()) return null;
    engine.teamKeys(); if (engine.held()) return null;
    let n = 0;
    for (const team of tk.teamsInMaking()) {
      let left = null; try { await takeBack(tk, { team, whole: false, by: 'start' }); n++; } catch (e) { left = codeOf(e); }
      log(`the team ${team} was being made or deleted when VibeSpace stopped: ${left ? `what is left of it holds no right, and could not be taken away whole (${left}); it is looked at again at the next start` : 'what was left of it is taken away'}`);
    }
    for (const k of engine.teamKeys()) {
      const M = tk.leadPlaceOf(k.team), why = !has(tk, k.team) || !M ? 'its team is not there' : !given(tk, M, k) ? 'it was never given whole' : null;
      if (!why) continue;
      const r = engine.revoke(k.id, { by: 'start' }); if (r.ok) n++;
      log(`the key ${k.id} of the team ${k.team}: ${why}, so it is ${r.ok ? 'revoked' : `not in use (${r.code})`}`);
    }
    return n;
  });
  return { plan: (raw) => plan(raw).catch(said), make, renew, lead, words, drop, state, look };
}
module.exports = { create };
