'use strict';
// THE TALK OF THE PERSON WITH ONE MEMBER OF A TEAM (row B-5418, 主开发 r18284 / r18288: the owner's yes; lane bl-design). PURE (CJS). It is a VIEW, never a second copy: what the person typed in that member's own chat, the last words of each such turn, and what the
// member reported to the person alone (the lines of its small group: src/team-room.js `alone`). Read by src/server/private-rooms.js from the chat's list in memory, or from its file; nothing of it is kept.
//
// WHAT IS NOT TALK: a command (/compact), a line run in the program's shell, a continue after a limit, whatever another conversation or a job sent, VibeSpace's own notes. Who typed a card is the tree's one verdict (src/assistant-note.js personRow).
// WHICH WORDS ANSWER WHAT THE PERSON TYPED: the newest text of the agent before the next card in a person's place that begins something else. A note of VibeSpace's that follows words ends them, and so does one of a hook of the person's own (the reminder at a turn's end asks for bookkeeping, and what is
// said behind it is no answer); one that comes before any words does not, nor does a continue, a summary, or the context a program adds by itself. What somebody else wrote INTO the turn as it ran ends nothing either: the turn goes on, and says its last words behind it; where it
// waited instead and began a turn of its own, that turn's first card says so (`turnStart`), and there it ends. `late`: a program that is handed a message, and whose card of it is drawn a moment later
// (its peerDelivery is an inbox): there an answered line ends too where the list says nothing of what began the turn. In the others such a card stands in front of its turn, and a turn without one is the program's own: Codex goes on with a goal so, and says its last words on the person's line. Where that leaves none, none is shown: words are left out sooner than laid under the wrong line.
const { personRow, userNoteOf, isClaudesOwnText } = require('./assistant-note.js');
const { parseReply } = require('./inbox-reply-text.js');
const { isTextCard } = require('./text-window.js');
const { localCommandText } = require('./turn-state.js');
const { readMark } = require('./to-user.js');

const TURNS_MAX = 50;      // turns of the person's a page
const NEAR = 40, FAR = 200;   // lines of a file read from a turn's end for its last words: first, and once more where none stood there
const SAME_MS = 10 * 60e3;   // how far two clocks may be apart on one and the same line

const textOf = (m) => (Array.isArray(m.content) ? m.content : []).filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n\n').trim();
/** …of the agent's own, without the line that says they are for the person (./to-user.js) → { text, to?: they are }. `to` counts in a turn that somebody else began: what answers the person is shown either way */
const wordsOn = (c) => { const m = readMark(textOf(c)); return { text: m.text.trim(), ...(m.marked ? { to: true } : {}) }; };
/** the question that an answer stands to, as the person asked for it reads it: without the lines that say when it was filed and what its parts are called, which its agent reads (src/inbox-reply.js composeReply) */
const askedOn = (quote) => { const l = String(quote).split('\n'), i = l.indexOf('detail:'); if (/^filed .+ · urgency \w+$/.test(l[0])) l[0] = null; if (i > 0) l[i] = null; if (l.length > 1 && /^options: /.test(l[l.length - 1] || '')) l.pop(); return l.filter((x) => x !== null).join('\n').trim(); };
/** what Claude Code writes in a person's place and the record says nothing of: the line beside a picture its agent read, and what its mark for other people's words stands before (./assistant-note.js, the one definition: B-2cab) */
const ownLine = (m) => m.typed !== true && !m.originKind && isClaudesOwnText(textOf(m));
/** what the person typed on this card → { text, quote? (of the question it answers), pictures? } | null: none of a person's talk */
function typedOn(m) {
  if (!m || m.role !== 'user' || m.rewound) return null;
  const who = personRow(m); if (!who.person || who.why === 'command') return null;
  if (m.typed && localCommandText(textOf(m))) return null;   // (one typed from here stands in the list as its bare words until the program has written it down as a command)
  const raw = textOf(m), ans = who.why === 'tray-answer' ? parseReply(raw) : null, pictures = (Array.isArray(m.content) ? m.content : []).filter((b) => b && b.type === 'image').length, text = ans ? ans.reply.trim() : raw;
  return text || pictures ? { text, ...(ans && ans.quote ? { quote: askedOn(ans.quote), ...(ans.id ? { ask: ans.id } : {}) } : {}), ...(pictures ? { pictures } : {}) } : null;
}
/** may this card hold the agent's last words? A text that it is still writing is none yet: half a sentence, and it stands in the list from its first letters on */
const saysOn = (c) => c.role === 'assistant' && c.status !== 'streaming' && isTextCard(c);
/** will it stand in the room, as it is typed now? */
const isTalk = (text) => !!typedOn({ role: 'user', typed: true, content: [{ type: 'text', text }] });
/** a card in a person's place that nobody typed: does it end what was open? 'no' (it is passed over, and what ran goes on), 'rode' (it came along with what ran, and says nothing of it), 'words' (it ends the words where there are some), 'stopped', 'held' (a hold cut what the program began by itself, src/message-window.js heldCutOf: what stands before it was over), 'yes' */
function endsBy(why, own = false) { return why === 'note' ? 'words' : why === 'interrupt' ? 'stopped' : ['auto-resume', 'compact', 'attachment'].includes(why) || (why === 'notification' && own) ? 'no' : 'yes'; }
/** what a hook of the person's own says as the agent stops: a note like VibeSpace's, whatever it asks for */
const HOOK_RE = /^\s*Stop hook feedback:/, hookSaid = (c) => HOOK_RE.test(textOf(c)) && personRow(c).why === 'notification';
/** …and what Claude Code writes as another model is picked while it works, three lines: a caveat, the command, its answer. A press in the page (or the lock that puts the model back) makes them, and no turn begins with any of the three. What a command answers begins none whatever the command; the others of them are the person's own, and run when nothing else does. In a file's map a command stands as `/name args` */
const LOCAL_RE = /^\s*(?:<local-command-|(?:<command-message>[^<]*<\/command-message>\s*)?<command-name>\s*\/?model\s*<\/command-name>|\/model(?:\s|$))/;
/** ONLY A CARD THAT BEGAN A TURN OF ITS OWN ENDS THE PERSON'S, and where nothing says that it did, it did not (row B-c171: the answers of a lead were laid under no question, for the messages of its groups that came along with the person's own words passed for the next turn). These begin none:
 *  the messages of a group that a turn's hook brought in (their card's name says so: src/group-card.js cardId; one that woke the conversation has another), what VibeSpace says there by itself, and a line of the program's own that names nobody (`LOCAL_RE`; what a line in its shell printed, by the list's word `startsTurn`). Where the list says that a turn begins with it (`turnStart`), it does */
const rodeIn = (m) => ownLine(m) || (m.turnStart !== true && ((!!m.peerGroup && /:gm:/.test(m.id || '')) || m.ownNotice === true || (!m.originKind && (m.synthetic === true || (m.typed !== true && (m.startsTurn === false || LOCAL_RE.test(textOf(m))))))));
const endOf = (m) => { if (m.summary === true) return 'no'; if (userNoteOf(m) || hookSaid(m)) return 'words'; if (m.heldCut) return 'held'; if (m.synthetic && m.startsTurn === false) return 'no';   // (the program's line beside a picture, a skill's text)
  if (rodeIn(m)) return personRow({ ...m, synthetic: false }).why === 'interrupt' ? 'stopped' : 'rode'; const who = personRow(m); return who.person ? 'yes' : endsBy(who.why, m.originKind === 'program-note'); };

/** THE PERSON'S STOP AS A ROW OF THE LIST: all that there is of it where a program writes no line of its own (Codex, and whoever speaks ACP). Claude has that row behind its line, which ended the turn already, and a hold's cut is no stop (`heldCut`: that row has no name) */
const stopRow = (c) => !!c && c.role === 'system' && !c.rewound && Array.isArray(c.content) && !!c.content[0] && (c.content[0].row || {}).code === 'interrupted';

/** A CHAT'S LIST, as all four programs fill it → its turns that the person began, the oldest first: [{ at, card, text, quote?, pictures?, said: { text, at, card } | null, until: when something else began (Infinity: nothing yet), stopped? }]. `late`: the head */
function turnsOf(cards, { late = false } = {}) {
  const out = []; let open = null, shut = false, rode = false, goesOn = false, fresh = false, told = false;   // `fresh`: nothing was done yet since the person's words, and no row says how it ended: what comes in that moment came into their turn, also where the list, which has not heard yet that it runs, takes it for the beginning of one
  const end = (at, how) => { if (open) { open.until = at; if (how) open.stopped = true; } open = null; shut = rode = goesOn = fresh = false; };
  for (const c of Array.isArray(cards) ? cards : []) {
    const at = Number(c && c.ts); if (!c || !Number.isFinite(at)) continue;
    if (c.turnStart === true && c.role !== 'user') { if (rode || (late && !goesOn && open && open.said)) end(at); goesOn = false; }   // (`late`: …the agent begins a turn of its own accord, by all that the list says: what is written there answers another line)
    if (c.role === 'user') {
      if (!c.content || (Array.isArray(c.content) && c.content.some((b) => b && b.type === 'tool_result'))) continue;
      const t = typedOn(c); if (t) { end(at); out.push(open = { at, card: c.id || null, ...t, said: null, until: Infinity }); fresh = true; continue; }
      const how = endOf(c); if (how === 'yes' && (fresh || c.turnStart === false)) rode = true; else if (how === 'yes' && c.midTurn === true && c.turnStart !== true) rode = true; else if (how === 'no' && c.midTurn === true) goesOn = true; else if (how === 'yes' || how === 'stopped' || how === 'held') { end(at, how === 'stopped'); told = how === 'stopped'; } else if (how === 'words' && open && open.said) shut = true;
    } else if (stopRow(c)) { if (told) told = false; else end(at, true);   // (`told`: the row of a stop that the program's own line told already, also where the next words stand between the two)
    } else { if (c.role !== 'system') told = false; if (c.role !== 'system' || (Array.isArray(c.content) && c.content[0] && (c.content[0].row || c.content[0].heldCut))) fresh = false; if (open && !shut && saysOn(c)) { const w = wordsOn(c); if (w.text) open.said = { ...w, at, card: c.id || null }; } }
  }
  return out;
}
/** THE LAST TURN THAT THE PERSON BEGAN in it, looked for from its end, so a long chat is not read for it. `until`: no card that came later → that turn, as turnsOf has it | null: none among the newest `most` cards */
function lastTurn(cards, { until = Infinity, most = 4000, late = false } = {}) {
  const list = Array.isArray(cards) ? cards : [], by = (c) => !(Number(c && c.ts) > until); for (let i = list.length - 1, n = 0; i >= 0 && n < most; i--, n++) if (by(list[i]) && typedOn(list[i])) return turnsOf(list.slice(i).filter(by), { late }).pop() || null; return null;
}
/** THE LAST WORDS OF ONE TURN, by the same rule (src/room-owed.js, for the groups of a team): the newest text of the agent between `since` and `until`, but for what it says behind a note of VibeSpace's, or of a hook of the person's own, that followed words. What somebody writes into the turn after such a note is worked on again, and those words count → { text, ts, id } | null */
function lastSaid(cards, { since = 0, until = Infinity, most = Infinity } = {}) {
  const list = Array.isArray(cards) ? cards : []; let said = null, shut = false;
  for (const c of most < list.length ? list.slice(-most) : list) {
    const ts = Number(c && c.ts); if (!c || !(ts >= since) || !(ts <= until)) continue;
    if (c.role === 'user') { if (!c.content || (Array.isArray(c.content) && c.content.some((b) => b && b.type === 'tool_result'))) continue; const how = typedOn(c) ? 'yes' : endOf(c); if (how === 'words') shut = shut || !!said; else if (how !== 'no' && how !== 'rode') shut = false; }
    else if (!shut && saysOn(c)) { const w = wordsOn(c); if (w.text) said = { ...w, ts, id: c.id || null }; }
  }
  return said;
}
/** WHAT THE AGENT MARKED FOR THE PERSON AT THE END OF A TURN THAT SOMEBODY ELSE BEGAN, the last one that there is by `until` → as lastTurn has a turn | null: the person began it (lastTurn has it), or its last words have no mark */
function lastMarked(cards, { until = Infinity, most = 4000 } = {}) {
  const list = Array.isArray(cards) ? cards : []; let from = 0, at = 0;
  for (let i = list.length - 1, n = 0; i >= 0 && n < most; i--, n++) {
    const c = list[i]; if (!c || c.role !== 'user' || !c.content || Number(c.ts) > until || (Array.isArray(c.content) && c.content.some((b) => b && b.type === 'tool_result'))) continue;
    if (typedOn(c)) return null; if (endOf(c) === 'yes' && c.turnStart !== false && (c.midTurn !== true || c.turnStart === true)) { from = i; at = Number(c.ts) || 0; break; }
  }
  const said = lastSaid(list.slice(from), { since: at, until, most }); return said && said.to ? { at: at || said.ts, card: null, text: '', said: { text: said.text, at: said.ts, card: said.id, to: true }, until: Infinity } : null;
}
/** …the last words among some cards alone (a stretch of a file) */
function wordsIn(cards) { for (let i = (cards || []).length - 1; i >= 0; i--) { const c = cards[i], w = c && c.role === 'assistant' && isTextCard(c) ? wordsOn(c) : null; if (w && w.text) return { ...w, at: Number(c.ts) || 0, card: c.id || null }; } return null; }

/** a row of a file's map, by the same rule → endOf's words | 'typed'. (A message that a program took into its running turn has a row only where a person typed it, so any other row that is not passed over began a turn. A machine whose device program is older than B-2cab says of such a line neither that it is the program's nor that a person pasted it, `said`: it is the program's, as nearly every one is) */
const rowHow = (r) => (r.note || (r.other === 'notification' && HOOK_RE.test(r.preview || '')) ? 'words' : r.isCompact || ((!r.other || r.other === 'notification') && ((isClaudesOwnText(r.preview) && !r.said) || LOCAL_RE.test(r.preview || ''))) ? 'no' : r.other ? endsBy(r.other) : 'typed');
/** THE SAME OF A FILE, by its map of turns (src/transcript-service.js fullTurnmap, with what was typed into a running turn: [{ line, ts, note?, other?, isCompact?, mid?, picture? }]) → the turns a person may have typed, the newest first, between `since` and `before`: [{ line, at, until, stopped?,
 *  ends: [the lines at which words may end, in the order they are looked for] }]. `total`: the file's lines */
function stretches(rows, { total, since = 0, before = Infinity } = {}) {
  const out = []; let open = null; const end = (r, how) => { if (open) { open.ends.push(r ? r.line : total); open.until = r ? Number(r.ts) || open.at : Infinity; if (how) open.stopped = true; } open = null; };
  for (const r of rows || []) {
    const how = rowHow(r);
    if (how === 'typed') { end(r); open = { line: r.line, at: Number(r.ts) || 0, until: Infinity, ends: [] }; out.push(open); }
    else if (how === 'words') { if (open) open.ends.push(r.line); } else if (how !== 'no') end(r, how === 'stopped');
  }
  end(null); return out.filter((t) => t.at >= since && t.at < before).reverse();
}
/** THE FILE'S TURNS ABOVE A CHAT'S LIST, both the newest first, without those the list has itself: the program, or another machine's clock, may stamp the very same line a little earlier than this hub did. Told by their words, in their order */
function above(own, rest) {
  const words = (t) => (t.marked ? `\n${t.said.text}` : t.text), same = (a, b) => words(a) === words(b) && Math.abs(a.at - b.at) < SAME_MS;
  for (let k = Math.min(own.length, rest.length); k > 0; k--) if (rest.slice(0, k).every((t, i) => same(t, own[own.length - k + i]))) return rest.slice(k);
  return rest;
}
/** …and which lines are read for one end, the nearest first → [[from, to), …]. `after`: the line behind which they lie */
function looksFor(after, end) { const near = Math.max(after + 1, end - NEAR), far = Math.max(after + 1, end - FAR); return [[near, end], [far, near]].filter(([a, b]) => b > a); }

const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** ONE PAGE, the oldest first, in the form of a group's records. `turns`: whatever sources were read (`marked`: words that the member marked for the person at the end of a turn that somebody else began, ./to-user.js: a line of its own, as the page of the talk has it), `reports`: the records of the small group; each `{ list, floor }`, whole down to `floor` (-Infinity: nothing stands before it). Nothing older than what BOTH hold is shown,
 *  for a page with a hole in it says that nothing was said there. A turn in which the member reported there shows the report, and its last words `behind` a press; `newest`: nothing came after that turn, so while it runs these are not its last ones yet. → { records, more, next: what the next page is asked `before` } */
function page({ turns, reports, before = Infinity, person, member }) {
  const floor = Math.max(turns.floor, reports.floor), out = [];
  const line = (id, at, author, text, raw) => ({ id, vendorId: id, at, author, text, mentions: [], raw: { kind: 'message', chat: true, ...raw } });
  for (const t of turns.list) {
    if (t.marked) { if (!reports.list.some((r) => flat(r.text) === flat(t.said.text) && Math.abs(r.at - t.at) < SAME_MS)) out.push(line(`pm-${t.at.toString(36)}`, t.at, member, t.said.text, { marked: true, ...(t.said.card ? { card: t.said.card } : {}), ...(t.said.cut ? { cut: true } : {}) })); continue; }   // (the same words told both ways stand once, as on the page)
    out.push(line(`pt-${t.at.toString(36)}`, t.at, person, t.text, { ...(t.card ? { card: t.card } : {}), ...(t.quote ? { quote: t.quote } : {}), ...(t.pictures ? { pictures: t.pictures } : {}), ...(t.cut ? { cut: true } : {}), ...(t.stopped && !t.said ? { stopped: true } : {}) }));
    if (t.said) out.push(line(`pw-${t.at.toString(36)}`, Math.max(t.said.at, t.at), member, t.said.text, { words: true, ...(t.said.card ? { card: t.said.card } : {}), ...(t.said.cut ? { cut: true } : {}), ...(t.stopped ? { stopped: true } : {}), ...(reports.list.some((r) => r.at >= t.at && r.at < t.until) ? { behind: true, ...(t.until === Infinity ? { newest: true } : {}) } : {}) }));
  }
  const records = [...out, ...reports.list].filter((r) => r.at >= floor && r.at < before).sort((a, b) => a.at - b.at);
  return { records, more: floor > -Infinity, next: floor > -Infinity ? floor : null };
}

module.exports = { TURNS_MAX, textOf, typedOn, saysOn, endOf, endsBy, stopRow, rowHow, isTalk, turnsOf, lastTurn, lastSaid, lastMarked, wordsOn, wordsIn, stretches, above, looksFor, page };
