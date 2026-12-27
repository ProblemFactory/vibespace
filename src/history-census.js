'use strict';
// E8 CUT (ii) UNIT 1, THE READING (主开发 r15227, corrected by r15240 and the design's judge; row B-54e3). The design: a hub keeps the
// newest WINDOW of a conversation's cards and lets the older ones go. PURE: no clock of its own, no I/O, imports the two card rules it
// asks. THE READING ACTS ON NOTHING: it says, in figures alone, what stands above such a window and what would stand in a cut's way, so
// the numbers and the later units are chosen from a hub and not from a guess. Its one caller: src/server/history-release.js `reading`.
//
//  · THE CHARACTERS ARE THE CARDS' OWN (`held`), never the ones fed: src/history-weight.js counts what a manager was handed and never
//    falls, and a tool's picture or its second copy are handed and stand in no card. A picture a PERSON sends does stand in its card, bytes
//    and all (`pictures`). Both figures ride the row, side by side.
//  · WHAT STANDS ABOVE: a conversation is walked from its newest card back; the card that reaches WINDOW.keep stands inside, every older
//    one above. NEVER A WHOLE LIST ON ONE TURN: `walk` is a generator that gives the loop its turn after `perTurn` cards or `sliceMs`.
//  · FIGURES ONLY: counts, sums, an agent's label and the closed or cleaned words below; never a conversation's name, id or text.
const { hasPendingHelperAsk } = require('./helper-ask.js');   // PURE: THE rule of a helper's question still waiting on its card
const { opensTurn } = require('./channel-touch.js');          // PURE: THE rule of a card that opens a turn (the harness's own fact first)

const MI = 1048576;
/** THE TWO NUMBERS, START VALUES (the judge's ruling C): past `trimAt` characters held a cut is due, down to `keep`. This reading chooses
 *  them; they stand in this one place. `MARKS`: what other windows would leave above them. */
const WINDOW = Object.freeze({ trimAt: 8 * MI, keep: 4 * MI });
const MARKS = Object.freeze([2, 4, 8, 16].map((n) => n * MI));

/** WHAT HOLDS A CONVERSATION, the first word that is true: a page shows it · a question waits (asked before the turn: a turn that waits
 *  for its answer runs too, for days) · a turn runs · off every page for less than the release's floor · ONLY the running word stands
 *  although its manager read the turn's result (`flag`) · the release may let it go now (`free`) · the release holds it for a reason of
 *  its own (`other`). */
const HOLDS = Object.freeze(['shown', 'asking', 'running', 'recent', 'flag', 'free', 'other']);
/** WHY A CUT WOULD BE REFUSED TODAY — every one that is true of a conversation, so the rows overlap: its agent's cards carry no record id ·
 *  a paired machine's · an older page in this epoch · a rewind out · a message no turn has read · a card above that something still waits
 *  on: a cut goes no further than the oldest one (the characters from it on) · the running turn reaches above the window (its own
 *  characters) · a card whose record the file has at a line nobody can say ('lost', below): the cut goes no further than that one either · a card of the part from above the list's begin (`saidAbove`), which has no place in the
 *  order of the rows ('no-row'): nor than that one, though it knows its line. A card the file does not have is no cause: it leaves beside
 *  the list (src/server/history-floor.js), and one whose line may still be learnt is asked for before a cut. */
const CAUSES = Object.freeze(['agent', 'paired', 'old-page', 'rewind', 'afloat', 'waits', 'turn', 'no-line', 'no-row']);

/** The chip states (src/queue-chips.js) of a message whose fate is still open; every other state of that table is settled (the suite holds
 *  each state to one of the two lists). */
const OPEN_CHIPS = Object.freeze(['queued', 'handed', 'kept', 'undelivered', 'unconfirmed']);
const SETTLED_CHIPS = Object.freeze(['steered', 'removed', 'read', 'stopped', 'resent', 'dismissed']);
const OPEN_CHIP = new Set(OPEN_CHIPS);
const block0 = (m) => (Array.isArray(m.content) && m.content[0] && typeof m.content[0] === 'object' ? m.content[0] : {});
const asks = (m) => { const p = m.permission; return (!!p && typeof p === 'object' && ((!p.resolved && !p.stale) || (!!p.late && p.late.state === 'waiting'))) || hasPendingHelperAsk(m); };
const presumed = (m) => !!m.taskInfo && m.taskInfo.closedBy === 'level';   // an end the hub only presumed: its record may still come
const runs = (m) => !!m.taskInfo && (m.taskInfo.status === 'running' || presumed(m));
const waits = (m) => typeof m.queueState === 'string' && OPEN_CHIP.has(m.queueState);
const offers = (m) => {
  if (m.resetCredit && typeof m.resetCredit === 'object' && !m.resetCredit.resolved) return true;
  const b = block0(m);   // an agent's browser proposal, by its block's own type (src/normalizers.js isProposalBlock), not decided or not done
  return b.type === 'browser_proposal' && (b.state === 'open' || b.state === 'approved');
};
const open = (m) => m.status === 'pending' || m.status === 'streaming';
const RULES = Object.freeze([['ask', asks], ['task', runs], ['queue', waits], ['offer', offers], ['open', open]]);
const OWED = Object.freeze(RULES.map(([word]) => word));
/** WHAT A CARD IS OWED FOR: something still waits on it, so no cut goes past it → one word, the first that is true | null */
function owedOf(m) {
  if (!m || typeof m !== 'object') return null;
  for (const [word, is] of RULES) if (is(m)) return word;
  return null;
}

// THE KIND OF A CARD, in the code's own words — unit 10's worklist is made of them, so a kind this file does not know is still said. A
// word that is not a plain one (a value from outside) reads «other».
const WORD = /^[a-z][a-z0-9_-]{0,31}$/;
const word = (v) => (typeof v === 'string' && WORD.test(v) ? v : 'other');
function kindOf(m) {
  const b = block0(m);
  if (m.noticeKind) return word(m.noticeKind) + (b.say ? '/' + word(b.say) : '');
  if (m.originKind) return word(m.originKind);
  if (m.role === 'user' && m.queueState) return 'user/' + word(m.queueState);
  if (m.role === 'tool') return 'tool';
  if (b.hookData) return 'hook';
  if (b.initData) return 'model-line';
  if (b.type === 'system_info' && (m.status === 'error' || m.status === 'interrupted')) return 'result-line';
  return word(m.role) + '/' + word(b.type);
}
/** THE CARDS WITH NO FILE LINE, in three tables by kind. `noHome`: none can come — the card's id is no record's (`home(m)` 'hub'), or its
 *  record is one the transcript never holds (STREAM_ONLY: a turn's result, the stream's first record, the hub's own auto-allow line; NOT
 *  PROVEN COMPLETE). `unplaced`: it stands between two cards that have one and none was placed on it. THE FILE MAY HOLD IT: a turn's end
 *  asks for its newest KEYS_MAX cards (src/server/card-lines.js) and the next walk begins past the highest line a card holds, so a longer
 *  turn leaves its first cards never asked for; a record the transcript does not hold stands here too. `unasked`: the rest — older than
 *  every card with a line (a load's own cards), newer than all of them, owed (never asked) or typed (its line comes with a re-key). THE
 *  LAST TWO TABLES DO NOT SAY THE FILE LACKS A CARD. `lost` (`home(m)` 'lost'): the file has its record, and nothing names the line, or it was asked for in vain too often: these alone stop a cut. */
const STREAM_ONLY = Object.freeze(['result-line', 'model-line', 'harness-informational/bypass-auto-allow']);
const KINDS_MAX = 24;   // kinds named in one table of the row; the rest are summed as «other»

const pair = () => ({ count: 0, chars: 0 });
const add = (p, chars, n = 1) => { p.count += n; p.chars += chars; };
const addKind = (map, kind, chars, n = 1) => { let p = map.get(kind); if (!p) map.set(kind, p = pair()); add(p, chars, n); };

const pictured = (m) => Array.isArray(m.content) && m.content.some((b) => !!b && b.type === 'image' && typeof b.data === 'string' && b.data.length > 0);

/** One conversation's figures as its cards are walked, newest first. */
const oneNew = (inTurn) => ({ held: 0, cards: 0, above: pair(), marks: MARKS.map(() => 0), pictures: pair(), inTurn: inTurn === true, turnAbove: 0, owed: Object.fromEntries(OWED.map((w) => [w, 0])), owedChars: 0, presumed: 0,
  lineSeen: false, noHome: new Map(), unplaced: new Map(), unasked: new Map(), lost: new Map(), between: new Map(), before: pair(), unowed: pair(), placed: pair(), early: 0, rowed: pair() });
const pour = (from, to) => { for (const [k, p] of from) addKind(to, k, p.chars, p.count); from.clear(); };
/** ONE CARD (`prev` = the one before it in the list, `w` = its own characters) into its conversation's figures. `home(m)` = what its id
 *  says of a file line: 'file' (a record's id: one may come) | 'typed' (one comes only with a re-key) | 'hub' (none can) | 'beside' (it is known, and the card does not stand there) | 'lost' (above); `lines` = its
 *  agent's cards learn file lines at all. */
function cardStep(one, m, prev, w, { keep = WINDOW.keep, home = () => 'hub', lines = false } = {}) {
  const inside = one.held < keep, line = Number.isFinite(m.srcLine);
  for (let i = 0; i < MARKS.length; i++) if (one.held >= MARKS[i]) one.marks[i] += w;   // the window's own rule at every size: the card that reaches it stands inside
  one.held += w; one.cards++;
  if (pictured(m)) add(one.pictures, w);
  if (line && one.between.size) pour(one.between, one.unplaced);   // an older card has a line: the ones since the last such card stand between the two
  if (!inside) {
    add(one.above, w); for (const p of [one.before, one.unowed, one.placed, one.rowed]) add(p, w);   // what is older than the oldest that stops a cut: of any kind, of each
    if (one.inTurn) one.turnAbove += w;
    const o = owedOf(m);
    if (o) {
      one.owed[o]++; one.owedChars += w;
      if (presumed(m)) one.presumed++;
      one.before = pair(); one.unowed = pair();   // a cut stops at the oldest of them and lets go what is older than it alone
    }
    if (m.saidAbove === true) { one.early++; one.before = pair(); one.rowed = pair(); }
    if (lines && !line) {
      const k = kindOf(m), at = home(m);
      if (at === 'lost') { one.before = pair(); one.placed = pair(); }
      if (at !== 'beside') addKind(at === 'lost' ? one.lost : at === 'hub' || STREAM_ONLY.includes(k) ? one.noHome : at === 'file' && !o && one.lineSeen ? one.between : one.unasked, k, w);
    }
  }
  if (line) one.lineSeen = true;
  if (one.inTurn && opensTurn(m, prev)) one.inTurn = false;   // the running turn's own first card: everything older is an ended turn's
}
/** …and its end: what stands without a line past the oldest card that has one is between nothing */
const oneEnd = (one) => { pour(one.between, one.unasked); return one; };

const sumOf = (map) => { const p = pair(); for (const x of map.values()) add(p, x.chars, x.count); return p; };
const table = (map) => {
  const all = [...map].map(([kind, p]) => ({ kind, count: p.count, chars: p.chars })).sort((a, b) => b.chars - a.chars || b.count - a.count || (a.kind < b.kind ? -1 : 1));
  if (all.length <= KINDS_MAX) return all;
  const rest = all.slice(KINDS_MAX - 1).reduce((p, x) => { add(p, x.chars, x.count); return p; }, pair());
  return [...all.slice(0, KINDS_MAX - 1), { kind: 'other', ...rest }];
};

/** THE WALK over the live conversations (session objects), the heaviest by fed characters first: a GENERATOR — each `yield` is the loop's
 *  turn, the caller's to give; its return value is the row's figures. The caller hands `facts(s)` (what it knows of one conversation,
 *  below), `weigh(v)` (the characters of a value's strings), `home(card)` (cardStep's), `clock()` in ms and `at` (the moment said in the
 *  row).
 *  facts → { hold, live, flagged, unsaid, label, lines, paired, oldPage, wordlessAt, rewind, afloat, away, tail, parsed, kept }
 *  `kept`: the cards that stand beside its list because nothing gives them back (they left it by a floor), told with their own number and characters.
 *  `wordlessAt`: since when a page that cannot read about a floor holds it (src/server/history-floor.js) | null. TOLD BESIDE THE CAUSES, never among them: no
 *  page of a release before unit 12 says that word, so as a cause it would hold every conversation such a page opened, and `clear` would say nothing there.
 *  `firsts`: how many init frames the managers of these lists heard (src/message-manager.js), and of how many they made a card: one that says what the one before it said makes none.
 *  Past `maxMs` the walk stops: the conversations it did not finish, its helpers' records with it, are `left`. One whose history is being rebuilt (its list is not whole
 *  yet), or whose manager or list was replaced while the loop had its turn, is `moved` (its figures are not counted). A list that grew
 *  meanwhile grew at its newest end, behind the walk. */
function* walk(sessions, { facts, weigh, home = () => 'hub', clock = () => 0, at = 0, window = WINDOW, perTurn = 1000, sliceMs = 8, maxMs = 30000 }) {
  const t0 = clock();
  let from = t0, room = perTurn;
  const r = { at, turns: 1, slice: 0, count: 0, left: 0, moved: 0, trimAt: window.trimAt, keep: window.keep, marks: MARKS.map((keep) => ({ keep, ...pair() })), fed: 0, held: 0, cards: 0, pictures: pair(),
    above: { ...pair(), cards: 0 }, due: pair(), holds: Object.fromEntries(HOLDS.map((w) => [w, pair()])), flagged: pair(), flagOnly: pair(), unsaid: pair(), turn: pair(),
    owed: { ...Object.fromEntries(OWED.map((w) => [w, 0])), chars: 0, presumed: 0 }, before: pair(), causes: Object.fromEntries(CAUSES.map((w) => [w, pair()])), clear: pair(), wordless: pair(), wordlessAt: 0,
    firsts: { heard: 0, carded: 0 }, views: pair(), records: pair(), tails: pair(), tailsAbove: pair(), frames: pair(), framesAway: pair(), rings: pair(), parsed: pair(), kept: pair() };
  const noHome = new Map(), unplaced = new Map(), unasked = new Map(), lost = new Map(), by = new Map();
  const out = () => clock() - t0 >= maxMs;
  const full = () => room <= 0 || clock() - from >= sliceMs;
  const closed = () => { r.slice = Math.max(r.slice, clock() - from); };
  const opened = () => { r.turns++; from = clock(); room = perTurn; };
  // a list from its newest end, `fn(value, the one before it)` each → 'done' | 'left' | 'moved'
  function* each(list, same, fn) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (full()) { closed(); yield; opened(); if (!same()) return 'moved'; if (out()) return 'left'; if (i >= list.length) i = list.length - 1; }
      room--;
      const v = list[i];
      if (v && typeof v === 'object') fn(v, i > 0 ? list[i - 1] : null);
    }
    return 'done';
  }
  const fedOf = (mm) => (mm && Number.isFinite(mm.fedChars) && mm.fedChars > 0 ? mm.fedChars : 0);
  const all = [...(sessions || [])].filter((s) => s && typeof s === 'object' && s._normalizer && Array.isArray(s._normalizer.messages)).sort((a, b) => fedOf(b._normalizer) - fedOf(a._normalizer));
  for (let n = 0; n < all.length; n++) {
    if (out()) { r.left += all.length - n; break; }
    const s = all[n], mm = s._normalizer;
    if (!mm || !Array.isArray(mm.messages) || s._rebuildPromise) { r.moved++; continue; }
    const list = mm.messages, f = facts(s), one = oneNew(f.live);
    const same = () => s._normalizer === mm && mm.messages === list && !s._rebuildPromise;
    const end = yield* each(list, same, (m, prev) => cardStep(one, m, prev, weigh(m), { keep: window.keep, home, lines: f.lines }));
    if (end !== 'done') { r[end]++; if (full()) { closed(); yield; opened(); } continue; }
    oneEnd(one);
    // what its helpers' views and records hold (a helper that ended meanwhile takes its list with it: nothing to count)
    const held = { views: pair(), records: pair(), kept: pair() }, valuesOf = (x) => (x && typeof x.values === 'function' ? [...x.values()] : []);
    const lists = [...valuesOf(s._subNormalizers).map((v) => ['views', v && v.messages]), ...valuesOf(s.subagentBuffers).map((b) => ['records', b]), ['kept', f.kept]].filter(([, l]) => Array.isArray(l));
    let cut = false;
    for (const [what, l] of lists) {
      let c = 0;
      if ((yield* each(l, () => true, (m) => { c += weigh(m); })) === 'left') { cut = true; break; }
      add(held[what], c, what === 'kept' ? l.length : 1);
    }
    if (cut) { r.left++; continue; }   // its time ran out inside a helper: not finished, so not counted
    if (s._taskRecords && typeof s._taskRecords === 'object') { const c = weigh(s._taskRecords); if (c > 0) add(held.records, c); }
    for (const what of ['views', 'records', 'kept']) add(r[what], held[what].chars, held[what].count);
    const fed = fedOf(mm), above = one.above.chars;
    r.count++; r.fed += fed; r.held += one.held; r.cards += one.cards;
    r.firsts.heard += num(mm.initsHeard); r.firsts.carded += num(mm.initsCarded);
    r.marks.forEach((k, i) => { if (one.marks[i] > 0) add(k, one.marks[i]); });
    add(r.pictures, one.pictures.chars, one.pictures.count);
    const a = by.get(f.label) || { label: f.label, count: 0, fed: 0, held: 0, above: 0 };
    a.count++; a.fed += fed; a.held += one.held; a.above += above; by.set(f.label, a);
    if (f.tail > 0) add(r.tails, f.tail);
    if (f.parsed > 0) add(r.parsed, f.parsed);
    if (typeof s.buffer === 'string' && s.buffer.length) add(r.rings, s.buffer.length);
    if (s._opRing && s._opRing.bytes > 0) { add(r.frames, s._opRing.bytes); if (f.away) add(r.framesAway, s._opRing.bytes); }
    if (f.flagged) add(r.flagged, one.held);   // these three over every conversation, long or short: what the release cannot free today
    if (f.hold === 'flag') add(r.flagOnly, one.held);
    if (f.unsaid) add(r.unsaid, one.held);
    if (one.above.count) {
      add(r.above, above); r.above.cards += one.above.count;
      if (one.held > window.trimAt) add(r.due, above);
      add(r.holds[f.hold], above);
      add(r.before, one.before.chars, one.before.count);
      if (f.tail > 0) add(r.tailsAbove, f.tail);
      for (const w of OWED) r.owed[w] += one.owed[w];
      r.owed.chars += one.owedChars; r.owed.presumed += one.presumed;
      for (const [k, p] of one.noHome) addKind(noHome, k, p.chars, p.count);
      for (const [k, p] of one.unplaced) addKind(unplaced, k, p.chars, p.count);
      for (const [k, p] of one.unasked) addKind(unasked, k, p.chars, p.count);
      for (const [k, p] of one.lost) addKind(lost, k, p.chars, p.count);
      if (one.turnAbove > 0) add(r.turn, one.turnAbove);
      const why = { agent: !f.lines, paired: f.paired, 'old-page': f.oldPage, rewind: f.rewind, afloat: f.afloat, waits: OWED.some((w) => one.owed[w] > 0), turn: one.turnAbove > 0, 'no-line': one.lost.size > 0, 'no-row': one.early > 0 };
      let any = false;
      for (const w of CAUSES) if (why[w]) { any = true; add(r.causes[w], w === 'turn' ? one.turnAbove : w === 'waits' ? above - one.unowed.chars : w === 'no-line' ? above - one.placed.chars : w === 'no-row' ? above - one.rowed.chars : above); }
      if (!any) add(r.clear, above);
      if (Number.isFinite(f.wordlessAt)) { add(r.wordless, above); r.wordlessAt = r.wordlessAt ? Math.min(r.wordlessAt, f.wordlessAt) : f.wordlessAt; }
    }
    if (full()) { closed(); yield; opened(); }
  }
  closed();
  r.ms = clock() - t0;
  r.noHome = table(noHome); r.noHomeAll = sumOf(noHome); r.unplaced = table(unplaced); r.unplacedAll = sumOf(unplaced); r.unasked = table(unasked); r.unaskedAll = sumOf(unasked); r.lost = table(lost); r.lostAll = sumOf(lost);
  r.by = [...by.values()].sort((x, y) => y.held - x.held);
  return r;
}

const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
const PAIRS = Object.freeze(['due', 'flagged', 'flagOnly', 'unsaid', 'turn', 'before', 'clear', 'wordless', 'views', 'records', 'tails', 'tailsAbove', 'frames', 'framesAway', 'rings', 'parsed', 'pictures', 'noHomeAll', 'unplacedAll', 'unaskedAll', 'lostAll', 'kept']);
/** THE ROW the memory census carries (its `histories.window`): this file's figures alone, under its own words. Whatever else a producer
 *  hands is not carried; the one free text is an agent's label (at most eight). null when no reading was made yet. */
function rowOf(w) {
  if (!w || typeof w !== 'object') return null;
  const p2 = (x) => ({ count: num(x && x.count), chars: num(x && x.chars) }), closed = (words, x) => Object.fromEntries(words.map((k) => [k, p2(x && x[k])])), o = w.owed || {};
  const kinds = (l) => (Array.isArray(l) ? l : []).slice(0, KINDS_MAX).map((x) => ({ kind: String((x && x.kind) || '').split('/').slice(0, 2).map(word).join('/'), ...p2(x) }));
  return { at: num(w.at), ms: num(w.ms), turns: num(w.turns), slice: num(w.slice), count: num(w.count), left: num(w.left), moved: num(w.moved),
    trimAt: num(w.trimAt), keep: num(w.keep), marks: (Array.isArray(w.marks) ? w.marks : []).slice(0, 8).map((x) => ({ keep: num(x && x.keep), ...p2(x) })), fed: num(w.fed), held: num(w.held), cards: num(w.cards), wordlessAt: num(w.wordlessAt),
    firsts: { heard: num(w.firsts && w.firsts.heard), carded: num(w.firsts && w.firsts.carded) },
    above: { ...p2(w.above), cards: num(w.above && w.above.cards) }, holds: closed(HOLDS, w.holds), causes: closed(CAUSES, w.causes),
    owed: Object.fromEntries([...OWED, 'chars', 'presumed'].map((k) => [k, num(o[k])])), noHome: kinds(w.noHome), unplaced: kinds(w.unplaced), unasked: kinds(w.unasked), lost: kinds(w.lost),
    by: (Array.isArray(w.by) ? w.by : []).slice(0, 8).map((x) => ({ label: String((x && x.label) || 'unknown').slice(0, 40), count: num(x && x.count), fed: num(x && x.fed), held: num(x && x.held), above: num(x && x.above) })),
    ...Object.fromEntries(PAIRS.map((k) => [k, p2(w[k])])) };
}

const HOLD_WORDS = Object.freeze({ shown: 'shown', asking: 'asking', running: 'a turn running', recent: 'just left or never shown', flag: 'held by the running word alone though the turn is over', free: 'may go now', other: 'held otherwise' });
const CAUSE_WORDS = Object.freeze({ agent: 'its agent keeps no file lines', paired: 'on a paired machine', 'old-page': 'an older page', rewind: 'a rewind out', afloat: 'an unread message', waits: 'a card something waits on', turn: 'the running turn itself', 'no-line': 'a card nobody can place in the file', 'no-row': 'a card from above the place its list begins at' });
/** THE JOURNAL's LINES, one reading in four: the cards (whole conversations, long or short), what stands above the window and holds it,
 *  what a cut would meet, what stands beside the cards. M = 2^20 characters (MB: bytes on disk); `now` = the census's moment. [] when
 *  there is no row. */
function linesOf(w, now) {
  if (!w) return [];
  const m = (n) => { const v = n / MI; return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10} M`; };
  const n = (x, one) => `${x} ${one}${x === 1 ? '' : 's'}`, cc = (p) => `${m(p.chars)} in ${p.count}`, owed = OWED.reduce((s, k) => s + w.owed[k], 0);
  const list = (l) => (l.length ? l.map((x) => `${x.kind} ${x.count} (${m(x.chars)})`).join(', ') : 'none');
  const said = (words, x) => { const l = Object.keys(words).filter((k) => x[k].count).map((k) => `${words[k]} ${cc(x[k])}`); return l.length ? l.join(', ') : 'none'; };
  return [
    `[memory] cards: ${n(w.count, 'conversation')} hold ${m(w.held)} characters in ${n(w.cards, 'card')} (${m(w.fed)} were fed to them; ${m(w.pictures.chars)} in ${n(w.pictures.count, 'card')} with a person's picture)${w.firsts.heard ? `; the program's first record heard ${n(w.firsts.heard, 'time')}, ${n(w.firsts.carded, 'card')} made of it` : ''}${w.by.length ? `; ${w.by.map((x) => `${x.label} ${m(x.held)} held, ${m(x.fed)} fed, ${m(x.above)} above the window`).join('; ')}` : ''}; whole conversations whose running word stands though the turn is over: ${cc(w.flagged)}, of them held by nothing else: ${cc(w.flagOnly)}; whose turn's end was never read: ${cc(w.unsaid)}; counted ${Math.max(0, Math.round((num(now) - w.at) / 60000))} min before in ${n(w.turns, 'loop turn')}, the longest ${Math.round(w.slice)} ms${w.left || w.moved ? `; not counted: ${w.left} left, ${w.moved} moved` : ''}`,
    `[memory] above a window of the newest ${m(w.keep)}: ${m(w.above.chars)} in ${n(w.above.count, 'conversation')}, ${n(w.above.cards, 'card')}; ${said(HOLD_WORDS, w.holds)}; past ${m(w.trimAt)} held: ${cc(w.due)}; in a running turn: ${cc(w.turn)}; other windows: ${w.marks.map((x) => `${m(x.keep)} leaves ${cc(x)}`).join(', ')}`,
    `[memory] a cut there stops at the oldest card something waits on, ${n(owed, 'such card')} (${OWED.map((k) => `${k} ${w.owed[k]}`).join(', ')}; ${w.owed.presumed} presumed ended; ${m(w.owed.chars)}), and would let go ${m(w.before.chars)}; held back today by: ${said(CAUSE_WORDS, w.causes)}; for none of these: ${cc(w.clear)}${w.wordless.count ? `; held by a page that cannot read about a floor: ${cc(w.wordless)}, the oldest for ${Math.max(0, Math.round((now - w.wordlessAt) / 60000))} min` : ''}; cards no file line can come for: ${list(w.noHome)}; between cards that have a line, none placed, the file may hold it: ${list(w.unplaced)}; no line asked for yet, the file may hold it: ${list(w.unasked)}${w.lost.length ? `; nobody can place it in the file, so a cut stops there: ${list(w.lost)}` : ''}`,
    `[memory] beside the cards: parsed file tails ${Math.round(w.tails.chars / MI)} MB in ${w.tails.count} (${Math.round(w.tailsAbove.chars / MI)} MB in ${w.tailsAbove.count} above the window); sent frames ${cc(w.frames)} (${cc(w.framesAway)} on no page); output rings of the chats ${cc(w.rings)}, their parsed copies of ${cc(w.parsed)}; helpers' views ${cc(w.views)}, their records ${cc(w.records)}${w.kept.count ? `; cards that left a list and that nothing gives back ${cc(w.kept)}` : ''}`,
  ];
}

module.exports = { WINDOW, MARKS, HOLDS, CAUSES, OWED, OPEN_CHIPS, SETTLED_CHIPS, STREAM_ONLY, KINDS_MAX, owedOf, kindOf, oneNew, cardStep, walk, rowOf, linesOf };
