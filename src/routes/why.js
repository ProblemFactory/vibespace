'use strict';
/**
 * WHERE A RIGHT COMES FROM: the two doors of the one question (src/server/why.js).
 *   POST /api/why        { key, webuiId?, thing }   the person's page alone (THE person verdict): any bearer is refused `human_only`. For the box beside each value; nothing draws it yet
 *   POST /api/agent/why  { thing, of? }             a live conversation, by its own token: about itself, or a member whose rights it may see. A background job's token is refused (`session_only`), for a job has no rights of its own to ask about; an outside key has no conversation here (`unauthorized`)
 *   GET /api/why/record                            one line of ⚙ Diagnostics: how large the record is, how many lines since this start name nobody, and whether its roll is due; the owner's page alone
 * `thing`: as `vibespace-team show --use` names one, `mode`, or `group:<id>`. Nothing is changed by either. WHO ASKS IS THE TOKEN'S CONVERSATION, never a word of the body, and a field that is not known is refused by its name.
 */
const { agentTokenOf } = require('../window-standing.js');
const { pressBearer } = require('../write-origin.js');

const STATUS = Object.freeze({ unauthorized: 401, session_only: 403, human_only: 403, cross_site: 403, no_right: 403, bad_args: 400, what_missing: 400, member_missing: 400, no_such_thing: 404, no_member: 404, no_team: 409, what_unclear: 409, member_unclear: 409, member_starting: 409, TASK_GROUPS_UNREAD: 503, vault_locked: 503, not_ready: 503, failed: 500 });
const TEXT_MAX = 1000, TAKES = Object.freeze({ person: ['key', 'webuiId', 'thing'], agent: ['thing', 'of'] });

/** a body as it is taken → { ok, args } | a refusal */
function argsOf(takes, body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {}, args = {};
  for (const [k, v] of Object.entries(b)) { if (k === 'token') continue; if (!takes.includes(k)) return { ok: false, code: 'bad_args', why: `there is no "${k.slice(0, 40)}" here (it takes ${takes.join(', ')})` }; if (v === null) continue; if (typeof v !== 'string' || v.length > TEXT_MAX) return { ok: false, code: 'bad_args', why: `${k} is text of at most ${TEXT_MAX} characters` }; args[k] = v; }
  return { ok: true, args };
}

/**
 * @param {object} o
 * @param {() => object|null} o.why   src/server/why.js (null while the hub starts)
 * @param {(token: string) => object|null} o.callerOf   a conversation's token → who it is, read now
 * @param {(req: object) => object} o.personVerdict     src/routes/vault.js
 */
function registerWhyRoutes(app, { why, callerOf, personVerdict, log = (l) => console.warn(l) }) {
  const door = (ask) => async (req, res) => {
    res.set('Cache-Control', 'no-store'); let r = null;
    try { r = await ask(req); } catch (e) { log(`[why] it could not be told where a right comes from (${String((e && e.code) || 'an error')})`); }
    if (r && r.ok) return res.json(r); const code = (r && r.code) || 'failed';
    res.status(STATUS[code] || 409).json({ ok: false, code, error: (r && (r.why || r.error)) || 'the server could not tell that: ask again in a moment', ...(r && r.dark ? { dark: r.dark } : {}) });
  };
  const now = () => why() || { whyPerson: async () => START, whyAgent: async () => START }, START = { ok: false, code: 'not_ready', why: 'the server is still starting: ask again in a moment' };
  app.post('/api/why', door(async (req) => {
    const pv = personVerdict(req); if (!pv.ok) return { ok: false, code: pv.code, why: pv.code === 'human_only' ? 'this door is the person\'s page; an agent asks with vibespace-why' : 'this answers this instance\'s own page only' };
    const a = argsOf(TAKES.person, req.body); return a.ok ? now().whyPerson(a.args) : a;
  }));
  app.post('/api/agent/why', door(async (req) => {
    const token = agentTokenOf(req, { body: false }); if (token.startsWith('jbt_')) return { ok: false, code: 'session_only', why: 'only a conversation asks where its rights come from, and a background job has none of its own: the conversation that owns it asks' };
    const caller = token.startsWith('vsst_') ? callerOf(token) : null; if (!caller) return { ok: false, code: 'unauthorized', why: 'missing or unknown session token' };
    const a = argsOf(TAKES.agent, req.body); return a.ok ? now().whyAgent(a.args, caller) : a;
  }));
}
/** ⚙ Diagnostics' one line of that record: its size, and how many lines since this start name nobody. The owner's page alone */
function registerRecordRoute(app, { book }) {
  app.get('/api/why/record', async (req, res) => { res.set('Cache-Control', 'no-store'); if (pressBearer(req.headers)) return res.status(403).json({ error: 'the owner\'s diagnostics, not an agent\'s door', code: 'agent_forbidden' }); let r = null; try { r = await book().report(); } catch { r = null; } res.json({ record: r }); });
}
module.exports = { registerWhyRoutes, registerRecordRoute, argsOf, STATUS, TAKES };
