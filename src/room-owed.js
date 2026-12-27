'use strict';
// WHAT A MEMBER OWES THE PERSON (row B-5418, 主开发 r18284: the owner's yes; lane bl-design), in the groups of a team alone (src/channel-groups.js ofOneTeam). PURE (CJS): only src/channel-groups.js and src/text-window.js.
//
// NOTHING SAYS WHICH MESSAGE A TURN ANSWERS, for several things ride one turn. So no turn is told apart from another. Kept instead, on the member's row in the group: `asked`, the lines that the person wrote to it there and that it has not answered, each { at, took?, end?, aside? }:
//   at     the line's own instant in the group's log
//   took   its agent took the line in from here on (a report or a wake that a turn carried). Before that nothing is owed
//   end    how the last turn after that ended, where it gave no answer: stopped | failed | silent (no word after the line). Still owed
//   aside  more than one place waited for that turn's words, so they stayed in its own chat (`settle`). Nothing is owed any more, and the line says where the answer is
// …and `answers`: how many lines to the person it may still write there because the person wrote to it (ANSWERS_MAX, anew with each line). Whoever has the right to speak first asks nobody (src/server/groups-engine.js).
// Paid by a line of its own there that names no other member; else by the last words of its turn (src/server/room-answers.js). Such words are no report: `wordsOnly` keeps that, until the agent was told so once, or reported.
const { OWNER, memberOf, memberNow, ofOneTeam, queuedFor } = require('./channel-groups.js');
const { isTextCard } = require('./text-window.js');

const ANSWERS_MAX = 3;     // lines a member may write there after the person wrote to it, without the right to speak first: «on it», what came of it, and one more
const ASKED_MAX = 20;      // the newest lines a row keeps: whoever wrote more than that without an answer is owed one all the same
const LOOK_BACK = 400;     // cards of a chat read from its end for a turn's last words
const NAMED_MAX = 3;       // groups named to the agent in one sentence
const ENDS = Object.freeze(['stopped', 'failed', 'silent']);

const askedOf = (m) => (m && Array.isArray(m.asked) ? m.asked.filter((x) => x && Number.isFinite(x.at)) : []);
/** what it took in and has not answered */
const owed = (m) => askedOf(m).filter((x) => Number.isFinite(x.took) && !x.aside);
const keep = (m, list) => { if (list.length) m.asked = list.slice(-ASKED_MAX); else delete m.asked; };

/** Whom a line in the log asks: the person's, to whom it names, or to whom takes what names nobody (`raw.for`) → [conversation id] */
function whomAsks(group, rec) {
  const raw = (rec && rec.raw) || {}; if (!ofOneTeam(group) || !rec || !rec.author || rec.author.id !== OWNER || (raw.kind || 'message') !== 'message') return [];
  const named = (Array.isArray(rec.mentions) ? rec.mentions : []).filter((x) => x && x.id).map((x) => x.id); return named.length ? named : raw.for ? [raw.for] : [];
}
/** …written on their rows with the line itself */
function note(group, rec) { for (const id of whomAsks(group, rec)) { const m = memberOf(group, id); if (m) { keep(m, [...askedOf(m), { at: rec.at }]); m.answers = ANSWERS_MAX; } } }
/** A turn carried what stands up to `upTo`; `t`: an instant before the agent could answer it. What waits in its queue still is not taken in */
function tookIn(m, upTo, t) { for (const x of askedOf(m)) if (x.at <= upTo && !Number.isFinite(x.took) && !queuedFor(m, x.at)) x.took = t; }
/** A LINE OF ITS OWN in that group: to the person where it names nobody (naming a member it speaks to that one). It answers whatever it took in, and is a report */
function spoke(m, rec) { if (!m || (Array.isArray(rec.mentions) && rec.mentions.length)) return; keep(m, askedOf(m).filter((x) => !Number.isFinite(x.took))); delete m.wordsOnly; if (m.answers > 1) m.answers -= 1; else delete m.answers; }

/** …no longer than a message may be → { text, cut? } */
function clipped(s, max) { if (Buffer.byteLength(s, 'utf-8') <= max - 8) return { text: s }; let n = Math.min(s.length, max - 8); while (Buffer.byteLength(s.slice(0, n), 'utf-8') > max - 8) n = Math.floor(n * 0.9); return { text: s.slice(0, n).replace(/[\uD800-\uDBFF]$/, '') + '…', cut: true }; }

/** THE LAST WORDS OF A TURN, as every chat's list holds them, whatever the program: the newest text of the agent from `since` on, none that came later than `until` → { text, ts, id } | null */
function lastWords(cards, { since = 0, until = Infinity } = {}) {
  const list = Array.isArray(cards) ? cards : [];
  for (let i = list.length - 1, n = 0; i >= 0 && n < LOOK_BACK; i--, n++) {
    const c = list[i], ts = Number(c && c.ts); if (!c || c.role !== 'assistant' || !(ts <= until) || !isTextCard(c)) continue;
    if (ts < since) return null;
    return { text: c.content.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n\n').trim(), ts, id: c.id || null };
  }
  return null;
}

/** A TURN OF THIS MEMBER ENDED. `rows`: [{ id: the group's, m: its row there }] · `how`: stopped | failed, null: it ended well · `words`: lastWords, or 'unread': its chat's list is not at hand · `typed`: the person wrote in its own chat too since its turn before
 *  · `endAt`: the end's own stamp, where its record has one: a line taken in later belongs to the turn after it
 *  → [{ id, lines: [at], to: 'room' | 'aside' | 'end', end? }]: where the words go. ONE place waits: there. More than one: whose they are cannot be known, and what was meant for its own chat must not stand before the team, so they stay in that chat */
function settle(rows, { how = null, words = null, typed = false, endAt = null } = {}) {
  const mine = rows.map(({ id, m }) => ({ id, lines: owed(m).filter((x) => !(Number.isFinite(endAt) && x.took > endAt)) })).filter((r) => r.lines.length), ats = (l) => l.map((x) => x.at), out = [];
  if (how) return mine.map((r) => ({ id: r.id, lines: ats(r.lines), to: 'end', end: how }));
  const under = (x) => words === 'unread' || (!!words && words.ts >= x.took), heard = mine.map((r) => ({ id: r.id, lines: r.lines.filter(under) })).filter((r) => r.lines.length), alone = heard.length === 1 && !typed && words !== 'unread';
  for (const r of heard) out.push({ id: r.id, lines: ats(r.lines), to: alone ? 'room' : 'aside' });
  for (const r of mine) { const left = r.lines.filter((x) => !under(x)); if (left.length) out.push({ id: r.id, lines: ats(left), to: 'end', end: 'silent' }); }
  return out;
}
/** …and written on its row. `at`: the words' own instant in the log, where they went there */
function apply(m, { lines, to, end }, at = null) {
  const on = new Set(lines), all = askedOf(m);
  if (to === 'room') { keep(m, all.filter((x) => !on.has(x.at))); m.wordsOnly = at; return; }
  for (const x of all) if (on.has(x.at)) { if (to === 'aside') { x.aside = true; delete x.end; } else x.end = end; }
}

const listed = (rooms) => { const names = rooms.slice(0, NAMED_MAX).map((r) => `"${r.name}" (${r.id})`), more = rooms.length - names.length; return more > 0 ? `${names.join(', ')} and ${more} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] || ''; };
/** WHAT ITS AGENT IS TOLD with the lines, so that what becomes of its last words is no surprise. `rooms`: [{ id, name }] where the person waits by then, `typed`: in its own chat as well. '' : nowhere */
function tellOwed(rooms, { typed = false } = {}) {
  if (!rooms.length) return '';
  if (rooms.length === 1 && !typed) return `The user waits for your answer in ${listed(rooms)}. What you say last in this turn is put there as your last words. To answer there yourself: vibespace-team report ${rooms[0].id} "..."`;
  return `The user waits for your answer in ${listed(rooms)}${typed ? ', and here in your own chat' : ''}. Answer each group there: vibespace-team report <group> "...". What you say last in this turn stays in your own chat alone, since nobody could tell which of them it answers.`;
}
/** …and once, in a later turn that the person did not begin */
const tellWordsOnly = (rooms) => (rooms.length ? `In ${listed(rooms)} the user has had only the last words of a turn of yours, not a report. If there is more to say on it by now, say it there: vibespace-team report ${rooms.length === 1 ? rooms[0].id : '<group>'} "..." (told once)` : '');

/** the rows of this member, in the groups where the person wrote to it → [{ id, m, group }] */
const rowsOf = (groups, cid, at) => Object.values(groups || {}).filter((g) => g && !g.archivedAt && ofOneTeam(g)).map((group) => ({ id: group.id, group, m: memberOf(group, cid) || memberOf(group, memberNow(group, cid, at)) })).filter((r) => r.m && (askedOf(r.m).length || r.m.wordsOnly));

module.exports = { ENDS, ANSWERS_MAX, ASKED_MAX, askedOf, owed, whomAsks, note, tookIn, spoke, clipped, lastWords, settle, apply, tellOwed, tellWordsOnly, rowsOf };
