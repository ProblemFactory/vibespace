'use strict';
// READINGS-BY-SLOT DATA REPAIR (2026-09-07) — the root-cause cleanup for the
// entries the refuted attribution rule wrote.
//
// WHAT WENT WRONG. Every VALUE reading was keyed by the OTel-observed org =
// the identity the CLI cached in its config dir at SPAWN. A pool hot switch
// re-points the credential link and the running CLI re-reads it, so after any
// switch a session's readings were filed under the account it STARTED on. On
// a real store the visible symptom was a member whose login was WIPED still
// receiving limit-banner marks and Fable-bucket readings days later —
// another account's numbers. The silent
// symptom is worse and has no visible tell: between two logged-in members the
// numbers simply land on the wrong one, poisoning both panels, both anchor
// streams and the learned rates.
//
// WHAT WE CAN PROVE, AFTERWARDS. Three evidence sources, in strength order:
//   ① the SLOT-TRANSITION LEDGER (data/slot-transitions.jsonl) — exact, but it
//      starts empty with this release, so it can only speak for entries
//      written from now on (and for anything backfilled, see ③). Used first
//      wherever an entry names a session.
//   ② each member's LAST-KNOWN-GOOD marker (src/login-state.js): a credential
//      file that is wiped/expired records WHEN it stopped being able to
//      produce anything. An entry filed on that member with a later timestamp
//      is PROVABLY foreign — no inference, no heuristic.
//   ③ an operator-provided frozen journal (`data/pool-journal.log`, or any
//      data/archive/pool-journal*.log): the engine's own
//      "[pool] per-session switch <pool>/<sid>: <from> → <to>" and
//      "[pool] auto-switch <pool>: <from> → <to>" lines, backfilled into ①.
//      Optional by construction — journalctl is not readable at boot.
//
// RULES. Archive, never destroy (data/archive/…); every archived entry carries
// a REASON; an entry that cannot be re-attributed is archived rather than
// silently kept; idempotent (a second run finds nothing left to do) and
// restart-safe (each store is rewritten atomically, tmp+rename).
const fs = require('fs');
const path = require('path');
const { renameSynced } = require('./fd-close.js');   // B-574d «usage-ledger-repairs» (lane nl-migrations): the one synced replace
const { accountLoginState } = require('./login-state.js');
const { oauthUsageAccount } = require('./backend-caps.js'); // PURE: caps.oauthUsage — the accounts a reading can land on
// MG1 (r2929): inside a migration's run a failed read (anything but «not there») or bytes that do not parse THROW — not run, the
// next start tries again; the boot's and the hourly identity repair (and every other caller) keep each catch's own answer
const MR = require('./migration-reads.js');
const DAQ = require('./device-audit.js');   // the files this module replaces are written through the one appender's queues (B-574d, 主开发 r15081)
/** B-574d: THIS REPAIR READS A FILE AND REPLACES IT IN ONE TURN — every line queued for it (or for a file of that folder) is on disk first;
 *  one still owed: not run (the next start tries again), never a file replaced under a line on its way */
function _queuedFirst(...where) { for (const w of where) if (!DAQ.settleNow(w)) throw MR.unread(w, { code: 'EQUEUED' }); }
const SR = require('./store-read.js');   // B-f276 (s1126): the emptied list's read answers through the law

function _readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf-8')); } catch (e) { MR.absentOr(e, f); return null; } }
// a READING (a file of data/usage-cache): through the cache module's reader (lane lg-store-writes, B-0248 U6.3 — the one place
// that will consult a write still on its way first); null on any failure, as _readJson
function _readCacheJson(f) { try { return _usageWrite.readCacheJson(f); } catch (e) { MR.absentOr(e, f); return null; } }
/** B-574d «usage-ledger-repairs» (lane nl-migrations, 主开发 r4881): a repair's rewritten file takes its name only after ONE sync of its
 *  temp (src/fd-close.js renameSynced: written whole, synced, its close judged, renamed) — synchronous as before. A failed write, sync or
 *  close THROWS (the temp removed, the old file standing) into the repair's own road: its migration is not recorded and runs again at
 *  the next start (each repair archives what it moves — the sidecar repair in a finally, so a later write's throw never loses it — and
 *  finds its rows already moved when run again). Only a file system
 *  with no sync lets the bytes take their name, said once (the file's name and the code, no path).
 *  THE HOURLY ROAD (主开发 r4881 (2)): repairSidecarsByApiPhase also runs from the identity repair (boot, hourly, a person's press) —
 *  synced there too: it writes only on a disagreement and its caller reads the files right after (a writer's later landing would
 *  hand the guard the old bytes); one hourly pass pays at most two syncs per account on the decision list (its witness out of
 *  phase; its cache when the cache door refused). */
function _writeAtomic(f, text) { renameSynced(f + '.tmp', f, text, { where: `[usage-repair] ${path.basename(f)}`, say: (l) => console.warn(l) }); }
// THE ONE WRITE PATH, in its REPLACE mode (src/usage-cache-write.js). This
// migration is the single writer allowed to replace a cache's limits instead of
// merging into them: its whole job is to remove a bucket that is provably not
// this account's, and a merge would resurrect what it just archived. Routing it
// here anyway keeps the directory owned by one module (the census) and gives the
// repaired file the same canonical `limits` every other writer produces —
// otherwise the very files the repair touched would be the ones that still
// carried a hand-shaped snapshot.
const _usageWrite = require('./usage-cache-write.js');
const { familyOfScopedBucket: _familyOf } = require('./model-family.js');
// «NO 5h LIMIT» OUTLIVES EVERY REBUILD (lane no-5h-window r4, acceptance r3 MAJOR 2). The tombstone is read from the
// TARGET file itself — never from a caller's `prev`, which one caller (repairSidecarsByApiPhase's prevOwn) built
// without it — so this ONE guard, inside the one repair write, covers every rebuild: a 5h bucket read at or before the
// tombstone (an older anchor's) is not the account's any more, and the tombstone is carried (the replace-mode lift
// reads `fiveHourAbsent` back); one read AFTER it is the window back. An emptied remnant (no `fetchedAt`: nothing on
// it claims to be a reading) claims no plan shape either.
// …AND IT IS THE ACCOUNT'S OWN (r5, acceptance r4 #3). A rebuild replaces a snapshot the repair has just judged
// FOREIGN, and a tombstone that came with the foreign readings is theirs: `ownTomb(since)` is the caller's own rule for
// which tombstone predates them (the by-slot repair: laid while the login was alive; the by-window repairs: laid
// before the foreign snapshot was read). A foreign one is never copied onto the account — its own 5h window stands.
function _keepOwnAbsence(cacheDir, key, obj, ownTomb = null) {
  const own = _readCacheJson(_usageWrite.cacheFileFor(cacheDir, key));
  const since = own && !(own.fiveHour && typeof own.fiveHour === 'object') && Number(own.fiveHourAbsent) > 0 ? Number(own.fiveHourAbsent) : 0;
  if (!since || (ownTomb && !ownTomb(since)) || !(Number(obj.fetchedAt) > 0)) return obj;
  if (obj.fiveHour && !(Number(obj.fetchedAt) > since)) delete obj.fiveHour;
  if (!obj.fiveHour) obj.fiveHourAbsent = since;
  return obj;
}
function _writeCacheAtomic(cacheDir, key, obj, ownTomb = null, phaseOf = null) {   // r8421: `phaseOf` = the member's own proven window
  delete obj.limits; // the repaired object states the whole truth about this file
  _keepOwnAbsence(cacheDir, key, obj, ownTomb);
  const r = _usageWrite.writeCacheObject({ cacheDir, key, obj, replace: true, familyOf: _familyOf, source: obj.source || null, phaseOf });
  // L3 (主开发 r8387 MUST 1 / r8421): this raw fallback runs only when the writer refuses (a stored file it cannot read or keep aside torn,
  // this object malformed, no cache folder, or its own write failing) —
  // it writes the legacy shape and is NOT bound by the keep rule (a stated refusal is not carried here; said in the turn-wall line)
  if (!r.ok) { const f = _usageWrite.cacheFileFor(cacheDir, key), text = JSON.stringify(obj); if (!_usageWrite.handText(f, text, { replace: true })) { _writeAtomic(f, text); _usageWrite.noteWritten(f, text, { replace: true }); } } // a repair that cannot write is worse than one that writes a legacy shape (B-360d U3: the folder's kept reply takes it at once)
  // B-574d U2a: A REPAIR THE DISK REFUSED IS NOT DONE. The hub goes by it and writes it when it can, but the ledger of a one-shot must not say «done» for a
  // file that still holds another account's figures after a kill: it throws, as the raw write above always did on such a disk, and is made again at the next start
  if (r.unsaved) throw Object.assign(new Error('the repaired reading is not on the disk yet'), { code: r.unsaved });
  return r.ok;
}
function _appendArchive(archiveDir, name, rows) {
  if (!rows.length) return;
  fs.mkdirSync(archiveDir, { recursive: true });
  fs.appendFileSync(path.join(archiveDir, name), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  DAQ.rewrote(path.join(archiveDir, name));   // a queue of this file (the moved windows': src/archive-roll.js) forgets what it knew of its end
}

/** members: [{id, credsPath, backend, oatMintedAt}] → Map(id → {state, since})
 *  for every member that CANNOT produce a reading and can say since when. A
 *  live login, or a dead one with no recoverable instant, contributes nothing:
 *  this migration only ever acts on proof.
 *
 *  THE QUESTION IS THE ACCOUNT'S, NOT THE FILE'S (2026-09-07 r2, reproduced):
 *  a claude subscription whose local credential dir is wiped but which holds a
 *  valid LONG-LIVED TOKEN (B-211a) is a supported, spawnable, reading-PRODUCING
 *  configuration — `resolveForSpawn` returns `{oatOnly:true, localEnv:
 *  {CLAUDE_CODE_OAUTH_TOKEN}}` and the session still carries `_accountId =
 *  sub-X`, so its readings legitimately land on usage-cache/sub-X.json. Dating
 *  its "death" from the wipe would archive every one of them: measured on a
 *  fixture (creds wiped 5d ago, valid oat, one 1h-old reading) the panel was
 *  rewound to a 6-day-old snapshot, the fresh anchor dropped and the
 *  instance-wide rates.json deleted. `accountLoginState` asks BOTH channels;
 *  the caller supplies `oatMintedAt` from accounts.json (no decryption — the
 *  token's value is irrelevant to "was it alive then"). */
function deathMarkers(members, { now = Date.now() } = {}) {
  const out = new Map();
  for (const m of members || []) {
    if (!m || !m.id || !m.credsPath) continue;
    // MG1: inside a migration a credentials file there and UNREAD throws (never a death dated by a failed read); one that reads
    // and does not parse stays what it is — the login's own state (it cannot produce a reading)
    if (MR.inMigration()) MR.readText(m.credsPath, m.id + '/' + path.basename(m.credsPath));
    const st = accountLoginState(m.credsPath, { now, backend: m.backend || 'claude', oatMintedAt: m.oatMintedAt || null });
    if (st.usable) continue;
    if (!st.since) continue; // dead but undateable ⇒ we can prove nothing about any entry
    out.set(m.id, { state: st.state, since: st.since });
  }
  return out;
}

/** Foreign iff we have a marker for this key AND the entry is newer than the
 *  instant that key stopped being able to produce anything. */
function isForeign(markers, key, ts) {
  const m = key && markers.get(key);
  return !!(m && Number(ts) > m.since);
}

// ── ③ journal backfill ───────────────────────────────────────────────────────
const SWITCH_RE = /\[pool\]\s+per-session switch\s+(\S+)\/(\S+):\s+(\S+?)(?:\s+\([^)]*\))?\s+→\s+(sub-[\w-]+)/;
const POOL_RE = /\[pool\]\s+auto-switch\s+(\S+):\s+(\S+)\s+→\s+(sub-[\w-]+)/;
/** journalctl/syslog prefixes we can date. Anything else is skipped and
 *  COUNTED — a line we cannot place in time is not evidence. */
function _lineTs(line) {
  let m = /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)/.exec(line);
  if (m) { const t = Date.parse(m[1]); if (Number.isFinite(t)) return t; }
  // syslog "Sep 07 18:55:36" — no year; assume the most recent occurrence
  m = /^([A-Z][a-z]{2}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2})/.exec(line);
  if (m) {
    const now = new Date();
    const t = Date.parse(`${m[1]} ${now.getUTCFullYear()}`);
    if (Number.isFinite(t)) return t > now.getTime() + 86400e3 ? Date.parse(`${m[1]} ${now.getUTCFullYear() - 1}`) : t;
  }
  return null;
}
function backfillFromJournal(text, transitions) {
  const res = { lines: 0, undated: 0, recorded: 0 };
  for (const line of String(text || '').split('\n')) {
    const s = SWITCH_RE.exec(line);
    const p = s ? null : POOL_RE.exec(line);
    if (!s && !p) continue;
    res.lines++;
    const at = _lineTs(line);
    if (!at) { res.undated++; continue; }
    // `s[2]` is the WEBUI session key — usage-pool-engine prints the
    // activeSessions loop key ("[pool] per-session switch <pool>/<webuiId>"),
    // which is the same namespace ensureSessionPoolLink records under. That
    // agreement is why the r3 join lives at the READ side (repairAttribution)
    // rather than here: every writer already speaks webui keys, only the
    // attribution log speaks conversation ids.
    const row = s
      ? { sessionId: s[2], poolId: s[1], from: s[3], to: s[4], at, why: 'journal-backfill' }
      : { sessionId: null, poolId: p[1], from: p[2], to: p[3], at, why: 'journal-backfill' };
    if (transitions.record(row)) res.recorded++;
  }
  return res;
}

// ── ② usage-cache repair ────────────────────────────────────────────────────
// The established window is NOT in this list, and not in the snapshot at all
// (r2): it is a fact about WHO the account is, which is exactly why it may not
// live in the object every reading producer rewrites. It has its own sidecar —
// see windowSidecarName in src/reading-lag.js.
const IDENTITY_FIELDS = ['orgUuid', 'orgName', 'orgEmail', 'email', 'name'];
// ORG-LEVEL BILLING FACTS (final verifier, 2026-09-17): `overage` (the org's
// extra-usage status — whether money is being spent NOW, whether the org
// allows it) and `spend` are facts about the ORG, not readings keyed by a
// window, and they are what the spend authorizer's ONLY overage refusal and
// the pool's credits ranking read. A rebuild or an emptying that dropped them
// flipped every unattended turn on an overage-billing account from REFUSE to
// ALLOW until the next event restated it, and turned a usage-credits member
// back into an ordinary candidate on the very boot that shipped the ranking.
// Carried through every rebuild and every emptied remnant like the identity.
const ORG_FIELDS = ['overage', 'spend'];
function _carryOrgFacts(from, to) { for (const k of ORG_FIELDS) if (from && from[k] !== undefined) to[k] = from[k]; return to; }
/** Rebuild a cache snapshot from a surviving anchor (a REAL past reading of
 *  this account, correctly dated) — identity fields are carried over because
 *  they are facts about WHO the account is, not readings.
 *
 *  `window` (r4) = the account's OWN established window, when the caller has
 *  one. Every bucket it can judge must AGREE with it or it does not go into
 *  this account's cache: `accountRemaining`, `weeklyDeadline` and `bucketRems`
 *  all read `cache.scopedWeekly`, so writing another member's model-scoped
 *  bucket here is a misattributed reading that can flip a pool switch — the
 *  2.305.0 class. Omitted (the by-slot repair has no window to check against)
 *  ⇒ nothing is filtered, exactly as before. */
function _cacheFromAnchor(anchor, prev, window = null) {
  const out = {};
  for (const k of IDENTITY_FIELDS) if (prev && prev[k] !== undefined) out[k] = prev[k];
  _carryOrgFacts(prev, out); // the org's billing facts are not readings — they survive the rebuild
  const b = anchor.buckets || {};
  const own = (name) => (window && window.scoped ? window.scoped[String(name || '').toLowerCase()] : null);
  const agrees = (resetsAt, phase) => !window || phase == null || !(Number(resetsAt) > 0) || weeklyNear(resetsAt, phase) !== false;
  // («no 5h limit» is judged where the rebuild is WRITTEN, against the target file's own tombstone: _writeCacheAtomic)
  if (b.fiveHour) out.fiveHour = { utilization: b.fiveHour.u, resetsAt: b.fiveHour.resetsAt || 0, status: 'allowed' };
  if (b.sevenDay && agrees(b.sevenDay.resetsAt, window && window.sevenDay)) out.sevenDay = { utilization: b.sevenDay.u, resetsAt: b.sevenDay.resetsAt || 0, status: 'allowed' };
  const sw = (Array.isArray(b.scopedWeekly) ? b.scopedWeekly : []).filter((s) => s && agrees(s.resetsAt, own(s.name)));
  if (sw.length) {
    out.scopedWeekly = sw.map((s) => ({ name: s.name, utilization: s.u, resetsAt: s.resetsAt || 0 }));
    const asOf = sw.find((s) => s.asOf)?.asOf;
    if (asOf) out.scopedFetchedAt = asOf;
  } else if (window && Array.isArray(prev && prev.scopedWeekly)) {
    // NEVER CLOBBER A KNOWN SCOPED BUCKET WITH AN EMPTY ANSWER (r4). Scoped
    // buckets only ever come from the panel, so most anchors state none — and
    // once the per-bucket move can leave the newest own-window record without
    // one, a rebuild that simply replaces the snapshot DELETES the account's
    // model cap from the object the pool reads. That is the 2.70.0
    // Fable-vanishing class, which is exactly why all three live writers
    // preserve-merge this field; the rebuild now does the same, filtered by the
    // account's own window so the preserve can never carry a foreign bucket
    // forward. Only when a `window` is supplied: `repairUsageCaches` (the
    // by-slot repair) hands a snapshot written AFTER the account's login died,
    // which is provably foreign in whole, and has no window to filter with.
    const keep = prev.scopedWeekly.filter((s) => s && s.name && agrees(s.resetsAt, own(s.name)));
    if (keep.length) {
      out.scopedWeekly = keep.map((s) => ({ name: s.name, utilization: s.utilization, resetsAt: s.resetsAt || 0 }));
      if (typeof prev.scopedFetchedAt === 'number') out.scopedFetchedAt = prev.scopedFetchedAt;
      out.scopedPreservedBy = 'window-repair';   // this half is older than `fetchedAt`, and says so
    }
  }
  out.fetchedAt = anchor.fetchedAt;
  out.source = anchor.source || 'unknown';
  return out;
}

// THE ANCHORS READ OFF THE LOOP (B-1319): the boot's identity repair read the anchor files (their count and size measured on a
// real store by the coordinator) and parsed them in the listen callback — 133 ms in a lane. prefetchAnchorRows reads them through
// fs.promises; the next read of that folder takes them ONCE, and only while every file is still the size + mtime it was read at.
// 主开发 r10703 / r10705 (lane hub-loop-stalls): A ROW BOUND A TURN — a file is read ANCHOR_CHUNK_BYTES at a time through one
// handle and AT MOST ANCHOR_ROWS_A_TURN of its lines are parsed a turn (a line cut by a chunk's edge carried whole; a line JSON
// does not parse skipped, as the synchronous readers skip it), so no file's size holds a turn. The sliced identity repair's own
// fallback (a file whose size or time moved since the prefetch) reads the folder again the same way, off the loop; the
// synchronous _readAnchorFiles stays for the one-shot migration and the other repairs.
const ANCHOR_ROWS_A_TURN = 2000;
// r10901 F2 (lane hub-loop-stalls): NOT READ IS NEVER EMPTY — the repair's evidence (its anchor files, its mismatch archive) ABSENT is no
// evidence; THERE and unreadable ends the run with NO account judged, said once by its kind (never a file's name), read again at the next
// run — on both roads. A judgement over thinner evidence could restamp or empty a reading.
const EVIDENCE_NOT_READ = 'evidence-not-read';
const isAbsent = (e) => !!(e && (e.code === 'ENOENT' || e.code === 'ENOTDIR'));   // migration-reads' own rule
const notReadErr = (kind, e) => Object.assign(new Error(`the identity repair's ${kind} could not be read (${(e && e.code) || 'error'})`), { code: EVIDENCE_NOT_READ, kind });
const absentOrNotRead = (e, what, kind) => { if (isAbsent(e)) return; MR.absentOr(e, what); throw notReadErr(kind, e); };
const _notReadSaid = new Set();
/** a run that could not read its evidence: its report (no account judged), said once per kind until a run reads it */
function _notReadReport(R, e) {
  if (!_notReadSaid.has(e.kind)) { _notReadSaid.add(e.kind); console.warn(`[usage-repair] the identity repair could not read its ${e.kind} — no account judged; it reads again at the next run (said once until a run reads it)`); }
  return { ...R.report, notRead: e.kind };
}
const ANCHOR_CHUNK_BYTES = 1 << 20;
const nextTurn = () => new Promise((r) => setImmediate(r));
const { readExact } = require('./read-exact.js');
let _prefetched = null;
/** THE ROWS OF ONE ndjson FILE, OFF THE LOOP, A ROW BOUND A TURN → { rows, size, mtimeMs } (the size and time its handle stated
 *  before the read) | null (absent); another failure throws (each caller's own rule). The rows are the synchronous readers' rows:
 *  each non-empty line JSON-parsed, a line that does not parse skipped. A turn parses at most `rowsATurn` lines of the chunk in hand
 *  (`step` names that turn for a suite's trace; `next` is the wait between two turns); a chunk is `chunkBytes` read at a time. */
async function _readNdjsonOff(file, { rowsATurn = ANCHOR_ROWS_A_TURN, chunkBytes = ANCHOR_CHUNK_BYTES, next = nextTurn, step = (name, fn) => fn() } = {}) {
  let fh;
  try { fh = await fs.promises.open(file, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; }
  try {
    const st = await fh.stat();
    const rows = [], buf = Buffer.alloc(Math.max(1, Math.min(chunkBytes, st.size || 1)));
    let carry = null, pos = 0, chunk = null, at = 0;
    const batch = () => {   // ONE TURN: at most rowsATurn whole lines of the chunk in hand → true when a full batch left lines behind
      let n = 0;
      for (let nl = chunk.indexOf(10, at); nl >= 0; nl = chunk.indexOf(10, at)) {
        if (nl > at) { try { rows.push(JSON.parse(chunk.toString('utf8', at, nl))); } catch { } n++; }
        at = nl + 1;
        if (n >= rowsATurn) return true;
      }
      return false;
    };
    for (;;) {
      const bytesRead = await readExact(fh, buf, 0, buf.length, pos);   // the counted reader (the short-read law): the count it read
      if (!bytesRead) break;
      pos += bytesRead;
      chunk = carry ? Buffer.concat([carry, buf.subarray(0, bytesRead)]) : buf.subarray(0, bytesRead);
      carry = null; at = 0;
      while (step('identity-repair', batch)) await next();
      if (at < chunk.length) carry = Buffer.from(chunk.subarray(at));   // a copy: the read buffer is used again
    }
    if (carry && carry.length) step('identity-repair', () => { try { rows.push(JSON.parse(carry.toString('utf8'))); } catch { } });
    return { rows, size: st.size, mtimeMs: st.mtimeMs };
  } finally { try { await fh.close(); } catch (e) { console.warn(`[usage-repair] ${file}: its read handle did not close (${(e && e.code) || e})`); } }
}
async function prefetchAnchorRows(anchorsDir, { next = nextTurn, rowsATurn = ANCHOR_ROWS_A_TURN, chunkBytes = ANCHOR_CHUNK_BYTES, step } = {}) {
  const files = [];
  let names = [];
  try { names = (await fs.promises.readdir(anchorsDir)).filter((f) => /^anchors-.*\.ndjson$/.test(f)); } catch { _prefetched = null; return 0; }
  for (const fn of names) {
    const fp = path.join(anchorsDir, fn);
    let got = null; try { got = await _readNdjsonOff(fp, { rowsATurn, chunkBytes, next, step }); } catch { continue; }
    if (!got) continue;   // gone since the folder was listed: skipped, as a failed read was
    files.push({ file: fp, name: fn, rows: got.rows, size: got.size, mtimeMs: got.mtimeMs });
    await next();
  }
  _prefetched = { dir: anchorsDir, names, files };
  return files.length;
}
/** THE SLICED REPAIR's READ OF THE FOLDER (_readAnchorFiles' twin, off the loop): the prefetched rows, ONCE, while every file is
 *  still the size + mtime it was read at (each stat'd off the loop); else every file read again by _readNdjsonOff. */
async function _anchorFilesOff(anchorsDir, read) {
  let names = [];
  try { names = (await fs.promises.readdir(anchorsDir)).filter((f) => /^anchors-.*\.ndjson$/.test(f)); } catch (e) { absentOrNotRead(e, 'usage-anchors', 'anchor files'); return []; }
  const pre = _prefetched; _prefetched = null;
  if (pre && pre.dir === anchorsDir && pre.files.length === names.length && names.every((n, i) => n === pre.names[i])) {
    let same = true;
    for (const f of pre.files) { try { const st = await fs.promises.stat(f.file); if (st.size !== f.size || st.mtimeMs !== f.mtimeMs) { same = false; break; } } catch { same = false; break; } }
    if (same) return pre.files.map(({ file, name, rows }) => ({ file, name, rows }));
  }
  const files = [];
  for (const fn of names) {
    const fp = path.join(anchorsDir, fn);
    let got = null; try { got = await _readNdjsonOff(fp, read); } catch (e) { absentOrNotRead(e, fp, 'anchor files'); continue; }
    if (got) files.push({ file: fp, name: fn, rows: got.rows });
  }
  return files;
}
/** Every anchor record across every anchors-*.ndjson (used both for the repair
 *  and to find a surviving reading to restore a cache from). */
function _readAnchorFiles(anchorsDir, { strict = false } = {}) {   // strict: the repair's own read (r10901 F2) — there and unreadable throws
  const files = [];
  let names = [];
  try { names = fs.readdirSync(anchorsDir).filter((f) => /^anchors-.*\.ndjson$/.test(f)); } catch (e) { if (strict) absentOrNotRead(e, 'usage-anchors', 'anchor files'); else MR.absentOr(e, 'usage-anchors'); return files; }
  const pre = _prefetched; _prefetched = null;
  if (pre && pre.dir === anchorsDir && pre.files.length === names.length && names.every((n, i) => n === pre.names[i])
    && pre.files.every((f) => { try { const st = fs.statSync(f.file); return st.size === f.size && st.mtimeMs === f.mtimeMs; } catch { return false; } })) {
    return pre.files.map(({ file, name, rows }) => ({ file, name, rows }));
  }
  for (const fn of names) {
    const fp = path.join(anchorsDir, fn);
    let txt = ''; try { txt = fs.readFileSync(fp, 'utf-8'); } catch (e) { if (strict) absentOrNotRead(e, fp, 'anchor files'); else MR.absentOr(e, fp); continue; }
    const rows = [];
    for (const line of txt.split('\n')) {
      if (!line) continue;
      let r; try { r = JSON.parse(line); } catch { continue; }
      rows.push(r);
    }
    files.push({ file: fp, name: fn, rows });
  }
  return files;
}

function repairUsageCaches({ cacheDir, archiveDir, markers, anchorFiles, id }) {
  const res = { scanned: 0, foreign: 0, restored: 0, blanked: 0 };
  let names = [];
  try { names = _usageWrite.listCacheDir(cacheDir).filter((f) => f.endsWith('.json') && f !== '__models__.json'); } catch (e) { MR.absentOr(e, 'usage-cache'); return res; }
  for (const fn of names) {
    const key = fn.slice(0, -5);
    const marker = markers.get(key);
    if (!marker) continue;
    const fp = path.join(cacheDir, fn);
    const cur = _readCacheJson(fp);
    if (!cur || typeof cur.fetchedAt !== 'number') continue;
    res.scanned++;
    if (!isForeign(markers, key, cur.fetchedAt)) continue;
    res.foreign++;
    _appendArchive(archiveDir, 'readings-foreign-usage-cache.ndjson', [{
      migration: id, at: Date.now(), store: 'usage-cache', key,
      reason: `written ${new Date(cur.fetchedAt).toISOString()}, after this account's login was ${marker.state} at ${new Date(marker.since).toISOString()}`,
      entry: cur,
    }]);
    // Restore the newest anchor of this account that predates the death — a
    // real past reading, correctly dated. There is no way to RE-ATTRIBUTE the
    // foreign snapshot (a cache file records no session), so it is archived.
    let best = null;
    for (const f of anchorFiles) {
      for (const r of f.rows) {
        if (!r || (r.accountId ?? '__global__') !== key) continue;
        if (!(Number(r.fetchedAt) > 0) || r.fetchedAt > marker.since) continue;
        if (!best || r.fetchedAt > best.fetchedAt) best = r;
      }
    }
    // a tombstone laid after the login died came with the foreign readings (isForeign's own rule) — never the account's
    if (best) { _writeCacheAtomic(cacheDir, key, _cacheFromAnchor(best, cur), (since) => since <= marker.since); res.restored++; }
    else {
      // identity only: no bucket, no fetchedAt ⇒ nothing claims to be a reading
      const remnant = {};
      for (const k of IDENTITY_FIELDS) if (cur[k] !== undefined) remnant[k] = cur[k];
      remnant.repairedBy = id; remnant.staleSince = marker.since;
      _writeCacheAtomic(cacheDir, key, remnant); res.blanked++;
    }
  }
  return res;
}

// ── ② anchors repair (+ the estimator's learning chain) ─────────────────────
function repairAnchors({ anchorsDir, archiveDir, markers, anchorFiles, id }) {
  const res = { files: 0, dropped: 0, voided: 0 };
  try {
  for (const f of anchorFiles) {
    const keep = [], drop = [];
    for (const r of f.rows) {
      if (isForeign(markers, r.accountId ?? '__global__', r.fetchedAt)) drop.push(r); else keep.push(r);
    }
    if (!drop.length) continue;
    res.files++; res.dropped += drop.length;
    const marks = drop.map((r) => ({
      migration: id, at: Date.now(), store: 'usage-anchors', file: f.name,
      reason: `anchor of ${r.accountId || '__global__'} recorded ${new Date(r.fetchedAt).toISOString()}, after that login was ${markers.get(r.accountId ?? '__global__').state} at ${new Date(markers.get(r.accountId ?? '__global__').since).toISOString()}`,
      entry: r,
    }));
    _appendArchive(archiveDir, 'readings-foreign-anchors.ndjson', marks);
    // Re-chain: the record FOLLOWING a removed one has a dangling
    // prevFetchedAt and a costSince measured over an interval whose endpoint
    // we just deleted. Rewire prevFetchedAt to the surviving predecessor and
    // VOID costSince — extractPairs already skips a record with no costSince,
    // so nothing learns from an interval we can no longer cost. (Voiding is
    // the honest move: the cost is real, the Δu is not.)
    keep.sort((a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0));
    const dropped = new Set(drop.map((r) => r.fetchedAt));
    for (let i = 0; i < keep.length; i++) {
      const r = keep[i];
      if (r.prevFetchedAt == null || !dropped.has(r.prevFetchedAt)) continue;
      const prev = i > 0 ? keep[i - 1] : null;
      r.prevFetchedAt = prev ? prev.fetchedAt : null;
      r.elapsedSec = prev ? Math.round((r.fetchedAt - prev.fetchedAt) / 1000) : null;
      r.costSince = null;
      r.repairedBy = id;
      res.voided++;
    }
    _writeAtomic(f.file, keep.map((r) => JSON.stringify(r)).join('\n') + (keep.length ? '\n' : ''));
    f.rows = keep;
  }
  } finally {
    // B-360d U1 (r1976 (e)): the anchors stores of this process keep each file's last line — a rewrite says so in a finally: one that
    // throws halfway (a full disk) still says the files it already rewrote
    if (res.files) require('./usage-anchors.js').noteAnchorsRewritten(anchorsDir);
  }
  // The learned rates are DERIVED from the pairs we just changed — archive the
  // snapshot and drop it so the estimator re-learns from the cleaned anchors.
  if (res.dropped) {
    const rates = path.join(anchorsDir, 'rates.json');
    const cur = _readJson(rates);
    if (cur) {
      _appendArchive(archiveDir, 'readings-foreign-rates.ndjson', [{ migration: id, at: Date.now(), store: 'usage-anchors/rates.json', reason: 'learned from anchors that included foreign readings — re-learned from the cleaned set', entry: cur }]);
      try { fs.unlinkSync(rates); } catch { }
      res.ratesReset = true;
    }
  }
  return res;
}

// ── ① + ② attribution repair (the only store whose entries NAME a session) ──
/** THE JOIN THE TWO STORES DID NOT HAVE (2026-09-07 r3, reproduced).
 *
 *  The transition ledger is keyed by the WEBUI session key (`sess-<seq>-<ms>`)
 *  — that is what `ensureSessionPoolLink` is called with, what the daemon's
 *  link basename spells, and what the engine's journal line prints. The
 *  attribution log is keyed by the CLAUDE CONVERSATION id (a UUID) — that is
 *  what `recordUsageAttribution` receives. Looking one up with the other's key
 *  can never match a session-scoped row, so every plan-C conversation silently
 *  fell through to the POOL DEFAULT's answer, and that answer was written into
 *  the live store: a conversation's spend moved to a member its own credential
 *  link was never on.
 *
 *  Translating here (rather than recording both ids on the row) is deliberate:
 *  a row is written at the instant a LINK moves, and at spawn the conversation
 *  id does not exist yet; the daemon's sealed-orders reflex and the journal
 *  backfill have only the link path / the printed webui id. session-meta holds
 *  the mapping for every one of them, uniformly and after the fact.
 *
 *  ONE CONVERSATION, MANY WEBUI KEYS: a resume or fork carries the same
 *  claudeSessionId under a new `sess-…`, so this is one-to-MANY over time. We
 *  return every candidate whose key is not NEWER than the entry (the key
 *  embeds its own creation ms), and `slotAt` picks the latest matching row —
 *  i.e. the session that was actually live at that instant. A key we cannot
 *  date is always a candidate (fixtures, hand-written keys).
 *
 *  @returns Map(claudeSessionId → [{key, at}])  */
function _sessionKeyMap(dataDir) {
  const out = new Map();
  const dir = path.join(dataDir, 'session-meta');
  let files = [];
  try { files = fs.readdirSync(dir); } catch (e) { MR.absentOr(e, dir); return out; }
  for (const fn of files) {
    if (!fn.endsWith('.json')) continue;
    const m = _readJson(path.join(dir, fn));
    if (!m) continue;
    const sid = m.claudeSessionId || m.backendSessionId;
    if (!sid) continue;
    // the meta FILE is `cw-<seq>-<ms>.json`; the session key is
    // `sess-<seq>-<ms>` (ws-create derives one from the other — 2.304.0, "the
    // socket name is DERIVED FROM THE ID"), so the key is recoverable from the
    // filename alone and does not depend on any field being persisted.
    const base = fn.slice(0, -5);
    if (!/^cw-\d+-\d+$/.test(base)) continue;
    const key = 'sess-' + base.slice('cw-'.length);
    const at = Number(base.slice(base.lastIndexOf('-') + 1)) || null;
    const list = out.get(sid) || [];
    list.push({ key, at });
    out.set(sid, list);
  }
  return out;
}
/** Every webui key that could have been carrying conversation `sid` at `ts`. */
function sessionKeysFor(keyMap, sid, ts) {
  const list = (keyMap && keyMap.get(sid)) || [];
  return list.filter((e) => e.at == null || e.at <= ts).map((e) => e.key);
}

function repairAttribution({ dataDir, historyDir, archiveDir, markers, transitions, id }) {
  const res = { scanned: 0, foreign: 0, reattributed: 0, archived: 0, emptied: 0, unjoinable: 0 };
  const fp = path.join(historyDir, 'attribution.ndjson');
  _queuedFirst(fp);
  let txt = ''; try { txt = fs.readFileSync(fp, 'utf-8'); } catch (e) { MR.absentOr(e, fp); return res; }
  const keyMap = _sessionKeyMap(dataDir || path.dirname(historyDir));
  const out = [], archived = [];
  // Which conversations LOSE their last entry here (2026-09-07 r2) — see the
  // note at the re-bake hand-off below.
  const sidsBefore = new Set(), sidsKept = new Set();
  let dirty = false;
  for (const line of txt.split('\n')) {
    if (!line) continue;
    let r; try { r = JSON.parse(line); } catch { out.push(line); continue; }
    res.scanned++;
    if (r.sid) sidsBefore.add(r.sid);
    if (!isForeign(markers, r.acct, r.ts)) { out.push(line); if (r.sid) sidsKept.add(r.sid); continue; }
    res.foreign++;
    const m = markers.get(r.acct);
    // ① the transition ledger is the ONLY thing that can say where this
    // conversation really was at that instant. Present (or backfilled from a
    // journal) ⇒ re-attribute; absent ⇒ archive, which makes the by-time walk
    // fall back to this session's previous, un-refuted entry.
    //
    // The ledger speaks WEBUI keys and this entry names a CONVERSATION, so the
    // lookup goes through the session-meta join above. Only a SESSION-SCOPED
    // row may rewrite a stored fact (2026-09-07 r3): the pool default is the
    // right answer for a conversation that had no link of its own, and we
    // cannot prove that about a historical entry — substituting it moved a
    // conversation's spend onto a member its own link was never on. Unjoinable
    // and default-only entries are ARCHIVED, which is the honest outcome the
    // ledger's "unknown, never agreement" contract already promises.
    const keys = sessionKeysFor(keyMap, r.sid, r.ts);
    const slot = (transitions && keys.length) ? transitions.slotAt(keys, r.ts, { poolId: r.pool || null }) : null;
    const usable = slot && slot.scope === 'session' && !slot.ownLinkUnknown;
    if (usable && slot.id && slot.id !== r.acct && !isForeign(markers, slot.id, r.ts)) {
      archived.push({ migration: id, at: Date.now(), store: 'attribution', reason: `re-attributed to ${slot.id} (slot transition at ${new Date(slot.at).toISOString()}, scope ${slot.scope}, via session ${keys.join('/')})`, entry: r });
      out.push(JSON.stringify({ ...r, acct: slot.id, repairedBy: id }));
      if (r.sid) sidsKept.add(r.sid);
      res.reattributed++; dirty = true;
      continue;
    }
    if (!keys.length) res.unjoinable++;
    const why = !keys.length
      ? 'no webui session key for this conversation (session-meta is gone) ⇒ the ledger cannot be asked about it'
      : slot && slot.unplaced ? 'the slot ledger says it had no member then (unplaced: its account removed, none of its provider left to take it)'   // B-87fd (3) (A)
      : slot ? 'only the POOL DEFAULT answers for it — its own link is unknown, and the default is not evidence about a conversation that may have had one'
        : 'no slot transition on record';
    archived.push({ migration: id, at: Date.now(), store: 'attribution', reason: `attributed to ${r.acct} at ${new Date(r.ts).toISOString()}, after that login was ${m.state} at ${new Date(m.since).toISOString()}; ${why} ⇒ cannot re-attribute`, entry: r });
    res.archived++; dirty = true;
  }
  if (dirty) {
    // (B-f276, lane lg-providers s1126) THE EMPTIED LIST FIRST — read through the store-read law BEFORE any write of this repair
    // (the archive, the map, the list, the marker): a list that cannot be read, or whose bytes do not parse, refuses the whole repair
    // here, nothing written (in the migration MR.absentOr makes it «not run» and the next start runs it whole — after the map's rewrite
    // its re-run would no longer see the conversations it empties, and their spend would stay on the refuted account); its write
    // lands BEFORE the map's and is not swallowed (a failed write stops the repair before the map and the marker move)
    const emptied = [...sidsBefore].filter((sid) => !sidsKept.has(sid));
    res.emptied = emptied.length;
    if (emptied.length) {
      const f = path.join(historyDir, '.attrib-emptied.json');
      let read; try { read = { text: fs.readFileSync(f, 'utf-8') }; } catch (e) { read = { error: e }; }
      const a = SR.storeAnswer(read, { valid: Array.isArray });
      if (!a.writable) {
        // (r5060 (c)) TORN, this store's own sentence: the generic «move it aside» is the harm itself here — moved away, the list reads as
        // «no conversation emptied» and their spend stays on the refuted account
        if (a.state === 'corrupt' && MR.inMigration()) throw Object.assign(new Error('usage-history/.attrib-emptied.json is there and its bytes do not parse — not run: restore it from a copy; moved away it would read as «no conversation emptied» and their spend would stay on the refuted account; the next start runs it again'), { code: MR.CODE });
        MR.absentOr(a.error || new SyntaxError(a.why || 'did not parse'), f); res.emptiedHeld = a.code || a.state; return res;
      }
      const merged = [...new Set([...(a.state === 'data' ? a.value : []), ...emptied])].slice(-20000);
      _writeAtomic(f, JSON.stringify(merged));
    }
    // THE HAND-OFF TO THE RE-BAKE cleared next, still before the archive and the map: a removal that fails (anything but «not there»)
    // refuses the repair (in its migration: «not run»), and a crash after the map's rewrite can no longer leave the marker in place
    // with nothing left for a re-run to repair
    try { fs.unlinkSync(path.join(historyDir, '.attrib-rebake-v1')); } catch (e) { if (!(e && e.code === 'ENOENT')) { MR.absentOr(e, path.join(historyDir, '.attrib-rebake-v1')); res.markerHeld = (e && e.code) || 'unlink'; return res; } }
    _appendArchive(archiveDir, 'readings-foreign-attribution.ndjson', archived);
    _writeAtomic(fp, out.join('\n') + (out.length ? '\n' : ''));
    DAQ.rewrote(fp);   // the kept attribution map reads the log again (src/usage-history.js _attribMap)
    // HAND-OFF TO THE RE-BAKE. The baked ledger events carry the acct this
    // walk produced, so clearing the one-shot marker makes UsageHistory's own
    // re-bake recompute them from the cleaned walk on the next scan.
    // …EXCEPT for a conversation whose entries were ALL archived (2026-09-07
    // r2, reproduced): the re-bake only recomputes `if (e.sid && attrib[e.sid])`
    // — a deliberate rule from when the baked value came from the WALK ("for
    // sids without any, the baked value is the only record we have"). After
    // this repair that is no longer true: those events carry the value the
    // REFUTED attribution wrote, and the sid is now absent from the map, so
    // they would keep the dead account forever. Such sids exist by
    // construction — the old OTel corrective record fired whenever the
    // observation disagreed with `attribAt`, which answers acct:null for a sid
    // with no entries, so a conversation's FIRST and only entry could be a
    // corrective one. Name them for the re-bake; `_acctAt` then falls back to
    // session-meta (the pool/account the session was created with — a fact we
    // still hold), which is exactly the un-refuted answer.
    // The list is APPENDED and kept: it stays true (those sids have no
    // attribution entries), so any later re-bake generation inherits it.
    // (the list itself is read and written FIRST, above — before the archive and the map: B-f276, lane lg-providers s1126; the marker too)
  }
  return res;
}

/** THE repair. Pure orchestration over the four stores; returns a report the
 *  migration logs. Never throws on a missing store — an instance that has
 *  never pooled has nothing to repair. */
function repairReadings({ dataDir, members, transitions, id = 'readings-by-slot', now = Date.now(), journalText = null }) {
  const archiveDir = path.join(dataDir, 'archive');
  const report = { id, at: now, journal: null, markers: [], caches: null, anchors: null, attribution: null };
  if (journalText && transitions) report.journal = backfillFromJournal(journalText, transitions);
  const anchorsDir = path.join(dataDir, 'usage-anchors'), historyDir = path.join(dataDir, 'usage-history');
  _queuedFirst(path.join(dataDir, 'slot-transitions.jsonl'), anchorsDir, path.join(historyDir, 'attribution.ndjson'));   // before the first write: the journal's moves too, on disk before this migration is
  const markers = deathMarkers(members, { now });
  report.markers = [...markers].map(([k, v]) => ({ key: k, state: v.state, since: v.since }));
  const anchorFiles = _readAnchorFiles(anchorsDir);
  if (markers.size) {
    report.caches = repairUsageCaches({ cacheDir: path.join(dataDir, 'usage-cache'), archiveDir, markers, anchorFiles, id });
    report.anchors = repairAnchors({ anchorsDir, archiveDir, markers, anchorFiles, id });
  }
  report.attribution = repairAttribution({ dataDir, historyDir, archiveDir, markers, transitions, id });
  return report;
}

/** The optional frozen journal an operator can drop in (journalctl is not
 *  readable from a boot migration). First match wins. */
function findJournal(dataDir) {
  const cands = [path.join(dataDir, 'pool-journal.log')];
  try {
    for (const f of fs.readdirSync(path.join(dataDir, 'archive'))) {
      if (/^pool-journal.*\.log$/.test(f)) cands.push(path.join(dataDir, 'archive', f));
    }
  } catch (e) { MR.absentOr(e, 'archive'); }
  for (const c of cands) { try { if (fs.statSync(c).isFile()) return c; } catch (e) { MR.absentOr(e, c); } }
  return null;
}

// ── ④ THE WINDOW REPAIR (inc-mts8a8mr-ulmm, 2026-09-08) ─────────────────────
// The 2026-09-07 repair could only act where a member's own credential file
// DATED its death — on a real store that was very few members (by the
// migration's own log), so every entry mis-filed BETWEEN TWO LOGGED-IN members
// survived it, invisible by construction: that is the "silent half" its own
// header names.
//
// The reading itself carries the evidence that repair lacked. A weekly reset is
// an account property — read over a real store's whole corpus, each identity
// has exactly ONE weekly reset phase, stable across the period, and the
// phases are all distinct; a roll
// moves `resetsAt` by exactly one week, so the PHASE survives it. An entry
// whose weekly phase is not its stream's is therefore provably not that
// account's, whatever the account's login was doing at the time.
//
// STRICTLY EVIDENCE-LED, like ②: an identity establishes its window only from
// its OWN on-demand (panel) readings — the producer whose key and credential
// dir are one decision — and only with enough of them to be a fact rather than
// a coincidence. Candidates for RE-FILING are further restricted to identities
// whose account is still on the roster: a removed subscription cannot receive
// readings, and on a real store a removed account shared a live account's weekly
// phase, which would make every genuinely re-filable entry ambiguous.
const MIN_OWN_READINGS = 5;   // fewer than this is a coincidence, not a window
const OWN_DOMINANCE = 0.9;    // a stream whose own panel readings disagree with themselves establishes nothing
const { weeklyNear, weeklyPhase, windowOf, windowFingerprint, apiWindowSidecarName, decideReadingTarget } = require('./reading-lag.js');
// THE `.window-` SIDECAR is written ONLY through its owner's ONE writer, producer mandatory (lane oat-identity-fix-r3,
// verify r3 F-R2: this file's own atomic write stamped it with no producer — hourly, on every row — and the census that
// listed writers by hand never saw it). The writer carries the row's identity a non-login stamp replaces.
const windowStamp = require('./window-stamp.js');
const { stampProducer } = require('./oat-identity-model.js');
/** `repair:<source>` — the producer of the stamp the repair AGREED with (the phase is that stamp's, re-dated) */
function repairSourceOf(sc) { const c = stampProducer(sc); return 'repair:' + (c === 'login' ? 'login' : c === 'token' ? (/^oat:(\d+|\?)$/.test(sc.producer) ? sc.producer : 'oat:?') : (c || 'legacy')); }
// The identity a usage-cache FILE belongs to, and the slug its anchor stream is
// named with — both taken from the producer rather than re-spelled here (r5).
const { identityKeyFor, anchorSlug } = require('./usage-anchors.js');

/** Tally one weekly `resetsAt` into a phase histogram, merging the ±60 s wobble
 *  the panel and the event stream spell the SAME window with. Keeps the newest
 *  actual value per phase so a rolled window is quoted at its current instant. */
function _tallyPhase(hist, resetsAt, at) {
  let hit = null;
  for (const p of hist.keys()) if (weeklyNear(p, resetsAt)) { hit = p; break; }
  const k = hit == null ? weeklyPhase(resetsAt) : hit;
  const cur = hist.get(k) || { n: 0, resetsAt, at: 0 };
  cur.n++;
  if ((at || 0) >= cur.at) { cur.at = at || 0; cur.resetsAt = resetsAt; }
  hist.set(k, cur);
  return cur;
}
/** The dominant phase of a histogram, or null when the evidence is too thin or
 *  too split to be a fingerprint (the same two thresholds everywhere). */
function _dominant(hist) {
  const total = [...hist.values()].reduce((a, b) => a + b.n, 0);
  if (!total) return null;
  const [phase, top] = [...hist.entries()].sort((a, b) => b[1].n - a[1].n)[0];
  if (top.n < MIN_OWN_READINGS || top.n / total < OWN_DOMINANCE) return null;
  return { phase, resetsAt: top.resetsAt, n: top.n, total };
}

/** identityKey → {window, accountId, phase, n, total} from that stream's OWN
 *  on-demand readings. `roster` (account ids) decides who may RECEIVE a
 *  re-filed entry; every stream is still a SUBJECT of the check.
 *
 *  THE SCOPED HALF IS EVIDENCE TOO (r4, reproduced on a copy of a real store).
 *  The first spelling established only `{sevenDay, fiveHour:null, scoped:{}}` —
 *  it THREW AWAY the model-scoped weekly buckets, which are the other half of
 *  what a reading states about itself. That is not a smaller check, it is a
 *  BLIND one: anchors of a real store carry a foreign 7d ON TOP OF the
 *  stream's OWN Fable bucket (the shape a mis-keyed statusline write makes —
 *  it rewrites {5h,7d} from its payload and PRESERVES the file's existing
 *  scopedWeekly), so deciding on the 7d alone moved those records — Fable bucket
 *  and all — onto an account whose Fable window they contradict, and
 *  `repairCachesByWindow` then rebuilt a cache from one of them. The repair
 *  was manufacturing the 2.305.0 scoped-bucket misattribution it exists to
 *  clean up.
 *  Read on the same corpus, a scoped weekly is exactly as much of an
 *  account fingerprint as the 7d: every identity's own on-demand Fable phase
 *  is its own 7d phase (every cluster inside the ±120 s tolerance), and the
 *  phases are distinct. So each
 *  scoped bucket gets the SAME evidence-led treatment as the 7d: its own
 *  histogram over the stream's own panel readings, and it establishes nothing
 *  unless it clears MIN_OWN_READINGS and OWN_DOMINANCE on its own. */
function establishedWindows(anchorFiles, { roster = null } = {}) {
  const out = new Map();
  for (const f of anchorFiles) {
    const buckets = new Map();   // representative 7d phase → {n, resetsAt, at}
    const scoped = new Map();    // lowercased bucket name → its own histogram
    const accts = new Map();
    for (const r of f.rows) {
      if (!r) continue;
      accts.set(r.accountId || '__global__', (accts.get(r.accountId || '__global__') || 0) + 1);
      if (r.source !== 'on-demand' && r.source !== 'on-demand-held') continue;   // B-ff9d: a held account's panel read on its machine is that account's own panel reading (it was stamped 'on-demand' before)
      const ra = r.buckets?.sevenDay?.resetsAt;
      if (ra) _tallyPhase(buckets, ra, r.fetchedAt);
      for (const s of (Array.isArray(r.buckets?.scopedWeekly) ? r.buckets.scopedWeekly : [])) {
        if (!s || !s.name || !(Number(s.resetsAt) > 0)) continue;
        const nm = String(s.name).toLowerCase();   // windowOf lowercases too — one namespace
        if (!scoped.has(nm)) scoped.set(nm, new Map());
        _tallyPhase(scoped.get(nm), Number(s.resetsAt), r.fetchedAt);
      }
    }
    const top = _dominant(buckets);
    if (!top) continue;
    const accountId = [...accts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const sc = {};
    const scMeta = {};
    for (const [nm, hist] of scoped) {
      const d = _dominant(hist);
      if (!d) continue;                        // thin or split ⇒ no claim about this bucket
      sc[nm] = d.resetsAt; scMeta[nm] = { phase: d.phase, n: d.n, of: d.total };
    }
    out.set(f.name.replace(/^anchors-|\.ndjson$/g, ''), {
      file: f, phase: top.phase, n: top.n, total: top.total, accountId, scoped: scMeta,
      window: { sevenDay: top.resetsAt, fiveHour: null, scoped: sc },
      canReceive: !roster || roster.includes(accountId),
    });
  }
  return out;
}

/** ONE bucket's verdict, asked with a window carrying NOTHING BUT that bucket,
 *  so a bucket can never speak for another one in the same record.
 *  `target` = the identity this bucket proves it belongs to (the stream itself
 *  when it agrees), or null when nothing can be proven. */
function _bucketVerdict(ident, bucketWindow, allWindows) {
  const d = decideReadingTarget({ key: ident, readingWindow: bucketWindow, windows: allWindows });
  return { ...d, target: d.action === 'write' ? ident : d.action === 'refile' ? d.key : null };
}
/** WHY THIS BUCKET DID NOT TRAVEL. `decideReadingTarget`'s own `reason` answers
 *  "does this bucket belong to the stream it is sitting in" — a DIFFERENT
 *  question, so quoting it here would file a line saying "window matches the
 *  target" under a bucket that was dropped (on a real store nearly every
 *  drop line said exactly that). A reason string is an assertion about the
 *  system, and the assertion this line makes is about the DESTINATION. */
function _dropReason(v, dest, ident) {
  if (!v) return `states no weekly window, so it cannot be shown to be ${dest}'s`;
  if (v.target === ident) return `its weekly window is ${ident}'s, not ${dest}'s — it did not travel with the record`;
  if (v.target) return `its weekly window is ${v.target}'s, not ${dest}'s — it did not travel with the record`;
  return `its weekly window matches no account that may receive readings, so it cannot be shown to be ${dest}'s (${v.reason})`;
}
/** THE PRIMARY HALF IS DECIDED ON THE RECORD'S BUCKETS, NOT ON THE WINDOW
 *  (r5, reproduced). {5h, 7d} is one payload so they leave together, but the
 *  lines were written off `win` — the DATED view — so a record whose primary
 *  half states no `resetsAt` had it silently deleted from the moved row: no
 *  drop line, `bucketsArchived: 0`, counted as a WHOLE re-file, and the
 *  placeholder reason `'window'` in the journal and the archive. That shape is
 *  ordinary: `vibespace-usage` writes `{u: 0}` with no window for an absent
 *  bucket and `maybeRecord` keeps the utilization, and on a real store
 *  many anchors carry an undated primary bucket beside a dated scoped one.
 *  An undated bucket can be neither confirmed nor refused, so it RIDES ALONG
 *  while the record stays — but moving it is a positive claim about an account
 *  it cannot be shown to belong to, which is the whole class of defect this
 *  repair is made of. So every primary bucket the record actually STATES gets
 *  its own archived line, dated or not, and the move is counted PARTIAL. */
function _primaryDrops(prim, dest, ident, buckets) {
  const b = buckets || {};
  const out = [];
  if (b.sevenDay) out.push({ bucket: 'sevenDay', reason: (Number(b.sevenDay.resetsAt) > 0 && prim) ? _dropReason(prim, dest, ident) : _dropReason(null, dest, ident) });
  if (b.fiveHour) {
    out.push({
      bucket: 'fiveHour',
      reason: `a five-hour window names a TIME, not an account, and the seven-day half it travels with ${b.sevenDay ? `is not ${dest}'s` : `is absent from this record`} — it cannot be shown to be ${dest}'s`,
    });
  }
  return out;
}

/** Re-file or archive every anchor whose window is not its stream's, then
 *  re-chain what that broke. A moved record is INSERTED IN TIME ORDER into the
 *  owning stream with `prevFetchedAt`/`costSince` voided: its Δu is real for
 *  that account but the cost interval it was measured over is not, and
 *  `extractPairs` pairs on the explicit chain, so an unchained record teaches
 *  nothing and breaks nothing (it is data, kept, never a forged pair).
 *
 *  PER BUCKET, NEVER WHOLESALE (r4, reproduced on a copy of a real store).
 *  An anchor is a snapshot of a usage-cache FILE, and that file is written by
 *  more than one producer: the statusline rewrites {5h, 7d} from its own
 *  payload and PRESERVES whatever `scopedWeekly` the file already held (it has
 *  no scoped buckets of its own — the 2.70.0 Fable-vanishing rule). So a
 *  reading that landed on the wrong key before the window guard existed leaves
 *  a record that is ITSELF A MIX: another account's 7d sitting on top of this
 *  stream's own Fable bucket. Measured here: 444 such records, against 32 whose
 *  halves are both foreign and 4466 clean ones. Handing the whole window to
 *  `decideReadingTarget` decided on the 7d alone (the scoped half could not
 *  even be compared, because `establishedWindows` was discarding it) and moved
 *  443 records — Fable bucket and all — onto an account whose Fable window they
 *  contradict; `repairCachesByWindow` then rebuilt a cache from one of them and
 *  wrote another member's model-scoped bucket, `resetsAt` and `scopedFetchedAt`
 *  over the target's own. `accountRemaining` / `weeklyDeadline` / `bucketRems`
 *  all read `cache.scopedWeekly`, so the repair was manufacturing exactly the
 *  2.305.0 scoped-bucket misattribution it exists to clean up.
 *
 *  Each bucket is therefore disposed of BY ITS OWN EVIDENCE:
 *    · the PRIMARY half is {5h, 7d} — one payload, one producer, one
 *      credential — so the 5h travels with the 7d and never alone (a 5-hour
 *      window names a TIME, not an account, and can prove nothing by itself);
 *    · every scoped weekly bucket is judged on its own phase;
 *    · the RECORD follows its primary half, and carries ONLY the buckets that
 *      agree with wherever it lands. Every other bucket is archived with its
 *      own reason — the archive line keeps the ORIGINAL WHOLE RECORD, so
 *      nothing is destroyed and the offline corpus can still re-derive it;
 *    · a record with no agreeing bucket at all is archived, not moved. */
function repairAnchorsByWindow({ anchorsDir, archiveDir, anchorFiles, windows, id, now = Date.now() }) {
  const res = { streams: 0, refiled: 0, refiledWhole: 0, refiledPartial: 0, stripped: 0, bucketsArchived: 0, archived: 0, voided: 0, ratesReset: false, byTarget: {} };
  const receivers = [...windows.entries()].filter(([, w]) => w.canReceive);
  const winMap = {}; for (const [k, w] of receivers) winMap[k] = w.window;
  const moves = new Map();  // target identityKey → [rows]
  const archived = [];
  const touched = new Set();
  for (const [ident, info] of windows) {
    const f = info.file;
    const keep = [], gone = [];
    for (const r of f.rows) {
      const win = windowOf(r.buckets || {});
      const sw = Array.isArray(r.buckets?.scopedWeekly) ? r.buckets.scopedWeekly : [];
      const names = Object.keys(win.scoped);
      if (!win.sevenDay && !names.length) { keep.push(r); continue; }  // no weekly evidence at all — nothing to judge
      const all = { ...winMap, [ident]: info.window };
      const prim = win.sevenDay ? _bucketVerdict(ident, { sevenDay: win.sevenDay, fiveHour: null, scoped: {} }, all) : null;
      const scv = new Map();
      for (const nm of names) scv.set(nm, _bucketVerdict(ident, { sevenDay: null, fiveHour: null, scoped: { [nm]: win.scoped[nm] } }, all));
      // WHERE THE RECORD GOES: its primary half decides, because that is the
      // half a producer wrote as one payload. With no primary (or an
      // unprovable one) the record stays wherever a bucket proves it belongs,
      // and only unanimous scoped evidence may move it.
      let dest;
      if (prim) dest = prim.target;
      else {
        const tg = [...new Set([...scv.values()].map((v) => v.target))];
        dest = tg.length === 1 ? tg[0] : (tg.includes(ident) ? ident : null);
      }
      if (dest == null && [...scv.values()].some((v) => v.target === ident)) dest = ident;
      if (dest == null) {                                    // nothing in it can be proven to belong anywhere
        gone.push(r);
        archived.push({ migration: id, at: now, store: 'usage-anchors', file: f.name, action: 'archived', reason: (prim || [...scv.values()][0]).reason, entry: r });
        res.archived++;
        continue;
      }
      const primKept = prim ? prim.target === dest : dest === ident;
      const drops = [];
      const keptScoped = [];
      for (const s of sw) {
        const nm = s && s.name ? String(s.name).toLowerCase() : null;
        const v = nm ? scv.get(nm) : null;
        if (!v) {
          // A bucket that states no window can be neither confirmed nor
          // refused ("no evidence ⇒ no refusal"), so it stays while the record
          // stays — but MOVING it is a positive claim about an account it
          // cannot be shown to belong to, and this whole class of defect is
          // made of exactly those claims. Scoped entries on a real store
          // carry no `resetsAt`, and `bucketRemaining` still reads their
          // utilization, so they are money.
          if (dest === ident) keptScoped.push(s);
          else drops.push({ bucket: nm || '(unnamed)', reason: _dropReason(null, dest, ident) });
          continue;
        }
        if (v.target === dest) keptScoped.push(s);
        else drops.push({ bucket: nm, reason: _dropReason(v, dest, ident) });
      }
      if (!primKept) drops.push(..._primaryDrops(prim, dest, ident, r.buckets));
      if (dest === ident) {
        if (drops.length) {                                  // stays, stripped of what provably is not its
          const orig = { ...r, buckets: r.buckets };         // the archive keeps the record as it was
          r.buckets = {
            fiveHour: primKept ? (r.buckets?.fiveHour ?? null) : null,
            sevenDay: primKept ? (r.buckets?.sevenDay ?? null) : null,
            scopedWeekly: keptScoped,
          };
          r.repairedBy = id;
          r.strippedBuckets = drops.map((x) => x.bucket);
          archived.push({ migration: id, at: now, store: 'usage-anchors', file: f.name, action: 'buckets-archived', to: ident, buckets: drops, entry: orig });
          res.stripped++; res.bucketsArchived += drops.length;
          touched.add(ident);
        }
        keep.push(r);
        continue;
      }
      gone.push(r);
      const tgt = windows.get(dest);
      const row = {
        ...r, accountId: tgt.accountId === '__global__' ? null : tgt.accountId, identityKey: dest,
        buckets: {
          fiveHour: primKept ? (r.buckets?.fiveHour ?? null) : null,
          sevenDay: primKept ? (r.buckets?.sevenDay ?? null) : null,
          scopedWeekly: keptScoped,
        },
        prevFetchedAt: null, elapsedSec: null, costSince: null, calib: undefined, accountIds: undefined,
        // WHY THE RECORD MOVED — never a drop line (that sentence is about a
        // bucket that did NOT move) and never the `'window'` placeholder: with
        // no primary half the record followed a SCOPED bucket, so that bucket's
        // verdict is the reason, and a reason string is an assertion.
        repairedBy: id, refiledFrom: ident, refiledReason: (primKept && prim ? prim.reason : (([...scv.values()].find((v) => v.target === dest) || {}).reason || (drops[0] && drops[0].reason) || 'window')),
        ...(drops.length ? { droppedBuckets: drops.map((x) => x.bucket) } : {}),
      };
      delete row.calib; delete row.accountIds;
      (moves.get(dest) || moves.set(dest, []).get(dest)).push(row);
      archived.push({
        migration: id, at: now, store: 'usage-anchors', file: f.name, action: 'refiled', to: dest,
        reason: row.refiledReason, ...(drops.length ? { buckets: drops } : {}), entry: r,
      });
      res.refiled++;
      if (drops.length) { res.refiledPartial++; res.bucketsArchived += drops.length; } else res.refiledWhole++;
      res.byTarget[dest] = (res.byTarget[dest] || 0) + 1;
    }
    // a stream that only had BUCKETS stripped still changed, and the report
    // must say so — "streams: 0" about a run that rewrote a stream is the same
    // kind of quiet lie the per-bucket counters exist to prevent
    if (!gone.length) { if (touched.has(ident)) res.streams++; continue; }
    res.streams++;
    keep.sort((a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0));
    const dropped = new Set(gone.map((r) => r.fetchedAt));
    for (let i = 0; i < keep.length; i++) {
      const r = keep[i];
      if (r.prevFetchedAt == null || !dropped.has(r.prevFetchedAt)) continue;
      const prev = i > 0 ? keep[i - 1] : null;
      r.prevFetchedAt = prev ? prev.fetchedAt : null;
      r.elapsedSec = prev ? Math.round((r.fetchedAt - prev.fetchedAt) / 1000) : null;
      r.costSince = null;
      r.repairedBy = id;
      res.voided++;
    }
    f.rows = keep;
    touched.add(ident);
  }
  for (const [ident, rows] of moves) {
    const tgt = windows.get(ident);
    if (!tgt) continue;
    tgt.file.rows = [...tgt.file.rows, ...rows].sort((a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0));
    touched.add(ident);
  }
  if (!touched.size) return res;
  _appendArchive(archiveDir, 'readings-window-anchors.ndjson', archived);
  try {
  for (const ident of touched) {
    const f = windows.get(ident).file;
    _writeAtomic(f.file, f.rows.map((r) => JSON.stringify(r)).join('\n') + (f.rows.length ? '\n' : ''));
  }
  } finally {
    // B-360d U1 (r1976 (e)): said in a finally — a write that throws halfway still says the files it already rewrote
    require('./usage-anchors.js').noteAnchorsRewritten(anchorsDir);
  }
  const rates = path.join(anchorsDir, 'rates.json');
  const cur = _readJson(rates);
  if (cur) {
    _appendArchive(archiveDir, 'readings-window-rates.ndjson', [{ migration: id, at: now, store: 'usage-anchors/rates.json', reason: 'learned from pairs that included readings of another account — re-learned from the cleaned set', entry: cur }]);
    try { fs.unlinkSync(rates); } catch { }
    res.ratesReset = true;
  }
  return res;
}

/** Does every weekly bucket this record states, that the account has a phase
 *  for, agree with that account? (r4 — `true` only when NOTHING contradicts;
 *  a bucket the account has no established phase for is not evidence either
 *  way and does not veto.) */
function _recordAgreesWholly(r, window) {
  const b = r.buckets || {};
  if (!(Number(b.sevenDay?.resetsAt) > 0) || weeklyNear(b.sevenDay.resetsAt, window.sevenDay) !== true) return false;
  for (const s of (Array.isArray(b.scopedWeekly) ? b.scopedWeekly : [])) {
    if (!s || !s.name || !(Number(s.resetsAt) > 0)) continue;
    const own = window.scoped ? window.scoped[String(s.name).toLowerCase()] : null;
    if (own == null) continue;
    if (weeklyNear(s.resetsAt, own) === false) return false;
  }
  return true;
}

/** EVERY usage-cache FILE THE PRODUCT ACCEPTS, resolved to the identity whose
 *  readings it holds (r5, reproduced on a copy of a real store's files).
 *
 *  r4 keyed the cache half on ONE account per stream — `w.accountId`, the most
 *  frequent `accountId` among the stream's rows — and that is not the same
 *  question as "which cache files are this identity's". An org-merged login
 *  surfaces as BOTH `__global__.json` (the machine login) and the named
 *  subscription, and `usageIdentityGroups` puts them in ONE group precisely
 *  because they are one quota; on a real store `usage-cache/__global__.json`
 *  carried the same `orgUuid` as its named sibling, and that identity's stream
 *  held rows keyed to it. Being invisible here had three consequences, all
 *  silent: it was never repaired, so a foreign window in it survived the
 *  migration; it was never SEEDED, so `guardReadingTarget` — whose `windows`
 *  map is keyed by CACHE FILE NAME — had no entry for `__global__` and was
 *  structurally inert on it, writing whatever bookkeeping asked; and because
 *  `sweepUsageAnchors` anchors the FRESHEST cache of a group, one sweep of a
 *  foreign `__global__.json` re-poisons the stream the migration just cleaned.
 *
 *  So the files are ENUMERATED with the product's own predicate and each is
 *  resolved with the product's own rule:
 *    · FORWARD (`identityKeyFor` over the file itself, plus the roster's
 *      backend/type/email exactly as `usageIdentityGroups` reads them) — this
 *      is the live answer and it WINS whenever it names an identity;
 *    · the `acct:` fallback is `identityKeyFor`'s own documented LAST RESORT,
 *      i.e. the file states no org and no email. The engine can still key such
 *      an account by email because `accounts.list()` reads it out of the
 *      CREDENTIAL DIR, which this migration (running before any AccountManager
 *      exists) cannot; two live members here are in exactly that state. Their
 *      own stream names them in `accountId`, written beside `identityKey` from
 *      the SAME group at the SAME moment, so it is the historical forward
 *      answer rather than a guess — and it can only be used when exactly ONE
 *      established stream names the account. A reassignment cannot sneak
 *      through it: a login that moved orgs writes the new `orgUuid` into the
 *      file, and the forward rung reads that first.
 *  Pseudo keys are deliberately excluded from the fallback index: the engine
 *  records `accountId: null` for BOTH `__global__.json` and
 *  `__global_codex__.json`, so a null row cannot tell the two apart (measured:
 *  the codex stream's 1532 rows are null-keyed exactly like a claude machine
 *  login's would be). Both are named by the forward rung anyway.
 *  `host-*` is excluded for the same reason the engine excludes it from
 *  identity groups: `usage-cache/host-<id>.json` is that HOST's own claude
 *  login, no anchor stream describes it, and this migration therefore has no
 *  established window to judge or seed it with. */
function identityCacheKeys(cacheDir, windows, { accounts = null } = {}) {
  const out = [];
  // accountId -> the established, receivable identities whose stream names it
  const byRowAcct = new Map();
  for (const [ident, w] of windows) {
    if (!w.canReceive) continue;
    const seen = new Set();
    for (const r of w.file.rows) {
      const a = r && r.accountId;
      if (!a || a === '__global__' || a === '__global_codex__' || seen.has(a)) continue;
      seen.add(a);
      (byRowAcct.get(a) || byRowAcct.set(a, []).get(a)).push(ident);
    }
  }
  let names = [];
  // the predicate is `usageIdentityGroups`', verbatim
  try { names = fs.readdirSync(cacheDir).filter((f) => f.endsWith('.json') && !f.startsWith('__models__') && !f.startsWith('host-') && f !== 'rates.json'); } catch (e) { MR.absentOr(e, 'usage-cache'); return out; }
  for (const fn of names.sort()) {
    const key = fn.slice(0, -5);
    const cache = _readJson(path.join(cacheDir, fn));
    if (!cache) { out.push({ key, file: fn, cache: null, ident: null, why: 'unreadable' }); continue; }
    const accountId = (key === '__global__' || key === '__global_codex__') ? null : key;
    const rec = accountId && accounts ? accounts.find((a) => a && a.id === accountId) : null;
    // a cache file with no roster record is a zombie the product already
    // ignores, and a pool holds no quota of its own — both skipped there, both
    // skipped here, for the same reasons
    if (accountId && accounts && !rec) { out.push({ key, file: fn, cache, ident: null, why: 'no roster record — the product ignores this file too' }); continue; }
    if (rec && rec.type === 'pooled') { out.push({ key, file: fn, cache, ident: null, why: 'a pool holds no quota of its own' }); continue; }
    const fwd = key === '__global_codex__' ? 'codex:__global__'
      : ((rec && rec.backend === 'codex') ? 'codex:' : '') + identityKeyFor({ accountId, cache, email: rec ? rec.email : undefined });
    const slug = anchorSlug(fwd);
    if (windows.has(slug) && windows.get(slug).canReceive) { out.push({ key, file: fn, cache, ident: slug, via: 'identity' }); continue; }
    // the file NAMED an identity, so the streams are not asked — each refusal
    // says which of the two things is missing, because a line that says "no
    // established window" about an identity that has one is a false diagnosis
    if (!/^acct:/.test(fwd)) {
      out.push({ key, file: fn, cache, ident: null, why: windows.has(slug) ? `its identity ${fwd} may not receive readings (its account is not on the roster)` : `its identity ${fwd} has no established window` });
      continue;
    }
    const hits = byRowAcct.get(key) || [];
    if (hits.length === 1) { out.push({ key, file: fn, cache, ident: hits[0], via: 'stream' }); continue; }
    out.push({ key, file: fn, cache, ident: null, why: hits.length ? `the file states no identity and ${hits.length} established streams name this account` : 'the file states no identity and no established stream names this account' });
  }
  return out;
}

/** Seed the account's own window into every roster account's sidecar, and
 *  rescue a cache whose CURRENT snapshot carries another account's window.
 *  The seed is what ARMS the live guard on the upgrade: the window is stamped
 *  only by the panel refresh, so without it the guard would stay inert on every
 *  account until its next `claude -p /usage` — up to the refresher's whole
 *  wandering 30-60 min idle interval, on exactly the machine we have just
 *  proven has the bug. Since r4 the seeded sidecar carries the SCOPED phases
 *  too, so the live guard is armed on the model-scoped buckets as well — the
 *  live panel producer has always stamped them (usage-routes writes
 *  `windowOf(merged)`), the migration was the half that dropped them.
 *
 *  THE REBUILD MAY NOT IMPORT A FOREIGN BUCKET (r4, reproduced). `best` used to
 *  be "the newest record whose 7d is ours", which after the wholesale re-file
 *  was frequently a record carrying ANOTHER member's Fable bucket — and
 *  `_cacheFromAnchor` copied it, `resetsAt` and `scopedFetchedAt` and all, over
 *  this account's own. On a copy of a real store's files after the
 *  r3 migration, the `best` for a member was exactly such a row
 *  (`refiledFrom` naming the other member). So `best` is now chosen only among
 *  records ALL of whose judgeable weekly buckets agree, and `_cacheFromAnchor`
 *  filters on the window as a second, independent barrier. */
function repairCachesByWindow({ cacheDir, archiveDir, windows, accounts = null, id, now = Date.now() }) {
  const res = { keys: 0, seeded: 0, foreign: 0, restored: 0, scopedStripped: 0, unresolved: [] };
  for (const k of identityCacheKeys(cacheDir, windows, { accounts })) {
    if (!k.ident) { res.unresolved.push({ key: k.key, why: k.why }); continue; }
    const acct = k.key, w = windows.get(k.ident);
    const fp = path.join(cacheDir, k.file);
    const cur = k.cache;
    if (!cur) continue;
    res.keys++;
    const snap = windowOf(cur);
    let next = cur, ownTomb = null;
    if (snap.sevenDay && weeklyNear(snap.sevenDay, w.window.sevenDay) === false) {
      res.foreign++;
      const readAt = Number(cur.fetchedAt) || 0;
      ownTomb = (since) => since < readAt; // a tombstone laid before the foreign snapshot was read is the account's (no-5h-window r5)
      _appendArchive(archiveDir, 'readings-window-usage-cache.ndjson', [{
        migration: id, at: now, store: 'usage-cache', key: acct,
        reason: `snapshot window ${windowFingerprint(snap)} is not this account's (${windowFingerprint(w.window)})`,
        entry: cur,
      }]);
      // the newest reading of this account that is ENTIRELY its own window
      let best = null;
      for (const r of w.file.rows) {
        if (!_recordAgreesWholly(r, w.window)) continue;
        if (!best || (r.fetchedAt || 0) > (best.fetchedAt || 0)) best = r;
      }
      if (best) { next = _cacheFromAnchor(best, cur, w.window); res.restored++; }
      else {
        next = {};
        for (const f of IDENTITY_FIELDS) if (cur[f] !== undefined) next[f] = cur[f];
        _carryOrgFacts(cur, next);
        next.repairedBy = id;
      }
    } else {
      // THE 7d AGREES BUT A SCOPED BUCKET DOES NOT (r4). The rebuild branch
      // above never fires for this shape, so before r4 nothing on any path
      // could clean it — and the pool reads `cache.scopedWeekly` directly. The
      // fresh, correct 7d is kept and only the provably foreign bucket is
      // stripped: a whole rebuild from an older anchor would throw away good
      // numbers to fix a bad one.
      const bad = (Array.isArray(cur.scopedWeekly) ? cur.scopedWeekly : []).filter((s) => {
        const own = s && s.name ? w.window.scoped[String(s.name).toLowerCase()] : null;
        return own != null && Number(s.resetsAt) > 0 && weeklyNear(s.resetsAt, own) === false;
      });
      if (bad.length) {
        _appendArchive(archiveDir, 'readings-window-usage-cache.ndjson', [{
          migration: id, at: now, store: 'usage-cache', key: acct, action: 'scoped-stripped',
          reason: `model-scoped bucket(s) ${bad.map((s) => `${s.name}@${weeklyPhase(s.resetsAt)}`).join(', ')} are not this account's (${windowFingerprint(w.window)}) — the pool reads scopedWeekly for accountRemaining/weeklyDeadline/bucketRems`,
          entry: cur,
        }]);
        const keptSw = cur.scopedWeekly.filter((s) => !bad.includes(s));
        next = { ...cur, scopedWeekly: keptSw };
        if (!keptSw.length) delete next.scopedFetchedAt;
        next.repairedBy = id;
        res.scopedStripped += bad.length;
      }
    }
    // SEED THE SIDECAR, not the snapshot (r2): the snapshot is rebuilt whole by
    // every reading producer, so a window written here would be deleted by the
    // next statusline render — which is the defect this migration exists to
    // repair the data for. Any legacy in-snapshot copy is stripped in passing.
    delete next.ownWindow;
    // the window was derived from the account's own panel readings, which never said login or token: nobody can tell (null)
    windowStamp.writeWindowStamp(cacheDir, acct, { ...w.window, at: now, source: 'on-demand', seededBy: id }, null);
    res.seeded++;
    _writeCacheAtomic(cacheDir, acct, next, ownTomb, { sevenDay: w.window.sevenDay, scoped: w.window.scoped });   // r8421: the member's own phase — a refused window in another is not its own
  }
  return res;
}

/** THE `__global__` KEY HAS A SECOND SNAPSHOT, AND IT IS NOT IN THE DIRECTORY
 *  (r6, reproduced end to end on a copy of a real store's files with the real
 *  `setupUsage()` and the real `/api/usage` route).
 *
 *  `repairCachesByWindow` walks the usage-cache DIRECTORY. But the machine
 *  login's snapshot is persisted TWICE: `usage-cache/__global__.json` (written
 *  by the statusline hook and the on-demand refresh) and `data/usage-cache.json`
 *  — the boot seed of `_rateLimitCache`, whose `.claude` payload is the SAME
 *  `__global__` slot (`USAGE_CACHE_FILE`; `readUsageCache` at the top of
 *  usage-routes reads it, `writeUsageCache` is its only writer, and the
 *  same-account merge at usage-routes ~:310-316 writes the NAMED sub's snapshot
 *  into it whenever the two are one quota). r5 never touched that file, and
 *  because the repair REWINDS `fetchedAt` when it rebuilds a snapshot from an
 *  anchor, the untouched copy is GUARANTEED to win the newest-wins merge that
 *  reads it:
 *
 *      if (key === '__global__') {
 *        if (!_rateLimitCache || (u.fetchedAt > (_rateLimitCache.fetchedAt||0)))
 *          { _rateLimitCache = u; writeUsageCache(); }
 *
 *  On a copy of a real store's files, one frozen snapshot, only the
 *  repair changed: after the r5 migration `usage-cache/__global__.json` and the
 *  named sub are clean while `data/usage-cache.json`
 *  still carries the stranger's reading with the newest `fetchedAt`,
 *  and the REAL `/api/usage` then serves 0.93 on BOTH rows — the machine login
 *  from `_rateLimitCache`, and the named subscription because the same-account
 *  merge hands the freshest of the pair to both. The migration is one-shot and
 *  ledger-gated, so nothing runs again to notice.
 *
 *  RESOLVED WITH THE DIRECTORY HALF'S OWN ANSWER. This file is not an identity
 *  of its own; it is a cached copy of the `__global__` KEY, so it is judged by
 *  whatever `identityCacheKeys` said about `__global__` — asking
 *  `identityKeyFor` again over this payload would be a second, weaker spelling
 *  of the map r5 exists to make single. When `__global__` is unresolvable (or
 *  the directory holds no `__global__.json` at all, so the map never names it)
 *  the file is LEFT ALONE and said, exactly as the directory half leaves an
 *  unresolvable key alone: a copy we cannot attribute is not a copy we may
 *  delete.
 *
 *  ARCHIVE, THEN UNLINK — NOT MIRROR. The archive line goes to the same
 *  `readings-window-usage-cache.ndjson` under `store: 'usage-cache.json'`, so
 *  nothing is destroyed; then the file is REMOVED rather than overwritten with
 *  the repaired directory snapshot. Removing is the smaller claim and it is
 *  self-healing on the product's own paths: `readUsageCache()` catches and
 *  returns null, so `_rateLimitCache` starts null and `ingestPassiveUsage`'s
 *  `!_rateLimitCache` branch re-seeds it from the repaired
 *  `usage-cache/__global__.json` on the first tick — which runs synchronously
 *  inside `setupUsage`, so there is no window in which a panel is missing a row
 *  — and if that file was emptied (no surviving own-window reading to rebuild
 *  from) the same-account merge re-seeds it from the named sub of the same
 *  quota. Mirroring instead would make this migration a SECOND WRITER of a
 *  reading snapshot, owing the window filter, the identity fields and the
 *  scoped preserve-merge that `_cacheFromAnchor` carries — a second spelling of
 *  the file we have just written. And whatever re-seeds it afterwards comes
 *  FROM the repaired directory, so its `fetchedAt` can never outrank it again.
 *
 *  ANY contradicting bucket unlinks, not just the 7-day one. The directory half
 *  splits the two shapes (a foreign 7d is rebuilt, a foreign scoped bucket is
 *  stripped in place) because those files hold numbers nothing else has; this
 *  one is a COPY of a file that has just been repaired in both shapes, so the
 *  honest repair for either is to drop the copy and let it be re-seeded. */
function repairGlobalFile({ dataDir, cacheDir, archiveDir, windows, accounts = null, id, now = Date.now() }) {
  const f = path.join(dataDir, 'usage-cache.json');
  // B-360d part 3 U2: the hub writes this copy through the store writer (usage-routes writeUsageCache) — a write still owed
  // lands FIRST, so the repair judges (and removes) the copy memory holds, and no write owed before it lands after its removal
  try { require('./store-writer.js').storeWriter().flushSync([f], { waitedBy: 'the identity repair (usage-cache.json)' }); } catch { }
  const doc = _readJson(f);
  const cur = doc && doc.claude;
  // no file, unreadable, or a shape whose `.claude` payload we do not
  // recognise: nothing to judge, and nothing we may delete. (`writeUsageCache`
  // writes exactly `{claude: _rateLimitCache}` — pinned — so archiving that
  // payload archives the whole file.)
  if (!cur || typeof cur !== 'object') {
    return { state: 'absent', why: doc ? 'data/usage-cache.json exists but states no `.claude` payload — nothing to judge, and nothing we may delete' : null };
  }
  // the SAME answer the directory half used for this key — never a second map
  const k = identityCacheKeys(cacheDir, windows, { accounts }).find((x) => x.key === '__global__');
  if (!k || !k.ident) {
    return { state: 'unresolvable', why: k ? k.why : "usage-cache/__global__.json is absent, so the directory half never resolved the '__global__' key this file is a copy of" };
  }
  const w = windows.get(k.ident);
  const snap = windowOf(cur);
  const bad = [];
  if (snap.sevenDay && weeklyNear(snap.sevenDay, w.window.sevenDay) === false) bad.push(`7d@${weeklyPhase(snap.sevenDay)}`);
  for (const [nm, v] of Object.entries(snap.scoped || {})) {
    const own = w.window.scoped[nm];
    if (own != null && weeklyNear(v, own) === false) bad.push(`${nm}@${weeklyPhase(v)}`);
  }
  if (!bad.length) return { state: 'clean', why: null };
  const why = `the machine login's second snapshot (data/usage-cache.json, the boot seed of _rateLimitCache) carries ${bad.join(', ')} — not this identity's window (${windowFingerprint(w.window)}); it is newer than the repaired usage-cache/__global__.json and would win ingestPassiveUsage's newest-wins merge for BOTH the machine-login row and the named subscription of the same quota`;
  _appendArchive(archiveDir, 'readings-window-usage-cache.ndjson', [{
    migration: id, at: now, store: 'usage-cache.json', key: '__global__', action: 'unlinked',
    reason: why, entry: cur,
  }]);
  // NOT swallowed: 'archived' claims the copy is gone, and a copy that is
  // archived but still on disk is still the answer `/api/usage` serves. A
  // throw is the honest outcome — the migration runner logs it VERBATIM and
  // leaves the ledger row unwritten, so it retries on the next boot (every
  // half of this repair is idempotent), instead of a report that says the
  // panels were fixed while they still show the stranger.
  fs.rmSync(f);
  return { state: 'archived', why };
}

/** THE window repair. Same contract as repairReadings: archive-never-destroy,
 *  every archived row carries a reason, idempotent, atomic. */
function repairByWindow({ dataDir, roster = null, accounts = null, id = 'readings-by-window', now = Date.now() }) {
  const archiveDir = path.join(dataDir, 'archive');
  const anchorsDir = path.join(dataDir, 'usage-anchors');
  _queuedFirst(anchorsDir);
  const anchorFiles = _readAnchorFiles(anchorsDir);
  const windows = establishedWindows(anchorFiles, { roster });
  const report = {
    id, at: now,
    // `scoped` names each model-scoped weekly phase this identity established
    // from its OWN panel readings — the half r3 discarded, and the reason its
    // re-files could contradict the target they were filed onto.
    identities: [...windows.entries()].map(([k, w]) => ({ key: k, accountId: w.accountId, phase: w.phase, own: w.n, of: w.total, canReceive: w.canReceive, scoped: w.scoped })),
    anchors: repairAnchorsByWindow({ anchorsDir, archiveDir, anchorFiles, windows, id, now }),
    caches: null,
  };
  const cacheDir = path.join(dataDir, 'usage-cache');
  report.caches = repairCachesByWindow({ cacheDir, archiveDir, windows, accounts, id, now });
  // …and the SECOND snapshot of the `__global__` key, which is not in that
  // directory at all (r6). Runs AFTER the directory half on purpose: it is
  // judged by that half's own answer for `__global__`, and removing it is only
  // self-healing once the file it will be re-seeded from has been repaired.
  const gf = repairGlobalFile({ dataDir, cacheDir, archiveDir, windows, accounts, id, now });
  report.globalFile = gf.state;      // 'clean' | 'archived' | 'unresolvable' | 'absent'
  report.globalFileWhy = gf.why;     // the sentence, so the one-shot log says what happened
  return report;
}


// ── ④ THE IDENTITY ANCHOR IS DERIVED FROM THE API (B-855a c2, 2026-09-17) ────
// The established window (`.window-<key>`) is what the account's /usage PANEL
// last stated — and B-855a showed that panel can be ANOTHER account's: the
// probe took its org context from the machine-wide ~/.claude.json, which every
// session's CLI rewrites. A foreign panel re-stamped the sidecar, and from then
// on the account's OWN readings were refused by the live guard ("refusing to
// write X a reading from another window — archived") with nothing that could
// ever put it right (B-855a ②: the roster showed somebody else's usage, the
// pool called the healthiest Fable member "Fable 2 % < 5 %"). The witness a
// panel cannot fake is the weekly window the account's OWN API responses
// state: a `rate_limit_event` filed on a slot-VALIDATED link. This STANDING
// repair (boot, POST /api/usage/repair-identity, and the one-shot migration
// row so the ledger says it ran) derives each roster account's API PHASE from
// that evidence and makes the stores agree with it. The API phase WINS: a
// sidecar it contradicts is re-stamped (`source:'api'`, `verifiedAt`), a cache
// snapshot it contradicts is archived and rebuilt from the newest anchor that
// agrees wholly, and the own readings the polluted sidecar refused are written
// back through the ONE write path.
//
// EVIDENCE, and why each source is one (read on a real store):
//   (a) an anchor written by the `rate-limit-event` producer whose 7-day bucket
//       MOVED against the previous anchor of the same account. An anchor is a
//       snapshot of the whole cache file and a five-hour-only event re-anchors
//       whatever 7d the file already held — on the member the owner felt, 6 of
//       its 12 `rate-limit-event` anchors of the day carried the foreign
//       panel's 7d forward. Requiring the 7d to have moved keeps only values
//       the API itself stated: every member then shows ONE phase at ≥ 95 %.
//   (b) a reading the live guard ARCHIVED to readings-window-mismatch.ndjson
//       with a validated slot (`entry.slot.slotOk`) — exactly the own readings
//       a polluted sidecar refused (128 on that member), each naming the
//       window the API counted it in.
//   (c) the live `.apiwin-<key>` witness c1 writes, when present.
// A phase needs ≥ API_PHASE_MIN_ROWS rows and ≥ API_PHASE_DOMINANCE of the
// histogram (the ±120 s wobble merged by _tallyPhase); thinner or more split
// evidence establishes nothing and the account is left alone, said.
//
// SCOPED BUCKETS ARE JUDGED ON THE 7d PHASE. The API states no `seven_day_fable`
// (the storm essay's measured vocabulary), so the model cap has no API witness
// of its own; but every identity's own Fable phase IS its own 7d phase (r4,
// every cluster of a real store), so a scoped bucket agrees iff its reset is
// in the 7d phase. The stamped sidecar spells that rule out per bucket name.
const API_PHASE_MIN_ROWS = 3;
const API_PHASE_DOMINANCE = 0.6;
const API_PHASE_HORIZON_MS = 14 * 86400e3;   // two weekly cycles: a plan change moves the phase and older evidence must lose
const READMIT_HORIZON_MS = 24 * 3600e3;      // the readings worth writing back — a day is the pool's whole decision horizon
function _dominantAt(hist, minRows, dominance) {
  const total = [...hist.values()].reduce((a, b) => a + b.n, 0);
  if (!total) return null;
  const [phase, top] = [...hist.entries()].sort((a, b) => b[1].n - a[1].n)[0];
  if (top.n < minRows || top.n / total < dominance) return null;
  return { phase, resetsAt: top.resetsAt, n: top.n, total };
}
function _readNdjson(f, { strict = null } = {}) {   // strict: the kind a repair names when it cannot read (r10901 F2)
  const out = [];
  let txt = ''; try { txt = fs.readFileSync(f, 'utf-8'); } catch (e) { if (strict) absentOrNotRead(e, f, strict); else MR.absentOr(e, f); return out; }
  for (const l of txt.split('\n')) { if (!l) continue; try { out.push(JSON.parse(l)); } catch { } }
  return out;
}
/** B-6a92 r5 (主开发 r677, THE MUST) — WHOM THE GUARD NAMED: the other known account(s) whose window an archived reading was
 *  found to carry — the guard's own verdict on its copy (`entry.verdict.names`), else, for a reading archived before that field,
 *  the `matched` list every archived row has carried since the release. No account is guessed. Such a reading is THAT account's
 *  window, never this row's evidence: another known account's window reaches a row only by the row's own proven read. */
function namedOthers(x, key, own = null) {
  const v = x && x.entry && x.entry.verdict;
  const list = v && Array.isArray(v.names) ? v.names : (Array.isArray(x && x.matched) ? x.matched : []);
  // r8 (主开发 r873, rule 1): every name of the row's own identity group is the row itself (the caller's group, else the key alone)
  const mine = new Set([key, ...(Array.isArray(own) ? own : [])]);
  return list.filter((k) => typeof k === 'string' && k && !mine.has(k));
}
/** The API phase of ONE account from the three evidence sources, or `top: null`. */
function apiPhaseFor({ key, anchorRows, mismatchRows, apiwin = null, now = Date.now(), horizonMs = API_PHASE_HORIZON_MS, minRows = API_PHASE_MIN_ROWS, dominance = API_PHASE_DOMINANCE, own = null }) {
  const hist = new Map();
  // `.apiwin-` is NOT a source (final verifier): it is the witness this repair
  // is judging, and counting it let one poisoned live entry vote for itself.
  const sources = { changed: 0, archived: 0, skipped: 0, named: 0 };
  // r10901 F4: THE HORIZON BEFORE THE SORT — only the rows inside the horizon are sorted, with the newest row before it kept as the
  // first one's comparison (a change is judged against the row before it, whatever its age): the outcome is the release's, row for row
  const recent = []; let lastOld = null;
  for (const r of (anchorRows || [])) {
    if (!r || (r.accountId || '__global__') !== key) continue;
    if (now - (r.fetchedAt || 0) <= horizonMs) recent.push(r);
    else if (!lastOld || (r.fetchedAt || 0) >= (lastOld.fetchedAt || 0)) lastOld = r;
  }
  const mine = recent.sort((a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0));
  let prev = lastOld;
  for (const r of mine) {
    const sd = r.buckets && r.buckets.sevenDay;
    if (r.source === 'rate-limit-event' && sd && Number(sd.resetsAt) > 0 && prev && now - (r.fetchedAt || 0) <= horizonMs) {
      const ps = prev.buckets && prev.buckets.sevenDay;
      if (!ps || ps.u !== sd.u || ps.resetsAt !== sd.resetsAt) { _tallyPhase(hist, Number(sd.resetsAt), r.fetchedAt); sources.changed++; }
    }
    prev = r;
  }
  for (const x of (mismatchRows || [])) {
    if (!x || x.key !== key || !/^rate-limit-event:sevenDay/.test(String(x.what || ''))) continue;
    if (now - (x.at || 0) > horizonMs) continue;
    const ev = x.entry && x.entry.ev, sl = x.entry && x.entry.slot, wt = x.entry && x.entry.witness;
    if (!ev || ev.status === 'rejected' || !(Number(ev.resetsAt) > 0) || !sl || !sl.slotOk) continue;
    // a row the live path judged NOT a witness (inside a re-point shadow, a
    // pin older than a re-point, OTel disagreeing) is not evidence here either;
    // a row written before the field existed is judged on `slotOk` as before
    if (wt && wt.ok === false) { sources.skipped++; continue; }
    // B-6a92 r5: a reading the guard found to name ANOTHER known account's window is that account's, not this row's evidence
    if (namedOthers(x, key, own).length) { sources.named++; continue; }
    _tallyPhase(hist, Number(ev.resetsAt), x.at); sources.archived++;
  }
  void apiwin;
  const total = [...hist.values()].reduce((a, b) => a + b.n, 0);
  return { top: _dominantAt(hist, minRows, dominance), sources, total };
}

/** THE standing identity repair. Same contract as the other two: archive,
 *  never destroy; every archived row carries a reason; idempotent; atomic. */
function _apiPhaseRun({ dataDir, roster = null, accounts = null, id = 'sidecars-by-api-phase', now = Date.now(), horizonMs = API_PHASE_HORIZON_MS, readmitMs = READMIT_HORIZON_MS, ownIdsOf = null } = {}) {
  const cacheDir = path.join(dataDir, 'usage-cache');
  const archiveDir = path.join(dataDir, 'archive');
  const { captureRateLimitEvent } = require('./rate-limit-capture.js');
  // WHO: the current roster's claude subscriptions — a pool holds no quota of
  // its own, a codex login has a different producer, a removed account cannot
  // receive a reading (the same three rules the by-window repair applies).
  const rec = (k) => (accounts || []).find((a) => a && a.id === k) || null;
  let ids = roster;
  if (!ids && accounts) ids = accounts.filter((a) => a && a.id && oauthUsageAccount(a)).map((a) => a.id);
  ids = (ids || []).filter((k) => { const a = rec(k); return !a || oauthUsageAccount(a); });
  const nameOf = (k) => (rec(k) && rec(k).name) || k;
  const report = { id, at: now, ms: 0, identities: [], counts: { evidence: 0, noEvidence: 0, stamped: 0, restamped: 0, confirmed: 0, kept: 0, replaced: 0, emptied: 0, stripped: 0, readmitted: 0 } };   // 2.369.423: the same-instant count is gone with its skips
  // 2.369.422 hotfix (主开发 r5407 / r5410): NO ROW IS SKIPPED BECAUSE ITS PHASE IS ANOTHER ACCOUNT'S INSTANT — the vendor states a
  // weekly reset on the hour, so two honest accounts share one; the repair seeds, restamps and confirms as it did at 2.369.418
  /** ONE ACCOUNT's judgement and writes: the release's loop body word for word, its three reads of the account's own files handed
   *  in (`files`), its moves archived into `archived`, `return` where the loop went on */
  function account(key, anchorRows, mismatchRows, files, archived) {
    const apiwinPath = path.join(cacheDir, apiWindowSidecarName(key));
    const apiwin = files.apiwin(apiwinPath);
    let own = null; try { own = typeof ownIdsOf === 'function' ? ownIdsOf(key) : null; } catch { own = null; }   // B-6a92 r8: the row's own identity group
    const ev = apiPhaseFor({ key, anchorRows, mismatchRows, apiwin, now, horizonMs, own });
    const row = { key, name: nameOf(key), apiPhase: null, resetsAt: null, n: 0, of: ev.total, sources: ev.sources, sidecar: 'no-evidence', sidecarWas: null, apiwin: 'kept', cache: 'kept', readmitted: 0 };
    report.identities.push(row);
    if (!ev.top) { report.counts.noEvidence++; return; }
    report.counts.evidence++;
    const api = ev.top.resetsAt;
    row.apiPhase = ev.top.phase; row.resetsAt = api; row.n = ev.top.n;
    const cacheFile = _usageWrite.cacheFileFor(cacheDir, key);
    const cur = files.cur(cacheFile);
    const sc = files.sc(cacheDir, key);
    // every scoped bucket this account is known to hold is judged on the 7d phase
    const names = new Set();
    for (const n of Object.keys((sc && sc.scoped) || {})) names.add(String(n).toLowerCase());
    for (const s of (cur && Array.isArray(cur.scopedWeekly) ? cur.scopedWeekly : [])) if (s && s.name) names.add(String(s.name).toLowerCase());
    const judge = (extra = []) => { const scoped = {}; for (const n of [...names, ...extra]) if (n) scoped[String(n).toLowerCase()] = api; return { sevenDay: api, fiveHour: null, scoped }; };
    const apiWindow = judge();
    // ① THE SIDECAR — the identity anchor the live guard trusts
    row.sidecarWas = sc && Number(sc.sevenDay) > 0 ? weeklyPhase(sc.sevenDay) : null;
    const stamp = { ...apiWindow, at: now, source: 'api', verifiedAt: now, verifiedBy: 'rate-limit-events', scopedRule: 'same-phase-as-7d', n: ev.top.n, of: ev.total, seededBy: id };
    // WHO PRODUCED IT (fix r3 F-R2): the evidence rows (usage anchors, archived readings) name no producer, so a stamp or a
    // re-stamp is `null` — nobody can tell; agreeing with a stamp keeps that stamp's producer as `repair:<it>`. The ONE
    // writer carries the identity the stamp it replaces held: a repair never demotes a row's proven identity.
    if (!sc || !(Number(sc.sevenDay) > 0)) {
      windowStamp.writeWindowStamp(cacheDir, key, stamp, null); row.sidecar = 'stamped'; report.counts.stamped++;
    }
    else if (weeklyNear(sc.sevenDay, api) === false) {
      archived.push({ migration: id, at: now, store: 'window-sidecar', key, action: 'restamped',
        reason: `the established-window sidecar of ${nameOf(key)} carried weekly phase ${weeklyPhase(sc.sevenDay)} (${windowFingerprint(sc)}, source ${sc.source || 'unknown'}) — not this account's API-derived phase ${ev.top.phase} (${windowFingerprint(apiWindow)}; ${ev.top.n} of ${ev.total} slot-verified rate-limit readings); the /usage panel that stamped it answered for another account`,
        entry: sc });
      windowStamp.writeWindowStamp(cacheDir, key, stamp, null); row.sidecar = 'restamped'; report.counts.restamped++;
    } else if (sc.source !== 'api' || !sc.verifiedAt) {
      // B-6a92 (r2543 / r2688): a confirm WRITES the phase its readings name — 2.369.422 hotfix: also when another account stands on that instant
      windowStamp.writeWindowStamp(cacheDir, key, stamp, repairSourceOf(sc)); row.sidecar = 'confirmed'; report.counts.confirmed++;
    }
    else { row.sidecar = 'kept'; report.counts.kept++; }
    // …and c1's live witness, so the panel gate is armed from this boot on
    if (!apiwin || !(Number(apiwin.sevenDay) > 0) || weeklyNear(apiwin.sevenDay, api) === false) {
      // the live ring of candidates is carried (it is evidence the engine keeps, not a verdict)
      // …and a HOLD (B-6a92: the row's own window unknown, by the other account) is carried: nothing here is the row's own read
      const witness = JSON.stringify({ sevenDay: api, scoped: {}, at: now, sessionId: null, source: 'repair', n: ev.top.n, of: ev.total, ring: Array.isArray(apiwin && apiwin.ring) ? apiwin.ring : [] });   // 2.369.423 (主开发 r5442's should): no hold is carried — nothing holds a row by a clock any more
      if (!_usageWrite.handText(apiwinPath, witness)) { _writeAtomic(apiwinPath, witness); _usageWrite.noteWritten(apiwinPath, witness); }   // B-54e3 U1b: said to who keeps it in memory
      row.apiwin = apiwin ? 'restamped' : 'stamped';
    }
    // ② THE CACHE SNAPSHOT — what the roster row and the pool read
    if (!cur) { row.cache = 'absent'; return; }
    const snap = windowOf(cur);
    let next = null, ownTomb = null;
    if (snap.sevenDay && weeklyNear(snap.sevenDay, api) === false) {
      const readAt = Number(cur.fetchedAt) || 0;
      ownTomb = (since) => since < readAt; // a tombstone laid before the foreign snapshot was read is the account's (no-5h-window r5)
      // the whole snapshot is another account's (the 02:23 panel) — rebuild
      // from the newest anchor of THIS account that agrees wholly with the API
      // window; the r4 preserve source is ONLY a scoped bucket PROVEN its own
      // (dated and in phase) — an undated bucket riding a provably-foreign
      // record is not carried
      let best = null;
      for (const r of anchorRows) {
        if (!r || (r.accountId || '__global__') !== key) continue;
        const rn = (Array.isArray(r.buckets && r.buckets.scopedWeekly) ? r.buckets.scopedWeekly : []).map((s) => s && s.name).filter(Boolean);
        if (!_recordAgreesWholly(r, judge(rn))) continue;
        if (!best || (r.fetchedAt || 0) > (best.fetchedAt || 0)) best = r;
      }
      const prevOwn = {};
      for (const f of IDENTITY_FIELDS) if (cur[f] !== undefined) prevOwn[f] = cur[f];
      _carryOrgFacts(cur, prevOwn);
      prevOwn.scopedWeekly = (Array.isArray(cur.scopedWeekly) ? cur.scopedWeekly : []).filter((s) => s && s.name && Number(s.resetsAt) > 0 && weeklyNear(s.resetsAt, api) === true);
      if (prevOwn.scopedWeekly.length && typeof cur.scopedFetchedAt === 'number') prevOwn.scopedFetchedAt = cur.scopedFetchedAt;
      if (best) { next = _cacheFromAnchor(best, prevOwn, judge((best.buckets.scopedWeekly || []).map((s) => s && s.name).filter(Boolean))); row.cache = 'replaced'; report.counts.replaced++; }
      else {
        next = {};
        for (const f of IDENTITY_FIELDS) if (cur[f] !== undefined) next[f] = cur[f];
        _carryOrgFacts(cur, next);
        next.emptiedReason = `no anchor of ${nameOf(key)} agrees with its API-derived window ${windowFingerprint(apiWindow)} — nothing here claims to be a reading until the account produces one`;
        row.cache = 'emptied'; report.counts.emptied++;
      }
      // r3016: the repair's own instant on the file — a start judges the hub's copy (data/usage-cache.json) against it: a copy
      // reading fetched at or before it is one this verdict took away (usage-routes judgeCopy)
      next.repairedBy = id; next.repairedAt = now;
      archived.push({ migration: id, at: now, store: 'usage-cache', key, action: row.cache,
        reason: `snapshot weekly window ${windowFingerprint(snap)} (phase ${weeklyPhase(snap.sevenDay)}) contradicts ${nameOf(key)}'s API-derived window ${windowFingerprint(apiWindow)} (phase ${ev.top.phase}; ${ev.top.n} of ${ev.total} slot-verified rate-limit readings) — the /usage panel that wrote it answered for another account`,
        entry: cur });
    } else {
      // the 7d agrees (or is absent) but a model-scoped bucket is in another phase: strip only that
      const bad = (Array.isArray(cur.scopedWeekly) ? cur.scopedWeekly : []).filter((s) => s && Number(s.resetsAt) > 0 && weeklyNear(s.resetsAt, api) === false);
      if (bad.length) {
        archived.push({ migration: id, at: now, store: 'usage-cache', key, action: 'scoped-stripped',
          reason: `model-scoped bucket(s) ${bad.map((s) => `${s.name}@${weeklyPhase(s.resetsAt)}`).join(', ')} are not ${nameOf(key)}'s (API-derived phase ${ev.top.phase}) — the pool reads scopedWeekly for accountRemaining/weeklyDeadline/bucketRems`,
          entry: cur });
        next = { ...cur, scopedWeekly: cur.scopedWeekly.filter((s) => !bad.includes(s)) };
        if (!next.scopedWeekly.length) delete next.scopedFetchedAt;
        next.repairedBy = id; next.repairedAt = now; row.cache = 'stripped'; report.counts.stripped += bad.length;   // r3016: its instant (above)
      }
    }
    if (next) { delete next.ownWindow; _writeCacheAtomic(cacheDir, key, next, ownTomb, { sevenDay: api, scopedAll: api }); }   // r8421: the API-derived phase (its strip judges every cap by it)
    // ③ RE-ADMIT the own readings the polluted sidecar refused — only those
    // newer than what the file now holds, in time order, through the SAME
    // producer that would have written them (idempotent: the file's fetchedAt
    // ends on the newest one, so a second run finds nothing newer)
    const floor = Number((_readCacheJson(cacheFile) || {}).fetchedAt) || 0;
    const cands = mismatchRows.filter((x) => x && x.key === key && /^rate-limit-event:/.test(String(x.what || '')) && now - (x.at || 0) <= readmitMs && (x.at || 0) > floor)
      .filter((x) => {
        const e = x.entry && x.entry.ev, sl = x.entry && x.entry.slot;
        if (!e || !sl || !sl.slotOk || e.status === 'rejected' || !(Number(e.resetsAt) > 0)) return false;
        if (namedOthers(x, key, own).length) return false;   // B-6a92 r5: another known account's reading is never written back on this row
        if (e.kind === 'sevenDay' || (e.kind === 'scoped' && e.scopedName)) return weeklyNear(e.resetsAt, api) === true;
        return false;
      })
      .sort((a, b) => (a.at || 0) - (b.at || 0));
    for (const x of cands) {
      const r = captureRateLimitEvent({ cacheDir, key, identityIds: [key], ev: x.entry.ev, now: x.at, source: 'rate-limit-event', familyOf: _familyOf });
      if (r && r.ok && r.wroteReading) { row.readmitted++; report.counts.readmitted++; }
    }
    if (row.readmitted) archived.push({ migration: id, at: now, store: 'usage-cache', key, action: 'readmitted', count: row.readmitted, newest: cands[cands.length - 1].at,
      reason: `${row.readmitted} slot-verified rate-limit reading(s) of the last ${Math.round(readmitMs / 3600e3)} h, archived by the guard against a sidecar that was not this account's, written back — their window is ${nameOf(key)}'s API-derived window ${windowFingerprint(apiWindow)}` });
  }
  return { cacheDir, archiveDir, report, ids, account };
}
/** the account's three files read where the judgement asks them (the release's own readers, through the cache module) */
// B-54e3 U1b: the two window files are asked of the DISK here (`fresh`), and what it says is what the hub's readers are handed from
// then on (the witness of every account judged here, the stamp of one with evidence to judge it by)
const FILES_NOW = Object.freeze({ apiwin: (f) => { try { return _usageWrite.readSidecar(f, { fresh: true }); } catch (e) { MR.absentOr(e, f); return null; } }, cur: (f) => _readCacheJson(f), sc: (cacheDir, key) => windowStamp.readWindowStamp(cacheDir, key, { fresh: true }) });
/** one account's archived moves, appended in its own turn — what was moved is archived even when a later write throws (B-574d (F5));
 *  (主开发 r5013 (a)) the append's own failure never replaces the pass's error and report */
function _archiveMoves(R, archived, threw) {
  try { _appendArchive(R.archiveDir, 'readings-foreign-usage-cache.ndjson', archived); }
  catch (ae) { if (!threw) { if (ae && typeof ae === 'object') ae.report = R.report; throw ae; } console.warn(`[usage-repair] the archive of what the failed pass moved could not be appended (${(ae && ae.code) || 'error'})`); }
}
/** THE SAME ON THE STANDING REPAIR'S ROAD, which runs while the hub serves (B-574d, 主开发 r15199): the account's archived moves QUEUED in its
 *  own turn, also when a later write of it throws — the file's one appender is src/archive-roll.js, off the loop, in order, never twice */
function _queueMoves(R, archived) { const { archiveMove } = require('./archive-roll.js'); for (const row of archived) archiveMove(path.join(R.archiveDir, 'readings-foreign-usage-cache.ndjson'), row); }
/** …and ON DISK before the next account's turn and before the pass is answered. Not there (the storage refused, or did not answer in the
 *  writer's bound): the lines are kept and written again, and the pass FAILS with its report — or, when it failed already, its OWN error
 *  and report stand and this is one journal line (主开发 r5013 (a), follow 3 (b3): as when the append was made here) */
async function _movesLanded(R, threw) {
  if (await require('./archive-roll.js').settled(path.join(R.archiveDir, 'readings-foreign-usage-cache.ndjson'))) return;
  if (!threw) throw Object.assign(new Error('the archive of what the repair moved is not on disk yet (its lines are kept and written again)'), { code: 'EARCHIVEOWED', report: R.report });
  console.warn('[usage-repair] the archive of what the failed pass moved is not on disk yet (its lines are kept and written again)');
}
/** THE standing identity repair, SYNCHRONOUS (the one-shot migration's and the suites' road): every row read here, every account
 *  in this one turn — as the release ran it. */
function repairSidecarsByApiPhase(opts = {}) {
  const t0 = Date.now();
  const R = _apiPhaseRun(opts);
  let anchorRows, mismatchRows;
  try {   // r10901 F2: the evidence there and unreadable ends the run, no account judged
    anchorRows = _readAnchorFiles(path.join(opts.dataDir, 'usage-anchors'), { strict: true }).flatMap((f) => f.rows);
    mismatchRows = _readNdjson(path.join(R.archiveDir, 'readings-window-mismatch.ndjson'), { strict: 'mismatch archive' });
  } catch (e) { if (e && e.code === EVIDENCE_NOT_READ) { R.report.ms = Date.now() - t0; return _notReadReport(R, e); } throw e; }
  _notReadSaid.clear();
  const archived = [];
  let threw = false;
  try { for (const key of R.ids) R.account(key, anchorRows, mismatchRows, FILES_NOW, archived); }
  catch (e) { threw = true; if (e && typeof e === 'object') e.report = R.report; throw e; }   // B-574d (F6): the pass's report so far rides the error (what landed)
  finally { _archiveMoves(R, archived, threw); }
  R.report.ms = Date.now() - t0;
  return R.report;
}
/** 主开发 r10703 / r10705 / r10707 (lane hub-loop-stalls): THE STANDING IDENTITY REPAIR OFF ONE TURN — the boot's, the hourly and a
 *  person's press (src/server/usage-pool-engine.js repairIdentityAnchors). The same judgement (the run above), the same report:
 *  - the anchors and the mismatch archive read OFF the loop, a row bound a turn (_anchorFilesOff, _readNdjsonOff);
 *  - THE GROUPING WALK: every anchor row and every mismatch row placed under its account ONCE, a row bound a turn — each account's
 *    judgement then walks its own rows only (the release filtered every row for every account; the rows and their order are the
 *    same: a row's account as apiPhaseFor tests it, the files' order);
 *  - ONE ACCOUNT A TURN: its three small files (its usage-cache file, its window stamp, its apiwin sidecar) read in that turn through
 *    the cache module, the one judgement, its writes and its archived moves (queued in it, on disk before the next account's: B-574d) —
 *    the compare and the write are one turn, NO WAIT BETWEEN: what the account's files hold when the turn reads them is what the turn judges and writes over; nothing of the repair
 *    reads synchronously on the loop but these three files of the account it writes (主开发 r10707). Nothing else moves between two
 *    turns: an account's writes name only its own files (its stamp, its sidecar, its cache file, its readmitted readings — its own
 *    key alone), so after each turn the state is true by itself. The status line's own command (data/bin/vibespace-usage, outside
 *    the hub) can still land between that read and the rename, AS IT CAN TODAY: the window is neither widened nor closed here.
 *  - ONE REPAIR AT A TIME: a call waits for the one in flight, then runs — a person's press is answered by a repair that began at or
 *    after it, never refused.
 *  Seams for a suite: `rowsATurn` and `chunkBytes` (the bound), `next` (the wait between two turns), `step(name, fn, key?)` (every
 *  turn of the repair, named — an account's with its key). → the report */
// r10901 F3 (lane hub-loop-stalls): A RUN ENDS UNDER ONE NAMED BOUND, AND A LATE STEP GOES NO FURTHER. A read that never answered held the
// chain for good — every later run and every press waited behind it and nobody was told. At IDENTITY_RUN_MS a run ends «not finished»
// (its report says so: what landed before the bound stands, each account wholly repaired or untouched), the journal says it once, and
// the chain goes on; a step of that run that answers after the bound reads ONE word before each account's turn and writes nothing.
// A call that arrives while a run is in flight JOINS the ONE next run (every waiting press shares it; the latest caller's roster).
const IDENTITY_RUN_MS = 120000;
let _apiPhaseChain = Promise.resolve(), _apiPhaseNext = null, _apiPhaseInFlight = 0, _boundSaid = false;
function repairSidecarsByApiPhaseSliced(opts = {}) {
  if (_apiPhaseNext && _apiPhaseInFlight) { _apiPhaseNext.opts = opts; return _apiPhaseNext.promise; }   // a run in flight: JOIN the one next run
  const slot = { opts };
  slot.promise = _apiPhaseChain.then(() => {
    if (_apiPhaseNext === slot) _apiPhaseNext = null;
    _apiPhaseInFlight++;
    return _boundedRun(slot.opts).finally(() => { _apiPhaseInFlight--; });
  });
  _apiPhaseNext = slot;
  _apiPhaseChain = slot.promise.then(() => { }, () => { });
  return slot.promise;
}
function _boundedRun(opts) {
  const boundMs = Number.isFinite(opts.boundMs) && opts.boundMs > 0 ? opts.boundMs : IDENTITY_RUN_MS;
  const state = { over: false, R: null };
  let tm = null;
  const bound = new Promise((resolve) => { tm = setTimeout(() => { state.over = true; resolve(null); }, boundMs); if (tm && tm.unref) tm.unref(); });
  const work = _repairSidecarsSliced(opts, state).finally(() => clearTimeout(tm));
  return Promise.race([work, bound]).then((rep) => {
    if (rep) { if (!rep.notFinished) _boundSaid = false; return rep; }
    if (!_boundSaid) { _boundSaid = true; console.warn(`[usage-repair] an identity repair did not finish within ${boundMs} ms — ended «not finished», the next run is free to start (said once until a run finishes)`); }
    return { ...(state.R ? state.R.report : {}), ms: boundMs, notFinished: true };
  });
}
async function _repairSidecarsSliced(opts, state = { over: false, R: null }) {
  const { rowsATurn = ANCHOR_ROWS_A_TURN, chunkBytes = ANCHOR_CHUNK_BYTES, next = nextTurn, step = (name, fn) => fn() } = opts;
  const t0 = Date.now();
  const R = state.R = _apiPhaseRun(opts);
  const read = { rowsATurn, chunkBytes, next, step };
  let files, mm = null;
  // B-574d (主开发 r15081): a refused reading is QUEUED for its archive (src/archive-roll.js) — every one refused before this repair is on
  // disk before it is read; an append that failed stays owed there (the next repair reads it), and the run's own bound holds this wait too
  await require('./archive-roll.js').settled(path.join(R.archiveDir, 'readings-window-mismatch.ndjson'));
  try {   // r10901 F2: the evidence there and unreadable ends the run, no account judged
    files = await _anchorFilesOff(path.join(opts.dataDir, 'usage-anchors'), read);
    const mmFile = path.join(R.archiveDir, 'readings-window-mismatch.ndjson');
    try { mm = await _readNdjsonOff(mmFile, read); } catch (e) { absentOrNotRead(e, mmFile, 'mismatch archive'); }
  } catch (e) { if (e && e.code === EVIDENCE_NOT_READ) { R.report.ms = Date.now() - t0; return _notReadReport(R, e); } throw e; }
  _notReadSaid.clear();
  // THE GROUPING WALK, a row bound a turn: each row under its account (anchors: the account apiPhaseFor tests; mismatch rows: their key)
  const byKey = new Map(), mmByKey = new Map();
  const place = (map, k, r) => { let l = map.get(k); if (!l) map.set(k, (l = [])); l.push(r); };
  const walk = async (list, keyOf, map) => {
    for (let i = 0; i < list.length;) {
      step('identity-repair', () => { const end = Math.min(list.length, i + rowsATurn); for (; i < end; i++) { const r = list[i]; if (r) place(map, keyOf(r), r); } });
      if (i < list.length) await next();
    }
  };
  for (const f of files) await walk(f.rows, (r) => r.accountId || '__global__', byKey);
  await walk(mm ? mm.rows : [], (x) => x.key, mmByKey);
  for (const key of R.ids) {
    await next();
    if (state.over) return { ...R.report, ms: Date.now() - t0, notFinished: true };   // r10901 F3: past the bound — this late step writes nothing
    const archived = [];
    let failed = null;
    try {
      step('identity-repair', () => {   // ONE TURN: the account's three files read, judged, written, its moves QUEUED for their archive — no wait between
        try { R.account(key, byKey.get(key) || [], mmByKey.get(key) || [], FILES_NOW, archived); }
        catch (e) { if (e && typeof e === 'object') e.report = R.report; throw e; }
        finally { _queueMoves(R, archived); }
      }, key);   // a suite's seam reads which account's turn it is
    } catch (e) { failed = { e }; }
    if (archived.length) await _movesLanded(R, !!failed);
    if (failed) throw failed.e;
  }
  R.report.ms = Date.now() - t0;
  return R.report;
}

module.exports = { prefetchAnchorRows, repairSidecarsByApiPhaseSliced, ANCHOR_ROWS_A_TURN, ANCHOR_CHUNK_BYTES, _readNdjsonOff, repairReadings, deathMarkers, isForeign, backfillFromJournal, findJournal, repairUsageCaches, repairAnchors, repairAttribution, sessionKeysFor, _sessionKeyMap, repairByWindow, establishedWindows, _writeCacheAtomic, identityCacheKeys, repairAnchorsByWindow, repairCachesByWindow, repairGlobalFile, _cacheFromAnchor, _recordAgreesWholly, _primaryDrops, MIN_OWN_READINGS, OWN_DOMINANCE, repairSidecarsByApiPhase, apiPhaseFor, namedOthers, API_PHASE_MIN_ROWS, API_PHASE_DOMINANCE, API_PHASE_HORIZON_MS, READMIT_HORIZON_MS, ORG_FIELDS };
