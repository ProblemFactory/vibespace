'use strict';
// PURE (imports only src/hidden-chars.js; CJS — src/hosts.js's doors and the page's rename dialog both require it) — THE ONE RULE OF
// A MACHINE'S NAME (the machine rename's follow, 主开发 r11541 G2 / G3 / G7).
//
// A machine's name is a LABEL a person reads and an agent types (the resolver matches it without case). So:
//   · a name holds no control character, and no character a person cannot see or that reorders the line (the house set,
//     src/hidden-chars.js — the set the exit door asks): two names that look alike are never two machines;
//   · a name holds no slash, back slash or tilde: the rule that takes a machine's label off a folder ('<name>: /path',
//     src/user-state-ops.js HOST_LABEL_RE) stops at the first of them, so such a name could never come off a folder again;
//   · TAKEN compares without case and after compatibility folding (NFKC): «dev» beside «Dev» (or a full-width «ｄｅｖ») is one
//     name — the agents' resolver would land on whichever is listed first;
//   · a FORMER name another machine kept is no refusal (two machines swapping names is a real need): the page SAYS whose name it
//     was, and the store drops it from that machine's former names (the name has a holder now).
const HC = require('./hidden-chars.js');

const NAME_MAX = 60;
const PATH_CHARS_RE = /[/\\~]/;
const CONTROL_RE = /[\u0000-\u001f\u007f]/;

/** The key two names are compared by: compatibility-folded (NFKC), without case, trimmed. */
function nameKeyOf(name) { return String(name == null ? '' : name).normalize('NFKC').toLowerCase().trim(); }

/** What is wrong with `name` as a machine's name (trimmed first), or null. → `{code, words, codes?}`: `host-name-empty`,
 *  `host-name-long` (past NAME_MAX characters), `host-name-bad` (a control character), `host-name-hidden` (a character a person
 *  cannot see or a direction control; `codes` = their U+XXXX), `host-name-path` (a slash, a back slash or a tilde). */
function nameRefusal(name) {
  const n = String(name == null ? '' : name).trim();
  if (!n) return { code: 'host-name-empty', words: 'a machine needs a name' };   // ui-words: the server's refusal (the page words each by its code through t(), zh and ja)
  if ([...n].length > NAME_MAX) return { code: 'host-name-long', words: `a machine's name is at most ${NAME_MAX} characters` };   // ui-words: the server's refusal (the page words each by its code through t(), zh and ja)
  if (CONTROL_RE.test(n)) return { code: 'host-name-bad', words: 'a machine\'s name holds no control character' };   // ui-words: the server's refusal (the page words each by its code through t(), zh and ja)
  const codes = HC.hiddenCharsOf(n, { max: 4 });
  if (codes.length) return { code: 'host-name-hidden', words: `a machine's name holds no character a person cannot see or that reorders it (${codes.join(', ')})`, codes };   // ui-words: the server's refusal (the page words each by its code through t(), zh and ja)
  if (PATH_CHARS_RE.test(n)) return { code: 'host-name-path', words: 'a machine\'s name holds no slash, back slash or tilde' };   // ui-words: the server's refusal (the page words each by its code through t(), zh and ja)
  return null;
}

/** The record (other than `selfId`) whose CURRENT name is `name` once both are folded, or null. */
function takenBy(name, records, selfId = null) {
  const k = nameKeyOf(name);
  if (!k) return null;
  return (Array.isArray(records) ? records : []).find((x) => x && x.id !== selfId && nameKeyOf(x.name) === k) || null;
}

/** The record (other than `selfId`) that kept `name` (folded) among its FORMER names, or null. */
function formerHolderOf(name, records, selfId = null) {
  const k = nameKeyOf(name);
  if (!k) return null;
  return (Array.isArray(records) ? records : []).find((x) => x && x.id !== selfId && Array.isArray(x.renamedFrom) && x.renamedFrom.some((f) => f && nameKeyOf(f.name) === k)) || null;
}

module.exports = { NAME_MAX, nameKeyOf, nameRefusal, takenBy, formerHolderOf };
