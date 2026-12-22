// B-bf17 (主开发 r8013 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD's LINE IN THE READER's WORDS — the facts of
// src/upload-progress.js `view` said ONE way in both places (the chat window, the file explorer):
//   one line where it fits — «3 of 8 files · 37% · 12.4 MB / 33.0 MB · 1.8 MB/s · about 12 s left»;
//   two lines where it does not (the phone; the explorer's narrow row) — «37% · 1.8 MB/s · about 12 s left» over
//   «3 of 8 files · 12.4 MB / 33.0 MB».
// Sizes by the tree's formatSize (MB with one decimal), a speed a second, a time left in page-time's span words; before there is data
// «working it out…», a stall «no progress for 12 sec», all sent and no answer «sent, being written…» (after «8 of 8 files sent» the tail is
// «being written…» alone: r15592, «sent» was said twice); a re-send (r8047 (1)) «sending
// again» in front of line 1; a batch of only empty files no sizes (r8047 (4)); B-e0c3: «paused: no connection», «going on from 62%».
import { t } from './i18n.js';
import { span } from './page-time.js';
import { formatSize } from './utils.js';

/** → { one, l1, l2 } for a view (src/upload-progress.js); a view that ended says nothing here (the caller words the end) */
export function uploadLineWords(v) {
  if (!v || v.phase === 'done' || v.phase === 'failed') return { one: '', l1: '', l2: '' };
  const files = v.files > 1 ? (v.filesWord === 'sent' ? t('{d} of {n} files sent', { d: v.filesDone, n: v.files }) : t('{d} of {n} files', { d: v.filesDone, n: v.files })) : '';
  const pct = v.phase === 'writing' ? '' : `${v.pct}%`;
  const again = v.again && v.phase !== 'writing' ? t('sending again') : '';
  const sizes = v.total ? `${formatSize(v.sent)} / ${formatSize(v.total)}` : '';
  const speed = v.phase !== 'stalled' && v.phase !== 'writing' && v.speed ? t('{size}/s', { size: formatSize(Math.round(v.speed)) }) : '';
  const tail = v.phase === 'sending' ? t('about {span} left', { span: span(v.etaMs) })
    : v.phase === 'paused' ? t('paused: no connection')   // B-e0c3: it goes on by itself (the network back, the page shown, a back-off)
      : v.phase === 'working-out' && v.goingOn ? (v.goingOn.reload ? t('going on from {pct}% — this file was already partly sent', { pct: v.goingOn.pct }) : t('going on from {pct}%', { pct: v.goingOn.pct }))
    : v.phase === 'working-out' ? t('working it out…')
      : v.phase === 'stalled' ? t('no progress for {span}', { span: span(v.stallMs) })
        : v.phase === 'writing' ? (v.goingOn && v.goingOn.reload ? t('this file was already sent whole — being written') : v.files > 1 && v.filesWord === 'sent' ? t('being written…') : t('sent, being written…')) : '';   // r8424 (2): the hub held it all
  const join = (xs) => xs.filter(Boolean).join(' · ');
  return { one: join([again, files, pct, sizes, speed, tail]), l1: join([again, pct, speed, tail]), l2: join([files, sizes]) };
}

/** A line's one-second tick, BOUND TO ITS WINDOW's abort signal (主开发 r8047 (3), the tree's listener rule): it stops at the stop it
 *  returns (the upload's end) or at the window's close, whichever is first. The timer functions are handed in for the suite. */
export function lineTicker(fn, signal, { every = 1000, setInterval: si = setInterval, clearInterval: ci = clearInterval } = {}) {
  let stopped = false;
  const h = si(fn, every);
  const stop = () => { if (stopped) return; stopped = true; ci(h); try { signal && signal.removeEventListener && signal.removeEventListener('abort', stop); } catch { } };
  if (signal) { if (signal.aborted) stop(); else signal.addEventListener('abort', stop, { once: true }); }
  return stop;
}
