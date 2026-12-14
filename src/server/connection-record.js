'use strict';
// THE RECORD OF USE (row B-2565 «Connections», unit U4 «the grant a person sets, and the record» — lane bl-windows, 主开发 r10857 (8)):
// data/connection-audit.jsonl — ONE line a run or a request that came through the agent's command (src/server/connection-door.js):
// when, which connection, which conversation (its id) or job (its id), the verdict by its code (`used`, the refusal's own code,
// `requested`). NO WORD OF THE COMMAND: U3's law stands — no word of it ever reaches the hub (every ask is an empty body and the id), so
// none can lie here at rest outside the vault or be drawn on a page. And NO NAME: a conversation's or a job's name is the hub's own,
// read live when the record is read (GET /api/connections/record), so a rename or a clear is never kept here. A DIRECT run of the
// tool (a plain command) leaves NO line: the record's title on the page says so.
//   · THE WRITE — through the store writer's append door (src/device-audit.js journal → the writer's `dirty({ append })`, under the
//     timed-sync row `connection-audit.write`): a line is queued in order and the writer's own thread appends it, synced; NOTHING runs
//     on the hub's loop. THE BOUND: a two-file ring of RECORD_MAX_BYTES (1 MiB) a file — the live file and its `.1` (a line is about
//     150 bytes: some 7 000 a file); past the bound the writer's thread moves the live file to `.1` (the older `.1` goes).
//   · THE READ — ONE walk, newest first: the lines not on disk yet are judged first, each line ONCE by its id; then the two files from
//     their end, in chunks, by async reads through the counted reader — `read` (at most `limit` lines) and `summary` (主开发 r10989
//     MUST 2: every asked connection's newest `used` line and newest lines in ONE pass; «none» only from a WHOLE walk).
//   · A new line is said to every open page by ONE dirty frame `{ type: 'connection-record' }` (no content: a page re-reads).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const CM = require('../connection-model.js');
const { journal, idIn } = require('../device-audit.js');
const { readWhole } = require('../read-exact.js');   // THE counted reader (test-positional-read-census)

const RECORD_FILE = 'connection-audit.jsonl';
const RECORD_MAX_BYTES = 1024 * 1024;
const RECORD_READ_MAX = 500;
const RECORD_PER = 5, RECORD_PER_MAX = 20;   // r10989 MUST 2: a row's newest lines, per connection
const READ_CHUNK = 64 * 1024;

/** The one appender and reader of `<dataDir>/connection-audit.jsonl` → { note, read, file, pending, whenWritten }. `writer` (a suite's
 *  own store writer) defaults to the hub's; `broadcast(frame)` tells the open pages. */
function connectionRecord({ dataDir, writer = null, broadcast = () => { }, now = () => Date.now(), log = () => { } } = {}) {
  if (!dataDir) return null;
  const file = path.join(dataDir, RECORD_FILE);
  const W = () => writer || require('../store-writer.js').storeWriter();
  /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
  function askConnectionRecord(o) { return W().dirty(file, { name: 'connection-audit.write', ...o }); }
  const jr = journal({ file, bound: RECORD_MAX_BYTES, mode: 0o600, ask: askConnectionRecord, durable: () => W().durable(file), log });
  /** ONE line (the model's shape: ids and a code, nothing else) → true when queued; a line not of its shape is dropped and said */
  function note({ connection, conversation = null, job = null, verdict } = {}) {
    const line = CM.useLine({ at: now(), connection, conversation, job, verdict });
    if (!line) { log(`[connections] a record line was not of its shape (${String(verdict).slice(0, 40)}): not written`); return false; }
    const rec = { id: crypto.randomBytes(6).toString('hex'), ...line };
    try { jr.append(JSON.stringify(rec) + '\n', { id: rec.id }); } catch (e) { log(`[connections] a record line could not be queued: ${e && e.message}`); return false; }
    try { broadcast({ type: 'connection-record' }); } catch { /* a page re-reads on its next open */ }
    return true;
  }
  /** THE ONE WALK of the ring, newest first: the lines not on disk yet (judged first), then the live file and its `.1` from their
   *  end, in chunks, by the counted reader; each line ONCE by its id, read again by the model's `useLine`. `take(line)` sees each
   *  line; `enough()` ends the walk early. → true when the walk reached the ring's start (a WHOLE read), false when it ended early.
   *  Only «no such file yet» is no line; any other failure throws (the route's 503 by name, never an empty record). */
  async function walk(take, enough) {
    const seen = new Set();
    const judge = (raw) => {
      if (!raw) return;
      const id = idIn(raw, 'first');
      if (id) { if (seen.has(id)) return; seen.add(id); }
      let j = null; try { j = JSON.parse(raw); } catch { return; }
      const line = j && typeof j === 'object' ? CM.useLine(j) : null;
      if (line) take({ id: typeof j.id === 'string' ? j.id : null, ...line });
    };
    const pend = jr.pending();
    for (let i = pend.length - 1; i >= 0; i--) { if (enough()) return false; judge(String(pend[i]).replace(/\n$/, '')); }
    for (const recFile of [RECORD_FILE, RECORD_FILE + '.1']) {
      if (enough()) return false;
      let fh = null;
      try { fh = await fs.promises.open(path.join(dataDir, recFile), 'r'); }
      catch (e) { if (e && e.code === 'ENOENT') continue; throw e; }   // no such file yet: the next one; any other failure is the route's 503, never «no line»
      try {
        const st = await fh.stat();
        if (!st.isFile()) throw Object.assign(new Error(`the record's ${recFile} is not a file`), { code: 'EISDIR' });   // a folder in its place is NOT READ, never an empty record
        let pos = st.size, carry = Buffer.alloc(0);
        while (pos > 0) {
          if (enough()) return false;
          const len = Math.min(READ_CHUNK, pos); pos -= len;
          const b = Buffer.alloc(len); await readWhole(fh, b, 0, len, pos, recFile);   // a short read is «not read» (the route's 503), never a padded line
          const buf = carry.length ? Buffer.concat([b, carry]) : b;
          const nl = buf.indexOf(0x0a);
          if (nl < 0) { carry = buf; continue; }                 // no whole line yet: keep reading backwards
          const lines = buf.subarray(nl + 1).toString('utf8').split('\n');
          for (let i = lines.length - 1; i >= 0; i--) { if (enough()) return false; judge(lines[i]); }
          carry = buf.subarray(0, nl);                           // the head is a partial line (unless at the start)
        }
        if (carry.length) judge(carry.toString('utf8'));
      } finally { try { await fh.close(); } catch (e) { log(`[connections] the record's ${path.join(dataDir, recFile)} could not be closed: ${(e && e.message) || e}`); } }
    }
    return true;
  }
  /** the newest lines first (at most `limit`), each once → [{ id, at, connection, conversation, job, verdict }] */
  async function read({ limit = 100, connection = null } = {}) {
    const n = Math.max(1, Math.min(RECORD_READ_MAX, Number(limit) || 100));
    const out = [];
    await walk((l) => { if (!connection || l.connection === connection) out.push(l); }, () => out.length >= n);
    return out;
  }
  /** r10989 MUST 2 — ONE walk for a whole page: each asked connection's newest `used` line and its newest `per` lines → { whole,
   *  byId: { [id]: { lastUsed, lines } } }. A connection with none is answered so only by a WHOLE walk: the walk ends early only once
   *  every asked connection has both (so another connection's many lines never push a quiet one out). */
  async function summary({ ids = [], per = RECORD_PER } = {}) {
    const k = Math.max(1, Math.min(RECORD_PER_MAX, Number(per) || RECORD_PER));
    const by = new Map();
    for (const id of ids) if (CM.ID_RE.test(String(id))) by.set(String(id), { lastUsed: null, lines: [] });
    const full = () => { for (const b of by.values()) if (!b.lastUsed || b.lines.length < k) return false; return true; };
    const whole = await walk((l) => {
      const b = by.get(l.connection); if (!b) return;
      if (b.lines.length < k) b.lines.push(l);
      if (!b.lastUsed && l.verdict === 'used') b.lastUsed = l;
    }, full);
    return { whole, byId: Object.fromEntries(by) };
  }
  return { note, read, summary, file, pending: () => jr.pending(), whenWritten: () => jr.whenWritten() };
}

module.exports = { connectionRecord, RECORD_FILE, RECORD_MAX_BYTES, RECORD_READ_MAX, RECORD_PER, RECORD_PER_MAX };
