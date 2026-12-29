// THE DRIVE THAT HOLDS VIBESPACE'S DATA DOES NOT ANSWER: SAID ON EVERY PAGE (row B-e5ba, cure 2, 主开发 r18781, lane hub-loop-stalls). ONE standing line, in the place of
// the page's other standing lines (the first children of #main-wrapper; the phone too), as long as it is so, and once when it is over: then the same line says from when to when,
// until the hub takes it back some minutes later. A drive that answers and takes no change (full, read-only) has a sentence of its own there, and either says how many files are
// not saved yet: a restart before they are loses them. What it says of files that are not saved, the strip of single stores (src/lib/store-held.js) leaves out: one of the two
// speaks. No press in it, and no toast. The hub knows it from memory (src/server/data-drive.js): GET /api/data-drive at the
// page's load and at each reconnect, a `data-drive` frame when it changes. The times are the person's own clock, with the day where it was not today.
import { t, tc } from './i18n.js';
import { UI_ICONS } from './icons.js';
import { stampAt } from './page-time.js';
import { joinSentences } from './browser-exit-words.js';   // (no space behind a Chinese or a Japanese sentence)

const clock = (at, now) => stampAt(at, { words: true, now });

/** is there something a restart would lose. Not where every file's folder was removed (ENOENT): that never ends while the hub runs, and a restart makes the folder again */
const owes = (u) => !!u && u.files > 0 && Number.isFinite(u.since) && u.code !== 'ENOENT';
const and = (said, u, w = null) => { let s = owes(u) ? joinSentences(said, t('Files not saved yet: {n}. Do not restart VibeSpace before they are.', { n: u.files })) : said; if (w && w.calls > 0) s = joinSentences(s, t('Reads and writes waiting for it: {n}.', { n: w.calls })); return s; };

/** THE WORDS (PURE): of what the hub says, or null: nothing to say. A network drive has a word of its own in some languages */
export function driveWords(view, now = Date.now()) {
  const v = view || {};
  if (v.away && Number.isFinite(v.away.since)) {
    const time = clock(v.away.since, now);
    return and(v.net ? tc('network drive', "The drive that holds VibeSpace's data has not answered since {time}. Conversations wait until it does; your changes are saved then.", { time })
      : t("The drive that holds VibeSpace's data has not answered since {time}. Conversations wait until it does; your changes are saved then.", { time }), v.unsaved, v.waiting);
  }
  if (owes(v.unsaved) && (v.unsaved.why === 'refused' || !v.back)) {   // it answers, and does not take what is written: it is full, or it says no, or that write alone hangs (just back: what waited lands now, see below)
    const time = clock(v.unsaved.since, now);
    if (/^(ENOSPC|EDQUOT)$/.test(v.unsaved.code || '')) return and(v.net ? tc('network drive', "Some changes have not been saved since {time}: the drive that holds VibeSpace's data is full. They are saved when there is room again.", { time })
      : t("Some changes have not been saved since {time}: the drive that holds VibeSpace's data is full. They are saved when there is room again.", { time }), v.unsaved);
    if (/^(EACCES|EPERM)$/.test(v.unsaved.code || '')) return and(t('Some changes have not been saved since {time}: VibeSpace is not allowed to write to its own data folder. They are saved when it is.', { time }), v.unsaved);   // a file's owner or its rights: no word of the drive
    return and(v.net ? tc('network drive', "Some changes have not been saved since {time}: the drive that holds VibeSpace's data does not take them. They are saved when it does.", { time })
      : t("Some changes have not been saved since {time}: the drive that holds VibeSpace's data does not take them. They are saved when it does.", { time }), v.unsaved);
  }
  if (v.back && Number.isFinite(v.back.from) && Number.isFinite(v.back.to)) {
    const from = clock(v.back.from, now), to = clock(v.back.to, now);
    return and(v.net ? tc('network drive', 'The drive answers again. It was away from {from} to {to}.', { from, to }) : t('The drive answers again. It was away from {from} to {to}.', { from, to }), v.unsaved);
  }
  return null;
}

let last = null, frames = 0, asks = 0, taken = 0; const hears = new Set();
function take(view) { const back = !!(last && last.away) && !(view && view.away); last = view || null; draw(); for (const fn of hears) { try { fn(); } catch (e) { console.warn('[data-drive] who hears of the line failed', e); } } return back; }
/** the hub's frame → true: it was away and answers again, so what the page asked meanwhile is to be asked once more */
export function noteDataDrive(view) { frames++; return take(view); }
/** what the hub knows now: at the load and at a reconnect (its frame may have gone out while this page was away). An answer that comes behind a frame, or behind the answer to a later ask, is older than what
 *  the page knows, and is dropped */
export function refreshDataDrive(fetchJson) {
  const was = frames, n = ++asks;
  return Promise.resolve(fetchJson('/api/data-drive')).then((v) => { if (!v || v.error || was !== frames || n < taken) return; taken = n; take(v); }).catch(() => { /* the next reconnect asks again */ });
}
/** does the line say how many files are not saved (the strip of single stores then leaves them out); `fn` hears when what the hub says has moved */
export const driveSaysUnsaved = () => owes(last && last.unsaved);
export const onDriveWord = (fn) => { hears.add(fn); return () => hears.delete(fn); };

function draw() {
  if (typeof document === 'undefined') return;
  const words = driveWords(last); let strip = document.getElementById('data-drive-strip');
  if (!words) { strip?.remove(); return; }
  const wrap = document.getElementById('main-wrapper'); if (!wrap) return;
  if (!strip) {
    strip = document.createElement('div'); strip.id = 'data-drive-strip'; strip.setAttribute('role', 'status');
    const ic = document.createElement('span'); ic.className = 'dds-ic'; const text = document.createElement('span'); text.className = 'dds-text'; strip.append(ic, text);
    const after = ['store-held-strip', 'pod-update-strip', 'vault-lock-strip', 'maintenance-banner'].map((id) => document.getElementById(id)).find((x) => x && x.parentNode === wrap);
    wrap.insertBefore(strip, after ? after.nextSibling : wrap.firstChild);
  }
  const over = !(last && (last.away || owes(last.unsaved))); strip.classList.toggle('is-over', over);
  strip.querySelector('.dds-ic').innerHTML = (over ? UI_ICONS.info : UI_ICONS.alert) || '';
  const text = strip.querySelector('.dds-text'); if (text.textContent !== words) text.textContent = words;
}
