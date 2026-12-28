'use strict';
// WHAT A MEMBER OF A TEAM IS TOLD OF THE TEAM'S MATERIAL BY ITSELF (row B-5418; the owner's word on teams, 主开发 r18278, lane bl-design). PURE.
//
// The material of a team is the Context table of its Task Group: its own rows, those of the groups it names, those of the groups it stands in. Every member is told all of it, at its start and in its turns. The person, whoever leads and
// whoever was given the right `context` over a member pick for that one: all of it, these rows alone, or nothing by itself. The choice stands in the team's record, in the member's row (src/team-record.js `told`).
//   A ROW IS NAMED BY THE KEY src/task-groups.js HAS IT BY (`k`), which says from which table it comes, AND IT IS ITS PATH: one that moves between the team's own table and that of a group above it, or of one it names, has another key there and
//   stays chosen (src/team-record.js `keysOf`, which the page asks as well). One that comes to the table later is not told to a member with a choice of rows: nobody chose it. One that goes drops out by itself.
//   IT SAYS WHAT IS TOLD, NEVER WHAT MAY BE READ. A member that looks for itself (`vibespace-task show`) finds the whole table.
//   NOTHING BY ITSELF takes the group out of the starts and the turns of that one: its table, what it is about, its log. Its place in the team is told by another road (src/team-told.js), and so are its messages.
//   A CHOICE THAT CHANGED IS TOLD AT THE NEXT TURN like a table that changed: the mark of the choice (`markOf`) stands in the signature that a conversation keeps of what it was told.
const { createHash } = require('node:crypto');
const { keysOf } = require('./team-record.js');

/** the rows a table can be picked by, of `items` (src/task-groups.js _toldRows): each with its key, how its table writes it, where it points and from which group it comes */
const choices = (items) => items.filter((it) => !it.head && !it.gone && it.row && it.row.path).map((it) => ({ k: it.k, path: it.row.path, at: (it.x && it.x.abs) || null, note: it.row.note || '', from: it.from ? { id: it.from.id, title: it.from.title } : null }));
/** a choice as it stands on the table of now (`rows()` is asked for a choice of rows alone) */
const standing = (choice, rows) => (!choice || choice.off ? choice || null : { only: keysOf(choice, rows()) });
/** those of `items` that `choice` leaves: a group's line stands while one of its rows does, and says how many; `part`: that group has more */
function narrowed(items, choice) {
  if (!choice) return items; const only = new Set(keysOf(choice, choices(items))), out = []; let head = null, its = [];
  const end = () => { if (its.length) out.push({ ...head, n: its.length, ...(its.length < head.n ? { part: true } : {}) }, ...its); head = null; its = []; };
  for (const it of items) { if (it.head) { end(); head = it; } else if (head && it.from) { if (only.has(it.k)) its.push(it); } else { end(); if (only.has(it.k)) out.push(it); } }
  end(); return out;
}

const MARK = '?told=';
/** the mark of a choice of rows among the entries of a signature; '' = all of it */
const markOf = (choice) => (choice && !choice.off ? MARK + createHash('sha1').update(JSON.stringify([...choice.only].sort())).digest('hex').slice(0, 12) : '');
const marked = (sig, mark) => [sig, mark].filter(Boolean).join('|');
const markIn = (sig) => (typeof sig === 'string' && sig.split('|').find((e) => e.startsWith(MARK))) || '';
/** …and that signature without it (what is no text stays what it is) */
const unmarked = (sig) => (typeof sig === 'string' && sig.includes(MARK) ? sig.split('|').filter((e) => !e.startsWith(MARK)).join('|') : sig);

/** WHICH ROWS SOME WORDS MEAN, as an agent says them: `all`, `none`, or rows with commas between them, each by how the table writes it, by where it points, or by its last name where only one has that → { ok, choice, rows } | { ok: false, code, why } */
function choiceFrom(text, rows) {
  const no = (code, why) => ({ ok: false, code, why }), said = String(text == null ? '' : text).trim(), low = said.toLowerCase(), trim = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p), last = (p) => trim(p).split('/').pop();
  const has = rows.length ? `its rows are ${rows.slice(0, 20).map((r) => r.path).join(', ')}${rows.length > 20 ? `, and ${rows.length - 20} more` : ''}` : 'it has no rows now'; if (!said) return no('what_missing', `say what it is told: all, none, or rows of the team's Context table with commas between them (${has})`);
  if (low === 'all') return { ok: true, choice: null, rows: [] }; if (low === 'none') return { ok: true, choice: { off: true }, rows: [] };
  const find = (word) => { const w = trim(word), whole = rows.filter((r) => trim(r.path) === w || (r.at && trim(r.at) === w)); return whole.length ? whole : rows.filter((r) => last(r.path) === w); };
  const got = []; for (const word of find(said).length ? [said] : said.split(',').map((s) => s.trim()).filter(Boolean)) {
    const hits = find(word), at = new Set(hits.map((r) => r.at || r.path)); if (!hits.length) return no('no_such_row', `the team's Context table has no row "${word.slice(0, 200)}": ${has}`); if (at.size > 1) return no('row_unclear', `"${word.slice(0, 200)}" means ${at.size} rows (${hits.map((r) => r.path).join(', ')}): name one by its path`);
    for (const r of hits) if (!got.includes(r)) got.push(r);
  }
  return got.length ? { ok: true, choice: { only: got.map((r) => r.k) }, rows: got } : no('what_missing', `say what it is told: all, none, or rows of the team's Context table with commas between them (${has})`);
}
/** …what a choice comes to on the table of now → 'all' | 'none' | [the rows, as the table writes them] */
const saidOf = (choice, rows) => { if (!choice) return 'all'; if (choice.off) return 'none'; const keys = keysOf(choice, rows); return rows.filter((r) => keys.includes(r.k)).map((r) => r.path); };

module.exports = { choices, keysOf, standing, narrowed, markOf, marked, markIn, unmarked, choiceFrom, saidOf };
