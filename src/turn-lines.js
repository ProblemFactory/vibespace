'use strict';
// PURE — THE TURN LOG'S LINES, THE BOOK FOLDED FROM THEM, AND THE SUMS (design «what was spent», section 1). The one writer is
// src/server/turn-log.js; `data/usage-history/turns-<month>.ndjson`, append-only, kept like the ledger beside it. A line:
//   { t, sid, at, by, of?, h?, w?, label, task, under, pay }   a turn STARTED (a second one of the same `t` says it anew: the last stands)
//   { t, at, end }                                              …and ended: done · refused (a limit, a model's refusal) · cut
//   { t, at, end, seen, left: true }                            …its program went in the middle of it (`cut`); { …, unseen: true }: it ended while no hub stood, nobody saw how (`done`). `at`: when that was known, `seen`: the last
//                                                               moment a hub saw of it. TWO WORDS EVERY READER KNOWS, and a mark beside them: a hub of before reads the same sums. A turn that ran on over a start of the hub is said anew
//   { t, at, joined, w? }                                       words of `joined` (as `by`) went into the turn `t` while it ran. They cost it nothing of its own: the turn is its opener's.
//                                                               A turn that ended before its program read them is followed by one that they opened, and they stand in both
//   { h, t, at }                                                the turn `t` launched the helper `h` (its later requests are that turn's)
//   { was, now, at }                                            the conversation goes on under another id (/clear, a copy at a resume)
//   { hub: 'up' | 'down', at, heard? }                          the hub's own life. `settles` beside an `up`: this hub says what became of a turn that ran as the one before it went
// `by` = { kind, id, name }: what started it, by the name of that time (masked by the writer). A turn that CARRIES ON another one (a helper of
// it ended, a continue behind a limit, a goal's next round) names that turn in `of`, and every sum goes to the first cause.
// WHAT NOBODY SAW IS «unknown», NEVER A GUESS: between a turn's end and the next start; from the last moment a hub saw to the next opening the
// next hub sees (`up`: whatever was open then is nobody's from there on).
// EVERY INSTANT OF A TURN IS THE STAMP OF A RECORD OF ITS OWN PROGRAM, as the ledger's rows are: a clock that is off, or lines that come hours
// late, move both alike. The hub's own lines, and a turn of a program that stamps nothing, carry the hub's clock.
// THE JOIN is by time, as the account's is (usage-history _acctAt): a request belongs to the turn of its conversation that was open at its own
// instant; a helper's, by its launch where the log has it, else by the FIRST request of its file. Frozen: nothing here asks who is in a team now.
const KINDS = Object.freeze(['person', 'member', 'outside', 'job', 'timer', 'key', 'hub', 'terminal', 'unknown', 'helper', 'continue', 'goal']);
const CARRIES = Object.freeze(['helper', 'continue', 'goal']);
const ENDS = Object.freeze(['done', 'refused', 'cut']);
// …and why nobody is known to have started what a request belongs to: before the log began · a gap nobody saw · a turn that was seen, and nothing
// said who began it · a conversation VibeSpace never ran (a program started in a shell)
const NOT_KNOWN = Object.freeze(['before', 'gap', 'unsaid', 'elsewhere']);
const NAME_MAX = 80, ID_MAX = 200, WHY_MAX = 40;
const GOAL = 'goal';         // `w` of the turn a goal began with: the person set it (the goal's later rounds are of the kind `goal`)
const END_GRACE_MS = 2000;   // a last record's stamp may stand a moment behind the end the hub saw
const DAY_MS = 86400e3;
const str = (v, max) => (typeof v === 'string' && v ? v.slice(0, max) : null);

/** who or what started a turn, bounded and of the closed kinds; anything else is «unknown» */
function starter(b) {
  const x = b && typeof b === 'object' ? b : {};
  return KINDS.includes(x.kind) ? { kind: x.kind, id: str(x.id, ID_MAX), name: str(x.name, NAME_MAX) } : { kind: 'unknown', id: null, name: null };
}
/** …and as a sender is kept with words that wait: one more kind, `agent`, another conversation; whether it is a `member` is found as its frame goes.
 *  The name stands WHOLE: the log masks a name before it cuts it, and a key that was cut is no longer known for one */
function sender(b) { const x = b && b.kind === 'agent' ? { kind: 'agent', id: str(b.id, ID_MAX) } : starter(b); return x.kind === 'unknown' ? x : { ...x, name: str(b.name, Infinity) }; }
/** the place of a turn: its label, its task, the keys of the book of decisions it runs under, the key of the right that pays */
const placeOf = (p) => { const x = p || {}; return { label: x.label || null, task: x.task || null, under: x.under || null, pay: x.pay || null }; };
function startLine({ t, sid, at, by, of = null, h = null, w = null, place = null }) {
  return { t, sid, at, by: starter(by), ...(of ? { of } : {}), ...(h ? { h: String(h).slice(0, ID_MAX) } : {}), ...(w ? { w: String(w).slice(0, WHY_MAX) } : {}), ...placeOf(place) };
}
const endLine = ({ t, at, end, seen = null, left = false, unseen = false }) => ({ t, at, end: ENDS.includes(end) ? end : 'cut', ...(seen !== null ? { seen } : {}), ...(left ? { left: true } : unseen ? { unseen: true } : {}) });
const joinedLine = ({ t, at, by, w = null }) => ({ t, at, joined: starter(by), ...(w ? { w: String(w).slice(0, WHY_MAX) } : {}) });
const helperLine = ({ h, t, at }) => ({ h: String(h).slice(0, ID_MAX), t, at });
const movedLine = ({ was, now, at }) => ({ was, now, at });
const hubLine = (hub, at, { settles = false } = {}) => ({ hub, at, ...(settles ? { settles: 1 } : {}), ...(hub === 'up' ? { heard: 1 } : {}) });   // `heard`: this one keeps how far each chat was heard (server/heard-marks.js): one that says nothing of it does not
/** the month file of an instant (UTC, as the ledger's) and the months from one instant to another */
const monthOf = (ts) => { const d = new Date(ts); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
const fileOf = (month) => `turns-${month}.ndjson`;
const FILE_RE = /^turns-(\d{4}-\d{2})\.ndjson$/;

/** WHAT A TURN'S OPENER IS, from a kept fact of the conversation's program and what the send doors noted (src/server/turn-log.js). `v` = the
 *  opener as src/message-manager.js turnOpenerOf reads it ({ by, name?, kind?, task? }), `sent` = the noted send it was matched to, `goal` = a
 *  goal runs in that conversation, `last` = there is a turn before it → { kind, id, name, w? }. The program's record says the KIND, the door says WHO */
const TIMER_RE = /cron|sched|timer|wake|loop|remind/i;
function openerIs(v, { sent = null, goal = false } = {}) {
  const by = v && v.by, s = sent && sent.by ? sent : null, named = v && v.name ? String(v.name) : null;
  if (by === 'person') return { kind: 'person', id: null, name: null };
  if (by === 'task') return { kind: 'helper', id: null, name: null };
  if (s) return { ...starter(s.by), ...(s.w ? { w: s.w } : {}) };
  if (by === 'peer' || by === 'group') return { kind: 'outside', id: null, name: named };
  if (by === 'notification') return /^Background Work · /.test(named || '') ? { kind: 'job', id: null, name: named.slice('Background Work · '.length) } : { kind: 'hub', id: null, name: named };
  if (by === 'server') return v.kind === 'human' ? { kind: 'person', id: null, name: null } : TIMER_RE.test(v.kind || '') ? { kind: 'timer', id: null, name: null } : { kind: 'hub', id: null, name: null, ...(v.kind ? { w: v.kind } : {}) };
  if (by === 'terminal') return { kind: 'terminal', id: null, name: null };
  return goal ? { kind: 'goal', id: null, name: null } : { kind: 'unknown', id: null, name: null };
}

/** A COMMAND'S OWN RECORD of the Claude CLI (`<command-name>/x</command-name>`, its message and its arguments in either order), or its words as they were
 *  typed (nobody stamps a message that begins with a slash, a path neither) → { name, args } or null */
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
function commandIn(text) {
  const t = String(text || ''), raw = /^\s*\/(\S+)([\s\S]*)$/.exec(t); if (raw) return { name: raw[1], args: norm(raw[2]) };
  if (!/^\s*<command-(?:name|message)>/.test(t)) return null;
  const name = /<command-name>\s*\/?([^<\s][^<]*?)\s*<\/command-name>/.exec(t), args = /<command-args>([\s\S]*?)<\/command-args>/.exec(t);
  return name ? { name: name[1], args: norm(args && args[1]) } : null;
}
/** …and is that the noted send whose words begin with `head` (`whole`: they are all of them)? → 2 the same words · 1 the same command (a plugin's is
 *  recorded under its long name) · 0 */
function sameCommand(cmd, head, whole = true) {
  const m = /^\/(\S+)\s*(.*)$/s.exec(String(head || '')); if (!m || !(cmd.name === m[1] || cmd.name.endsWith(':' + m[1]))) return 0;
  return (whole ? cmd.args === m[2].trim() : cmd.args.startsWith(m[2].trim())) ? 2 : 1;
}

/** WHO A DELIVERY IS FROM, as the ladder's doors know it (src/server/conversation-deliver.js): what its producer says of it (`starter`), else the actor it
 *  is sent as (`by`, «agent:<id>»), else what its reason says: a press is the person's, a message of a connected channel is from outside, the rest is VibeSpace's own */
function starterOfSend({ starter: said = null, by = null, reason = null, attended = false, fromName = null, channel = null } = {}) {
  if (said && said.kind) return said;
  const m = /^(agent|job|human):(.+)$/.exec(String(by || ''));
  if (m) return m[1] === 'human' ? { kind: 'person' } : { kind: m[1], id: m[2], name: fromName };
  if (attended) return { kind: 'person' };
  if (reason === 'job-notification') return { kind: 'job', id: null, name: fromName ? String(fromName).replace(/^Background Work · /, '') : null };
  if (reason === 'channel-message') return { kind: 'outside', id: channel && channel.convId ? `channel:${channel.adapterId || ''}/${channel.convId}` : null, name: fromName };
  return { kind: 'hub', id: null, name: null };
}

/** THE BOOK: the lines folded. `take(line)` each line in the file's order; then `turnAt` / `placeAt` answer. */
class Book {
  constructor() {
    this.turns = new Map();     // t → the turn { t, sid, at, by, of, h, w, label, task, under, pay, till, end }
    this.bySid = new Map();     // sid → its turns, by their start
    this.helpers = new Map();   // a helper's id → the turn that launched it
    this.nowIs = new Map();     // an earlier id → what it went on under, and until when: [{ n, at, now }], `n` in the order of the log
    this.moves = 0;
    this.roots = new Map();     // a turn that carries on → its first cause, once it was asked for (a chain is walked once, not once a request)
    this.gaps = [];             // { from, to }: no hub ran (or the last thing one saw)
    this.born = Infinity; this.seen = -Infinity; this._sorted = false;
  }
  take(l) {
    if (!l || typeof l !== 'object') return;
    const at = Number(l.at); if (!Number.isFinite(at)) return;
    if (at < this.born) this.born = at;
    if (this.roots.size) this.roots.clear();
    if (l.hub) { if (l.hub === 'up' && Number.isFinite(this.seen)) this.gaps.push({ from: Math.min(this.seen, at), to: at }); }
    else if (l.was && l.now) { const k = String(l.was); if (l.was !== l.now) { if (!this.nowIs.has(k)) this.nowIs.set(k, []); this.nowIs.get(k).push({ n: ++this.moves, at, now: String(l.now) }); } }
    else if (l.h && l.t && !l.sid) this.helpers.set(String(l.h), String(l.t));
    else if (l.t && l.joined) { const x = this.turns.get(l.t); if (x) (x.joined = x.joined || []).push({ at, by: starter(l.joined), w: l.w || null }); }
    else if (l.t && l.end) { const x = this.turns.get(l.t); if (x) { x.till = Math.max(x.at, at); x.end = ENDS.includes(l.end) ? l.end : 'cut'; if (Number.isFinite(l.seen)) x.seen = Math.max(x.at, l.seen); this._sorted = false; } }
    else if (l.t && l.sid) {
      const had = this.turns.get(l.t), x = { t: String(l.t), sid: String(l.sid), at, by: starter(l.by), of: l.of || null, h: l.h || null, w: l.w || null, ...placeOf(l), till: had ? had.till : null, end: had ? had.end : null };
      if (had) Object.assign(had, x); else { this.turns.set(x.t, x); if (!this.bySid.has(x.sid)) this.bySid.set(x.sid, []); this.bySid.get(x.sid).push(x); }
      this._sorted = false;
    }
    if (at > this.seen) this.seen = at;
  }
  _sort() { if (this._sorted) return; for (const l of this.bySid.values()) { l.sort((a, b) => a.at - b.at); l.forEach((x, i) => { x.i = i; x.row = x.end === 'refused' ? (i > 0 && l[i - 1].row) || x : null; }); } this._sorted = true; }
  /** THE IDS THAT CHANGED BEFORE THIS LOG BEGAN, by the list that the Task Groups keep of them: [{ was, now, at }], the earliest first. From its beginning on the log has each of them itself, so those of the list are left out */
  older(moves) {
    const l = (moves || []).filter((m) => m.at < this.born), had = new Map();
    l.forEach((m, i) => had.set(m.was, [...(had.get(m.was) || []), { n: i - l.length, at: m.at, now: m.now }]));   // (in front of the log's own, which count from 1)
    for (const [was, its] of had) this.nowIs.set(was, [...its, ...(this.nowIs.get(was) || [])]);
  }
  /** the conversation that what `sid` did at `at` belongs to now: a cleared one goes on under a new id with all it did until then. Taken up again
   *  later, it is a conversation of its own */
  memberOf(sid, at = -Infinity) {
    let s = String(sid), last = -Infinity, m;
    while ((m = (this.nowIs.get(s) || []).find((x) => x.n > last && x.at >= at))) { s = m.now; last = m.n; }   // (each step a later line of the log: a way back ends)
    return s;
  }
  /** the turn of `sid` that was open at `ts`, or null */
  turnAt(sid, ts) {
    this._sort();
    const l = this.bySid.get(String(sid)); if (!l || !l.length) return null;
    let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m].at <= ts) lo = m + 1; else hi = m; }
    const x = l[lo - 1]; if (!x) return null;
    if (x.till !== null && ts > x.till + END_GRACE_MS) return null;
    for (const g of this.gaps) if (ts > g.from && x.at <= g.from && (x.till === null || x.till > g.from)) return null;   // open as a hub went: nobody's from the last moment it saw
    return x;
  }
  /** the turn before `x` in its conversation */
  before(x) { this._sort(); return x.i > 0 ? this.bySid.get(x.sid)[x.i - 1] : null; }
  /** the turn `x` carries on (named by its writer, found by its helper, or the one before it), null: none, or not known */
  carried(x) {
    if (!CARRIES.includes(x.by.kind)) return null;
    const t = x.of || (x.h ? this.helpers.get(String(x.h)) : null), stopped = (y) => { this._sort(); return (x.by.kind === 'continue' && y && y.row) || y; };   // (a continue takes up the piece that the limit stopped: of a row of refused turns the first)
    if (t) return stopped(this.turns.get(t) || null);
    if (x.by.kind === 'helper') return null;
    const p = this.before(x);   // (a round of a goal goes on from the goal's own turn before it, never from whoever wrote in between)
    return x.by.kind === 'goal' && p && p.by.kind !== 'goal' && p.w !== GOAL ? null : stopped(p);
  }
  /** the first cause of a turn: { root, limit } — `limit`: somewhere on the way it went on behind a limit. A chain that ends at a turn nobody knows ends as unknown */
  rootOf(x) {
    const way = new Set(); let r = x, got = this.roots.get(x);
    while (!got) {
      if (!CARRIES.includes(r.by.kind)) got = { root: r, limit: false };
      else if (way.has(r)) got = { root: null, limit: false };   // (a circle has no first cause)
      else { way.add(r); r = this.carried(r); got = r ? this.roots.get(r) : { root: null, limit: false }; }
    }
    for (const y of [...way].reverse()) this.roots.set(y, got = { root: got.root, limit: got.limit || y.by.kind === 'continue' });
    return got;
  }
  /** the instant a helper's file began, for the ones the log saw no launch of: `first` = Map «sid agent» → ts */
  turnOf(row, first = null) {
    const ts = Number(row.ts) || 0;
    if (row.agent) {
      const id = String(row.agent).replace(/^agent-/, ''), t = this.helpers.get(id);
      if (t && this.turns.has(t)) return this.turns.get(t);
      const f = first && first.get(agentKey(row));
      return this.turnAt(row.sid, f === undefined || f === null ? ts : f);
    }
    return this.turnAt(row.sid, ts);
  }
  /** has the log ever seen this conversation? */
  knows(sid) { return this.bySid.has(String(sid)); }
}
/** WHAT THE HUBS BEFORE THIS ONE LEFT, read from the log's end upwards: `take(line)` each line as it stands in the file, the newest first → false: far enough back. `life`: what this hub's own turns begin with, `bornAt`: when it began, `since`: no further back.
 *  `answer()` → { open: a conversation's id → the line of its newest turn, where that has no end and THE LAST HUB saw it run; settles: did that hub say itself what it found (one of before did not: a turn it left open may have ended in its sight);
 *  seen: the last moment it saw; left: a conversation's id → its turns that were left open, [{ at, till, next: when its next one began }], the oldest first }. A line whose turn is known is not parsed: a hundred thousand turns are read in a sixth of a second */
function lookBack({ life, bornAt, since }) {
  const ended = new Map(), open = new Map(), newest = new Map(), left = new Map(); let hub = null, seen = 0, old = 0; const AT = /,"at":(\d+)/;
  const take = (s) => {
    const at = Number((AT.exec(s) || [])[1]); if (!Number.isFinite(at)) return true;
    if (at < since) return ++old < 200; old = 0;   // (a program's own stamps may be some hours old: one such line is not the end)
    if (s.startsWith('{"hub"')) { if (!hub && at !== bornAt && s.includes('"up"')) hub = { at, settles: s.includes('"settles"') }; else if (!hub && at !== bornAt) seen = Math.max(seen, at); return true; }
    const t = s.startsWith('{"t":"') ? s.slice(6, s.indexOf('"', 6)) : null; if (!t || t.startsWith(`${life}-`)) return true;
    if (!hub) seen = Math.max(seen, at);
    if (!s.startsWith(',"sid":"', 7 + t.length)) { if (!ended.has(t) && s.includes(',"end":"')) ended.set(t, s.includes('"left":true') ? at : null); return true; }
    const sid = s.slice(15 + t.length, s.indexOf('"', 15 + t.length)), till = ended.get(t), next = newest.get(sid); if (next && next.t === t) return true;   // (said anew, or with its opener)
    let l = null; if (till || (!next && !hub && !ended.has(t))) try { l = JSON.parse(s); } catch { return true; }   // (a torn line is no line)
    if (l && l.by && l.by.kind !== 'terminal') { if (till) left.set(sid, [{ at, till, ...(next ? { next: next.at } : {}) }, ...(left.get(sid) || [])]); else open.set(sid, l); }
    newest.set(sid, { t, at }); return true;
  };
  return { take, answer: () => ({ open, left, seen, settles: !!hub && hub.settles }) };
}
const agentKey = (row) => `${row.sid}\n${row.agent}`;

/** WHERE ONE REQUEST GOES → { turn, by, limit, why, label, task, under, pay }: `by` its first cause; `why` for one that is not known */
function placeRow(book, row, first = null) {
  const turn = book.turnOf(row, first);
  if (!turn) {
    // a terminal's request says so itself: typed or woken there, never told apart (its hooks may not have reached the hub)
    if (row.mode === 'terminal') return { turn: null, by: { kind: 'terminal', id: null, name: null }, limit: false, why: null, label: null, task: null, under: null, pay: null };
    const why = !((Number(row.ts) || 0) >= book.born) ? 'before' : !row.mode && !book.knows(row.sid) ? 'elsewhere' : 'gap';   // (`mode`: the ledger's word that VibeSpace ran it)
    return { turn: null, by: { kind: 'unknown', id: null, name: null }, limit: false, why, label: null, task: null, under: null, pay: null };
  }
  const { root, limit } = book.rootOf(turn), by = root ? root.by : { kind: 'unknown', id: null, name: null }, own = (k) => turn[k] || (root && root[k]) || null;
  return { turn, by, limit, why: by.kind !== 'unknown' ? null : root && root.w === 'attach' ? 'gap' : 'unsaid', label: own('label'), task: own('task'), under: own('under'), pay: own('pay') };
}

const TOKENS = ['i', 'o', 'cw5', 'cw1', 'cr'];
const bucket = () => ({ requests: 0, i: 0, o: 0, cw5: 0, cw1: 0, cr: 0, tokens: 0, usd: 0, unpriced: { requests: 0, tokens: 0 }, turns: 0, _t: new Set() });
function addTo(b, row, usd, turn) {
  let tok = 0; b.requests++;
  for (const k of TOKENS) { const n = Number(row[k]) || 0; b[k] += n; tok += n; }
  b.tokens += tok;
  if (usd === null) { b.unpriced.requests++; b.unpriced.tokens += tok; } else b.usd += usd;   // a price nobody knows is counted apart, never as $0
  if (turn) b._t.add(turn.t);
}
const closeOf = ({ _t, ...b }) => ({ ...b, turns: _t.size });
const idOf = (x) => (x && typeof x === 'object' ? x.id || null : x || null), nameOf = (x) => (x && typeof x === 'object' ? x.name || null : null);
/** THE CUTS a sum is made by: a request → its key, and the words of that key as they stood (null: nothing to say) */
const CUTS = Object.freeze({
  member: (row, p, book) => ({ key: book.memberOf(row.sid, p.turn ? p.turn.at : Number(row.ts) || 0), name: null }),   // (a helper's late request is its turn's)
  label: (row, p) => ({ key: idOf(p.label), name: nameOf(p.label) }),
  task: (row, p) => ({ key: idOf(p.task), name: nameOf(p.task) }),
  account: (row) => ({ key: row.acct || null, name: row.aname || null, pool: row.pool || null }),
  model: (row) => ({ key: row.model || null, name: null }),
  starter: (row, p) => ({ key: p.by.kind === 'unknown' ? `unknown:${p.why}` : p.by.id ? `${p.by.kind}:${p.by.id}` : p.by.kind, name: p.by.name, kind: p.by.kind, id: p.by.id, ...(p.why ? { why: p.why } : {}) }),
  kind: (row, p) => ({ key: p.by.kind, name: null }),
  pay: (row, p) => ({ key: idOf(p.pay), name: null }),
  day: (row, p, book, zoneMin) => ({ key: new Date((Number(row.ts) || 0) + zoneMin * 60e3).toISOString().slice(0, 10), name: null }),   // (a day of whoever reads it, by how far their clock is east of UTC now)
  turn: (row, p) => ({ key: p.turn ? p.turn.t : null, name: null, ...(p.turn ? { sid: p.turn.sid, at: p.turn.at, till: p.turn.seen || p.turn.till, end: p.turn.end, by: p.turn.by, first: p.by, of: p.turn.of, w: p.turn.w, task: p.task, label: p.label, ...(p.turn.joined ? { joined: p.turn.joined } : {}) } : {}) }),
});
/** THE SUMS. `take(row)` a request (in the order of time), `answer()` → { total, afterLimit, notKnown: { before, gap, unsaid, elsewhere }, by: { <cut>: [row…] } }.
 *  `zoneMin`: how far east of UTC the clock is whose days are meant. `price(row)` → its list price, or null where nobody knows one. `only(row, place)` → does it count at all? */
function sums(book, { by = ['starter'], price = () => null, only = null, first = null, zoneMin = 0 } = {}) {
  const cuts = by.filter((c) => Object.prototype.hasOwnProperty.call(CUTS, c)), total = bucket(), afterLimit = bucket(), notKnown = Object.fromEntries(NOT_KNOWN.map((k) => [k, bucket()])), rows = Object.fromEntries(cuts.map((c) => [c, new Map()]));
  const firsts = first || new Map();
  return {
    first: firsts,
    take(row) {
      if (row.agent) { const k = agentKey(row); if (!firsts.has(k)) firsts.set(k, Number(row.ts) || 0); }
      const p = placeRow(book, row, firsts);
      if (only && !only(row, p, book)) return;
      const usd = price(row);
      addTo(total, row, usd, p.turn);
      if (p.limit) addTo(afterLimit, row, usd, p.turn);
      if (p.why) addTo(notKnown[p.why], row, usd, p.turn);
      for (const c of cuts) {
        const { key, ...words } = CUTS[c](row, p, book, zoneMin), k = key === null ? '' : key, m = rows[c];
        let r = m.get(k); if (!r) m.set(k, r = { key, words, b: bucket() });
        else for (const [w, v] of Object.entries(words)) if (v && !r.words[w]) r.words[w] = v;
        addTo(r.b, row, usd, p.turn);
      }
    },
    answer() {
      const out = {};
      for (const c of cuts) out[c] = [...rows[c].values()].map((r) => ({ key: r.key, ...r.words, ...closeOf(r.b) })).sort(c === 'day' || c === 'turn' ? (a, b) => (c === 'day' ? (String(a.key) < String(b.key) ? -1 : 1) : (a.at || 0) - (b.at || 0)) : (a, b) => b.usd - a.usd || b.tokens - a.tokens || (String(a.key) < String(b.key) ? -1 : 1));
      return { total: closeOf(total), afterLimit: closeOf(afterLimit), notKnown: Object.fromEntries(NOT_KNOWN.map((k) => [k, closeOf(notKnown[k])])), by: out };
    },
  };
}

module.exports = { KINDS, CARRIES, ENDS, NOT_KNOWN, NAME_MAX, ID_MAX, END_GRACE_MS, DAY_MS, TOKENS, GOAL, sender, commandIn, sameCommand, CUTS: Object.freeze(Object.keys(CUTS)), FILE_RE, lookBack, starter, placeOf, startLine, endLine, joinedLine, helperLine, movedLine, hubLine, monthOf, fileOf, openerIs, starterOfSend, Book, agentKey, placeRow, sums };
