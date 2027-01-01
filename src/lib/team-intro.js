// WHAT THE LEADS OF A TEAM ARE TOLD, IN ITS SETTINGS (the owner's words of 2026-12-31): the text itself (../team-introduction.js), readable, for whoever leads the team and for whoever leads a label; in the reader's own language, and behind one press as it is handed over. The person adds words of their own to it, and
// whoever leads reads them at its next turn. THE HUB: GET /api/teams/:id/intro → { own, at }, PUT the same { own }.
import { escHtml, fetchJson, showToast } from './utils.js';
import { t, tc, resolveLang } from './i18n.js';
import { stampAt } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { teamNo } from './team-words.js';
import { LEAD, LABEL, READ, introduction } from '../team-introduction.js';

/** a word of the tool stands in a frame of its own */
const words = (s) => escHtml(s).replace(/`([^`]+)`/g, '<code>$1</code>');
export function introOf({ teamId }) {
  const el = document.createElement('div'); el.className = 'ti'; let kind = 'lead', raw = false, open = false, own = null, at = 0; const url = `/api/teams/${encodeURIComponent(teamId)}/intro`;
  el.innerHTML = `<div class="ti-bar"><span class="tl-seg"></span><button type="button" class="ti-raw" data-raw></button></div><div class="ti-text" tabindex="0"></div><button type="button" class="tl-fold ti-more" data-more></button><label class="ti-own"><span>${escHtml(t('Your own words for them'))}</span><textarea rows="2" maxlength="2000" placeholder="${escHtml(t('For instance: write to me in short sentences'))}"></textarea></label><div class="ti-saved" role="status"></div>`;
  const seg = el.querySelector('.tl-seg'), text = el.querySelector('.ti-text'), more = el.querySelector('.ti-more'), rawBtn = el.querySelector('.ti-raw'), ta = el.querySelector('textarea'), saved = el.querySelector('.ti-saved');
  function draw() {
    const lang = resolveLang(), read = READ[lang] && !raw ? READ[lang][kind] : null, rows = (kind === 'label' ? LABEL : LEAD).map((r, i) => [read ? read[i][0] : r[0], read ? read[i][1] : r[1], r[2]]);
    seg.innerHTML = [['lead', t('The lead of the team')], ['label', t('The lead of a label')]].map(([k, w]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${escHtml(w)}</button>`).join(''); rawBtn.hidden = !READ[lang]; rawBtn.textContent = raw ? t('In my language') : t('As it is handed over'); rawBtn.setAttribute('aria-pressed', String(raw));
    const html = raw ? `<pre>${escHtml(introduction(kind, { label: '<label>', own: own || '' }))}</pre>` : rows.map(([h, w, uses]) => `${h ? `<h5>${escHtml(h)}</h5>` : ''}<p>${words(w).split('&lt;label&gt;').join(`<i>${escHtml(tc('team', 'Label'))}</i>`)}</p>${uses ? uses.map(([, l]) => `<pre>${escHtml(l.join('\n'))}</pre>`).join('') : ''}`).join(''); if (text._html !== html) { text._html = html; text.innerHTML = html; } text.classList.toggle('open', open); more.innerHTML = `<span class="tt-v">${open ? UI_ICONS.chevronUp : UI_ICONS.chevronDown}</span>${escHtml(open ? t('Less') : t('All of it'))}`; more.setAttribute('aria-expanded', String(open));
    if (own !== null && document.activeElement !== ta && ta.value !== own) ta.value = own; saved.textContent = own && at ? t('Kept {date}, and read at their next turn', { date: stampAt(at, { words: true }) }) : '';
  }
  async function save() { const v = ta.value.trim(); if (own === null || v === own) return; const r = await fetchJson(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ own: v }) }); if (!r || !r.ok) return void showToast(teamNo(r), { type: 'error' }); own = r.own; at = r.at; draw(); }
  el.addEventListener('click', (e) => { const k = e.target.closest('[data-kind]'); if (k) { kind = k.dataset.kind; draw(); } else if (e.target.closest('[data-raw]')) { raw = !raw; draw(); } else if (e.target.closest('[data-more]')) { open = !open; draw(); } }); ta.addEventListener('change', save); draw();
  fetchJson(url).then((r) => { if (r && r.ok) { own = r.own || ''; at = r.at || 0; } draw(); }); return { el, draw };
}
