'use strict';
// WHAT OF A TEAM'S OWN RECORD IS A DECISION (the book of decisions, src/trail.js) — PURE. src/trail-groups.js lays it into what a Task Group's record decides, so the one save of that store says it, and no door can forget it: who leads, each right to
// manage and over whom, «not for this one», what a member is told by itself, who is on hold, the limits, and the folders that the person allowed.
//   · A CONVERSATION'S ID STANDS IN THE KEY AND NEVER IN A VALUE: a changed id is one line of the book, and every key goes along with it. In a value it would read as somebody's new decision each time.
//   · A RIGHT IS ONE KEY FOR EACH ONE IT IS OVER: who let this one end that member, and who let it end the other, may be two people on two days.
//   · WHAT ONLY WENT ALONG WITH ANOTHER ACT (a right whose giver left, a word of one that is not here any more) is `fell` there, and who decided it stays who did (src/trail.js newest).
//   · BY WHICH RIGHT an act in a team is done: `usedFor`, the keys of whoever leads, or of the rows by which a member may.
// The record itself: src/team-record.js. Whether a right HOLDS is src/team-rights.js's to say, and never the book's.
const TR = require('./team-record.js');
const RIGHTS = require('./team-rights.js');
const GM = require('./grant-model.js');
const LAB = require('./team-labels.js'), TREE = require('./team-tree.js');
const { K, TEAM_HEADS, partsOf } = require('./trail.js');
const { sameConversation } = require('./task-membership.js');

/** EVERY FIELD OF THE RECORD, AND OF A MEMBER'S ROW IN IT: the head of the keys that say it, or why no line does. One that is not here is red (test-architecture §116) */
const FIELDS = Object.freeze({
  lead: 'lead', limits: 'limit', manage: 'right', notFor: 'not', folders: 'team-folder', seen: 'team-settings', labels: 'label', values: 'team-value', pays: 'team-pay', members: 'told',   // (of a member's row: MEMBER)
  follows: 'NONE what is owed still after a chat was cleared: the grants say it as it is paid', making: 'NONE a team that is not whole yet', room: 'NONE what its lead was told of the room that is left',
  asks: 'NONE which request of a member waits with whom: the answer to one is a line of its own, where it goes to that program (src/server/mode-notes.js noteAnswer)', intro: 'NONE the person\'s own words for whoever leads: no right and no value',
});
const MEMBER = Object.freeze({
  told: 'told', held: 'hold', lid: 'under', key: 'NONE it stands in every key', for: 'NONE words about a member, no right', by: 'NONE who opened it: the line of its place in the Task Group says that',
  mode: 'NONE the mode it runs in is an act of its own (src/server/mode-notes.js)', modeAt: 'NONE the line of that mode has its time', modeStill: 'NONE in which mode its run stayed as its program did not take that one', at: 'NONE the line has its time', goneOn: 'NONE its window went on as another conversation: the line of the clear says it', goneAt: 'NONE the same',
  outAt: 'NONE when the archive took it out: its place in the Task Group has that line', hadBy: 'NONE who had opened it, kept while it is away', stays: 'NONE from when to when it was there before: its place in the Task Group has those lines', eased: 'NONE what it ran in before its label said less: no right, and it comes back by itself',
});

const bare = (x) => String(x).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 1100);
/** a conversation as every key of the book names it: its own id, or `webui:<id>` while it has none (a name of no such form as it was written) */
const convOf = (k) => GM.keyFromSessionKey(String(k)) || bare(k);
/** …in the middle of a key, where no `|` may stand */
const mid = (k) => convOf(k).replace(/\|/g, '/');
const giverOf = (by) => (by === null ? 'lead' : LAB.isPlace(by) ? by : mid(by)), overOf = (x) => (x === TR.OWN || x === 'team' ? x : mid(x));
/** the keys of one row of rights: one for each one it is over; an act done to nobody has one, over nobody */
const keysOf = (T, r) => { const over = TR.TO_NOBODY.includes(r.act) ? [''] : r.over === 'team' ? ['team'] : r.over; return over.map((x) => K.right(T, r.act, giverOf(r.by), mid(r.to), x === '' ? '' : overOf(x))); };
const notKey = (T, r) => K.not(T, mid(r.key), r.shares === false ? 'shares' : r.all ? 'all' : `${r.door}|${bare(r.resource)}`);
/** …of one value that somebody set (src/team-values.js) */
const valueKey = (T, v) => K.value(T, v.at === 'team' || LAB.isPlace(v.at) ? v.at : mid(v.at), v.k, v.place);
/** of a list of the team's material: how many rows, and a mark of which, for their names are nobody's to read here */
const markOf = (l) => { let a = 0x811c9dc5, b = 0x1000193; for (const ch of JSON.stringify(l)) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b + c, 0x85ebca6b) >>> 0; } return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0'); };

/** (a hold has its own time in its value: put on once more by another one, till somebody lifts it, it is another decision, and nothing else of it would say so) */
/** every decision of a record with the time and the word that it has itself → [[key, value, at: 0 = nobody wrote it down, word]]. The word is what an older record says of who it was: `place` = from the lead's place, by whoever led then or by the person */
function rowsOf(led, T) {
  const raw = led && typeof led === 'object' && !Array.isArray(led) ? led : {}, r = TR.read(led, typeof raw.lead === 'string' ? [raw.lead] : []), out = [], who = (by) => (by === null ? 'place' : 'agent');
  if (r.lead) out.push([K.lead(T, mid(r.lead)), true, 0, 'user']);
  out.push([K.limit(T, 'most'), r.limits.most, 0, 'user'], [K.limit(T, 'alone'), r.limits.alone, 0, 'user']);
  for (const [a, row] of Object.entries(r.limits.agents)) if (JSON.stringify(row) !== JSON.stringify(TR.agentRow())) out.push([K.limit(T, `agent:${a}`), row, 0, 'user']);
  for (const row of r.manage) for (const k of keysOf(T, row)) out.push([k, { pass: row.pass }, row.at, who(row.by)]);
  for (const row of r.notFor) out.push([notKey(T, row), row.by === null ? 'lead' : 'member', row.at, who(row.by)]);
  for (const m of r.members) {
    if (m.told) out.push([K.told(T, mid(m.key)), m.told.off ? { off: true } : { only: m.told.only.length, mark: markOf(m.told.only) }, 0, '']);
    if (m.held) out.push([K.hold(T, mid(m.key)), { until: m.held.until, how: m.held.how, at: m.held.at }, m.held.at, who(m.held.by)]);
  }
  // …the labels: each by its own id, whoever leads it, and who stands under which (src/team-labels.js)
  for (const l of r.labels || []) { out.push([K.label(T, l.id), { name: l.name, up: l.up, ...(l.away ? { away: true } : {}) }, l.at, l.by === null ? 'user' : 'agent']); if (l.lead) out.push([K.labelLead(T, l.id, mid(l.lead)), true, 0, '']); }
  for (const m of r.members) if (m.lid) out.push([K.under(T, mid(m.key)), m.lid, 0, '']);
  for (const v of r.values || []) out.push([valueKey(T, v), Array.isArray(v.v) && v.k === 'told' ? { only: v.v.length, mark: markOf(v.v) } : v.v, v.set, v.place === 'you' || v.by === null ? 'user' : 'agent']);
  const pays = r.pays || [], kept = pays.filter((p) => p.to === 'team').pop(); for (const x of (kept && kept.except) || []) if (!x.till) out.push([K.teamPay(T, mid(x.key)), { none: true }, x.at, 'user']);   // (whom it leaves out is left out behind its end too, until the person says so)
  for (const p of pays) if (p.off && p.shut === 'none' && !p.free) out.push([K.teamPay(T, mid(p.to)), { none: true }, p.off, 'user']); else if (!p.off) { out.push([K.teamPay(T, p.to === 'team' ? p.to : mid(p.to)), { most: p.most, till: p.till }, p.at, 'user']); }   // (who may spend by use: src/team-pay.js. What was spent, and who was stopped, is no decision)
  for (const f of r.folders) out.push([K.teamFolder(T, bare(f)), true, 0, 'user']);
  for (const s of r.seen) out.push([K.teamSettings(T, s.agent, bare(s.folder)), bare(s.is).slice(0, 80), s.at, 'user']);
  return out;
}
/** WHAT A TEAM'S RECORD DECIDES → { key: value } */
const trailPart = (led, T) => Object.fromEntries(rowsOf(led, T).map(([k, v]) => [k, v]));
/** …what one change of the record is about, before the rules of every save have looked at it: the keys that it gives another value. All else that moves in that save went along → Set */
function meantBy(was, is, T) { const a = trailPart(was, T), b = trailPart(is, T); return new Set([...Object.keys(a), ...Object.keys(b)].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))); }

/** A RIGHT THAT WAS MADE LESS IS WRITTEN OVER NAMES (src/team-rights.js pruned): one that was over the whole team, or over whom its holder opens, is over some by name from then on, and nobody gave it them anew → the key it came out of, that goes in the same save: the same right, giver and holder */
const cameOutOf = (k, sets) => { const five = (x) => x.split('|').slice(0, 5).join('|'); return k.startsWith('right|') ? (sets.find((s) => s.to === null && s.k.startsWith('right|') && five(s.k) === five(k) && ['team', TR.OWN].includes(s.k.split('|')[5])) || { k: null }).k : null; };
/** BY WHICH RIGHT ONE OF THE TEAM DOES THIS → its keys: whoever leads, by that; a member, by the rows that give it `act` (over `on`, where the act is done to somebody) · `passes`: by those that it may pass on. Nobody of it (`me` null: the person): none.
 *  `team`, `here`: as src/team-rights.js has them */
function usedFor(team, here, T, me, act, { on = null, passes = false } = {}) {
  if (!me || !team) return [];
  const S = RIGHTS.standing(team, here), who = S.at(me); if (!who) return []; if (who === S.lead) return [K.lead(T, mid(S.lead))];
  const to = on ? S.at(on) : null, own = S.places.find((p) => p.lead === who && LAB.ACTS.includes(act) && (!to || p.reach.includes(to))); if (own) return [K.labelLead(T, own.id, mid(who))]; const reach = (r) => !to || r.now.includes(to);
  return S.rowsOf(who).filter((r) => r.act === act && reach(r) && r.stands !== false && (!passes || r.pass)).flatMap((r) => keysOf(T, { ...r, to: who, over: !to || r.over === 'team' ? r.over : r.over.filter((x) => (x === TR.OWN ? S.openedBy(who).includes(to) : sameConversation(x, to))) }));
}

/** SINCE WHEN WHOEVER LEADS A LABEL HAS SOMEBODY THERE. `near`: the last word on who is in the team, who stands under which label, and on the labels, `n`: the line that made this one its lead → the key of the line that brought the first of those who are there now, where that came later | null */
function firstUnder(T, tree, place, who, near, n) {
  const line = (k) => near.find((x) => x.k === k && x.set.to !== null && (partsOf(k).head !== 'label' || !x.set.from || x.set.from.up !== x.set.to.up)), path = (id) => TREE.pathOf(tree, id);
  const since = place.reach.filter((k) => k !== who).map((k) => { const ids = path(LAB.lidOf(tree, k)); return [K.in(T, mid(k)), K.under(T, mid(k)), ...ids.slice(0, ids.indexOf(place.id)).map((id) => K.label(T, id))].map(line).filter(Boolean).sort((a, b) => b.line.n - a.line.n)[0]; });
  const first = since.some((x) => !x) ? null : since.sort((a, b) => a.line.n - b.line.n)[0]; return first && first.line.n > n ? first.k : null;
}
/** …and the line by which the last one went from there, from the team, or with the label it stood under → its key | null */
function leftUnder(T, tree, place, cid, near) {
  const inIt = (id) => !!id && !!TREE.byId(tree, id) && TREE.isIn(tree, id, place.id), head = (x) => partsOf(x.k).head;
  const stood = (c) => near.some((x) => x.k === K.under(T, c) && inIt(x.set.to));
  const went = near.filter((x) => !(x.line.by.kind === 'hub' && x.line.by.id === 'clear') /* (a cleared chat took nobody away: its next conversation stands there) */ && (head(x) === 'in' ? x.set.to === null && partsOf(x.k).rest !== cid && stood(partsOf(x.k).rest) : head(x) === 'under' ? x.k !== K.under(T, cid) && inIt(x.set.from) && !inIt(x.set.to) : head(x) === 'label' && !!x.set.from && inIt(x.set.from.up) && !(x.set.to && inIt(x.set.to.up)))); return went.length ? went.sort((a, b) => b.line.n - a.line.n)[0].k : null;
}

/** how each key of one head begins, in one team */
const headOf = (head, T) => `${head}|${T}|`;
/** …the place of whoever leads a label, as the book has it */
const labelLeadKey = (T, id, me) => K.labelLead(T, id, mid(me));
module.exports = { headOf, labelLeadKey, firstUnder, leftUnder, cameOutOf, FIELDS, MEMBER, HEADS: TEAM_HEADS, convOf, mid, trailPart, rowsOf, meantBy, usedFor, keysOf, notKey, valueKey };
