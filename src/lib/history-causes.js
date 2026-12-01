// E1 «THE SEAM TELLS THE TRUTH» (主开发 r7068 / r7081 (b)): A CAUSE ON A PAGE IS A CODE WORD WITH ITS OWN SENTENCE. The hub names why an
// older read or a search of a conversation's history could not be done by a code word only (src/routes/sessions.js: device-unreachable,
// transcript-unreadable); the raw words of the error (a machine's name, an address, a path) went to the hub's journal, never here.
// Every sentence is whole in each language (en here, zh / ja in the dictionaries) — never a cause pasted into a frame.
import { t } from './i18n.js';

/** The probe for earlier messages failed (the retry row's words). */
export function probeFailedWords(code) {
  if (code === 'device-unreachable') return t('Could not check for earlier messages: the machine this conversation runs on did not answer');
  if (code === 'transcript-unreadable') return t('Could not check for earlier messages: this conversation\'s saved history could not be read');
  return t('Could not check for earlier messages');
}

/** An older page failed (the slab's retry row). */
export function slabFailedWords(code) {
  if (code === 'device-unreachable') return t('Couldn\'t load earlier messages: the machine this conversation runs on did not answer');
  if (code === 'transcript-unreadable') return t('Couldn\'t load earlier messages: this conversation\'s saved history could not be read');
  return t('Couldn\'t load earlier messages');
}

/** A search of the whole conversation could not finish (the bar's status, never «No results»). */
export function searchFailedWords(code) {
  if (code === 'device-unreachable') return t('The search could not finish: the machine this conversation runs on did not answer — press Enter to try again');
  if (code === 'transcript-unreadable') return t('The search could not finish: this conversation\'s saved history could not be read — press Enter to try again');
  return t('The search could not finish — press Enter to try again');
}
