'use strict';
/**
 * A PERSON OPENS A CONVERSATION WITH A PRESS ON A PAGE, and no window of theirs creates it: the page of a team (src/server/team-acts.js openByYou, behind `POST /api/teams/:id/open`, whose door has judged that it is the person's) — ORCH.
 *   NO TURN IS BEGUN BY IT: a create starts a program that waits, and what it shall do is typed in its chat by the same press, as the person's words. So the gate of spending is not asked here, as it is not for the New session form; an opening that nobody pressed is src/server/conversation-ops.js openConversation, which asks it.
 *   IT IS THEIR ACT: the create is told `human:…`, so what it asks about a folder, an account and a machine it asks as of them.
 */
const SPEC = require('../conversation-spec.js');

/** `createHeadless`, `tables`: lent by conversation-ops.js · `actBy`: 'human:…' → what its create answered */
async function open({ createHeadless, tables, ready }, spec, actBy, { birthBy = null, modeNamed = true, pick = null, judgedOn = null } = {}) {
  const b = SPEC.byVerdict({ kind: 'human', actBy }); if (!b.ok || !b.by.actBy) return { ok: false, code: 'bad_by', why: 'nobody says whose press this is: nothing was opened' };
  const v = SPEC.openSpecVerdict(spec, tables); if (!v.ok) return v; if (!ready()) return { ok: false, code: 'not_ready', why: 'the server has not wired its create path yet' };
  const r = await createHeadless(v.spec, b.by, birthBy, { modeNamed, pick, judgedOn });
  if (r.ok) console.log(`[team] opened ${r.sessionId} ${v.spec.mode}/${v.spec.backend} by the person's press`); return r;
}
module.exports = { open };
