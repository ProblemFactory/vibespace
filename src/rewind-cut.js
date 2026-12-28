'use strict';
// PURE: THE CUT A REWIND MAKES (B-437e, design-harness-features §3.2 tier one), and WHOM A COMPACTION LEFT BEHIND (row B-16b9) — the only part of the rewind the
// normalizer needs, kept apart from the door (src/rewind-door.js: the verdict, the plan, the answer table) so the
// device agent, which bundles the normalizer, carries these few lines and not the door (test-architecture §107).
// Imports only the PURE rule of who wrote a card (src/assistant-note.js), which the normalizer carries too; touches no I/O.

const { personRow } = require('./assistant-note.js');

/** OUR rewind requests carry this request_id prefix: the CLI's answer is known as ours by it. */
const REWIND_REQUEST_PREFIX = 'vsr-';
/** row B-437e, the files tier: OUR rewind_files requests (a dry run or a press) carry this prefix — the normalizer routes the
 *  CLI's answer to ONE `rewind-files-answer` meta the hub's files door waits on (src/server/rewind-files-door.js). */
const REWIND_FILES_PREFIX = 'vsf-';
/** The one number the rewind's three clocks read: the `expires_at` we state, the hub's «one at a time» mark, the page's
 *  watchdog. A LOCAL 2.1.322 never expires a request (⇒ kb-file-structure «rewind-door.js»). */
const REWIND_LIFE_MS = 60000;

/** Is this one of the person's OWN turn-starting messages? Not: a notice, an agent card, a message taken back, one still
 *  afloat (held — it reached no turn), a mid-turn steer, a companion / synthetic line, a record somebody else wrote
 *  (originKind: a task notification, a peer's message, the auto-resume continue), an EARLIER member of a batch the CLI
 *  ran as ONE record (batchOf: only the batch's last uuid is a record the CLI can cut to). */
function isPersonPrompt(msg) {
  return !!msg && msg.role === 'user' && !msg.noticeKind && !msg.rewound && !msg.originKind && !msg.synthetic
    && !msg.afloat && !msg.midTurn && !msg.batchOf && msg.startsTurn !== false && typeof msg.id === 'string';
}

/** A record that STARTS A TURN — the person's or one somebody else opened (the plan counts these; a twin has none left). */
function startsATurn(m) {
  return !!m && m.role === 'user' && !m.noticeKind && !m.afloat && !m.midTurn && !m.batchOf && m.startsTurn !== false;
}

/** A card VibeSpace drew itself (a delivered message, a notice of its own): of no record, so it wears no uuid. A tool's card
 *  wears none either and is of a record; a person's message without one (not stamped yet) is a person's. */
function ofNoRecord(m) {
  return !!m && !m.uuid && (m.role === 'system' || !!m.originKind);
}

/** A COMPACTION's SUMMARY: the card of the second of the compaction's own two lines (the first, its boundary, draws none). NO REWIND THE PROGRAM ACCEPTS TAKES IT BACK, AND IT IS NO
 *  LATER MESSAGE OF THE PERSON's. Measured (主开发 r16555: Claude Code 2.1.354, made-up files, no turn run; not measured: the shape of real files, what the model is sent
 *  after a rewind): behind a compaction the program holds its two lines first, then each record once, at its second place where it has two; it cuts there, a target
 *  that stands above the compaction alone it does not find. The summary itself as the target is the one cut that takes it. `summary` = its record says so (src/message-manager.js),
 *  and a pass's row of one, which holds no words (src/history-pass.js). By its words only where the record says that nobody typed it, as the stream's may say and no more: the same
 *  words with no such mark may be a person's, pasted in a terminal, and a rewind takes a message of the person's (主开发 r16613) */
const isSummary = (m) => !!m && m.role === 'user' && !m.typed && (m.summary === true || (m.synthetic === true && personRow({ ...m, synthetic: false }).why === 'compact'));

/** THE LINE OF A CHAT THAT WAS CLEARED (row B-8656): the hub's own word of which conversation stood before this one, and none of this one's: no rewind takes it back, whatever it goes back to (主开发 r18604). `clearLine` = a row of
 *  it says so (src/history-rows.js), for a row holds no words */
const isClearLine = (m) => !!m && (m.clearLine === true || (m.noticeKind === 'harness-informational' && !!m.content && !!m.content[0] && m.content[0].say === 'cleared'));

/** WHOM A COMPACTION LEFT BEHIND (row B-16b9; 主开发 r18529). Behind a compaction the program holds what it carried over and what was said since; a rewind to a message it does not hold
 *  is refused by it (`target_not_found`, measured: isSummary), and asked about that message's files it says no as well. So the hub knows it before (`compacted` on the card, src/message-manager.js
 *  compactAway) and says no by name (src/rewind-door.js `compacted-away`). HELD ARE: the records written behind the boundary, the second places of older ones among them; and whom the boundary NAMES
 *  as kept: in files of today those are named and not written again (seen by 主开发 on real files, kinds alone). MEASURED (主开发 r18559: Claude Code 2.1.358, made-up files, offline): above the last
 *  compaction a message is taken if, and only if, the LAST boundary names that very message. A name in an earlier one counts for nothing, nor does it that its answer is named; the files go by the same names */
/** a compaction's boundary of the conversation itself (a helper's own is none of it), said as it happens (not one the stream repeats: `historical`) */
const isBoundary = (r) => !!r && r.type === 'system' && r.subtype === 'compact_boundary' && !r.isSidechain && !r.parent_tool_use_id && r.historical !== true;
/** a boundary, as the file or the stream spells it → the ids of the records it carried over. It names each (`preservedMessages`), or an older program's the first and the last of a stretch
 *  (`preservedSegment`), which is read off the cards (`list`, or what makes it). null: a stretch whose first record no card wears: whom it kept is not known, and nobody is said to be gone */
function carriedOver(boundary, list = []) {
  const meta = boundary.compactMetadata || boundary.compact_metadata || {}, p = meta.preservedMessages || meta.preserved_messages, s = meta.preservedSegment || meta.preserved_segment, out = new Set();
  const named = p ? [p.uuids, p.allUuids, p.all_uuids].filter(Array.isArray).flat() : [];
  if (named.length || !s) { for (const id of named) if (typeof id === 'string') out.add(id); return out; }
  const cards = typeof list === 'function' ? list() : list, head = s.headUuid || s.head_uuid, tail = s.tailUuid || s.tail_uuid, from = cards.findIndex((m) => !!m && !!m.uuid && m.uuid === head);
  if (from < 0) return null;
  let to = cards.length - 1; while (to > from && !(cards[to] && cards[to].uuid === tail)) to--;
  for (const m of to > from ? cards.slice(from, to + 1) : cards.slice(from)) if (m && m.uuid) out.add(m.uuid);
  return out;
}
/** WHAT A LOAD's RECORDS SAY OF THE LAST COMPACTION AMONG THEM → { border: its own id, met: the ids of all of them, held (null: whom it kept is not known), carried: of them those that stand above it }, or null: there is none. `again` = the records whose second place behind it
 *  the list passed over (src/read-once.js listFacts). Held is, too, a card whose record stands nowhere above it: the program was handed that message, and the file has no line of it yet */
function heldBehind(records, cards, again = null) {
  let at = (records || []).length - 1; while (at >= 0 && !isBoundary(records[at])) at--;
  if (at < 0) return null;
  const border = records[at].uuid || null, met = records.filter(isBoundary).map((r) => r.uuid), held = carriedOver(records[at], cards);
  if (!held) return { border, met, held };
  const above = new Set(), carried = new Set([...held, ...(again || [])]);
  records.forEach((r, i) => { if (r && r.type !== 'assistant' && typeof r.uuid === 'string') (i < at ? above : held).add(r.uuid); });
  const line = cards.findLastIndex(isSummary);   // …but not one that stands above the compaction and of which nobody knows whether it arrived: it is offered no more than the others there (主开发 r18625)
  cards.forEach((m, i) => { if (m && m.role === 'user' && m.uuid && !above.has(m.uuid) && !(i < line && (m.queueState === 'unconfirmed' || m.queueState === 'undelivered'))) held.add(m.uuid); });
  for (const id of again || []) held.add(id);
  return { border, met, held, carried };
}

/** THE ORDER THINGS WERE SAID IN (主开发 r16307), OF THE LIST THAT IS DRAWN. A list that begins inside a stretch its file holds twice has the part from above its begin (`saidAbove`,
 *  src/message-window.js) behind what was written later: here those come first, by their own times. Every other list is its own order, handed back itself.
 *  It is the program's own order of what it holds (measured: isSummary) but for the summary, which stands here where it was written and there before all */
function inSaidOrder(list) {
  const above = list.filter((m) => m && m.saidAbove === true);
  return above.length ? [...above.sort((a, b) => (a.ts || 0) - (b.ts || 0)), ...list.filter((m) => !(m && m.saidAbove === true))] : list;
}

/** a message the agent has read (never one of which nobody knows whether it arrived), that has a name a press can say (`by`): its record's uuid, an id the CLI knows; or our own id of it, for a harness that asks for none */
const wasRead = (m, by = 'uuid') => !!m && m.role === 'user' && !m.rewound && !m.afloat && m.queueState !== 'removed' && m.queueState !== 'stopped' && m.queueState !== 'unconfirmed' && typeof m[by] === 'string' && !!m[by];
/** THE NEWEST MESSAGE TO THE AGENT IT HAS READ, its id: a rewind names it as the last one seen (src/rewind-door.js). The newest SAID, never the file's last line: the CLI
 *  refuses where a message of the person's stands behind both the target and the one told, in ITS order (measured: isSummary), and a stretch written again may end, or
 *  stop short, at an older question. Not the summary, which is no message of the person's. None: null */
function lastSeenIdOf(messages, by = 'uuid') {
  const list = inSaidOrder(messages);
  for (let i = list.length - 1; i >= 0; i--) if (wasRead(list[i], by) && !isSummary(list[i])) return list[i][by];
  return null;
}
/** The ids a page may name as the newest one it shows: a page draws the end of the list, maybe no more, and behind the newest message may stand the summary and
 *  cards from above the list's begin. So each from the end up to the first that is neither. THE LIMIT: one from above says no more than that the page drew it, so a
 *  page made before the newest question, whose own newest is such a one, passes too; how much the rewind takes is asked of the person by the server's list */
function newestShown(messages, by = 'uuid') {
  const ids = new Set();
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (!wasRead(m, by)) continue;
    ids.add(m[by]);
    if (m.saidAbove !== true && !isSummary(m)) break;
  }
  return ids;
}

/** The ids a record's cut takes back, over the messages as they stand when it is read (record order, inSaidOrder). `targetUuid` =
 *  the person's message the rewind went back to — it, the earlier members of its batch, and everything after go;
 *  else `leafUuid` = the last message KEPT (everything after it; null = nothing kept) — what VibeSpace drew right behind
 *  that one stood before the message taken back and stands on, as on the first road. A compaction's summary stands (isSummary). `placed: false` = an anchor this
 *  view does not hold (mark nothing, say it); `already: true` = this rewind is cut already (its twin record).
 *  `madeUuid` = the message the CLI's answer took back already, on the twin row that names only its leaf: that road never begins
 *  before it (主开发 r15870): what stood above that message stands, whatever the leaf says or wherever it is.
 *  ITS TWIN: `cutOver` in src/history-rows.js, the same cut over cards that left the list — a rule changed here is changed there
 *  (test-history-rows judges the two against each other). */
function cutOf(messages, { targetUuid = null, leafUuid = undefined, untilId = null, madeUuid = null } = {}) {
  const stand = Array.isArray(messages) ? messages : [], list = inSaidOrder(stand);
  const stays = (m) => m.noticeKind === 'rewound' || isClearLine(m) || (isSummary(m) && !(targetUuid && m.uuid === targetUuid));     // a rewind's own notice: never taken back, never an anchor; the line of a clear; and a compaction's summary, unless it is the target
  let from = -1;
  if (typeof targetUuid === 'string' && targetUuid) {
    from = list.findIndex((m) => m && !m.rewound && m.uuid === targetUuid);
    if (from < 0 && list.some((m) => m && m.rewound && m.uuid === targetUuid)) return { ids: [], placed: true, already: true };
    while (from > 0 && list[from - 1] && list[from - 1].batchOf === targetUuid && !list[from - 1].rewound) from--;
  } else if (leafUuid === null) from = 0;
  else if (typeof leafUuid === 'string' && leafUuid) {
    for (let i = list.length - 1; i >= 0; i--) if (list[i] && list[i].uuid === leafUuid) { from = i + 1; break; }
    while (from > 0 && ofNoRecord(list[from])) from++;
  }
  if (madeUuid) from = Math.max(from, list.findIndex((m) => m && m.uuid === madeUuid));
  if (from < 0) return { ids: [], placed: false, already: false };
  // what stood when the request went out (untilId) bounds the cut: a message sent after it ran AFTER the rewind
  const u = untilId ? stand.findIndex((m) => m && m.id === untilId) : -1, stood = u >= 0 ? new Set(stand.slice(0, u + 1)) : null;
  const behind = list.slice(from).filter((m) => !stood || stood.has(m)), end = from + behind.length, take = behind.filter((m) => m && !m.rewound && !stays(m));
  // the leaf road's twin: no TURN left after the leaf; a card left there went with the cut (no second notice) ⇒ kb
  if (targetUuid == null && from < end && !take.some(startsATurn)) return { ids: take.map((m) => m.id), placed: true, already: true };
  return { ids: take.map((m) => m.id), placed: true, already: false };
}

/** WHEN A REWIND WAS PRESSED (主开发 r15689). The CLI's row in the transcript says no time; the press does. One entry a press the
 *  CLI granted: {id, at, target = the message taken back}. `asked` = the press ({id, at}): this hub's own mark, else the wrapper's
 *  stamp; `answer` = the CLI's own words. BOTH ARE THE HUB's CLOCK, the one the cards are stamped with: the wrapper runs beside the hub
 *  for a paired machine's conversation too (src/ws-create.js: «always local, even for remote sessions»); only the records are the
 *  machine's. The first word on a press stands; the newest PRESSES_KEPT are kept. */
const PRESSES_KEPT = 64;
function withPress(presses, asked, answer) {
  const list = Array.isArray(presses) ? presses : [], at = Number(asked && asked.at) || 0, a = answer || {};
  if (!at || a.rewound !== true || typeof a.targetMessageUuid !== 'string' || list.some((p) => p.id === asked.id)) return list;
  return [...list, { id: asked.id, at, target: a.targetMessageUuid }].slice(-PRESSES_KEPT);
}
/** WHICH PRESS EACH RECORD OF A REWIND SPEAKS OF, read over a conversion's records before the first is drawn: the wrapper's buffer may
 *  stand before the transcript's row or behind it. → {presses = `known` and the ones these records tell, moments: record → its press,
 *  cuts = [{record, at}], one a known press, in their order: the record a card from after the press waits for. It is the press's row
 *  where it has one (a row that names only the last message kept takes what stands above it, though the CLI's answer made the cut
 *  before it: 主开发 r15870), else the answer}.
 *  BY THE RECORDS' PLACES, never by a time: a press is on the hub's clock, a record on its machine's.
 *  WHAT A ROW TAKES BACK: from the message it names (else from right behind the last one kept) up to the row, less what a row before it
 *  took (`tail`: these records do not reach the file's start, so an anchor that is not among them lies before them). THE HEAL right
 *  behind a row (the CLI wrote the row, then refused) is a plain explicit row that names a record INSIDE that cut, the manager's own
 *  rule (`_namesThePendingCut`); any other explicit row heals nothing.
 *  ONE PRESS IS ONE ROW's, never a healed row's: the row that names its message (written twice, the first makes the cut and the other
 *  is its twin); a row that names only the last message kept has the
 *  press whose message lies inside its cut, when it is the only one. The wrapper's record and the CLI's answer speak only behind the
 *  message they took back. */
function pressesAmong(records, known, { tail = false } = {}) {
  const list = Array.isArray(records) ? records : [], asked = new Map(), answers = [], rows = [], moments = new Map();
  let presses = Array.isArray(known) ? known : [];
  const text = (u) => typeof u === 'string' && u !== '';
  list.forEach((r, i) => {
    if (!r) return;
    const id = r.type === 'control_response' && r.response ? String(r.response.request_id) : '';
    if (r.type === 'rewind_out') asked.set(r.request_id, r);
    else if (r.type === 'last-prompt' && r.rewound === true) {
      const n = list[i + 1];
      rows.push({ r, i, heal: n && n.type === 'last-prompt' && n.explicit === true && n.rewound !== true ? n.leafUuid : null, press: null });
    } else if (id.startsWith(REWIND_REQUEST_PREFIX)) {
      const out = asked.get(id);
      presses = withPress(presses, { id, at: out && out.at }, r.response.response);
      answers.push({ id, i, said: out ? [out, r] : [r] });
    }
  });
  if (!rows.length && !answers.length) return { presses, moments, cuts: [] };
  // the place of every record a row, a heal or a press names: one more look over the list, only where there is a rewind
  const names = new Set([...rows.flatMap((w) => [w.r.cutUuid, w.r.leafUuid, w.heal]), ...presses.map((p) => p.target)].filter(text)), where = new Map();
  list.forEach((r, i) => { if (r && names.has(r.uuid) && !where.has(r.uuid)) where.set(r.uuid, i); });
  const place = (u) => (where.has(u) ? where.get(u) : -1), cutting = [];
  const inside = (w, k) => k >= 0 && k < w.i && (w.start >= 0 ? k >= w.start : tail) && !cutting.some((x) => x.i < w.i && (x.start >= 0 ? k >= x.start && k < x.i : tail && k < x.i));
  for (const w of rows) {
    const kept = text(w.r.leafUuid) ? place(w.r.leafUuid) : -1;
    w.start = text(w.r.cutUuid) ? place(w.r.cutUuid) : w.r.leafUuid === null ? 0 : kept < 0 ? -1 : kept + 1;
    if (!inside(w, place(w.heal))) cutting.push(w);
  }
  for (const p of presses) for (const w of cutting.filter((x) => x.r.cutUuid === p.target)) w.press = p;
  const free = presses.filter((p) => !cutting.some((w) => w.press === p)), fits = (w, p) => inside(w, place(p.target));
  const own = cutting.filter((w) => !text(w.r.cutUuid)).map((w) => [w, free.filter((p) => fits(w, p))]).filter(([, l]) => l.length === 1);
  for (const [w, [p]] of own) if (own.filter(([, [q]]) => q === p).length === 1) w.press = p;
  const told = cutting.filter((w) => w.press).map((w) => ({ i: w.i, record: w.r, press: w.press, row: true }));
  for (const { record, press } of told) moments.set(record, press);
  for (const a of answers) {
    const p = presses.find((x) => x.id === a.id), k = p ? place(p.target) : -1;
    if (k < 0 || k > a.i) continue;
    for (const r of a.said) moments.set(r, p);
    told.push({ i: a.i, record: a.said[a.said.length - 1], press: p });
  }
  told.sort((a, b) => a.i - b.i);
  const makes = new Map();
  for (const x of told) if (!makes.has(x.press) || (x.row && !makes.get(x.press).row)) makes.set(x.press, x);
  return { presses, moments, cuts: [...makes.values()].sort((a, b) => a.i - b.i).map((x) => ({ record: x.record, at: x.press.at })) };
}

// ── A REWIND MADE IN THE PROGRAM's OWN TERMINAL (row B-1c52) ──
// WHAT IT LEAVES IN THE FILE (主开发 r18337, r18339, r18344, r18371, r18411: Claude Code 2.1.319 to 2.1.358, made-up conversations): at the press, nothing. The first row written after it, of whatever kind, hangs
// (`parentUuid`) on the row before the message that was taken back, and right behind those first rows stands one row `last-prompt` with `explicit: true` and a leaf of zeros. Back to the VERY FIRST message it
// is the same where a row stands above that one, and in a conversation VibeSpace begins two do, the hook's of its start. Where none does, the first row hangs on nothing at all; but in the program that wrote
// the conversation itself it hangs on the last row like any other. Each time the message says that it is the first turn again (`turnPosition.turnIndex` 1, a count that goes on through a compaction, a resume
// and from a chat into a terminal; `promptIndex` does not: a chat counts none, so the first one typed behind it says 1). In a conversation written by one program no other row hangs on another than the last
// one, but for the results of calls made side by side and the first row behind a rewind of ours; and nowhere else do the zeros stand: none behind a rewind of ours, none behind a message sent while a turn runs.
// SO IT IS A REWIND: a row on an older one than the last, with a message of the person's behind that one, or one on nothing or a message of the first turn with older messages above it; AND the zeros right
// behind. By the first half alone none is: two programs that write one conversation (a terminal opened on it beside its window) hang on older rows too, and nobody took a word back; a compaction begins with a
// row on nothing.
// WHERE TWO PROGRAMS WROTE INTO THE STRETCH, NOTHING IS STRUCK (主开发 r18375): which of the two took what back no row says. THE LAST row on an older one is the first one behind the press, whatever hung on an
// older one before it. Each of those, with no zeros behind it, is the mark of a second program, and so is an answer that hangs above a message of the person's, and one on nothing that still waited when a row
// on an older one came (two presses at one moment): one such between the kept row and the press, and both parts stand. So they do where the message taken back does not hang on the row that was kept, or says
// that it is of a later turn and the first turn is what begins again.
// NAMED: a program that goes back over rows behind which the other one wrote in a straight line leaves no mark, so that part is struck too; a list that begins in the middle knows the marks it was fed, and
// shows no rewind to a first message that a row stood above; back to the very first message, no row above it, in the program that wrote it, and then a command (no row of it counts) or a shell line (its
// output's row does, and is not asked): nothing forks and both parts stand, but where the other program wrote behind this one's last row, that part is struck in their place; a rewind of a release that wrote no
// zeros is a mark like any other.
const NO_LEAF = '00000000-0000-0000-0000-000000000000';
const saysNoLeaf = (r) => !!r && r.type === 'last-prompt' && r.explicit === true && r.rewound !== true && r.leafUuid === NO_LEAF;
/** what a user row may hold that no person said there: a command's or a shell line's output, a task's word, the mark of a Stop */
const NOT_SAID = /^\s*(?:<(?:local-command-(?:stdout|stderr|caveat)|bash-(?:stdout|stderr)|task-notification)\b|\[Request interrupted by user)/;
/** A RECORD AS A ROW OF THE CONVERSATION's CHAIN → { uuid, parent, answer: an answer's or a tool result's, said: a message, a command or a shell line of the person's, turn: the turn such a one says it is of (0: it
 *  says none, as a shell line, a command and what an older release wrote), first: it begins the conversation (it hangs on nothing and is no compaction's, or it says that it is of the first turn) },
 *  or null: it has no id or no word of a parent (the output stream's have none), or it is a helper's */
function chainRow(r) {
  if (!r || typeof r.uuid !== 'string' || !r.uuid || r.parentUuid === undefined || r.isSidechain || r.parent_tool_use_id) return null;
  const c = r.type === 'user' && r.message ? r.message.content : null, blocks = typeof c === 'string' ? [{ type: 'text', text: c }] : Array.isArray(c) ? c.filter(Boolean) : [];
  const result = blocks.some((b) => b.type === 'tool_result'), text = blocks.filter((b) => b.type === 'text').map((b) => b.text || '').join('');
  const said = r.type === 'user' && !result && !r.isMeta && !r.isSynthetic && !r.isCompactSummary && !r.isVisibleInTranscriptOnly && !r.wakeupSource && !(r.origin && r.origin.kind && r.origin.kind !== 'human')
    && (text.trim() !== '' || blocks.some((b) => b.type === 'image' || b.type === 'document')) && !NOT_SAID.test(text);
  const parent = typeof r.parentUuid === 'string' && r.parentUuid ? r.parentUuid : null, at = r.turnPosition, turn = (said && at && (at.turnIndex ?? at.promptIndex)) || 0;
  return { uuid: r.uuid, parent, answer: r.type === 'assistant' || result, said, turn, first: parent === null ? r.subtype !== 'compact_boundary' : turn === 1 };
}
/** a cut of the chain's → the row our own rewind would have written. `behind` = the first row written after the press: by it alone the notice is named (src/message-manager.js recordKey), for what else a reader knows
 *  of the cut hangs on where it began to read */
const rowOfChain = ({ target, kept, row }) => ({ type: 'last-prompt', rewound: true, cutUuid: target, leafUuid: kept, behind: row });
const idHash = (s) => { let a = 0x811c9dc5, b = 0x9e3779b1; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b) ^ (b >>> 15); } return [a >>> 0, b >>> 0]; };
/** THE CHAIN, read row by row in the file's order (its twin over a file nobody parses whole: src/transcript-folds.js backsOf; test-terminal-rewind holds the two against each other). It keeps eight bytes a
 *  row and the person's messages that stand. A record written again (a compaction's stretch) stands at its last place, and is no message said anew. */
class Chain {
  constructor() {
    this.n = 0; this.ids = new Uint32Array(1024); this.tip = null; this.said = [];
    this.gone = [];      // the stretches taken back, [from, to)
    this.marks = [];     // the rows that hang on an older one, and no zeros said why: a second program's
    this.wait = null;    // the first row after a press, until the zeros prove it or an answer comes
    this.above = false;  // does the conversation go on above what was read?
  }
  bytes() { return this.ids.byteLength + this.said.length * 240 + this.gone.length * 64 + this.marks.length * 8; }
  _add(uuid) {
    if (2 * this.n === this.ids.length) { const g = new Uint32Array(2 * Math.ceil(this.n * 1.25)); g.set(this.ids); this.ids = g; }
    [this.ids[2 * this.n], this.ids[2 * this.n + 1]] = idHash(uuid); this.n++; this.tip = uuid;
  }
  /** the last place of a row, of those that stand; where none does the last one, or -1 */
  _find(uuid) {
    const [a, b] = idHash(uuid); let gone = -1;
    for (let i = this.n - 1; i >= 0; i--) if (this.ids[2 * i] === a && this.ids[2 * i + 1] === b) { if (!this._taken(i)) return i; if (gone < 0) gone = i; }
    return gone;
  }
  /** the first message of the person's behind a row, of those that stand */
  _behind(i) { const n = this.said.length; return n && this.said[n - 1].at > i ? this.said.find((x) => x.at > i) : null; }
  _taken(i) { return this.gone.find(([from, to]) => i >= from && i < to) || null; }
  /** is it the last one of those that stand: was all behind it taken back? */
  _standsLast(i) { for (let k = i + 1, g; k < this.n; k = g[1]) if (!(g = this._taken(k))) return false; return true; }
  /** A record → null, or, where it is the zeros, the rewind they prove: { target = the message taken back (null: it lies above what was read), kept = the row it hung on (null: the very start), row = the first
   *  row written after the press }. `again` = a second place the list passes over; `tail` = these records may not reach the file's start (they do where the first row hangs on nothing) */
  read(rec, { tail = false, again = false } = {}) {
    if (saysNoLeaf(rec)) return this._proven();
    const r = chainRow(rec);
    if (!r) return null;
    const at = this.n;
    if (!at) this.above = tail && !(r.first && r.parent === null);
    if (!again) this._look(r, at);
    this._add(r.uuid);
    if (r.said) this.said.push({ at, uuid: r.uuid, parent: r.parent, turn: r.turn });
    if (r.answer) this.wait = null;
    return null;
  }
  /** may this row be the first one written after a press? Then it waits for the zeros. Does it hang on an older one than the last? Then it is a second program's mark, until the zeros say otherwise */
  _look(r, at) {
    const from = this.above && !this._taken(0) ? null : -1;   // null: the conversation goes on above what was read, and no rewind took that part back yet
    const root = this.wait ? this.wait.root : -1;             // the last row on nothing that waited till now: the other program's own press
    if (r.parent === null || r.parent === this.tip) {
      if (!r.answer && r.first && (from === null || this.said.length) && this._find(r.uuid) < 0) this.wait = { row: r.uuid, at, from, kept: null, root: r.parent === null ? at : root };
      return;
    }
    const i = this._find(r.parent);   // -1: it hangs on a row above what was read. With the zeros behind it, all that was read above it went
    if (i < 0 && !this.above) return;
    if (r.answer && !this._behind(i)) return;   // the result of a call made beside others
    if (this._standsLast(i) || this._find(r.uuid) >= 0) return;
    this.marks.push(at);
    if (!r.answer) this.wait = { row: r.uuid, at, from: i < 0 ? from : i, kept: r.parent, first: r.first, root };
  }
  _proven() {
    const w = this.wait, first = w && w.from !== null ? this._behind(w.from) : null, i = w && w.from !== null ? w.from : -1;
    this.wait = null;
    if (!w || (w.from !== null && (!first || first.at >= w.at))) return null;
    if ((w.kept !== null && w.root > i) || this.marks.some((m) => m > i && m < w.at)) { if (w.kept === null) this.marks.push(w.at); return null; }   // two programs wrote into the stretch, and this one is a mark of it too
    if ((i >= 0 && first.parent !== w.kept) || (w.first && !(first && first.turn < 2))) return null;   // …or what stands behind the kept row is not what was taken back (a message of the first turn takes back none that says it is of a later one)
    this.marks = this.marks.filter((m) => m !== w.at);
    this.gone.push([i + 1, w.at]); this.said = this.said.filter((x) => x.at <= i || x.at >= w.at);
    return { target: first ? first.uuid : null, kept: w.kept, row: w.row };
  }
  /** A rewind told by a row of its own (ours): what it took back stands no more. `tail`: it may name a row above what was read, then all that was read went */
  cut({ targetUuid = null, leafUuid = undefined, tail = false } = {}) {
    const name = targetUuid || leafUuid, i = !name ? -1 : targetUuid ? (this.said.find((x) => x.uuid === name) || { at: this._find(name) }).at : this._find(name);
    const from = !name ? (leafUuid === null ? 0 : -1) : i >= 0 ? i + (targetUuid ? 0 : 1) : tail ? 0 : -1;
    if (from < 0 || from >= this.n) return;
    this.gone.push([from, this.n]); this.said = this.said.filter((x) => x.at < from); this.marks = this.marks.filter((m) => m < from);
    if (this.wait && this.wait.at >= from) this.wait = null;
  }
}

module.exports = { REWIND_REQUEST_PREFIX, REWIND_FILES_PREFIX, REWIND_LIFE_MS, isPersonPrompt, startsATurn, ofNoRecord, inSaidOrder, isSummary, isClearLine, isBoundary, carriedOver, heldBehind, wasRead, cutOf, withPress, pressesAmong, Chain, chainRow, rowOfChain, saysNoLeaf };
module.exports.lastSeenIdOf = lastSeenIdOf;
module.exports.newestShown = newestShown;
