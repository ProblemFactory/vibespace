'use strict';
// WHAT CLAUDE WAS TOLD, AGAINST WHAT WAS PRESSED (row B-1c52: the third mode, Chat (interactive)), PURE. A reply goes out as we spell it, and the program
// drops a field it does not know without a word: an answer may then arrive as another one, or a No as nothing at all. What Claude reads is the result row
// of that very call in the conversation's own file, so that row is asked, once an answer went out, whatever the version of the program.
//   a question   its row holds the pairs "question"="answer" (measured; the sentence round them differs, so nothing is concluded from it)
//   a No         its row is an error, with our own words or the program's own sentence for one; behind a tool that ran it is none, or begins with its exit code (a person's own words may begin so too: a row that holds what was sent, and nothing else, is the No)
// Nothing else is judged: behind a yes the tool runs, or the program's own dialog stands, which the facts say. WHERE NO ROW STANDS NOTHING IS CLAIMED: «not
// there yet» is no mismatch, and that it is right is said nowhere either.
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** the same whatever the order of its fields */
const canon = (v) => (Array.isArray(v) ? v.map(canon) : plain(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const partsOf = (row, type) => (row && row.message && Array.isArray(row.message.content) ? row.message.content.filter((c) => plain(c) && c.type === type) : []);
const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (plain(x) && typeof x.text === 'string' ? x.text : '')).join('\n') : '');

/** THE RESULT OF ONE CALL → { text, error, row } or null (not there, or not that call). `rows` = rows of the file, in their order. The program's ask names no id of its call: it is one of this tool with this input that was written before somebody pressed (`at`, a time of the same machine) and had no result by then. Where two such stand there (a reply that makes the very same call twice), nobody can say which of them was answered */
function resultOf(rows, { tool, input, at = Infinity }) {
  const ids = new Set(); for (const r of rows) if (r && !r.isSidechain && !(Date.parse(r.timestamp) > at)) for (const c of partsOf(r, 'tool_use')) if (c.name === tool && same(c.input, input)) ids.add(c.id);
  for (const r of rows) if (r && Date.parse(r.timestamp) < at) for (const c of partsOf(r, 'tool_result')) ids.delete(c.tool_use_id);
  if (ids.size !== 1) return null; for (const r of rows) for (const c of partsOf(r, 'tool_result')) if (ids.has(c.tool_use_id)) return { text: textOf(c.content), error: c.is_error === true, row: r };
  return null;
}
const RAN = /^Exit code \d/;   // …how the row of a command begins that ran and failed (recorded)
const bare = (s) => String(s).replace(/\s+/g, ' ').trim();
/** is it what was pressed → null: it is, or nobody can say · { kind: 'question' | 'refusal', words: what Claude got }. `reply` = what src/interactive-acts.js answer made of the press.
 *  A No: only a tool that surely ran was not refused; an error in words nobody knows may be the refusal of another version. An answer: another one only where its row names the question with another answer, or holds the words of the answer nowhere */
function otherThan(result, reply) {
  if (!result || !plain(reply)) return null; const { text, error, row } = result, all = bare(text), other = (kind) => ({ kind, words: all.slice(0, 400) });
  if (reply.allow !== true) { const sent = bare(reply.message || ''); return error && (!RAN.test(all) || (sent && all === sent)) ? null : other('refusal'); }
  const said = plain(reply.input) && plain(reply.input.answers) ? reply.input.answers : null; if (!said) return null;
  const got = plain(row.toolUseResult) && plain(row.toolUseResult.answers) ? row.toolUseResult.answers : {};
  return Object.entries(said).every(([q, a]) => { const pair = `"${bare(q)}"="`; return all.includes(`${pair}${bare(a)}"`) || got[q] === a || (!all.includes(pair) && got[q] === undefined && all.includes(bare(a))); }) ? null : other('question');
}

module.exports = { resultOf, otherThan };
