// WHO ASKS, ON A PAGE (主开发 r19889; the words: PURE ../who-asks.js): what this page knows of one conversation, off its own list and its groups, and the lines of it on a card.
import { headOf, aboutOf, besideOf, onlyOf, whoseOf } from '../who-asks.js';
import { nameOfConv } from '../session-name.js';
import { sameConversation } from '../task-membership.js';

const say = (t, l) => t(l.key, l.params);
/** the facts of the conversation that runs as `sessionId` → { name, team?, leads?, by?, what?, tasks } | null: it is not on this page's list (yet). Nothing of it is asked of the hub, and what the page does not know is not there */
export function whoFacts(app, sessionId) {
  const sb = app && app.sidebar, all = (sb && sb._allSessions) || [], s = sessionId ? all.find((x) => x.webuiId === sessionId) : null; if (!s) return null;
  const key = sb._memberKey(s), team = sb._teamOf(key), same = (k) => !!k && sameConversation(k, key), row = team && team.led.members.find((m) => same(m.key));
  const by = row && row.by ? sb._teamCalls(team, all.find((x) => sameConversation(sb._memberKey(x), row.by)) || null, row.by) : '';
  return { name: nameOfConv(sb, s), ...(team ? { team: team.title || '', leads: same(team.led.lead) } : {}), ...(by ? { by } : {}), ...(row && row.for ? { what: row.for } : {}), tasks: (sb._tasks || []).filter((g) => !g.archived).flatMap((g) => (g.backlog || []).filter((b) => (b.status || 'open') === 'open' && (b.claimedBy || []).some(same)).map((b) => b.text)) };
}
/** …as they stand on its card: the head, and one line of what is known. `row`: what is asked (../who-asks.js rowOf) · `bare`: in the talk with its team, where its name stands over it and the window is the team's · `of`: a helper of it asks, and the conversation is named below → an element | null */
export function whoLine(t, facts, { row = 'permission', bare = false, of = false } = {}) {
  const head = bare || of ? null : headOf(facts, row), about = aboutOf(facts, { of, here: bare }); if (!head && !about.length) return null;
  const e = document.createElement('div'), put = (cls, words) => { const d = document.createElement('div'); d.className = cls; d.textContent = words; e.appendChild(d); }; e.className = 'chat-ask-who';
  if (head) put('chat-ask-who-name', say(t, head)); if (about.length) put('chat-ask-who-about', about.map((l) => say(t, l)).join(' · ')); return e;
}
/** …beside its name over such a line of the talk: what it does there */
export const besideWords = (t, row) => say(t, besideOf(row));
/** …and in the small line below its item in For you: whose it is, where the first line has its name already → words */
export function whoseWords(t, item, name) { const { lines, named } = whoseOf(item); return lines.length ? [named ? name : '', ...lines.map((l) => say(t, l))].filter(Boolean).join(' · ') : name; }
/** …and over the list of its modes: whose mode it is → an element | null */
export function onlyLine(t, facts, { waits = false } = {}) { const l = onlyOf(facts && facts.name, { waits }); if (!l.length) return null; const e = document.createElement('div'); e.className = 'chat-status-dropdown-note chat-status-perm-only'; e.textContent = l.map((x) => say(t, x)).join(' · '); return e; }
