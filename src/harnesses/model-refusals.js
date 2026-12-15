'use strict';
// B-e243 piece one (lane lg-providers, 主开发 r12727 / r12733): EACH HARNESS's OWN MEASURED SHAPE of «the vendor refused this
// conversation's model for this sign-in with this CLI» — PURE readers of ONE stream record → { codes, model } | null, declared on each
// descriptor as `refusalOf` (src/harnesses/index.js checks it: a reader, or null = NOT MEASURED). A reader only TELLS: nothing here
// retries, chooses another model or starts a turn. The harness-neutral core (src/model-refusal.js) marks the failed turn's message.
// A harness is here ONLY where its shape is measured:
//   CODEX — the two codes of the incident's 400 (read by 主开发 on the incident, r12727: met at a remote COMPACT task, the model kept
//     across a machine's rebuild that brought back an older CLI). They ride the failed task's words, never a field of their own
//     (data/bin/codex-chat-wrapper.js forwards the error's message and its codexErrorInfo: both are read here).
//   CLAUDE — THE recogniser the model ask already stands on (src/server/model-ask.js noteRefusal asks this one copy): the tree's
//     measured note at CLI 2.1.321 («There's an issue with the selected model (X)», the API's 404); its probe file is not in the tree.
//   ANTIGRAVITY, OPENCODE — NOT MEASURED: their descriptors declare null (no card; the raw words as today).
// Never claimed: that a vendor gates a model by the CLI's version — the words say only what the vendor answered.

const CODEX_MODEL_CODES = Object.freeze(['model_not_found', 'model_not_in_accessible_catalog']);
const wordsOf = (x) => { if (x == null) return ''; if (typeof x === 'string') return x; try { return JSON.stringify(x); } catch { return ''; } };
/** a code as a WHOLE token (a code inside a longer word is not it) */
const tokenIn = (code, text) => new RegExp(`(^|[^A-Za-z0-9_])${code}($|[^A-Za-z0-9_])`).test(text);
/** Codex: a failed task's record ({error, codexErrorInfo, …}) → the measured codes it carries, or none */
function codexRefusalOf(rec) {
  if (!rec || typeof rec !== 'object') return null;
  const text = `${wordsOf(rec.error)}\n${wordsOf(rec.codexErrorInfo)}`;
  const codes = CODEX_MODEL_CODES.filter((c) => tokenIn(c, text));
  return codes.length ? { codes, model: null } : null;
}

/** Claude: a turn's RESULT that is an error, the API's 404, at least one turn, whose words name the model → that model | null.
 *  THE ONE COPY of this pattern: src/server/model-ask.js (the ask's refusal) and the descriptor's reader below both ask it. */
const SELECTED_MODEL_RE = /issue with the selected model \(([^()\s]+)\)/;
function selectedModelRefused(rec) {
  if (!rec || rec.is_error !== true || Number(rec.api_error_status) !== 404 || !(Number(rec.num_turns) >= 1)) return null;
  const named = SELECTED_MODEL_RE.exec(String(rec.result || ''));
  return named ? named[1] : null;
}
function claudeRefusalOf(rec) { const model = selectedModelRefused(rec); return model ? { codes: ['http-404'], model } : null; }

module.exports = { CODEX_MODEL_CODES, codexRefusalOf, selectedModelRefused, claudeRefusalOf };
