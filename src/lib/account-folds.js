// A NARROW PAGE FOLDS (row B-6631; the owner: «最窄的情况下，agent侧边栏看起来还是太乱了，可能需要适当进行一下折叠»). Where a program's card is narrower than 320 px, an account and a pool are ONE LINE each: the name, what wants the
// person, a tiny ring for each limit, the «…». A press on the line opens that one to all it has, a second press shuts it, several may be open; a program's name folds its whole block away. What the person opened and shut is
// remembered on this device, and nothing opens by itself: one that needs the person wears its sign.
//   MORE ROOM NEVER SHOWS LESS: from 320 px on every line stands whole, whatever is open here. A PROGRAM'S BLOCK IS FOLDED AND OPENED AT EVERY WIDTH, by the same arrow: it was there in the narrow panel and gone in the wider one,
//   and who had folded a program found no way to do it again. WHICH FORM A CARD HAS IS THE STYLE SHEET'S WORD ALONE (public/style.css, the container rules of `prog`): it says it by one value, `--folds`, that the presses here read,
//   so that there is one number and never two.
import { t } from './i18n.js';
import { escHtml } from './utils.js';
import { UI_ICONS } from './icons.js';

const KEPT = 'vibespace.agentsFolds', MOST = 400;
const list = (x) => (Array.isArray(x) ? [...new Set(x.filter((k) => typeof k === 'string' && k))].slice(-MOST) : []);
/** PURE. What this device remembers → { open: the lines that are open, shut: the programs whose block is folded away }; what cannot be read is nothing */
export function foldsFrom(text) { let r = null; try { r = JSON.parse(text || 'null'); } catch { } r = r && typeof r === 'object' ? r : {}; return { open: list(r.open), shut: list(r.shut) }; }
/** PURE. `keys` put into the list, or taken out of it (`on`), the newest last → a new list, no longer than it may be */
export const turned = (had, keys, on) => { const its = new Set(keys), rest = had.filter((k) => !its.has(k)); return list(on ? [...rest, ...its] : rest); };
/** PURE. The name of a line in that memory: its program and its id; a machine's own sign-in by its machine too */
export const lineKey = (program, id, machine) => `${program || 'keys'}/${id}${machine === undefined ? '' : `@${machine}`}`;

const read = () => { try { return foldsFrom(localStorage.getItem(KEPT)); } catch { return foldsFrom(''); } }, keep = (r) => { try { localStorage.setItem(KEPT, JSON.stringify(r)); } catch { /* a page that may keep nothing: as it stands, until it goes */ } };
/** do the lines of this card fold now? The style sheet says it */
export const folds = (el) => !!el && getComputedStyle(el).getPropertyValue('--folds').trim() === '1';
const programOf = (card) => card.dataset.program || 'keys', linesOfCard = (card) => [...card.querySelectorAll('.acct-key-row')], keyOf = (row, program) => lineKey(program, row.dataset.provider || row.dataset.id, row.dataset.machine);

/** the press of a line for a keyboard and a reader: a mouse and a finger have the whole line */
export const openHtml = (name) => `<button type="button" class="acct-open" data-name="${escHtml(name)}" aria-label="${escHtml(name)}" aria-expanded="false">${UI_ICONS.chevronRight}</button>`;
/** …and that of a program's block, in its head, at how many of its accounts can serve */
export const foldHtml = (name) => `<button type="button" class="acct-icon prog-fold" data-name="${escHtml(name)}" aria-label="${escHtml(name)}" aria-expanded="true">${UI_ICONS.chevronDown}</button>`;

const say = (b, on, words) => { if (!b) return; const w = `${b.dataset.name}: ${words}`; if (b.getAttribute('aria-expanded') !== String(on)) b.setAttribute('aria-expanded', String(on)); if (b.title !== w) { b.title = w; b.setAttribute('aria-label', w); } };
/** a card as this device remembers it. Asked wherever its lines were drawn anew, before anybody sees them */
export function applyFolds(card, kept = read()) {
  if (!card) return; const program = programOf(card), rows = linesOfCard(card), shut = rows.length > 0 && kept.shut.includes(program);
  card.classList.toggle('is-shut', shut); say(card.querySelector('.prog-fold'), !shut, shut ? t('show its accounts') : t('fold its accounts away'));
  for (const row of rows) { const on = kept.open.includes(keyOf(row, program)); row.classList.toggle('is-open', on); say(row.querySelector('.acct-open'), on, on ? t('hide its figures') : t('show its figures')); }
}
const set = (card, what, keys, on) => { const r = read(); r[what] = turned(r[what], keys, on); keep(r); applyFolds(card, r); };
/** a press on a line → null: here no line folds, or the press was on something else; else whether it stands open now */
export function turnLine(row, on = !row.classList.contains('is-open')) { const card = row.closest('.prog-card'); if (!folds(row)) return null; set(card, 'open', [keyOf(row, programOf(card))], on); return on; }
/** …and on a program's name or its arrow, at every width */
export function turnBlock(card) { if (!linesOfCard(card).length) return null; const on = card.classList.contains('is-shut'); set(card, 'shut', [programOf(card)], !on); return on; }
/** what takes a press of its own in a line: its buttons, its question, the field of a note that is written; and its words, which nobody sees and which a sign's press is handed on to (the sign-in of one that is over opened the line instead) */
const OWN = 'button:not(.acct-open), a, input, textarea, [role="button"]:not(.acct-key-row), .acct-asks, .acct-answered, .acct-words';
/** the press on a line that is no press on something in it → true: it was one */
export function linePress(e) {
  const row = e.target.closest?.('.acct-key-row'); if (!row || e.target.closest(OWN)) return false;
  return turnLine(row) !== null;
}
/** ALL OF A PROGRAM'S LINES AT ONCE: the first lines of its «…», where lines fold → [{ label, action }] */
export function allLinesItems(card) {
  const rows = linesOfCard(card); if (rows.length < 2 || card.classList.contains('is-shut') || !folds(rows[0])) return [];
  const open = rows.filter((r) => r.classList.contains('is-open')).length, turn = (on) => () => set(card, 'open', rows.map((r) => keyOf(r, programOf(card))), on);
  return [...(open < rows.length ? [{ label: t('Open every line'), action: turn(true) }] : []), ...(open ? [{ label: t('Fold every line'), action: turn(false) }] : []), { separator: true }];
}
/** the head of a card whose lines are there: its mark, its name and what stands before the figures fold the block. A card without a line has nothing to fold */
export function wireHeadFold(card) {
  const head = card.querySelector('.prog-head'), id = head && head.querySelector('.prog-id'); if (!id || head.querySelector('.prog-fold') || !linesOfCard(card).length) { applyFolds(card); return; }
  (id.querySelector('.prog-can') || id.querySelector('b')).insertAdjacentHTML('afterend', foldHtml(id.querySelector('b')?.textContent || ''));
  for (const el of id.querySelectorAll('.prog-fold, .prog-mark, b, .prog-can')) if (el.parentElement === id) el.addEventListener('click', () => turnBlock(card));   // (on each of them, not on the head: a finger's press between two goes to the one that takes presses)
  applyFolds(card);
}
