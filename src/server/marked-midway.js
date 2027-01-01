'use strict';
/**
 * WORDS THAT AN AGENT MARKED FOR THE PERSON IN THE MIDDLE OF A TURN (src/to-user.js; 主开发 r19942 / r19944: first what it does, later what came of it, and that in one turn as well as in two). The talk shows the last words of a turn, and these are not: the turn went on, used a tool, and said something else behind them.
 * The agent thinks that it told the person. So the hub says it for it by the road of `vibespace-team report user`: a line of its small group, which stands in the talk at its hour, counts as one unread message and outlives a restart. An agent is told to use that command there (src/team-told.js); this is for the one that did not.
 *   WHEN: as soon as the turn goes on behind them, by the next tool or the next words of the same turn. What is said last is the talk's own, whatever a hook asks for behind it.
 *   ONCE: where the turn ends after all with those very words, the talk shows them once (src/talk-said.js `twice`), and they are counted once (src/team-room.js isNews).
 *   WHAT WAS NOT SAID is told to the agent with its next turn (`_markUnheard`, src/agent-routes.js), with the reason: 'right': it may not speak first, and the person wrote nothing to it that waits for an answer (the message groups judge that, as for its own report) · 'often': it marks every step, and each would be a new message to them · 'long': no room takes it.
 * Heard from the chat's own changes, for each chat of the hub (./conversation-ops.js heard): a look at one card's role, and nothing of a card is read before the turn goes on behind it. What a hub that begins again did not hear the end of is not said.
 */
const { isTextCard } = require('../text-window.js');
const { typedOn, endOf, wordsOn } = require('../private-room.js');
const { MOST, EACH_MS } = require('./job-speaks.js');   // as many, and as long, as a job may

const FRESH_MS = 10 * 60e3, KEPT = 40;   // a card of before is no news of now (a list that is read again tells its cards too) · the cards of a chat that are known to have been said

/** `cidOf(session)` · `teamOf(conversation id)`: the team it is of | null · `report({ from, to, text, card })`: the message groups' → { ok } | a refusal */
function create({ cidOf, teamOf, report, now = () => Date.now(), warn = () => {} }) {
  const last = new WeakMap(), done = new WeakMap(), spoke = new WeakMap(), turnAt = (s) => Number(s._turnOpenedAt) || 0;   // session → its newest text in the turn that runs: { id, card, turn } · session → the cards that were said · session → when that was
  const cardOf = (s, x) => (x.id && s._normalizer && s._normalizer.messageIndex && s._normalizer.messageIndex.get(x.id)) || x.card;

  async function goesOn(s, x) {
    const c = cardOf(s, x), w = c ? wordsOn(c) : null; if (!w || !w.to || x.turn !== turnAt(s) || Math.abs(now() - Number(c.ts)) > FRESH_MS) return; const cid = cidOf(s), team = cid && teamOf(cid); if (!team) return;
    const said = done.get(s) || []; if (said.includes(x.id)) return; done.set(s, [...said, x.id].slice(-KEPT)); const late = (spoke.get(s) || []).filter((at) => at > now() - EACH_MS); if (late.length >= MOST) { s._markUnheard = 'often'; return; }
    const r = await report({ from: cid, to: 'user', text: w.text, card: x.id }); if (r && r.ok) spoke.set(s, [...late, now()]); else if (r) { s._markUnheard = r.code === 'no-right' ? 'right' : r.code === 'bad-request' ? 'long' : s._markUnheard; if (!['no-right', 'bad-request'].includes(r.code)) warn(`[team] what ${String(cid).slice(0, 8)} marked for the user in the middle of a turn was not said (${r.code || 'no code'})`); }
  }
  /** one change of a chat's list (`op` null: of its turn) */
  function heard(id, s, op) {
    if (!op || !s) return; if (op.op === 'meta') { if (op.subtype === 'turn_complete') last.delete(s); return; } const c = op.op === 'create' ? op.message : null; if (!c) return;
    // (the person's words begin the next turn, but for those that came into this one; and behind a reminder nothing is an answer any more. Whatever else came may have come into this turn: `turn` says whether it is the same one)
    if (c.role === 'user') { if (last.has(s) && ((typedOn(c) && c.midTurn !== true) || endOf(c) === 'words')) last.delete(s); return; }
    const text = c.role === 'assistant' && isTextCard(c), had = last.get(s); if (!text && c.role !== 'tool') return; if (had && had.id !== c.id) { last.delete(s); goesOn(s, had).catch((e) => warn(`[team] what was marked for the user in the middle of a turn was not said (${(e && (e.code || e.name)) || 'an error'})`)); } if (text) last.set(s, { id: c.id || null, card: c, turn: turnAt(s) });
  }
  const it = { heard }; up = it; return it;
}
let up = null;   // the one of this hub, as ./team-said.js has its own

module.exports = { create, current: () => up };
