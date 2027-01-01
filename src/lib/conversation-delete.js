// conversation-delete.js — «Delete this conversation…», the page's half (row B-333c; 主开发 r19514; lane lg-vault-file) ⇒ kb-file-structure «A CONVERSATION IS DELETED». The hub says what a deletion would take before the press (POST
// /api/conversation-delete/read: a person's read is asked by POST, row B-fa62), and the dialog says it to the person: what goes, that nothing brings it back, what stays. One box, on: the conversation in its program too. Beside it stands what its program keeps of it all the same, and with the box off, that the conversation stays in the list. A conversation that runs is not
// deleted: the dialog says who has it, and the person ends it first. Every page hears of a deletion by one broadcast (`gone`).
import { showToast, showConfirmDialog, askInit, saveDraft } from './utils.js';
import { t } from './i18n.js';
import { getBackendMeta } from './agent-meta.js';
import { whyNotWords, sayOf, doneWords } from './conversation-delete-words.js';

/** the box, with its sentence under it, for the dialog's body → { el, on() }. A choice that nobody can make is not drawn: the sentence alone says why the file stays */
function boxOf(box, program) {
  const el = document.createElement('div'), row = document.createElement('label'), tick = document.createElement('input'), words = document.createElement('span'), off = document.createElement(box.can ? 'span' : 'p');
  el.className = 'dialog-delete-own'; row.className = 'dialog-check-row'; tick.type = 'checkbox'; tick.checked = box.on;
  words.textContent = t('Also delete this conversation in {program}', { program }); off.className = box.can ? 'dialog-check-hint' : 'dialog-hint';   // (under the box's words, in line with them, and no part of what ticks it: «审查»)
  const shown = () => { off.textContent = (tick.checked && box.can ? box.left : box.off) || ''; off.classList.toggle('hidden', !off.textContent); }; tick.addEventListener('change', shown); shown();
  row.append(tick, words); if (box.can) el.append(row); el.append(off);
  return { el, on: () => box.can && tick.checked };
}
const ask = async (url, opts) => { try { const res = await fetch(url, askInit(opts)); return await res.json(); } catch { return null; } };
/** THE PRESS's WHOLE ROAD: what would go, the question, the deletion, and what became of it → was it deleted? */
export async function deleteConversation(s, name) {
  const backend = s.backend || 'claude', id = s.backendSessionId || s.sessionId, program = getBackendMeta(backend).label || backend, machine = s.hostName || '', post = (url, more = {}) => ask(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backend, id, ...(s.host ? { host: s.host } : {}), ...more }) });
  const slow = setTimeout(() => showToast(t('VibeSpace is looking at what this conversation left…')), 1500), f = await post('/api/conversation-delete/read'); clearTimeout(slow);
  if (!f || !f.ok) { showToast(whyNotWords(null, {}), { type: 'error' }); return false; }
  if (f.no) { showToast(whyNotWords(f.no, { program, machine }), { type: 'error' }); return false; }
  const { lines, box } = sayOf(f, { program }), own = box ? boxOf(box, program) : null;
  if (!(await showConfirmDialog({ title: t('Delete “{name}”?', { name }), message: lines, ...(own ? { extra: own.el } : {}), confirmText: t('Delete'), danger: true, cancelDefault: true }))) return false;
  const r = await post('/api/conversation-delete', { own: own ? own.on() : true });
  if (!r) { showToast(t('VibeSpace did not answer. Look at the list again in a minute: if the conversation still stands there, delete it once more.'), { type: 'error' }); return false; }
  if (!r.ok) { showToast(whyNotWords(r, { program, machine }), { type: 'error' }); return false; }
  showToast(doneWords(r, f, { program }), r.why ? { type: 'error' } : {});
  return true;
}
const went = new Map(), WENT_MS = 60000, keyOf = (s) => `${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`;   // those that were deleted a moment ago → when
/** the list's rows without those: an answer that was on its way, or that the hub keeps for some seconds, still names them, and a page that is put away then reads none after it */
export function withoutGone(rows) { for (const [k, at] of went) if (Date.now() - at > WENT_MS) went.delete(k); return went.size && Array.isArray(rows) ? rows.filter((s) => !went.has(keyOf(s))) : rows; }
/** A DELETION, HEARD BY EVERY PAGE: its windows close where nothing is left to show; the list is read again */
export function gone(app, msg) {
  if (msg.file !== 'stays') {
    const ids = new Set(msg.ids || []), wins = new Set(msg.windows || []), keys = new Set([...ids].map((id) => `${msg.backend}:${id}`));
    for (const [id, w] of [...(app.wm?.windows || [])]) { const spec = (w && w._openSpec) || {}, its = spec.backendSessionId ? ids.has(spec.backendSessionId) && (spec.backend || 'claude') === msg.backend : wins.has(spec.serverId); if (its || keys.has(spec.sessionKey)) app.wm.closeWindow(id); }   // (its Properties and its Artifacts are windows about it)
    for (const w of wins) saveDraft('chat', w, '');   // what was typed a moment before the window closed is not saved again behind the deletion
    for (const k of keys) went.set(k, Date.now());
    const sb = app.sidebar, rows = sb?._systemSessions, rest = withoutGone(rows); if (Array.isArray(rows) && rest.length < rows.length) { sb._systemSessions = rest; sb._mergeAndRender?.(); }   // (at once: a page that nobody looks at reads no list until somebody does)
  }
  app.sidebar?.refresh?.();   // (the list's one chain, asked now)
}
