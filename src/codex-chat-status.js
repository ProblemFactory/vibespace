'use strict';
/**
 * codex-chat-status.js — WHAT STANDS OVER A CODEX CHAT (model, effort, permission mode, how full its context is), OF ITS RECORDS ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 * One reading, taken record by record. The hub's reader takes it over the records that it holds (src/codex-session-store.js `chatStatus`), and the reader of a conversation's record over all of them, from one stop to the next (src/codex-message-manager.js `_chat`, src/record-state.js). What a wrapper's side file says is laid under it and over it by who has one. PURE.
 */
const MODES = Object.freeze(['default', 'read-only', 'safe-yolo', 'yolo']);
// effort = what the LAST turn ran at; effortNext = the pick that applies from the next one (2.369.62 — one field could not say both, and the popup baked the wrong one onto every message of a turn)
const blank = () => ({ model: '', lastUsage: null, contextWindow: 0, total_cost_usd: 0, permissionMode: '', permissionModes: [...MODES], subagentMetas: [], effort: null, effortNext: null, sandbox: null, totalUsage: null });

/** one more record */
function take(status, record) {
  const type = record && record.type, p = (record && record.payload) || {};
  if (type === 'session_meta') { if (!status.model) status.model = p.model || ''; return; }
  if (type === 'turn_context') {
    if (p.model) status.model = p.model;
    if (p.permissionMode) status.permissionMode = p.permissionMode;
    if (p.approval_policy && !status.permissionMode) status.permissionMode = p.approval_policy;
    if (p.model_context_window) status.contextWindow = p.model_context_window;
    // a turn_context that names an effort also settles the pending question: effort_next present = a re-pick waiting for the next turn
    if (p.effort) { status.effort = p.effort; status.effortNext = p.effort_next || p.effortNext || null; }
    if (p.sandbox_policy && !status.sandbox) status.sandbox = p.sandbox_policy;
    return;
  }
  if (type === 'wrapper_meta') {   // the wrapper restates its pair on every change (set-effort included)
    if (p.effort) status.effort = p.effort;
    if (p.effortNext !== undefined) status.effortNext = p.effortNext || null;
    return;
  }
  if (type !== 'event_msg') return;
  if (p.type === 'thread_settings_applied') {   // codex's own settings record = the THREAD's effort = the NEXT turn's
    const level = p.thread_settings?.reasoning_effort; if (level) { status.effortNext = level; if (!status.effort) status.effort = level; }
  } else if (p.type === 'token_count') {
    const info = p.info || {}, last = info.last_token_usage || info.lastTokenUsage || info.total_token_usage || null;
    if (last) status.lastUsage = { input_tokens: last.input_tokens || last.inputTokens || 0, cache_read_input_tokens: last.cached_input_tokens || last.cache_read_input_tokens || last.cachedInputTokens || 0, cache_creation_input_tokens: last.cache_creation_input_tokens || last.cacheCreationInputTokens || 0 };
    if (info.model_context_window || info.modelContextWindow) status.contextWindow = info.model_context_window || info.modelContextWindow;
  }
}
/** …as a chat is told it → null: nothing was said of it yet */
const said = (status) => (status.model || status.lastUsage || status.permissionMode ? status : null);

module.exports = { blank, take, said };
