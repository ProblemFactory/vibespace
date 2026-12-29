// A HINT BESIDE A CHAT'S BOX CAN BE PUT AWAY (row B-5e94, 主开发 r18767; the pattern is the line of a resumed conversation, ./resumed-line.js). The hub remembers it (src/server/hints-seen.js), so a press counts on every
// device and after a reload; here: the ✕, and the one way a press is told. The hint goes at the press and comes back, with why, where the hub did not take it.
//   closeX(press, { cls, label, keys }) → the button: a press with the mouse or a finger leaves the caret where it is; from the keyboard the keys go on in the box (`keys`)
//   putAway(sessionId, what, { back, quiet }) → the hub's answer, or null: it did not take it (`quiet`: nobody pressed, so nobody is told)
import { t } from './i18n.js';
import { fetchJson, showToast } from './utils.js';
import { UI_ICONS } from './icons.js';

export function closeX(press, { cls = '', label = t('Dismiss'), keys = null } = {}) {
  const x = document.createElement('button');
  x.type = 'button'; x.className = 'hint-x' + (cls ? ' ' + cls : ''); x.innerHTML = UI_ICONS.close; x.title = label; x.setAttribute('aria-label', label);
  x.onmousedown = (e) => e.preventDefault();
  x.onclick = (e) => { e.stopPropagation(); const had = document.activeElement === x; press(e); if (had && keys) keys(); };
  return x;
}
export async function putAway(sessionId, what, { back = null, quiet = false } = {}) {
  const r = await fetchJson(`/api/sessions/${encodeURIComponent(sessionId)}/hints/put-away`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what) });
  if (r && !r.error && r.ok) return r;
  if (back) back();
  if (!quiet) showToast(r && r.code === 'nothing_there' ? t('It is not here any more.') : t('This could not be put away: {why}', { why: (r && r.error) || t('VibeSpace did not answer') }), { type: 'error' });
  return null;
}
