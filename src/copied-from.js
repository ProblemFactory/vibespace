'use strict';
// row B-98ea unit 3 (主开发 r11206 / r11207, narrowed by r11280, lane lg-vault-file): THE IDS A CONVERSATION WAS COPIED FROM — PURE.
// A conversation's CLI can replace its id at a resume that COPIES it (a claude whose conversation another live claude holds locked mints
// a new id; an ACP agent with no load starts a new session; codex may re-mint). The session then keeps, beside its forkedFrom (which also
// records a FORK's parent and, for a codex thread read from its store, the whole fork chain — living conversations further up), the ids
// it was COPIED from only: a requested fork's first id change is the fork, never a copy. The ask states them as «from»
// (src/server/browser-peer-client.js); a linked VibeSpace's owner SEES them on that link's asked list and decides nothing by them: a
// leave-out there holds for the id it names (主开发 r11280).

/** at most this many earlier ids are kept a conversation (the newest) — the stated form's own bound (src/peer-link.js FROM_MAX) */
const COPIED_MAX = 8;
const KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/;

/** A conversation's id moved from `oldId` (the stream parser adopted a new one). `fork`: this change is a fork the person asked for —
 *  its FIRST id change only (a later one in the same session is a copy). Otherwise the old id is kept as copied from. Mutates the session. */
function noteIdChange(session, oldId, { forkRequested = false, newId = null } = {}) {
  if (!session || typeof session !== 'object' || typeof oldId !== 'string' || !oldId) return;
  const copy = !(forkRequested && !session._forkAdopted);
  if (!copy) session._forkAdopted = true;
  else {
    const was = Array.isArray(session.copiedFrom) ? session.copiedFrom.filter((x) => typeof x === 'string' && x) : [];
    if (!was.includes(oldId)) was.push(oldId);
    session.copiedFrom = was.slice(-COPIED_MAX);
  }
  // row B-9bf6 (主开发 r11333): the ONE place this hub sees a conversation's id change as it happens — the hook (installed by the
  // stdout dispatcher, src/server/session-stdout.js) moves its grants (src/server/grants-store.js followConversation); a hook that
  // throws changes nothing here
  if (typeof newId === 'string' && newId && hook) { try { hook({ session, oldId, newId, copy }); } catch { /* the id change stands */ } }
}
let hook = null;
/** the id-change hook (one, the last installed): fn({session, oldId, newId, copy}) */
function onIdChange(fn) { hook = typeof fn === 'function' ? fn : null; }

/** The ids this conversation was copied from, NEWEST FIRST, as an ask states them: lasting keys only (never a «webui:» one), never
 *  `key` itself, at most COPIED_MAX. None while the conversation's own key is a «webui:» one. */
function copiedFromOf(session, key) {
  if (!session || !key || /^webui:/.test(String(key)) || !Array.isArray(session.copiedFrom)) return [];
  const out = [];
  for (const x of session.copiedFrom.slice().reverse()) if (typeof x === 'string' && KEY_RE.test(x) && !/^webui:/.test(x) && x !== key && !out.includes(x)) out.push(x);
  return out.slice(0, COPIED_MAX);
}

module.exports = { COPIED_MAX, noteIdChange, copiedFromOf, onIdChange };
