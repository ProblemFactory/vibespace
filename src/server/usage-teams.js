'use strict';
/**
 * THE TEAMS AS THE USAGE WINDOW NEEDS THEM (the person's word of 2026-12-31: a team is one row there, not a row a member). ORCH: reads what the Task Groups hold in memory, by the rule of `vibespace-team spent` (PURE
 * src/team-people.js), and hands it to the ledger's fold as plain data (PURE src/usage-teams.js says its form). No file is read and nobody is asked. An ordinary Task Group is no team: its conversations stay rows of their own.
 */
const PEOPLE = require('../team-people.js');

/** `tasks`: the Task Group store or null; `nameOf(key)`: what a conversation is called now. While that store cannot be read nobody can say who is of what: none, so each conversation is a row */
function teamsNow({ tasks, nameOf = () => null } = {}) {
  const tk = tasks || null; if (!tk || tk.isHeldUnread()) return [];
  const before = tk.namesBefore(), called = (key) => { try { return nameOf(key) || null; } catch { return null; } };
  const there = tk.teams({ all: true }).map((id) => { const raw = tk.get(id); return { ...PEOPLE.teamOf(raw, tk.ledOf(id), { until: PEOPLE.endOf(raw), before }), ...(raw.archived ? { archived: true } : {}) }; });
  const gone = tk.goneTeams().map(({ at: _at, ...t }) => ({ ...t, deleted: true }));   // (what the store kept of one as it was deleted)
  return [...there, ...gone].map((t) => ({ ...t, members: t.members.map((m) => ({ ...m, name: called(m.as) })) }));
}

module.exports = { teamsNow };
