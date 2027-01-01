'use strict';
// THE SEAM's RUN RULE (E1 «the seam tells the truth», 主开发 r7068 / r7081 / r7092; memo-3 §3). PURE: imports nothing.
// One claude API message is written as SEVERAL transcript lines that share its `message.id` (thinking, tool_use, …, text): a RUN. They need not touch:
// the CLI runs a call while the message is still being written, so the call's result lands before the later parts (主开发 r16095).
// The manager numbers a key's cards from the first line IT reads (src/message-window.js `_nextId`: `.1`, `.2`, …), so a reader that
// starts inside a run mints that run's later blocks with the numbers of its first ones, and a page that drops a card it already holds
// by id would then drop a REAL card. Every place the seam cuts therefore lands on a RUN START, moving FORWARD over lines already read
// (never a second read): the resident's leading records of one message (they may continue a run that began before the tail) go to the
// first older slab, and every slab's leading records of one message go to the slab below it. Codex and ACP lines carry no such runs.

/** A record's RUN key: a claude assistant record's message id (`m:<id>`, the key the manager mints from — src/message-manager.js
 *  recordKey), else null (a line that is its own run). */
function runKeyOf(rec) {
  const m = rec && typeof rec === 'object' ? rec.message : null;
  const id = m && typeof m === 'object' ? m.id : null;
  return typeof id === 'string' && id && id !== '<synthetic>' ? 'm:' + id : null;
}

/** THE MESSAGE THE RECORDS BEGIN IN, or may: `n` = the records up to its LAST part among them. It goes on over records that are no part of any
 *  message (a call's result, a hook's, a notice, a person's words: each was seen between two parts of one, 主开发 r16150), up to a part of another
 *  one; records of that kind before its first part are inside it too. `runs` false = a file whose records name no message (the harness's own word,
 *  store.messageRuns): there is none to look for, and it is decided at once.
 *  `open` = no part of another message was met: it may go on past the records read. `whole` = open, with a part among them: the records are that
 *  message alone, as far as it is written (the named exit: nothing is skipped, or a part still to come would be numbered as its first; the
 *  caller says it). */
function leadingRun(records, { runs = true } = {}) {
  const list = Array.isArray(records) ? records : [];
  let n = 0, key = null, i = 0;
  if (!runs) return { n, key, whole: false, open: false };
  for (; i < list.length; i++) {
    const k = runKeyOf(list[i]);
    if (k && key && k !== key) break;
    if (k) { key = k; n = i + 1; }
  }
  const open = i === list.length;
  return { n, key, whole: n > 0 && open, open };
}

/** How many TRAILING records share the last record's run key (the downward read's end may cut a run that goes on below it). */
function trailingRun(records) {
  const list = Array.isArray(records) ? records : [];
  const kN = list.length ? runKeyOf(list[list.length - 1]) : null;
  if (!kN) return { n: 0, key: null, whole: false };
  let n = 1;
  while (n < list.length && runKeyOf(list[list.length - 1 - n]) === kN) n++;
  return { n, key: kN, whole: n === list.length };
}

/** THE EXIT's ids: a piece read from INSIDE one run (no run start within it) mints that key's cards with the piece's first line in
 *  the discriminator — `<prefix>:m:<id>@L<line>[.n]` — so they never meet the numbers another piece of the same message minted. */
function exitId(id, prefix, key, line) {
  const head = `${prefix}:${key}`;
  const s = String(id || '');
  if (!s.startsWith(head)) return s;
  const rest = s.slice(head.length);
  return rest === '' || rest[0] === '.' ? `${head}@L${line}${rest}` : s;
}

/** TWO PLACES OF THE FILE ARE TWO CARDS (主开发 r16180): a program started again on its conversation writes a stretch of it once more, record ids and all, and a
 *  record may come back under its message's id with other words. The later place keeps the name; the card of the earlier one takes the line it is
 *  read from into its own: `<prefix>:<record key>@L<line>[.n]`, the exit's form. A name that holds a line already is one place's alone */
function placeId(id, line) {
  const s = String(id || ''), [, head, n = ''] = /^(.*?)(\.\d+)?$/s.exec(s);
  return /@L\d+(?:\.\d+)?$/.test(s) ? s : /^[^:]*:t:/.test(s) ? `${s}@L${line}` : `${head}@L${line}${n}`;   // a call's id is its agent's own: whatever it ends with is no number of ours
}

/** The tool calls a record makes (its tool_use ids) and the calls it answers (its tool_result ids). */
function toolUseIdsOf(rec) {
  const c = rec && rec.message && Array.isArray(rec.message.content) ? rec.message.content : [];
  return c.filter((b) => b && b.type === 'tool_use' && typeof b.id === 'string').map((b) => b.id);
}
function toolResultIdsOf(rec) {
  const c = rec && rec.message && Array.isArray(rec.message.content) ? rec.message.content : [];
  return c.filter((b) => b && b.type === 'tool_result' && typeof b.tool_use_id === 'string').map((b) => b.tool_use_id);
}

/** THE RESIDENT's CUT, ONE RULE (主开发 r8097) — for the tail's records (src/session-store.js _seamCut) AND for the file read
 *  forward from the unstamped ceiling (src/adapters/codex.js jsonlGapInfo: a reader that carries no stamp), so a reader's resident
 *  and its first older slab always meet at the same line. The leading records of ONE message are handed to the slab below — unless
 *  (a) no other message is among the records (THE EXIT, `whole`), or (b) they make a tool call whose result is not among the records read: something
 *  that may wait for a person (an open ask, a permission, a call in flight — hold (d)) is never moved out of the resident. Then
 *  nothing is cut and `runCut` names the key (the slab below mints that key's cards apart). `complete` = the records reach the
 *  file's end; with false the answer may be `undecided` (the run, or a call's result, may lie past what was read).
 *  → { k, runCut, held } | { undecided: true } */
function leadCut(records, { complete = true, runs = true } = {}) {
  const list = Array.isArray(records) ? records : [];
  const lead = leadingRun(list, { runs });
  if (lead.open && !complete) return { undecided: true };
  if (!lead.n) return { k: 0, runCut: null, held: false };
  if (lead.whole) return { k: 0, runCut: lead.key, held: false };
  const calls = new Set(list.slice(0, lead.n).flatMap(toolUseIdsOf));
  for (let i = 0; i < list.length && calls.size; i++) for (const id of toolResultIdsOf(list[i])) calls.delete(id);
  if (!calls.size) return { k: lead.n, runCut: null, held: false };
  return complete ? { k: 0, runCut: lead.key, held: true } : { undecided: true };
}

/** THE ROUTE's DECISION for an older read (主开发 r7081 (d) / r8097): whose ids it mints and which stamp is its ceiling.
 *  `active` = the hub's session named by the ask's `sid` (null: none), `view` = the history window's own stamp the hub kept at its
 *  attach (null: none). A conversation asked with a host takes no stamp (its file is the machine's: the stamp names the hub's
 *  copy); an active session of THIS conversation mints in its own form; a history window of THIS conversation keeps the release's
 *  ids with its own stamp; anything else is the release's (never an error). The ceiling of a reader with no stamp keeps the
 *  resident's run rule on the file (codex.js jsonlGapInfo). */
/** 主开发 r9835 MUST ONE: ONE NAME FOR A VIEW's WALK — the prefix a history view's older pages and first turn are asked under; its attach
 *  walk takes the same (src/ws-handler.js, the attach's view branch): one pass key, one walk a conversation (law b) */
const VIEW_PREFIX = 'gap';
function seamOfAsk({ sid = '', host = '', conv = '', active = null, view = null } = {}) {
  const stampOf = (st) => (st && Number.isFinite(st.byte) && st.ino != null ? st : null);
  if (host) return { prefix: 'gap', stamp: null, by: 'host' };
  if (sid && active && (active.claudeSessionId === conv || active.backendSessionId === conv)) return { prefix: sid, stamp: stampOf(active._residentStart), by: 'live' };
  if (sid && view && view.conv === conv) return { prefix: VIEW_PREFIX, stamp: stampOf(view.stamp), by: 'view' };
  return { prefix: 'gap', stamp: null, by: 'none' };
}

/** IS THE LIST THIS STAMP SPEAKS OF HELD FROM ITS FILE's FIRST LINE (主开发 r17700 / r17789)? Then nothing stands above it, and MEMORY ANSWERS IT, place by place: no line of its file is
 *  asked for, walked or mapped (src/routes/sessions.js, src/transcript-service.js; a conversation begun here has no stamp before its first placing: src/server/card-lines.js bornHere).
 *  A floor moves the stamp (src/server/history-floor.js), and from then on the list has an older part */
const fromFirstLine = (stamp) => !!stamp && stamp.byte === 0;

/** THE BYTES A WINDOW's LIST WAS READ FROM → { from, to } | null (row B-54e3, unit B): its load's own word (`load`, src/session-store.js _seamCut); a View History's list says itself
 *  how far it has gone on since. None: which record stands in the list is not known, and none is taken to */
function loadOf(stamp, list = null) {
  const said = stamp && stamp.load && Number.isFinite(stamp.load.from) && Number.isFinite(stamp.load.to) ? stamp.load : null;
  if (stamp && list && list.end && Number.isFinite(list.end.at)) return { from: said ? said.from : stamp.byte, to: list.end.at };
  return said;
}

/** A LIST's NAME (主开发 r19488): the file it was read from and the byte it begins at there (its load's: a floor moves no place, `began`), `a` where cards of the output ring stand in front of them, `.s` where it is the newest part
 *  alone (src/server/short-load.js), `k` where it is a copy kept from before, shown while its file cannot be read: that one is cut nowhere, so no list read later is it. A position is a place in ONE list, and of one conversation the hub may hold another one than a window was drawn from, or make another for its ask: its program ended, a second page loaded it, its
 *  file is read again. `c` where the cards of the conversation before a clear stand in front of it, in a chat that was open then: that list is the hub's memory alone, and the file it goes on with is read without them. So a window says with each ask by position the name of its list (`in`), and an ask of another list is refused, never answered (src/transcript-service.js otherList).
 *  null: a reader that says no place (another agent's), a list begun here with its conversation. It has no name, and nothing is refused of it */
function listName(stamp) {
  const byte = stamp ? (Number.isFinite(stamp.began) ? stamp.began : stamp.byte) : null;
  return stamp && stamp.ino != null && Number.isFinite(byte) ? `${stamp.ino}.${byte}${stamp.ahead ? 'a' : ''}${stamp.kept === true ? 'k' : ''}${stamp.cleared === true ? 'c' : ''}${stamp.short === true ? '.s' : ''}` : null;
}
/** …as an ask brings it → { at, short }, or null: its form is the whole of what is believed of it */
function nameIn(name) { const m = /^(\d{1,24}\.\d{1,15}a?k?c?)(\.s)?$/.exec(typeof name === 'string' ? name : ''); return m ? { at: m[1], short: !!m[2] } : null; }

/** …and where that list begins, for an ask of what stands above it → a stamp | null */
function stampIn(name) { const a = nameIn(name); if (!a) return null; const [ino, byte] = a.at.split('.'); return { ino: Number(ino), byte: parseInt(byte, 10), ...(/a/.test(byte) ? { ahead: true } : {}), ...(/k/.test(byte) ? { kept: true } : {}), ...(/c/.test(byte) ? { cleared: true } : {}), ...(a.short ? { short: true } : {}) }; }
/** are they one list? */
const sameList = (name, stamp) => { const a = nameIn(name), b = nameIn(listName(stamp)); return !!a && !!b && a.at === b.at; };

module.exports = { listName, nameIn, stampIn, sameList, loadOf, fromFirstLine, VIEW_PREFIX, runKeyOf, leadingRun, trailingRun, exitId, placeId, toolUseIdsOf, toolResultIdsOf, leadCut, seamOfAsk };
