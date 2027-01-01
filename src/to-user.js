'use strict';
// «THESE WORDS ARE FOR THE PERSON» (the owner, 2026-12-31 and 2027-01-01; 主开发 r19942 to r19946). PURE, imports nothing: the hub and the page read a mark by this one rule.
//
// The talk with a team shows the last words of a turn that the person began. An agent has more to say than answers: what came of a job it was told to do, a reminder at an hour, first what it does and later what came of it. So it says by itself which words are for the person: the line `<!-- to-user -->`, alone, at
// the head of its message. From there on it is a message to them, whoever began that turn, and however many came before it (src/talk-said.js). `vibespace-team report user` says the same from the middle of a turn, or from a script.
//   WHY A COMMENT OF HTML: no program's Markdown draws one, so a place that forgot to take it off shows nothing; and it has nothing to do with «@», by which members call each other.
//   WHERE IT COUNTS: in the agent's OWN text alone, and only as the first line that has words. How many spaces are in it, and capital letters, make no difference; words may follow on the same line. Inside a fence, behind four spaces, in a quote, further down: it is a word like any other, so passing on what somebody
//   else wrote says nothing to the person. With no words behind it there is nothing to say.
//   IT IS DRAWN NOWHERE (`unmarked`): not in the talk, in the chat itself, in a group, in what is copied. While a message is being written its first letters may yet become the mark: until that is sure nothing of it is drawn (`mayBe`).
// WHO IS TAUGHT IT is another file's (src/team-told.js). One outside a team that writes it all the same has the line taken off, and nothing else.
const MARK = '<!-- to-user -->';
const HEAD_RE = /^(?:[^\S\n]*\n)*(?: {0,3})<!--\s*to-user\s*-->[^\S\n]*\n?/i;
const PRESSED = MARK.replace(/ /g, '');

/** `text`, as an agent wrote it → { marked: are these words for the person?, text: without the mark }. A mark alone marks nothing, and is gone all the same */
function readMark(text) {
  const s = typeof text === 'string' ? text : '', m = s.includes('<!--') ? HEAD_RE.exec(s) : null; if (!m) return { marked: false, text: s };
  const rest = s.slice(m[0].length).replace(/^(?:[^\S\n]*\n)+/, ''); return { marked: !!rest.trim(), text: rest.trim() ? rest : '' };
}
const unmarked = (text) => readMark(text).text;
/** a message that is being written: may what stands there yet become the mark? */
function mayBe(text) { const s = typeof text === 'string' ? text.trimStart() : ''; if (!s || s.length > 200 || s[0] !== '<') return false; const p = s.replace(/\s+/g, '').toLowerCase(); return p.length < PRESSED.length && PRESSED.startsWith(p); }

module.exports = { MARK, readMark, unmarked, mayBe };
