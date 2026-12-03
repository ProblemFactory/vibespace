// B-bf17 (主开发 r8013 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD's LINE IN THE READER's WORDS — the facts of
// src/upload-progress.js `view` said ONE way in both places (the chat window, the file explorer):
//   one line where it fits — «3 of 8 files · 37% · 12.4 MB / 33.0 MB · 1.8 MB/s · about 12 s left»;
//   two lines where it does not (the phone; the explorer's narrow row) — «37% · 1.8 MB/s · about 12 s left» over
//   «3 of 8 files · 12.4 MB / 33.0 MB».
// Sizes by the tree's formatSize (MB with one decimal), a speed a second, a time left in page-time's span words; before there is data
// «working it out…», a stall «no progress for 12 sec», all sent and no answer «sent, being written…».
import { t } from './i18n.js';
import { span } from './page-time.js';
import { formatSize } from './utils.js';

/** → { one, l1, l2 } for a view (src/upload-progress.js); a view that ended says nothing here (the caller words the end) */
export function uploadLineWords(v) {
  if (!v || v.phase === 'done' || v.phase === 'failed') return { one: '', l1: '', l2: '' };
  const files = v.files > 1 ? (v.filesWord === 'sent' ? t('{d} of {n} files sent', { d: v.filesDone, n: v.files }) : t('{d} of {n} files', { d: v.filesDone, n: v.files })) : '';
  const pct = v.phase === 'writing' ? '' : `${v.pct}%`;
  const sizes = `${formatSize(v.sent)} / ${formatSize(v.total)}`;
  const speed = v.phase !== 'stalled' && v.phase !== 'writing' && v.speed ? t('{size}/s', { size: formatSize(Math.round(v.speed)) }) : '';
  const tail = v.phase === 'sending' ? t('about {span} left', { span: span(v.etaMs) })
    : v.phase === 'working-out' ? t('working it out…')
      : v.phase === 'stalled' ? t('no progress for {span}', { span: span(v.stallMs) })
        : v.phase === 'writing' ? t('sent, being written…') : '';
  const join = (xs) => xs.filter(Boolean).join(' · ');
  return { one: join([files, pct, sizes, speed, tail]), l1: join([pct, speed, tail]), l2: join([files, sizes]) };
}
