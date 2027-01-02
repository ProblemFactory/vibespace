// row B-422c (主开发 r3077): THE NOTICE NAMES THE CAUSE IT HAS. The transcript reader's refusal of a history, said in the page's words
// by its KIND. The hub sends the facts it holds: `storageHung` (the storage did not answer), `readerGone` (the reader closed for good),
// `readerCause` ('busy': the reader is alive and busy or at its bound; 'restarting': no live worker, one is being started again;
// 'unreadable': the transcript is there and its read failed — 主开发 r7885, the window's own load; 'unreachable': its machine did not
// answer and nothing is kept here — r7942; 'agent-old': its machine is there, and the VibeSpace agent on it too old to give what was asked, where
// this hub's copy may not answer (B-1309 step A); a copy that stands still is no refusal: its line is a card of the history itself, B-1309 step A;
// 'too-large' / 'cannot-unpack': the record is compressed (Codex 0.153) and unpacks to more than this hub shows / its machine's Node cannot
// unpack it — B-574d, 主开发 r15547: `readerDetail` names the figure (`maxMb`) or the version (`node`, and `machine` for a paired one), and both
// are FINAL: asking again changes nothing; 'not-looked': nobody looked — that machine's Hub automation list held the page's own look back, row
// B-0577: asked again as the person, at their first act in the window). The
// storage's and a gone reader outrank the cause; with none of them known the sentence names NO cause. ONE table for every place that
// says it (the chat's toast, the line where the history would be, the search's status) — PURE but for `t` (the page's language).
import { t } from './i18n.js';

/** the refusal's facts → 'storage' | 'gone' | 'busy' | 'restarting' | 'unreadable' | 'unreachable' | 'agent-old' | 'unwritten' | 'too-large' | 'cannot-unpack' | 'not-looked' | null (not known) */
export function readerKindOf(info) {
  if (!info) return null;
  if (info.storageHung) return 'storage';
  if (info.readerGone) return 'gone';
  if (info.readerCause === 'unreadable' || info.readerCause === 'unreachable' || info.readerCause === 'agent-old' || info.readerCause === 'unwritten') return info.readerCause;   // r8097 (2): 'unwritten' — the hub's own write of its copy failed   // 主开发 r7885: the transcript there, its read failed; r7942: its machine did not answer (the storage's and a gone reader's outrank them)
  if (info.readerCause === 'not-looked') return 'not-looked';
  if (info.readerCause === 'too-large' && Number((info.readerDetail || {}).maxMb) > 0) return 'too-large';   // B-574d: named only with the fact its sentence says — else the general one, and asked again
  if (info.readerCause === 'cannot-unpack' && (info.readerDetail || {}).node) return 'cannot-unpack';
  return info.readerCause === 'busy' || info.readerCause === 'restarting' ? info.readerCause : null;
}

/** NOBODY LOOKED (row B-0577): the ONE sentence of every window whose own look that machine's Hub automation list held back — true of a window that
 *  still shows what an earlier look read, and of one that shows nothing */
export const notLookedWords = () => t("Not looked at: this machine’s Hub automation did not let VibeSpace look by itself, so what is shown here may be old or missing. A press in this window looks now.");

/** a cause that asking again does not change: said once, with no time, no press and no re-ask (a rollout «not known yet» beside it still may come) */
export function readerFinal(info) { const k = readerKindOf(info); return (k === 'too-large' || k === 'cannot-unpack') && !info.notKnownYet; }
const finalWords = (k, d) => (k === 'too-large' ? t("This conversation's record is compressed and too large to show here (more than {size} MB unpacked). It is still on the machine.", { size: Number(d.maxMb) })
  : d.machine ? t("This conversation's record is compressed, and Node {version} on {machine} cannot unpack it. Node 22.15 or newer can.", { version: String(d.node).replace(/^v/, ''), machine: d.machine })
    : t("This conversation's record is compressed, and Node {version} on the machine VibeSpace runs on cannot unpack it. Node 22.15 or newer can.", { version: String(d.node).replace(/^v/, '') }));

/** a READ THE PERSON ASKED (a scroll, a seek, a search, a listing) was refused: they ask again — `when`: the next try on the page's
 *  clock (null: none promised) */
export function readerAskWords(info, when = null) {
  const k = readerKindOf(info);
  if (k === 'too-large' || k === 'cannot-unpack') return finalWords(k, info.readerDetail);
  if (k === 'not-looked') return notLookedWords();
  if (k === 'storage') return t("This conversation's file is not answering — trying again at {time}.", { time: when });
  if (k === 'gone') return when ? t('The transcript reader is not running — trying again at {time}.', { time: when }) : t('The transcript reader is not running.');
  if (k === 'busy') return t('The transcript reader is busy — try again in a moment.');
  if (k === 'restarting') return t('The transcript reader is restarting — try again in a moment.');
  if (k === 'unreadable') return t("This conversation's saved history could not be read — try again in a moment.");
  if (k === 'unreachable') return t('The machine this conversation runs on did not answer — try again in a moment.');
  if (k === 'agent-old') return t('The VibeSpace agent on the machine this conversation runs on is too old to read this conversation\'s history — reconnect the machine to upgrade it.');
  if (k === 'unwritten') return t('This hub could not save its copy of this conversation\'s history — try again in a moment.');
  return t("This conversation's history could not be read just now — try again in a moment.");
}

/** row B-333c: what is shown is a paired machine's conversation from the copy kept here, and this look did not bring it up to date (src/ws-handler.js oldCopyOf). `at`: the copy's time, on the page's clock, and its day where it is today's */
export function oldCopyWords(why, at, machine) {
  if (why === 'looking') return t('Copy from {time}. Checking device {machine} for newer messages…', { time: at, machine });
  if (why === 'silent') return t('Copy from {time}. Device {machine} did not respond.', { time: at, machine });
  if (why === 'gone') return t('Copy from {time}. This conversation was not found on device {machine}.', { time: at, machine });
  return why === 'later' ? t('Copy from {time}. The newest part has not been fetched yet.', { time: at }) : t('Copy from {time}. It could not be updated.', { time: at });
}

/** the HISTORY WAITS (one line where it would be): the page asks again BY ITSELF — `when`: that ask on the page's clock */
export function readerLineWords(info, when) {
  const k = readerKindOf(info);
  if (k === 'too-large' || k === 'cannot-unpack') return finalWords(k, info.readerDetail);
  if (k === 'not-looked') return notLookedWords();
  if (k === 'storage') return t("This conversation's file is not answering, so its history is not loaded yet (or not all of it). Trying again at {time} — it fills in here by itself.", { time: when });
  if (k === 'gone') return t('The history is not loaded yet, or not all of it — the transcript reader is not running. Trying again at {time}.', { time: when });
  if (k === 'busy') return t('The history is not loaded yet, or not all of it — the transcript reader is busy. It fills in here by itself in a moment.');
  if (k === 'restarting') return t('The history is not loaded yet, or not all of it — the transcript reader is restarting. It fills in here by itself in a moment.');
  if (k === 'unreachable') return t('The machine this conversation runs on did not answer, so its saved history is not loaded. Trying again at {time}.', { time: when });   // r7942
  if (k === 'agent-old') return t('The VibeSpace agent on the machine this conversation runs on is too old to read this conversation\'s history, so it is not loaded. Reconnect the machine to upgrade it. Trying again at {time}.', { time: when });
  if (k === 'unwritten') return t('This hub could not save its copy of this conversation\'s history, so it is not loaded. Trying again at {time}.', { time: when });   // r8097 (2)
  if (k === 'unreadable') return t("This conversation's saved history could not be read, so it is not loaded (or not all of it). Trying again at {time}.", { time: when });   // r7885: no «by itself» promised — a mode that refuses may stand
  return t('The history is not loaded yet, or not all of it — it could not be read just now. It fills in here by itself in a moment.');
}
