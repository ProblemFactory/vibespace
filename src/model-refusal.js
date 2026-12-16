'use strict';
// B-e243 piece one (lane lg-providers, 主开发 r12727 / r12733) — THE HARNESS-NEUTRAL CORE of «the vendor refused this conversation's
// model for this sign-in with this CLI». Where each normalizer makes a failed turn's message (src/codex-message-manager.js its
// failed task, src/message-manager.js its result's error row) it asks the reader ITS HARNESS's DESCRIPTOR HANDED IT (`refusalOf`,
// the measured readers of src/harnesses/model-refusals.js; src/normalizers.js createMessageManager hands it in — 主开发 r12743 (p2):
// the core asks no registry) and, on a refusal, MARKS the message: errorKind 'model-refused' and the refusal (its codes, the
// model its words name). The raw words stay the message's content — the card (src/lib/chat-renderers.js) draws them under «Details»,
// never alone. NOTHING IS STARTED: no retry, no other model chosen for the person, the model lock and the fallback policy untouched.
// The hub's journal says it by the codes and the machine's id, never the vendor's words. PURE: requires nothing.

const KIND = 'model-refused';
const CODE_RE = /^[A-Za-z0-9_.-]{1,64}$/;
/** a descriptor's answer, kept to its shape: { codes: 1 to 4 codes, model: string | null } | null — a reader that throws answers none */
function refusalBy(refusalOf, record) {
  if (typeof refusalOf !== 'function') return null;
  let r; try { r = refusalOf(record); } catch { return null; }
  if (!r || typeof r !== 'object' || !Array.isArray(r.codes)) return null;
  const codes = r.codes.filter((c) => typeof c === 'string' && CODE_RE.test(c)).slice(0, 4);
  if (!codes.length) return null;
  const model = typeof r.model === 'string' && r.model.trim() && r.model.length <= 120 ? r.model.trim() : null;
  return { codes, model };
}
/** a failed turn's message marked by its refusal (its content untouched) → the message */
function markRefusal(msg, refusal) {
  if (!msg || !refusal) return msg;
  msg.errorKind = KIND;
  msg.refusal = { codes: refusal.codes.slice(), ...(refusal.model ? { model: refusal.model } : {}) };
  return msg;
}
/** the journal's line: the conversation and the machine by their ids, and the codes — never the vendor's words */
function refusalLine({ sessionId, hostId = null, codes = [] } = {}) {
  return `[models] conversation ${sessionId}${hostId ? ` on machine ${hostId}` : ' on this machine'}: the vendor refused the model it was asked for, for this sign-in with this CLI (${codes.join(', ')}) — said in the conversation; nothing was started`;
}

module.exports = { KIND, refusalBy, markRefusal, refusalLine };
