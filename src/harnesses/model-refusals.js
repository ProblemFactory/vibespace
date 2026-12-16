'use strict';
// B-e243 piece one (lane lg-providers, 主开发 r12727 / r12733): EACH HARNESS's OWN MEASURED SHAPE of «the vendor refused this
// conversation's model for this sign-in with this CLI» — PURE readers of ONE stream record → { codes, model } | null, declared on each
// descriptor as `refusalOf` (src/harnesses/index.js checks it: a reader, or null = NOT MEASURED). A reader only TELLS: nothing here
// retries, chooses another model or starts a turn. The harness-neutral core (src/model-refusal.js) marks the failed turn's message.
// A harness is here ONLY where its shape is measured:
//   CODEX — THE MEASURED RECORD (the incident's window, read by 主开发, r12813; the model kept across a machine's rebuild that brought
//     back an older CLI, met at a remote COMPACT task). The failed task's `error` words (data/bin/codex-chat-wrapper.js sends a failed
//     task's error as them) were the CLI's own prefix and then ONE JSON object to the end of the words:
//       Error running remote compact task: {"type":"error","status":400,"error":{"type":"invalid_request_error",
//         "message":"The '<name>' model is not supported when using Codex with a ChatGPT account.","code":"model_not_found",
//         "subreason":"model_not_in_accessible_catalog"}}   (one line in the record)
//     THE READER ACCEPTS THAT FORM AND NOTHING WIDER (r12813, rules 1 to 4): the body — from the words' first «{» to their end — must
//     parse WHOLE as JSON; its `status` field the NUMBER 400; its inner `error` object's `code` field model_not_found. Then: the inner
//     object's `subreason` model_not_in_accessible_catalog beside it is the second code; the inner `message` of the measured form
//     («The '<name>' model …») names the model. NO card: a bare word, a person's typed word that the wrapper's own line repeats
//     («Unknown response style "…"», «/<cmd> failed: …»), a code under another key or outside the inner object, a status that is not
//     that field, the subreason alone beside another code, WORDS CUT SHORT (a body that does not parse to its end: no card at all).
//     The reader starts at the words' FIRST «{»: the measured prefix holds none — a prefix that held one would miss the card (not
//     measured; named, r12869 F7).
//     Where the message names no model, none is claimed (whose model it was is not said: the card says only what the vendor answered).
//   CLAUDE — THE recogniser the model ask already stands on (src/server/model-ask.js noteRefusal asks this one copy): the tree's
//     measured note at CLI 2.1.321 («There's an issue with the selected model (X)», the API's 404); its probe file is not in the tree.
//   ANTIGRAVITY, OPENCODE — NOT MEASURED: their descriptors declare null (no card; the raw words as today).
// Never claimed: that a vendor gates a model by the CLI's version — the words say only what the vendor answered.

const CODEX_MODEL_CODES = Object.freeze(['model_not_found', 'model_not_in_accessible_catalog']);
/** the vendor's body in a failed task's words: from the first «{» to the END of the words, parsed whole — or null (no «{», words cut
 *  short, anything after the object) */
function vendorBodyOf(words) {
  const at = words.indexOf('{');
  if (at < 0) return null;
  try { const b = JSON.parse(words.slice(at)); return b && typeof b === 'object' && !Array.isArray(b) ? b : null; } catch { return null; }
}
/** the inner message's measured form names the model: «The '<name>' model …» */
const NAMED_MODEL_RE = /^The '([^'\s]{1,120})' model /;
/** Codex: a failed task's record ({error, …}) → the measured refusal its words carry (r12813's rules), or none */
function codexRefusalOf(rec) {
  if (!rec || typeof rec !== 'object' || typeof rec.error !== 'string') return null;
  const body = vendorBodyOf(rec.error);
  const inner = body && body.status === 400 && body.error && typeof body.error === 'object' ? body.error : null;
  if (!inner || inner.code !== CODEX_MODEL_CODES[0]) return null;
  const codes = inner.subreason === CODEX_MODEL_CODES[1] ? CODEX_MODEL_CODES.slice() : [CODEX_MODEL_CODES[0]];
  const named = typeof inner.message === 'string' ? NAMED_MODEL_RE.exec(inner.message) : null;
  return { codes, model: named ? named[1] : null };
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
