// A TEAM ON THE PAGE, WITHOUT THE PAGE (row B-5418; 主开发 r18278 / r18288, lane bl-design). PURE: no element, no word of a language. What a team is and what its limits mean is the hub's own table
// (../team-record.js, the same module on both sides); here is where a team stands in the list, what a form of its limits holds, and what still misses before one can be made.
import { MOST, ALONE, EFFORTS, ACCOUNTS, MODELS_BY, OWN, ACTS, TO_NOBODY, isTeam, agentRow, agentLimits, limitsOf } from '../team-record.js';
import { familyOfModel } from '../model-family.js';
import { sessionGivenName } from '../session-name.js';

export { MOST, ALONE, EFFORTS, ACCOUNTS, MODELS_BY, OWN, ACTS, TO_NOBODY, isTeam, agentLimits, limitsOf };

/** one that is still being made has no lead and nothing to show: no list draws it */
export const isMaking = (g) => isTeam(g) && !!g.led.making;
/** WHERE EACH GROUP IS DRAWN, of the list as it is ordered → { blocks: the groups with a block of their own, inside: Map(a group's id → the teams drawn in its block) }. A team at work stands inside the first
 *  group above it that is at work and on this list; one that is put away stands by itself, as every group that is */
export function blocksOf(tasks) {
  const at = new Map(tasks.map((g) => [g.id, g])), blocks = [], inside = new Map();
  for (const g of tasks) {
    if (isMaking(g)) continue;
    const home = isTeam(g) && !g.archived ? (Array.isArray(g.parents) ? g.parents : []).find((p) => { const up = at.get(p); return up && !up.archived && !isTeam(up); }) : null;
    if (home) { if (!inside.has(home)) inside.set(home, []); inside.get(home).push(g); } else blocks.push(g);
  }
  return { blocks, inside };
}
/** WHERE A CONVERSATION OF THE PAGE'S LIST STANDS NOW. `w`: what the hub says of it among those that it runs, or null → 'live' in a chat of this hub's · 'terminal' · 'stopped'. The list is a moment older than that: one that it calls this hub's own and
 *  the hub runs no more has just ended, and no terminal holds it */
export const placeNow = (s, w) => (!['live', 'tmux', 'external'].includes(s.status) || (s.status === 'live' && !w && !s.runsIn) ? 'stopped' : s.status === 'live' && (w ? w.mode : s.webuiMode) === 'chat' ? 'live' : 'terminal');
/** the groups a new team may belong to: at work, and no team themselves (there is no team in a team) */
export const parentsFor = (tasks) => tasks.filter((g) => !g.archived && !isTeam(g));
/** A CONVERSATION IS OF ONE TEAM ALONE (the hub refuses a start that names two): of the groups `ids`, where `picked` is a team, the other teams go; and where the form's conversation is to lead `leads`, that one stays
 *  → { ids, out: the team that is not picked, or null } */
export function oneTeam(ids, picked, teamIs, leads = null) {
  if (!ids.includes(picked) || !teamIs(picked)) return { ids, out: null };
  const stays = leads && ids.includes(leads) ? leads : picked, out = ids.filter((id) => id !== stays && teamIs(id)); return { ids: ids.filter((id) => !out.includes(id)), out: out[0] || null };
}
/** THE PLACE OF A TEAM'S WINDOW THAT IS MADE WHERE ITS LEAD'S CHAT STOOD: there, and never smaller than it is by itself (`own`: a chat's window is too narrow for the rooms and a talk beside them), as far as the desktop goes (`desk`: { w, h } | null) */
export function inPlaceOf(stood, own, desk) {
  const side = (at, size, usual, all) => { const n = Math.max(size, Math.min(usual, all || usual)); return [all ? Math.max(0, Math.min(at, all - n)) : at, n]; };
  const [x, width] = side(stood.x, stood.width, own.width, desk && desk.w), [y, height] = side(stood.y, stood.height, own.height, desk && desk.h); return { x, y, width, height };
}
/** WHAT A MEMBER DOES NOW → 'waits' for the person | 'works' | 'rests' | 'runs' in a terminal, where nobody can say more | 'on': it runs, and what it does is not here yet | null: it does not run. `turn`: the hub's word of its turn
 *  ('running' | 'waiting' | 'idle'; null: a terminal, which has none; '': not known yet, `turnOf`), `state`: what it declared of itself, which an end leaves behind and which is all there is to go by without a turn, `asks`: its open questions in For you, which stand without it too */
export function doesNow({ runs = false, turn = 'idle', state = null, asks = 0 } = {}) {
  if (asks > 0) return 'waits'; if (!runs) return null;
  return turn === 'waiting' || state === 'needs-input' || state === 'blocked' ? 'waits' : turn === 'running' || (!turn && state === 'working') ? 'works' : turn === null ? 'runs' : !turn ? 'on' : 'rests';
}
/** A MEMBER'S WORD ON THE BOARD THAT WAITS FOR ITS LEAD (`lies`, src/team-question.js) waits for nobody else: as the page's lists read it (sidebar-tasks.js getSessionStatus, the one door) it is a state of its own, of no urgency */
export const asListed = (status) => (status && status.lies && status.lies.with === 'lead' ? { ...status, state: 'asks-lead', urgency: null } : status);
/** …the turn of a row of what runs, as the hub's list has it: a terminal's says «idle» there whatever it does, for nobody follows it (src/server/turn-facts.js turnKnown). A row that is not on this page's list yet says nothing */
export const turnOf = (w) => (!w ? '' : w.mode === 'chat' ? w.turn || 'idle' : null);
/** WHAT ONE OF A TEAM IS CALLED (the person's words of 2026-12-31): by the name it was given or gave itself, else the one it had (`said`: what the hub calls it), else what it is here for. NEVER BY ITS FOLDER, which it has in common with the others: a card that is
 *  called like the project tells nobody whose question stands on it. `s`: its row on this page's list, or null; `custom`: the person's own name for it → '' where nothing of it is known: the caller says «Member» and the beginning of its id */
export function calledOf({ s = null, custom = '', said = '', key = '', for: what = '' } = {}) {
  const own = sessionGivenName(s, custom) || (s && (s.name || s.webuiName)) || ''; if (own) return own;
  const id = String(key).slice(String(key).indexOf(':') + 1), folder = s && s.cwd ? String(s.cwd).replace(/\/+$/, '').split('/').pop() : '', name = String(said || '').trim(), none = !name || name === key || name === folder || (!!id && id.startsWith(name.replace(/(?:\.\.\.|…)$/, '')));
  return none ? String(what || '').trim() : name;
}
/** WHOEVER WAITS FOR THE PERSON STANDS FIRST, the others behind it in the order they have; in place. `waits(row)` */
export function waitsFirst(rows, waits) { const at = new Map(rows.map((s) => [s, waits(s) ? 0 : 1])); return rows.sort((a, b) => at.get(a) - at.get(b)); }
/** …and what a team's line says of all of them */
export const lineOf = (states) => ({ n: states.length, busy: states.filter((s) => s === 'works').length, waits: states.filter((s) => s === 'waits').length });

// ── THE LIMITS, AS A FORM HOLDS THEM ──
/** …a copy that may be changed: what is not named has its usual value, and each program of `agents` has a row */
export function formOf(limits, agents) {
  const l = limitsOf(limits || {});   // (its rows and their lists are its own)
  return { most: l.most, alone: l.alone, agents: Object.fromEntries([...new Set([...agents, ...Object.keys(l.agents)])].map((a) => [a, agentLimits(l, a)])) };
}
/** …and as it is sent: a program's row that says no more than none is left away */
export const limitsFrom = (form) => ({ most: form.most, alone: form.alone, agents: Object.fromEntries(Object.entries(form.agents).filter(([, r]) => JSON.stringify(r) !== JSON.stringify(agentRow()))) });
/** how many members as a person typed it → a whole number in its bounds | null */
export function mostFrom(text) { const s = String(text).trim(), n = /^\d{1,4}$/.test(s) ? Number(s) : NaN; return n >= MOST.least && n <= MOST.most ? n : null; }
/** WHAT A CLOSED FOLD SAYS OF THEM: { most, off: the programs that may not be used, models: [{ agent, by, list }] of the ones with a list that says something } */
export function sumOf(form, agents) {
  const rows = agents.filter((a) => form.agents[a]).map((a) => [a, form.agents[a]]);
  return { most: form.most, alone: form.alone, off: rows.filter(([, r]) => !r.on).map(([a]) => a), models: rows.filter(([, r]) => r.on && (r.by === 'only' || r.not.length)).map(([agent, r]) => ({ agent, by: r.by, list: r[r.by] })) };
}

const core = (m) => String(m || '').toLowerCase().replace(/^claude-/, '').replace(/\s*\[1m\]$/, '');
// ui-words: a model family's name (a brand: «Opus»), by its one word
const upper = (w) => w.charAt(0).toUpperCase() + w.slice(1);
/** WHAT A LIST OF MODELS CAN TAKE, of an agent's own menu (`rows`: [{ id, label }]) → [{ value, label }]: a family by its one word, for it also names the models that come later, and by itself what belongs to
 *  none. `taken` is left away */
export function modelChoices(rows, taken = []) {
  const out = new Map(), has = new Set(taken.map(core));
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r.id !== 'string' || !r.id || r.id === 'default') continue;
    const family = familyOfModel(r.id), value = family || r.id; if (!has.has(core(value)) && !out.has(value)) out.set(value, { value, label: family ? upper(family) : r.label || r.id });
  }
  return [...out.values()];
}
/** …and how an entry that stands in one is called */
export function modelName(rows, entry) { const family = familyOfModel(entry); if (family && family === core(entry)) return upper(family); const r = (Array.isArray(rows) ? rows : []).find((x) => x && x.id === entry); return (r && r.label) || entry; }

/** WHY NO TEAM CAN BE MADE OF THIS YET → { row, why } | null. `agents`: the programs as the hub answered them (GET /api/teams/leaders), null while it has not; `lead`: the key of one that runs, null: a new one */
export function missing({ title = '', most = MOST.usual, lead = null, agent = '', agents = null } = {}) {
  if (!String(title).trim()) return { row: 'name', why: 'name' };
  if (mostFrom(most) === null) return { row: 'team-limits', why: 'most' };
  if (lead) return null;
  const a = (agents || []).find((x) => x && x.id === agent); return a && a.reason ? { row: 'backend', why: a.reason } : null;
}
