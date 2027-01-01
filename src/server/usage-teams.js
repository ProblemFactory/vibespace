'use strict';
/**
 * THE TEAMS AS THE USAGE WINDOW NEEDS THEM (the person's word of 2026-12-31: a team is one row there, not a row a member). ORCH: reads what the Task Groups hold in memory, by the rule of `vibespace-team spent` (PURE
 * src/team-people.js), and hands it to the ledger's fold as plain data (PURE src/usage-teams.js says its form). No file is read and nobody is asked. An ordinary Task Group is no team: its conversations stay rows of their own.
 */
const PEOPLE = require('../team-people.js');
const { conversationOf } = require('../task-membership.js');

/** `tasks`: the Task Group store or null; `nameOf(key)`: what a conversation is called now. While that store cannot be read nobody can say who is of what: none, so each conversation is a row */
function teamsNow({ tasks, nameOf = () => null } = {}) {
  const tk = tasks || null; if (!tk || tk.isHeldUnread()) return [];
  const before = tk.namesBefore(), called = (key) => { try { return nameOf(key) || null; } catch { return null; } };
  return tk.teams({ all: true }).map((id) => {
    const raw = tk.get(id), led = tk.ledOf(id), P = PEOPLE.peopleOf({ members: led.members, here: raw.sessions, left: raw.left, createdAt: raw.createdAt }), idOf = (k) => (k ? conversationOf(k) : null);
    return { id, title: raw.title, ...(raw.archived ? { archived: true } : {}), lead: idOf(led.lead), members: [...new Set(P.ids.values())].map((k) => ({ key: idOf(k), name: called(k), by: idOf(P.openerOf(k)), ...(P.left.has(k) ? { left: true } : {}) })),
      spans: PEOPLE.spansOf(P, { before, ...(raw.archived ? { until: Number(raw.updatedAt) || 0 } : {}) }).map((s) => ({ ...s, key: idOf(s.key) })) };
  });
}

module.exports = { teamsNow };
