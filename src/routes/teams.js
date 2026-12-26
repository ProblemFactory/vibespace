'use strict';
/**
 * THE DOORS OF A READY-MADE TEAM (row B-5418; src/server/team-act.js does it, docs/kb-api.md «Teams» tells it). Making a team gives a right: a conversation may open and end others
 * by itself. So every door here is THE PERSON'S, on this instance's own page (src/routes/vault.js personVerdict): a bearer of any kind is refused by name, nothing done.
 *   POST   /api/teams/plan        { folders, agents, accounts?, models?, lead?, team? } → what such a team's key would hold, and the line of each agent and folder. Nothing is written
 *   POST   /api/teams             { title, objective?, words?, lead, folders, agents, accounts?, models?, lines } → { ok, team, place, key, lead }. `lines`: the plan's, as the page drew them
 *   GET    /api/teams/:id         the team's parts by name: who leads, its key with limits, lines and its `stamp`, its workers
 *   POST   /api/teams/:id/key     { folders, agents, accounts?, models?, lines, base? } → its key confirmed anew, or made where it has none. `base`: the `stamp` of the key the page read;
 *                                 another one stands = `list_changed`, none said and it would give = `base_needed`, that key revoked since = `key_revoked` (row B-acf4)
 *   POST   /api/teams/:id/lead    { lead: '<session key>' | null, out? } → who leads; null = nobody, and `out` = the former lead leaves the team's group too
 *   POST   /api/teams/:id/words   { words } → what whoever leads is told
 *   DELETE /api/teams/:id         its key, the lead's place and its Task Group go; the conversations and the files stay
 * Every refusal carries its code, and `error` in words.
 */
const { personVerdict } = require('./vault.js');
const { STATUS: OF_KEYS } = require('./automation.js');
const { TEAM_REFUSALS } = require('../task-groups.js');

const STATUS = Object.freeze({ ...OF_KEYS, ...Object.fromEntries(Object.keys(TEAM_REFUSALS).map((c) => [c, OF_KEYS[c] || 409])), team_none: 404, not_found: 404, cannot_lead: 409, plan_unseen: 409, team_unfinished: 409, not_on_disk: 503, not_written: 503 });

function registerTeamRoutes(app, { teams, who = () => null }) {
  const byOf = (req) => { try { const h = who(req); return h ? `user:${String(h).slice(0, 24)}` : 'user'; } catch { return 'user'; } };
  const person = (act) => async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const v = personVerdict(req);
    if (!v.ok) return res.status(403).json({ ok: false, code: v.code, error: 'only the person makes, changes or ends a team, on this instance\'s own page' });
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    let r = null; try { r = await act(String((req.params && req.params.id) || ''), body, { by: byOf(req) }); } catch (e) { r = { ok: false, code: 'failed', why: (e && e.code) || 'an error' }; }
    if (r && r.ok) return res.json(r);
    const code = (r && r.code) || 'failed';
    res.status(STATUS[code] || (code === 'failed' ? 500 : 409)).json({ ...r, ok: false, code, error: (r && r.why) || require('../list-stamp.js').WORDS[code] || code });
  };
  app.post('/api/teams/plan', person((_, b) => teams.plan(b)));
  app.post('/api/teams', person((_, b, o) => teams.make(b, o)));
  app.get('/api/teams/:id', person((id) => teams.state(id)));
  app.post('/api/teams/:id/key', person((id, b, o) => teams.renew(id, b, o)));
  app.post('/api/teams/:id/lead', person((id, b) => (b.lead === null || typeof b.lead === 'string' ? teams.lead(id, b.lead, { out: b.out === true }) : { ok: false, code: 'bad_args', why: 'say who leads, or null for nobody' })));
  app.post('/api/teams/:id/words', person((id, b) => (typeof b.words === 'string' ? teams.words(id, b.words) : { ok: false, code: 'bad_args', why: 'say what the lead is told' })));
  app.delete('/api/teams/:id', person((id, _, o) => teams.drop(id, o)));
}
module.exports = { registerTeamRoutes, STATUS };
