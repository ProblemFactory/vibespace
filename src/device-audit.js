'use strict';
/**
 * THE HUB'S DEVICE-ACT AUDIT (lane device-act-audit, design q-042 §3 D4 + D10, 2026-10-19) — ORCH (fs).
 *
 * Every act / code op the hub sends to a device through src/agentd/client.js (THE ONE send point) is ONE line here —
 * src/device-acts.js `lineOf`: {at, id, hostId, machine, op, layer, by, summary, ok, code, outHead, ms}. The 2026-10-19
 * incident showed why: what a stolen hub did on the paired machines was in no record at all (exit-audit holds an agent's
 * exit runs only — 18 pods, 0 lines). The file is data/device-audit.jsonl, a RING of two files (→ .1 at maxBytes,
 * exit-audit's shape: the history is the last ~2 × 10 MiB of lines). Every line is broadcast (`onLine` — the Machines
 * card's 「活动…」 list patches its keyed rows in place) and read back BACKWARDS in chunks, a line parsed only after a raw
 * mark check, and every row judged again on the way out (device-acts `rowOf`: bounded, re-redacted).
 *
 * WHO READS IT: the owner every line (GET /api/hosts/:id/device-acts, the card); an agent only the lines `by` itself
 * (`vibespace-remote audit` — src/server/exit-routes.js; another subject's lines are `human_only`).
 * `byOfReq(req)` = the subject of a cookie request: `human:<a handle of its sign-in>` (12 hex of the cookie's sha256 —
 * never the cookie), `human:local` on an instance nobody signs in to.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const DA = require('./device-acts.js');
const { Auth } = require('./auth.js');
const { readWhole, readWholeSync } = require('./read-exact.js');

const AUDIT_FILE = 'device-audit.jsonl';
const AUDIT_MAX_BYTES = 10 * 1024 * 1024;
const READ_CHUNK = 512 * 1024;
const LIMIT_DEFAULT = 50;
const LIMIT_MAX = 500;
const OLD_RUN = 1000; // consecutive lines older than `since` that end a read

/** The subject of a cookie-authenticated request (never the cookie itself). */
function byOfReq(req) {
  let h = null;
  try { h = Auth.signInHandle(req); } catch { h = null; } // src/auth.js stays the ONE cookie reader (test-auth)
  return h ? 'human:' + h : 'human:local';
}

/** "15m" / "2h" / "3d" / "90s" / a bare number of ms → ms, or null. */
function durationMs(s) {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(ms|s|m|h|d)?\s*$/i.exec(String(s == null ? '' : s));
  if (!m) return null;
  const n = Number(m[1]), u = (m[2] || 'ms').toLowerCase();
  return Math.round(n * ({ ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 })[u]);
}

/** B-48a4 (the owner's incident inc-mwlgtu4o-uosz, 2026-11-18: ~1.5 exit commands a second held the hub's loop 200 s in an hour)
 *  — THE ONE APPENDER of the hub's two audit rings (this file's device-audit.jsonl and exit-proxy's exit-audit.jsonl). A line
 *  costs the main loop NO synchronous file call: before, each line was mkdirSync + statSync + appendFileSync (+ renameSync at
 *  the bound) on the data dir, on the main thread — 6 such calls per exit command (measured, hub-loop-stalls/exc/u1), each a
 *  FUSE round trip on the owner's data mount. Now a line is QUEUED here, in order, and THE STORE WRITER's own thread appends
 *  the queue (src/store-writer.js — an append job: the bytes written whole, fsync'd, truncated back on a failure; a burst of
 *  lines is ONE append of at most half the bound). THE RING is the same thread's (`rotateAt`: past the bound the live file
 *  moves to `.1` before the append — store-writer-worker.js), so nothing here stats or renames, on the loop or the threadpool,
 *  and `produce()` hands every queued line to the writer whenever it asks — the hub's exit flush writes the queue, a stop
 *  loses nothing.
 *  WHAT A CRASH CAN LOSE (a SIGKILL, an OOM kill — a stop writes the queue): the lines queued since the last landed append — the writer's pace for the ring (at least 0.5 s, store-pace's floor; on a slow mount its last measured write), up to QUEUE_MAX (4 MB) while the storage does not answer; the run route answers the agent before its line is on disk, so a kill right after a command can drop that command's line from the owner's Commands list (its card and the agent's reply said it ran).
 *  A failed append keeps its lines for the writer's retry; the writer says the failure (its own law, every store); past QUEUE_MAX the oldest unwritten lines go — never one an
 *  append in flight carries, never the newest, never a KEPT one (`append(text, {keep: true})`: a line its owner answered for)
 *  while a line not kept is left — said once until a line lands. `pending()` = the lines not known on disk yet
 *  (oldest first): every reader judges them FIRST (the newest) and judges each record ONCE by its own id (a line that landed
 *  but whose answer is not back, a rotation between two reads of the ring). `whenWritten()` = every line queued before it on
 *  disk NOW (the writer's `durable`, its pace set aside) — a reader of the FILE itself (a suite); the hub never waits on it.
 *  ONE journal per file (a second manager on the same data dir gets the same one). `ask(opts)` = the owner's own hand-off to
 *  the store writer, under its timed-sync row's LITERAL name (test-architecture §72) — never a name computed here.
 *  NO LINE TWICE (B-574d, 主开发 r15081): an append NOT ANSWERED TRUE may stand on disk all the same — the writer's thread died after
 *  the bytes landed and before its answer, or the file's close failed after them — and the batch went again: every line of it twice.
 *  Now the FILE'S END is read first (off the loop, one look at a time in the process), and the lines that stand there are not sent
 *  again; until it is read the batch waits (produce answers LATER; a synchronous flush, a stop's, reads it in its own turn). What
 *  stands is told by the bytes: the batch's own first bytes, right after what this journal knows was last there (`known`). A torn half
 *  line at the end is closed by a line end before the next batch; a line that stands but for its line end is owed that alone. AN END THAT CANNOT BE READ IS NO PROOF THAT A LINE IS MISSING, and
 *  the owner says which way it falls: `unread: 'again'` (the default, an AUDIT: a line twice is a smaller harm than an act with no
 *  line) sends the batch again; `unread: 'wait'` (a MONEY fact) keeps it and looks again until the end is read — at a stop, where
 *  nothing can wait, `atStop` decides: 'again', or 'leave' (not written, counted in lost()).
 *  `append(text, { landed, gone, act })`: `landed({ first, n, bytes })` once, when that line is known on disk (`first`: the first of its batch,
 *  `n` and `bytes`: the batch's); `gone()` once instead, when it is given up (the queue's bound, a stop that leaves it out): it is not on
 *  disk and nothing writes it any more (B-f8f8: whoever kept it in memory lets it go); `act`: the writer's next write, its pace set aside. `roll` = the owner's own step over the file (an async
 *  rename of a full archive) run after a landing with no append of it out; it answers true when it moved the file. `changed()` = the
 *  file was rewritten by its owner: what this journal knew of its end is forgotten (`rewrites()` counts them, for an owner that keeps what
 *  it read of the file).
 *  `word` = what its own journal lines call the file (its path; an anchors file, whose name can hold a person's address, by its own word).
 *  A REWRITER OF SUCH A FILE (a repair or a migration, at a start: it reads the file and replaces it in ONE turn) asks `settleNow(where)`
 *  first — the file, or the folder it is in: every line queued for it on disk in this turn (`flush`, its owner's synchronous flush), or
 *  false, and then the file is not replaced: a line landing after the read would be gone with the old bytes. After it, `rewrote(where)`.
 *  → { append(text, {id, keep, landed, act}), pending(), whenWritten(), settleNow(), lost(), changed(), rewrites(), file } */
const QUEUE_MAX = 4 * 1024 * 1024;   // the unwritten lines' bound (a storage that never answers keeps at most this much in memory)
const JOURNALS = new Map();          // file → its one journal: a SECOND journal() of a file gets the FIRST one (its ask, durable and bound — a second caller's are not used; the hub has one manager of each file, only a suite could build two)
const LATER = Symbol.for('vibespace.store-writer.later');   // the writer's word for «not ready» (src/store-writer.js LATER)
const KNOWN_MAX = 4096;              // the last bytes a journal keeps of what it knows stands at its file's end
const LOOK_MS = 10000, LOOK_AGAIN_MS = 5000;   // a look at a file's end past the first is «not read»; a money file's next look after the second
const endsWith = (a, b) => a.length >= b.length && a.subarray(a.length - b.length).equals(b);
const TAIL = fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK || 0);   // a pipe at the path opens at once and is refused: never waited on, in a stop's own turn least of all
const fileOnly = (st) => { if (!st.isFile()) throw Object.assign(new Error('not a file'), { code: 'ENOTFILE' }); return st; };
/** The end of `file`: its last `want` bytes (`whole`: all it holds; no file: nothing stands). Throws what the storage throws. */
async function endOf(file, want) {
  let fh;
  try { fh = await fs.promises.open(file, TAIL); } catch (e) { if (e && e.code === 'ENOENT') return { buf: Buffer.alloc(0), whole: true }; throw e; }
  try { const { size } = fileOnly(await fh.stat()), len = Math.min(size, want), buf = Buffer.alloc(len); await readWhole(fh, buf, 0, len, size - len, 'the end of the file'); return { buf, whole: len === size }; }
  finally { await fh.close(); }   // a close refused is a look that failed: the end was not read
}
/** the same in this turn — ONLY a synchronous flush's (a stop: the loop cannot turn, and the write after it is waited for anyway) */
function endOfSync(file, want) {
  let fd;
  try { fd = fs.openSync(file, TAIL); } catch (e) { if (e && e.code === 'ENOENT') return { buf: Buffer.alloc(0), whole: true }; throw e; }
  try { const { size } = fileOnly(fs.fstatSync(fd)), len = Math.min(size, want), buf = Buffer.alloc(len); readWholeSync(fd, buf, 0, len, size - len, 'the end of the file'); return { buf, whole: len === size }; }
  finally { fs.closeSync(fd); }
}
// ONE SUCH STEP AT A TIME IN THE PROCESS (a look, a roll), each bounded: a storage that does not answer holds at most ONE of the four
// threads every async file call, DNS and crypto share — while that one is out the next are refused at once, never started
let steps = Promise.resolve(), hung = 0;
const heldAs = (code) => Object.assign(new Error('the storage did not answer'), { code });
function oneStep(step) {
  const run = () => {
    if (hung) throw heldAs('ESTEPHELD');
    const p = Promise.resolve(step());
    return new Promise((resolve, reject) => {
      let over = false;
      const t = setTimeout(() => { over = true; hung++; reject(heldAs('ESTEPTIME')); }, LOOK_MS); t.unref?.();
      const end = (f) => (v) => { if (over) { hung--; return; } clearTimeout(t); f(v); };
      p.then(end(resolve), end(reject));
    });
  };
  const r = steps.then(run);
  steps = r.catch(() => { });
  return r;
}
/** PURE — how many of a batch's lines STAND at a file's end. `end` = endOf's answer; `known` = the bytes known last there before the
 *  batch (null: nothing known); `batch` its bytes, `lens` each line's. The batch stands from a place where the rest of the file IS its
 *  first bytes, and what comes before that place decides:
 *   - what was known, whole ⇒ it stands there; a file that still ENDS with what was known and shows no such place holds nothing of the
 *     batch (a line equal to the one before it is not taken for it);
 *   - else a file the ring rolled, by this append or since: one that begins with the batch, or with the last of what was known;
 *   - nothing known (this process never read or wrote there): a line's start.
 *  → { n, cut }: n WHOLE lines stand; `cut`: the next one stands too but for its line end — a write cut just before it left the record
 *  itself, and written again it would stand twice (r15162 (d)): only its line end is owed. A torn line is not on disk. ITS LIMIT, said:
 *  equal lines (byte for byte, their time too) that fill KNOWN_MAX in a row cannot be told apart. */
function standing({ end, known, batch, lens }) {
  const own = (at, len) => (len > 1 && batch[at + len - 1] === 10 ? len - 1 : len);   // a line's own bytes, its line end left out
  const first = batch.subarray(0, own(0, lens[0]));
  const from = (follows) => {
    for (let p = end.buf.indexOf(first); p >= 0; p = end.buf.indexOf(first, p + 1)) {
      const rest = end.buf.length - p;
      if (!follows(p, end.buf.subarray(0, p)) || !end.buf.subarray(p).equals(batch.subarray(0, rest))) continue;
      let n = 0, at = 0;
      while (n < lens.length && at + lens[n] <= rest) at += lens[n++];
      return { n, cut: n < lens.length && at + own(at, lens[n]) === rest };
    }
    return null;
  };
  const none = { n: 0, cut: false };
  if (!known) return from((p, head) => (p === 0 ? end.whole : batch[0] === 10 || head[p - 1] === 10)) || none;
  if (known.length) { const s = from((p, head) => endsWith(head, known)); if ((s && (s.n || s.cut)) || endsWith(end.buf, known)) return s || none; }
  return (end.whole ? from((p, head) => endsWith(known, head)) : null) || none;
}
function journal({ file, word = file, bound = AUDIT_MAX_BYTES, mode = null, ask, durable, flush = null, log = () => {}, rollTo = null, unread = 'again', atStop = 'again', roll = null } = {}) {
  const key = path.resolve(file);     // two spellings of one path are one file: one queue
  if (JOURNALS.has(key)) return JOURNALS.get(key);
  const batchMax = Math.max(1, Math.floor(bound / 2));
  const q = [];                       // {seq, text, bytes, id, keep, act, landed, rest} not known on disk, oldest first (`rest`: the line stands, only its line end is owed)
  let seq = 0, queuedBytes = 0, inFlight = null, dropped = 0;
  let lostTotal = 0, lostAt = null;   // B-f7a6: every line DROPPED since the hub started — a person reads it on the machine's Commands (exit audit) or Activity (device audit) list
  let doubt = null, looking = false, lookSaid = false;   // the batch of the last append not answered true ({n, text}), until the file's end is read
  let known = null, lead = '', rolling = false, settling = false;   // the file's last known bytes · a line end owed before the next batch (a torn half stands) · a rewriter waits in this turn
  const opts = { produce, onWritten, ...(mode == null ? {} : { mode }), allowEmpty: false, rotateAt: bound, ...(rollTo ? { rotateTo: rollTo } : {}), makeDir: true };   // `rollTo` (r11562 G7): the ring's rolled file by its owner's own name (the channel API's: the release's api.1.ndjson)   // a data dir not made yet is made on the writer's thread (the old code's mkdir per line)
  function produce({ sync = false } = {}) {
    if (!q.length) return null;       // nothing queued: equal to the disk — the ONLY null
    if ((doubt || rolling) && !sync) return LATER;   // asked again when the end is read / the roll is over
    if (doubt) { let end = null, err = null; try { end = endOfSync(file, wantOf(doubt)); } catch (e) { err = e; } if (err && settling && unread === 'wait') return LATER; judge(end, err, true); if (!q.length) return null; }   // a rewriter's flush is no stop: it can wait
    let n = 0, bytes = 0;
    while (n < q.length && (n === 0 || bytes + q[n].bytes <= batchMax)) { bytes += q[n].bytes; n++; }
    inFlight = { n, text: lead + q.slice(0, n).map((x) => x.rest || x.text).join('') };
    return { append: inFlight.text };
  }
  function onWritten(ok, err = null) {
    const w = inFlight; inFlight = null;
    if (ok && w) { const t = Buffer.from(w.text.slice(-KNOWN_MAX - 2)); known = Buffer.from((known ? Buffer.concat([known, t]) : t).subarray(-KNOWN_MAX)); lead = ''; land(w.n); if (roll) rollSoon(); }
    else if (w && !(err && (err.code === 'EFOLDER' || (err.code === 'EDROPPED' && !err.posted)))) { doubt = w; look(); return; }   // those two are told BEFORE a byte is handed on: nothing of the batch stands
    if (q.length && !rolling) askRest();         // the rest (a batch past half the bound, or a failed append's lines for the retry)
  }
  /** the hand-off again: while an ACT is queued it is an act's here too (r15162 (d)) — asked plainly, an act whose write failed waited the
   *  writer's pace. A failed write's own backoff holds either way (src/store-writer.js) */
  const askRest = () => ask(q.some((x) => x.act) ? { ...opts, urgent: true } : opts);
  /** the oldest `n` lines are on disk: each told, once */
  function land(n) {
    if (!n) return;
    const out = q.splice(0, n), bytes = out.reduce((s, x) => s + x.bytes, 0);
    queuedBytes -= bytes;
    if (dropped) { log(`[audit] ${word}: written again — ${dropped} line${dropped === 1 ? ' was' : 's were'} dropped while the storage did not answer`); dropped = 0; }
    out.forEach((x, i) => { if (x.landed) { try { x.landed({ first: i === 0, n: out.length, bytes }); } catch (e) { log(`[audit] ${word}: a line's own step after its landing failed (${(e && (e.code || e.name)) || 'error'})`); } } });
  }
  /** a line given up: told, once — its own step never stops the queue */
  function goneOf(x) { if (x.gone) { try { x.gone(); } catch (e) { log(`[audit] ${word}: a line's own step after it was given up failed (${(e && (e.code || e.name)) || 'error'})`); } } }
  const wantOf = (d) => Buffer.byteLength(d.text) + (known ? known.length : 0) + 1;
  /** the end of the file is read (or not: `err`): the lines of the batch in doubt that stand there are on disk, the rest go again */
  function judge(end, err, stop = false) {
    const d = doubt; doubt = null;
    if (err) {
      known = null; lead = '\n';   // what stands is not known: a torn half may be there
      const leave = stop && unread === 'wait' && atStop === 'leave';
      if (stop) log(`[audit] ${word}: the last append was not answered and the end of the file could not be read at the stop (${(err && err.code) || 'error'}) — its ${d.n} line${d.n === 1 ? '' : 's'} ${leave ? 'not written: they may stand there already' : 'written again'}`);
      if (leave) { const left = q.splice(0, d.n); for (const x of left) { queuedBytes -= x.bytes; lostTotal++; } lostAt = Date.now(); left.forEach(goneOf); }
      return;
    }
    lookSaid = false;
    const had = lead.length;
    const lens = q.slice(0, d.n).map((x, i) => (x.rest ? x.rest.length : x.bytes) + (i ? 0 : had));
    const { n, cut } = standing({ end, known, batch: Buffer.from(d.text), lens });
    known = Buffer.from(end.buf.subarray(-KNOWN_MAX)); lead = end.buf.length && end.buf[end.buf.length - 1] !== 10 ? '\n' : '';
    const there = n + (cut ? 1 : 0);
    if (there) log(`[audit] ${word}: the last append was not answered, ${there} of its ${d.n} line${d.n === 1 ? '' : 's'} stand${there === 1 ? 's' : ''} on disk — not written again`);
    if (cut) q[n].rest = '\n';   // BEFORE the landed lines are told (round 422): a line's own step may queue another, and the queue's bound passes over a line that stands
    if (q.length > n && q[n].rest) lead = '';   // its own line end closes the line
    land(n);
  }
  function look() {
    if (looking) return;
    looking = true;
    const d = doubt;
    oneStep(() => endOf(file, wantOf(d))).then((end) => [end, null], (e) => [null, e]).then(([end, err]) => {
      looking = false;
      if (doubt !== d) { if (doubt) look(); return; }   // a synchronous flush judged it meanwhile
      if (err && !lookSaid) { lookSaid = true; log(`[audit] ${word}: the last append was not answered and the end of the file could not be read (${(err && err.code) || 'error'}) — ${d.n === 1 ? 'its line' : `its ${d.n} lines`} ${unread === 'wait' ? 'kept until it is' : 'written again'}`); }
      if (err && unread === 'wait') { const t = setTimeout(() => { if (doubt) look(); }, LOOK_AGAIN_MS); t.unref?.(); return; }
      judge(end, err);
      askRest();                      // the writer still owes this file: the rest of the lines, or its word that nothing is left
    });
  }
  /** the owner's own step over the file (an archive's roll), with no append of it out: the lines queued meanwhile wait for its end */
  function rollSoon() {
    if (rolling) return;
    rolling = true;
    oneStep(roll).catch(() => false).then((moved) => { rolling = false; if (moved === true) known = Buffer.alloc(0); if (q.length) askRest(); });
  }
  // `keep` (B-574d family 2's follow, 主开发 r11562 G5): a line its owner ANSWERED for — a write the vendor ran (its agent told
  // «kept» when it is owed), a person's press — OUTLIVES the pace's lines under the bound: the oldest line NOT kept goes first; while
  // only kept lines are left (each a call or a press, bounded by those) they all stay, past the bound
  function append(text, { id = null, keep = false, landed = null, gone = null, act = false } = {}) {
    const t = String(text);
    const bytes = Buffer.byteLength(t);
    q.push({ seq: ++seq, text: t, bytes, id, keep: keep === true, act: act === true, landed: typeof landed === 'function' ? landed : null, gone: typeof gone === 'function' ? gone : null });
    queuedBytes += bytes;
    const over = [];
    while (queuedBytes > QUEUE_MAX) {
      let at = inFlight ? inFlight.n : doubt ? doubt.n : 0;     // never a line an append in flight carries (nor one the file's end is asked about)
      while (at < q.length - 1 && (q[at].keep || q[at].rest)) at++;
      if (q.length <= at + 1) break;          // the newest line always stays
      const [x] = q.splice(at, 1); queuedBytes -= x.bytes; lostTotal++; lostAt = Date.now(); over.push(x);
      if (dropped++ === 0) log(`[audit] ${word}: the storage has not answered — the oldest unwritten lines are dropped (bound ${Math.round(QUEUE_MAX / 1048576)} MB; said once until a line lands)`);
    }
    ask(act ? { ...opts, urgent: true } : opts);
    over.forEach(goneOf);   // last: the queue is whole again when a line's owner hears it
  }
  const pending = () => q.map((x) => x.text);
  /** every line queued before the call on disk NOW (the writer's pace set aside); false = an append failed (its lines kept) */
  async function whenWritten() {
    const upTo = seq;
    for (let i = 0; i < 64 && q.length && q[0].seq <= upTo; i++) if (!(await durable())) return false;
    return !(q.length && q[0].seq <= upTo);
  }
  /** B-f7a6: the lines dropped since the hub started (the queue's bound, a storage that did not answer) → { total, lastAt } */
  const lost = () => ({ total: lostTotal, lastAt: lostAt });
  /** its owner rewrote the file itself (nothing queued, no append out): what was known of its end is no longer so */
  let rewritten = 0;
  const changed = () => { known = null; lead = ''; rewritten++; };
  const rewrites = () => rewritten;
  /** every queued line on disk IN THIS TURN (a rewriter's, at a start) — false: one is still owed (the storage refused it, or held it) */
  function settleNow() {
    settling = true;
    try { for (let left = Infinity; flush && q.length && q.length < left;) { left = q.length; flush(); } } finally { settling = false; }
    return !q.length;
  }
  const jr = { append, pending, whenWritten, settleNow, lost, changed, rewrites, file };
  JOURNALS.set(key, jr);
  return jr;
}
/** the journals of `where`: a file's, or every one in a folder */
const journalsAt = (where) => { const w = path.resolve(where); return [...JOURNALS].filter(([f]) => f === w || path.dirname(f) === w).map(([, jr]) => jr); };
/** A REWRITER's first step (above): every line queued for `where` on disk in this turn; false: it must not replace the file */
const settleNow = (where) => journalsAt(where).map((jr) => jr.settleNow()).every(Boolean);
/** …and its last: the file, or the files of the folder, were rewritten */
const rewrote = (where) => { for (const jr of journalsAt(where)) jr.changed(); };
/** A record's OWN id in a raw line, for reading each record once: `own` = 'first' (exit-proxy writes {at, id, …}) or 'last'
 *  (this file writes {…line, at, id}); a field inside a JSON string has its quotes escaped, so it never matches. TOP-LEVEL ONLY
 *  (B-e6c1): an older line with no top-level id never answers a NESTED one (two records sharing it would read as one) — 'first'
 *  takes the match only when no object or list opened before it, 'last' only when nothing but the record's closing brace
 *  follows it; else null (the line is read, not deduplicated) */
function idIn(raw, own = 'last') {
  const k = '"id":"', i = own === 'first' ? raw.indexOf(k) : raw.lastIndexOf(k);
  if (i < 0) return null;
  const j = raw.indexOf('"', i + k.length);
  if (!(j > i)) return null;
  if (own === 'first' ? /[{[]/.test(raw.slice(1, i)) : raw.slice(j + 1).trim() !== '}') return null;   // a nested id: not the record's own
  return raw.slice(i + k.length, j);
}

function create({ dataDir = null, maxBytes = AUDIT_MAX_BYTES, now = () => Date.now(), log = () => {}, onLine = null, writer = null } = {}) {
  const bound = Math.max(64 * 1024, Number(maxBytes) || AUDIT_MAX_BYTES);
  let listener = typeof onLine === 'function' ? onLine : null;
  const W = () => writer || require('./store-writer.js').storeWriter();
  const file = dataDir ? path.join(dataDir, AUDIT_FILE) : null;
  /** B-48a4: this ring's hand-off to the store writer, under its timed-sync row's name */
  function askDevice(o) { return W().dirty(file, { name: 'device-audit.write', ...o }); }
  const jr = dataDir ? journal({ file, bound, mode: 0o600, ask: askDevice, durable: () => W().durable(file), log }) : null;
  /** One line (a device-acts lineOf) → stored + broadcast. Never throws. → the stored record */
  function append(line) {
    const rec = { ...(line && typeof line === 'object' ? line : {}), at: Number(line && line.at) || now(), id: crypto.randomBytes(6).toString('hex') };
    if (jr) { try { jr.append(JSON.stringify(rec) + '\n', { id: rec.id }); } catch (e) { log(`[device-audit] line not queued: ${e.message}`); } }   // B-48a4: off the main loop (journal)
    if (listener) { try { listener(rec); } catch { } }
    return rec;
  }
  /** The newest `limit` rows that match, newest FIRST: `hostId`, `bys` (a list of exact subjects — an agent's own),
   *  `kind` (human | agent | job | system), `layer`, `since` (ms epoch). Read backwards over the ring, stopped at `limit`. */
  function tail({ hostId = null, bys = null, kind = null, layer = null, since = null, limit = LIMIT_DEFAULT } = {}) {
    if (!dataDir) return [];
    const n = Math.max(1, Math.min(LIMIT_MAX, Number(limit) || LIMIT_DEFAULT));
    const hostMark = hostId ? `"hostId":${JSON.stringify(String(hostId))}` : null;
    const byList = Array.isArray(bys) ? bys.filter(DA.validBy) : null;
    if (byList && !byList.length) return [];
    const byMarks = byList ? byList.map((b) => `"by":${JSON.stringify(b)}`) : null;
    const kindMark = kind && DA.BY_KINDS.includes(kind) ? `"by":"${kind}:` : null;
    const sinceAt = Number(since) || 0;
    const out = [];
    // the ring is in append order, which is time order but for a clock that stepped back: the read ends after OLD_RUN
    // consecutive lines older than `since` (a stepped clock's few lines never hide what came after them)
    let old = false, olds = 0;
    const judge = (raw) => {
      if (!raw || (hostMark && !raw.includes(hostMark)) || (byMarks && !byMarks.some((m) => raw.includes(m))) || (kindMark && !raw.includes(kindMark))) return;
      let j = null; try { j = JSON.parse(raw); } catch { return; }
      const r = DA.rowOf(j);
      if (!r) return;
      if (sinceAt && r.at < sinceAt) { if (++olds >= OLD_RUN) old = true; return; }
      olds = 0;
      if ((hostId && r.hostId !== String(hostId)) || (byList && !byList.includes(r.by)) || (kind && DA.kindOf(r.by) !== kind) || (layer && r.layer !== layer)) return;
      out.push(r);
    };
    // B-48a4: the lines not on disk yet are the NEWEST — judged first; every record is judged ONCE by its own id (a line that
    // landed but whose answer is not back, a rotation between the reads of the two ring files)
    const judged = new Set();
    const judgeFile = (raw) => { const id = raw ? idIn(raw, 'last') : null; if (id) { if (judged.has(id)) return; judged.add(id); } judge(raw); };
    const pend = jr ? jr.pending() : [];
    for (let i = pend.length - 1; i >= 0 && out.length < n && !old; i--) judgeFile(pend[i].replace(/\n$/, ''));
    for (const name of [AUDIT_FILE, AUDIT_FILE + '.1']) {
      if (out.length >= n || old) break;
      const f = path.join(dataDir, name);
      let fd = null;
      try {
        const st = fs.statSync(f); fd = fs.openSync(f, 'r');
        let pos = st.size, carry = Buffer.alloc(0);
        while (pos > 0 && out.length < n && !old) {
          const len = Math.min(READ_CHUNK, pos); pos -= len;
          const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, pos);
          const buf = carry.length ? Buffer.concat([b, carry]) : b;
          const nl = buf.indexOf(0x0a);
          if (nl < 0) { carry = buf; continue; }
          const lines = buf.subarray(nl + 1).toString('utf8').split('\n');
          for (let i = lines.length - 1; i >= 0 && out.length < n && !old; i--) judgeFile(lines[i]);
          carry = buf.subarray(0, nl);
        }
        if (pos === 0 && out.length < n && !old && carry.length) judgeFile(carry.toString('utf8'));
      } catch { /* no such file: the next ring file, or nothing */ }
      finally { if (fd !== null) { try { fs.closeSync(fd); } catch { } } }
    }
    return out;
  }
  const whenWritten = () => (jr ? jr.whenWritten() : Promise.resolve(true));
  const lost = () => (jr ? jr.lost() : { total: 0, lastAt: null });   // B-f7a6: the route hands it to the Activity list
  return { append, tail, whenWritten, lost, set onLine(f) { listener = typeof f === 'function' ? f : null; }, get onLine() { return listener; }, file: dataDir ? path.join(dataDir, AUDIT_FILE) : null };
}

module.exports = { create, journal, settleNow, rewrote, idIn, byOfReq, durationMs, AUDIT_FILE, AUDIT_MAX_BYTES, LIMIT_DEFAULT, LIMIT_MAX, QUEUE_MAX };
