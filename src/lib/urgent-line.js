// WHAT A CONVERSATION AND ITS JOBS CALLED URGENT TODAY, AND THE PERSON'S PRESS (row B-8c64, the owner 2026-12-29; src/server/urgent-watch.js): one line and one button, drawn by a job's card in
// Background Work and by Session Properties. The words stay true after a press without a second read.
import { fetchJson, showToast } from './utils.js';
import { t } from './i18n.js';

/** `u` = { cid, n: called urgent in 24 hours, turns: what they started, off: a person took the word away } → the words of the line */
export const urgentWords = (u) => (u.off ? t('Urgent: taken away from this conversation and its jobs; what they send is an ordinary notice') : u.turns === 1 ? t('Urgent in 24 hours: {n} from this conversation and its jobs, 1 turn started', { n: u.n }) : t('Urgent in 24 hours: {n} from this conversation and its jobs, {turns} turns started', { n: u.n, turns: u.turns }));

/** the words and the button into `host` · `btnClass`: the surface's own button */
export function fillUrgentLine(host, u, { btnClass = 'jobs-btn' } = {}) {
  const words = document.createElement('span'), b = document.createElement('button');
  b.type = 'button'; b.className = btnClass;
  const draw = () => { words.textContent = urgentWords(u); b.textContent = u.off ? t('Let it say urgent again') : t('No longer urgent from here'); };
  b.onclick = async () => {
    b.disabled = true; const r = await fetchJson(`/api/urgent/${encodeURIComponent(u.cid)}/${u.off ? 'on' : 'off'}`, { method: 'POST' }); b.disabled = false;
    const no = !r || r.error ? (r && r.error) || t('server unreachable') : r.state !== 'pass' ? t('Nothing was changed') : null; if (no) { showToast(no, { type: 'error' }); return; }
    u.off = !u.off; draw(); showToast(u.off ? t('Done: what comes from there is an ordinary notice now') : t('It may say urgent again'));
  };
  draw(); host.append(words, ' ', b);
}

const asked = new Map();   // conversation id → { u, at, busy }: asked as Session Properties asks everything of its own, at most every 15 s
/** Session Properties' line: there once the answer says there is something to say */
export function urgentRow(cid, row, redraw) {
  if (!cid) return;
  const c = asked.get(cid);
  if (!c || (!c.busy && Date.now() - c.at > 15000)) {
    const was = c ? c.u : null; asked.set(cid, { u: was, at: Date.now(), busy: true });
    fetchJson('/api/urgent/' + encodeURIComponent(cid)).then((r) => { const u = r && !r.error ? r.urgent || null : was; asked.set(cid, { u, at: Date.now(), busy: false }); if (JSON.stringify(u) !== JSON.stringify(was)) redraw(); });
  }
  const { u } = asked.get(cid); if (u) fillUrgentLine(row(t('Urgent notices')), u, { btnClass: 'task-detail-btn' });
}
