'use strict';
/**
 * THE AGENT'S DOOR OF ITS TEAM (row B-5418, 主开发 r18278, lane bl-design): POST /api/agent/team/:verb, the body = what the verb takes. The command is data/bin/vibespace-team, the acts and every judgement of
 * them src/server/team-acts.js; the person's own doors are src/routes/teams.js.
 *   WHO ASKS IS THE TOKEN'S CONVERSATION, never anything the body says.
 *   A BACKGROUND JOB ACTS FOR NOBODY HERE, but for one thing (the owner, 2026-12-31: a job that was set for an hour tells the person by then): it may `report` to the user alone, for the conversation that started it and with that one's right, and only while it runs. What a job left behind has its token still, and says
 *   nothing with it. The record names the job.
 *   WHAT A VERB DOES NOT KNOW IS REFUSED BY ITS NAME, nothing done: a word that is dropped in silence would open a member that is not the one asked for.
 * Every refusal carries its code, and `error` in words; a refusal about a part of what was asked names in `did` what stands.
 */
const { agentTokenOf } = require('../window-standing.js');   // the one reader of the token a window's agent hands

/** what each verb takes: a text, one as long as a message may be, a yes or a no, or a list of files */
const TAKES = Object.freeze({
  show: Object.freeze({ member: 'text' }),
  label: Object.freeze({ act: 'text', label: 'text', name: 'text', for: 'text', under: 'text', lead: 'text', into: 'text', why: 'text' }),
  move: Object.freeze({ members: 'names', to: 'text', why: 'text' }),
  say: Object.freeze({ to: 'text', text: 'message', wake: 'yes' }),
  note: Object.freeze({ text: 'text', done: 'text' }),
  who: Object.freeze({ on: 'text' }),
  'take-in': Object.freeze({ conversation: 'text', label: 'text', why: 'text' }),
  open: Object.freeze({ task: 'text', name: 'text', for: 'text', label: 'text', cwd: 'text', agent: 'text', model: 'text', effort: 'text', mode: 'text', account: 'text' }),
  set: Object.freeze({ label: 'text', team: 'yes', models: 'text', below: 'text', many: 'text', day: 'text', why: 'text', member: 'text', for: 'text', name: 'text', model: 'text', effort: 'text', mode: 'text', context: 'text' }),
  stop: Object.freeze({ member: 'text', turn: 'yes', force: 'yes', why: 'text' }),
  hold: Object.freeze({ member: 'text', until: 'text', why: 'text' }),
  resume: Object.freeze({ member: 'text', why: 'text' }),
  archive: Object.freeze({ member: 'text', force: 'yes', 'with-questions': 'yes', why: 'text' }),
  report: Object.freeze({ to: 'text', text: 'message', files: 'files' }),
  answer: Object.freeze({ question: 'text', text: 'message', 'no-wake': 'yes' }),
  pass: Object.freeze({ question: 'text', text: 'message' }),
  allow: Object.freeze({ question: 'text' }),
  deny: Object.freeze({ question: 'text', text: 'message' }),
  history: Object.freeze({ room: 'text', before: 'text', limit: 'text' }),
  uses: Object.freeze({ member: 'text' }),
  task: Object.freeze({ act: 'text', tasks: 'text', to: 'text', text: 'message', why: 'text', till: 'text', row: 'text', wake: 'yes' }),
  'hand-in': Object.freeze({ tasks: 'text', text: 'message' }),
  why: Object.freeze({ tasks: 'text' }),
  room: Object.freeze({}),
  spent: Object.freeze({ member: 'text', since: 'text', by: 'text', turns: 'yes', limit: 'text' }),
  give: Object.freeze({ member: 'text', what: 'text', sharing: 'yes', over: 'text', pass: 'yes', why: 'text' }),
  take: Object.freeze({ member: 'text', what: 'text', not: 'yes', 'no-sharing': 'yes', over: 'text', pass: 'yes', why: 'text' }),
});
const TEXT_MAX = 4096, MESSAGE_MAX = 16 * 1024, FILES_MAX = 10;
const STATUS = Object.freeze({ unauthorized: 401, session_only: 403, job_ended: 409, too_often: 429, no_verb: 404, bad_args: 400, name_missing: 400, bad_cwd: 400, for_missing: 400, for_too_long: 400, member_missing: 400, nothing_to_set: 400, what_missing: 400, over_missing: 400, no_such_right: 400, why_missing: 400, why_too_long: 400, bad_until: 400, bad_since: 400, no_member: 404, no_question: 404, no_room: 404, no_such_thing: 404, no_task: 404, no_label: 404, no_note: 404, no_such_conversation: 404, person_asked: 409, label_missing: 400, beyond: 403, nothing_set: 409, set_already: 409, none_below: 403, name_too_long: 400, no_row: 404, task_missing: 400, text_missing: 400, text_too_long: 400, nothing_to_take: 404, no_such_row: 404, row_unclear: 409, TASK_GROUPS_UNREAD: 503, account_unread: 503, not_ready: 503, store_blocked: 503, not_found: 404, bad_request: 400, failed: 500 });

/** a body as its verb takes it → { ok, args } | a refusal. One that is null is one that was not said */
function argsOf(verb, body) {
  const takes = TAKES[verb], args = {}, no = (why) => ({ ok: false, code: 'bad_args', why: `${why}: nothing was done` });
  for (const [k, v] of Object.entries(body)) {
    if (!Object.hasOwn(takes, k)) return no(`${verb} takes no "${k.slice(0, 40)}" (it takes ${Object.keys(takes).join(', ')})`);
    if (v === null) continue;
    if (takes[k] === 'files') { if (!Array.isArray(v) || v.length > FILES_MAX || !v.every((f) => typeof f === 'string' && /^\/[^\0\r\n]{1,1000}$/.test(f))) return no(`${k} are at most ${FILES_MAX} files, each by its whole path`); args[k] = v; continue; }
    if (takes[k] === 'names') { if (!Array.isArray(v) || !v.length || v.length > 50 || !v.every((x) => typeof x === 'string' && x && x.length <= 300)) return no(`${k} are at most 50 members, each by its name or id`); args[k] = v; continue; }
    if (typeof v !== (takes[k] === 'yes' ? 'boolean' : 'string')) return no(`${k} is ${takes[k] === 'yes' ? 'true or false' : 'text'}`);
    const most = takes[k] === 'message' ? MESSAGE_MAX : TEXT_MAX; if (typeof v === 'string' && v.length > most) return no(`${k} is at most ${most} characters${most === MESSAGE_MAX ? '; what is longer goes into a file (--file)' : ''}`);
    args[k] = v;
  }
  return { ok: true, args };
}

/**
 * @param {object} o
 * @param {object} o.acts        src/server/team-acts.js
 * @param {(token: string) => object|null} o.callerOf   a conversation's token → who it is, read now
 * @param {(token: string) => object} o.jobOf   a job's token → { ok, caller, job: its id }, for the conversation that started it, while it runs | a refusal
 * @param {() => string[]} o.programs   the agent programs that VibeSpace can open in a chat here: `show` says what the person allows of each
 */
function registerTeamAgentRoutes(app, { acts, callerOf, jobOf = () => ({ ok: false, code: 'not_ready', why: 'the jobs are not read yet: nothing was done, ask again in a moment' }), programs = () => [] }) {
  app.post('/api/agent/team/:verb', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const verb = String((req.params && req.params.verb) || ''), token = agentTokenOf(req, { body: false });
    const act = async () => {
      const isJob = token.startsWith('jbt_'), body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}; if (isJob && !(verb === 'report' && String(body.to || '').trim() === 'user')) return { ok: false, code: 'session_only', why: 'only a conversation acts in a team. A background job may say something to the user (vibespace-team report user "…"), and nothing else: nothing was done' };
      const j = isJob ? jobOf(token) : null; if (j && !j.ok) return j; const caller = j ? { ...j.caller, job: j.job } : token.startsWith('vsst_') ? callerOf(token) : null; if (!caller) return { ok: false, code: 'unauthorized', why: 'missing or unknown session token' };
      if (!Object.hasOwn(TAKES, verb)) return { ok: false, code: 'no_verb', why: `there is no "${verb.slice(0, 40)}": ${Object.keys(TAKES).join(', ')}` };
      const a = argsOf(verb, body); if (!a.ok) return a;
      return verb === 'show' ? acts.show(a.args, caller, { agents: programs() }) : acts[verb](a.args, caller);
    };
    let r = null; try { r = await act(); } catch (e) { console.warn(`[team] ${verb.slice(0, 40)} of an agent failed (${(e && (e.code || (e.constructor && e.constructor.name))) || 'an error'})`); }
    if (r && r.ok) { const { noticeName, ...done } = r; return res.json(done); }
    const code = (r && r.code) || 'failed';
    const { noticeName, ...told } = r || {};   // (the name of whoever it was about, as the hub keeps it for a notice of the person's: no agent is told it raw)
    res.status(STATUS[code] || 409).json({ ...told, ok: false, code, error: (r && r.why) || 'the server could not do that, and it is not known how far it came: look with vibespace-team show' });
  });
}
module.exports = { registerTeamAgentRoutes, TAKES, argsOf, STATUS };
