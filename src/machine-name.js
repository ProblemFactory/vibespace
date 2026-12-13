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
// its second follow H7 (主开发 r11573): a refused character is SAID by its name where the house set has one a person knows (a joiner
// inside an emoji is refused: a refusal harms nobody — the name says why)
const CHAR_NAMES = Object.freeze({
  'U+200B': 'a zero-width space', 'U+200C': 'a zero-width non-joiner', 'U+200D': 'a zero-width joiner, as inside an emoji', 'U+FEFF': 'a byte order mark',   // ui-words: the server's refusal names the character (the page passes them through its own words)
  'U+00AD': 'a soft hyphen', 'U+200E': 'a direction mark', 'U+200F': 'a direction mark', 'U+202A': 'a direction embedding', 'U+202B': 'a direction embedding',   // ui-words: the server's refusal names the character (the page passes them through its own words)
  'U+202C': 'a direction pop', 'U+202D': 'a direction override', 'U+202E': 'a direction override', 'U+2066': 'a direction isolate', 'U+2067': 'a direction isolate',   // ui-words: the server's refusal names the character (the page passes them through its own words)
  'U+2068': 'a direction isolate', 'U+2069': 'a direction isolate',   // ui-words: the server's refusal names the character (the page passes them through its own words)
});
const namedCode = (c) => (CHAR_NAMES[c] ? `${c} (${CHAR_NAMES[c]})` : c);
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
  const codes = HC.hiddenCharsOf(n, { max: 4 }), named = codes.map(namedCode);
  if (codes.length) return { code: 'host-name-hidden', words: `a machine's name holds no character a person cannot see or that reorders it (${named.join(', ')})`, codes, named };   // ui-words: the server's refusal (the page words each by its code through t(), zh and ja)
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

/** its second follow H8: the rename dialog's NOTE — the record (not in `others` as the one renamed) that kept `name` as a former name,
 *  only when the name is otherwise free (a refused or taken name is the validate's line, never a note); null else */
function formerNoteOf(name, others) {
  if (nameRefusal(name) || takenBy(name, others)) return null;
  return formerHolderOf(name, others);
}

/** its second follow H5: groups of records whose CURRENT names a person cannot tell apart (folded alike), each of two or more */
function twinsOf(records) {
  const by = new Map();
  for (const x of Array.isArray(records) ? records : []) { const k = x && nameKeyOf(x.name); if (!k) continue; (by.get(k) || by.set(k, []).get(k)).push(x); }
  return [...by.values()].filter((g) => g.length > 1);
}

/** its second follow H1 / H5: a name as a person may READ it in a plain line — every hidden character spelled ⟦U+XXXX⟧ */
function shownName(name) { return HC.revealHidden(String(name == null ? '' : name).slice(0, 120)); }

module.exports = { NAME_MAX, nameKeyOf, nameRefusal, takenBy, formerHolderOf, formerNoteOf, twinsOf, shownName, CHAR_NAMES };
