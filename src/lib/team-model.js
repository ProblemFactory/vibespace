// A TEAM ON THE PAGE, WITHOUT THE PAGE (row B-5418; 主开发 r18278 / r18288, lane bl-design). PURE: no element, no word of a language. What a team is and what its limits mean is the hub's own table
// (../team-record.js, the same module on both sides); here is where a team stands in the list, what a form of its limits holds, and what still misses before one can be made.
import { busy } from '../conv-now.js';
import { MOST, ALONE, EFFORTS, ACCOUNTS, MODELS_BY, OWN, ACTS, TO_NOBODY, isTeam, agentRow, agentLimits, limitsOf } from '../team-record.js';
import { familyOfModel } from '../model-family.js';
import { calledOf } from '../session-name.js';

export { MOST, ALONE, EFFORTS, ACCOUNTS, MODELS_BY, OWN, ACTS, TO_NOBODY, isTeam, agentLimits, limitsOf };

/** one that is still being made has no lead and nothing to show: no list draws it */
export const isMaking = (g) => isTeam(g) && !!g.led.making;
/** WHERE EACH GROUP IS DRAWN, of the list as it is ordered → { blocks: the groups with a block of their own, inside: Map(a group's id → the teams drawn in its block) }. A team at work stands, whole, inside EVERY
 *  group above it that is at work and on this list, as a conversation of several groups does; one that is put away stands by itself, as every group that is */
export function blocksOf(tasks) {
  const at = new Map(tasks.map((g) => [g.id, g])), blocks = [], inside = new Map();
  for (const g of tasks) {
    if (isMaking(g)) continue;
    const homes = isTeam(g) && !g.archived ? parentsStand(g, (p) => at.get(p)).filter((p) => { const up = at.get(p); return !up.archived && !isTeam(up); }) : [];
    for (const home of homes) { if (!inside.has(home)) inside.set(home, []); inside.get(home).push(g); } if (!homes.length) blocks.push(g);
  }
  return { blocks, inside };
}
/** WHERE A CONVERSATION OF THE PAGE'S LIST STANDS NOW. `w`: what the hub says of it among those that it runs, or null → 'live' in a chat of this hub's · 'terminal' · 'stopped'. The list is a moment older than that: one that it calls this hub's own and
 *  the hub runs no more has just ended, and no terminal holds it */
export const placeNow = (s, w) => (!['live', 'tmux', 'external'].includes(s.status) || (s.status === 'live' && !w && !s.runsIn) ? 'stopped' : s.status === 'live' && (w ? w.mode : s.webuiMode) === 'chat' ? 'live' : 'terminal');
/** the groups above `g` that this page has, each once, in their order. `byId`: one of its list, or nothing */
export const parentsStand = (g, byId) => [...new Set(g && Array.isArray(g.parents) ? g.parents : [])].filter((p) => !!byId(p));
/** THE SWITCH OF A FORM TAKES THE GROUPS ALONG, both ways. `had`: as they were ticked for the conversation, `aside`: the teams among them, which a team is not put under → what is ticked as it is one again: `now`, and each of those where it stood */
export function groupsBack(now, had, aside) { const out = [...now]; had.forEach((id, i) => { if (aside.includes(id) && !out.includes(id)) out.splice(Math.min(i, out.length), 0, id); }); return out; }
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
/** THE KIND OF A STATE (../conv-now.js), by which a team's places sort and colour its members: 'waits' for the person | 'works' | 'rests', held back too | 'runs' in a terminal, where nobody can say more | null: it does not run, or its machine is not reached. The word itself is the one of every place (./conv-now.js nowWords) */
export const kindOfNow = (does) => (busy(does) ? 'works' : { you: 'waits', rests: 'rests', lead: 'rests', queue: 'rests', terminal: 'runs' }[does] || null);
/** A MEMBER'S WORD ON THE BOARD THAT WAITS FOR ITS LEAD (`lies`, src/team-question.js) waits for nobody else: as the page's lists read it (sidebar-tasks.js getSessionStatus, the one door) it is a state of its own, of no urgency */
export const asListed = (status) => (status && status.past ? null : status && status.lies && status.lies.with === 'lead' ? { ...status, state: 'asks-lead', urgency: null } : status);
/** …the turn of a row of what runs, as the hub's list has it: a terminal's says «idle» there whatever it does, for nobody follows it (src/server/turn-facts.js turnKnown). A row that is not on this page's list yet says nothing */
export const turnOf = (w) => (!w ? '' : w.mode === 'chat' ? w.turn || 'idle' : null);
export { calledOf };   // (what one of a team is called: src/session-name.js, for the hub lays out the chart by the same names)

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
// ui-words: names of models and of their levels (brands, as their vendors write them)
const WHOLE = { gpt: 'GPT', glm: 'GLM', oss: 'OSS' }, LEVEL = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
/** how a row of a program's menu is called: as its program calls it. ONE THAT HAS NO NAME BUT ITS CODE (Antigravity before it has reported: «gemini-4-carbon-medium») is that code in words, «Gemini 4 Carbon (Medium)»; the code stands at the pointer, `codeOf` (主开发 r20086). A Claude one that no list has yet is its id, as everywhere: in words its version would lose its point */
const calledIn = (r) => { const l = String(r.label || r.id); if (l !== r.id || l.startsWith('claude-') || !/^[a-z]+(-[a-z0-9.]+)+$/.test(l)) return l; const p = l.split('-'), level = p.length > 2 && LEVEL.includes(p[p.length - 1]) ? p.pop() : '', words = p.map((w) => WHOLE[w] || upper(w)).join(' '); return level ? `${words} (${upper(level)})` : words; };
/** WHAT A LIST OF MODELS CAN TAKE, of an agent's own menu (`rows`: [{ id, label }]) → [{ value, label }]: a family by its one word, for it also names the models that come later, and by itself what belongs to
 *  none. `taken` is left away */
export function modelChoices(rows, taken = []) {
  const out = new Map(), has = new Set(taken.map(core));
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r.id !== 'string' || !r.id || r.id === 'default') continue;
    const family = familyOfModel(r.id), value = family || r.id; if (!has.has(core(value)) && !out.has(value)) out.set(value, { value, label: family ? upper(family) : calledIn(r) });
  }
  return [...out.values()];
}
/** …and how an entry that stands in one is called */
export function modelName(rows, entry) { const family = familyOfModel(entry); if (family && family === core(entry)) return upper(family); const r = (Array.isArray(rows) ? rows : []).find((x) => x && x.id === entry); return r ? calledIn(r) : entry; }
/** the code of one that stands in words for it has no other name, for the pointer | '' */
export const codeOf = (rows, entry) => { const r = (Array.isArray(rows) ? rows : []).find((x) => x && x.id === entry); return r && calledIn(r) !== String(r.label || r.id) ? entry : ''; };

/** WHY NO TEAM CAN BE MADE OF THIS YET → { row, why } | null. `agents`: the programs as the hub answered them (GET /api/teams/leaders), null while it has not; `lead`: the key of one that runs, null: a new one */
export function missing({ title = '', most = MOST.usual, lead = null, agent = '', agents = null } = {}) {
  if (!String(title).trim()) return { row: 'name', why: 'name' };
  if (mostFrom(most) === null) return { row: 'team-limits', why: 'most' };
  if (lead) return null;
  const a = (agents || []).find((x) => x && x.id === agent); return a && a.reason ? { row: 'backend', why: a.reason } : null;
}
