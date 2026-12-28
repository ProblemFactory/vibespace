'use strict';
/** THE HUB'S HALF OF A READY-MADE TEAM (row B-5418): what src/server/team-act.js and src/server/team-line-read.js are handed by a running hub, and the doors (src/routes/teams.js). */
const { capsOf } = require('../backend-caps.js');

/** the reader of a worker's line: the hub's file pool, and what the check of Codex's sandbox answered (src/server/cli-env.js; right after a start it is waited for) */
function linesOver({ app, adapterRegistry }) {
  const codex = () => { const ad = adapterRegistry && adapterRegistry.get('codex'); return (ad && ad.config) || {}; };
  return require('./team-line-read.js').create({
    call: (op, p, o) => { const sf = app.locals && app.locals.safeFs; if (!sf) throw Object.assign(new Error('the file pool is not up'), { code: 'safefs_down' }); return sf.call(op, p, o); },
    sandbox: async () => { await codex().codexSandboxAsked; const a = codex().codexSandboxAnswer; return a === undefined ? null : a; },
  });
}

/** the acts, their doors, and the start's look (`first(fn)`: once the member lists are read whole and this start's migrations have landed; a look that met another list held unread is asked
 *  again, on the stores' own ladder: what a hub that ended left half made must not wait for one more start) */
function mount({ app, getTasks, engine, lines, activeSessions, sessionStatusKey, groupsRead, defaultsOf, first, who, log = (m) => console.log(`[teams] ${m}`), after = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); } }) {
  const H = require('../harnesses');
  /** a conversation that runs here, by the name the Task Groups know it by */
  const liveOf = (key) => {
    const { addressableId, memberNameOf } = require('../claude-lock-capture.js');
    for (const [id, s] of activeSessions) {
      if (!s || s.isTmuxView || (memberNameOf(s, id, sessionStatusKey) !== key && `webui:${id}` !== key)) continue;   // (a fork that waits for its first message shows its source's id and is not it)
      const cid = addressableId(s), g = groupsRead(s, id);
      return { backend: s.backend || 'claude', mode: s.mode === 'chat' ? 'chat' : 'terminal', ...(s.form ? { form: s.form } : {}), elsewhere: !!s.host, caller: cid ? { conversationId: cid, groups: g.ids, inherited: g.inherited || [], groupsUnreadable: g.unreadable } : null };
    }
    return null;
  };
  const agentOf = (agent) => { const h = H.harnessOf(agent), d = defaultsOf(agent) || {}; return { caps: capsOf(agent), words: !!(h && h.inject), account: d.accountId || null, model: d.model || null }; };
  const teams = require('./team-act.js').create({ tasks: getTasks, engine, lineOf: lines.lineOf, liveOf, agents: () => H.chatHarnessIds(), agentOf, log });
  require('../routes/teams.js').registerTeamRoutes(app, { teams, who });
  const look = async (tries = 0) => {
    const n = await teams.look(); if (typeof n === 'number') return n;   // (null: a list is held; a refusal: the look itself failed. Both are asked again)
    if (!tries) log('the look for teams that were not made or deleted whole waits: a list it needs cannot be read yet');
    after(() => look(tries + 1), require('../store-read.js').retryDelay(tries + 1)); return null;
  };
  first(() => look());
  return teams;
}
module.exports = { linesOver, mount };
