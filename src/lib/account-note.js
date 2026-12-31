// WHAT THE PERSON WROTE ON AN ACCOUNT STANDS WHERE IT WAS PUT (row B-6631; the owner, 2026-12-30, of the form before: «我发现个问题，这个备注没了»). The owner keeps there by hand what has to be known of each one and reads it down the list, so it is
// in the row at every width and in every form, in the person's own words, without a press: no icon stands for it, as one stands for what the PROGRAM says. A small line under the name, quiet: amber on this page is what wants the person.
//   ONE PLACE AT EVERY WIDTH, so that the hand that pulls the panel never makes it jump: all of them begin at one edge, the names', and read downwards. (Tried and left: at the end of the name's line they were cut, and began wherever a name
//   ended; a column of their own left a name 97 px in the window as it opens, and an address that is a name broke in three.) It is WHOLE at every width, a folded line too: what folds is what the program says (of
//   «…use it up before the 20th» a narrow panel had left out just that). An account without one has no such line and is no higher for it.
//   IT IS SEEN TO BE THE PERSON'S (three readers of three took «2096 14 1xFableReset» for a state that the program prints): a small pen stands before it, under the row's icon, where no width has anything else. The same pen, under a pointer, stands behind the name of one that has none.
//   A PRESS ON IT CHANGES IT THERE, and so does «Note…» in the «…» of one that has none: one field, in the place where the note stands. Enter, its tick or a press elsewhere keeps it, Esc leaves it as it was, an empty one takes it away. While it
//   is written the page may draw itself anew (a poll, another client): the new rows take the place of the old ones in one step (redraw-place.js `swap`) and the field stands in its row again in that very step, with its words and its caret (`keepNoteField`), never while a word is being
//   composed or a letter was typed a moment ago (`noteBusy`): ten letters a second lose none. One that could not be saved stays open, nothing lost. A NOTE THAT ANOTHER PAGE CHANGED meanwhile: a field in which nothing was written yet shows the new words, and Esc goes back to the new ones, never to what stood there as it was opened.
import { t } from './i18n.js';
import { escHtml } from './utils.js';
import { UI_ICONS } from './icons.js';

/** as many characters as the hub keeps (src/accounts.js setNote, src/model-providers.js NOTE_MAX) */
export const NOTE_MOST = 120;
/** PURE. One line, whatever was put in */
export const noteLine = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, NOTE_MOST);
/** the note of a row, or nothing */
export const noteHtml = (note) => { const s = noteLine(note); return s ? `<button type="button" class="acct-note" title="${escHtml(t('Edit note…'))}" aria-label="${escHtml(t('Note: {note}', { note: s }))}">${UI_ICONS.pencil}<span>${escHtml(s)}</span></button>` : ''; };
/** …and where one could stand: the pen alone, for a pointer (the keys and a finger have the «…») */
export const noteDoorHtml = () => `<button type="button" class="acct-note-door" tabindex="-1" title="${escHtml(t('Set note…'))}" aria-label="${escHtml(t('Set note…'))}">${UI_ICONS.pencil}</button>`;

let now = null, left = null;   // the one that is being written: { page, id, was, text, at: [from, to], save, el } · the one that a press has just left: { page, id, at }
const idOf = (row) => row.dataset.id || row.dataset.provider;   // (a third party's key stands on a record of its own: provider-roster.js)
const rowOf = (page, id) => [...page.querySelectorAll('.acct-key-row')].find((r) => idOf(r) === id && r.dataset.machine === undefined);
const put = (row, html) => { const main = row && row.querySelector('.acct-key-main'); if (!main) return null; for (const x of main.querySelectorAll('.acct-note, .acct-note-field, .acct-note-keep')) x.remove(); main.insertAdjacentHTML('beforeend', html); row.classList.toggle('is-noted', !!html); return main.querySelector('.acct-note-field'); };
const fit = (el) => { el.style.height = '0'; el.style.height = el.scrollHeight + 'px'; };
const idle = () => !document.activeElement || document.activeElement === document.body;   // (the person is nowhere else: the caret may go back to the field)
const shut = (n, text) => { n.done = true; if (now === n) now = null; const row = rowOf(n.page, n.id); if (!row) return; if (row.querySelector('.acct-note-field') || !text) put(row, noteHtml(text)); };
async function keep(n) {
  if (n.busy || n.done) return; const text = noteLine(n.text); if (text === n.was) { shut(n, n.was); return; }
  n.busy = true; if (n.el) n.el.readOnly = true;
  const ok = await n.save(n.id, text); n.busy = false; if (ok) { shut(n, text); return; }
  if (n.el) n.el.readOnly = false;   // (why not is said by who saves; the words stay, and the caret where it is)
}
const HOW = () => t('Enter keeps it, Esc leaves it as it was');
function field(row, n, enter = true) {
  const el = put(row, `<textarea class="acct-note-field" rows="1" maxlength="${NOTE_MOST}" spellcheck="false" enterkeyhint="done" placeholder="${escHtml(t('Note'))}" title="${escHtml(HOW())}" aria-label="${escHtml(t('Note'))}"></textarea><button type="button" class="acct-note-keep" tabindex="-1" title="${escHtml(HOW())}" aria-label="${escHtml(t('Save'))}">${UI_ICONS.check}</button>`); if (!el) return;
  n.el = el; el.value = n.text; el.readOnly = !!n.busy; fit(el);
  const told = n.told = () => { n.text = el.value; n.at = [el.selectionStart, el.selectionEnd]; };
  el.addEventListener('input', () => { n.typed = Date.now(); told(); fit(el); }); el.addEventListener('compositionstart', () => { n.composing = true; }); el.addEventListener('compositionend', () => { n.composing = false; n.typed = Date.now(); }); for (const k of ['keyup', 'pointerup', 'select']) el.addEventListener(k, told);
  el.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;   // (a word that is being composed: its Enter is the word's)
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); keep(n); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(n, n.was); }
  });
  el.addEventListener('blur', () => setTimeout(() => { if (el.isConnected && document.activeElement !== el) { left = { page: n.page, id: n.id, at: Date.now() }; keep(n); } }));   // (a field that a redraw took away was not left by the person)
  el.nextElementSibling.addEventListener('click', () => keep(n));   // (a press on it leaves the field, which keeps it already; a phone's may not)
  el.setSelectionRange(...n.at); if (enter) el.focus({ preventScroll: true });
}
const pageOf = (row) => row.closest('.agents-dialog-body, .rail-panel') || row.parentElement;
/** `row`: whose · `save(id, text)` → true once the hub has it */
export function writeNote(row, save) {
  const page = pageOf(row), id = idOf(row), was = row.querySelector('.acct-note > span')?.textContent || ''; if (now && now.page === page && now.id === id) { now.el?.focus(); return; }
  if (now) keep(now);   // (a finger goes from one to the next before the first one hears that it was left)
  now = { page, id, was, text: was, at: [was.length, was.length], save, el: null }; field(row, now); row.scrollIntoView({ block: 'nearest' });
}
/** …from a menu, which may stand open while the page draws itself anew: the row that is there when it is chosen */
export function noteWriter(row, save) { const page = pageOf(row), id = idOf(row); return () => { const now_ = rowOf(page, id); if (now_) writeNote(now_, save); }; }
/** a press on a note, or in the field that stands in its place → true: it was one */
export function notePress(e, save) {
  const row = e.target.closest?.('.acct-key-row'), note = e.target.closest?.('.acct-note, .acct-note-door'); if (note && row) { writeNote(row, save); return true; }
  const just = !!left && !!row && left.id === idOf(row) && left.page === pageOf(row) && Date.now() - left.at < 700; left = null;   // (the hub had it before the finger was up again: the press that left the field is still that press)
  return !!row && (just || !!row.querySelector('.acct-note-field')) && !e.target.closest('button, a');   // (…and one beside it, in its own line, only leaves the field)
}
/** the rows of a list were placed anew: is one of them being written? Its field comes back */
export function keepNoteField() {
  const n = now, row = n && rowOf(n.page, n.id); if (!row || row.querySelector('.acct-note-field')) return;
  const hub = row.querySelector('.acct-note > span')?.textContent || ''; if (!n.busy && hub !== n.was) { if (noteLine(n.text) === n.was) { n.text = hub; n.at = [hub.length, hub.length]; } n.was = hub; }
  n.composing = false; field(row, n, !n.busy && idle());
}
const TYPING_MS = 1500;
/** is somebody writing in it at this moment (a word that is being composed; a letter typed a moment ago)? Then its rows are not changed for others yet */
export const noteBusy = () => { const n = now; if (!n || !n.el || !n.el.isConnected || document.activeElement !== n.el) return false; n.told?.(); return !!n.composing || Date.now() - (n.typed || 0) < TYPING_MS; };
