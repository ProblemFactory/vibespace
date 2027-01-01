import { t } from './i18n.js';
import { cardNames } from './history-causes.js';
import { cardKeyOf } from './chat-search.js';

// WHERE A READER STANDS, KEPT OVER A REDRAW (主开发 r16897 (2a), row B-54e3). A chat window is drawn anew when the hub began again, when its list was
// let go and made anew, when a View History's file was replaced: the cards go and the newest messages come, and a person who was reading further up
// was thrown to the end. Here the place is WRITTEN (which card stands at the pane's upper edge, and how far from it), OWED from the redraw on, and
// SPENT once: on that card where the new list holds it (road 1), else at the newest messages with one sentence (road 4). Nothing is asked of the hub.
// The first half is PURE; the second is the view's (installChatPlace). ⇒ docs/kb-bugfix-invariants.md «A READER KEEPS THEIR PLACE OVER A REDRAW»

const SAME_TIME_MS = 2000;   // two readings of one record's time on one clock
const CLOCKS_MS = 5 * 60000;   // the cards both lists hold say how far their clocks are apart; what is this far off that is another card, whatever its words
const HEAD = 120, PART = 12;   // the beginning of a card's words that is kept; the least of it that says something where one is only the beginning of the other
const TELLING = 24;   // words this long, met once in a list, tell a card from the others
const FAR = 40, STEPS = 5;   // how many cards on each side are kept by name; how far a neighbour is looked for

/** the name of a record: a message's, a record's or a call's own id. A hash of the words names none, nor does a count: the hub numbers a sub-agent's row and
 *  a call that came without an id by its own list, and an ask by its process */
const isName = (k) => /^[mu]:/.test(k) || (/^t:/.test(k) && !/^t:(?:collab:.*|\d+|.*:h:[0-9a-z]+:\d+(?:\.\d+)?|.*:s\d+(?:\.\d+)?)$/s.test(k));
/** ONE PLACE of a record the file holds twice (src/history-seam.js placeId): that place's name alone. The list has the other one under the record's */
const isPlaced = (k) => /@L\d+(?:\.\d+)?$/.test(k);
/** a card the hub made itself: numbered by it, or laid where it was at the time. No list read from the file says where it stood */
const isHubs = (k) => /^(?:s\d+(?![0-9a-z])|bp:|n:|bs:|gm:|af:)/.test(k);   // (`s12`; a card of a record is called by its run and its line, and one run in a hundred and thirty begins with an s and a digit: `s4k2x9ab.7`)
const recordOf = (k) => (k.startsWith('t:') ? k : k.replace(/\.\d+$/, ''));   // a call's id is its agent's own, whatever it ends with

/** WHAT A CARD IS KNOWN BY → { keys, role, kind, head, ts }. A call keeps its kind when its result comes. Only the beginning of its words is read */
export function factsOf(m) {
  const c = (m && Array.isArray(m.content) && m.content[0]) || {}, call = m && m.toolCallId, few = (v) => (typeof v === 'string' ? v : v == null || typeof v === 'object' ? '' : String(v)).slice(0, 2 * HEAD);
  const words = call ? [c.toolName || m.toolName, m.collab && (m.collab.agentPath || m.collab.target), ...Object.values(c.input && typeof c.input === 'object' ? c.input : {}).slice(0, 4)].map(few).join(' ') : (m && Array.isArray(m.content) ? m.content : []).slice(0, 4).map((b) => few(b && (b.text || b.thinking))).join(' ');
  const ids = cardNames(m).map(cardKeyOf);
  return {
    keys: ids.length && isPlaced(ids[0]) ? [ids[0]] : [...new Set([...ids, ...(call && isName(`t:${call}`) ? [`t:${call}`] : [])])].filter(Boolean),
    role: (m && m.role) || '', kind: call ? 'call' : String(c.type || ''), head: words.replace(/\s+/g, ' ').trim().slice(0, HEAD), ts: Number(m && m.ts) || 0,
  };
}
/** do two beginnings agree? 2 the same · 1 one goes on where the other ends (an answer still being written) · 0 no */
const agree = (a, b) => (a === b ? 2 : a.startsWith(b) || b.startsWith(a) ? 1 : 0);
const shorter = (a, b) => Math.min(a.head.length, b.head.length);
const alike = (a, b) => !!a && !!b && a.role === b.role && a.kind === b.kind && shorter(a, b) > 0 && agree(a.head, b.head) > (shorter(a, b) < PART ? 1 : 0);   // two letters are the beginning of anything
const told = (a, b) => alike(a, b) && shorter(a, b) >= TELLING;   // the same long words: «done» stands under every «continue»
/** the nearest card on one side that a list from the file holds too */
const beside = (facts, i, step) => { for (let n = 1; n <= STEPS; n++) { const f = facts[i + n * step]; if (!f) return null; if (!f.keys.some(isHubs)) return f; } return null; };
/** the keys that tell ONE card of this list, each with that card's time: a record's name, or long words met once */
function telling(facts) {
  const met = new Map(), key = (k) => (k.startsWith('h:') ? recordOf(k) : k), tells = (f, k) => isName(k) || (k.startsWith('h:') && !isPlaced(k) && f.head.length >= TELLING);
  for (const f of facts) for (const k of f.keys) met.set(key(k), (met.get(key(k)) || 0) + 1);
  return facts.map((f) => f.keys.filter((k) => tells(f, k) && met.get(key(k)) === 1).map((k) => ({ k: key(k), ts: f.ts })));
}
const middle = (ns) => (ns.length ? [...ns].sort((a, b) => a - b)[ns.length >> 1] : null);
/** HOW FAR THE TWO LISTS' CLOCKS ARE APART, by the cards both hold (`off`: that card's time now less then). A record's name says it. Long words alone say it
 *  where they were said within five minutes of each other; a larger difference is another clock only where three cards or more agree on it, and at least
 *  half of those `around`: a prompt that is sent every day is one text, a day apart, and so is its answer. null: nothing says it */
function clocksOf(shared, around) {
  const timed = shared.filter((s) => s.off != null), named = timed.filter((s) => s.named), close = timed.filter((s) => Math.abs(s.off) <= CLOCKS_MS);
  if (named.length || close.length) return middle((named.length ? named : close).map((s) => s.off));
  const at = middle(timed.map((s) => s.off)), one = timed.filter((s) => Math.abs(s.off - at) <= CLOCKS_MS).length;
  return one >= 3 && one * 2 >= around ? at : null;
}

/** THE MARKER of a drawn list (`msgs`, in its order): (i) => the mark of its card `i`: what it is, its neighbours' words, and the cards on each side by name
 *  (`n`: how many cards away) */
export function markerOf(msgs) {
  const facts = msgs.map(factsOf), own = telling(facts), near = (i, from, to) => own.slice(Math.max(0, from), Math.max(0, to)).flatMap((ks, j) => ks.map((k) => ({ ...k, n: Math.abs(Math.max(0, from) + j - i) })));
  return (i) => ({ id: String(msgs[i].id), ...facts[i], sole: !facts[i].keys.some(isName) && facts.filter((f) => alike(f, facts[i])).length === 1, before: beside(facts, i, -1), after: beside(facts, i, 1), up: near(i, i - FAR, i), down: near(i, i + 1, i + 1 + FAR) });
}

/** THE FINDER over a list as it is drawn now → (mark) => its index there, or −1.
 *  A mark that names its record is found by that name ALONE: no clock is asked, and its words may have grown (主开发 r16897). One that names none (every
 *  Codex card; a typed message before its record's id came) is looked for among the cards of its role, its kind and its words (one may be the
 *  beginning of the other: an answer still being written), and
 *   · never on the wrong side of a card both lists hold;
 *   · never five minutes off the time those cards give it: where words repeat, a card that is gone has many that look like it;
 *   · it needs a proof: a time that agrees, by one clock or by what those cards say of the two; or, not far off it, the same long words right above or
 *     right below, or that it is the only card of its words on both lists. Two lists with no card in common have the time alone.
 *  Of several the one with most that agrees, then the one the hash names, then the nearest in time. None: the list does not hold it.
 *  `.instead(mark)` => the card that stands in its place then: the nearest below it by a record's name, five cards away at most, else the one behind the
 *  nearest above; or −1 */
export function finderOf(msgs) {
  const facts = msgs.map(factsOf), at = new Map(), seat = new Map();
  facts.forEach((f, i) => { for (const k of f.keys) if (!at.has(k)) at.set(k, i); });
  telling(facts).forEach((ks, i) => { for (const { k } of ks) seat.set(k, i); });
  const find = (mark) => {
    if (!mark) return -1;
    if (mark.keys.some(isPlaced)) return at.has(mark.keys[0]) ? at.get(mark.keys[0]) : -1;
    const names = mark.keys.filter(isName), same = (f) => f.role === mark.role && f.kind === mark.kind;
    for (const k of names) { const i = at.get(k); if (i != null && same(facts[i])) return i; }
    const held = (ks) => ks.filter(({ k }) => seat.has(k)).map(({ k, ts }) => ({ i: seat.get(k), named: isName(k), off: ts && facts[seat.get(k)].ts ? facts[seat.get(k)].ts - ts : null })), above = held(mark.up), below = held(mark.down);
    const clocks = clocksOf([...above, ...below], mark.up.length + mark.down.length), drift = (was, now) => (clocks == null || !was || !now ? null : Math.abs(now - was - clocks));
    const seats = (side) => side.filter((s) => s.named || s.off == null || Math.abs(s.off - (clocks || 0)) <= CLOCKS_MS).map((s) => s.i), up = seats(above), down = seats(below), records = new Set(names.map(recordOf));   // long words said again an hour later are no seat
    const mine = facts.map((f, i) => ({ f, i, fit: same(f) && !f.keys.some(isPlaced) ? agree(mark.head, f.head) : 0 })).filter((x) => x.fit > 0);
    let best = -1, most = 0, gap = Infinity;
    for (const { f, i, fit } of mine) {
      const theirs = f.keys.filter(isName), one = theirs.some((k) => records.has(recordOf(k)));
      if (names.length && theirs.length && !one) continue;   // both name their record, and it is another
      if (up.some((n) => n >= i) || down.some((n) => n <= i)) continue;
      const off = drift(mark.ts, f.ts), apart = Math.min(off ?? Infinity, mark.ts && f.ts ? Math.abs(mark.ts - f.ts) : Infinity);
      if (!one && off > CLOCKS_MS) continue;
      const over = beside(facts, i, -1), under = beside(facts, i, 1), first = alike(mark.before, over), next = alike(mark.after, under), timely = apart <= SAME_TIME_MS;
      if (fit === 1 && !one && !first && shorter(mark, f) < PART) continue;
      const only = mark.sole && mine.length === 1 && shorter(mark, f) >= TELLING;
      if (!(one || timely || (off != null && (only || told(mark.before, over) || told(mark.after, under))))) continue;
      const score = [one, timely, first, next, only].filter(Boolean).length * 2 + (f.keys.some((k) => mark.keys.includes(k)) ? 1 : 0);
      if (score > most || (score === most && apart < gap)) { best = i; most = score; gap = apart; }
    }
    return best;
  };
  /** which number in this list its card should have, held here or not: the nearest card by a record's name on either side, as many on; else by long words; null: none of them is here */
  find.about = (mark) => {
    const seats = [...mark.up, ...mark.down.map((x) => ({ ...x, n: -x.n }))].filter((x) => seat.has(x.k)).sort((a, b) => Math.abs(a.n) - Math.abs(b.n)), s = seats.find((x) => isName(x.k)) || seats[0];
    return s ? seat.get(s.k) + s.n : null;
  };
  find.instead = (mark) => {
    const near = (ks) => { const k = ks.filter((x) => x.n <= STEPS && isName(x.k) && seat.has(x.k)).sort((a, b) => a.n - b.n)[0]; return k ? seat.get(k.k) : -1; };
    const below = near(mark.down); if (below >= 0) return below;
    const above = near(mark.up); return above >= 0 && above + 1 < facts.length ? above + 1 : -1;
  };
  return find;
}

const PLACE_MS = 150;   // a scroll's place is written this long after it, at most
const SETTLED_MS = 1600;   // a landing's heights are real ones for this long; then the browser's estimates come back (a jump's own time, chat-view-seek)
const HELD_MS = 800;   // …and through their return it is held for as long as a hold lasts
const OFTEN_MS = 60000;   // a View History drawn anew for the third time within this, with no act of the person between: it says so and waits for a press
const idOf = (el) => (el && el.dataset && (el.dataset.msgId || el.dataset.gapId)) || null;
const ASKED = '.chat-permission-inline .chat-ask-form, .chat-permission-inline .chat-perm-allow';   // a card whose question is still open

/** THE VIEW'S HALF, installed on ChatView.prototype at chat-view.js's tail. Its state: `_place` { id, top, head, mark } the reader's own card and its
 *  distance from the pane's upper edge in the list's px (`head`: it stands folded, and its run's head stands for it; `mark`: made at the hide and at the
 *  redraw, for it reads every card); null: the window follows the end. `_owedPlace` { place, held, since } from a redraw to its landing (`held`: they
 *  stand there while the history is still on its way: a scroll moves it). `_placeOpen`, `_placeAsks`: what the person had opened, and the cards whose
 *  question they were answering. `_placeUnsaid`: the place is lost and nobody has been told yet */
export function installChatPlace(ChatView) {
  Object.assign(ChatView.prototype, {
    /** A FAULT IN HERE COSTS THE PLACE, NEVER THE HISTORY: the redraw, the show and the scroll that ask go on as if nothing were kept. Said once a kind */
    _placeTry(what, f) {
      try { return f(); } catch (e) {
        if (what === 'take' || what === 'open') { for (const a of this._placeAsks || []) if (this._elements?.get(String(idOf(a.el))) !== a.el) a.el.remove(); this._placeAsks = this._placeOpen = null; }   // one that was given back already stays
        if (what !== 'open') this._owedPlace = null;
        if (what === 'picture' && this._picture) { const P = this._picture; this._endPicture(P); this._laying = { why: 'fault', ops: P.ops }; try { P.lay(); } finally { this._laying = null; } }   // the old cards never stay for good (chat-picture.js), and nothing more is asked
        if (what === 'estimates') this._setStableHeights?.(false, { recenter: false, why: 'place' });
        const told = this._placeFaults || (this._placeFaults = {}); if (told[what]) return; told[what] = true;
        this._trace?.('place:failed', { what, why: (e && e.message) || String(e) }); console.error(`[chat] the place of the reader (${what})`, e);
      }
    },
    /** the cards drawn now, first to last, each with its record */
    _placeCards() {
      const byId = new Map((this._messages || []).map((m) => [String(m.id), m])), out = [];
      for (const el of this._messageList?.children || []) {
        const id = idOf(el); if (!id) continue;
        const m = byId.get(id) || el._gapRecord || el._rawMsg || {};
        out.push({ el, m: m.id === id ? m : { ...m, id } });
      }
      return out;
    },
    /** the reader's own card: the first at the pane's upper edge or below it that a list from the file can hold (else the last above), with its distance; a
     *  run that stands folded there is told by its first step. No record is read, for a scroll asks it. null where nothing has a box: a window that is not
     *  shown knows no place */
    _readPlace() {
      const list = this._messageList; if (!list || !list.clientHeight) return null;
      const asked = this._caretPlace(), edge = this._edgePlace(); return asked ? { ...asked, edge: edge && edge.id !== asked.id ? edge : null } : edge;
    },
    _edgePlace() {
      const list = this._messageList, st = list.scrollTop, hubs = (id) => isHubs(cardKeyOf(id));
      const spot = (el) => {
        const own = idOf(el), run = own ? null : this._runs?.find((r) => r.header === el && !r.open), steps = (run && run.members ? run.members : []).map(idOf).filter(Boolean);
        const id = own || steps.find((k) => !hubs(k)) || steps[0]; return id ? { id, top: el.offsetTop - st, head: !own } : null;
      };
      let last = null, hub = null;
      for (const el of list.children) {
        if (!(el.offsetHeight > 0)) continue;
        if (el.offsetTop + el.offsetHeight <= st) { last = el; continue; }
        const at = spot(el); if (at && !hubs(at.id)) return at;
        hub = hub || at;
      }
      for (let el = last; el; el = el.previousElementSibling) { const at = el.offsetHeight > 0 ? spot(el) : null; if (at && !hubs(at.id)) return at; hub = hub || at; }
      return hub;
    },
    /** A QUESTION THEY ARE ANSWERING IS THEIR PLACE, wherever the pane's edge is (主开发 r17538): the caret stands in it, so its card is the one that must not leave the
     *  page (on a phone the keyboard would close). An open one, and one that is seen: who clicked into it once and reads far away from it reads there. `edge`: the card at the
     *  pane's edge, written beside it, for the time when nobody asks any more (_placeIn) */
    _caretPlace() {
      const list = this._messageList, at = this._suspended || typeof document === 'undefined' ? null : document.activeElement;
      const el = at && list.contains(at) && at.closest?.('.chat-permission-inline') ? at.closest('.chat-msg') : null, id = idOf(el); if (!id || !(el.offsetHeight > 0) || !el.querySelector(ASKED)) return null;
      const top = el.offsetTop - list.scrollTop; return top < list.clientHeight && top + el.offsetHeight > 0 ? { id, top, head: false, asked: true } : null;
    },
    /** WHERE THEY ARE, as far as it is known without reading the pane's edge: in the question under the caret; else at the place written last. A question that place names and the caret
     *  has left (they answered it, or went on) is no place any more: the card at the edge, written beside it, is. Of a hidden window nobody can tell: the place stays as it was written */
    _placeNow() {
      const at = this._place, asked = this._caretPlace(), edge = at?.asked ? at.edge : at;
      if (asked) return { ...asked, edge: edge && edge.id !== asked.id ? edge : null };
      return at?.asked && !this._suspended ? edge || at : at;
    },
    /** `place` with its card's mark; as it is where that card is drawn no more and it has one; else null */
    _markedPlace(place, cards = this._placeCards(), mark = markerOf(cards.map((c) => c.m))) {
      const at = (p) => (p ? cards.findIndex((c) => String(c.m.id) === p.id) : -1), i = at(place), e = i >= 0 ? at(place.edge) : -1;
      return i >= 0 ? { ...place, edge: e >= 0 ? { ...place.edge, mark: mark(e) } : null, mark: mark(i), roads: this._placeRoads?.(cards, i) || null } : place && place.mark ? place : null;
    },
    /** a scroll: the place is written a moment later, once */
    _placeSoon() {
      if (this._picture) this._picture.moved = Date.now();
      if (this._room) this._roomShrinks();
      if (!this._placeTimer && !this._disposed) this._placeTimer = setTimeout(() => { this._placeTimer = null; this._placeTry('note', () => this._notePlace()); if (this._picture) this._pictureStep(); }, PLACE_MS);
    },
    /** WHO WRITES IT: a window that is shown, whose heights have settled, over the reader's own cards. Over the few cards of a history still on its way the
     *  place stays what it was till the person moves away from their end: then it is where they read now, as with every newer act */
    _notePlace() {
      if (this._disposed || this._suspended) return;
      if (Date.now() < (this._resumeSettleUntil || 0)) { this._placeSoon(); return; }
      const list = this._messageList, owed = this._owedPlace, still = () => list.scrollHeight - list.scrollTop - list.clientHeight < 2;   // asked last: a window that follows its end, or owes nothing, pays for no layout here
      if (owed && !owed.held && (this._pinned || !this._readerActedSince(owed.since) || still())) return;   // a turn of the wheel that moves nothing is no move
      const place = this._pinned ? null : this._readPlace(); if (!place && !this._pinned) return;
      this._place = place;
      if (owed) { owed.held = true; if (place) owed.place = place; else this._owedPlace = null; }
    },
    /** a window is hidden: the place written last is the last word (150 ms old at most), and its show lands it again (a list with no box forgets its scroll).
     *  NO LAYOUT IS READ HERE: the page has marked the window as hidden by now, and a switch of the desktop hides many at once (inc-mtd54h45) */
    _placeHides() {
      this._placeTry('note', () => {
        if (this._pinned) this._notePlace();
        const owed = this._owedPlace; if (owed && !owed.held) return;   // it goes by the list it was taken from: among the cards here its id may be another one's
        const at = owed ? owed.place : this._place, place = at && this._markedPlace(at);
        this._place = place; this._owedPlace = place && (owed || Date.now() < (this._placeLanded?.until || 0)) ? { place, held: false, since: Date.now() } : null;   // hidden while a landing's own heights stand for a moment: its show lands it once more
      });
    },
    /** does this window go with the end? One that is hidden by what it did when it went. One whose person asked for the end last (the ↓, a send from far
     *  up) goes there too, though that page did not come: the hub went away */
    _followsEnd() { return !!((!this._suspended && this._pinned) || this._pinnedAtSuspend || (this._endAsked && !this._readerActedSince(this._endAsked))); },
    /** BEFORE THE CARDS GO. Who follows the end is decided here, ONCE: a place already owed stays owed over a second redraw, whatever the window did
     *  meanwhile at the end of the few cards it had */
    _takePlace() { this._placeTry('take', () => this._readTheReader()); },
    _readTheReader() {
      if (this._picture) this._dropPicture();   // drawn anew by another road: the kept answer is older than this one
      const shown = !this._suspended && Date.now() >= (this._resumeSettleUntil || 0);
      if (shown && this._owedPlace && !this._owedPlace.held) this._notePlace();   // moved over the few cards a moment ago, not written yet
      clearTimeout(this._placeTimer); this._placeTimer = null;
      const cards = this._placeCards(), mark = markerOf(cards.map((c) => c.m)), owed = this._owedPlace;
      this._keepWhatWasOpened(cards, mark);
      if (this._laying?.why === 'door') { this._place = null; this._owedPlace = null; } else if (owed && !owed.held) owed.since = Date.now();   // a door: the person chose another place
      else if (this._followsEnd()) { this._place = null; this._owedPlace = null; } else {
        // the laying knows whose page is home (chat-picture.js): where the list it lays has not the card that stands at the edge now (what is above it grew, and no scroll told of it), the card it chose is the place
        const laying = this._laying, chosen = laying?.place || null, read = shown ? this._markedPlace(this._readPlace(), cards, mark) : null, here = !!read && (!chosen || read.id === chosen.id || laying.has(read.mark));
        const place = here ? read : this._markedPlace(chosen || (owed ? owed.place : this._placeNow()), cards, mark);   // hidden: what was written before; its card may have grown since
        this._owedPlace = place ? { place, held: false, since: Date.now(), sought: !!this._laying && this._laying.why !== 'hidden' } : null;   // `sought`: its page was asked for already
      }
      if (!this._owedPlace) return;
      const { roads } = this._owedPlace.place; if (roads && this._linesElsewhere?.()) roads.line = null;   // owed over two redraws: a line of the file before is no place in this one
      clearTimeout(this._cvRestoreTimer);
      this._setStableHeights?.(false, { recenter: false, why: 'place' });   // an older jump's landing, or a search's, is not made again over the new cards
    },
    /** what the person had opened (a card's own parts, a run of steps), by its card's mark; and the cards with an open question, which stay in the document
     *  through the sweep (_placeKeeps): what is picked and typed there, and the caret, stay. A card still being written is open by the page's own hand (a
     *  thought): it says nothing of the person. A reply typed into a For-you card is made its draft first: it stands in the box when they open it again */
    _keepWhatWasOpened(cards, mark) {
      this.app?.foryouRows?.stash?.(this._messageList);
      const was = this._placeAsks || [], asks = [], open = [];
      for (let i = 0; i < cards.length; i++) {
        const { el, m } = cards[i], parts = m.status === 'streaming' ? [] : [...el.querySelectorAll('details')].map((d) => (d.open ? d.className : null)), run = !!this._runExpanded?.has(el), sticky = !!this._runStickyOpen?.has(el);
        if (!this._readOnly && !was.some((a) => a.el === el) && el.dataset.msgId && el.querySelector(ASKED)) asks.push({ el, mark: mark(i) });
        else if (run || parts.some((c) => c != null)) open.push({ mark: mark(i), parts, run, sticky });
      }
      this._placeAsks = [...was, ...asks]; this._placeOpen = [...(this._placeOpen || []), ...open];
    },
    _placeKeeps(el) { return !!this._placeAsks?.some((a) => a.el === el); },
    /** THE NEW CARDS COULD NOT BE LAID (the redraw threw; the next attach heals it): a kept question leaves the list, or it would stand beside its twin */
    _placeThrown() { for (const a of this._placeAsks || []) a.el.remove(); },
    /** is the history still on its way (or another redraw)? */
    _placeWaits(msg) { return !!(msg && msg.historyNotLoaded) || !!this._historyNotShown || !!this._historyNotLoadedEl?.isConnected || this._copyMoved === true || !!this._resetPending; },

    /** THE NEW CARDS STAND (and what was held for them is laid): what was opened is opened, an open question gets its own card back, the place is settled */
    _spendPlace(msg = null) {
      this._linesOf = null;   // the cards that stand are this list's own (chat-picture _linesElsewhere)
      const waits = this._placeWaits(msg); if (this._owedPlace && msg?.turnMap?.length) this._owedPlace.map = msg.turnMap;   // where the turns stand in the list just drawn: the minimap's own rows may be the whole file's, with no places
      if (this._laying) this._pageOverSlab();   // the page around the reader's card is home (chat-picture.js)
      if (this._placeOpen?.length || this._placeAsks?.length) this._placeTry('open', () => this._openAgain(waits || this._placeStillAsked()));
      this._settlePlace(msg);
    },
    /** a place these cards do not hold, whose page is still to be asked for: at the show */
    _placeStillAsked() { const owed = this._owedPlace; return !!owed && !owed.held && !owed.sought && !!owed.place.roads && !this._laying?.page && this._placeIn(owed.place, false).i < 0; },
    _openAgain(waits, aside = !!this._laying?.page || this._laying?.why === 'door') {   // `aside`: these cards are a page of many, or those a door let in; a question that is not among them is answered on where it stands
      const cards = this._placeCards().filter(({ el }) => !this._placeKeeps(el)), find = finderOf(cards.map((c) => c.m)), of = (mark) => cards[find(mark)] || null;
      const open = this._placeOpen || [], asks = this._placeAsks || [];
      const still = open.filter((o) => {
        const c = of(o.mark); if (!c) return true;
        [...c.el.querySelectorAll('details')].forEach((d, i) => { if (o.parts[i] != null && d.className === o.parts[i]) d.open = true; });   // the same part: an answered card has others in its place
        if (o.run) this._runExpanded?.add(c.el);
        if (o.sticky) this._runStickyOpen?.add(c.el);
        return false;
      });
      const wait = [];
      // the last first: each stands above the cards it is given, and of two elements of one question the later is the one on the screen
      for (const a of [...asks].reverse()) { const c = of(a.mark); if (c && c.el.isConnected && this._giveAskBack(a.el, c)) continue; a.el.remove(); if (waits ? !c : aside && !(c && this._elements.has(String(c.m.id)))) wait.unshift(a); }
      this._placeOpen = waits ? still : null; this._openLeft = waits ? null : still; this._placeAsks = waits || wait.length ? wait : null;
      if (open.length > still.length && !this._owedPlace) this._updateRuns();   // the landing makes that pass itself, once the window follows no more: at the end it closes a run nobody opened
    },
    /** a page was laid, or the pane holds the end again (chat-view _extendTop, _atEndAgain): a question they were answering when cards were laid without it is
     *  there as they left it */
    _askBack() { if (this._placeAsks?.length && !this._owedPlace && !this._placeWaits()) this._openRest(); },
    /** nothing more is asked for: what is kept still finds its card here, or goes; a question whose card may stand on another page is kept for it */
    _openRest() { if (this._placeOpen?.length || this._placeAsks?.length) this._placeTry('open', () => this._openAgain(false, this._teleported || this._windowStart > 0 || this._windowEnd < this._total)); },
    /** a card whose question is still open keeps its ELEMENT (chat-view-seek _keepOpenAsk, as at any edit): it never moves, the new cards above its twin are
     *  laid above it, and the twin goes */
    _giveAskBack(old, { el: twin, m }) {
      if (!this._elements.has(String(m.id)) || !this._keepOpenAsk(old, m)) return false;
      if (old.isConnected) { for (let n = old.nextSibling, next; n && n !== twin; n = next) { next = n.nextSibling; old.parentNode.insertBefore(n, old); } twin.remove(); } else twin.replaceWith(old);
      old.dataset.msgId = String(m.id); if (twin.dataset.ts) old.dataset.ts = twin.dataset.ts;
      this._elements.set(String(m.id), old);
      this._applyElementMarks(old, m);
      return true;
    },

    /** where the cards that stand now have `place`: its own card, or (never while the history is on its way) the one that stands there in its stead: at the
     *  edge, or as far below it as the own one began. A question kept through the sweep still stands among them: it is of the old list, and says nothing of this one. A question they
     *  were answering that asks no more (it was answered elsewhere, and its card may have folded into its run): the card that stood at the edge; where these cards do not have that
     *  one, the question's own place, and its run stays as it is */
    _placeIn(place, waits) {
      const cards = this._placeCards().filter(({ el }) => !this._placeKeeps(el)), find = finderOf(cards.map((c) => c.m)), own = find(place.mark);
      if (own >= 0 && place.asked && !cards[own].el.querySelector(ASKED)) { const { edge, asked, ...rest } = place, e = edge ? find(edge.mark) : -1; return e >= 0 ? { cards, i: e, place: edge } : { cards, i: own, place: { ...rest, head: true } }; }
      if (own >= 0 || waits) return { cards, i: own, place };
      const i = find.instead(place.mark); return { cards, i, place: i >= 0 ? this._markedPlace({ id: String(cards[i].m.id), top: Math.max(0, place.top), head: false }, cards) : place };
    },
    /** THE PLACE IS SPENT, by whichever is there first: the redraw of a window that is shown, the show of one that was hidden, the history that came after
     *  the first cards. Hidden, it stays owed; while the history is on its way it is looked for and never given up */
    _settlePlace(msg = null) { this._placeTry('settle', () => this._settle(msg)); },
    _settle(msg) {
      if (this._disposed || this._suspended || !this._messageList.clientHeight) return;
      if (this._placeTimer && this._owedPlace && !this._owedPlace.held) this._notePlace();   // moved over the few cards a moment ago, not written yet
      const owed = this._owedPlace;
      if (!owed) { if (this._endAsked && this._followsEnd()) this._setPinned(true, 'endAsked'); if (this._placeUnsaid) this._sayPlaceLost(); return; }   // the end they had pressed for is here: followed
      const waits = this._placeWaits(msg);
      if (owed.held && this._picture?.drawn) return;   // moved while their page is on its way: that ask ends by itself, and says so
      if (owed.held) { if (!waits) this._owedPlace = null; return; }   // it stands there already, and these are the same cards
      if (!waits && !this._laying && !this._placeStillAsked()) this._openRest();   // before the landing, which measures
      const { cards, i, place: spot } = this._placeIn(owed.place, waits);
      if (i >= 0) {
        owed.held = waits; if (!waits) this._owedPlace = null;
        const place = this._landPlace(spot, cards, i, waits); if (place) { this._place = owed.place = place; return; }
        owed.held = false; if (waits) this._owedPlace = owed;
      }
      if (waits) { if (!this._readerActedSince(owed.since)) this._scrollToBottom(); return; }   // at the newest of the cards there are (a list with no box forgot where it stood), where the person has not moved among them
      if (this._placeTry('sought', () => this._askForPlace?.(owed))) return;   // its page is asked for, over these cards (chat-picture.js)
      this._owedPlace = null; this._place = null; if (!this._laying) this._openRest();
      this._setPinned(true, 'placeLost');
      this._scrollToBottom();
      this._trace?.('place:lost', { cards: cards.length });
      this._sayPlaceLost();
    },
    /** THE ONE SENTENCE, road 4's alone. It hides itself after six seconds, so it waits till a person can see it: the window shown, the page not in the
     *  background. A row that stands there speaks of the list that is gone, and goes */
    _sayPlaceLost() {
      this._placeUnsaid = true;
      if (this._disposed || this._suspended) return;   // its show asks again
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        if (this._placeAwaitsPage) return;
        const seen = () => { this._placeAwaitsPage = null; if (this._placeUnsaid) this._sayPlaceLost(); };
        document.addEventListener('visibilitychange', seen, { once: true, signal: this.winInfo?._listenerCtl?.signal });
        this._placeAwaitsPage = () => { this._placeAwaitsPage = null; document.removeEventListener('visibilitychange', seen); };   // …its end: the view's (chat-view.js dispose), which may be replaced while its window lives on (row B-448c)
        return;
      }
      this._placeUnsaid = false;
      this._showHistoryStatus(t('This window lost its place in the history, so it is drawn again from the newest messages.'), { kind: 'info', about: 'redrawn', autoHideMs: 6000 });   // read first: the page that the same turn of the wheel asks for waits with its word (chat-view _beginHistoryLoad)
    },
    /** A SHOW WHOSE PLACE THE CARDS DO NOT HOLD, or whose person had pressed for the end before it was hidden, is known before the first picture: the window
     *  goes to its end as one that followed it, with the show's own repair against the heights that settle late (chat-view.js _applySuspend) */
    _placeAtShow() {
      this._placeTry('show', () => {
        const owed = this._owedPlace, ends = owed ? !owed.held && !this._placeWaits() && this._placeIn(owed.place, false).i < 0 : this._endAsked && this._followsEnd();
        if (ends) { this._setPinned(true, owed ? 'placeLost' : 'endAsked'); this._pinnedAtSuspend = true; }
      });
    },
    /** ROAD 1: the reader's own card, as far from the pane's edge as it was. In this task, so no picture is drawn between; every height is a real one from the
     *  first (stable heights), and it is held while they settle and once more when the estimates come back, till the person acts. → the place as it stands
     *  now, null where neither that card nor one below it has a box */
    _landPlace(place, cards, i, waits = false) {
      const list = this._messageList, el = cards[i].el, edge = () => list.getBoundingClientRect().top;
      if (this._room) this._roomShrinks(true);
      this._cancelForcedScroll?.('place');   // the load's own way to the end
      this._pinnedAtSuspend = false; this._clearResumeRetail?.();   // …and the show's
      clearTimeout(this._cvRestoreTimer);
      this._setPinned(false, 'place');   // before the pass over the runs, which closes what nobody opened in a window that follows
      this._updateRuns();
      if (!place.head && !(el.offsetHeight > 0)) this.revealRecord(el);
      const run = place.head ? this._runs?.find((r) => r.members?.includes(el) && r.header?.isConnected) : null;
      let at = run ? run.header : this._standsAt(el), top = place.top;
      if (!(at.offsetHeight > 0)) at = cards.slice(i + 1).map((c) => c.el).find((n) => n.offsetHeight > 0);   // hidden by the page's own rule now: the first below it that shows
      if (!at) return null;
      if (at !== el && !run) top = Math.max(0, top);   // another one in its stead begins at the edge, not above it
      this._setStableHeights(true, { why: 'place' });   // before a height is asked: a new card has the browser's estimate till then, and a long one read far down would be taken for a short one
      if (at.offsetHeight + top < 1) top = 0;   // read far down in a card that is short now: it stands there whole, not the cards after it
      let by = at;   // held by it; a run's head is made anew at every pass over the runs, so it is held by the first card below the run
      if (!idOf(at)) for (let n = at.nextElementSibling; n; n = n.nextElementSibling) if (n.dataset?.msgId && n.offsetHeight > 0) { by = n; break; }
      const since = Date.now(), mine = this._placeLanded = { until: Date.now() + SETTLED_MS + HELD_MS }, stop = () => !!this._disposed || !!this._suspended || this._placeLanded !== mine || this._placeTouched(since);
      let want = 0;
      this._cvRestoreTimer = setTimeout(() => this._placeTry('estimates', () => this._estimatesBack(by, want, stop)), SETTLED_MS);
      this._putAt(at, top);
      const short = at.offsetTop - list.scrollTop - top; if (Math.abs(short) >= 1 && (this._laying?.page || place.asked) && this._roomFor(at, top)) this._putAt(at, top);   // a page of folded steps, or the newest messages alone round a question they are answering: room for what is not here yet (chat-picture.js)
      const off = Math.round(at.offsetTop - list.scrollTop - top);
      want = by.getBoundingClientRect().top - edge();
      this._trace?.('place:kept', { off, waits: waits ? 1 : 0 });   // `off`: what the list's own ends could not give
      this._holdReaderTop(by, edge() + want, { stop });
      this._updatePosIndicator?.();   // «a–b / n» counts this list now, and this scroll is the landing's own: the listener says nothing of it
      return { ...place, id: String(idOf(el)), mark: { ...place.mark, id: String(idOf(el)) } };
    },
    /** `el` as far below the pane's upper edge as `top` says (both the list's own px) */
    _putAt(el, top) { this._markLandingFrame?.(); this._traceExpect('place'); this._messageList.scrollTop = el.offsetTop - top; },
    /** did the person do anything here since? A press that scrolls nothing counts too: what it opens may push the cards apart, and that is what they asked for */
    _placeTouched(since) { return !!this._readerActedSince(since) || (this._lastUserScrollAt || 0) > since; },
    /** THE BROWSER'S ESTIMATES COME BACK: every card not drawn yet falls to its estimate, above the reader too. So what they read now is held through it: the
     *  card they were landed on, or, where they moved since, the one at the edge. Among an older page's cards above a window by place the heights stay real for
     *  that page's life (a jumped view's come back, as after any jump), and a view-only window has no others. A LIST THAT MOVES ON BY ITSELF IS THE PERSON'S STILL: a finger's throw goes on for a second with no act to its name,
     *  so where the list moved and the card with it, the hold lets go */
    _estimatesBack(by, want, stop) {
      const list = this._messageList; if (this._disposed || this._readOnly || !list) return;
      if (!this._teleported && [...list.children].some((el) => el.classList?.contains('chat-gap-msg'))) return;
      const edge = () => list.getBoundingClientRect().top, since = Date.now(), moved = stop(), own = moved ? null : this._cardNow(by), at = own || (this._pinned || this._suspended ? null : this._gapReaderCard?.()?.el || null);   // folded away since, or gone: what stands at the edge
      const px = own ? want : at ? at.getBoundingClientRect().top - edge() : 0, top = at ? at.offsetTop - list.scrollTop : 0;
      this._setStableHeights(false, { recenter: false, why: 'place' });
      if (!at) return;
      this._putAt(at, top);
      if (this._pinned) return;   // the pin came back meanwhile by no act of theirs (the box grew, what stood below went): the view follows its end again, and a card held on would pull it back from what comes next
      let stood = list.scrollTop, gone = false;   // where this hold left the list
      const goes = () => {
        const st = list.scrollTop, off = at.getBoundingClientRect().top - edge() - px, left = Math.max(0, Math.min(stood, list.scrollHeight - list.clientHeight));   // a list that grew short is pushed back by the browser: nobody's move
        stood = Math.abs(off) >= 1 ? st + this._toListPx(off) : st;
        return gone = gone || (Math.abs(st - left) > 1 && Math.abs(off) > 1);
      };
      this._holdReaderTop(at, edge() + px, { stop: moved ? () => !!this._disposed || !!this._suspended || this._placeTouched(since) || goes() : stop });
    },
    /** the person went somewhere of their own (a jump, the ↓, a send): nothing is owed any more */
    _placeOver(via) {
      if (this._historyStatusAbout === 'redrawn' && this._isDoor?.(via) !== false) this._historyStatusAbout = null;   // why the cards are others is read, or passed over: the jump they press for has its own word (chat-view _beginHistoryLoad)
      this._letSlabIn?.(via); if (this._picture?.drawn) this._laySought(this._picture, 'hand'); if (this._room) this._roomShrinks(this._isDoor?.(via) !== false);   // an act that stays here takes no room from under the cards
      if (this._owedPlace) { this._trace?.('place:over', { via }); this._owedPlace = null; }
      if (via !== 'jumpToAsk' && via !== 'needsLand') this._leftBy = null;   // they went on (chat-picture.js _doorMissed)
      this._placeLanded = null; this._placeUnsaid = false; this._endAsked = via === 'jumpToBottom' ? Date.now() : 0;
    },
    /** a card's id changed (REKEY_PAGE's row): the mark is found by the new one too */
    _placeRekeyed(from, to) {
      const places = [this._place, this._owedPlace?.place].flatMap((p) => (p ? [p, p.edge] : []));
      for (const p of places) if (p && p.id === from) p.id = to;
      for (const p of [...places, ...(this._placeOpen || []), ...(this._placeAsks || [])]) if (p && p.mark && p.mark.id === from) { p.mark.id = to; p.mark.keys = [...new Set([cardKeyOf(to), ...p.mark.keys])]; }
    },
    /** A View History drawn anew again and again with nobody at it: the third time within a minute it is refused by its sentence and waits for a press. A live
     *  window, and one that follows the end, are never stopped */
    _movedTooOften(now = Date.now()) {
      if (!this._readOnly || (!this._owedPlace && this._followsEnd())) return false;
      const at = this._movedAt = [...(this._movedAt || []).filter((x) => now - x < OFTEN_MS), now];
      if (at.length < 3 || this._readerActedSince(at[0])) return false;
      this._movedAt = [];
      return true;
    },
  });
}
