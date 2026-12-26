// E1 «THE SEAM TELLS THE TRUTH» (主开发 r7068 / r7081 (b)): A CAUSE ON A PAGE IS A CODE WORD WITH ITS OWN SENTENCE. The hub names why an
// older read or a search of a conversation's history could not be done by a code word only (src/routes/sessions.js: device-unreachable,
// device-agent-old, device-not-looked, transcript-unreadable, copy-moved); the raw words of the error (a machine's name, an address, a path) went to the hub's journal, never here.
// Every sentence is whole in each language (en here, zh / ja in the dictionaries) — never a cause pasted into a frame.
import { t } from './i18n.js';
import { notLookedWords } from './reader-words.js';   // row B-0577: nobody looked at that machine — one sentence for the three
import { placeId } from '../history-seam.js';   // PURE: a card's name with its own file line

/** The probe for earlier messages failed (the retry row's words). */
export function probeFailedWords(code) {
  if (code === 'device-not-looked') return notLookedWords();
  if (code === 'device-unreachable') return t('Could not check for earlier messages: the machine this conversation runs on did not answer');
  if (code === 'transcript-unreadable') return t('Could not check for earlier messages: this conversation\'s saved history could not be read');
  if (code === 'copy-unwritten') return t('Could not check for earlier messages: this hub could not save its copy of this conversation\'s history');   // r8097 (2)
  if (code === 'device-agent-old') return t('Could not check for earlier messages: the VibeSpace agent on the machine this conversation runs on is too old to read them — reconnect the machine to upgrade it');   // B-1309 step A (主开发 r16778 (5)): the machine answers; only its agent is behind
  if (code === 'copy-moved') return t('Could not check for earlier messages: this conversation\'s files on its machine have changed, and this hub does not have all of the new ones');   // B-1309 step A3: the window keeps the list it was drawn from, and the lines before it are of other files; no try is promised
  return t('Could not check for earlier messages');
}

/** An older page failed (the slab's retry row). */
export function slabFailedWords(code) {
  if (code === 'device-not-looked') return notLookedWords();
  if (code === 'device-unreachable') return t('Couldn\'t load earlier messages: the machine this conversation runs on did not answer');
  if (code === 'transcript-unreadable') return t('Couldn\'t load earlier messages: this conversation\'s saved history could not be read');
  if (code === 'copy-unwritten') return t('Couldn\'t load earlier messages: this hub could not save its copy of this conversation\'s history');
  if (code === 'device-agent-old') return t('Couldn\'t load earlier messages: the VibeSpace agent on the machine this conversation runs on is too old to read them — reconnect the machine to upgrade it');
  if (code === 'copy-moved') return t('Couldn\'t load earlier messages: this conversation\'s files on its machine have changed, and this hub does not have all of the new ones');
  if (code === 'range-not-ready') return t('Couldn\'t load earlier messages yet: they are still being read — try again in a moment');   // E7 (主开发 r9361): a later page the hub sent back by name
  if (code === 'file-moved') return t('Couldn\'t load more of this conversation: its saved history moved (forked or replaced) — open it again to read it as it is now');   // E7 step two (r9479 (3)): its row carries the press that opens it again
  return t('Couldn\'t load earlier messages');
}

/** A search of the whole conversation could not finish (the bar's status, never «No results»). */
export function searchFailedWords(code) {
  if (code === 'device-not-looked') return notLookedWords();
  if (code === 'device-unreachable') return t('The search could not finish: the machine this conversation runs on did not answer — press Enter to try again');
  if (code === 'transcript-unreadable') return t('The search could not finish: this conversation\'s saved history could not be read — press Enter to try again');
  if (code === 'copy-unwritten') return t('The search could not finish: this hub could not save its copy of this conversation\'s history — press Enter to try again');
  if (code === 'device-agent-old') return t('The search could not finish: the VibeSpace agent on the machine this conversation runs on is too old to search its older messages — reconnect the machine to upgrade it');
  if (code === 'copy-moved') return t('The search could not finish: this conversation\'s files on its machine have changed, and this hub does not have all of the new ones');
  return t('The search could not finish — press Enter to try again');
}

/** E1 (主开发 r7068 / r8097): ONE ID A CARD — in the conversation's OWN id form only. A slab card whose id the page already holds (its
 *  window, a slab drawn before) is not drawn again when the hub minted it in this conversation's form (its hub session id: the ids
 *  the window's own cards carry). The release's `gap:` ids are drawn as the release drew them: a reader that carries no stamp (a
 *  paired machine's slabs are the release's lines) may mint one id for two parts of a message, and dropping either would drop a
 *  REAL card. `held` is grown by what is drawn: a Set of ids, or the page's Map of NAMES (holdNames below: a card's own id → 'id', the
 *  record's id a hash-keyed card WEARS → 'worn'). With the Map (主开发 r11222 (1), r11411 R4 (b)): a slab card whose own id the page holds
 *  is that card; a record's card (`:u:`) whose id a held hash card wears is that card; a hash card whose record's id the page holds AS A
 *  CARD (moved there by a `lines` op) is that card — and NEVER is a hash card dropped for a record another hash card wears: two folded
 *  sends share their record's uuid and are two cards, both drawn — in every order: the hub re-keys neither of them
 *  (src/server/card-lines.js place, 主开发 r11614 T1), so no page ever holds that record's id as a card beside them. TWO PLACES OF THE FILE ARE TWO CARDS (主开发 r16180): a program started again writes a stretch of its conversation once more, ids and
 *  all, and a record may come back with other words; a card whose name a drawn card of another LINE holds is drawn, under a name with its own line
 *  (placeId), and says no more that the hub's list holds it, or its rows (`inList`, `inRows`: they have the other place). `lines` = the held names whose card's line is known, a Map (a window's card says none: where its list holds the name, the hub has
 *  named the page's card already, src/server/card-lines.js asHeld). PURE but for its two arguments. */
export function slabCardsToDraw(msgs, held, { lines = null } = {}) {
  const kinds = held instanceof Map;
  const asCard = (n) => (kinds ? held.get(n) === 'id' : held.has(n));
  const out = [];
  for (const msg of Array.isArray(msgs) ? msgs : []) {
    const id = msg && msg.id ? String(msg.id) : '';
    const gap = id.startsWith('gap:'), names = id && !gap ? cardNames(msg) : [];
    const by = gap ? (held.has(id) ? id : null) : names.length ? (held.has(names[0]) ? names[0] : names.length > 1 && asCard(names[1]) ? names[1] : null) : null;
    if (by !== null) {
      const own = isElsewhere(msg, lines ? lines.get(by) : null) ? placeId(id, msg.srcLine) : id;
      if (gap || (own !== id && !held.has(own))) { out.push(own !== id ? { ...msg, id: own, ...(msg.inList ? { inList: false } : {}), ...(msg.inRows ? { inRows: false } : {}) } : msg); if (kinds) held.set(own, 'id'); else held.add(own); }
      continue;   // one card, whichever name came first
    }
    out.push(msg);
    if (kinds) { if (id) held.set(id, 'id'); if (names.length > 1 && held.get(names[1]) !== 'id') held.set(names[1], 'worn'); }
    else { if (id) held.add(id); for (const n of names) held.add(n); }
  }
  return out;
}

/** A PAGE ASKED BY A RECORD ENDS WITH THAT RECORD's OWN LINE (chat-floor.js _olderByRecord), so a card that stands in the window comes once more: under the window's own names, or, where
 *  its session is gone, under the release's (`gap:`). It is one of the window's by the rest of its name, whatever number that name ends with where the words are the same: a list that begins inside an answer counts
 *  its parts from there (as src/server/card-lines.js sameBlock), and a record the file holds a second time is numbered `.1` there. `drawn` = the cards that stand here (one that comes without its words: by the
 *  name alone). PURE → the others */
export function pastHeld(msgs, drawn) {
  const rest = (id) => id.slice(id.indexOf(':')), whole = (r) => (/^:[mu]:/.test(r) ? r.replace(/\.\d+$/, '') : r), held = new Map();
  for (const c of drawn) for (const id of cardNames(c)) { const r = rest(id), k = whole(r); if (!held.has(k)) held.set(k, []); held.get(k).push([r, c]); }
  const part = (c) => { const b = (Array.isArray(c.content) && c.content[0]) || {}; return [b.type, String(b.text ?? b.thinking ?? '')]; };
  const says = (a, b, named) => { const [k, x] = part(a), [l, y] = part(b); return k === l && (x === y || (named && (x.startsWith(y) || y.startsWith(x)))); };
  const stands = (m, r) => (held.get(whole(r)) || []).some(([name, c]) => (!c.content || (name === r && !r.startsWith(':m:')) ? name === r : says(c, m, name === r)));
  return msgs.filter((m) => !cardNames(m).some((id) => stands(m, rest(id))));
}

/** Is this card of an older page ANOTHER PLACE of the file than the drawn card that holds its name, whose line is `line`? Only where both lines are
 *  known; one of the hub's own cards has no place of its own */
export const isElsewhere = (msg, line) => !!msg && !msg.aside && Number.isFinite(msg.srcLine) && Number.isFinite(line) && line !== msg.srcLine;

/** THE PAGE's NAMES of a card it holds, into its Map (slabCardsToDraw): its own id as a card, and the record's id a hash-keyed card
 *  wears (cardNames) — never over a card that holds that id itself. → the Map */
export function holdNames(held, m) {
  const [own, rec] = cardNames(m);
  if (own) held.set(own, 'id');
  if (rec && held.get(rec) !== 'id') held.set(rec, 'worn');
  return held;
}

const UUID_SHAPE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;   // src/history-at.js's own shape
/** E7 STEP FOUR UNIT B (主开发 r11222 (1)): ONE CARD, TWO NAMES. A typed message is keyed by its own bytes' hash (`<prefix>:h:…`) until its
 *  re-key gives it its record's key (`<prefix>:u:<uuid>`, the id a full load and E4's range cards give it); the card carries that record's
 *  uuid from the wrapper's stamp on, and a page read by line keeps the uuid on the card it names by the held id (src/server/card-lines.js
 *  asHeld). So a card's NAMES are its id and, for a hash-keyed card that carries a record's uuid (never the stdout placeholder), its
 *  record's id: a page that holds either holds the card, whichever came first — the `lines` op that moved it, or a reply composed before
 *  it. → [id] | [id, recordId] */
export function cardNames(m) {
  const id = m && m.id != null ? String(m.id) : '';
  if (!id) return [];
  const i = id.indexOf(':h:'), u = m && typeof m.uuid === 'string' ? m.uuid : '';
  return i > 0 && UUID_SHAPE.test(u) && !/-0{11,}1?$/.test(u) ? [id, `${id.slice(0, i)}:u:${u}`] : [id];
}

/** E4 stage 1 (the ten lines §4 find 11 and condition (c)): THE PAGE's REPLACE-IN-PLACE RULE. An OLDER card the page already drew (a
 *  slab card: its window's own cards are the resident's, never touched here) whose new copy DIFFERS — its status, its rewound mark, its
 *  content (a tool's result), its task — is REPLACED IN PLACE by id: never dropped as held, never drawn twice. That is a card drawn
 *  before the pass reached its later edit (E1's slab answered while the pass walked: a subagent that ended on a later page still
 *  «running») becoming the true card when the range arrives. `drawn` = Map id → the mark that card was drawn with (cardMark); `lines` = Map id → its line, where known:
 *  a card of another line is another place's (主开发 r16180), never this one's new copy. PURE. → the cards to replace */
const cardSig = (m) => JSON.stringify([m && m.status != null ? m.status : null, m && m.rewound != null ? m.rewound : null, m && m.content != null ? m.content : null, m && m.taskInfo != null ? m.taskInfo : null]);
/** the copy a card was drawn with, as a SHORT MARK kept on its element (主开发 r9089 (6)): its length and a 32-bit hash — never the card's
 *  whole content a second time in the page */
export function cardMark(m) { const s = cardSig(m); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return `${s.length}:${h.toString(16)}`; }
export function slabCardsToReplace(msgs, drawn, { lines = null } = {}) {
  const out = [];
  for (const msg of Array.isArray(msgs) ? msgs : []) {
    const id = msg && msg.id ? String(msg.id) : '';
    if (!id || !drawn.has(id) || (lines && isElsewhere(msg, lines.get(id)))) continue;
    if (drawn.get(id) !== cardMark(msg)) out.push(msg);
  }
  return out;
}

/** THE CARDS OF A PAGE THAT STILL SAY THEIR WORK IS RUNNING. On a page the hub drew by itself such a card may be wrong: its end may stand on a later page (src/lib/chat-view-seek.js _putRight) */
export const runningIn = (msgs) => (Array.isArray(msgs) ? msgs : []).filter((m) => m && m.taskInfo && m.taskInfo.status === 'running');

/** 主开发 r8943 (1) / (3), r9089 (5): THE PLAIN SENTENCE where an older page the hub drew BY ITSELF (E1's slab) begins: the conversation
 *  past the walk's memory budget (`over-budget`: once a window — every older page is drawn so), the walk still reading when this page
 *  was asked (`late`: once too, a person who pages up while the walk is on its way meets one such page after another, 主开发 r17937), or the walk's
 *  lane failing it (`lane`: a worker gone, its deadline, a busy turn), said at EACH such page, promising nothing of the next. The first two ONLY WHERE THERE IS SOMETHING TO MISTAKE (主开发 r18009): at a page one
 *  of whose cards (`msgs`) is a subagent or a workflow that still says it is running; any other page of them says nothing. → the words, or null (every other answer) */
export function rangeNoteWords(cards, msgs) {
  if (cards !== 'lane' && !runningIn(msgs).some((m) => m.taskInfo.type !== 'command')) return null;
  if (cards === 'over-budget') return t('This conversation is too large to draw its older messages as a whole, so they are drawn page by page: a subagent or workflow whose end is on a later page may show as still running.');
  if (cards === 'late') return t('Earlier messages were still being read, so this page is drawn by itself: a subagent or workflow whose end is on a later page may show as still running.');
  if (cards === 'lane') return t('Earlier messages could not be read as a whole just now, so this page is drawn by itself: a subagent or workflow whose end is on a later page may show as still running.');
  return null;
}

/** …said once among the drawn pages: it holds for them all */
export const rangeNoteOnce = (cards) => cards === 'over-budget' || cards === 'late';

/** 主开发 r15902: a page drawn by itself wears what the file's own rows took back (src/server/card-lines.js takenBack). Where the hub could not
 *  read those rows, or not in time, the answer says `takenBack: 'unread'` — and the PERSON reads it on that page, never a mark left out in
 *  silence. → the words, or null (the page was checked, or needs no check) */
export function notCheckedWords(takenBack) {
  return takenBack ? t('This page could not be checked for messages taken back later: some shown here may have been taken back without a mark.') : null;
}
/** 主开发 r16001: …and where the hub did not learn in time where its own cards stand among this page's lines (src/server/card-lines.js ownCards), the
 *  answer says `ownCards: 'unread'`: they are missing here, said in the same row. → the words, or null */
export function notPlacedWords(ownCards) {
  return ownCards ? t("VibeSpace's own cards could not be placed on this page: messages from other agents, notices and files of this time may not be shown here.") : null;
}
