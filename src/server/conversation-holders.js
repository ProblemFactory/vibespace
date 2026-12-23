'use strict';
// THE CONVERSATION's HOLDER RECORD (row B-4373 step two, the memo's unit 7; 主开发 r10991 slice 1a — «the move a person presses»):
// WHICH ACCOUNT HOLDS an account-bound conversation's own files once the hub has MOVED them, and the move in flight. ONE store of the
// hub, keyed by the harness and the conversation's OWN id:
//   data/conversation-holders.json = { v: 1, rows: { '<harness>:<conversation id>': {
//     holder,            // the account whose root holds the files now (the product's own account id)
//     from, to,          // the move's two accounts (the direction)
//     state,             // 'moving' (written BEFORE the first rename) | 'held' (landed on `to`, or back on `from`)
//     wrapper, cli,      // the identities proved gone at the press ({ pid, start, boot } | null), read again by FINISH
//     at, landedAt,      // the press's time; the landing's (null while moving, or when it went back)
//     said,              // the one sentence the row says (why it went back, a refusal of FINISH) | null
//     set                // 主开发 r11244 A: WHAT THE LAST LANDING CARRIED — the ids of its sub-agents the move took with it (the
//                        // conversation's own id left out; ≤ SET_MAX; [] = it carried none), written by land INSIDE its one write;
//                        // a move that begins or goes back keeps it as it stood; absent = no landing of this hub recorded one
//     checked            // r11328 1: THE MEMBERS THE CHECK FOUND for the move in flight (ids, ≤ SET_MAX), written by beginMove inside
//                        // its one write and dropped by land and back — the seam and settle read them with `set`
//     pool               // B-4373 THE MOVE A HUB STOP CUT (主开发 r14074 (B) / r14145): written ONLY by the POOL's own move, in
//                        // beginMove's one write — { restartOn, sid, pid, until, noted, at }: the account it restarts on, the session
//                        // it ended, the pool, the wall's reset it left (r14190 (B) 1: the start remembers the account it left until
//                        // then, as the uncut move does), whether the spend guard noted it, when the move began. land and back keep it; the
//                        // engine marks `noted` after its note and CLEARS it once its line is kept and its tell sent — a field
//                        // still standing at the hub's start is a move a stop cut (src/server/usage-pool-engine.js resumeCutMoves)
//     owed               // B-4373 THE POOL's MOVE LINE SURVIVES A HUB STOP (主开发 r14373): the line a move owes the conversation's next
//                        // start — { line, pid, move, fromSid }: WHICH of the pool's two sentences (a code word, never words), the pool
//                        // (its id), the move it belongs to (the row's own `at`) and the session the move ended; the names are read at
//                        // the line's saying from the row's own from / to (ids, law (5)). Written by oweLine after a landing or a move
//                        // held back; cleared by lineFed once said. A later move's beginMove builds a new row: an unsaid line of an
//                        // earlier move goes with it (the newest move's line only)
//     fed                // …and the instant of the move whose line was said (lineFed): a later owing of THAT move says nothing again
//   } },
//   quiet: { "<harness>:<uuid>": {   // r14602 THE DENY HOLDS ACROSS A HUB STOP — a TABLE BESIDE the rows, never a row (a conversation that
//                        // never moved has no row, and a row names a holder: resumes route by it): a person's Deny of the pool's move card
//     account, scope,    // the account it sat on (a code word) and the wall's scope (its limit id) — the quiet holds for those alone
//     until, at          // the until the memory form uses (a reading already held), and when it was kept (r14607 (1): no mode —
//                        // the pool's setting changed elsewhere never ends a person's Deny)
//   } } }   (written by keepQuiet / endQuiet; read by keptQuiet; every row write carries the table as it stands)
// Its laws (memo unit 7, r10991):
//   (1) ONE writer: this module, through the hub's store writer (off the loop, a temp and a rename, owe 'conversation-holders.write');
//   (2) THE 'moving' ROW IS ON DISK, its identities and its direction in it, BEFORE THE FIRST MOVE: beginMove answers only once the
//       writer says the bytes are durable (false ⇒ the move does not start, said);
//   (3) a store that cannot be read HOLDS (src/store-hold.js): rowOf throws the hold's refusal by name (store_unread) — never read as
//       empty; a resume or a move of a conversation is then refused by name, never a default;
//   (4) THE ROW WINS over the vendor's index for the account that holds a conversation: after a move the OLD root's index still
//       lists it (the vendor's index is never written);
//   (5) a row names accounts by the product's own ids, never a display name.
const path = require('path');
const SH = require('../store-hold.js');

const KEY_RE = /^[a-z][a-z0-9-]{0,39}:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;   // a conversation id is a UUID
const ACCT_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/;
const STATES = new Set(['moving', 'held']);
const valid = (v) => !!v && typeof v === 'object' && v.v === 1 && !!v.rows && typeof v.rows === 'object' && !Array.isArray(v.rows);
const empty = () => ({ v: 1, rows: {} });
const idOf = (x) => (x && Number.isInteger(x.pid) && x.pid > 0 ? { pid: x.pid, start: String(x.start || ''), boot: String(x.boot || '') } : null);
const clip = (s, n = 200) => (s == null ? null : String(s).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n));
// r11244 A: the landing's set — ids only, each a conversation id, once, never the conversation's own; MORE than SET_MAX is not a set
// this record keeps (the child refuses that many before any act — too-many-children), so it is kept as NONE and said, never cut short
const SET_MAX = 200;
const CONV_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** B-4373 the move a stop cut: the pool's field as the row keeps it → { restartOn, sid, pid, until, noted, at } and, when the ledger let it go under one, `hold` (B-574d) | null (a malformed one reads as none) */
const poolOf = (p) => (p && typeof p === 'object' && ACCT_RE.test(String(p.restartOn || '')) ? {
  restartOn: String(p.restartOn), sid: p.sid ? clip(p.sid, 80) : null, pid: p.pid ? clip(p.pid, 80) : null, until: Number(p.until) || null, noted: p.noted === true, at: Number(p.at) || null,
  ...(p.hold ? { hold: clip(p.hold, 80) } : {}),
} : null);
/** r14373: the line a move owes, as the row keeps it → { line, pid, move, fromSid } | null (a malformed one reads as none) */
const OWED_LINES = new Set(['moved', 'cut-back']);   // the pool's two sentences, by code word (usage-pool-engine.js says which)
const owedOf = (o) => (o && typeof o === 'object' && OWED_LINES.has(String(o.line || '')) && Number.isFinite(Number(o.move)) && Number(o.move) > 0 ? {
  line: String(o.line), pid: o.pid ? clip(o.pid, 80) : null, move: Number(o.move), fromSid: o.fromSid ? clip(o.fromSid, 80) : null,
} : null);
/** r14602 THE DENY HOLDS ACROSS A HUB STOP: a kept quiet as the record keeps it → { account, scope, until, at } | null — an until
 *  that cannot be read (absent, not a positive number) or an account that is not a code word is NO quiet (the card is asked) */
const QUIET_MAX = 500;
const quietOf = (q) => (q && typeof q === 'object' && ACCT_RE.test(String(q.account || '')) && Number.isFinite(Number(q.until)) && Number(q.until) > 0 ? {
  account: String(q.account), scope: q.scope ? clip(q.scope, 80) : null, until: Number(q.until), at: Number(q.at) || null,
} : null);
/** r14607 (5): the bound's order — an entry whose until has passed (or cannot be read) goes before one still standing, then the oldest */
const quietGoesFirst = (now) => ([, a], [, b]) => ((Number(b && b.until) > now ? 0 : 1) - (Number(a && a.until) > now ? 0 : 1)) || ((Number(a && a.at) || 0) - (Number(b && b.at) || 0));
const setOf = (list, own) => {
  if (!Array.isArray(list)) return null;
  const out = [], got = new Set();
  for (const x of list) { const id = String(x || '').toLowerCase(); if (CONV_RE.test(id) && id !== own && !got.has(id)) { got.add(id); out.push(id); } }   // r11328 6: linear
  return out.length > SET_MAX ? null : out;
};

function create({ dataDir, writer, log = console, durable = null, quietMax = QUIET_MAX } = {}) {   // writer: omitted ⇒ the hub's store writer; null ⇒ at the call (a suite)
  if (!dataDir) throw new Error('conversation-holders: dataDir is required');
  const file = path.join(dataDir, 'conversation-holders.json');
  const W = writer === undefined ? (() => require('../store-writer.js').storeWriter()) : writer;
  let cache = null, startRead = false;
  const hold = SH.create({
    file, valid, log, writer: W,
    onLift: (v) => { cache = valid(v) ? v : empty(); try { log.log('[conversation-holders] the holder record is read again (its hold lifted)'); } catch { } },
    onSaid: (h) => { try { log.warn(`[conversation-holders] ${h.file} still cannot be read (${h.kind}${h.code ? `, ${h.code}` : ''}) — the record is HELD: no conversation is moved and none it names is resumed until it reads; nothing is written over it`); } catch { } },
  });
  const keyOf = (harness, conv) => { const k = `${String(harness || '')}:${String(conv || '').toLowerCase()}`; return KEY_RE.test(k) ? k : null; };
  function doc() {
    if (cache) return cache;
    if (!startRead) { hold.readAtStart(); startRead = true; }
    const v = hold.answer();
    hold.takeText();
    cache = v === undefined ? empty() : v;   // NOT THERE: nothing moved yet (the file is born by the first move)
    return cache;
  }
  function write(next) {
    hold.owe(next, { name: 'conversation-holders.write', bytes: (v) => JSON.stringify(v) });
    cache = next;
  }
  /** law 2: the bytes owed now are on disk → true | false (the writer said not durable); a suite's writer null wrote at the call */
  function onDisk() {
    if (typeof durable === 'function') return Promise.resolve(durable(file));
    if (W === null) return Promise.resolve(true);
    try { return require('../store-writer.js').storeWriter().durable(file); } catch { return Promise.resolve(false); }
  }
  const rowView = (k, e) => (e && STATES.has(e.state) && ACCT_RE.test(String(e.holder || '')) ? {
    key: k, holder: String(e.holder), from: e.from ? String(e.from) : null, to: e.to ? String(e.to) : null, state: e.state,
    wrapper: idOf(e.wrapper), cli: idOf(e.cli), at: Number(e.at) || null, landedAt: Number(e.landedAt) || null, said: e.said ? String(e.said) : null,
    set: setOf(e.set, k.slice(k.indexOf(':') + 1)),   // r11244 A: what the last landing carried (null: none recorded)
    checked: e.state === 'moving' ? setOf(e.checked, k.slice(k.indexOf(':') + 1)) : null,   // r11328 1: the move in flight's members
    pool: poolOf(e.pool),   // B-4373 the move a stop cut: the pool's own move's field, or null
    owed: owedOf(e.owed), fed: Number(e.fed) || null,   // r14373: the line a move owes its next start, and the move whose line was said
  } : null);
  // r14602: every write carries the record's quiet table as it stands (a write of the rows never drops a kept Deny)
  function put(k, row) { const d = doc(), rows = { ...d.rows, [k]: row }; write({ ...d, v: 1, rows }); }
  /** r11128 R2 — MEMORY IS WHAT THE DISK HOLDS: a change whose bytes did not land is taken back (the row as it stood, or none), the writer owing
   *  that state instead — never a row standing in memory under words that say otherwise */
  function restore(k, was) { const d = doc(), rows = { ...d.rows }; if (was) rows[k] = was; else delete rows[k]; write({ ...d, v: 1, rows }); }
  /** r14602: the quiet table's own put and take-back (the same law as a row's) */
  function putQuiet(k, q) { const d = doc(), quiet = { ...(d.quiet || {}) }; if (q) quiet[k] = q; else delete quiet[k]; write({ ...d, v: 1, quiet }); }
  /** r11246 D7: member key → its parent's key, built once per record value (every write is a new value); a member two rows name: the
   *  row whose move began last (its `at`) */
  let members = null, membersFor = null;
  function memberKeyOf(d, k) {
    if (membersFor !== d) {
      members = new Map(); membersFor = d;
      for (const [pk, e] of Object.entries(d.rows)) {
        if (!e || !STATES.has(e.state) || (!Array.isArray(e.set) && !Array.isArray(e.checked))) continue;
        const h = pk.slice(0, pk.indexOf(':')), own = pk.slice(pk.indexOf(':') + 1);
        // r11328 2: the members the landing carried AND, while the move is in flight, the members its check found
        for (const m of new Set([...(setOf(e.set, own) || []), ...(e.state === 'moving' ? setOf(e.checked, own) || [] : [])])) {
          const mk = `${h}:${m}`, was = members.get(mk);
          if (!was || (Number(e.at) || 0) > (Number(d.rows[was].at) || 0)) members.set(mk, pk);
        }
      }
    }
    return members.get(k) || null;
  }
  return {
    file,
    held: () => hold.held(),
    /** r11128 R9: the record READ at the hub's start (its wiring calls this once), never first at a use on the loop → true | false (held) */
    prime() { try { doc(); return true; } catch { return false; } },
    stop: () => { try { hold.stop(); } catch { } },
    /** the conversation's row → { holder, from, to, state, wrapper, cli, at, landedAt, said, set } | null; throws the hold's refusal while held
     *  (law 3). 主开发 r11246 D7: A MEMBER's ID (a sub-agent a landing carried, in a row's `set`) answers ITS PARENT's row, marked
     *  `memberOf: <parent id>` — its files stand where its parent's do (held: that holder; moving: refused by name like its parent) */
    rowOf(harness, conv) {
      const k = keyOf(harness, conv); if (!k) return null;
      const d = doc(); if (d.rows[k]) return rowView(k, d.rows[k]);
      const pk = memberKeyOf(d, k); if (!pk) return null;
      const v = rowView(pk, d.rows[pk]);
      return v ? { ...v, memberOf: pk.slice(pk.indexOf(':') + 1) } : null;
    },
    /** every row still 'moving' (the boot's recovery reads them) */
    moving() { return Object.entries(doc().rows).map(([k, e]) => rowView(k, e)).filter((r) => r && r.state === 'moving'); },
    /** the removal fence: a 'moving' row that names this account (either end) → the row | null */
    movingWith(accountId) { const a = String(accountId || ''); return this.moving().find((r) => r.from === a || r.to === a) || null; },
    /** law 2: the 'moving' row written and ON DISK before the first move → { ok: true, row } | { ok: false, code, said } */
    async beginMove(harness, conv, { from, to, wrapper = null, cli = null, now = null, checked, pool = null } = {}) {
      const k = keyOf(harness, conv);
      if (!k) return { ok: false, code: 'not_a_conversation', said: 'not a conversation id this record keeps' };
      if (!ACCT_RE.test(String(from || '')) || !ACCT_RE.test(String(to || '')) || String(from) === String(to)) return { ok: false, code: 'not_a_pair', said: 'the move needs two different accounts' };
      const was = doc().rows[k];
      if (was && was.state === 'moving') return { ok: false, code: 'move_in_progress', said: 'a move of this conversation is already in progress' };
      const at = Number.isFinite(now) ? now : Date.now();
      const row = { holder: String(from), from: String(from), to: String(to), state: 'moving', wrapper: idOf(wrapper), cli: idOf(cli), at, landedAt: null, said: null,
        ...(was && Array.isArray(was.set) ? { set: was.set } : {}),   // r11244 A: what the LAST landing carried stands until this move lands
        ...(setOf(checked, k.slice(k.indexOf(':') + 1)) ? { checked: setOf(checked, k.slice(k.indexOf(':') + 1)) } : {}),   // r11328 1: in the SAME one write
        // B-4373 the move a stop cut (r14145): the POOL's own move only — its field in the SAME one write as the 'moving' row (a person's press writes none)
        ...(pool && typeof pool === 'object' && ACCT_RE.test(String(pool.restartOn || '')) ? { pool: { restartOn: String(pool.restartOn), sid: pool.sid ? clip(pool.sid, 80) : null, pid: pool.pid ? clip(pool.pid, 80) : null, until: Number(pool.until) || null, noted: false, at, ...(pool.hold ? { hold: clip(pool.hold, 80) } : {}) } } : {}) };
      put(k, row);
      const ok = await onDisk();
      if (!ok) { restore(k, was); return { ok: false, code: 'not_durable', said: 'the record of the move could not be written to disk, so nothing was moved' }; }
      return { ok: true, row: rowView(k, row) };
    },
    /** the files stand under `to`: the row says so (held on `to`) and is on disk → true | false. `set` (r11244 A) = the ids the child
     *  answered it moved (MOVE / FINISH), written INSIDE this one write; an answer that named none records no set (never «carried none») */
    async land(harness, conv, { now = null, set } = {}) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || e.state !== 'moving') return false;
      const carried = setOf(set, k.slice(k.indexOf(':') + 1));
      if (Array.isArray(set) && !carried) { try { log.warn(`[conversation-holders] ${k}: the landing named more than ${SET_MAX} sub-agents — no set is recorded for it (the move set is never cut short)`); } catch { } }
      const rest = { ...e }; delete rest.set; delete rest.checked;   // the earlier landing's set is not what THIS landing carried; r11328 1: the check's ids end with the move
      put(k, { ...rest, holder: e.to, state: 'held', landedAt: Number.isFinite(now) ? now : Date.now(), said: null, ...(carried ? { set: carried } : {}) });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
    /** nothing stands under `to` and a check or the gate failed: the row goes back to held on `from`, said → true | false */
    async back(harness, conv, { said = null } = {}) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || e.state !== 'moving') return false;
      const rest = { ...e }; delete rest.checked;   // r11328 1: nothing of the move stands — its check's ids go with it; the set stays as it stood
      put(k, { ...rest, holder: e.from, state: 'held', landedAt: null, said: clip(said) });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
    /** B-4373 the move a stop cut (r14145): every row still carrying the pool's field (any state) — the hub's start reads them after recover() */
    pooled() { return Object.entries(doc().rows).map(([k, e]) => rowView(k, e)).filter((r) => r && r.pool); },
    /** …the engine's mark after the spend guard noted the move (`noted: true`) → true | false (a write that did not land is taken back) */
    async markPoolNoted(harness, conv) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || !poolOf(e.pool)) return false;
      put(k, { ...e, pool: { ...e.pool, noted: true } });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
    /** …and its end: the field cleared once the line is kept and the tell sent (or the start judged it) → true | false */
    async clearPool(harness, conv) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || !e.pool) return false;
      const rest = { ...e }; delete rest.pool;
      put(k, rest);
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
    /** r14373 THE POOL's MOVE LINE SURVIVES A HUB STOP: a landed (or held-back) row owes its next start ONE line — which sentence, the
     *  pool, the session the move ended — of THIS move (the row's own `at`) → true | false (a 'moving' row, no row, a line of no known
     *  kind, or a write that did not land — taken back) */
    async oweLine(harness, conv, { line, pid = null, fromSid = null } = {}) {
      // r14387: a MEMBER of another conversation (an id only in a parent row's set) has no row of its own under its key: nothing is
      // written for it (false) — the one answer rowOf's readers give it too (moveAtOf, the feed: a row marked memberOf is none)
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || e.state === 'moving' || !OWED_LINES.has(String(line || '')) || !(Number(e.at) > 0)) return false;
      if (Number(e.fed) === Number(e.at)) return false;   // round 345 (c): THIS move's line was said already — said once is the record's own law
      put(k, { ...e, owed: { line: String(line), pid: pid ? clip(pid, 80) : null, move: Number(e.at), fromSid: fromSid ? clip(fromSid, 80) : null } });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
    /** …and its saying: the row OF THAT MOVE (its own `at`) marked said (`fed`) and its owed line cleared, in one write → true | false.
     *  r14379: a NEW move that began between the saying and this mark built a new row: that row is not marked (false) — its own line
     *  stays owed, and the line said belonged to a move no row stands for any more */
    async lineFed(harness, conv, move) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || !(Number(move) > 0) || Number(e.at) !== Number(move)) return false;
      const rest = { ...e }; if (e.owed && Number(e.owed.move) === Number(move)) delete rest.owed;
      put(k, { ...rest, fed: Number(move) });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
    /** r14602 THE DENY HOLDS ACROSS A HUB STOP: a person's Deny of the pool's move card (or its card closed in the tray), kept for THAT
     *  conversation — the account it sat on (a code word, never a name), the wall's scope (its limit id), the until the memory form uses
     *  (a reading already held) and when — in the record's own QUIET TABLE beside its rows (a conversation that never moved has no row,
     *  and a row would name a holder: resumes route by it). Bounded at quietMax (r14607 (5): entries whose until has passed go first,
     *  then the oldest) → true | false (a quiet that cannot be read, or a write that did not land — taken back: this entry as it stood
     *  AND what this same call dropped) */
    async keepQuiet(harness, conv, { account, scope = null, until, at = null } = {}) {
      const k = keyOf(harness, conv); if (!k) return false;
      const now = Number(at) || Date.now();
      const q = quietOf({ account, scope, until, at: now }); if (!q) return false;
      const d = doc(), table = { ...(d.quiet || {}) }, was = table[k], dropped = [];
      table[k] = q;
      const over = Object.keys(table).length - quietMax;
      if (over > 0) for (const [old, e] of Object.entries(table).filter(([kk]) => kk !== k).sort(quietGoesFirst(now)).slice(0, over)) { dropped.push([old, e]); delete table[old]; }
      write({ ...d, v: 1, quiet: table });
      const ok = await onDisk();
      if (!ok) {
        const back = { ...(doc().quiet || {}) };
        if (was !== undefined) back[k] = was; else delete back[k];
        for (const [old, e] of dropped) if (!(old in back)) back[old] = e;
        write({ ...doc(), v: 1, quiet: back });
      }
      return ok;
    },
    /** …the conversation's kept quiet → { account, scope, until, at } | null (none, or one that cannot be read); throws the hold's
     *  refusal while the record is held (its caller asks the card then) */
    keptQuiet(harness, conv) { const k = keyOf(harness, conv); if (!k) return null; return quietOf((doc().quiet || {})[k]); },
    /** …and its end (its until passed, the conversation on another account, a move of it landed since, an Allow pressed on its card)
     *  → true | false (none, or a write that did not land — the entry taken back) */
    async endQuiet(harness, conv) {
      const k = keyOf(harness, conv); if (!k) return false;
      const was = (doc().quiet || {})[k]; if (was === undefined) return false;
      putQuiet(k, null);
      const ok = await onDisk(); if (!ok) putQuiet(k, was); return ok;
    },
    /** a 'moving' row FINISH could not settle stays moving: its sentence is said (resumes refused by name meanwhile) */
    async sayMoving(harness, conv, said) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || e.state !== 'moving') return false;
      put(k, { ...e, said: clip(said) });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
  };
}

// THE HUB's ONE RECORD (configured once by the hub's wiring); null before it (a suite's partial world: nothing is moved, nothing read)
let _shared = null;
function configure(opts) { _shared = create(opts); return _shared; }
function shared() { return _shared; }
module.exports = { create, configure, shared, KEY_RE, ACCT_RE };
