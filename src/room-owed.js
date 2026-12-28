'use strict';
// WHAT A MEMBER OWES THE PERSON (row B-5418, 主开发 r18284: the owner's yes; lane bl-design), in the groups of a team alone (src/channel-groups.js ofOneTeam). PURE (CJS): only src/channel-groups.js, src/text-window.js, src/queue-chips.js and src/private-room.js.
//
// NOTHING SAYS WHICH MESSAGE A TURN ANSWERS, for several things ride one turn. So no turn is told apart from another. Kept instead, on the member's row in the group: `asked`, the lines that the person wrote to it there and that it has not answered, each { at, took?, into?, end?, endedAt?, aside? }:
//   at     the line's own instant in the group's log
//   took   its agent took the line in from here on (a report or a wake that a turn carried). Before that nothing is owed
//   into   it was handed into a turn that ran (Claude Code alone takes a line so). Whether that turn took it in is read off the chat's list (`seenAt`); where it did not, the line opens the turn after it, and what the turn before said last is no answer to it
//   end    how that turn ended, where it gave no answer: stopped | failed | silent (no word after the line); endedAt: when. Still owed, and answered by a line of its own there alone: a later turn is about something else. But for one, the hub's own «continue» of the turn that was cut (`goesOn`)
//   apart  its agent was told with the line that what it says last stays in its own chat (`tellOwed`, `isTold`). `settle` goes by that: who waits is asked as the line goes out, and the turn that carries it may be another one than the turn that runs then (a queue: Codex, the ACP programs; Claude Code where it comes too late)
//   aside  more than one place waited for that turn's words, so they stayed in its own chat (`settle`). Nothing is owed any more, and the line says where the answer is. 'terminal': it ran in one, where nobody hears a turn end (`tookIn`)
// …and `answers`: how many lines to the person it may still write there because the person wrote to it (ANSWERS_MAX, anew with each line). Whoever has the right to speak first asks nobody (src/server/groups-engine.js).
// Paid by a line of its own there that names no other member; else by the last words of its turn (src/server/room-answers.js). Such words are no report: `wordsOnly` keeps that, until the agent was told so once, or reported.
const { OWNER, memberOf, memberNow, ofOneTeam, queuedFor } = require('./channel-groups.js');
const { isTextCard } = require('./text-window.js');
const { QUEUE_CHIPS } = require('./queue-chips.js');
const { typedOn, lastSaid } = require('./private-room.js');

const ANSWERS_MAX = 3;     // lines a member may write there after the person wrote to it, without the right to speak first: «on it», what came of it, and one more
const ASKED_MAX = 20;      // the newest lines a row keeps: whoever wrote more than that without an answer is owed one all the same
const LOOK_BACK = 400;     // cards of a chat read from its end for a turn's last words
const NAMED_MAX = 3;       // groups named to the agent in one sentence
const ENDS = Object.freeze(['stopped', 'failed', 'silent']);

const askedOf = (m) => (m && Array.isArray(m.asked) ? m.asked.filter((x) => x && Number.isFinite(x.at)) : []);
/** what it took in and what waits for the end of that turn */
const waits = (x) => Number.isFinite(x.took) && !x.aside && !x.end, owed = (m) => askedOf(m).filter(waits);
/** …and what a turn left without an answer */
const cut = (m) => askedOf(m).filter((x) => !!x.end && !x.aside);
const keep = (m, list) => { if (list.length) m.asked = list.slice(-ASKED_MAX); else delete m.asked; };

/** Whom a line in the log asks: the person's, to whom it names, or to whom takes what names nobody (`raw.for`) → [conversation id] */
function whomAsks(group, rec) {
  const raw = (rec && rec.raw) || {}; if (!ofOneTeam(group) || !rec || !rec.author || rec.author.id !== OWNER || (raw.kind || 'message') !== 'message') return [];
  const named = (Array.isArray(rec.mentions) ? rec.mentions : []).filter((x) => x && x.id).map((x) => x.id); return named.length ? named : raw.for ? [raw.for] : [];
}
/** …written on their rows with the line itself */
function note(group, rec) { for (const id of whomAsks(group, rec)) { const m = memberOf(group, id); if (m) { keep(m, [...askedOf(m), { at: rec.at }]); m.answers = ANSWERS_MAX; } } }
/** A turn carried what stands up to `upTo`; `t`: an instant before the agent could answer it; `into`: it was handed into a turn that ran, or may have been · `terminal`: its agent runs in one, so what it says last is heard by nobody here. What waits in its queue still is not taken in */
function tookIn(m, upTo, t, { into = false, terminal = false } = {}) { for (const x of askedOf(m)) if (x.at <= upTo && !Number.isFinite(x.took) && !queuedFor(m, x.at)) { x.took = t; if (into) x.into = true; if (terminal) x.aside = 'terminal'; } }
/** ITS AGENT WAS TOLD, beside a line that it has now, what becomes of its last words (`tellOwed`, for every room in which the person waits: `rows`): the newest word counts. `apart`: they stay in its own chat */
function isTold(rows, apart) { for (const { m } of rows) for (const x of owed(m)) if (apart) x.apart = true; else delete x.apart; }
/** A LINE OF ITS OWN in that group: to the person where it names nobody (naming a member it speaks to that one). It answers whatever it took in, and is a report */
function spoke(m, rec) { if (!m || (Array.isArray(rec.mentions) && rec.mentions.length)) return; keep(m, askedOf(m).filter((x) => !Number.isFinite(x.took))); delete m.wordsOnly; if (m.answers > 1) m.answers -= 1; else delete m.answers; }

/** …no longer than a message may be → { text, cut? } */
function clipped(s, max) { if (Buffer.byteLength(s, 'utf-8') <= max - 8) return { text: s }; let n = Math.min(s.length, max - 8); while (Buffer.byteLength(s.slice(0, n), 'utf-8') > max - 8) n = Math.floor(n * 0.9); return { text: s.slice(0, n).replace(/[\uD800-\uDBFF]$/, '') + '…', cut: true }; }

/** THE LAST WORDS OF A TURN, as every chat's list holds them, whatever the program: the newest text of the agent from `since` on, none that came later than `until`, and none that it says behind a note of VibeSpace's: such a line keeps the books, and the answer stands above it (./private-room.js) → { text, ts, id } | null */
const lastWords = (cards, { since = 0, until = Infinity } = {}) => lastSaid(cards, { since, until, most: LOOK_BACK });

/** DOES A LINE THAT THE PERSON TYPED IN THIS CHAT WAIT THERE STILL, as a turn ended at `until`? By its own bubble: held for the next turn, or written to the one that ran and not read by it. That tool of the turn that ended later says nothing of such a line */
const HELD = new Set(['queued', 'handed', 'kept'].filter((k) => QUEUE_CHIPS[k]));
const waitsThere = (cards, until = Infinity) => (Array.isArray(cards) ? cards : []).slice(-LOOK_BACK).some((c) => !!c && c.role === 'user' && HELD.has(c.queueState) && Number(c.ts) <= until && !!typedOn(c));

/** WHAT CAME WHILE A TURN RAN: when did that turn take it in? Its program hands it to the model with the next request, so behind the first tool that ended after it: that instant, by the tool's own record (`resultAt`), else by the text that follows such a tool
 *  → ms | null: it did not, and what came opens the turn after this one. `t`: when it came · `until`: the turn's end */
function seenAt(cards, t, until = Infinity) {
  const list = Array.isArray(cards) ? cards : []; let hit = null, text = null; const first = (at) => { if (at > t && at <= until && (hit === null || at < hit)) hit = at; };
  for (let i = list.length - 1, n = 0; i >= 0 && n < LOOK_BACK; i--, n++) {
    const c = list[i], ts = Number(c && c.ts); if (!c || !(ts <= until)) continue;
    if (c.role === 'assistant' && ts > t && isTextCard(c)) text = ts;
    if (c.role === 'tool' && ts > t && text !== null) first(text);
    for (const b of Array.isArray(c.content) ? c.content : []) if (b && Number.isFinite(b.resultAt)) first(b.resultAt);
  }
  return hit;
}
/** Did the hub's own «continue» (src/server/auto-resume.js) begin the turn between two ends? */
function goesOn(cards, since, until) {
  const list = Array.isArray(cards) ? cards : []; let one = null;
  for (let i = list.length - 1, n = 0; i >= 0 && n < LOOK_BACK; i--, n++) { const c = list[i], ts = Number(c && c.ts); if (!c || !(ts <= until)) continue; if (ts <= since) break; if (c.role === 'user') one = c; }
  return !!one && one.originKind === 'auto-resume';
}

/** A TURN OF THIS MEMBER ENDED. `rows`: [{ id: the group's, m: its row there }] · `how`: stopped | failed, null: it ended well · `words`: lastWords, or 'unread': its chat's list is not at hand · `typed`: the person wrote in its own chat too since its turn before
 *  · `endAt`: the end's own stamp, where its record has one: a line taken in later belongs to the turn after it · `opened`: when that turn began · `cards`: its chat's list, for a line that was handed into a turn · `after`: the end that this turn goes on from by the hub's «continue»
 *  · `used`: the room that had these words already · `whole`: its list has all of that turn. In one that has not, what is not found is not known, so what was handed into it counts as its, and its words stay aside
 *  → [{ id, lines: [at], to: 'room' | 'aside' | 'end', end? }]: where the words go. ONE place waits: there. More than one: whose they are cannot be known, and what was meant for its own chat must not stand before the team, so they stay in that chat */
function settle(rows, { how = null, words = null, typed = false, endAt = null, opened = 0, cards = null, after = null, used = null, whole = true } = {}) {
  const until = Number.isFinite(endAt) ? endAt : Infinity, dark = (x) => !!x.into && !(opened > x.took) && !whole && seenAt(cards, x.took, until) === null;
  const from = (x) => (!x.into || opened > x.took || words === 'unread' || dark(x) ? x.took : seenAt(cards, x.took, until));   // from when on this turn had the line, null: never
  const of = (x) => (waits(x) || (!!x.end && !x.aside && after !== null && x.endedAt === after)) && x.took <= until && (how === 'stopped' || from(x) !== null);   // (a line that a stopped turn had not taken in yet: nobody can say whether its program kept it)
  const mine = rows.map(({ id, m }) => ({ id, lines: askedOf(m).filter(of) })).filter((r) => r.lines.length), ats = (l) => l.map((x) => x.at), out = [];
  if (how) return mine.map((r) => ({ id: r.id, lines: ats(r.lines), to: 'end', end: how }));
  const under = (x) => words === 'unread' || (!!words && words.ts >= from(x)), heard = mine.map((r) => ({ id: r.id, lines: r.lines.filter(under) })).filter((r) => r.lines.length), alone = heard.length === 1 && !typed && words !== 'unread' && !heard[0].lines.some((x) => x.apart || dark(x)) && (!used || used === heard[0].id);
  for (const r of heard) out.push({ id: r.id, lines: ats(r.lines), to: alone ? 'room' : 'aside' });
  for (const r of mine) { const left = r.lines.filter((x) => !under(x)); if (left.length) out.push({ id: r.id, lines: ats(left), to: 'end', end: 'silent' }); }
  return out;
}
/** …and written on its row. `at`: the words' own instant in the log, where they went there · `endedAt`: when the turn ended */
function apply(m, { lines, to, end }, at = null, endedAt = null) {
  const on = new Set(lines), all = askedOf(m);
  if (to === 'room') { keep(m, all.filter((x) => !on.has(x.at))); m.wordsOnly = at; return; }
  for (const x of all) if (on.has(x.at)) { if (to === 'aside') { x.aside = true; delete x.end; delete x.endedAt; delete x.apart; } else { x.end = end; if (Number.isFinite(endedAt)) x.endedAt = endedAt; } }
}

/** THE GROUP IS OF THE TEAM NO MORE (somebody left it, one of another place came in, the team was put away), or is again: no turn's last words answer there what was taken in before. Its answer stands in the agent's own chat, and the line says so → the row, the very same where nothing waited */
const letGo = (m) => (owed(m).length ? { ...m, asked: askedOf(m).map((x) => (waits(x) ? { ...x, aside: true } : x)) } : m);

const listed = (rooms) => { const names = rooms.slice(0, NAMED_MAX).map((r) => `"${r.name}" (${r.id})`), more = rooms.length - names.length; return more > 0 ? `${names.join(', ')} and ${more} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] || ''; };
/** WHAT ITS AGENT IS TOLD with the lines, so that what becomes of its last words is no surprise. `rooms`: [{ id, name }] where the person waits by then, `typed`: in its own chat as well, `left`: where a turn of its ended without an answer, so that no turn's last words go there any more · `terminal`: it runs in one. '' : nowhere */
function tellOwed(rooms, { typed = false, left = [], terminal = false } = {}) {
  if (!rooms.length) return '';
  const old = left.length ? ` In ${listed(left)} a line of the user stands without an answer, since your turn ended before you gave one. Answer it there yourself: vibespace-team report ${left.length === 1 ? left[0].id : '<group>'} "..."` : '';
  if (terminal) return `The user waits for your answer in ${listed(rooms)}. You run in a terminal, so nothing of what you say here is put there. Answer there yourself: vibespace-team report ${rooms.length === 1 ? rooms[0].id : '<group>'} "..."${old}`;
  if (rooms.length === 1 && !typed) return `The user waits for your answer in ${listed(rooms)}. What you say last in this turn is put there as your last words. To answer there yourself: vibespace-team report ${rooms[0].id} "..."${old}`;
  return `The user waits for your answer in ${listed(rooms)}${typed ? ', and here in your own chat' : ''}. Answer each group there: vibespace-team report <group> "...". What you say last in this turn stays in your own chat alone, since nobody could tell which of them it answers.${old}`;
}
/** …and once, in a later turn that the person did not begin */
const tellWordsOnly = (rooms) => (rooms.length ? `In ${listed(rooms)} the user has had only the last words of a turn of yours, not a report. If there is more to say on it by now, say it there: vibespace-team report ${rooms.length === 1 ? rooms[0].id : '<group>'} "..." (told once)` : '');

/** the rows of this member, in the groups where the person wrote to it → [{ id, m, group }] */
const rowsOf = (groups, cid, at) => Object.values(groups || {}).filter((g) => g && !g.archivedAt && ofOneTeam(g)).map((group) => ({ id: group.id, group, m: memberOf(group, cid) || memberOf(group, memberNow(group, cid, at)) })).filter((r) => r.m && (askedOf(r.m).length || r.m.wordsOnly));

module.exports = { ENDS, ANSWERS_MAX, ASKED_MAX, askedOf, owed, cut, whomAsks, note, tookIn, isTold, spoke, clipped, lastWords, seenAt, waitsThere, goesOn, settle, apply, letGo, tellOwed, tellWordsOnly, rowsOf };
