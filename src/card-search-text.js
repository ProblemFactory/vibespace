'use strict';
// src/card-search-text.js — PURE (it takes src/to-user.js, which imports nothing). E5 unit 1 (lane bl-chat-c; 主开发 r9257 / r9267, the ten lines §2 / §4): A CARD's
// SEARCHABLE TEXT, ONE extractor for the window's own search (src/message-window.js `search` → `_extractText`) and for the disk search
// (src/transcript-search.js judges a record's cards by the same words), so the same words are found in memory and on disk.
// TWO FORMS, each moved here verbatim from the class that had it (the window's answers unchanged — test-acp-harness's leg and
// test-history-search §① read them):
//   'window' — MessageWindow's own: a text / thinking / system-info block's text; a tool call's name and its input as JSON; a tool
//              result's name and its output (the codex and ACP normalizers)
//   'named'  — the claude manager's: the same blocks with a «name: » head, a thinking block's own field, the input's JSON cut at 200
// A normalizer names its form by `static SEARCH_FORM` (src/message-window.js 'window', src/message-manager.js 'named').
// Beside it, the disk search's NEEDLES (the query's lowercase spelling and the same spelling as a JSON string holds it) and a
// preview window around a match.

const { unmarked } = require('./to-user.js');
const asArray = (v) => (Array.isArray(v) ? v : []);
/** the line by which an agent says that its words are for the person is no word of them: no search shows it, and none finds it */
const wordsOf = (msg, b) => { const w = b.text || ''; return msg.role === 'assistant' && b.type === 'text' ? unmarked(w) : w; };

/** MessageWindow's form (moved verbatim from src/message-window.js `_extractText`) */
function windowText(msg) {
  return asArray(msg.content).map((b) => {
    if (b.type === 'text' || b.type === 'thinking' || b.type === 'system_info') return wordsOf(msg, b);
    if (b.type === 'tool_call') return `${b.toolName || ''} ${JSON.stringify(b.input || {})}`;
    if (b.type === 'tool_result') return `${b.toolName || ''} ${b.output || ''}`;
    return '';
  }).join(' ');
}

/** the claude manager's form (moved verbatim from src/message-manager.js `_extractText`) */
function namedText(msg) {
  return msg.content.map(b => {
    if (b.type === 'text' || b.type === 'thinking' || b.type === 'system_info') return wordsOf(msg, b) || b.thinking || '';
    if (b.type === 'tool_result') return `${b.toolName}: ${b.output || ''}`;
    if (b.type === 'tool_call') return `${b.toolName}: ${JSON.stringify(b.input).substring(0, 200)}`;
    return '';
  }).join(' ');
}

const FORMS = Object.freeze({ window: windowText, named: namedText });

/** WHAT NO SEARCH FINDS: a card that was taken back, for the program gave that attempt up and made it anew (row B-f955; no page shows it). ONE question, asked where a card's words are made for a search: here for those of one
 *  conversation (the bar over the file and the hub's own cards, a list's own), and in src/search-model.js `textOf` for the one over all of them, whose rows stay */
const takenBack = (msg) => !!msg && msg.rewound === 'superseded';

/** a card's searchable text in a form (an unknown form reads as the window's); '' of one that no search finds */
function cardSearchText(msg, form = 'window') { return takenBack(msg) ? '' : (Object.prototype.hasOwnProperty.call(FORMS, form) ? FORMS[form] : windowText)(msg); }

/** the form a normalizer instance declares (its class's `static SEARCH_FORM`) */
const formOf = (mm) => (mm && mm.constructor && typeof mm.constructor.SEARCH_FORM === 'string' ? mm.constructor.SEARCH_FORM : 'window');

/** THE DISK SEARCH's NEEDLES: `q` — the query's lowercase spelling, what a card's text is judged on (as the window's search judges it);
 *  `raw` — what a record's raw line (lowercased) is pre-filtered on: `q` itself and, when it differs, `q` as a JSON string holds it
 *  (a quote, a backslash, a line end or a control character escaped — the spelling a record's line carries for a card's text) */
function needlesOf(query) {
  const q = String(query == null ? '' : query).toLowerCase();
  if (!q) return { q: '', raw: [] };
  const esc = JSON.stringify(q).slice(1, -1);
  return { q, raw: esc === q ? [q] : [q, esc] };
}

/** a preview of a card's text around a match at `at` (`len` its length): at most `max` characters, white space folded, «…» where cut */
function previewAt(text, at, len, max = 160) {
  const s = String(text || ''), n = Math.max(1, max | 0);
  const from = Math.max(0, Math.min(at - Math.floor(Math.max(0, n - len) / 3), s.length - n)), to = Math.min(s.length, Math.max(0, from) + n);
  const a = Math.max(0, from);
  return (a > 0 ? '…' : '') + s.slice(a, to).replace(/\s+/g, ' ') + (to < s.length ? '…' : '');
}

module.exports = { cardSearchText, takenBack, formOf, windowText, namedText, needlesOf, previewAt, FORMS };
