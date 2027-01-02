'use strict';
/**
 * record-reader.js — WHAT A WINDOW ASKS OF A RECORD (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * The newest screen, a page by its places, the map of the turns, a search: the answers a normalizer's list gives (src/message-window.js), by the very same rules, read from the rows. An answer costs what it brings and not what the conversation holds.
 *   · THE HUB'S OWN CARDS (a browser's, a proposal, the line of a cleared chat) are none of the conversation's lines: they stand in stores of the hub, and are handed to each ask (`laid`: { before: the row each stands in front of, card }, in their order). A place in the list
 *     counts them: it is a row's `ord` less one, and as many more as stand above it. Who asks hands the same ones for as long as its window has the list (src/server/record-view.js).
 * It opens nothing: the database is handed to it (src/record-worker.js), and it writes nothing.
 */
const crypto = require('crypto');
const FORM = require('./record-form.js');
const { MessageWindow } = require('./message-window.js');
const { sliceTextWindow, TEXT_WINDOW } = require('./text-window.js');

const PAGE_MOST = 2000, AT_ONCE = 500;
const rowsIn = (db) => Number(db.prepare('SELECT COALESCE(MAX(ord), 0) AS n FROM card').get().n);
const cards = (db, from, to, sessionId) => db.prepare('SELECT * FROM card WHERE ord > ? AND ord <= ? ORDER BY ord').all(from, to).map((r) => FORM.cardOf(r, { sessionId }));
const facts = (db) => Object.fromEntries(db.prepare('SELECT k, v FROM facts').all().map((r) => [r.k, JSON.parse(r.v)]));
/** a laid card's own place in the list: the rows in front of it, and those laid above it */
const placeOf = (x, i) => x.before - 1 + i;
/** the cards at the places from … to of the list */
function between(db, from, to, sessionId, laid) {
  const above = laid.filter((x, i) => placeOf(x, i) < from).length, its = laid.map((x, i) => ({ card: x.card, at: placeOf(x, i) })).filter((x) => x.at >= from && x.at < to), out = cards(db, from - above, to - above - its.length, sessionId);
  for (const x of its) out.splice(x.at - from, 0, x.card);
  return out;
}

/** …and what is said under them all: when the last was said, in which turn, and whether lines are missing somewhere */
const endOf = (db, n) => { const r = n ? db.prepare('SELECT turn FROM card WHERE ord = ?').get(n) : null, f = facts(db); return { till: Number(f.till) || 0, lastTurn: r ? Number(r.turn) : 0, holes: Number(f.holes) > 0 }; };
/** WHERE A CARD OF A TIME STANDS: in front of the first row that is not older, as a history lays it (src/normalizers.js convertWithCards); behind them all → for each time the row it stands before */
function places(db, { at }) {   // (one walk for all of them: from the oldest time on, for what is no younger than an older one stands no higher)
  const n = rowsIn(db), before = at.map(() => n + 1), turns = at.map(() => 0), want = at.map((t, i) => [t > 1 ? t : -Infinity, i]).sort((a, b) => a[0] - b[0]); let k = 0, turn = 0;
  if (want.length) for (const r of db.prepare('SELECT ord, ts, turn FROM card ORDER BY ord').iterate()) { for (; k < want.length && r.ts >= want[k][0]; k++) { before[want[k][1]] = Number(r.ord); turns[want[k][1]] = turn; } turn = Number(r.turn); if (k === want.length) break; }
  for (; k < want.length; k++) turns[want[k][1]] = turn;
  return { before, turns, total: n, ...endOf(db, n) };
}
/** the newest cards by the rule of every opening (src/text-window.js) → { messages, total, facts } */
function newest(db, { sessionId, opts = {}, laid = [], whole = false }) { const n = rowsIn(db) + laid.length; return withWants(db, { messages: sliceTextWindow(between(db, Math.max(0, n - Math.max(TEXT_WINDOW.maxRecords, Number(opts.maxRecords) || 0)), n, sessionId, laid), opts), total: n, facts: facts(db) }, { whole, sessionId }); }
/** …`limit` cards from a place on, as a list's `slice` gives them */
function page(db, { sessionId, offset = 0, limit = 50, laid = [], whole = false }) { const all = rowsIn(db) + laid.length, from = Math.min(all, Math.max(0, Math.floor(Number(offset)) || 0)), n = Math.max(0, Math.min(PAGE_MOST, Math.floor(Number(limit)) || 0)); return withWants(db, { messages: between(db, from, Math.min(all, from + n), sessionId, laid), total: all }, { whole, sessionId }); }
/** the turns for the map beside the chat, as a list's `turnMap` gives them: of each row it is asked whether it could open one, and only those are read */
function turns(db, { sessionId, laid = [] }) {
  const its = []; let last = -1, k = 0; const take = (x, turn) => { its.push(x); last = turn; }, above = (ord) => { for (; k < laid.length && laid[k].before <= ord; k++) { const c = laid[k].card, t = c.turnIndex ?? 0; if (!c.rewound && t !== last) take({ card: c, at: placeOf(laid[k], k) }, t); } };
  for (const r of db.prepare('SELECT ord, turn, kind, marks FROM card ORDER BY ord').iterate()) { const ord = Number(r.ord); above(ord); if (r.marks & FORM.MARKS.rewound) continue; if (r.turn === last && r.kind !== 'notice/own') continue; take({ ord, at: ord - 1 + k }, r.turn); }
  above(Infinity); const one = db.prepare('SELECT * FROM card WHERE ord = ?'), w = { messages: its.map((x) => x.card || FORM.cardOf(one.get(x.ord), { sessionId })), posOf: (i) => its[i].at }, out = [];
  for (const _ of MessageWindow.turnRows(w, out)) { /* its slices are of a loop that nobody waits for here */ }
  return { turns: out, total: rowsIn(db) + laid.length };
}
/** every card that holds these words, as a list's `search` gives them */
function search(db, { sessionId, q, laid = [] }) {
  const n = rowsIn(db) + laid.length, matches = [];
  for (let from = 0; from < n; from += AT_ONCE) { const w = { messages: between(db, from, Math.min(n, from + AT_ONCE), sessionId, laid), posOf: (i) => from + i, _extractText: MessageWindow.prototype._extractText, constructor: MessageWindow }; for (const _ of MessageWindow.matchRows(w, q, matches)) { /* as above */ } }
  return { matches, total: n };
}
/** WHAT IT TAKES TO READ THE CARDS OF AN ANSWER AGAIN WHOLE (src/card-whole.js): where in it those stand that were cut, by what each is known, and the places around them all → { at, wants, place, tills } | null: none was */
function wantsOf(db, messages, sessionId) {
  const at = [], wants = []; let low = Infinity, high = 0; const row = db.prepare('SELECT ord, native, role, ts, rest, body FROM card WHERE name = ?');
  messages.forEach((m, i) => { const r = m.cut > 0 ? row.get(FORM.nameOf(m.id, sessionId)) : null; if (!r) return; at.push(i); wants.push({ native: r.native, role: r.role, ts: Number(r.ts), rest: r.rest, kept: FORM.sideOf(JSON.parse(r.body)) }); low = Math.min(low, Number(r.ord)); high = Math.max(high, Number(r.ord)); });
  if (!at.length) return null; const of = (x) => JSON.parse(x.places), front = db.prepare('SELECT places FROM part WHERE ord < ? ORDER BY ord DESC LIMIT 1').get(low);
  return { at, wants, place: front ? of(front) : null, tills: db.prepare('SELECT places FROM part WHERE ord >= ? ORDER BY ord LIMIT 3').all(high).map(of).map(({ name, start }) => ({ name, start })) };
}
/** …for an answer that is asked for with them (`whole`) */
const withWants = (db, a, { whole, sessionId }) => (whole ? { ...a, whole: wantsOf(db, a.messages, sessionId) } : a);
/** the newest rows as the standing check lays them beside the hub's list (src/record-check.js; `cut`: a program with a file of its own, true or how it is told) → { rows: [{ kind, turn, parts }] } */
function tail(db, { n = 100, cut = false }) { const rows = db.prepare('SELECT turn, body FROM card ORDER BY ord DESC LIMIT ?').all(Math.min(PAGE_MOST, n)).reverse().map((r) => ({ turn: Number(r.turn), body: JSON.parse(r.body) })); return { rows: require('./record-check.js').rowsOf(rows, cut) }; }
/** WHAT WAS SAID, FOR THE FULL SEARCH (src/server/search-kept.js): the person's messages and the agent's, in their order behind the place `from`, each card with its words alone; SAID.rows of them, or SAID.chars characters, whichever comes first
 *  → { cards, next: the place behind the last one (null: that was all), mark: how this record stands: another one is another record by now, or has more } */
const SAID = Object.freeze({ rows: 500, chars: 512 * 1024 });
function said(db, { from = 0, sessionId = 'r' }) {
  const out = []; let at = Number(from) || 0, chars = 0, more = false;
  for (const r of db.prepare("SELECT * FROM card WHERE ord > ? AND role IN ('user', 'assistant') ORDER BY ord").iterate(at)) {
    if (out.length >= SAID.rows || chars >= SAID.chars) { more = true; break; } at = Number(r.ord); const c = FORM.cardOf(r, { sessionId }), words = (Array.isArray(c.content) ? c.content : []).filter((b) => b && b.type === 'text' && b.text);
    if (words.length) { out.push({ ...c, content: words }); chars += words.reduce((n, b) => n + b.text.length, 0); }
  }
  return { cards: out, next: more ? at : null, mark: crypto.createHash('sha256').update(JSON.stringify(db.prepare('SELECT k, v FROM meta ORDER BY k').all())).digest('hex').slice(0, 16) };
}
module.exports = { places, newest, page, turns, search, tail, said, SAID };
