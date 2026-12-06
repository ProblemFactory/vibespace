// E1 «THE SEAM TELLS THE TRUTH» (主开发 r7068 / r7081 (b)): A CAUSE ON A PAGE IS A CODE WORD WITH ITS OWN SENTENCE. The hub names why an
// older read or a search of a conversation's history could not be done by a code word only (src/routes/sessions.js: device-unreachable,
// transcript-unreadable); the raw words of the error (a machine's name, an address, a path) went to the hub's journal, never here.
// Every sentence is whole in each language (en here, zh / ja in the dictionaries) — never a cause pasted into a frame.
import { t } from './i18n.js';

/** The probe for earlier messages failed (the retry row's words). */
export function probeFailedWords(code) {
  if (code === 'device-unreachable') return t('Could not check for earlier messages: the machine this conversation runs on did not answer');
  if (code === 'transcript-unreadable') return t('Could not check for earlier messages: this conversation\'s saved history could not be read');
  if (code === 'copy-unwritten') return t('Could not check for earlier messages: this hub could not save its copy of this conversation\'s history');   // r8097 (2)
  return t('Could not check for earlier messages');
}

/** An older page failed (the slab's retry row). */
export function slabFailedWords(code) {
  if (code === 'device-unreachable') return t('Couldn\'t load earlier messages: the machine this conversation runs on did not answer');
  if (code === 'transcript-unreadable') return t('Couldn\'t load earlier messages: this conversation\'s saved history could not be read');
  if (code === 'copy-unwritten') return t('Couldn\'t load earlier messages: this hub could not save its copy of this conversation\'s history');
  return t('Couldn\'t load earlier messages');
}

/** A search of the whole conversation could not finish (the bar's status, never «No results»). */
export function searchFailedWords(code) {
  if (code === 'device-unreachable') return t('The search could not finish: the machine this conversation runs on did not answer — press Enter to try again');
  if (code === 'transcript-unreadable') return t('The search could not finish: this conversation\'s saved history could not be read — press Enter to try again');
  if (code === 'copy-unwritten') return t('The search could not finish: this hub could not save its copy of this conversation\'s history — press Enter to try again');
  return t('The search could not finish — press Enter to try again');
}

/** E1 (主开发 r7068 / r8097): ONE ID A CARD — in the conversation's OWN id form only. A slab card whose id the page already holds (its
 *  window, a slab drawn before) is not drawn again when the hub minted it in this conversation's form (its hub session id: the ids
 *  the window's own cards carry). The release's `gap:` ids are drawn as the release drew them: a reader that carries no stamp (a
 *  paired machine's slabs are the release's lines) may mint one id for two parts of a message, and dropping either would drop a
 *  REAL card. `held` (a Set) is grown by what is drawn. PURE but for its two arguments. */
export function slabCardsToDraw(msgs, held) {
  const out = [];
  for (const msg of Array.isArray(msgs) ? msgs : []) {
    const id = msg && msg.id ? String(msg.id) : '';
    if (id && !id.startsWith('gap:') && held.has(id)) continue;
    out.push(msg);
    if (id) held.add(id);
  }
  return out;
}

/** E4 stage 1 (the ten lines §4 find 11 and condition (c)): THE PAGE's REPLACE-IN-PLACE RULE. An OLDER card the page already drew (a
 *  slab card: its window's own cards are the resident's, never touched here) whose new copy DIFFERS — its status, its rewound mark, its
 *  content (a tool's result), its task — is REPLACED IN PLACE by id: never dropped as held, never drawn twice. That is a card drawn
 *  before the pass reached its later edit (E1's slab answered while the pass walked: a far result still «pending») becoming the true
 *  card when the range arrives. `drawn` = Map id → the mark that card was drawn with (cardMark). PURE. → the cards to replace */
const cardSig = (m) => JSON.stringify([m && m.status != null ? m.status : null, m && m.rewound != null ? m.rewound : null, m && m.content != null ? m.content : null, m && m.taskInfo != null ? m.taskInfo : null]);
/** the copy a card was drawn with, as a SHORT MARK kept on its element (主开发 r9089 (6)): its length and a 32-bit hash — never the card's
 *  whole content a second time in the page */
export function cardMark(m) { const s = cardSig(m); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return `${s.length}:${h.toString(16)}`; }
export function slabCardsToReplace(msgs, drawn) {
  const out = [];
  for (const msg of Array.isArray(msgs) ? msgs : []) {
    const id = msg && msg.id ? String(msg.id) : '';
    if (!id || !drawn.has(id)) continue;
    if (drawn.get(id) !== cardMark(msg)) out.push(msg);
  }
  return out;
}

/** 主开发 r8943 (1) / (3), r9089 (5): THE PLAIN SENTENCE where an older page the hub drew BY ITSELF (E1's slab) begins: the conversation
 *  past the walk's memory budget (`over-budget`: once a window — every older page is drawn so), the walk still reading when this page
 *  was asked (`late`), or the walk's lane failing it (`lane`: a worker gone, its deadline, a busy turn) — those two said at EACH such
 *  page, promising nothing of the next. → the words, or null (every other answer) */
export function rangeNoteWords(cards) {
  if (cards === 'over-budget') return t('This conversation is too large to draw its older messages as a whole, so they are drawn page by page: a tool call whose result is on a later page may show as still running.');
  if (cards === 'late') return t('Earlier messages were still being read, so this page is drawn by itself: a tool call whose result is on a later page may show as still running.');
  if (cards === 'lane') return t('Earlier messages could not be read as a whole just now, so this page is drawn by itself: a tool call whose result is on a later page may show as still running.');
  return null;
}

/** E4 stage 2a (主开发 r9280 (6)): A LIVE CUT WHOSE ANCHOR IS OLDER THAN THE HUB's VIEW (its op names the anchor, no ids) — the older cards the
 *  page holds that it takes back, by the cut's own rule (src/rewind-cut.js cutOf) over their lines: from the unmarked anchor (back over
 *  its unmarked batch) on, every unmarked card but a rewind's own notice. `cards`: [{ line, uuid, batchOf, notice, marked }] (a card with
 *  no line is never judged). PURE. → the indexes to mark ([]: the anchor not held here, or held already marked — a twin) */
export function olderCutMarks(cards, targetUuid) {
  const list = Array.isArray(cards) ? cards : [];
  if (typeof targetUuid !== 'string' || !targetUuid) return [];
  const lined = (c) => !!c && Number.isFinite(c.line);
  const anchors = list.filter((c) => lined(c) && c.uuid === targetUuid && !c.marked);
  if (!anchors.length) return [];
  let from = Math.min(...anchors.map((c) => c.line));
  for (const c of list) if (lined(c) && c.batchOf === targetUuid && !c.marked) from = Math.min(from, c.line);
  const out = [];
  list.forEach((c, i) => { if (lined(c) && c.line >= from && !c.marked && !c.notice) out.push(i); });
  return out;
}
