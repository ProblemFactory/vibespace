'use strict';
// E4 «RANGE CARDS», STAGE 1 (lane lg-rewind; 主开发 r8146 / r8154, the ten lines' second form §1 / §5): THE CONVERTER's OWN PASS.
// ONE pass of the real converter (MessageManager, history mode: no op said) over a conversation's records in file order leaves
// CHECKPOINTS at run starts, and a RANGE of lines [a, b) is then converted from the nearest checkpoint at or below a: the checkpoint
// restored into a fresh manager, the lines from it to a fed with their cards not answered (the warm-up), the lines [a, b) fed and the
// cards they mint answered — every id, turn number and pairing as the WHOLE conversion of the file makes them (the identity suite,
// scripts/test-range-identity.mjs, is the judge). A call whose result lies past b is paired by its result line (read once).
//   · THE FEED is the converter's own per-record step (`_processMessage(raw, false)`, convertHistory's isolation kept), never
//     convertHistory per page: its end (`_finishHistory`) flushes a pending rewind and closes a streaming card, and runs ONLY at the
//     file's real end — never at a page's end, never at b (the plan check's census, work note e4-stage1-fields finding 3).
//   · A record's LINE rides as a NON-ENUMERABLE `__line`: the converter reads it (a card's srcLine) and its record key's hash of a
//     key-less record (`h:` — JSON of the record) never sees it, so a range mints the ids the whole mints.
//   · NO CHECKPOINT while a rewind's row waits (`_pendingRowCut`: it is flushed at the NEXT record's start with the previous record's
//     id stem, time, line and uuid — finding 2): the checkpoint moves to the next run start where none waits.
//   · PEER_RECORDED (a Symbol on a group-report peer card, read by the 12-card look) is carried beside the clone and put back.
// STAGE 1, FIRST FORM (this file): each checkpoint is the manager's whole data, serialized in ONE call (shared cards stay shared).
// Its bound is the next step: the cumulative tables GLOBAL with their lines, read «as of» a checkpoint (the design note's
// «THE CHECKPOINT FORM»), the card list a tail window plus the ledger — with the identity suite unchanged as the judge.
const v8 = require('v8');
const { createMessageManager } = require('./normalizers');
const { PEER_RECORDED } = require('./message-manager');
const SEAM = require('./history-seam.js');

const CHECKPOINT_EVERY = 8 * 1024 * 1024;   // a checkpoint at the first run start past every 8 MiB (the warm-up's bound: ≤ 8 MiB + one run)
// fields that are wiring, not data — taken from the fresh manager at a restore (listeners hold functions; the record table holds one)
const WIRING = new Set(['listeners', 'recordTable']);
// let go (主开发 r8358): its one reader needs fields only the hub's own buffer copies carry — a transcript record never does
const LET_GO = new Set(['_cliUserUuids']);

const isSub = (r) => !!(r && (r.parent_tool_use_id || r.isSidechain));
/** a record with its line riding non-enumerable (the converter reads it; JSON of the record never sees it) */
function withLine(rec, line) {
  if (rec && typeof rec === 'object') Object.defineProperty(rec, '__line', { value: line, enumerable: false, configurable: true, writable: true });
  return rec;
}
/** the tool_use ids a tool_result record answers */
const resultIdsOf = (rec) => SEAM.toolResultIdsOf(rec);

/** THE MANAGER's DATA as one plain object (wiring and let-go fields out) + the cards' Symbol words beside it */
function snapshot(mm) {
  const data = {};
  for (const k of Object.keys(mm)) {
    if (WIRING.has(k) || LET_GO.has(k)) continue;
    const v = mm[k];
    if (typeof v === 'function') continue;
    data[k] = v;
  }
  const peers = [];
  for (const m of mm.messages || []) if (m && m[PEER_RECORDED] !== undefined) peers.push([m.id, m[PEER_RECORDED]]);
  return { blob: v8.serialize(data), peers };
}
/** a fresh manager carrying a checkpoint's data (its wiring its own) */
function restore(cp, { backend, prefix, threadId }) {
  const mm = createMessageManager(backend, prefix, threadId ? { threadId } : undefined);
  Object.assign(mm, v8.deserialize(cp.blob));
  mm._live = false;
  if (cp.peers.length) {
    const byId = new Map(cp.peers);
    for (const m of mm.messages || []) if (byId.has(m.id)) Object.defineProperty(m, PEER_RECORDED, { value: byId.get(m.id), enumerable: false, configurable: true, writable: true });
  }
  return mm;
}
/** ONE record into the manager, as convertHistory feeds it (a record that throws is skipped, never the rest) */
function feedOne(mm, rec) {
  try { mm._processMessage(rec, false); }
  catch (e) { console.error('[history-pass] record skipped:', e && e.message); }
}

/** THE PASS. `entries`: the file's records in order, each { line, start, rec } (start: its byte offset). → the pass:
 *  { feed(entries), finish(), checkpoints: [{ line, start, blob, peers }], results: Map(toolUseId → its first result line), fed } */
function createPass({ backend = 'claude', prefix = 'gap', threadId = null, every = CHECKPOINT_EVERY } = {}) {
  const mm = createMessageManager(backend, prefix, threadId ? { threadId } : undefined);
  mm._live = false;
  const checkpoints = [], results = new Map();
  let lastCp = -Infinity, prevKey, fed = 0, done = false, lastLine = -1;
  const pass = {
    backend, prefix, threadId, every, checkpoints, results, mm,
    get fed() { return fed; },
    get done() { return done; },
    get lastLine() { return lastLine; },
    feed(entries) {
      if (done) throw new Error('the pass has ended');
      for (const e of entries) {
        const rec = e.rec;
        if (!rec || typeof rec !== 'object' || isSub(rec)) continue;
        const key = SEAM.runKeyOf(rec), runStart = key === null || key !== prevKey;
        if (runStart && !mm._pendingRowCut && (checkpoints.length === 0 || e.start - lastCp >= every)) {
          checkpoints.push({ line: e.line, start: e.start, ...snapshot(mm) });
          lastCp = e.start;
        }
        for (const id of resultIdsOf(rec)) if (!results.has(id)) results.set(id, e.line);
        feedOne(mm, withLine(rec, e.line));
        prevKey = key; fed++; lastLine = e.line;
      }
      return pass;
    },
    /** the file's real end: the converter's one end (a trailing rewind's row stands, a streaming card closes) */
    finish() { if (!done) { mm._finishHistory(); done = true; } return pass; },
  };
  return pass;
}

/** THE RANGE [a, b) of a pass: → { messages, from, to, cp } — the cards the lines [a, b) mint, as the whole draws them (ids, turns,
 *  pairing). `entryAt(line)` → that line's { line, start, rec } or null (a blank or broken line). The checkpoint is the nearest at or
 *  below a; the lines from it to a are fed with their cards not answered. A call minted in the range whose result lies at or past b
 *  is paired by feeding its result line once (its own cards not answered). */
function rangeAt(pass, entryAt, a, b) {
  let cp = null;
  for (const c of pass.checkpoints) { if (c.line <= a) cp = c; else break; }
  if (!cp) throw new Error(`no checkpoint at or below line ${a}`);
  const mm = restore(cp, pass);
  const fresh = (e) => (e && e.rec && typeof e.rec === 'object' && !isSub(e.rec) ? withLine(structuredCloneRec(e.rec), e.line) : null);
  for (let k = cp.line; k < a; k++) { const r = fresh(entryAt(k)); if (r) feedOne(mm, r); }
  const before = new Set(mm.messageIndex.keys());
  for (let k = a; k < b; k++) { const r = fresh(entryAt(k)); if (r) feedOne(mm, r); }
  const inRange = new Set([...mm.messageIndex.keys()].filter((id) => !before.has(id)));
  // THE STEPS AFTER b, as the whole takes them: a range's card stays OPEN to the records after it while it streams and no person's card
  // stands after it — the next text record may write into it (the stream), a later close may finish it (_finalizeStreaming scans back
  // to the first person's card). Those records are fed, their own cards not answered, until the range's cards are FROZEN as the whole
  // leaves them; at the file's real end the whole's one end runs. Nothing else past b is read here (a call's far result: below).
  const frozen = () => {
    const ms = mm.messages; let last = -1;
    for (let i = ms.length - 1; i >= 0; i--) if (inRange.has(ms[i].id)) { last = i; break; }
    if (last < 0 || !ms.some((m) => inRange.has(m.id) && m.status === 'streaming')) return true;
    for (let i = last + 1; i < ms.length; i++) if (ms[i].role === 'user' && !(mm._afloat || []).includes(ms[i])) return true;
    return false;
  };
  let k = b;
  while (!frozen() && k <= pass.lastLine) { const r = fresh(entryAt(k)); if (r) feedOne(mm, r); k++; }
  if (!frozen() && pass.done && k > pass.lastLine) mm._finishHistory();
  const minted = mm.messages.filter((m) => inRange.has(m.id));
  const far = [...new Set(minted.filter((m) => m.role === 'tool' && m.status === 'pending' && m.toolCallId && pass.results.has(m.toolCallId)).map((m) => pass.results.get(m.toolCallId)).filter((l) => l >= k))].sort((x, y) => x - y);
  for (const l of far) { const r = fresh(entryAt(l)); if (r) feedOne(mm, r); }
  return { messages: minted, from: a, to: b, cp: cp.line };
}
/** a record fed twice (the pass, then a range) must not carry the first feed's marks: a deep copy of its data */
function structuredCloneRec(rec) { return v8.deserialize(v8.serialize(rec)); }

module.exports = { createPass, rangeAt, withLine, CHECKPOINT_EVERY };
