'use strict';
// WHAT A READY-MADE TEAM'S KEY WILL HOLD, SAID BEFORE IT IS GIVEN (row B-5418 M4 and the verbs of K; 主开发 r16006 / r16113, lane bl-design). PURE.
//
// A person makes a team with one press, and that press gives a right: a conversation may open and end others by itself. So the door that makes one answers its PLAN first
// (verbs, reach, limits, and the line of each agent and folder), the page draws from that answer alone, and the key is made OF that answer: what stands in its record is
// what stands here, and nothing beside it. The page sends the lines it drew back with the press, and a line that has moved since is not confirmed.
// NO NUMBER OF OPENINGS BELONGS TO THIS KEY: its openings count where every key's do, on the hub's own numbers an hour and a day (src/server/spend-guard.js).
// Who reads the files and writes the stores is src/server/team-act.js.
const A = require('./automation-keys.js');
const TL = require('./team-line.js');
const { TEAM_VERBS } = require('./team-key.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const bad = (why) => no('bad_args', why);
/** agents times folders: each is a line a person reads before the press */
const LINES_MAX = 40;
/** …and so many of them are read at a time: they are read by the workers that read the file window's folders */
const LINES_AT_ONCE = 4;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const each = (v) => [...new Set(v)];

/** WHAT THE PERSON PICKED, as it may stand: { folders, agents, accounts, models, running } (the last three may be left out: the plan fills the first two, and no `running` = no such bound; a team's own stands). `known`: the agents this hub has → { ok, picks } | bad_args */
function picksOf(raw, { known = [] } = {}) {
  const p = isObj(raw) ? raw : {};
  if (!Array.isArray(p.folders) || !p.folders.length) return bad('a team names at least one folder its workers open in');
  const folder = p.folders.find((f) => A.normPath(f) === null); if (folder !== undefined) return bad(`"${String(folder).slice(0, 80)}" is not an absolute folder`);
  if (!Array.isArray(p.agents) || !p.agents.length) return bad('tick at least one agent the workers run on');
  const agent = p.agents.find((a) => !known.includes(a)); if (agent !== undefined) return bad(`"${String(agent).slice(0, 40)}" is no agent of this machine`);
  const folders = each(p.folders.map(A.normPath)), agents = each(p.agents);
  if (folders.length * agents.length > LINES_MAX) return bad(`a team has at most ${LINES_MAX} lines, one an agent and folder: this one would have ${folders.length * agents.length}`);
  return { ok: true, picks: { folders, agents, accounts: p.accounts, models: p.models, running: p.running } };
}

/** THE LINES of these picks, in the order they are drawn: a folder's settings decide for an agent, or VibeSpace's own start does and one line says it for every folder.
 *  `lineOf(agent, folder)`: src/server/team-line-read.js */
async function linesOf({ folders, agents }, lineOf) {
  const asks = agents.flatMap((a) => folders.map((f) => [a, f])), all = [], out = []; let next = 0;
  await Promise.all(Array.from({ length: LINES_AT_ONCE }, async () => { while (next < asks.length) { const i = next++; all[i] = await lineOf(...asks[i]); } }));
  for (const l of all) if (!out.some((x) => x.agent === l.agent && (x.folder || null) === (l.folder || null))) out.push(l);
  return out;
}
/** may this line be confirmed? Not read, or not offered: nobody is asked to say yes to what nobody can say */
const stands = (line) => line.how === 'read' || line.how === 'given';

/** THE KEY OF THESE PICKS → { scopes, reach, limits } | the limits' own refusal (its lines stand beside it, as they were drawn). `filled(agents)`: the account and the model an opening of each uses where it names none */
function keyOf(picks, filled = () => []) {
  const d = filled(picks.agents), limits = { cwdRoots: picks.folders, modes: ['chat'], agents: picks.agents, running: picks.running, accounts: picks.accounts !== undefined ? picks.accounts : each(d.map((x) => x.account || A.SUBSCRIPTION)), models: picks.models !== undefined ? picks.models : each(d.map((x) => x.model || A.HARNESS_DEFAULT)) };
  const lim = A.limitsPlan(limits, TEAM_VERBS, { team: true }); if (!lim.ok) return lim;
  return { ok: true, scopes: A.scopesPlan(TEAM_VERBS).scopes, reach: 'opened', limits: lim.limits };
}

/** WHAT THE PERSON SAW (`shown`: the lines the page drew) IS WHAT STANDS NOW? A line nobody saw is nobody's word → null | the refusal of the first that is not */
function unconfirmed(lines, shown) {
  const rows = (Array.isArray(shown) ? shown : []).map(TL.planRowOf).filter(Boolean);
  for (const now of lines) {
    if (!stands(now)) return no(now.how === 'none' ? 'agent_no_line' : 'plan_unread', TL.refusedWords({ code: now.how === 'none' ? 'agent_no_line' : 'plan_unread', ...now }), { agent: now.agent, folder: now.folder || null });
    const mine = rows.filter((r) => r.agent === now.agent && (r.folder || null) === (now.folder || null)), v = TL.planVerdict(mine, now);
    if (!v.ok) return no(v.code === 'agent_no_line' ? 'plan_unseen' : v.code, v.code === 'agent_no_line' ? `what ${now.agent} may do${now.folder ? ` in ${now.folder}` : ''} without asking was not shown before the press` : TL.refusedWords(v), { agent: now.agent, folder: now.folder || null });
  }
  return null;
}

/** WHICH AGENT COMES TICKED: the lead's own, where its line is one a person can read at a glance: Claude Code's settings read, or Codex with its sandbox. No other: an agent whose
 *  rules VibeSpace cannot read is the person's own tick */
const comesTicked = (leadAgent, lines) => { const mine = lines.filter((l) => l.agent === leadAgent); return mine.length > 0 && mine.every((l) => stands(l) && (l.how === 'read' || l.approval !== undefined)) ? leadAgent : null; };

/** can a conversation be told something while it runs? `caps`: src/backend-caps.js. The lane decides, and the mode: one that is handed over by a chat's own program reaches no terminal */
const hears = (caps, mode) => (caps.peerDelivery === 'cli-inbox' ? true : caps.peerDelivery === 'rpc-queue' ? mode === 'chat' : false);
/** MAY THIS CONVERSATION LEAD? `s` { mode, elsewhere } | null (it does not run here), `caps`, `words`: does VibeSpace tell its program anything (the descriptor's `inject`) → null | why not */
function noLead(s, caps, words) {
  if (!s) return 'it does not run now: start it first';
  if (s.elsewhere) return 'it runs on another machine, and a team works on this one';
  if (!words) return 'its program is told nothing by VibeSpace';
  return s.form !== 'interactive' && hears(caps, s.mode) ? null : 'its agent takes no message while it runs';   // (row B-1c52: what others tell a conversation of the third mode waits for its person's next prompt)
}

module.exports = { LINES_MAX, LINES_AT_ONCE, picksOf, linesOf, stands, keyOf, unconfirmed, comesTicked, hears, noLead };
