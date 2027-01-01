// A MEMBER'S REQUEST THAT ITS LEAD HAS, OR ANSWERED, ON A PAGE (主开发 r19889, row B-5418; who may say yes: src/team-approval.js, the hub's half: src/server/team-approvals.js). With whom each lies comes along with the team's record (`led.asks`, no word of the request in it); what a lead answered is asked for once there is something new of it.
import { sameConversation } from '../task-membership.js';
import { whyOf } from '../lead-answer.js';
import { fetchJson } from './utils.js';
import { clockOf, stampAt } from './page-time.js';

const teamOfChat = (app, sessionId) => { const sb = app && app.sidebar, s = sb && sessionId ? (sb._allSessions || []).find((x) => x.webuiId === sessionId) : null; if (!s) return null; const key = sb._memberKey(s), team = sb._teamOf(key); return team && team.led ? { sb, key, team } : null; };
const calls = ({ sb, team }, key) => (key ? sb._teamCalls(team, (sb._allSessions || []).find((x) => sameConversation(sb._memberKey(x), key)) || null, key) : '');
/** with whom this request of that chat lies → { with: 'lead' | 'person' | 'answered', name: its lead's, why?, note?, since } | null: it is no member's, or the hub has not said yet. `call`: which step, for a program may count its requests anew */
export function liesOf(app, sessionId, { requestId, call = null }) {
  const at = teamOfChat(app, sessionId), r = at && at.team.led.asks ? at.team.led.asks.rows.find((x) => x.rid === String(requestId) && (call === null || x.call === null || x.call === String(call)) && sameConversation(x.key, at.key)) : null; return r ? { with: r.with, name: calls(at, r.lead), ...(r.why ? { why: r.why } : {}), ...(r.note ? { note: r.note } : {}), since: r.since } : null;
}
const JUDGED_MS = 2000, first = new Map();   // `chat request step` → when this page saw it first
/** a member's request came this moment, and the hub has not said yet with whom it lies: for two seconds it is nobody's, or its chat would say «waits for you» and take it back → how long still, in ms | 0 */
export function undecided(app, sessionId, { requestId, call = null }, now = Date.now()) {
  const at = teamOfChat(app, sessionId), lead = at && at.team.led.lead; if (!lead || sameConversation(lead, at.key) || liesOf(app, sessionId, { requestId, call })) return 0;
  const tag = JSON.stringify([sessionId, String(requestId), call]); if (!first.has(tag)) { if (first.size >= 500) first.delete(first.keys().next().value); first.set(tag, now); } return Math.max(0, first.get(tag) + JUDGED_MS - now);
}
/** …of those that wait: does none of them wait for the person → the name of the lead that has them | '' */
export function leadHas(app, sessionId, asks) { const l = (asks || []).map((a) => liesOf(app, sessionId, { requestId: a.requestId, call: a.toolUseId ?? null })); return l.length && l.every((x) => x && x.with !== 'person') ? (l.find((x) => x.with === 'lead') || l[0]).name : ''; }

/** why one is the person's, in their words (../lead-answer.js whyOf), and the lead's own line where it passed it on → words | '' */
export const whyWords = (t, lies) => { const w = whyOf(lies); return w ? [t(w.key, w.params), lies.why === 'passed' && lies.note ? lies.note : ''].filter(Boolean).join(' ') : ''; };
/** what stands on its card about it → words | '' */
export const liesWords = (t, lies) => (!lies ? '' : lies.with === 'lead' ? t('Its lead “{name}” has this one. You can answer it yourself: whoever is first counts.', { name: lies.name }) : lies.with === 'answered' ? '' : whyWords(t, lies));

// ── what a lead answered ──
const known = new Map(), hears = new Set();   // `team member` → { at: as new as that, list, asks: it is on its way }
/** whoever shows such answers hears that some came → off */
export const onAnswers = (fn, signal) => { const off = () => { hears.delete(fn); signal?.removeEventListener('abort', off); }; hears.add(fn); signal?.addEventListener('abort', off, { once: true }); return off; };   // (let go before its window closes, nothing of it waits for that)
/** the answers of the lead of `team` to its member `key`, the newest first, as far as this page has them; what is new is asked for → [{ id, rid, call, yes, kind, what, text, name, by, at }] */
export function answersOf(team, key) {
  const last = Object.entries((team && team.led && team.led.asks && team.led.asks.last) || {}).filter(([k]) => sameConversation(k, key)).map(([, at]) => at).pop() || 0; if (!last) return []; const tag = `${team.id} ${key}`, had = known.get(tag); if (had && (had.at >= last || had.asks >= last)) return had.list;
  const row = { at: had ? had.at : 0, list: had ? had.list : [], asks: last }; known.set(tag, row);
  fetchJson(`/api/teams/${encodeURIComponent(team.id)}/answers?member=${encodeURIComponent(key)}`).then((r) => { row.asks = 0; if (!r || !Array.isArray(r.answers)) { setTimeout(() => { if (known.get(tag) === row && !row.at) known.delete(tag); }, 20e3); return; } row.at = last; row.list = r.answers; for (const fn of [...hears]) fn(key); });
  return row.list;
}
/** …to this very request of that chat → one | null */
export function answerTo(app, sessionId, { requestId, call = null }) { const at = teamOfChat(app, sessionId); return at ? answersOf(at.team, at.key).find((r) => r.rid === String(requestId) && (call === null || r.call === null || r.call === String(call))) || null : null; }
const hour = (at) => (new Date(at).toDateString() === new Date().toDateString() ? clockOf(at) : stampAt(at));
/** who answered it, beside what became of it: «“Quay master” allowed this one step · 20:31» */
export const answeredWords = (t, a) => (!a ? '' : `${a.kind === 'words' ? t('“{name}” answered it', { name: a.name || '' }) : a.yes ? t('“{name}” allowed this one step', { name: a.name || '' }) : t('“{name}” did not allow it', { name: a.name || '' })} · ${hour(a.at)}`);
/** …as a line of a list: «20:31 · Allowed: Bash: make quay», and why not, or what was answered */
export const answerLine = (t, a) => `${hour(a.at)} · ${a.kind === 'words' ? t('Answered: {what}', { what: a.what }) : a.yes ? t('Allowed: {what}', { what: a.what }) : t('Not allowed: {what}', { what: a.what })}${a.text ? ` (${a.text})` : ''}`;
