// THE DAYS UNDER THE CHART OF A TEAM (row B-5418; the owner's picture of 2026-12-31): each evening that the hub can still tell of, and «Now»; one press plays them one after the other, up to now.
//   Only evenings whose seven days of messages are all kept are there (src/team-talk.js `evenings`), so the row is gone where there is none beside today. A DAY IS A WORD ('2027-01-31', by the owner's clock) and no moment: it is shown by its own numbers and never counted.
import { escHtml } from './utils.js';
import { t, tc } from './i18n.js';
import { UI_ICONS } from './icons.js';

const STEP_MS = 1500;   // how long an evening stands while they are played
/** '2027-01-31' → «1/31» */
export const dayShort = (day) => { const [, m, d] = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(day || '')) || []; return m ? `${Number(m)}/${Number(d)}` : String(day || ''); };
/** the first of the seven days whose messages an evening has, itself the last (src/team-talk.js `back`) */
export const firstOf = (day) => new Date(Date.parse(`${day}T00:00:00Z`) - 6 * 864e5).toISOString().slice(0, 10);
/** the evenings beside now, and the one that is played next: after the last of them comes now (null) */
export const evenings = (days) => (days || []).slice(0, -1).map((x) => x.day);
export const nextOf = (days, day) => { const l = evenings(days), i = l.indexOf(day); return i < 0 || i === l.length - 1 ? null : l[i + 1]; };

/** `pick(day)`: that evening is to be shown, null: now → a promise, done as it is on the screen; `seen()`: is anybody looking */
export function daysRow({ pick, seen = () => true, step = STEP_MS, later = setTimeout, stop: clear = clearTimeout }) {
  const el = document.createElement('div'); el.className = 'team-c-days'; el.hidden = true; let days = [], day = null, turn = 0, timer = 0, plays = false;
  const draw = () => {
    const l = evenings(days); el.hidden = !l.length; if (!l.length) return;
    const html = `<button type="button" class="agent-btn" data-play aria-pressed="${plays}">${plays ? UI_ICONS.pause : UI_ICONS.play}<span>${escHtml(plays ? tc('team', 'Stop') : t('Play from {day} to now', { day: dayShort(l[0]) }))}</span></button>${[...l, null].map((d) => `<button type="button" class="team-c-day" data-day="${d || ''}" aria-pressed="${d === day}">${escHtml(d ? dayShort(d) : tc('team', 'Now'))}</button>`).join('')}`;
    if (el._html !== html) { const had = el.contains(document.activeElement) ? document.activeElement.dataset : null; el._html = html; el.innerHTML = html; if (had) (had.day !== undefined ? el.querySelector(`[data-day="${had.day}"]`) : el.querySelector('[data-play]'))?.focus({ preventScroll: true }); }
  };
  const halt = () => { turn++; clear(timer); plays = false; };
  const show = async (d) => { day = d; draw(); await pick(d); };
  /** one after the other, each once it is on the screen; it ends at now, and where nobody looks any more */
  async function play() {
    halt(); const mine = ++turn; plays = true; let d = (day && nextOf(days, day)) || evenings(days)[0];
    for (;;) { await show(d); if (mine !== turn) return; if (d === null || !seen()) { plays = false; return void draw(); } await new Promise((r) => { timer = later(r, step); }); if (mine !== turn) return; d = nextOf(days, d); }
  }
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.play !== undefined) { if (plays) { halt(); return void draw(); } return void play(); } halt(); show(b.dataset.day || null); });
  return { el, drop: halt, /** back to now, without asking: that evening cannot be told of */ now() { halt(); day = null; draw(); }, /** what the hub offers now; an evening that is offered no more leaves the picture of now */ set(next) { days = next || []; if (day && !evenings(days).includes(day)) { halt(); day = null; draw(); return false; } draw(); return true; }, days: () => days, day: () => day };
}
