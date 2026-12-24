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
function noteIdChange(session, oldId, { forkRequested = false } = {}) {
  if (!session || typeof session !== 'object' || typeof oldId !== 'string' || !oldId) return null;
  const copy = !(forkRequested && !session._forkAdopted);
  if (!copy) { session._forkAdopted = true; return 'fork'; }
  const was = Array.isArray(session.copiedFrom) ? session.copiedFrom.filter((x) => typeof x === 'string' && x) : [];
  if (!was.includes(oldId)) was.push(oldId);
  session.copiedFrom = was.slice(-COPIED_MAX);
  return 'copy';
}
/** row B-9bf6 (主开发 r11333; r11365 K2): the ONE place this hub tells that a conversation's id CHANGED — each parser calls it once per
 *  adopted change, AFTER it has assigned the new id (so every re-judge the hook's write starts reads the NEW id), with noteIdChange's
 *  verdict. The hook (installed by src/server/task-groups-wiring.js: followIdChange) moves the Task Groups' keys, the grants, the status
 *  record and the To-do items; a hook that throws moves nothing and is said ONCE by ids (K4) */
function idAdopted(session, oldId, newId, verdict, { log = (l) => console.warn(l) } = {}) {
  if (!hook || !session || typeof oldId !== 'string' || !oldId || typeof newId !== 'string' || !newId || oldId === newId || (verdict !== 'copy' && verdict !== 'fork')) return;
  try { hook({ session, oldId, newId, copy: verdict === 'copy' }); }
  catch (e) {
    // r11397 c: the ids masked as the sibling lines mask them (src/server/grants-store.js) — read lazily: this module stays pure
    const mask = (x) => { try { return require('./secret-shapes.js').redactSecrets(String(x)).text; } catch { return '(an id)'; } };
    try { log(`[grants] the id change ${mask(oldId)} → ${mask(newId)} was not followed (the hook threw: ${String(e && e.code || 'error').slice(0, 40)}) — nothing moved`); } catch { /* said nowhere */ }
  }
}
/** row B-9bf6, the group half (主开发 r11403 G3): THE ONE VERDICT of an adopted id change — whether the stores that key this conversation
 *  name its new id. Never a fork (J3); nothing while another live conversation of this hub still holds the old id (J2: a copy beside a
 *  living original is a new conversation); nothing where another one already holds the new id (K3). The hook decides once with it and
 *  hands the answer to every writer: no store re-derives these tests. A FORK THAT HAS NOT SENT ITS FIRST MESSAGE SHOWS ITS SOURCE'S ID AND IS NO LIVING
 *  ORIGINAL (row B-3a0a, 主开发 r16993): `waits(session)` = claude-lock-capture liveForkPending, handed in by each caller (this module stays pure).
 *  → { go: true } | { go: false, why } */
function followVerdict({ session, oldId, newId, copy } = {}, activeSessions = null, { waits = () => false } = {}) {
  if (!copy) return { go: false, why: 'not a copy' };
  if (typeof oldId !== 'string' || !oldId || typeof newId !== 'string' || !newId || oldId === newId) return { go: false, why: 'no change' };
  const live = [...(activeSessions && typeof activeSessions.values === 'function' ? activeSessions.values() : [])].filter((s) => s && s !== session && !waits(s));
  if (live.some((s) => s.backendSessionId === oldId || s.claudeSessionId === oldId)) return { go: false, why: 'original lives' };
  if (live.some((s) => s.backendSessionId === newId || s.claudeSessionId === newId)) return { go: false, why: 'new id held' };
  return { go: true };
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

module.exports = { COPIED_MAX, noteIdChange, idAdopted, followVerdict, copiedFromOf, onIdChange };
