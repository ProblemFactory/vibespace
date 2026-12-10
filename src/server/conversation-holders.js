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
//     said               // the one sentence the row says (why it went back, a refusal of FINISH) | null
//   } } }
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

function create({ dataDir, writer, log = console, durable = null } = {}) {   // writer: omitted ⇒ the hub's store writer; null ⇒ at the call (a suite)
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
  } : null);
  function put(k, row) { const rows = { ...doc().rows, [k]: row }; write({ v: 1, rows }); }
  /** r11128 R2 — MEMORY IS WHAT THE DISK HOLDS: a change whose bytes did not land is taken back (the row as it stood, or none), the writer owing
   *  that state instead — never a row standing in memory under words that say otherwise */
  function restore(k, was) { const rows = { ...doc().rows }; if (was) rows[k] = was; else delete rows[k]; write({ v: 1, rows }); }
  return {
    file,
    held: () => hold.held(),
    /** r11128 R9: the record READ at the hub's start (its wiring calls this once), never first at a use on the loop → true | false (held) */
    prime() { try { doc(); return true; } catch { return false; } },
    stop: () => { try { hold.stop(); } catch { } },
    /** the conversation's row → { holder, from, to, state, wrapper, cli, at, landedAt, said } | null; throws the hold's refusal while held (law 3) */
    rowOf(harness, conv) { const k = keyOf(harness, conv); if (!k) return null; return rowView(k, doc().rows[k]); },
    /** every row still 'moving' (the boot's recovery reads them) */
    moving() { return Object.entries(doc().rows).map(([k, e]) => rowView(k, e)).filter((r) => r && r.state === 'moving'); },
    /** the removal fence: a 'moving' row that names this account (either end) → the row | null */
    movingWith(accountId) { const a = String(accountId || ''); return this.moving().find((r) => r.from === a || r.to === a) || null; },
    /** law 2: the 'moving' row written and ON DISK before the first move → { ok: true, row } | { ok: false, code, said } */
    async beginMove(harness, conv, { from, to, wrapper = null, cli = null, now = null } = {}) {
      const k = keyOf(harness, conv);
      if (!k) return { ok: false, code: 'not_a_conversation', said: 'not a conversation id this record keeps' };
      if (!ACCT_RE.test(String(from || '')) || !ACCT_RE.test(String(to || '')) || String(from) === String(to)) return { ok: false, code: 'not_a_pair', said: 'the move needs two different accounts' };
      const was = doc().rows[k];
      if (was && was.state === 'moving') return { ok: false, code: 'move_in_progress', said: 'a move of this conversation is already in progress' };
      const at = Number.isFinite(now) ? now : Date.now();
      const row = { holder: String(from), from: String(from), to: String(to), state: 'moving', wrapper: idOf(wrapper), cli: idOf(cli), at, landedAt: null, said: null };
      put(k, row);
      const ok = await onDisk();
      if (!ok) { restore(k, was); return { ok: false, code: 'not_durable', said: 'the record of the move could not be written to disk, so nothing was moved' }; }
      return { ok: true, row: rowView(k, row) };
    },
    /** the files stand under `to`: the row says so (held on `to`) and is on disk → true | false */
    async land(harness, conv, { now = null } = {}) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || e.state !== 'moving') return false;
      put(k, { ...e, holder: e.to, state: 'held', landedAt: Number.isFinite(now) ? now : Date.now(), said: null });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
    },
    /** nothing stands under `to` and a check or the gate failed: the row goes back to held on `from`, said → true | false */
    async back(harness, conv, { said = null } = {}) {
      const k = keyOf(harness, conv); const e = k && doc().rows[k];
      if (!e || e.state !== 'moving') return false;
      put(k, { ...e, holder: e.from, state: 'held', landedAt: null, said: clip(said) });
      const ok = await onDisk(); if (!ok) restore(k, e); return ok;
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
