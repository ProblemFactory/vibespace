'use strict';
/**
 * AGENT GROUPS — the model (docs/design-communication-panel.zh.md §22, the
 * owner's rulings D1/D2 of 2026-09-22 + §22.5 membership).
 *
 * PURE: imports only src/channel-record.js (itself PURE) for the one door a
 * peer-controlled string goes through (`inertFrames`). No I/O, no clock, no
 * randomness — the engine (src/server/groups-engine.js) hands every instant
 * and every id in, so every rule below is a table a suite can drive.
 *
 * WHAT A GROUP IS (D1): a group exists only because somebody CREATED it —
 * `vibespace-msg group create`, the panel's "New group", or `send <agent>`,
 * which finds-or-creates the two-member group of those two (`pair`, keyed by
 * `pairKey`, so the same pair is always the same group). There is NO group per
 * Task Group (the owner's spam ruling). Members are keyed by CONVERSATION id
 * (a resume keeps the identity); the owner is an IMPLICIT member, never stored
 * — `OWNER` is how the owner is spelled as an actor. ONE KIND OF GROUP IS NOT THE
 * OWNER'S BY ITSELF (row B-5418, `person`): what the members of one team made among
 * themselves. It counts nothing for the owner until the owner joins, or a member that
 * may report brings the owner in; it can be read all the same (`setPerson`).
 *
 * WHO IS WOKEN (D2): every (group, member) row carries `notify`:
 *   next-turn (DEFAULT) — new messages are batched into ONE report delivered as
 *                         context on that member's next USER-initiated turn:
 *                         zero billed turns, zero echo chamber;
 *   mention             — ONLY a message that @mentions it (by id) reaches it: it
 *                         is woken at once and its report holds only those; the
 *                         rest is never queued for it (B-a354, the owner's
 *                         "at-style group" — `read` shows the log on purpose);
 *   always              — every message wakes it at once;
 *   mute                — nothing: no wake, no report (it may `read` on purpose).
 * An @mention is an explicit act: it wakes every mode but `mute`. An invite is
 * an explicit act toward the invitee and wakes it the same way unless the
 * inviter said `--quiet`. A WAKE IS A BILLED TURN — the engine sends it down
 * the delivery ladder, whose spend authorizer decides (reason `peer-message`);
 * a refused wake loses nothing, because the message is in the log and in the
 * member's next report. `wakeVerdict` is the whole table. Before the
 * authorizer, two more rules of this module (r2): the PACE (`paceVerdict` —
 * one wake per sender→member per 30 s, at most 8 per sender per minute) and
 * the CONSENT (`consentVerdict` — the count an act would wake, said before it:
 * an agent's over 5 needs `--yes`, the owner's panel echoes its preview).
 *
 * WHAT A MEMBER IS HANDED (`reportFor`): the messages after its JOIN (and
 * after its last report), its own invite context FIRST, newest kept under a
 * byte budget, with a pointer to `read <group> --before <ts>` when older ones
 * were clipped, and one to `read <group> --before <ts> --limit <n>` when a
 * shown line was CUT short (r2). Never the whole history — the 10 KiB injection wrap is shared
 * with everything else a turn carries. Every group name, member name and
 * message text is agent-controlled, so every one leaves here frame-inert.
 *
 * WHERE A RECORD STANDS (`deliveryOf`, lane group-pending 2026-10-01): one row
 * per recipient — waiting / handed / muted / left — read off the member's
 * marker, its notify mode and the log's departures; the window's line under
 * every message and the CLI's trailing clause are both this one rule.
 *
 * WHEN THE ADDRESSEE ENDED (lane pair-group-fate, B-7d1e 2026-10-07 — four dead
 * pair groups showed "waiting" for ever): a record's state is a fact about its
 * addressee. `deliveryOf` reads each member's LIVENESS (running / stopped /
 * archived / gone — `livenessOf`: the engine's reader, else the view's
 * `live` + `ended`): archived / gone ⇒ `undeliverable` (`why`, `at` = when it
 * ended); stopped still WAITS (a resume delivers it — `stopped: true`). A
 * pair whose other member ended is CLOSED (`closePair`: archived + `closed`).
 * WHO RUNS HAS NOT ENDED, whatever the archive's mark says: a resume leaves
 * that mark where it is, and the conversation reads its messages all the same.
 *
 * BEING WOKEN BY A REPLY (B-eba8, the owner 2026-10-07 "让 agent 自己决定" +
 * the symmetric addendum): the asker marks a record `raw.await {by, at,
 * until}` (`send --await`); `awaitVerdict` is THE table over (await ×
 * the reply's own `--wake`) — the first reply by another member before
 * `until` wakes the asker ONCE; a second / late / after-hand-over / muted /
 * left / not-running reply wakes nothing, by a named reason.
 *
 * Every transition returns `{group, event}` (a NEW object; the input is never
 * mutated) or `{ok:false, code, error}` with `code` from the closed
 * `ERROR_CODES`.
 */
const { inertFrames } = require('./channel-record.js');
// lane peer-census (2026-09-29): every line and every inline piece of a REPORT takes THE belt (src/peer-text.js) —
// the line rule included: a message ending in a dangling `<system-reminder` used to be completed by the NEXT report
// line when that member's words began with `>` (a quote) — a live frame in the receiver's next turn.
const { toAgentText, toAgentLines } = require('./peer-text.js');
const piece = (s, max = Infinity) => toAgentText(s, { kind: 'line', max });

const NOTIFY_MODES = Object.freeze(['next-turn', 'mention', 'always', 'mute']);
const DEFAULT_NOTIFY = 'next-turn';
/** WHERE A RECORD STANDS WITH A RECIPIENT (`deliveryOf`, lane group-pending): the closed set. */
const DELIVERY_STATES = Object.freeze(['waiting', 'queued', 'handed', 'muted', 'left', 'undeliverable', 'taken-back']);
/** lane queued-is-not-woke (law 1): a wake its addressee's wrapper QUEUED behind a running turn — at most this many held per member */
const QUEUED_MAX = 500;   // the validator's ceiling (the ladder refuses past 50 live frames per conversation, 500 on the hub — src/server/queued-wakes.js)
/** the member's queued entry covering a record: the record went out in that wake (`from` < at ≤ `upTo`) and no turn carried it yet */
function queuedFor(m, at) {
  if (!m || !Array.isArray(m.queued)) return null;
  const q = m.queued.find((q) => q && Number.isFinite(Number(q.upTo)) && at <= Number(q.upTo) && !(Number.isFinite(Number(q.from)) && at <= Number(q.from))) || null;
  return q && q.takenBack && q.reach === 'mention' ? null : q;   // B-0ec4: a frame its sender took back, of a member that reads only what names it: what it held is in the index, a line of the stretch that never reached the member stands as such a line does anywhere
}
/** B-0ec4 — A MESSAGE ITS SENDER TOOK BACK: the group's `takenBack` index `{vendorId: {by, of: {member: {at, maybe?}}}}` names, per
 *  record, the members whose copy was taken back before they read it, and when (`maybe`: it had gone out once and nobody confirmed it, or
 *  the program that held it ended first — whether it was read is not known). The log keeps the record and its words (append-only); THIS is the one reading of the index — the report, the wake, the unread
 *  count, the pending strip and the read verb all ask it. → {at, by, maybe} | null */
const TAKEN_MAX = 500;   // a bound on the index refuses at the take-back (by name); an entry never leaves, for its words would come back
function takenBackFrom(group, member, rec) {
  const t = group && group.takenBack && typeof group.takenBack === 'object' && rec && rec.vendorId && Object.prototype.hasOwnProperty.call(group.takenBack, rec.vendorId) ? group.takenBack[rec.vendorId] : null;
  const of = t && t.of && typeof t.of === 'object' && Object.prototype.hasOwnProperty.call(t.of, member) ? t.of[member] : null;
  return of ? { at: Number.isFinite(of.at) ? of.at : null, by: t.by || null, maybe: of.maybe === true } : null;
}
/** THE PART OF THE INDEX SOMEBODY DRAWS: the entries of `ids` (a page's own records, the ones just taken back); null when none was. The whole
 *  index is never sent: it only grows, and a page draws the messages it shows. */
function takenBackOf(group, ids) {
  const t = group && group.takenBack && typeof group.takenBack === 'object' ? group.takenBack : {}, out = {};
  for (const id of ids || []) if (Object.prototype.hasOwnProperty.call(t, id)) out[id] = JSON.parse(JSON.stringify(t[id]));
  return Object.keys(out).length ? out : null;
}
/** …and what a page was told so far, with one more part of it (an entry never leaves; it can only name more members) → `known` */
function takenBackJoin(known, part) {
  for (const [id, e] of Object.entries(part || {})) known[id] = { ...e, of: { ...((known[id] || {}).of || {}), ...((e && e.of) || {}) } };
  return known;
}
/** who wrote a record somebody said (a record with no kind is an old message); null for the group's own lines (created, invited, renamed …) */
const spokenBy = (r) => (r && r.author && ((r.raw && r.raw.kind) || 'message') === 'message' ? r.author.id || null : null);
/** B-0ec4 — WHAT A MEMBER READ BY ITS OWN `read` BEFORE IT WAS HANDED TO IT: a page shows every record between its first and its last, so
 *  the member's row keeps those stretches (`saw: [[from, to], …]`), only where they reach past what the marker already says. One reader:
 *  the take-back (nobody else changes: a read on purpose moves no marker, and the page goes on saying «waiting»). Past SAW_MAX the two
 *  oldest become one — more is called read than was, never less. */
const SAW_MAX = 50;
const sawRecord = (m, at) => !!m && Array.isArray(m.saw) && m.saw.some((x) => Array.isArray(x) && at >= Number(x[0]) && at <= Number(x[1]));
function sawAdd(m, from, to) {
  // what the marker has passed is said by the marker itself — but for the records of a frame that waits, came back or was dropped: the
  // marker is past them and nobody handed them, so what it read of those is kept here
  const floor = Math.min(Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : -Infinity, ...(Array.isArray(m.queued) ? m.queued : []).filter(Boolean).map((q) => (Number.isFinite(q.from) ? q.from : -Infinity)));
  const all = [...(Array.isArray(m.saw) ? m.saw : []).filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1])), [from, to]].filter((x) => x[1] > floor).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const x of all) { const last = out[out.length - 1]; if (last && x[0] <= last[1]) last[1] = Math.max(last[1], x[1]); else out.push([x[0], x[1]]); }
  while (out.length > SAW_MAX) { const [a, b] = out.splice(0, 2); out.unshift([a[0], b[1]]); }
  return out;
}
/** A member's CONVERSATION as a fact (lane pair-group-fate): stopped is NOT ended (a resume delivers what waited). */
const LIVENESS_STATES = Object.freeze(['running', 'stopped', 'archived', 'gone']);
const ENDED_WHYS = Object.freeze(['archived', 'gone']);
// lane pair-group-fate-r2 — `gone` needs EVIDENCE: the engine's reader (channels-wiring livenessReader) hands FACTS,
// this table judges. Gone ONLY when the conversation is known LOCAL (a session-meta of this machine names no host and
// no conversation-index claim places it elsewhere) AND the transcript directory was READABLE AND the id is absent from
// it. Another machine's / an unknown owner's / an unreadable (unmounted, slow) store's ⇒ stopped: it waits and a
// resume delivers — a wrong undeliverable is worse than a late waiting. The sidebar archive is evidence for both —
// of one that does not run: WHO RUNS HAS NOT ENDED, and the mark stays through a resume (the person's own, too).
const OWNERS = Object.freeze(['local', 'remote', 'unknown']);
function livenessFrom({ live = false, archived = false, transcript = false, owner = 'unknown', dirReadable = false } = {}) {
  if (live) return { state: 'running' };
  if (archived) return { state: 'archived' };
  if (transcript) return { state: 'stopped' };
  if (owner === 'local' && dirReadable === true) return { state: 'gone' };
  return { state: 'stopped', why: owner === 'local' ? 'unreadable' : (OWNERS.includes(owner) ? owner : 'unknown') };
}
/** `send --await` (B-eba8): how long the asker waits to be woken by the first reply. */
const AWAIT_MS = 2 * 3600 * 1000;
/** The owner as an ACTOR (`by`, `createdBy`, a message author id). Never a member row. */
const OWNER = 'user';
/** The adapter id the group LOG is filed under in the channel store. */
const GROUP_ADAPTER_ID = 'groups';
const ERROR_CODES = Object.freeze([
  'bad-request',      // a malformed call (no text, an unknown op)
  'bad-name',         // empty / too long after cleaning
  'bad-member',       // not a conversation id
  'too-few-members',  // a group needs two agents
  'too-many-members',
  'not-member',       // the actor may not act on this group
  'not-allowed',      // a member, but not the one who may do this (kick = creator/owner)
  'archived',
  'bad-notify',
  'pair-group',       // a two-member (direct) group takes no third member
  'self',             // an agent inviting/kicking itself
  'not-found',
  'unreachable',      // (engine) outside the actor's msg-acl reach — uniform with not-found
  'member-stopped',   // (engine, row B-5418) a member of the caller's own team that does not run: named as that, for its team's list shows it
  'ambiguous',        // (engine) a name that matches more than one session / group — the answer carries `candidates`
  'ended',            // (engine) the addressee's conversation was archived / is gone — nothing can read it (lane pair-group-fate)
  'job-token',        // (routes) a Background Work job token may list, read and post — never create a group or change membership
  'confirm-wakes',    // (consent) the act would wake more than WAKE_CONFIRM_ABOVE agents and the caller did not confirm (`--yes`) — the answer carries `wakes`
  'wake-count-mismatch', // (consent) the owner's panel previewed a different number of wakes than the act would cause — the answer carries `wakes`
  'unknown-mention',  // (send, B-ff04) an @ that names no member — refused BEFORE anything is written; the answer carries `candidates`
  'ambiguous-mention', // (send, B-ff04) an @ two members answer to — refused the same way, with both as `candidates`
  'team-room',        // (row B-5418) the room of a team: who is in it, its name and its end are the team's (src/team-room.js)
]);
const NAME_MAX = 80;
const CONTEXT_MAX = 4000;
const MEMBER_MAX = 32;
// A MESSAGE RIDES WHOLE WHEN THE ROOM ALLOWS (lane group-report-whole, the owner 2026-10-07 "按照建议来吧"): at 400 / 2 KB
// every 1–2 KB integrator progress message reached 主开发 cut at 400 characters, the agent re-read each one and the owner's
// chat showed a "cut short" card per message. A line is cut only past 2 000 characters, a report holds 4 KB (still ≤ the
// engine's room: groups-engine passes min(REPORT_BUDGET, room), the 10 KiB injection is never exceeded).
const REPORT_BUDGET = 4096;
const LINE_MAX = 2000;
/** An agent's act that would wake MORE than this many members at once is
 *  refused `confirm-wakes` until it says `--yes` — the count said BEFORE the
 *  act, the agent-side twin of the panel's "will wake N" echo (r2). */
const WAKE_CONFIRM_ABOVE = 5;
/** THE WAKE PACE (r2 — one rule for the agent routes AND the owner's routes
 *  when auth is off): one wake per (sender, member) per WAKE_FLOOR_MS, and at
 *  most SENDER_WAKES wakes per sender per SENDER_WINDOW_MS — so ONE command
 *  can never spend a credential slot's whole hour of unattended turns. A
 *  paced wake is not billed and the message is in the log — and (lane
 *  paced-wake-retry, the owner: «那这样会不会导致我需要做自动化任务从此卡住了？»)
 *  the wake is OWED: the verdict answers the wait (`retryInMs`) and the engine
 *  parks it for the window's end (conversation-deliver's retry park). */
const WAKE_FLOOR_MS = 30000;
const SENDER_WAKES = 8;
const SENDER_WINDOW_MS = 60000;
/** B-60a0 (主开发 r12130 / r12131): A MESSAGE THAT JUMPS THE QUEUE — the sender's level, one a message, lowest first: «gap» (at a
 *  step's close: nothing in flight is cut), «now» (the running turn stopped as a person's Stop does), «kill» (the CLI's own
 *  process ended, whatever it is doing). No level = today's send. A jump is a wake in every count and pace. */
const JUMP_LEVELS = Object.freeze(['gap', 'now', 'kill']);
/** A pace stamp more than this far AHEAD of the clock is not evidence of a
 *  wake that happened (r3): a backward clock step, or a ledger a clock-ahead
 *  boot wrote, would otherwise floor a pair for the size of the step (a
 *  planted far-future stamp: for ever). Dropped by `prunePace`, ignored by
 *  `paceVerdict`; `paceFuture` counts them so the engine can say so. */
const PACE_SKEW_MS = 5000;
const GROUP_ID_RE = /^g-[0-9a-f]{8}$/;
const CID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function err(code, error) {
  if (!ERROR_CODES.includes(code)) throw new Error(`channel-groups: undeclared error code ${code}`);
  return { ok: false, code, error };
}
const isCid = (c) => typeof c === 'string' && CID_RE.test(c) && c !== OWNER;
const isGroupId = (v) => typeof v === 'string' && GROUP_ID_RE.test(v);

/** `g-<8 hex>` from 8 hex chars the caller drew (the module owns no randomness). */
function newGroupId(hex8) {
  const h = String(hex8 || '').toLowerCase();
  if (!/^[0-9a-f]{8}$/.test(h)) throw new Error('channel-groups: newGroupId wants exactly 8 hex chars');
  return 'g-' + h;
}

/** The canonical key of a two-member group — symmetric by construction. */
function pairKey(a, b) {
  const x = [String(a || ''), String(b || '')].sort();
  return x[0] + '|' + x[1];
}

/** One line, bounded, frame-inert. '' when nothing is left. */
// verify r1 F3 (lane peer-census): a group's or a member's NAME is an inline piece every answer writes more after
// (`posted to group "<name>" (id)` ⏎ `  woke 1: <member>`; `"<name>" — 2 unread` ⏎ `    members: > beta …`) — the
// complete-tag rule alone left a dangling opener for the next line to close. THE belt (line kind) here, the one
// place a group or member name is cleaned.
function cleanName(name, max = NAME_MAX) {
  // verify r3 F8: the fold BEFORE the collapse + trim — folded last, an invisible-only name (`U+200B U+FEFF U+2060`: the collapse
  // read U+FEFF as whitespace, the fold then left that space) or a control-only name (a NUL → a space) came out as `' '`, a
  // TRUTHY blank that skipped every `|| cid.slice(0, 8)` fallback and validated as a group name of length 1
  const s = piece(String(name == null ? '' : name)).replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  // verify r2 (lane peer-census): the CUT landed AFTER the belt — a name like `… <system-reminder x b < c >` is one the
  // frame rule leaves alone (a `<` inside the attribute run stops both patterns), and the 80-character cut dropped its
  // tail into a dangling opener `… <system-reminder x` that the send / create / invite echoes printed beside a member
  // named `> …` on ONE line (live, reproduced over the real engine). The rule again on what the cut left — bound, THEN
  // judge, as the belt does; idempotent, so a name the cut left clean is unchanged.
  // verify r3 F7: the cut never splits a surrogate pair (peer-text's cutText rule) — a lone high surrogate at the 80th
  // unit was a stored name no reader can address: the CLI's stdout re-encodes it as U+FFFD, so the name the agent SEES
  // (`…�`) is not the name the store HOLDS, and `send <name>` never resolves it.
  return piece(s.slice(0, cutAt(s, max)).trim());
}
/** the largest cut ≤ n that does not split a surrogate pair (src/peer-text.js cutText's rule, spelled here so this PURE module imports nothing new) */
const cutAt = (s, n) => (n > 0 && /[\uD800-\uDBFF]/.test(s.charAt(n - 1)) ? n - 1 : n);
function cleanText(text, max = CONTEXT_MAX) {
  const s = inertFrames(String(text == null ? '' : text)).trim();
  return s.length > max ? s.slice(0, max) : s;
}

/** ROW B-5418, THE ROOM OF A TEAM (`team`: its Task Group; src/team-room.js): who is in it, its name and its end follow the team, and nothing here moves them → the refusal, or null */
const ofTeam = (group, why) => (group && group.team ? err('team-room', `"${group.name}" is the room of a team: ${why}`) : group && group.alone ? err('team-room', `"${group.name}" is where one member of a team reports to the user alone: ${ALONE_STANDS}`) : null);
const ALONE_STANDS = 'nobody else is in it, it has its member\'s name, and it stands as long as that one is in the team';   // (`alone`: the team, src/team-room.js)
const WHO_IS_IN = 'whoever is in the team is in it. Take somebody into the team, or out of it, and the room follows', ITS_NAME = 'it has the name of the team. Rename the team, and the room follows', ITS_END = 'it stands as long as the team does. Put the team away, and the room goes with it; what was said there stays to be read';
const memberOf = (group, cid) => (group && Array.isArray(group.members) ? group.members.find((m) => m.member === cid) || null : null);
const canAct = (group, by) => by === OWNER || !!memberOf(group, by);
const clone = (g) => JSON.parse(JSON.stringify(g));

/** ROW B-3a0a (主开发 r16993 / r17016) — A CONVERSATION GOES ON UNDER ANOTHER ID, AND ITS ROW WITH IT. The log is never rewritten: who wrote a record, whom it names and
 *  who waits stands in it under the id of that time. So a row keeps the ids it had: `was`, oldest first, and for each in `wasAt` the LAST PLACE IN THIS GROUP'S OWN ORDER
 *  (a record's instant, unique in its group) up to which the id meant this row. At one place an id means one row alone: whoever opens the old id again is another
 *  conversation, and can stand in the group only behind that place. So neither the id alone nor a clock says whose a record is, or whose an answer about words handed over
 *  earlier (its mark names the place those words end at): the id AND the place do. At most WAS_MAX names; what an older one wrote then reads as somebody's who left. */
const WAS_MAX = 8;
const wasOf = (m) => (m && Array.isArray(m.was) && Array.isArray(m.wasAt) ? m.was.map((id, i) => [id, Number(m.wasAt[i])]).filter(([id, at]) => isCid(id) && Number.isFinite(at)) : []);
/** every id a member of this group had → Map(id → [[the last place, who it is now], …], the earliest place first), or null where none had another */
function earlierIds(group) {
  const out = new Map();
  for (const m of (group && Array.isArray(group.members) ? group.members : [])) for (const [id, at] of wasOf(m)) out.set(id, [...(out.get(id) || []), [at, m.member]].sort((a, b) => a[0] - b[0]));
  return out.size ? out : null;
}
const nowIn = (ids, id, at) => { for (const [to, member] of (ids && ids.get(id)) || []) if (Number(at) <= to) return member; return id; };
/** THE ONE ANSWER FOR EITHER ID: the member that `id` meant at the place `at` of this group, under the id it has now; `id` itself where nobody had it then */
const memberNow = (group, id, at) => nowIn(earlierIds(group), id, at);
/** `had: [[from, to], …]` on a row that was two (memberGoesOn), or whose place went back (othersAgain): the records of each (from, to] were handed to it, though its marker stands before them */
const hadOf = (m) => (m && Array.isArray(m.had) ? m.had.filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1])) : []);
const hadAlready = (m, at, since = at) => hadOf(m).some(([from, to]) => since > from && at <= to);   // (`since`: all from there to `at`, in one stretch)
/** r18753 — A FRAME OF WHICH NOBODY CAN SAY WHETHER IT WAS READ, sent for ONE message (`q.own`: its place). That one is its sender's to give again. What else rode in it — the person's own line among it — is
 *  nobody's to lose: it goes to the next report. So the row's place goes back to where its reports reach without a gap, `had` names each stretch behind that (as on a row that was two, memberGoesOn), and the frame
 *  answers for its one message alone. In place → did anything else ride in it */
function othersAgain(m, q) {
  const start = m.joinedAt - 1, own = Number(q.own), lo = Math.max(start, Number.isFinite(q.from) ? q.from : start), hi = Number(q.upTo);
  if (!Number.isFinite(q.own) || !(own > lo && own <= hi)) return false;
  const had = [[start, Math.max(start, Number(m.reportedUpTo) || 0)], ...hadOf(m)].flatMap(([a, b]) => (hi <= a || lo >= b ? [[a, b]] : [[a, lo], [hi, b]])).concat([[own - 1, own]]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  let upTo = start; const behind = [];
  for (const [a, b] of had) { const last = behind[behind.length - 1]; if (a <= upTo) upTo = Math.max(upTo, b); else if (last && a <= last[1]) last[1] = Math.max(last[1], b); else behind.push([a, b]); }
  m.reportedUpTo = upTo; if (behind.length) m.had = behind; else delete m.had;
  q.from = own - 1; q.upTo = own; delete q.held;
  return true;
}
/** …and records as every reader reads them: each id by the record's own place. The very same list where no member had another id; a record is copied, never changed */
function recordsNow(group, recs) {
  const ids = earlierIds(group);
  if (!ids || !Array.isArray(recs)) return recs;
  return recs.map((r) => {
    if (!r || typeof r !== 'object') return r;
    const now = (id) => (typeof id === 'string' ? nowIn(ids, id, r.at) : id), raw = r.raw && typeof r.raw === 'object' ? r.raw : null, out = {};
    if (r.author && now(r.author.id) !== r.author.id) out.author = { ...r.author, id: now(r.author.id) };
    if (Array.isArray(r.mentions) && r.mentions.some((x) => x && now(x.id) !== x.id)) out.mentions = r.mentions.map((x) => (x ? { ...x, id: now(x.id) } : x));
    if (raw && (now(raw.by) !== raw.by || now(raw.member) !== raw.member || now(raw.for) !== raw.for || (raw.await && now(raw.await.by) !== raw.await.by))) out.raw = { ...raw, ...(raw.by === undefined ? {} : { by: now(raw.by) }), ...(raw.member === undefined ? {} : { member: now(raw.member) }), ...(raw.for === undefined ? {} : { for: now(raw.for) }), ...(raw.await ? { await: { ...raw.await, by: now(raw.await.by) } } : {}) };
    return Object.keys(out).length ? { ...r, ...out } : r;
  });
}
/** THE MOVE in one group, in place and in one step (the engine's one body inside the groups' door): the row with all it holds (its mode, its place in the reports, what it has
 *  queued or read), who invited and who made the group, the pair, a closed pair's word, who waits for an answer, who took a message back and from whom. BOTH IDS IN THE GROUP: one
 *  row, the new id's, with its own mode; the frames handed to the other one are its own now, and so are its names. EVERY MESSAGE IS REPORTED TO IT ONCE: the row goes on from
 *  the place its reports reach without a gap, the two taken together, and `had` names each stretch behind that place which one of them was already handed. `unheard` = the stretches
 *  a place passed though neither was handed them (one of the two there for what names it alone: the engine reads them off the log): they wait for the row, as they did for the other one.
 *  A pair of the two is a pair no more: archived, its log stays. No record is written. `when`: the hour of the change, for the groups of a team (row B-5418: `alone`, `team`, `of`): the last line of such a log may be days older, and what is said with one member alone stands in its chat. → true where the group named `from` */
function memberGoesOn(group, from, to, unheard = [], when = 0) {
  if (!group || !isCid(from) || !isCid(to) || from === to || !Array.isArray(group.members)) return false;
  const m = memberOf(group, from), kept = m && memberOf(group, to), at = Number(group.lastAt) || Number(group.createdAt) || 0; let named = false;
  const put = (o, k) => { if (o && typeof o === 'object' && o[k] === from) { o[k] = to; named = true; } };
  if (m) {
    const row = kept || m, names = [...wasOf(row), ...(kept ? wasOf(m) : []), [from, (group.alone || group.team || group.of) && when > at ? when : at]].sort((a, b) => a[1] - b[1]);
    const list = names.filter(([id, t], i) => !names.some(([id2, t2], j) => j > i && id2 === id && t2 === t)).slice(-WAS_MAX);
    if (kept) {
      const frames = (x) => (Array.isArray(x.queued) ? x.queued : []).filter(Boolean), more = frames(m).filter((q) => !frames(row).some((p) => Number(p.upTo) === Number(q.upTo)));
      if (more.length) row.queued = [...frames(row), ...more].sort((a, b) => Number(a.upTo) - Number(b.upTo)).slice(-QUEUED_MAX);
      const [first, ...more2] = [m, row].flatMap((x) => [[x.joinedAt - 1, Math.max(x.joinedAt - 1, Number(x.reportedUpTo) || 0)], ...hadOf(x)]).flatMap((x) => unheard.reduce((xs, [p, q]) => xs.flatMap(([a, b]) => (q <= a || p >= b ? [[a, b]] : [[a, Math.max(a, p)], ...(q < b ? [[q, b]] : [])])), [x])).sort((a, b) => a[0] - b[0]);
      let upTo = first[1]; const had = [];
      for (const [a, b] of more2) { const last = had[had.length - 1]; if (a <= upTo) upTo = Math.max(upTo, b); else if (last && a <= last[1]) last[1] = Math.max(last[1], b); else if (b > a) had.push([a, b]); }
      row.joinedAt = first[0] + 1; row.reportedUpTo = upTo;
      if (had.length) row.had = had; else delete row.had;
      for (const x of Array.isArray(m.saw) ? m.saw : []) if (Array.isArray(x)) row.saw = sawAdd(row, Number(x[0]), Number(x[1]));
      if (Array.isArray(m.asked)) row.asked = [...m.asked, ...(row.asked || []).filter((x) => !m.asked.some((y) => y.at === x.at))].sort((a, b) => a.at - b.at);   // row B-5418: what either of the two owes the person
      if (m.answers > (row.answers || 0)) row.answers = m.answers;
      group.members = group.members.filter((x) => x !== m);
    } else m.member = to;
    row.was = list.map(([id]) => id); row.wasAt = list.map(([, t]) => t); named = true;
  }
  put(group, 'createdBy'); put(group.closed, 'member');
  for (const x of group.members) { put(x, 'invitedBy'); if (x.invitedBy === x.member) x.invitedBy = null; }
  if (Array.isArray(group.pair) && group.pair.includes(from)) {
    named = true;
    if (group.pair.includes(to)) { if (!group.archivedAt) group.archivedAt = at; } else group.pair = group.pair.map((c) => (c === from ? to : c)).sort();
  }
  for (const e of Object.values(group.awaits || {})) put(e, 'by');
  for (const t of Object.values(group.takenBack || {})) {
    put(t, 'by');
    if (t && t.of && Object.prototype.hasOwnProperty.call(t.of, from)) { if (!Object.prototype.hasOwnProperty.call(t.of, to)) t.of[to] = t.of[from]; delete t.of[from]; named = true; }
  }
  return named;
}

/** The stored shape, checked. `{ok:true}` or a typed error naming the field. */
function validateGroup(g) {
  if (!g || typeof g !== 'object') return err('bad-request', 'a group is an object');
  if (!isGroupId(g.id)) return err('bad-request', `bad group id ${JSON.stringify(g.id)}`);
  if (typeof g.name !== 'string' || !g.name || g.name.length > NAME_MAX) return err('bad-name', 'a group name is 1–80 characters');
  if (typeof g.createdBy !== 'string' || !(g.createdBy === OWNER || isCid(g.createdBy))) return err('bad-request', 'createdBy is the owner or a conversation id');
  if (!Number.isFinite(g.createdAt) || g.createdAt <= 0) return err('bad-request', 'createdAt is an epoch ms');
  if (!(g.team === undefined || g.team === null || (typeof g.team === 'string' && g.team && !g.pair))) return err('bad-request', 'team is the id of a Task Group, and no direct group has one');
  if (!(g.person === undefined || (typeof g.person === 'boolean' && !g.team))) return err('bad-request', 'person says whether the user is in a group that a team made among itself');
  if (!(g.of === undefined || (typeof g.of === 'string' && g.of && (typeof g.person === 'boolean' || outNow(g))))) return err('bad-request', 'of is the id of the Task Group whose members made this group among themselves');
  if (!(g.alone === undefined || (typeof g.alone === 'string' && g.alone && !g.team && !g.pair && g.person === undefined && Array.isArray(g.members) && g.members.length === 1 && Number.isFinite(g.since)))) return err('bad-request', 'alone is the id of a Task Group, one member alone is in such a group, and since says from when on');
  if (!(g.said === undefined || (g.alone && g.said && Number.isFinite(g.said.at) && Number.isFinite(g.said.of) && (g.said.seen === undefined || g.said.seen === true) && (g.said.n === undefined || (Number.isInteger(g.said.n) && g.said.n > 1))))) return err('bad-request', 'said is when the last turn of the talk with that one ended, which words of it, and how many such are new');
  if (!Array.isArray(g.members) || (g.members.length > MEMBER_MAX && !g.team)) return err('too-many-members', `a group holds at most ${MEMBER_MAX} members`);
  const seen = new Set();
  for (const m of g.members) {
    if (!m || !isCid(m.member)) return err('bad-member', `bad member ${JSON.stringify(m && m.member)}`);
    if (seen.has(m.member)) return err('bad-member', `member ${m.member} listed twice`);
    seen.add(m.member);
    if (!Number.isFinite(m.joinedAt) || m.joinedAt <= 0) return err('bad-request', `member ${m.member}: joinedAt is an epoch ms`);
    if (!(m.invitedBy === null || m.invitedBy === OWNER || isCid(m.invitedBy))) return err('bad-request', `member ${m.member}: invitedBy`);
    if (!NOTIFY_MODES.includes(m.notify)) return err('bad-notify', `member ${m.member}: notify must be one of ${NOTIFY_MODES.join('|')}`);
    if (!(m.reportedUpTo === null || m.reportedUpTo === undefined || Number.isFinite(m.reportedUpTo))) return err('bad-request', `member ${m.member}: reportedUpTo`);
    if (!(m.reportedAt === null || m.reportedAt === undefined || Number.isFinite(m.reportedAt))) return err('bad-request', `member ${m.member}: reportedAt`);
    if (!(m.queued === undefined || m.queued === null || (Array.isArray(m.queued) && m.queued.length <= QUEUED_MAX && m.queued.every((q) => q && Number.isFinite(q.upTo) && (q.state === 'queued' || q.state === 'restashed' || q.state === 'dropped'))))) return err('bad-request', `member ${m.member}: queued`);
    if (!(m.saw === undefined || m.saw === null || Array.isArray(m.saw))) return err('bad-request', `member ${m.member}: saw`);   // B-0ec4
    if (!(m.asked === undefined || (Array.isArray(m.asked) && m.asked.every((x) => x && Number.isFinite(x.at)))) || !(m.answers === undefined || Number.isInteger(m.answers))) return err('bad-request', `member ${m.member}: asked`);   // row B-5418: src/room-owed.js
    if (!((m.was === undefined && m.wasAt === undefined) || (Array.isArray(m.was) && Array.isArray(m.wasAt) && m.was.length === m.wasAt.length)) || !(m.had === undefined || (Array.isArray(m.had) && hadOf(m).length === m.had.length))) return err('bad-request', `member ${m.member}: was`);   // B-3a0a: the ids it had
  }
  if (g.pair !== null && g.pair !== undefined) {
    if (!Array.isArray(g.pair) || g.pair.length !== 2 || g.pair[0] >= g.pair[1]) return err('bad-request', 'pair is two sorted, distinct conversation ids');
    if (!g.archivedAt && !g.pair.every((c) => seen.has(c))) return err('bad-request', 'a live pair group holds exactly its two members');
  }
  if (!(g.archivedAt === null || g.archivedAt === undefined || Number.isFinite(g.archivedAt))) return err('bad-request', 'archivedAt is null or an epoch ms');
  if (!(g.takenBack === null || g.takenBack === undefined || (typeof g.takenBack === 'object' && !Array.isArray(g.takenBack)))) return err('bad-request', 'takenBack is an index by record id');   // B-0ec4
  return { ok: true };
}

function memberRow(cid, { at, invitedBy, notify = DEFAULT_NOTIFY, name = null }) {
  return { member: cid, name: name ? cleanName(name) || null : null, joinedAt: at, invitedBy: invitedBy || null, notify, reportedUpTo: null };
}

/**
 * Build a NEW group. An agent creator is a member automatically; the owner is
 * implicit. Every group starts with at least TWO agents (§22: "all groups have
 * at least two members" — two agents, the owner watching). `pair: true` marks
 * the direct two-member group `send <agent>` finds by `pairKey`.
 */
function makeGroup({ id, name, createdBy, at, members = [], names = {}, pair = false, notify = {} } = {}) {
  if (!isGroupId(id)) return err('bad-request', 'makeGroup needs a group id (newGroupId)');
  if (!(createdBy === OWNER || isCid(createdBy))) return err('bad-member', 'the creator is the owner or a conversation id');
  if (!Number.isFinite(at) || at <= 0) return err('bad-request', 'makeGroup needs an instant');
  const list = [];
  const add = (cid, invitedBy) => { if (!list.some((m) => m.member === cid)) list.push(memberRow(cid, { at, invitedBy, notify: NOTIFY_MODES.includes(notify[cid]) ? notify[cid] : DEFAULT_NOTIFY, name: names[cid] })); };
  if (createdBy !== OWNER) add(createdBy, null);
  for (const c of members) {
    if (!isCid(c)) return err('bad-member', `not a conversation id: ${JSON.stringify(c)}`);
    if (c === createdBy) continue;           // the creator is already in — naming yourself is not an error
    add(c, createdBy);
  }
  if (list.length < 2) return err('too-few-members', createdBy === OWNER ? 'a group needs at least two agents' : 'name at least one other agent');
  if (list.length > MEMBER_MAX) return err('too-many-members', `a group holds at most ${MEMBER_MAX} members`);
  if (pair && list.length !== 2) return err('bad-request', 'a pair group has exactly two members');
  const nm = cleanName(name) || (pair ? list.map((m) => m.name || m.member.slice(0, 8)).join(' · ') : '');
  if (!nm) return err('bad-name', 'a group needs a name');
  const group = {
    id, name: nm, createdBy, createdAt: at,
    pair: pair ? list.map((m) => m.member).sort() : null,
    members: list, archivedAt: null, lastAt: at, lastText: '',
  };
  const v = validateGroup(group);
  if (!v.ok) return v;
  return { group, event: { kind: 'create', by: createdBy, members: list.map((m) => m.member) } };
}

/** Invite one member. Only a member (or the owner) invites; a duplicate is a
 *  NO-OP that says so (`noop:'already-member'`), never an error. */
function addMember(group, { member, by, at, name = null } = {}) {
  if (!group) return err('not-found', 'no such group');
  if (group.archivedAt) return err('archived', `group "${group.name}" is archived`);
  if (!canAct(group, by)) return err('not-member', 'only a member of this group can invite');
  if (!isCid(member)) return err('bad-member', `not a conversation id: ${JSON.stringify(member)}`);
  if (memberOf(group, member)) return { group, event: null, noop: 'already-member' };
  { const no = ofTeam(group, WHO_IS_IN); if (no) return no; }
  if (group.pair) return err('pair-group', 'a two-member group is a direct conversation — create a group to add people');
  if (group.members.length >= MEMBER_MAX) return err('too-many-members', `a group holds at most ${MEMBER_MAX} members`);
  const g = clone(group);
  g.members.push(memberRow(member, { at, invitedBy: by, name }));
  return { group: g, event: { kind: 'join', member, by } };
}

/**
 * Leave (`by === member`) or kick (`kick: true` — the creator or the owner, and
 * never yourself). A PAIR that drops to one member is ARCHIVED (the direct
 * conversation is over; the log stays); a group with no agent left is too.
 */
function removeMember(group, { member, by, at, kick = false } = {}) {
  if (!group) return err('not-found', 'no such group');
  if (group.archivedAt) return err('archived', `group "${group.name}" is archived`);
  if (!memberOf(group, member)) return err('not-member', `${member} is not a member of "${group.name}"`);
  { const no = ofTeam(group, WHO_IS_IN); if (no) return no; }
  if (kick) {
    if (by === member) return err('self', 'to leave a group use leave, not kick');
    if (!(by === OWNER || by === group.createdBy)) return err('not-allowed', 'only the creator of a group (or the user) can remove a member');
  } else if (by !== member && by !== OWNER) {
    return err('not-allowed', 'a member can only remove itself (kick is the creator\'s)');
  }
  const g = clone(group);
  g.members = g.members.filter((m) => m.member !== member);
  g.fewerAt = Math.max(at, Number(g.lastAt) || 0);   // (row B-5418: from when on nobody is in it but who is now. Whoever leads the team of all of those reads nothing from before: src/team-room.js readable)
  const archived = !!(g.pair || g.members.length === 0);
  if (archived) g.archivedAt = at;
  return { group: g, event: { kind: kick ? 'kick' : 'leave', member, by, archived } };
}

/** ROW B-5418 (主开发 r18281): IS THE PERSON IN IT? `person` absent = as in every group: yes, and no leaving. `false` = the members of one team made it among themselves (the engine's amongTeam): the person is told
 *  nothing of it, may read it, and may join. `true` = joined, and may leave again. The person moves only the person; a member may bring the person in (whether it has that right is asked before: `report`), never out */
const personIn = (group) => !!group && group.person !== false;
function setPerson(group, { into, by } = {}) {
  if (!group) return err('not-found', 'no such group');
  if (group.archivedAt) return err('archived', `group "${group.name}" is archived`);
  if (!canAct(group, by)) return err('not-member', 'only a member of this group can bring the user in');
  if (typeof into !== 'boolean') return err('bad-request', 'say whether the user is to be in it');
  if (!into && by !== OWNER) return err('not-allowed', 'the user leaves a group by the user\'s own hand alone');
  if (typeof group.person !== 'boolean') return into ? { group, event: null, noop: 'already-in' } : err('not-allowed', group.team ? 'the user is always in the room of the whole team' : 'the user is in every group but those that the members of a team made among themselves');
  if (group.person === into) return { group, event: null, noop: 'unchanged' };
  const g = clone(group);
  g.person = into;
  return { group: g, event: { kind: 'person', in: into, by } };
}

/** A member sets its OWN mode; the owner may set anyone's. */
function setNotify(group, { member, notify, by } = {}) {
  if (!group) return err('not-found', 'no such group');
  if (!NOTIFY_MODES.includes(notify)) return err('bad-notify', `notify must be one of ${NOTIFY_MODES.join(' | ')}`);
  if (!memberOf(group, member)) return err('not-member', `${member} is not a member of "${group.name}"`);
  if (!(by === member || by === OWNER)) return err('not-allowed', 'a member sets only its own notify mode (the user can set anyone\'s)');
  if (group.team || group.alone) return err('not-allowed', group.team ? 'in the room of the whole team everybody is told the same way: a message that names a member wakes it, one that names nobody is taken by whoever leads. Nothing was changed' : 'this is where one member reports to the user alone: nobody else writes in it. Nothing was changed');   // row B-5418: woken by every line it would be billed for each, and one that is muted could not be reached there
  const g = clone(group);
  const m = memberOf(g, member);
  if (m.notify === notify) return { group, event: null, noop: 'unchanged' };
  m.notify = notify;
  return { group: g, event: { kind: 'notify', member, notify, by } };
}

function rename(group, { name, by } = {}) {
  if (!group) return err('not-found', 'no such group');
  if (group.archivedAt) return err('archived', `group "${group.name}" is archived`);
  if (!canAct(group, by)) return err('not-member', 'only a member of this group can rename it');
  { const no = ofTeam(group, ITS_NAME); if (no) return no; }
  const nm = cleanName(name);
  if (!nm) return err('bad-name', 'a group needs a name (1–80 characters)');
  if (nm === group.name) return { group, event: null, noop: 'unchanged' };
  const g = clone(group);
  const from = g.name;
  g.name = nm;
  return { group: g, event: { kind: 'rename', from, to: nm, by } };
}

/** Archive keeps the log (archive-never-destroy). Creator or owner. */
function archive(group, { by, at } = {}) {
  if (!group) return err('not-found', 'no such group');
  if (!(by === OWNER || by === group.createdBy)) return err('not-allowed', 'only the creator of a group (or the user) can archive it');
  { const no = ofTeam(group, ITS_END); if (no) return no; }
  if (group.archivedAt) return { group, event: null, noop: 'already-archived' };
  const g = clone(group);
  g.archivedAt = at;
  return { group: g, event: { kind: 'archive', by } };
}

/** A PAIR whose other member's conversation ENDED is CLOSED (lane pair-group-fate): `archivedAt` + `closed {member,
 *  why, at}` — it leaves `group list` like an archived one, `send` makes a NEW pair, `read` still shows the log. A
 *  multi-member group is never closed (its rows only read undeliverable). Idempotent: a closed group is a no-op. */
function closePair(group, { member, why, at } = {}) {
  if (!group) return err('not-found', 'no such group');
  if (!group.pair) return err('pair-group', 'only a two-member group closes when a member ends');
  if (!ENDED_WHYS.includes(why)) return err('bad-request', `why is one of ${ENDED_WHYS.join(' | ')}`);
  if (!memberOf(group, member)) return err('not-member', `${member} is not a member of "${group.name}"`);
  if (!Number.isFinite(at) || at <= 0) return err('bad-request', 'closePair needs an instant');
  if (group.archivedAt) return { group, event: null, noop: 'already-archived' };
  const g = clone(group);
  g.archivedAt = at;
  g.closed = { member, why, at };
  return { group: g, event: { kind: 'closed', member, why } };
}
/** WHAT A CLOSED PAIR'S ENDED MEMBER HAD NOT READ IS LOST TO IT: the `closed` line told their sender so, who may write them again, in a new
 *  pair. It may run anew (a resume, the archive's mark on or taken back): no report hands them to it, they count as unread for nobody, and
 *  the line under each says «not delivered» for good. What the ended one wrote is the other one's to read, as ever. */
const lostTo = (group, member) => !!(group && group.closed && group.closed.member === member);
/** The words of the record an ended addressee leaves (agent-facing English, the name through the belt): a pair's
 *  `closed` line, a multi-member group's `ended` line; `n` = the messages to it that it has not read. In a pair they are
 *  lost (`lostTo`); a larger group goes on, and they wait there for one that runs again: its line never says «not delivered». */
function endedText({ name, why, n = 0, closed = false } = {}) {
  const nm = cleanName(name) || 'the other agent';
  const how = why === 'gone' ? 'is gone' : 'was archived';
  const k = Math.max(0, Number(n) || 0);
  const lost = !k ? '' : closed ? `; your ${k} message${k === 1 ? '' : 's'} ${k === 1 ? 'was' : 'were'} not delivered` : `; ${k} message${k === 1 ? ' waits for it and is' : 's wait for it and are'} read only if it runs again`;
  return closed ? `${nm}'s conversation ended — the group is closed (it ${how}${lost})` : `${nm}'s conversation ${how}${lost}`;
}

/** A letter of a script written WITHOUT spaces between words (Han, kana,
 *  Hangul, CJK punctuation / full-width forms): where one begins or ends, a
 *  word has — "@测试请看" mentions 测试, "@beta请看" mentions beta. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF00-\uFFEF]/u;
const lastChar = (s) => { const a = Array.from(String(s)); return a.length ? a[a.length - 1] : ''; };
/** A LENGTH-KEEPING lower case (verify r1 F10): `toLowerCase` turns "İ" (U+0130) into two code units, and the scan
 *  reads PLACES in the original words — a character whose lower case has another length is kept as it is. */
const foldCase = (s) => { let o = ''; for (const ch of String(s)) { const l = ch.toLowerCase(); o += l.length === ch.length ? l : ch; } return o; };

/** The [start, end) spans of `inline code` and ``` fences: an @ inside one is CODE — never a mention and never
 *  refused (quoting it as code is how a literal "@word" is written). */
function codeSpans(t) {
  const out = [];
  const fence = /```[\s\S]*?(?:```|$)/g;
  let m;
  while ((m = fence.exec(t))) out.push([m.index, m.index + m[0].length]);
  const inline = /`[^`\n]{1,300}`/g;
  while ((m = inline.exec(t))) { const s = m.index; if (!out.some(([a, b]) => s >= a && s < b)) out.push([s, s + m[0].length]); }
  return out;
}
const WORD_START = /^[\p{L}\p{N}_]/u;
/** The word an unresolved @ reached for (to the next space, ≤ 40 characters) — what a refusal quotes. No more than that is looked at: a pasted lock file has thousands of them, and the box of a team reads its words at each key. */
const tokenAt = (t, i) => Array.from(t.slice(i + 1, i + 200).split(/\s/)[0]).slice(0, 40).join('');
/** Does a name END at `j` of `lower` (whitespace / punctuation / end of text, or a script boundary)? The marks that a phone writes by itself are such («@name’s», a dash, «…»), and so is a stroke with the next name right behind it; a path goes on */
const endsAt = (lower, j, key) => {
  const next = lower[j];
  return next === undefined || /[\s.,;:!?)\]}'"’‘”“–—…·~*&|>→]/.test(next) || (next === '/' && lower[j + 1] === '@') || UNSPACED.test(lastChar(key)) || UNSPACED.test(String.fromCodePoint(lower.codePointAt(j)));
};

/**
 * THE @ OF A MESSAGE, RESOLVED AT SEND TIME (B-ff04; the owner, 2026-10-03: "@ 要从头到尾结构化，背后传的是 id").
 * Every `@` that opens a word (never the tail of an address — x@api.com) outside `code` is read ONCE, here:
 * `@<conversation id>` exactly, or `@<member name>` case-insensitively — the longest name first, so "@api" never
 * steals "@api lane" — ending at whitespace / punctuation / end of text, or at a SCRIPT boundary (the next character
 * is from an unspaced script — CJK / kana / Hangul — or the name itself ends in one: "@测试请看" mentions 测试). A
 * Latin name followed by a Latin letter is nobody ("@ceex").
 * `explicit` = places the SENDER picked by id (`[{id, start, end}]` — the window's @-picker): each must sit on an `@`
 * of the text and name a member; they are claimed first and never read again by name.
 * @param members [{member, name}]
 * @returns {{mentions: [{id, name, pos: [[start, end]…]}], unknown: [{at, token}], ambiguous: [{at, token, ids}], bad: [{id, start}]}}
 *   `mentions` — each member once, `pos` = every place the words name it; `unknown` — an @ that reads as a name and
 *   names nobody; `ambiguous` — an @ two members answer to; `bad` — a picked place that is not on an `@`, overlaps
 *   another, or names no member. `atRefusal` turns the last three into the refusal.
 */
function scanAts(text, members, { explicit = [] } = {}) {
  const t = String(text || '');
  const out = { mentions: [], unknown: [], ambiguous: [], bad: [] };
  const byId = new Map();
  const add = (id, name, s, e) => {
    let m = byId.get(id);
    if (!m) { m = { id, name: name || id, pos: [] }; byId.set(id, m); out.mentions.push(m); }
    m.pos.push([s, e]);
  };
  const names = new Map();
  for (const m of members || []) if (m && m.member) names.set(m.member, m.name || null);
  const claimed = [];
  const inAny = (i, spans) => spans.some(([s, e]) => i >= s && i < e);
  for (const x of Array.isArray(explicit) ? explicit : []) {
    const s = Number(x && x.start), e = Number(x && x.end), id = x && x.id;
    if (!names.has(id) || !Number.isInteger(s) || !Number.isInteger(e) || s < 0 || e <= s + 1 || e > t.length || t[s] !== '@' || claimed.some(([a, b]) => s < b && e > a)) { out.bad.push({ id: String(id == null ? '' : id).slice(0, 80), start: s }); continue; }
    claimed.push([s, e]);
    add(id, names.get(id), s, e);
  }
  const cands = [];
  for (const [id, name] of names) {
    cands.push({ key: id, id, name });
    if (name) cands.push({ key: String(name), id, name });
  }
  cands.sort((a, b) => b.key.length - a.key.length);
  const lower = foldCase(t);
  const code = t.includes('`') ? codeSpans(t) : [];
  for (let i = t.indexOf('@'); i >= 0; i = t.indexOf('@', i + 1)) {
    if (inAny(i, claimed) || inAny(i, code)) continue;
    const prev = i > 0 ? lower[i - 1] : '';
    if (prev && /[a-z0-9_.+-]/.test(prev)) continue;   // x@api.com is an address, not a mention
    let hit = null;
    const ids = [];
    for (const c of cands) {
      if (hit && c.key.length < hit.key.length) break;
      const key = foldCase(c.key);
      if (!lower.startsWith('@' + key, i) || !endsAt(lower, i + 1 + key.length, c.key)) continue;
      if (!hit) hit = c;
      if (!ids.includes(c.id)) ids.push(c.id);
    }
    if (hit && ids.length > 1) { out.ambiguous.push({ at: i, token: t.slice(i + 1, i + 1 + hit.key.length), ids }); continue; }
    if (hit) { add(hit.id, hit.name, i, i + 1 + hit.key.length); i += hit.key.length; continue; }
    if (WORD_START.test(t.slice(i + 1, i + 3))) out.unknown.push({ at: i, token: tokenAt(t, i) });
  }
  for (const m of out.mentions) m.pos.sort((a, b) => a[0] - b[0]);
  return out;
}

/** Who a message @mentions — `scanAts`'s members without their places (each once, `{id, name}`). */
function mentionsIn(text, members) {
  return scanAts(text, members).mentions.map((m) => ({ id: m.id, name: m.name }));
}

/** The members an unresolved "@token" most likely meant: the longest shared start of the name first; every member
 *  (≤ 8) when none shares even its first character. `[{conversationId, name}]`. */
function nearMembers(token, members) {
  const q = String(token || '').toLowerCase();
  const list = (members || []).filter((m) => m && m.member).map((m) => ({ conversationId: m.member, name: m.name || m.member }));
  const lcp = (a) => { const n = String(a).toLowerCase(); let k = 0; while (k < n.length && k < q.length && n[k] === q[k]) k++; return k; };
  const near = list.map((c) => ({ c, k: Math.max(lcp(c.name), lcp(c.conversationId)) })).filter((x) => x.k > 0).sort((a, b) => b.k - a.k).map((x) => x.c);
  return (near.length ? near : list).slice(0, 8);
}

/**
 * THE REFUSAL A SCAN EARNS, or null (B-ff04 ①: an @ that names nobody, or two, is refused BY NAME before anything is
 * written, with the candidates). `{ok:false, code, error, token, candidates:[{conversationId, name}]}`.
 */
function atRefusal(scan, members) {
  if (!scan) return null;
  const list = (members || []).filter((m) => m && m.member).map((m) => ({ conversationId: m.member, name: m.name || m.member }));
  const short = (s) => piece(s, 80);
  if (scan.bad && scan.bad.length) return { ...err('bad-request', 'a picked @mention no longer sits on its @ in the text, or names no member — nothing was sent; pick it again'), token: '', candidates: [] };
  if (scan.ambiguous && scan.ambiguous.length) {
    const a = scan.ambiguous[0];
    const candidates = list.filter((c) => a.ids.includes(c.conversationId));
    return { ...err('ambiguous-mention', `"@${short(a.token)}" names ${candidates.length} members of this group — nothing was sent; @ the one you mean by its conversation id (or --at <id>): ${candidates.map((c) => c.conversationId).join(', ')}`), token: a.token, candidates };
  }
  if (scan.unknown && scan.unknown.length) {
    const u = scan.unknown[0];
    const candidates = nearMembers(u.token, members);
    return { ...err('unknown-mention', `"@${short(u.token)}" is not a member of this group — nothing was sent. Members: ${list.slice(0, 12).map((c) => short(c.name)).join(', ') || '(none)'}${list.length > 12 ? ` +${list.length - 12} more` : ''}. @ one of them by name or id (or --at <name|id>); a literal "@word" goes in backticks as code`), token: u.token, candidates };
  }
  return null;
}

/** Does this record @mention `member` — BY ID (B-ff04: the send resolved every @; the words are never re-read). */
const mentionsMember = (rec, member) => !!(rec && Array.isArray(rec.mentions) && rec.mentions.some((x) => x && x.id === member));
/**
 * Does this record REACH this member's report (B-a354)? A `mention` member is handed only what @mentions it — plus
 * its OWN invite (the context it was added with), and what its sender calls urgent (row B-8c64: that wakes it, and a wake
 * whose words no report hands over falls); every other mode is handed every record (mute: nothing, by the callers). The ONE rule the report, the pending strip and the unread count read.
 */
function reachesReport(group, member, rec) {
  const m = memberOf(group, member);
  if (!m || !rec) return false;
  if (hadAlready(m, Number(rec.at)) || takenBackFrom(group, member, rec)) return false;   // B-0ec4: its sender took it back before this member read it — no report, wake, count or strip holds it
  if (m.notify !== 'mention') return true;
  const raw = rec.raw || {};
  if (raw.kind === 'invite' && raw.member === member) return true;
  return mentionsMember(rec, member) || raw.for === member || raw.urgent === true;   // (row B-5418: `for`, who takes it)
}
/** ROW B-5418: is it, now, no group of the team that made it, for somebody in it is of that team no more (src/team-room.js `outs`) */
const outNow = (group) => { const o = group && Array.isArray(group.outs) ? group.outs[group.outs.length - 1] : null; return !!o && o[1] === null; };
/** ROW B-5418: is it a group of ONE TEAM: the whole team's room, or one its members made among themselves */
const ofOneTeam = (group) => !!group && (!!group.team || typeof group.person === 'boolean');
/** …AND WHO TAKES WHAT THE PERSON WRITES THERE NAMING NOBODY (the owner's word, 主开发 r18284): in the whole team's room its lead; in one of its members' own whoever made it, else the lead if that one is in it; in one that the person made, where the lead is not, the first of those the person chose. A muted member is woken by nothing, so it takes
 *  nothing either. → a member | null: nobody is woken but whom every message wakes. It is written into the record (`raw.for`), for by the time somebody reads it another may lead */
function takerOf(group, lead = null) {
  if (!ofOneTeam(group)) return null;
  const may = (id) => { const m = id ? memberOf(group, id) : null; return m && m.notify !== 'mute' ? m.member : null; };
  return (group.team ? null : may(group.createdBy)) || may(lead) || (!group.team && group.createdBy === OWNER ? (group.members.find((m) => m.notify !== 'mute') || {}).member || null : null);
}

/**
 * Does this message wake this member NOW? The whole D2 table:
 *   the author itself / not a member / mute  → no
 *   the member's OWN invite record           → yes, unless the invite was quiet
 *   any other system record                  → no (it rides the next report)
 *   an @mention of the member                → yes (every mode but mute)
 *   the person's, naming nobody, for it      → yes (every mode but mute; row B-5418: a team's groups alone, takerOf)
 *   the last words of a member's turn        → no, whatever the mode: nobody sent them (row B-5418: src/room-owed.js); a report neither: it is for the person
 *   notify always                            → yes
 *   notify next-turn / mention (unnamed)     → no
 * `why` names the rule, for the wake's lead line and the journal.
 */
function wakeVerdict(group, member, msg) {
  const m = memberOf(group, member);
  if (!m) return { wake: false, why: 'not-member' };
  if (!msg) return { wake: false, why: 'no-message' };
  if (msg.author && msg.author.id === member) return { wake: false, why: 'own-message' };
  if (takenBackFrom(group, member, msg)) return { wake: false, why: 'taken-back' };   // B-0ec4: an owed wake of a message taken back wakes nobody
  if (m.notify === 'mute') return { wake: false, why: 'mute' };
  const raw = msg.raw || {};
  const sys = raw.kind && raw.kind !== 'message';
  if (sys) {
    if (raw.kind === 'invite' && raw.member === member) return raw.wake === false ? { wake: false, why: 'quiet-invite' } : { wake: true, why: 'invite' };
    return { wake: false, why: 'system' };
  }
  if (raw.words || raw.report) return { wake: false, why: raw.words ? 'words' : 'report' };
  if (raw.urgent) return { wake: true, why: 'urgent' };   // row B-8c64: its sender calls it urgent — whoever reads the group is woken, whatever its mode asks for
  if ((msg.mentions || []).some((x) => x && x.id === member)) return { wake: true, why: 'mention' };
  if (raw.for === member) return { wake: true, why: 'taker' };
  if (m.notify === 'always') return { wake: true, why: 'always' };
  return { wake: false, why: m.notify };
}

/** DOES THIS MESSAGE SPEAK TO THIS MEMBER BY ITSELF: an @ of it stands in the words (`pos`), or it is the only one there. A word to all (the
 *  wake of everybody, one that every message wakes, whoever takes what names nobody) does not, nor does an invitation. What the user says ends
 *  the hold of a member (src/server/member-holds.js) only so; anything else of theirs passes over whoever is on hold, and begins no turn there */
function namesAlone(group, member, msg) {
  const raw = (msg && msg.raw) || {};
  if (raw.kind && raw.kind !== 'message') return false;
  return ((group && group.members) || []).length === 1 || ((msg && msg.mentions) || []).some((x) => x && x.id === member && Array.isArray(x.pos) && x.pos.length > 0);
}

/** How many of `candidates` this record would wake NOW (wakeVerdict per
 *  member) — the number the consent is asked about BEFORE the act. */
function wakesPlanned(group, rec, candidates) {
  let n = 0;
  for (const m of candidates || []) if (wakeVerdict(group, m, rec).wake) n++;
  return n;
}

/**
 * CONSENT to the wakes an act would cause, asked BEFORE anything is written.
 *   `expect` (the owner's panel) — the count it previewed; any other number is
 *            `wake-count-mismatch` (the group changed under the preview, or
 *            the caller never saw one). A missing echo is an echo of 0.
 *   `yes`    (an agent) — more than `above` wakes need `--yes`: `confirm-wakes`.
 * Both refusals carry `wakes`, the number the act WOULD have caused.
 */
function consentVerdict(n, { expect, yes = false, above = WAKE_CONFIRM_ABOVE } = {}) {
  const wakes = Number(n) || 0;
  if (expect !== undefined) {
    const e = Number.isInteger(expect) ? expect : 0;
    if (wakes === e) return { ok: true };
    return { ...err('wake-count-mismatch', `this would wake ${wakes} agent(s) = ${wakes} billed turn(s), but the request confirmed ${e} — the group changed since the preview; review and send again`), wakes };
  }
  if (wakes > above && !yes) return { ...err('confirm-wakes', `this would wake ${wakes} agents now = ${wakes} billed turns — repeat with --yes to confirm, or leave out --wake / add --quiet (without a wake they read it on their next turn, free)`), wakes };
  return { ok: true };
}

/** The pace ledger's empty shape: `pairs` {"sender|member": at of the last
 *  granted wake}, `senders` {sender: [at…] inside the window}. */
const emptyPace = () => ({ v: 1, pairs: {}, senders: {} });
function paceState(state) {
  const s = state && typeof state === 'object' ? state : {};
  return { v: 1, pairs: s.pairs && typeof s.pairs === 'object' ? s.pairs : {}, senders: s.senders && typeof s.senders === 'object' ? s.senders : {} };
}
/** A stamp a rule may read at `at`: finite, inside `win`, and not in the
 *  future beyond PACE_SKEW_MS (r3 — a future stamp is not a wake). */
const liveStamp = (v, at, win) => Number.isFinite(v) && v <= at + PACE_SKEW_MS && at - v < win;
/** A NEW state without the stamps no rule can still read at `at` — the
 *  expired ones AND the future ones (r3). */
function prunePace(state, at) {
  const s = paceState(state);
  const out = emptyPace();
  for (const [k, v] of Object.entries(s.pairs)) if (liveStamp(v, at, WAKE_FLOOR_MS)) out.pairs[k] = v;
  for (const [k, list] of Object.entries(s.senders)) {
    const keep = (Array.isArray(list) ? list : []).filter((v) => liveStamp(v, at, SENDER_WINDOW_MS));
    if (keep.length) out.senders[k] = keep;
  }
  return out;
}
/** How many stamps in `state` lie in the future beyond PACE_SKEW_MS at `at`
 *  (r3): the engine logs the count once, as `prunePace` drops them — a
 *  clock step is visible, never a silent floor. */
function paceFuture(state, at) {
  const s = paceState(state);
  let n = 0;
  for (const v of Object.values(s.pairs)) if (Number.isFinite(v) && v > at + PACE_SKEW_MS) n++;
  for (const list of Object.values(s.senders)) for (const v of Array.isArray(list) ? list : []) if (Number.isFinite(v) && v > at + PACE_SKEW_MS) n++;
  return n;
}
/** THE SENDER'S WORDS FOR A PACED WAKE (lane paced-wake-retry): «paced — sent in N s», never «rides the next turn» —
 *  `pacedReason` while the wake is parked, `unparkedReason` only when nothing parked it. */
const sentInS = (ms) => Math.max(1, Math.ceil((Number(ms) || 0) / 1000));
const pacedWords = (ms) => `paced — sent in ${sentInS(ms)} s`;
const pacedReason = (ms, rule) => (rule ? `${pacedWords(ms)} (${rule})` : pacedWords(ms));
const LOG_LATE = 'the group\'s messages could not be read in time';   // B-574d: parked for this, not for the pace: the park's reason, the sender's words and the frame's lead
const lateReason = (ms) => `held — sent in about ${sentInS(ms)} s (${LOG_LATE})`;
const unparkedReason = (rule) => `${rule || 'rate floor'} — it reaches them on their next turn instead`;
/** …of one that waits for its account (B-54e3 c3a): the park asks it once that is over */
const liftReason = (why, packet, now) => (['hour-cap', 'day-cap', 'instance-cap'].includes(why) ? capReason(why, packet || null, now) : why === 'on-hold' ? holdReason(packet) : why === 'hold-unread' ? 'who is on hold cannot be read right now — kept, and sent by itself as soon as it can be' : why === 'team-busy' ? BUSY_REASON : why === 'team-day' ? DAY_REASON : why === 'team-pay' ? PAY_REASON : `${why === 'picture-next' || why === 'overage-unproven' ? 'turns nobody typed go one at a time on one account, and another one is out on it' : why === 'picture-old' ? 'who would pay for it could not be read lately' : 'the spend gate cannot judge it just now'} — sent by itself once that is over`);
/** …and one that is on hold in its team (piece 3 of spending): not urgent and not lost. `until`: { at } | null: until somebody lifts it, or nobody told the hour here */
const holdReason = (until) => `it is on hold in its team${until && until.at ? ` until about ${new Date(until.at).toISOString().slice(0, 16).replace('T', ' ')} UTC` : ''} — kept, and handed to it with what else waits there when that ends; an urgent one waits too`;
/** …and one whose team has as many at work as were set for it (src/team-at-once.js) */
const BUSY_REASON = 'as many of its team are at work as may be at the same time: kept, and handed to it with what else waits there when its turn comes; an urgent one waits too';
/** …and one whose team has used what it may use a day (src/team-day.js) */
const DAY_REASON = 'its team has used what it may use a day: kept, and handed to it with what else waits there when the next day begins; an urgent one waits too';
/** …and one that is billed by use, whose right to that is used up or over (src/team-pay.js) */
const PAY_REASON = 'it runs on an account billed by use, and what it may spend there is used up, or not counted yet: kept, and handed to it with what else waits there when the user gives more; an urgent one waits too';
/** …and one that a full limit holds (row B-8c64): when it goes, and the word for what cannot wait. `packet`: { at, borrows, place, of } | null: a limit of 0 */
function capReason(why, packet, now) {
  const what = why === 'instance-cap' ? 'this VibeSpace has used its turns nobody typed' : 'its account has used its turns nobody typed', of = why === 'hour-cap' ? 'of this hour' : 'of 24 hours';
  if (!packet) return 'the limit for turns nobody typed is set to 0 or left empty — it reaches them on their next turn, or once the limit is raised';
  const min = packet.at ? Math.max(1, Math.round((packet.at - now) / 60000)) : 0;
  return `${what} ${of} — ${min ? `sent by itself in ${packet.borrows ? '' : 'about '}${min} min` : 'sent by itself when a place comes free'}, together with what else waits there. What cannot wait: --urgent`;
}
const blockedReason = (why, rule) => `${why || 'not running'} — rides its next turn${rule ? ` (${rule})` : ''}`;   // the pace parks only a wake that COULD fire (acceptance r4, P13); `why` is the target's own truth, never «not running» for a live session (r5, P18)
/** May `sender` wake `member` at `at`? → {ok:true} | {ok:false, why, rule, retryInMs, reason}. `retryInMs` = the instant
 *  this verdict flips under THIS ledger: the later of the pair's 30-s floor and the sender's next per-minute slot (a
 *  live stamp is `at - v < window`, so `v + window - at` is exact), ≥ 1 ms. */
function paceVerdict(state, { sender, member, at }) {
  const s = paceState(state);
  const last = Number(s.pairs[sender + '|' + member]);
  const pairWait = liveStamp(last, at, WAKE_FLOOR_MS) ? last + WAKE_FLOOR_MS - at : 0;
  const recent = (Array.isArray(s.senders[sender]) ? s.senders[sender] : []).filter((v) => liveStamp(v, at, SENDER_WINDOW_MS)).sort((a, b) => a - b);
  const senderWait = recent.length >= SENDER_WAKES ? recent[recent.length - SENDER_WAKES] + SENDER_WINDOW_MS - at : 0;
  if (!pairWait && !senderWait) return { ok: true };
  const retryInMs = Math.max(1, pairWait, senderWait);
  const why = pairWait ? 'pair' : 'sender';
  const rule = pairWait ? 'rate floor: one wake per target per 30s (a wake is a billed turn)' : `rate floor: at most ${SENDER_WAKES} wakes per sender per minute (each is a billed turn)`;
  return { ok: false, why, rule, retryInMs, reason: pacedReason(retryInMs, rule) };
}
/** Grant: a NEW state with the stamp, and the token that refunds it. */
function paceGrant(state, { sender, member, at }) {
  const s = paceState(state);
  const k = sender + '|' + member;
  const next = { v: 1, pairs: { ...s.pairs, [k]: at }, senders: { ...s.senders, [sender]: [...(Array.isArray(s.senders[sender]) ? s.senders[sender] : []), at] } };
  return { state: next, token: { k, sender, prev: Object.prototype.hasOwnProperty.call(s.pairs, k) ? s.pairs[k] : null, at } };
}
/** Refund a grant whose wake did not go out (refused by the authorizer, the
 *  lane failed): the PAIR stamp goes back to what it was, so a refusal never
 *  floors the next legitimate wake of that target. The sender's per-minute
 *  count KEEPS the attempt when `keepSender` (r3 — the engine's pacer always
 *  passes it): a refused attempt was still an attempt, so a sender at the
 *  spend ceiling reaches the authorizer at most SENDER_WAKES times a minute
 *  instead of in an unbounded loop. A NEW state. */
function paceRefund(state, token, { keepSender = false } = {}) {
  const s = paceState(state);
  if (!token) return s;
  const pairs = { ...s.pairs };
  if (pairs[token.k] === token.at) { if (token.prev === null || token.prev === undefined) delete pairs[token.k]; else pairs[token.k] = token.prev; }
  const senders = { ...s.senders };
  if (keepSender) return { v: 1, pairs, senders };
  const list = Array.isArray(senders[token.sender]) ? senders[token.sender].slice() : [];
  const i = list.lastIndexOf(token.at);
  if (i >= 0) list.splice(i, 1);
  if (list.length) senders[token.sender] = list; else delete senders[token.sender];
  return { v: 1, pairs, senders };
}

/** row B-3a0a: the pace's stamps of a conversation that goes on under another id, as sender and as target: the newest wake of a pair, every attempt of a minute. A NEW state, or null where none names it */
function paceGoesOn(state, from, to) {
  const s = paceState(state), as = (id) => (id === from ? to : id), out = emptyPace();
  if (!s.senders[from] && !Object.keys(s.pairs).some((k) => k.split('|').includes(from))) return null;
  for (const [k, v] of Object.entries(s.pairs)) { const [a, b] = k.split('|'), key = `${as(a)}|${as(b)}`; if (Number.isFinite(v) && as(a) !== as(b)) out.pairs[key] = Math.max(Number.isFinite(out.pairs[key]) ? out.pairs[key] : -Infinity, v); }
  for (const [k, list] of Object.entries(s.senders)) out.senders[as(k)] = [...(out.senders[as(k)] || []), ...(Array.isArray(list) ? list : [])].sort((a, b) => a - b);
  return out;
}

const stamp = (at) => new Date(Number(at) || 0).toISOString().slice(5, 16) + 'Z';
const clipLine = (s, max = LINE_MAX) => { const v = String(s || '').replace(/\s+/g, ' ').trim(); return v.length > max ? v.slice(0, max - 1) + '…' : v; };
// TextEncoder, never Buffer: this module is PURE and may ride the browser bundle.
const ENC = new TextEncoder();
const bytes = (s) => ENC.encode(String(s)).length;
function clipBytes(s, max) {
  const v = String(s);
  if (bytes(v) <= max) return v;
  let lo = 0, hi = v.length;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (bytes(v.slice(0, mid)) + 3 <= max) lo = mid; else hi = mid - 1; }
  let cut = v.slice(0, lo);
  if (/[\uD800-\uDBFF]$/.test(cut)) cut = cut.slice(0, -1);   // never split a surrogate pair
  return cut + '…';
}

/** One log record's report-line PREFIX (the part before its words) — `lineFor` and the shown lines' card text
 *  (`reportFor` → `lines[].body`) read the same one. */
function linePrefix(r, member = null, group = null) {
  const who = piece((r.author && (r.author.name || r.author.id)) || 'unknown', 200);
  const k = (r.raw && r.raw.kind) || 'message';
  return k === 'message' ? `- [${stamp(r.at)}] ${who}${r.raw && r.raw.words ? ' [the last words of a turn, no report]' : r.raw && r.raw.report ? ' [to the user]' : mentionField(r, member, group)}: ` : `- [${stamp(r.at)}] (${k}) `;
}
/** THE @ AS A FIELD (B-ff04 ②): who a message mentions, BY ID — the member reading it is told "you" by its OWN id,
 *  never left to match a name in the words. Others by the group's current name (a rename shows the new one), at most
 *  three, then the count. '' when the message mentions nobody. */
function mentionField(r, member, group) {
  const ms = (r && Array.isArray(r.mentions) ? r.mentions : []).filter((x) => x && x.id), taker = r && r.raw && r.raw.for;
  if (!ms.length && taker) { const m = group && memberOf(group, taker); return taker === member ? ' [names nobody: yours to take]' : ` [names nobody: for ${piece((m && m.name) || taker, 80)}]`; }   // row B-5418: whoever else reads it knows that it is taken
  if (!ms.length) return '';
  const nm = (x) => { const m = group && memberOf(group, x.id); return piece((m && m.name) || x.name || x.id, 80); };
  const mine = member ? ms.filter((x) => x.id === member) : [];
  const others = ms.filter((x) => x.id !== member);
  const parts = mine.map((x) => `you (${piece(x.id, 80)})`).concat(others.slice(0, 3).map((x) => `${nm(x)} (${piece(x.id, 80)})`));
  if (others.length > 3) parts.push(`+${others.length - 3} more`);
  return ` [mentions: ${parts.join(', ')}]`;
}
/** One log record as one report line (agent-facing English, frame-inert — the line rule too: no opener dangles). */
function lineFor(r, member = null, group = null) {
  return linePrefix(r, member, group) + (inLines(r) ? setLines(r.text) : piece(clipLine(r.text))) + filesNote(r) + awaitNote(r, member, group);
}
/** row B-5418 (主开发 r19986): A MESSAGE THAT VIBESPACE ITSELF SET IN LINES (`raw.set`: a member's request for a permission, as its lead reads it) keeps them, and is handed whole or not at all: one that has no room is pointed to. Every other one is a line of its own, whatever its author wrote: no line of somebody's words passes for one of this report */
const inLines = (r) => !!(r && r.raw && r.raw.set === true);
const setLines = (t) => ['', ...toAgentLines(t, { max: Infinity }).map((l) => (l ? '  ' + l : ''))].join('\n');
/** row B-5418: the files a report names, by their path */
const filesNote = (r) => { const l = (r && r.raw && Array.isArray(r.raw.filePaths) && r.raw.filePaths) || []; return l.length ? ` [files: ${piece(clipLine(l.join(' · ')))}]` : ''; };
/** The words lineFor writes for a record's text (whitespace folded, cut at LINE_MAX, belted) — B-b291: the search index's
 *  witness of a cleared record is taken from these too, never only from the record's own bytes. */
function reportWords(text) { return piece(clipLine(text)); }
/** B-eba8 ①: a record whose author asked to be woken tells the member reading it so — the replier's half is the existing
 *  `--wake`, made visible (a plain reply wakes them once). '' for every other record / the author itself. */
function awaitNote(r, member, group) {
  const aw = r && r.raw && r.raw.await;
  if (!aw || !aw.by || !member || aw.by === member || ((r.raw.kind) || 'message') !== 'message') return '';
  const m = group && memberOf(group, aw.by);
  const who = piece((m && m.name) || (r.author && r.author.name) || String(aw.by).slice(0, 8), 80);
  return ` (${who} asked to be woken by your reply — a plain reply wakes them once; --wake is not needed)`;
}

/**
 * The next-turn REPORT for one member: the records after `since` (default: its
 * `reportedUpTo`, never before its join), minus its own, its invite context
 * FIRST, newest kept under `budget` bytes. `null` when there is nothing new, or
 * the member is muted / not a member.
 *
 * THE BUDGET IS THE WHOLE TEXT — head, lead, context, the `read --before`
 * pointer and the reply foot included (2026-09-23 verifier: an 80-CJK-char
 * group name made a 320 B report 534 B). Three forms are tried, fullest
 * first — full · compact (short foot, the name clipped) · tight (the name
 * clipped hard, short pointer) — and the first that fits AND shows a message
 * wins (tight fits with no message shown: the pointer still accounts for
 * them). When not even the tight form fits, the answer is `fits:false` with
 * an EMPTY text and `upTo: null` — distinct from `null` ("nothing new"), so a
 * caller leaves the member's marker where it is and the group waits.
 * @returns {{text, upTo, count, shown, clipped, context:boolean, fits:boolean, lines}|null}
 *   `upTo` = the newest instant this report ACCOUNTS for (the clipped ones are
 *   accounted for by the `read --before` pointer), the value the engine stamps.
 *   `lines` = the shown records, oldest first: `{rec, cut, body}` — `body` is
 *   the record's whole text when its line was whole, the line's own (clipped,
 *   whitespace-folded) words when it was cut: what the member was SHOWN (the
 *   engine cards each shown message in that member's chat — lane
 *   group-report-card).
 */
function reportFor(group, log, member, { since = null, budget = REPORT_BUDGET, lead = null, also = null } = {}) {   // `also`: a record this report must carry though the member's mode would not hand it (an awaited reply: the asker's own request)
  const m = memberOf(group, member);
  if (!m || m.notify === 'mute') return null;
  const floor = m.joinedAt - 1;
  const mark = since !== null && since !== undefined ? since : (Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : floor);
  const after = Math.max(Number(mark) || 0, floor);
  const news = (Array.isArray(log) ? log : []).filter((r) => r && Number(r.at) > after && !(r.author && r.author.id === member) && !hadAlready(m, Number(r.at)));
  // B-a354: a `mention` member is handed only what @mentions it; what it is not handed is ACCOUNTED for (the marker
  // moves past it — never queued, never "waiting")
  // B-0ec4: one taken back is accounted for the same way — never handed, not even by `also` (an awaited reply taken back is no reply)
  const recs = news.filter((r) => !takenBackFrom(group, member, r) && (reachesReport(group, member, r) || (typeof also === 'function' && also(r))))
    .sort((a, b) => (a.at - b.at) || String(a.vendorId).localeCompare(String(b.vendorId)));
  if (!recs.length) return null;
  const newest = news.reduce((x, r) => Math.max(x, Number(r.at) || 0), 0);
  const invite = recs.find((r) => r.raw && r.raw.kind === 'invite' && r.raw.member === member) || null;
  const rest = recs.filter((r) => r !== invite);
  for (const form of REPORT_FORMS) {
    const r = buildReport(group, m, recs, invite, rest, Number(budget) || 0, lead, form, log, newest);
    if (r && (r.shown > 0 || !rest.length || form === REPORT_FORMS[REPORT_FORMS.length - 1])) return r;
  }
  return { text: '', upTo: null, count: recs.length, shown: 0, clipped: rest.length, context: !!invite, fits: false, lines: [] };
}
/** The three report forms, fullest first (see reportFor). Byte caps are on
 *  the agent-controlled parts: the group name, the inviter + context line,
 *  the lead line. */
const REPORT_FORMS = Object.freeze([
  Object.freeze({ name: Infinity, ctx: null, lead: Infinity, foot: 'full', pointer: 'full', head: 'full' }),
  Object.freeze({ name: 90, ctx: 90, lead: 80, foot: 'short', pointer: 'full', head: 'full' }),
  Object.freeze({ name: 36, ctx: 56, lead: 48, foot: 'min', pointer: 'short', head: 'short' }),
]);
/** Would lineFor cut this record's text at LINE_MAX? */
const cutAtLine = (r) => !inLines(r) && String((r && r.text) || '').replace(/\s+/g, ' ').trim().length > LINE_MAX;
function buildReport(group, m, recs, invite, rest, budget, lead, form, log, newest = 0) {
  const id = group.id;
  const gname = form.name === Infinity ? piece(group.name) : piece(clipBytes(piece(group.name), form.name));
  const head = form.head === 'full' ? `#### Group "${gname}" (${id}) — ${recs.length} new since your last report` : `#### Group "${gname}" (${id}) — ${recs.length} new`;
  const foot = form.foot === 'full'
    ? `Reply: vibespace-msg send ${id} "..." — your notify mode here is ${m.notify} (vibespace-msg group notify ${id} <next-turn|mention|always|mute>)`
    : form.foot === 'short' ? `Reply: vibespace-msg send ${id} "..." (your notify: ${m.notify})` : `Reply: vibespace-msg send ${id} "..."`;
  const pointer = (n, ts) => (form.pointer === 'full' ? `(${n} earlier message(s) not shown — vibespace-msg read ${id} --before ${ts})` : `(${n} earlier — vibespace-msg read ${id} --before ${ts})`);
  // A LINE CUT SHORT (its LINE_MAX, or the room left for the newest) is
  // POINTED to (r2): the span of cut records, `--before <newest cut + 1>
  // --limit <log records in the span>` — the member's own included, since
  // `read` returns the log as it is. Budgeted up front at its widest.
  const cutPointer = (n, hiAt, cnt) => (form.pointer === 'full'
    ? `(${n} message(s) above cut short — the whole text: vibespace-msg read ${id} --before ${hiAt + 1} --limit ${cnt})`
    : `(${n} cut — vibespace-msg read ${id} --before ${hiAt + 1} --limit ${cnt})`);
  const CUT_RESERVE = bytes(cutPointer(9999, 9999999999999, 9999)) + 1;
  const leadLine = lead ? piece(form.lead === Infinity ? String(lead) : clipBytes(String(lead), form.lead)) : null;   // the engine's lead is its own words today; a caller that names a sender in it is belted like every piece
  let used = bytes(head) + bytes(foot) + 2 + (leadLine ? bytes(leadLine) + 1 : 0);
  // the pointer is budgeted up front (widest form) whenever it COULD appear
  if (rest.length) used += bytes(pointer(rest.length, 9999999999999)) + 1;
  let ctxLine = null;
  if (invite) {
    const by = piece(clipBytes(piece((invite.author && (invite.author.name || invite.author.id)) || 'someone', 200), 60));
    const ctx = piece(String(invite.raw.context || '').trim());
    ctxLine = ctx ? `You were added by ${by} — context: ${ctx.replace(/\s+/g, ' ')}` : `You were added by ${by}.`;
    ctxLine = piece(clipBytes(ctxLine, form.ctx === null ? Math.max(160, Math.floor(budget / 3)) : form.ctx));   // the byte cut can leave an opener dangling — judged again after it
    used += bytes(ctxLine) + 1;
  }
  let cutReserved = false;
  if (rest.some(cutAtLine)) { used += CUT_RESERVE; cutReserved = true; }
  // newest first, the newest always shows (clipped to the room) when there is room for it
  const lines = [];
  const cut = [];
  // WHAT THE AGENT WAS SHOWN, record by record (lane group-report-card): the engine cards each shown message in
  // the conversation that received it — the whole text when its line was whole, the line's own words when it was
  // cut (the card says what the agent saw, never more)
  const shownLines = [];
  let shown = 0;
  for (let i = rest.length - 1; i >= 0; i--) {
    let l = lineFor(rest[i], m.member, group);
    let isCut = cutAtLine(rest[i]);
    let room = budget - used - 1;
    if (bytes(l) > room) {
      if (shown !== 0 || inLines(rest[i])) break;
      if (!cutReserved) { used += CUT_RESERVE; cutReserved = true; room = budget - used - 1; }
      if (room <= 60) break;
      l = piece(clipBytes(l, room));   // a byte cut can leave an opener dangling — the line rule again after it
      isCut = true;
    }
    lines.unshift(l);
    const pre = linePrefix(rest[i], m.member, group);
    shownLines.unshift({ rec: rest[i], cut: isCut, body: isCut ? (l.startsWith(pre) ? l.slice(pre.length) : '') : String(rest[i].text == null ? '' : rest[i].text) });
    if (isCut) cut.push(rest[i]);
    used += bytes(l) + 1;
    shown++;
  }
  let cutLine = null;
  if (cut.length) {
    const lo = Math.min(...cut.map((r) => Number(r.at))), hi = Math.max(...cut.map((r) => Number(r.at)));
    const span = (Array.isArray(log) ? log : []).filter((r) => r && Number(r.at) >= lo && Number(r.at) <= hi).length || cut.length;
    cutLine = cutPointer(cut.length, hi, span);
  }
  const clipped = rest.length - shown;
  const oldestShown = shown ? rest[rest.length - shown].at : (invite ? invite.at : recs[recs.length - 1].at + 1);   // (none of them shown: the newest is among those that are read there)
  const out = [];
  if (leadLine) out.push(leadLine);
  out.push(head);
  if (ctxLine) out.push(ctxLine);
  if (clipped > 0) out.push(pointer(clipped, oldestShown));
  out.push(...lines);
  if (cutLine) out.push(cutLine);
  if (!shown || clipped > 0 || !rest.slice(rest.length - shown).every(inLines)) out.push(foot);   // (a request says itself which commands answer it, and that a message here is none: two of four who played its lead read the foot behind it twice, 主开发 r19989)
  const text = out.join('\n');
  if (bytes(text) > budget) return null;
  return { text, upTo: Math.max(recs[recs.length - 1].at, Number(newest) || 0), count: recs.length, shown, clipped, context: !!invite, fits: true, lines: shownLines };
}

/**
 * WHERE A RECORD STANDS WITH EACH RECIPIENT (lane group-pending, the owner
 * 2026-10-01: a message to a next-turn member was drawn exactly like a
 * delivered one — "你这个最新回复应该还没有实际发出去"). A VIEW of facts the engine
 * already keeps: the record's `at`, each member's marker `reportedUpTo`, its
 * notify mode, the log's leave / kick records. Nothing here is a new fact.
 *
 * One row per RECIPIENT = every member but the author that was a member AT
 * the record's instant (`joinedAt <= rec.at`: reportFor's floor is
 * `joinedAt - 1`, so a record at the join IS in that member's first report);
 * the owner (the observer) is never a row. `DELIVERY_STATES`:
 *   handed  — the marker >= rec.at: the report that carried this record was
 *             handed out at that member's turn start, or the wake that carried
 *             it went out (the engine stamps the marker in both cases and keeps
 *             no receipt — the two are not told apart). THE PIN: reportFor
 *             reads `r.at > marker`, so a marker EQUAL to the record's instant
 *             means the record was in that report ⇒ handed. `at` = the
 *             hand-over CLOCK (`reportedAt`, stamped beside the marker when it
 *             moves — the marker itself holds a RECORD instant); null on a
 *             row stamped before the clock existed.
 *   waiting — the marker < rec.at and the member is not muted: it rides that
 *             member's next report (or a wake, if one comes).
 *   muted   — notify `mute` and not handed: it will never read it in a report
 *             (a `read` on purpose is not tracked).
 *   taken-back — B-0ec4: its sender took this member's copy back before it was
 *             read (`at` = when, `by` = who; `maybe` = its program ended first,
 *             so whether it read it is not known). Judged before every other state.
 *   left    — not a member now (or a member again only after the record), and
 *             the log holds its leave / kick AFTER the record with no invite of
 *             it in between: it was there when the record landed and is gone.
 *             `at` = the leave's instant. A departed member the log does not
 *             witness is no row (nothing proves it was a member then).
 * `log` = the group's records the caller holds (the window's pages, the CLI
 * read's page); every name leaves through the belt (`cleanName`).
 * @returns [{member, name, state, at}] — the members in the group's order, the departed after
 */
function livenessOf(group, cid, liveness = null) {
  let v = null;
  if (typeof liveness === 'function') { try { v = liveness(cid); } catch { v = null; } }
  else if (liveness && typeof liveness === 'object') v = liveness[cid] || null;
  if (v && LIVENESS_STATES.includes(v.state)) return { state: v.state, at: Number.isFinite(v.at) ? v.at : null };
  const m = memberOf(group, cid);
  if (m && m.live === true) return { state: 'running', at: null };   // it runs: whatever else its row holds, it has not ended
  if (m && m.ended && ENDED_WHYS.includes(m.ended.why)) return { state: m.ended.why, at: Number.isFinite(m.ended.at) ? m.ended.at : null };
  if (m && m.live === false) return { state: 'stopped', at: null };
  return { state: 'running', at: null };   // no fact (a stored row, an old view) ⇒ the reading before liveness: waiting
}
function deliveryOf(group, rec, { log = [], liveness = null } = {}) {
  const at = rec && Number(rec.at);
  if (!group || !Array.isArray(group.members) || !Number.isFinite(at)) return [];
  [rec] = recordsNow(group, [rec]);   // B-3a0a: a page drew it (or a caller kept it) before an id in it changed
  const author = (rec.author && rec.author.id) || null;
  const recs = recordsNow(group, Array.isArray(log) ? log : []);
  const nameOf = (m, cid) => (m && m.name ? cleanName(m.name) : '') || nameFromLog(recs, cid) || String(cid).slice(0, 8);
  const out = [];
  const seen = new Set();
  for (let m of group.members) {
    if (!m || !m.member || m.member === author) continue;
    if (hadAlready(m, at)) m = { ...m, reportedUpTo: at };   // B-3a0a: handed to it, though its marker stands before
    if (!(m.member !== OWNER && m.joinedAt <= at)) continue;
    seen.add(m.member);
    const tb = takenBackFrom(group, m.member, rec);   // B-0ec4
    if (tb) { out.push({ member: m.member, name: nameOf(m, m.member), state: 'taken-back', at: tb.at, by: nameOf(memberOf(group, tb.by), tb.by || ''), ...(tb.maybe ? { maybe: true } : {}) }); continue; }
    // law 1 (lane queued-is-not-woke): a record whose wake sits in the addressee's queue is not handed — it waits for the
    // running turn (`queued`), or, handed back, for the next one (`waiting`)
    const q = queuedFor(m, at);
    const handed = !q && Number.isFinite(m.reportedUpTo) && m.reportedUpTo >= at;
    // lane pair-group-fate: a record's state is a fact about its ADDRESSEE — archived / gone ⇒ undeliverable (`at` =
    // when it ended), stopped ⇒ still waiting (a resume delivers it), said by `stopped`
    const lv = handed ? null : lostTo(group, m.member) ? { state: group.closed.why, at: group.closed.at } : livenessOf(group, m.member, liveness);   // (of a closed pair for good, also when it runs again)
    const ended = !!(lv && ENDED_WHYS.includes(lv.state));
    const dropped = !!(q && q.state === 'dropped');   // round 4: its words left before a turn read them — not delivered (send it again)
    const state = handed ? 'handed' : ended ? 'undeliverable' : m.notify === 'mute' ? 'muted' : q && q.state === 'queued' && !(lv && lv.state === 'stopped') ? 'queued' : dropped ? 'undeliverable' : 'waiting';   // a STOPPED addressee is checked before the queue (round 2): «waiting — <name> is stopped»   // a mute member is never woken, so never queued
    // a handed row's `at` = the hand-over CLOCK (`reportedAt`, stamped beside the marker when it moves); a legacy row
    // stamped before the clock existed answers null — the words then say "Read by beta" without a time
    const row = { member: m.member, name: nameOf(m, m.member), state, at: handed && Number.isFinite(m.reportedAt) ? m.reportedAt : ended ? lv.at : null };
    if (ended) row.why = lv.state;
    else if (dropped) { row.why = 'dropped'; row.at = Number.isFinite(q.droppedAt) ? q.droppedAt : null; if (q.maybe) row.maybe = true; }   // `maybe` (r18712): a jump of which nobody can say whether it ran
    if (state === 'queued') { row.at = Number.isFinite(q.at) ? q.at : null; row.since = Number.isFinite(q.since) ? q.since : null; }
    if (state === 'waiting' && lv && lv.state === 'stopped') row.stopped = true;
    const a = handed && Array.isArray(m.asked) ? m.asked.find((x) => x && x.at === at) : null; if (a && (a.aside || a.end)) row.answer = a.aside === 'terminal' ? 'terminal' : a.aside ? 'aside' : a.end;   // row B-5418: the person's line, read and not answered here (src/room-owed.js)
    if (state === 'waiting' && m.start) row.start = m.start;   // row B-5418: what the person wrote there starts it (src/server/room-starts.js)
    out.push(row);
  }
  const departed = departuresAfter(recs, at, author);
  for (const d of departed) {
    if (seen.has(d.member) || d.member === OWNER) continue;
    seen.add(d.member);
    out.push({ member: d.member, name: nameFromLog(recs, d.member) || String(d.member).slice(0, 8), state: 'left', at: d.at });
  }
  return out;
}
/**
 * B-0ec4 — MAY THIS MEMBER'S COPY BE TAKEN BACK, AND HOW: THE ONE PLACE «UNREAD» IS DECIDED. It is `deliveryOf`'s own row (what the page
 * and the CLI word as «read by beta») and the facts a row lacks: what the member read by its own `read` (`saw`), and the stretches
 * (`[from, upTo]`, from < at ≤ upTo) of the reports and wakes composed for it that no turn has confirmed — `onItsWay` = the ones that may
 * still be confirmed (handed over as far as the sender is concerned, never taken back), `wasOut` = the ones nobody confirmed within the
 * bound (its next report hands them again: they wait, and may have been read). A MESSAGE CAN STAND IN MORE THAN ONE COPY: two wakes made at
 * one time are both composed from the marker as it stood, so is an answer that goes out beside a wake. Each is asked: one copy out of reach
 * and the message is not the sender's to take back, whatever the other copy would allow. Asked inside the groups' one serialized write, in
 * the step that marks it. → one of
 *   {do:'mark', maybe?}       no copy left the hub (or its copy was dropped, or went out unconfirmed): the index alone takes it back
 *   {do:'pull', upTo, maybe?} its one copy waits in the member's queue, or came back from it (the frame of the wake up to `upTo`)
 *   {no: <TAKE_BACK_NO>, at, maybe?}  too late, or not this member's to take (`maybe`: taken back before, and nobody could vouch for it then)
 */
const TAKE_BACK_NO = Object.freeze(['not-addressed', 'already', 'read', 'on-its-way', 'jump', 'shares-frame', 'full',
  // …and what only the copy's own road can say (src/server/queued-wakes.js takeBack)
  'started', 'no-remove', 'not-known', 'not-now']);
function takeBackVerdict(group, member, rec, { onItsWay = null, wasOut = null, liveness = null, saw = null, row = deliveryOf(group, rec, { liveness }).find((x) => x.member === member) } = {}) {   // `saw`: read a moment ago, not on its row yet; `row`: the caller's own, already asked
  if (!row) return { no: 'not-addressed' };
  if (row.state === 'taken-back') return { no: 'already', at: row.at, ...(row.maybe ? { maybe: true } : {}) };
  if (row.state === 'handed') return { no: 'read', at: row.at };
  if (sawRecord(memberOf(group, member), Number(rec.at)) || sawRecord({ saw }, Number(rec.at))) return { no: 'read' };   // it read the record itself, before any report
  const at = Number(rec.at), q = queuedFor(memberOf(group, member), at);
  const inOne = (spans) => (Array.isArray(spans) ? spans : []).some(([from, upTo]) => at > from && at <= upTo);
  if (inOne(onItsWay)) return { no: 'on-its-way' };
  const maybe = inOne(wasOut) || row.maybe === true ? { maybe: true } : {};   // (r18753: `row.maybe`: a jump of which nobody can say whether it ran)
  const copies = framesHolding(memberOf(group, member), at);
  if (!copies.length) return { do: 'mark', ...maybe };
  if (copies.length > 1 || copies[0] !== q) return { no: 'shares-frame' };   // a second wake, made while the first was on its way, holds it too — with whatever that one was sent for
  if (q.jump && q.state !== 'restashed') return { no: 'jump' };   // its level acts by its own road: it stops the running turn, it does not wait behind it — one handed back waits like any other
  return { do: 'pull', upTo: Number(q.upTo), ...maybe };
}
/** the frames in a member's queue (or back from it) whose WORDS hold a record: composed from `held` when the marker moved between their
 *  composing and their answer (another wake's), from `from` else — `from` alone says which frame ANSWERS for a record (queuedFor) */
function framesHolding(m, at) {
  const lo = (q) => (Number.isFinite(q.held) ? q.held : Number.isFinite(q.from) ? q.from : -Infinity);
  return (m && Array.isArray(m.queued) ? m.queued : []).filter((q) => q && (q.state === 'queued' || q.state === 'restashed') && at > lo(q) && at <= Number(q.upTo));
}
/** does a frame answer for any record of the stretch (from, upTo]? The marker passed those at the frame's answer: it does not say they were read */
const frameMeets = (m, from, upTo) => (m && Array.isArray(m.queued) ? m.queued : []).some((q) => q && Number(q.upTo) > from && !(Number.isFinite(q.from) && q.from >= upTo));
/** …and a stretch that WAS READ (another report or wake carried it to a turn) while a frame still answers for part of it: kept on the row as
 *  what the member read (`saw`) — one reader, the take-back */
function readBeside(m, from, upTo) {
  if (m && Number.isFinite(from) && frameMeets(m, from, upTo)) m.saw = sawAdd(m, from + 1, upTo);   // a record's instant is a whole number: the first after `from`
}
/** A FRAME GOES WHOLE OR NOT AT ALL: the records one queued wake covers (from < at ≤ upTo) that are not `wanted` and not taken back
 *  already — another's message, a person's, the line that invited this member. Any of them ⇒ the frame stays where it is: pulling it would
 *  cost somebody else their wake. The group's own other lines (a rename, «started a direct conversation») are nobody's wake, and so is a
 *  line the frame never held: one that did not reach a member that reads only what names it (`reach`, its mode when the frame was
 *  written; a row without it is read as holding everything). A line the member may have read by another road (`saw`) stays another's
 *  line: that note may say more than was read, which costs its own sender a take-back and would cost this one its words. Words it holds
 *  a second time (from `held` on) ride the frame that answers for them — but where that one was dropped, this is the only copy left. */
function frameOthers(group, member, upTo, log, wanted) {
  const m = memberOf(group, member);
  const q = m && Array.isArray(m.queued) ? m.queued.find((x) => x && Number(x.upTo) === Number(upTo)) : null;
  if (!q) return null;   // no such frame (it moved since)
  const from = Math.max(Number.isFinite(q.from) ? q.from : -Infinity, Number(m.joinedAt) - 1), lo = Number.isFinite(q.held) ? Math.max(q.held, Number(m.joinedAt) - 1) : from;
  const answers = Object.values(group.awaits || {}).filter((e) => e && e.by === member && Number.isFinite(e.answeredAt));   // an awaited reply hands what stands between the question and it
  const held = (r) => q.reach !== 'mention' || mentionsMember(r, member) || answers.some((e) => Number(r.at) > Number(e.at) && Number(r.at) <= Number(e.answeredAt));
  return (Array.isArray(log) ? log : []).filter((r) => {
    if (!r || !(Number(r.at) > lo && Number(r.at) <= Number(upTo)) || (r.author && r.author.id === member)) return false;
    if (Number(r.at) <= from && (queuedFor(m, Number(r.at)) || {}).state !== 'dropped') return false;
    const kind = (r.raw && r.raw.kind) || 'message';
    if (kind !== 'message') return kind === 'invite' && r.raw.member === member;
    return !wanted.has(r.vendorId) && !takenBackFrom(group, member, r) && held(r);
  });
}
/** WHAT THE MEMBER IT WAS TAKEN BACK FROM READS IN ITS PLACE (agent-facing English, belted): who and when, never the words, never a hole. */
function takenBackText(name, tb) {
  return `[taken back by ${piece(name || 'its sender', 200)}${Number.isFinite(tb && tb.at) ? ` at ${stamp(tb.at)}` : ''}${tb && tb.maybe ? '; you may have read it' : ', before you read it'}]`;
}
/** The take-back as a member that joined AFTER the record reads it: it was never handed the words and is not on the row — its sender took
 *  them back from the ones who were there, so a newcomer's page does not hold them either; nor does the page of whoever leads their team and is not in the group (row B-5418). */
function takenBeforeJoin(group, member, rec) {
  const m = memberOf(group, member), at = Number(rec && rec.at);
  if (member === OWNER || !group.takenBack || !rec || !rec.vendorId || (m && !(Number(m.joinedAt) > at)) || (rec.author && rec.author.id === member)) return null;
  const t = Object.prototype.hasOwnProperty.call(group.takenBack, rec.vendorId) ? group.takenBack[rec.vendorId] : null;
  const first = t && t.of && typeof t.of === 'object' ? Object.values(t.of).map((x) => Number(x && x.at)).filter(Number.isFinite) : [];
  return first.length ? { at: Math.min(...first), by: t.by || null, maybe: false } : null;
}
/** A log record as `member` may read it: its place, time and author stay; one taken back from this member holds that sentence and no
 *  mention, await or block of the words. Everyone else (the sender, the person, a member who had read it) reads the record as it is. */
function recordFor(group, member, rec) {
  const tb = takenBackFrom(group, member, rec) || takenBeforeJoin(group, member, rec);
  if (!tb) return rec;
  const by = memberOf(group, tb.by);
  const name = (by && by.name ? cleanName(by.name) : '') || (rec.author && rec.author.name ? cleanName(rec.author.name) : '') || String(tb.by || '').slice(0, 8);
  return { vendorId: rec.vendorId, at: rec.at, author: rec.author, text: takenBackText(name, tb), mentions: [], raw: { kind: 'message', takenBack: { at: tb.at, by: tb.by } } };
}
/** The members the log shows LEAVING after `at` (their earliest leave / kick past it), each only when no invite of
 *  it lies between `at` and that leave — a member that joined after the record and then left was never a recipient. */
function departuresAfter(recs, at, author) {
  const byMember = new Map();
  for (const r of recs) {
    const k = r && r.raw && r.raw.kind;
    if ((k !== 'leave' && k !== 'kick') || !r.raw.member || r.raw.member === author || !(Number(r.at) > at)) continue;
    const prev = byMember.get(r.raw.member);
    if (!prev || Number(r.at) < prev) byMember.set(r.raw.member, Number(r.at));
  }
  const out = [];
  for (const [member, leftAt] of byMember) {
    const joinedBetween = recs.some((r) => r && r.raw && r.raw.kind === 'invite' && r.raw.member === member && Number(r.at) > at && Number(r.at) < leftAt);
    if (!joinedBetween) out.push({ member, at: leftAt });
  }
  return out.sort((a, b) => a.at - b.at);
}
/** A departed member's name: what it signed its own lines with (through the belt), else nothing. */
function nameFromLog(recs, cid) {
  for (const r of recs) if (r && r.author && r.author.id === cid && r.author.name) return cleanName(r.author.name);
  return '';
}

/**
 * THE AWAIT TABLE (B-eba8 + the symmetric addendum): does this REPLY wake the asker of `rec`? `entry` = the engine's
 * persisted state of that await (`{answeredAt, wokeAt}` — the record itself is append-only). (await × reply.wake):
 *   (no, no)   ⇒ none `next-turn`        (no, yes) ⇒ wake `replier` (the existing --wake decides, as today)
 *   (yes, no)  ⇒ wake ONCE `await`       (yes, yes) ⇒ wake ONCE `both` (never a second billed turn)
 * and an await wakes nothing — by name — when the reply is the asker's own (`own-message`), not the FIRST by another
 * member (`not-first`), past `until` (`expired`), already consumed (`consumed`), handed over by the asker's own turn
 * (`handed`), or the asker is muted / left / not running (`muted` / `left` / `not-running`).
 */
function awaitVerdict(group, rec, reply, { entry = null, liveness = null } = {}) {
  const aw = rec && rec.raw && rec.raw.await;
  const wake = !!(reply && reply.wake);
  if (!aw || !aw.by) return wake ? { wake: true, why: 'replier' } : { wake: false, why: 'next-turn' };
  const by = aw.by;
  const at = Number(reply && reply.at);
  const no = (why) => ({ wake: false, why, by });
  if (reply && reply.author && reply.author.id === by) return no('own-message');
  if (entry && Number.isFinite(entry.wokeAt)) return wake ? { wake: true, why: 'replier', by } : no('consumed');
  if (entry && Number.isFinite(entry.answeredAt)) return wake ? { wake: true, why: 'replier', by } : no('not-first');
  if (!(at <= Number(aw.until))) return wake ? { wake: true, why: 'replier', by } : no('expired');
  const m = memberOf(group, by);
  if (!m) return no('left');
  if (m.notify === 'mute') return no('muted');
  if (Number.isFinite(m.reportedUpTo) && m.reportedUpTo >= at) return no('handed');
  const lv = livenessOf(group, by, liveness);
  if (lv.state !== 'running') return no('not-running');
  return { wake: true, why: wake ? 'both' : 'await', by };
}
/** the causes a paced wake's fall leaves on an awaited record (lane paced-wake-retry, D8): each has its own words — no wake
 *  cap was reached. THE ONE LIST: `owedOutcome` is the only way the engine names a fall (acceptance r3, P9: a hand-kept
 *  list beside the engine's own strings let two new causes read «wake cap reached»), so a cause without a row cannot be written. */
const LIVE_FALLS = Object.freeze(['no-mid-session', 'terminal', 'predates', 'moving']);   // r11718 U2: 'moving' — being moved to another account (held)   // RUNNING, and the lane cannot reach it mid-session: never «not running» (the agy-peer-wake invariant; acceptance r6, P23)
const AWAIT_FELL = Object.freeze(['paced-out', 'mode-changed', 'left', 'may-have-landed', 'not-running', ...LIVE_FALLS, 'not-reachable', 'log-unread', 'archived', 'spend-cap']);   // B-574d: 'log-unread' = the group's messages could not be read, and nothing kept that wake; 'archived' = its group was, while the wake waited
const i18nKey = (s) => s;   // marks a sentence the client says in its own language
/** WHAT A CAUSE MEANS, as the owner reads it: the ONE table (acceptance r6, P23: the words follow the cause, on every road). */
const FALL_WHY = Object.freeze({
  'paced-out': i18nKey('it could not land within its hour'),
  'mode-changed': i18nKey('its notify mode no longer asks for a wake'),
  left: i18nKey('it left the group'),
  'may-have-landed': i18nKey('the wake was on its way and no answer came back'),   // the server stopped in between, or the post got no verdict (主开发 r16356): true of both
  'not-running': i18nKey('its conversation is not running'),
  'no-mid-session': i18nKey('it is running, but takes no message mid-session'),
  terminal: i18nKey('it is running in a terminal, where it takes no message mid-session'),
  predates: i18nKey('it is running, but its process predates live messages — a restart of the session reaches it at once'),
  moving: i18nKey('it is being moved to another account — it receives the message once it runs there'),   // r11718 U2 (L1): held while the move holds its doors
  'not-reachable': i18nKey('it did not reach the agent'),
  'log-unread': i18nKey('the group\'s messages could not be read'),
  archived: i18nKey('its group was archived meanwhile'),
  'spend-cap': i18nKey('the spend ceiling refused the wake'),
});
const fallWhy = (cause) => FALL_WHY[cause] || FALL_WHY['not-reachable'];
/** the causes after which a wake sent again may land (acceptance r8's nit: «send again» to a member who left, muted, is not running, takes no message mid-session or is held by the spend ceiling only meets the same answer) */
const RESEND_HELPS = Object.freeze(['paced-out', 'not-reachable', 'mode-changed']);
function owedOutcome(extra = {}) {
  if (extra.maybeDelivered === true) return 'may-have-landed';
  if (AWAIT_FELL.includes(extra.why)) return extra.why;
  return AWAIT_FELL.includes(extra.kind) ? extra.kind : 'not-reachable';
}
/** Where an awaited record stands for the asker (`read`'s trailing clause, the window's line): `awaiting` / `woke`
 *  (`at` = the wake) / `held` (the reply waits — the asker's wake cap) / `expired`. null when the record awaits nothing. */
function awaitState(rec, entry, now) {
  const aw = rec && rec.raw && rec.raw.await;
  if (!aw) return null;
  if (entry && Number.isFinite(entry.takenAt)) return { state: 'expired', at: entry.takenAt };   // B-0ec4: its message was taken back from everyone — no reply is awaited
  if (entry && Number.isFinite(entry.wokeAt)) return { state: 'woke', at: entry.wokeAt };
  if (entry && Number.isFinite(entry.heldAt)) return { state: 'held', at: entry.heldAt, ...(entry.held === 'paced' ? { paced: true } : entry.held === 'log-late' ? { late: true } : entry.held === 'asked' ? { asked: true } : entry.held === 'account' ? { account: true } : {}), ...(AWAIT_FELL.includes(entry.held) ? { fell: entry.held } : {}) };   // lane paced-wake-retry: `paced` = parked, sent when the window ends · `asked` = parked until it is known which conversation the asker's terminal runs (row B-8656) · `account` = parked until a turn nobody typed can start on the asker's account (B-54e3 c3a)
  if (entry && Number.isFinite(entry.answeredAt)) return { state: 'answered', at: entry.answeredAt };
  return Number(now) > Number(aw.until) ? { state: 'expired', at: aw.until } : { state: 'awaiting', at: aw.until };
}
/** A woken asker's lead (the `[await]` word in the hand-over line). */
function awaitLead(at, why) {
  return `[await] A reply to your message of ${stamp(at)} (${why === 'both' ? 'you asked + they chose' : 'you asked to be woken'})`;
}

module.exports = {
  LIVENESS_STATES, ENDED_WHYS, OWNERS, livenessFrom, AWAIT_MS, closePair, lostTo, endedText, livenessOf, awaitVerdict, awaitState, awaitLead, awaitNote,
  sentInS, pacedWords, pacedReason, LOG_LATE, lateReason, unparkedReason, liftReason, capReason, blockedReason, AWAIT_FELL, LIVE_FALLS, FALL_WHY, fallWhy, RESEND_HELPS, owedOutcome,
  NOTIFY_MODES, DEFAULT_NOTIFY, DELIVERY_STATES, QUEUED_MAX, queuedFor, OWNER, GROUP_ADAPTER_ID, ERROR_CODES, NAME_MAX, CONTEXT_MAX, MEMBER_MAX, REPORT_BUDGET, LINE_MAX,
  WAKE_CONFIRM_ABOVE, WAKE_FLOOR_MS, SENDER_WAKES, SENDER_WINDOW_MS, PACE_SKEW_MS, JUMP_LEVELS,
  newGroupId, pairKey, cleanName, cleanText, isCid, isGroupId, memberOf, memberRow, validateGroup, makeGroup,
  TAKEN_MAX, TAKE_BACK_NO, SAW_MAX, spokenBy, sawRecord, sawAdd, frameMeets, readBeside, takenBackFrom, takenBackOf, takenBackJoin, takeBackVerdict, frameOthers, takenBackText, recordFor,   // B-0ec4: a message its sender took back
  addMember, removeMember, setPerson, personIn, setNotify, rename, archive, mentionsIn, scanAts, atRefusal, codeSpans, foldCase, reachesReport, ofOneTeam, outNow, takerOf, wakeVerdict, namesAlone, wakesPlanned, consentVerdict, reportFor, deliveryOf, reportWords,
  emptyPace, prunePace, paceFuture, paceVerdict, paceGrant, paceRefund, paceGoesOn, WAS_MAX, wasOf, memberNow, hadAlready, recordsNow, memberGoesOn, othersAgain,   // the last seven: row B-3a0a, a conversation goes on under another id
};
