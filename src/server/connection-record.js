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
//   · THE READ — newest first: the lines not on disk yet are judged first, each line ONCE by its id; then the two files from their
//     end, in chunks, by async reads only (fs.promises) — at most `limit` lines (RECORD_READ_MAX).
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
  /** the newest lines first (at most `limit`), each once → [{ id, at, connection, conversation, job, verdict }] */
  async function read({ limit = 100, connection = null } = {}) {
    const n = Math.max(1, Math.min(RECORD_READ_MAX, Number(limit) || 100));
    const out = [], seen = new Set();
    const judge = (raw) => {
      if (!raw) return;
      const id = idIn(raw, 'first');
      if (id) { if (seen.has(id)) return; seen.add(id); }
      let j = null; try { j = JSON.parse(raw); } catch { return; }
      const line = j && typeof j === 'object' ? CM.useLine(j) : null;
      if (!line || (connection && line.connection !== connection)) return;
      out.push({ id: typeof j.id === 'string' ? j.id : null, ...line });
    };
    const pend = jr.pending();
    for (let i = pend.length - 1; i >= 0 && out.length < n; i--) judge(String(pend[i]).replace(/\n$/, ''));
    for (const name of [RECORD_FILE, RECORD_FILE + '.1']) {
      if (out.length >= n) break;
      let fh = null;
      try { fh = await fs.promises.open(path.join(dataDir, name), 'r'); }
      catch (e) { if (e && e.code === 'ENOENT') continue; throw e; }   // no such file yet: the next one; any other failure is the route's 503, never «no line»
      try {
        const st = await fh.stat();
        let pos = st.size, carry = Buffer.alloc(0);
        while (pos > 0 && out.length < n) {
          const len = Math.min(READ_CHUNK, pos); pos -= len;
          const b = Buffer.alloc(len); await readWhole(fh, b, 0, len, pos, name);   // a short read is «not read» (the route's 503), never a padded line
          const buf = carry.length ? Buffer.concat([b, carry]) : b;
          const nl = buf.indexOf(0x0a);
          if (nl < 0) { carry = buf; continue; }                 // no whole line yet: keep reading backwards
          const lines = buf.subarray(nl + 1).toString('utf8').split('\n');
          for (let i = lines.length - 1; i >= 0 && out.length < n; i--) judge(lines[i]);
          carry = buf.subarray(0, nl);                           // the head is a partial line (unless at the start)
        }
        if (pos === 0 && out.length < n && carry.length) judge(carry.toString('utf8'));
      } finally { try { await fh.close(); } catch (e) { log(`[connections] the record's ${name} could not be closed: ${(e && e.message) || e}`); } }
    }
    return out;
  }
  return { note, read, file, pending: () => jr.pending(), whenWritten: () => jr.whenWritten() };
}

module.exports = { connectionRecord, RECORD_FILE, RECORD_MAX_BYTES, RECORD_READ_MAX };
