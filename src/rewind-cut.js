'use strict';
// PURE: THE CUT A REWIND MAKES (B-437e, design-harness-features §3.2 tier one) — the only part of the rewind the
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

/** THE ORDER THINGS WERE SAID IN (主开发 r16307), OF THE LIST THAT IS DRAWN. A list that begins inside a stretch its file holds twice has the part from above its begin (`saidAbove`,
 *  src/message-window.js) behind what was written later: here those come first, by their own times. Every other list is its own order, handed back itself.
 *  It is the program's own order of what it holds (measured: isSummary) but for the summary, which stands here where it was written and there before all */
function inSaidOrder(list) {
  const above = list.filter((m) => m && m.saidAbove === true);
  return above.length ? [...above.sort((a, b) => (a.ts || 0) - (b.ts || 0)), ...list.filter((m) => !(m && m.saidAbove === true))] : list;
}

/** a message the agent has read, that has a name a press can say (`by`): its record's uuid, an id the CLI knows; or our own id of it, for a harness that asks for none */
const wasRead = (m, by = 'uuid') => !!m && m.role === 'user' && !m.rewound && !m.afloat && m.queueState !== 'removed' && m.queueState !== 'stopped' && typeof m[by] === 'string' && !!m[by];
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
  const stays = (m) => m.noticeKind === 'rewound' || (isSummary(m) && !(targetUuid && m.uuid === targetUuid));     // a rewind's own notice: never taken back, never an anchor; and a compaction's summary, unless it is the target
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

module.exports = { REWIND_REQUEST_PREFIX, REWIND_FILES_PREFIX, REWIND_LIFE_MS, isPersonPrompt, startsATurn, ofNoRecord, inSaidOrder, isSummary, wasRead, cutOf, withPress, pressesAmong };
module.exports.lastSeenIdOf = lastSeenIdOf;
module.exports.newestShown = newestShown;
