'use strict';
/**
 * usage-walker.js — the usage-ledger walk as a SHARED MODULE
 * (R4 step 1 of docs/design-three-tier.md, the `usage.scan` op family).
 *
 * Runs ON the machine that owns the transcripts: bundled into the device
 * daemon (the `usage-scan` op runs it in a child process) and importable
 * anywhere else. It mirrors data/bin/vibespace-usage-scan — the shipped
 * single file that daemon-less ssh hosts still need (a host with no checkout
 * cannot require this module) — and the two MUST stay behavior-identical:
 * scripts/test-usage-walk-parity.mjs runs both over one fixture and demands
 * identical events. Any one-sided change fails it.
 * ONE DIFFERENCE, known (B-41bc): where a refused read leaves an agent's project not known, the agent WAITS here (`unsure`) and is said; that
 * script books it at once, under its own folder or the older path, and says nothing.
 *
 * DELIBERATELY NEVER PERSISTS THE CURSOR. The shipped script persists after
 * its own stdout flush — which on the relayed device path meant "accepted by
 * the local pipe", leaving a loss window if the daemon→server link died
 * mid-transfer (cursor advanced, events gone forever). Here the caller
 * commits the returned cursors only once receipt is proven (the server
 * writes them back over the device link AFTER the count-gated transfer
 * fully landed — two-phase, structurally loss-free; an uncommitted cursor
 * just re-emits and the server's rid dedup absorbs it).
 *
 * Event fields (keep in lockstep with the scanner + the local UsageHistory
 * walk): {rid, mid, ts, sid, model, cwd, wcwd?, origin, wf?, agent?, i, cw5,
 * cw1, cr, o, tier}.
 *
 * ORIGIN (2026-09-10). A request's usage is mined from three KINDS of file and
 * until now the event could not say which: a top-level transcript ('main'), a
 * subagent transcript (<sid>/subagents/agent-*.jsonl) or a workflow agent's
 * (<sid>/subagents/workflows/<wf>/agent-*.jsonl). All three already attribute
 * to the PARENT session id — but an agent record carries ITS OWN cwd, and an
 * agent that runs in a git worktree carries the worktree path, so the ledger's
 * "By project" cut listed every throwaway worktree as its own project (272 of
 * this instance's 3,155 agent transcripts, measured 2026-09-10). So:
 *   · `origin` is stamped on EVERY event (never "missing means main" — the
 *     backfill migration has to be able to say `unknown` about rows whose
 *     transcript is gone, and an absent field cannot say that)
 *   · `wf` = the workflow run id, workflow files only; `agent` = the agent
 *     file stem, subagent + workflow
 *   · `cwd` is the PARENT PROJECT's cwd for an agent event, and the
 *     transcript's own path rides along as `wcwd` — present ONLY when it
 *     DIFFERS (an equal copy on every row is bytes carrying no information)
 * A Codex rollout is 'main', or a helper's: 'subagent', under the conversation
 * the helper works for, `agent` = the helper's own thread (codexParentOf).
 */
const fs = require('fs');
const { readWholeSync, readExactSync, readWhole, readExact } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const { LINE_BOUND, lineCarry } = require('./line-bound.js');   // row B-54e3: the one line bound and its carry (data/bin/vibespace-usage-scan mirrors both)
let walkLineBound = LINE_BOUND;   // tests only (_setWalkLineBoundForTest)
const zlib = require('zlib');
const os = require('os');
const path = require('path');
const DOOR = require('./mount-door.js'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
// THE FIXTURE GUARD (2026-09-09). A suite's synthetic transcript is not usage:
// its `assistant` records are hand-written, no API request ever happened, and
// on this instance 74,133 such rows claiming 914,640 fabricated tokens had
// already been ingested into the permanent ledger. The convention has ONE
// definition (src/fixture-guard.js); the shipped scanner beside this module
// carries an INLINE COPY of the two predicates because a checkout-less ssh
// host cannot require src/ — scripts/test-usage-walk-parity.mjs drives both
// spellings over the same table, so a one-sided edit fails there.
const { isFixtureProjectDir, isFixtureSid } = require('./fixture-guard.js');
const { ledgerModelOf } = require('./fast-mode.js');   // PURE: fast mode is part of the model's name in the ledger
/** the conversation a Codex helper works for, off its rollout's own first line (its session_meta); null: the thread is a conversation of its own.
 *  The classification is discovery-facts' classifyCodexThread, asked for the one thing a walk needs; the shipped scanner mirrors it */
const THREAD_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function codexParentOf(meta) {
  const p = meta && typeof meta === 'object' ? meta : {}, s = p.source && typeof p.source === 'object' ? p.source : null, sub = s && (s.subagent || s.subAgent || s.sub_agent), spawn = (sub && typeof sub === 'object' && (sub.thread_spawn || sub.threadSpawn)) || (s && s.thread_spawn) || null;
  if (!(p.thread_source === 'subagent' || sub || spawn || (s && (s.review || s.review_mode)))) return null;
  const own = String(p.id || '').toLowerCase(), id = [p.session_id, spawn && spawn.parent_thread_id, p.parent_thread_id].map((x) => String(x || '').toLowerCase()).find((x) => THREAD_RE.test(x) && x !== own);
  return id || null;
}
const HEAD_BYTES = 1024 * 1024;   // a rollout's first line (it carries the program's instructions): past it the helper is not known, asked again at the next walk
const _saidBlocked = new Set();   // B-afc4: blocked project folders already said
// ── B-5278 (lane lg-remote-hardening; the coordinator's r442) ──
// (L1) THE RUN's BOUND, opt-in (`maxOutBytes` / `maxMs`): the shipped scanner's own B-6ded law, here too. A walk that has
// read something stops after a WHOLE line once its output or its time is spent: the file it stopped in keeps that line's
// cursor (a compressed rollout read part-way is marked `zpart`), the files after it keep theirs, and the answer says
// `more` — so a backlog of any size lands over several walks, where one whole-history walk passed its child's buffer or
// its deadline and failed every time. No bound given (the hub's own in-process walk) = none, as before.
// (L3) ONE EVENT's strings are bounded by what a vendor writes: an id (rid / mid) over ID_MAX bytes is no vendor id — the
// event is DROPPED AND COUNTED (`oversize`, said to the hub), never cut (a cut id could collide in the dedup); a model /
// tier / effort over NAME_MAX bytes, or a path over PATH_MAX, reads as unknown (null). An event is then ~10 KB at most.
const ID_MAX = 256, NAME_MAX = 128, PATH_MAX = 4096;
const overB = (v, max) => typeof v === 'string' && Buffer.byteLength(v, 'utf8') > max;
const badS = (v, max) => v !== undefined && v !== null && (typeof v !== 'string' || Buffer.byteLength(v, 'utf8') > max);   // no string, or over
function boundedEvent(ev) {
  if (badS(ev.rid, ID_MAX) || badS(ev.mid, ID_MAX)) return null;   // an id that is no string is no vendor id either
  for (const k of ['model', 'tier']) if (badS(ev[k], NAME_MAX)) ev[k] = null;
  if (badS(ev.effort, NAME_MAX)) ev.effort = undefined;
  if (badS(ev.cwd, PATH_MAX)) ev.cwd = null;
  if (badS(ev.wcwd, PATH_MAX)) ev.wcwd = undefined;
  return ev;
}
// the key a cursor keeps of an id (its lastRid, a pending mid): the id itself, or — one over its bound, dropped — its first
// ID_MAX + 1 characters, still over: the map the hub keeps never holds an unbounded id
const idKey = (v) => (typeof v === 'string' && Buffer.byteLength(v, 'utf8') <= ID_MAX ? v : String(v).slice(0, ID_MAX + 1));
// (L2) THE CURSOR MAP = THE FILES ON DISK, by the hub's own proof (src/usage-history.js L0, the cursor writer's): an
// entry is dropped only when its OWN folder was listed this walk, no longer holds its file, and still holds the file of
// another entry (a live one). An EMPTY listing (exactly what an unmounted mount point answers), a folder that could not be
// read, a blocked one, one gone with its files: nothing dropped — unknown is never read as empty (a live cursor dropped
// re-walks its transcript and appends every request again). Entries were never dropped: the map grew with every file
// ever walked (the hub hands it down on one control line). OPT-IN (`prune`): the device's walk child asks it (the map it
// hands the hub, its push cursor); the hub's own in-process walk keeps its cursor writer's own hourly L0 sweep.
const keysUnder = (cursors, root) => {
  const by = new Map(), pre = root + path.sep;
  for (const k of Object.keys(cursors)) {
    if (!k.startsWith(pre)) continue;
    const top = k.slice(pre.length).split(path.sep)[0];
    if (!by.has(top)) by.set(top, []);
    by.get(top).push(k);
  }
  return by;
};
function goneKeys(keys, listed, under = null) {   // a folder holding a LISTED entry was listed: its other entries, not listed, are gone
  const live = new Set(); let rootLive = false;
  for (const k of keys) if (listed.has(k)) { live.add(path.dirname(k)); rootLive = true; }
  return keys.filter((k) => {
    if (listed.has(k)) return false;
    if (live.has(path.dirname(k))) return true;
    // (r557 (4)) a session folder gone from its project folder's listing (the project folder read, a live entry in it): the
    // entries of its agents' files are gone with it — the map then equals the files on disk for agents too
    if (!under || !rootLive) return false;
    const top = path.relative(under.root, k).split(path.sep)[0];
    return !!top && top !== '..' && !under.entries.has(top);
  });
}

// A UUIDv7's millisecond stamp (its first 48 bits); null for any other id
// shape. Codex mints thread AND turn ids as v7, so "minted after the fork" is
// readable off a turn id itself (FORK REPLAY's identity end).
function uuid7Ms(id) {
  const s = String(id || '');
  return /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/i.test(s) ? parseInt(s.slice(0, 8) + s.slice(9, 13), 16) : null;
}
function defaultCursorFile() {
  return process.env.VIBESPACE_USAGE_CURSOR || path.join(os.homedir(), '.vibespace', 'usage-cursor.json');
}

// ── THE PROJECT'S cwd — which repo an agent transcript worked FOR ──────────
// An agent record carries the agent's own directory, so the event must be
// attributed to the parent PROJECT instead. The project DIRECTORY NAME is
// claude's own grouping and it is the ENCODING of that cwd, so a candidate can
// be VERIFIED by encoding it forward (the map is deterministic that way only —
// decoding is ambiguous, kb-design-lessons §5).
//
// A conversation's cwd is NOT constant: measured on this instance, 3 of 782
// top-level transcripts state more than one, and one of them is the biggest
// spender here — a directory rename left its FIRST record saying
// `…/claude-code-webui` while its latest records and its project dir both say
// `…/vibespace`, so "the first cwd" filed $7,828 of one conversation's agent
// spend under a path that no longer exists, in a SECOND row beside its own
// main spend. Hence the ladder: a candidate that encodes to the directory name
// wins; otherwise the conversation's MOST RECENT cwd; a sibling top-level
// transcript answers when the parent's own file has been rotated away (every
// transcript in a project dir shares one project by construction). Every read
// is a bounded window (a transcript can be hundreds of MB) and memoized.
const CWD_WINDOW_BYTES = 128 * 1024;
// usage-cpu U2: the hooked walk hands the loop back every WALK_OPS directory reads + stats too, not only every budget of
// bytes — a walk over unchanged transcripts read no byte, so it statted every file ever written in ONE turn (11.8 s held)
const WALK_OPS = 256;
const encodeCwd = (c) => String(c).replace(/[/._]/g, '-');
/** Does the folder's name prove this path? By claude's own rule (src/harnesses/claude-home.js projDirOf: every character but a letter or a digit), and a name past 200
 *  characters by its first 200 (B-41bc). The ladder below knows three of those characters, so a path with a space never wins by its name there: it holds no agent back either */
const nameProves = (c, pdName) => { const n = String(c).replace(/[^a-zA-Z0-9]/g, '-'); return n === pdName || (pdName.length > 200 && n.startsWith(pdName.slice(0, 200))); };
const LEFT = Object.freeze({ left: true });   // thrown by the reader below when its walk leaves the folder: no answer, never «no cwd»
function makeProjectCwdReader(leave = null, missed = () => { }) {
  const winMemo = new Map();   // fp|tail → [cwd…]
  const dirMemo = new Map();   // pdAbs → cwd|null  (the sibling fallback)
  const sidMemo = new Map();   // pdAbs|sid → cwd|null
  const unsure = new Map();    // pdAbs|sid → { code, place } of a read that was not answered, where what was read does not tell the project for sure
  /** Ordered distinct cwds stated inside one bounded window of a transcript. */
  function* readCwds(fp, tail) {
    const key = fp + (tail ? '|t' : '|h');
    if (winMemo.has(key)) return winMemo.get(key);
    if (leave && leave(path.dirname(fp))) throw LEFT;
    const out = [];
    let fd = null;
    try {
      fd = yield* disk('open', fp);
      const size = yield* disk('size', fd);
      const len = Math.min(CWD_WINDOW_BYTES, size);
      const pos = tail ? size - len : 0;
      const buf = Buffer.alloc(len);
      const n = yield* disk('window', fd, buf, len, pos);   // r7700 / r7717: the whole window or «not read» (ESHORTREAD into this try's catch)
      const lines = buf.subarray(0, Math.max(0, n)).toString('utf8').split('\n');
      if (tail && pos > 0) lines.shift(); // a tail window opens mid-line
      for (const line of lines) {
        if (line.indexOf('"cwd"') < 0) continue;
        let r; try { r = JSON.parse(line); } catch { continue; } // a cut line never parses
        if (r && typeof r.cwd === 'string' && r.cwd && !out.includes(r.cwd)) out.push(r.cwd);
      }
    } catch (e) { missed(e, fp); out.dark = (fd == null ? unansweredOf : systemOf)(e); } finally { if (fd != null) { try { yield* disk('close', fd); } catch { } } }
    winMemo.set(key, out);
    return out;
  }
  /** @param mains sorted absolute paths of the dir's top-level transcripts */
  function* cwdSteps(pdAbs, pdName, sid, mains) {
    const sk = pdAbs + '|' + sid;
    if (sidMemo.has(sk)) return sidMemo.get(sk);
    const match = (list) => list.find((c) => encodeCwd(c) === pdName) || null;
    const own = path.join(pdAbs, sid + '.jsonl');
    let out = match(yield* readCwds(own, false));
    if (!out) {
      const t = yield* readCwds(own, true);
      out = match(t) || t[t.length - 1] || null;   // the conversation's most recent cwd
    }
    if (!out) out = (yield* readCwds(own, false))[0] || null;
    if (!out) {
      if (!dirMemo.has(pdAbs)) {
        let sib = null;
        for (const m of mains) { const c = yield* readCwds(m, false); sib = match(c) || c[0] || null; if (sib) break; }
        dirMemo.set(pdAbs, sib);
      }
      out = dirMemo.get(pdAbs);
    }
    // B-41bc: «no transcript tells it» is for a folder whose transcripts were READ (all of them were asked by now): one the storage refused, or that came back short, leaves it
    // not known. So does a path the folder's name does not prove, told while a window of the conversation's OWN file was not read (主开发 r16562): that window may say the newer one
    const asked = !out ? [own, ...mains] : nameProves(out, pdName) ? [] : [own];
    for (const fp of asked) for (const end of ['|h', '|t']) { const w = winMemo.get(fp + end); if (w && w.dark && !unsure.has(sk)) unsure.set(sk, { code: w.dark, place: fp }); }
    sidMemo.set(sk, out);
    return out;
  }
  /** the synchronous form (the origin backfill, a migration's step); the walk drives `.steps`, whose reads its own driver answers */
  const projectCwdFor = (pdAbs, pdName, sid, mains) => driveSync(cwdSteps(pdAbs, pdName, sid, mains));
  projectCwdFor.steps = cwdSteps;
  /** asked by the WALK, after `.steps`: the read its answer hangs on ({ code, place: the transcript }), or null. The backfill does not ask it: a parent it could not read stays null */
  projectCwdFor.unsure = (pdAbs, sid) => unsure.get(pdAbs + '|' + sid) || null;
  return projectCwdFor;
}

// ── EVERY CALL ON THE DISK IS A STEP (B-54e3, the hub that stood still with its disk; 主开发 r15710, H1) ──
// The walk asks for a call by its name (`yield* disk('stat', fp)`) and whoever drives it answers. In a hub (the hooked form) the call is
// made OFF the loop, one at a time: a transcript folder whose storage stands holds the walk, never the hub. In a child, a suite, the
// backfill (no hook) it is made here and now, as it always was. A call that fails is thrown INTO the walk at the step that asked it, so
// each site keeps its own catch; the order of the calls, the cursors and the events are the one walk's in both forms.
// BEFORE EACH LISTING, STAT, OPEN AND READ THE HUB'S OWN WORD IS ASKED (`leave`, 主开发 r15941 (2)): a storage its liveness sweep has blocked
// meanwhile is left there and then — a Map walk, no disk in it. Asked at the budget points alone, a walk went on for up to 255 calls.
function* disk(verb, ...args) { return yield { verb, args }; }
/** B-54e3 (主开发 r16419): the codes of a call that say something LASTING of the file itself: it is not there, it is no folder, this account may not read it, or it came back
 *  shorter than its size said (ESHORTREAD, this repository's own word). Every other
 *  code of the system is a storage that did not answer, one Node has no name for among them: a dead NFS (ESTALE) comes as «Unknown system error -116», Windows' own as
 *  UNKNOWN. A fault of the program (ERR_…, a damaged .zst) has no code of the system */
const LASTING = new Set(['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM', 'ELOOP', 'ESHORTREAD']);
const systemOf = (e) => { const code = String((e && e.code) || ''); return /^(?:E(?!RR_)[A-Z]|UNKNOWN$|Unknown system error )/.test(code) ? code : null; };
const unansweredOf = (e) => { const code = systemOf(e); return code && !LASTING.has(code) ? code : null; };
/** A refusal of rights says nothing of a folder nobody ever read; at a root an earlier walk READ (its cursors hold files under it) the newest usage is
 *  missing (B-41bc unit 2, 主开发 r16491) */
const RIGHTS = new Set(['EACCES', 'EPERM']);
/** a link among the rollouts whose stat failed: a folder may stand behind it, so the list has a hole there — but for one that leads nowhere */
const holeAt = (e) => !!unansweredOf(e) || RIGHTS.has(systemOf(e));
const PLACES_MAX = 50;   // the places a walk names (`unread.places`)
const HERE = Object.freeze({
  list: (dir) => fs.readdirSync(dir),
  tree: (dir) => treeHere(dir),
  stat: (fp) => fs.statSync(fp),
  whole: (fp) => fs.readFileSync(fp),
  open: (fp) => fs.openSync(fp, 'r'),
  size: (fd) => fs.fstatSync(fd).size,
  read: (fd, buf, len, pos) => readExactSync(fd, buf, 0, len, pos),     // r7700: the counted reader — the walk moves by the count
  window: (fd, buf, len, pos) => readWholeSync(fd, buf, 0, len, pos),
  close: (fd) => fs.closeSync(fd),
});
const OFF_THE_LOOP = Object.freeze({
  list: (dir) => fs.promises.readdir(dir),
  tree: (dir) => treeOff(dir),
  stat: (fp) => fs.promises.stat(fp),
  whole: (fp) => fs.promises.readFile(fp),
  open: (fp) => fs.promises.open(fp, 'r'),
  size: async (fh) => (await fh.stat()).size,
  read: (fh, buf, len, pos) => readExact(fh, buf, 0, len, pos),
  window: (fh, buf, len, pos) => readWhole(fh, buf, 0, len, pos),
  close: (fh) => fh.close(),
});
/** where a list has a hole (`missed`): the rest is listed (B-54e3); one writer for both forms of the list */
const holeIn = (out, root) => (err, rel) => { (out.missed = out.missed || []).push({ err, place: path.join(root, rel) }); };
/** `readdirSync(dir, { recursive: true })` off the loop, in ITS order (folder by folder, each folder's names before the next one's) and by
 *  its rule for a link (followed). Node's own async form tells another order and asks each name's kind by a synchronous stat */
async function treeOff(root) {
  const out = [], dirs = [''], ask = () => { if (DOOR.blocked(root)) throw DOOR.refusal(root); };   // blocked meanwhile: no rollout this pass, as for a folder that cannot be listed
  const hole = holeIn(out, root);
  for (let i = 0; i < dirs.length; i++) {
    ask(); let names;
    try { names = await fs.promises.readdir(path.join(root, dirs[i]), { withFileTypes: true }); } catch (err) { if (!i) throw err; if (err && err.code !== 'ENOENT') hole(err, dirs[i]); continue; }   // one folder in it that does not list is passed by, as one of the projects' is: the others are read
    for (const e of names) {
      const rel = path.join(dirs[i], e.name);
      out.push(rel);
      const kind = e.isFile() || e.isDirectory() ? e : (ask(), await fs.promises.stat(path.join(root, rel)).catch((err) => { if (holeAt(err)) hole(err, rel); return null; }));
      if (kind && kind.isDirectory()) dirs.push(rel);
    }
  }
  return out;
}
/** …and the same here and now (B-41bc unit 3, 主开发 r16491): Node's own `readdirSync(dir, { recursive: true })` gives up the whole list for one folder in it that does not list,
 *  so a device agent lost all of Codex's usage for one day's folder. The same names in the same order, the same holes said */
function treeHere(root) {
  const out = [], dirs = ['']; let first = true;
  const hole = holeIn(out, root);
  while (dirs.length) {
    const dir = dirs.shift(); let names;
    try { names = fs.readdirSync(path.join(root, dir), { withFileTypes: true }); } catch (err) { if (first) throw err; if (err && err.code !== 'ENOENT') hole(err, dir); continue; } finally { first = false; }
    for (const e of names) {
      const rel = path.join(dir, e.name); let kind = e;
      out.push(rel);
      if (!e.isFile() && !e.isDirectory()) { try { kind = fs.statSync(path.join(root, rel)); } catch (err) { kind = null; if (holeAt(err)) hole(err, rel); } }
      if (kind !== null && kind.isDirectory()) dirs.push(rel);
    }
  }
  return out;
}
/** the walk driven here and now: each call made by HERE, a budget point passed straight through */
function driveSync(steps) {
  let r = steps.next();
  while (!r.done) {
    const ask = r.value;
    if (!ask) { r = steps.next(); continue; }
    let v, failed = null;
    try { v = HERE[ask.verb](...ask.args); } catch (e) { failed = { e }; }
    r = failed ? steps.throw(failed.e) : steps.next(v);
  }
  return r.value;
}

/** Walk ~/.claude/projects incrementally. Returns
 *  {events: [ndjson-line…], cursors, cursorFile, filesTouched} — cursor NOT
 *  persisted.
 *
 *  THE PER-TICK BYTE BUDGET (2.369.167, perf lane ⑥). An in-process caller on
 *  a server's event loop (UsageHistory.scan()) passes `onBudget` — a function
 *  returning a promise, typically `() => new Promise(setImmediate)` — and the
 *  walk then YIELDS to it every `budgetBytes` of consumed transcript bytes: the
 *  return value becomes a PROMISE of the same result, and the loop is never
 *  held for longer than one budget's parse. Without a hook the walk is exactly
 *  the synchronous function it always was (the daemon's `usage-scan` op runs in
 *  a CHILD — a child has no loop to block — and the shipped scanner mirrors
 *  that form); `budgetBytes` is ignored there. ONE WALK (2.297.0): the yield is
 *  a hook inside the single implementation — the walk is a generator whose
 *  `yield`s mark budget points, driven straight through (sync) or across an
 *  `await onBudget()` per yield (hooked). A yield happens only AFTER a whole
 *  line was consumed and its bytes added to the cursor — or (usage-cpu U2) between two files or directories, every
 *  WALK_OPS reads and stats — so a suspended walk's cursors are always valid ones. B-6ded: they are the WALK'S OWN copies — a
 *  `cursors` map handed in is never written (nor any entry of it); the caller
 *  installs the returned map at its commit point, so a walk that never gets
 *  there leaves the caller's map as it found it. scripts/test-usage-walk-parity.mjs pins the
 *  yielding form against the sync form AND the shipped scanner (events,
 *  cursors, filesTouched). */
function runUsageWalk(opts = {}) {
  const hooked = typeof opts.onBudget === 'function';
  const budget = hooked && Number(opts.budgetBytes) > 0 ? Number(opts.budgetBytes) : Infinity;
  const steps = walkSteps(opts, { spent: 0, budget, ops: 0, opsBudget: hooked ? (Number(opts.budgetOps) > 0 ? Number(opts.budgetOps) : WALK_OPS) : Infinity, goesOn: hooked || opts.goesOn === true });   // goesOn: its answer's `unread` is told to somebody (the hub's own; a device's child whose hub asked for it, B-41bc unit 3)
  if (!hooked) return driveSync(steps);
  return driveYielding(steps, opts.onBudget, typeof opts.aroundCall === 'function' ? opts.aroundCall : null);
}
// `around` (verb, call): the hub's word for a call that does not answer (UsageHistory._walkWait); it answers what the call answers
async function driveYielding(steps, onBudget, around = null) {
  // one step answered: a call on the disk off the loop (its failure thrown into the walk at that step), a budget point by the hook
  const answer = async (ask, atBudget) => {
    if (!ask) { await atBudget(); return steps.next(); }
    let v, failed = null;
    const call = () => OFF_THE_LOOP[ask.verb](...ask.args);
    try { v = await (around ? around(ask.verb, call) : call()); } catch (e) { failed = { e }; }
    return failed ? steps.throw(failed.e) : steps.next(v);
  };
  let r = { done: false };
  try {
    r = steps.next();
    while (!r.done) r = await answer(r.value, onBudget);
    return r.value;
  } finally {
    // a rejected hook leaves the walk suspended mid-file: run its finally
    // blocks (the open file closes, off the loop too) — never a leaked descriptor per failed scan. The close is itself a step, and behind
    // it the RETURN is asked for again, never `next`: that ends the file's reader alone, and the walk went on through every file behind it.
    // So a `finally` of the walk holds ONE step: a second one behind it would be passed by
    if (!r.done) { try { for (let x = steps.return(); !x.done; x = steps.return()) { const { verb, args } = x.value, shut = () => OFF_THE_LOOP[verb](...args); try { await (around ? around(verb, shut) : shut()); } catch { } } } catch { } }
  }
}
function* walkSteps({ home = os.homedir(), cursorFile = defaultCursorFile(),
  // 2.297.0 (the twin-killer): the LOCAL ledger walk consumes this module
  // in-process — explicit dir overrides + an injected cursor store + an
  // onEvent hook (parsed objects instead of NDJSON strings) are what let
  // UsageHistory.scan() delete its own copy of this walk. Defaults keep the
  // daemon/scan-op call shape byte-identical.
  projectsDir = null, codexSessionsDir = null, cursors: injectedCursors = null, onEvent = null,
  maxOutBytes = Infinity, maxMs = Infinity, now = Date.now, prune = false, clock = 'start', needEvent = false } = {}, meter) {
  const PROJECTS = projectsDir || path.join(home, '.claude', 'projects');
  // a directory read or a stat: counted, a yield every opsBudget — and the folder's mount is asked before each one (a
  // mount that stopped answering meanwhile is never read: the walk leaves that folder, said once) → true = leave it
  const leave = (dir) => {
    if (!dir || !DOOR.blocked(dir)) return false;
    unread('storage-blocked', dir);
    if (!_saidBlocked.has(dir)) { _saidBlocked.add(dir); console.warn(`[usage] walk left ${dir}: its storage stopped answering mid-walk`); }
    return true;
  };
  const op = function* (dir) {
    if (++meter.ops >= meter.opsBudget) { meter.ops = 0; yield; }
    return leave(dir);
  };
  // B-6ded: THE WALK'S CURSORS ARE ITS OWN until its caller commits them. A map handed in (the hub's live store) is never
  // written, nor any entry of it — the walk advances copies and RETURNS them — so a walk stopped at a budget point (the
  // mount gate) or one that throws leaves the caller's map exactly as it found it, and the next walk re-reads from there
  // (the ledger's id filter refuses what it already holds). The release advanced the hub's own entries in place: the
  // rows of the bytes a stopped walk had consumed were never appended, and never read again.
  let cursors = injectedCursors ? Object.assign({}, injectedCursors) : null;
  if (!cursors) { try { cursors = JSON.parse((yield* disk('whole', cursorFile)).toString('utf-8')) || {}; } catch { cursors = {}; } }
  const out = [];
  let filesTouched = 0;
  // B-5278 (L1 / L3): the run's bound and the event's bound (see the module's head)
  // `clock` 'start' (the harvest roads: the hub's deadline) or 'read' (the push: counted from the first line read, never
  // from before the listing — r557 (1)); `needEvent` (no bound named: an older hub keeps no cursor of an event-less walk —
  // r557 (2)): the bound fires only once an event went
  let T0 = clock === 'read' ? null : now();
  const bounded = Number(maxOutBytes) > 0 && Number(maxOutBytes) < Infinity || Number(maxMs) > 0 && Number(maxMs) < Infinity;
  const run = { out: 0, events: 0, readAny: false, full: false, oversize: 0, pruned: 0, notRead: { records: 0, bytes: 0 } };
  // B-54e3 (主开发 r16419): WHAT THE WALK LEFT UNREAD because its storage did not answer — a folder the mount door shuts, a call that failed — or refused its rights where an earlier walk had read. The walk goes on beside it, as
  // before, and its answer says so (`unread`: how many, the first one's code) — a walk that read nothing is never told as one that found nothing new
  // `places` (B-41bc unit 2): the folders and files it could not read, each once, for the owner's page alone; `more`: refusals past PLACES_MAX of them
  const unread = (code, place = null) => {
    if (!code) return;
    const u = run.unread = run.unread || { n: 0, code, places: [], more: 0 }; u.n++;
    if (place && !u.places.includes(place)) { if (u.places.length < PLACES_MAX) u.places.push(place); else u.more++; }
  };
  const missed = (e, place = null) => unread(unansweredOf(e), place || (e && e.path) || null);
  const lost = (e, root) => { const code = RIGHTS.has(systemOf(e)) ? systemOf(e) : null; if (code && Object.keys(cursors).some((k) => k.startsWith(root + path.sep))) unread(code, root); };   // a root's own list refused for its rights
  // …and so is a folder INSIDE it (one day's of Codex's), where cursors stand under that folder (主开发 r16603); the cursors gone through once, however many are refused
  const lostUnder = (holes, root) => {
    const barred = holes.filter((h) => RIGHTS.has(systemOf(h.err))), held = new Set(); if (!barred.length) return;
    for (const k of Object.keys(cursors)) for (let d = path.dirname(k); d.startsWith(root + path.sep) && !held.has(d); d = path.dirname(d)) held.add(d);
    for (const h of barred) if (held.has(h.place)) unread(systemOf(h.err), h.place);
  };
  const lostFile = (e, fp) => { if (RIGHTS.has(systemOf(e)) && Object.prototype.hasOwnProperty.call(cursors, fp)) unread(systemOf(e), fp); };   // …and one of its files, where a folder lists and lets nothing in it be asked: a cursor of its own says an earlier walk read it
  const passedOver = (bytes) => { run.notRead.records++; run.notRead.bytes += bytes; };   // row B-54e3: a line past the bound, counted once
  const late = () => { if (T0 === null) T0 = now(); return now() - T0 >= Number(maxMs); };
  const spent = () => run.full || (run.full = bounded && run.readAny && (!needEvent || run.events > 0) && (run.out >= Number(maxOutBytes) || late()));
  const put = onEvent ? ((ev) => { run.events++; if (bounded) run.out += Buffer.byteLength(JSON.stringify(ev), 'utf8') + 1; onEvent(ev); })
    : ((ev) => { run.events++; const line = JSON.stringify(ev); run.out += Buffer.byteLength(line, 'utf8') + 1; out.push(line); });
  const emit = (ev) => { if (!boundedEvent(ev)) { run.oversize++; return; } put(ev); };

  const projectCwdFor = makeProjectCwdReader(leave, missed);

  function handleLine(line, cur, info) {
    if (line.indexOf('"usage"') < 0) return;
    let r; try { r = JSON.parse(line); } catch { return; }
    if (r.type !== 'assistant') return;
    const msg = r.message; if (!msg || typeof msg !== 'object') return;
    const u = msg.usage; if (!u || typeof u !== 'object') return;
    const rid = r.requestId || msg.id || r.uuid;
    if (!rid) return;
    if (idKey(rid) === cur.lastRid) return; // contiguous duplicate of the same request
    cur.lastRid = idKey(rid); // B-5278 (L3): bounded in the cursor
    const cc = u.cache_creation || {};
    const own = r.cwd || null;
    const par = (info && info.pcwd) || null;  // null for a top-level transcript
    emit({
      rid,
      // message.id join field (2.267.3 rule): live stdout records lack
      // requestId, so per-message billing lookups join on mid
      mid: (msg.id && msg.id !== rid) ? msg.id : undefined,
      ts: Date.parse(r.timestamp) || Date.now(),
      sid: cur.sid,
      model: ledgerModelOf(msg) || null,   // fast mode is part of the name: it has its own price
      cwd: par || own,
      wcwd: (par && own && own !== par) ? own : undefined, // the agent's OWN dir, only when it differs
      origin: (info && info.origin) || 'main',
      wf: (info && info.wf) || undefined,
      agent: (info && info.agent) || undefined,
      i: u.input_tokens || 0,
      cw5: cc.ephemeral_5m_input_tokens || 0,
      cw1: cc.ephemeral_1h_input_tokens || 0,
      cr: u.cache_read_input_tokens || 0,
      o: u.output_tokens || 0,
      tier: u.service_tier || null,
    });
  }

  // `dir`: the folder the walk is in. Left between two reads: the cursor stands after the last whole line, the next walk reads on from it
  function* scanFileWith(dir, fp, cur, size, onLine) {
    let fd;
    if (leave(dir)) return;
    try { fd = yield* disk('open', fp); } catch (e) { missed(e, fp); return; }
    try {
      let pos = cur.offset;
      // row B-54e3 (主开发 r9237): the lines come through the line bound's carry — one past the bound is never held whole or decoded:
      // the cursor moves past its bytes once its end is read, and it is counted then (run.notRead), once
      const carry = lineCarry({ bound: walkLineBound });
      const CHUNK = 8 * 1024 * 1024;
      while (pos < size && !leave(dir)) {
        const want = Math.min(CHUNK, size - pos);
        const buf = Buffer.alloc(want);
        // B-41bc (主开发 r16491): WHERE WHAT IS LEFT IS HEARD (a hub's walk; a device's child whose hub asks) A READ THE SYSTEM REFUSES COSTS ITS OWN FILE ALONE — said as left unread (any code of the system's: the file was
        // opened, so this is no matter of its rights), its cursor after the last whole line of the pieces before, the walk on beside it. It ended the walk: as long as one file
        // could not be read, no conversation's usage was recorded. A walk nobody hears (`goesOn` not set: an older hub's child, the backfill) still ends
        // by it, and a fault of the program (no code of the system) ends each
        let n; try { n = yield* disk('read', fd, buf, want, pos); } catch (e) { const code = meter.goesOn ? systemOf(e) : null; if (!code) throw e; unread(code, fp); break; }   // r7700: the counted reader — the walk moves by the count
        if (n <= 0) break;
        const facts = carry.push(buf.subarray(0, n), pos);
        pos += n;
        // r9291 (2): A BUDGET POINT A CHUNK WHILE PASSING OVER — inside a line past the bound the loop is given back at each chunk's
        // bytes (the cursor stays at that line's start: a valid one), never only at its end
        { const t = carry.tail(); if (t && t.over && (meter.spent += n) >= meter.budget) { meter.spent %= meter.budget; yield; } }
        for (const f of facts) {
          if (f.over) {   // past the bound: never decoded — the cursor past it, counted once (and a budget point, as a line is)
            cur.offset += f.bytes + 1; passedOver(f.bytes);
            if ((meter.spent += f.bytes + 1) >= meter.budget) { meter.spent %= meter.budget; yield; }
            run.readAny = true;
            if (spent()) return;
            continue;
          }
          const line = f.line.toString('utf8');
          const nb = Buffer.byteLength(line, 'utf8') + 1;
          cur.offset += nb; // BYTES, never string length (CJK)
          onLine(line);
          // the budget point: only here, after a WHOLE line is in the cursor
          if ((meter.spent += nb) >= meter.budget) { meter.spent %= meter.budget; yield; }
          run.readAny = true;
          if (spent()) return; // B-5278 (L1) the run's bound: stop after this WHOLE line (its cursor is that line's)
        }
      }
      // incomplete trailing line stays unconsumed (offset not advanced past it) — one past the bound too: read again, said once ended
    } finally { try { yield* disk('close', fd); } catch { } }
  }

  /** a rollout's first line, read for a cursor that stands past it (one of before `par` was kept): who it works for */
  function parOfHead(buf, cur) {
    const nl = buf.indexOf(10); if (nl < 0) return;
    let r; try { r = JSON.parse(buf.subarray(0, nl).toString('utf8')); } catch { r = null; }
    cur.par = r && r.type === 'session_meta' ? codexParentOf(r.payload) : null;
  }
  function* headPar(dir, fp, cur) {
    if (leave(dir)) return;
    let fd; try { fd = yield* disk('open', fp); } catch { return; }   // (the read of its new lines says what is wrong with it)
    try { const buf = Buffer.alloc(HEAD_BYTES); let n = 0; try { n = yield* disk('window', fd, buf, HEAD_BYTES, 0); } catch { return; } parOfHead(buf.subarray(0, n), cur); } finally { try { yield* disk('close', fd); } catch { } }
  }

  let projDirs = [];
  if (DOOR.blocked(PROJECTS)) unread('storage-blocked', PROJECTS); else { try { projDirs = yield* disk('list', PROJECTS); } catch (e) { missed(e, PROJECTS); lost(e, PROJECTS); } }
  const projKeys = keysUnder(cursors, PROJECTS);   // B-5278 (L2): this map's entries, by their project folder
  for (const pd of projDirs) {
    if (spent()) break; // B-5278 (L1) the run's bound: the folders after it keep their cursors
    if (isFixtureProjectDir(pd)) continue; // a suite's throwaway cwd — never usage
    const pdAbs = path.join(PROJECTS, pd);
    // B-afc4: a project folder under a BLOCKED mount (a symlinked transcript dir) is skipped this pass, said once
    if (DOOR.blocked(pdAbs)) { unread('storage-blocked', pdAbs); if (!_saidBlocked.has(pdAbs)) { _saidBlocked.add(pdAbs); console.warn(`[usage] walk skipped ${pdAbs}: its storage is not answering`); } continue; }
    _saidBlocked.delete(pdAbs);
    let entries = [];
    if (yield* op(pdAbs)) continue;
    try { entries = yield* disk('list', pdAbs); } catch (e) { missed(e, pdAbs); continue; }
    // Top-level transcripts PLUS subagent/workflow agent transcripts (the
    // 2.265.0 walk — workflow agents' usage exists ONLY there); events
    // attribute to the PARENT session id, and carry WHICH kind of file they
    // came from (`origin`, 2026-09-10).
    const files = []; // {fp, sid, origin, wf?, agent?}
    const mains = []; // top-level transcript paths — the project-cwd fallback
    let left = false;
    collect: for (const fn of entries) {
      if (fn.endsWith('.jsonl')) { files.push({ fp: path.join(pdAbs, fn), sid: fn.replace(/\.jsonl$/, ''), origin: 'main' }); mains.push(path.join(pdAbs, fn)); continue; }
      if (!/^[0-9a-f-]{36}$/i.test(fn)) continue; // session dirs only
      const subDir = path.join(pdAbs, fn, 'subagents');
      if (yield* op(pdAbs)) { left = true; break collect; }
      let subs = []; try { subs = yield* disk('list', subDir); } catch (e) { missed(e, subDir); continue; }
      for (const sf of subs) {
        if (sf.endsWith('.jsonl')) { files.push({ fp: path.join(subDir, sf), sid: fn, origin: 'subagent', agent: sf.replace(/\.jsonl$/, '') }); continue; }
        if (sf !== 'workflows') continue;
        if (yield* op(pdAbs)) { left = true; break collect; }
        let wfs = []; try { wfs = yield* disk('list', path.join(subDir, 'workflows')); } catch (e) { missed(e, path.join(subDir, 'workflows')); continue; }
        for (const wf of wfs) {
          if (yield* op(pdAbs)) { left = true; break collect; }
          let afs = []; try { afs = yield* disk('list', path.join(subDir, 'workflows', wf)); } catch (e) { missed(e, path.join(subDir, 'workflows', wf)); continue; }
          for (const af of afs) if (af.startsWith('agent-') && af.endsWith('.jsonl')) files.push({ fp: path.join(subDir, 'workflows', wf, af), sid: fn, origin: 'workflow', wf, agent: af.replace(/\.jsonl$/, '') });
        }
      }
    }
    if (left) continue;
    mains.sort(); // the sibling fallback must pick the SAME file in both spellings
    let whole = true;   // B-5278 (L2): every listed file of this folder was reached this walk
    for (const { fp, sid, origin, wf, agent } of files) {
      if (spent()) { whole = false; break; } // B-5278 (L1) the run's bound: the files after it keep their cursors
      if (isFixtureSid(sid)) continue; // synthetic conversation id — no request ever happened
      if (yield* op(pdAbs)) { whole = false; break; }
      let st; try { st = yield* disk('stat', fp); } catch (e) { missed(e, fp); continue; }
      if (!st.isFile()) continue;
      const cur = Object.assign({}, cursors[fp] || { offset: 0, lastRid: null }); // a copy: never the caller's entry (B-6ded)
      if (st.size < cur.offset) { cur.offset = 0; cur.lastRid = null; } // rotated/truncated
      cur.sid = sid;
      // NOTE: the unchanged-file path keeps cur.sid in the cursor entry —
      // matching the shipped scanner exactly (parity over cursor bytes too)
      if (st.size === cur.offset) { cursors[fp] = cur; continue; }
      filesTouched++;
      // The parent project's cwd is resolved only for the files that need it
      // (an agent transcript with new bytes) — never for a main transcript,
      // whose own record already carries the authoritative value.
      let pcwd = null;
      if (origin !== 'main') { try { pcwd = yield* projectCwdFor.steps(pdAbs, pd, sid, mains); } catch (e) { if (e !== LEFT) throw e; whole = false; break; } }
      // B-41bc: an agent whose project no transcript could tell, one of them refused by the storage, waits with it, said as left unread: a row goes in once,
      // and one under the agent's own folder would stand there for good
      const dark = origin !== 'main' && projectCwdFor.unsure(pdAbs, sid);
      if (dark) { unread(dark.code, dark.place); continue; }
      const info = { origin, wf, agent, pcwd };
      yield* scanFileWith(pdAbs, fp, cur, st.size, (line) => handleLine(line, cur, info));
      delete cur.sid;
      cursors[fp] = cur;
    }
    // B-5278 (L2): this folder's listings were read whole — an entry is dropped only by the proof (goneKeys)
    if (prune && whole) for (const k of goneKeys(projKeys.get(pd) || [], new Set(files.map((f) => f.fp)), { root: pdAbs, entries: new Set(entries) })) if (Object.prototype.hasOwnProperty.call(cursors, k)) { delete cursors[k]; run.pruned++; }
  }

  // ── Codex rollouts (v2, R4): ~/.codex/sessions/**/rollout-*-<threadId>.jsonl
  // (B-437e unit 1 C: a take-back in Codex's own terminal goes on in rollout-*-<threadId>_<its own id>.jsonl, which copies nothing and
  // whose running total goes on from the turn it went back to — read under the CONVERSATION's id, as the page keys its messages; what
  // the taken-back turns cost stays counted, from the older file)
  // (CODEX_HOME honored like the local walk). Per-request usage rides
  // event_msg/token_count records (info.last_token_usage; info===null =
  // rate-limit heartbeat, skip). NO requestId — the synthetic rid is the
  // CUMULATIVE token total (strictly monotonic per thread → replays dedup);
  // model/cwd come from the preceding turn_context and PERSIST IN THE CURSOR
  // (an incremental scan may start mid-file). input INCLUDES cached → fresh =
  // difference; rollouts report no cache-write counts (cw 0).
  const codexDir = codexSessionsDir || path.join(process.env.CODEX_HOME || path.join(home, '.codex'), 'sessions');
  let rollouts = [], codexRead = false;
  if (!leave(codexDir)) { _saidBlocked.delete(codexDir); try { rollouts = yield* disk('tree', codexDir); for (const h of rollouts.missed || []) missed(h.err, h.place); lostUnder(rollouts.missed || [], codexDir); codexRead = !rollouts.missed; } catch (e) { missed(e, codexDir); lost(e, codexDir); leave(codexDir); } }   // left in the middle of the listing: said as every folder left
  if (prune && codexRead) {   // B-5278 (L2): by the proof
    const listed = new Set(rollouts.map((rel) => path.join(codexDir, String(rel))));
    for (const k of goneKeys([].concat(...keysUnder(cursors, codexDir).values()), listed)) { delete cursors[k]; run.pruned++; }
  }
  for (const rel of rollouts) {
    if (spent()) break; // B-5278 (L1) the run's bound: the rollouts after it keep their cursors
    const m = /rollout-.*-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?\.jsonl(\.zst)?$/i.exec(String(rel));
    if (!m) continue;
    if (isFixtureSid(m[1])) continue; // synthetic thread id — same rule, both harnesses
    const fp = path.join(codexDir, String(rel));
    if (yield* op(codexDir)) break;
    let st; try { st = yield* disk('stat', fp); } catch (e) { missed(e, fp); lostFile(e, fp); continue; }
    if (!st.isFile()) continue;
    const zst = !!m[2];
    if (zst && !ZSTD_OK) continue; // this runtime cannot read compressed rollouts
    const cur = Object.assign({}, cursors[fp] || { offset: 0, lastRid: null }); // a copy: never the caller's entry (B-6ded)
    if (zst) { if (cur.zsize === st.size && !cur.zpart) { cursors[fp] = cur; continue; } if (!cur.zsize || st.size < cur.zsize) { cur.offset = 0; cur.lastRid = null; } }
    else { if (st.size < cur.offset) { cur.offset = 0; cur.lastRid = null; } if (st.size === cur.offset) { cursors[fp] = cur; continue; } }
    const sid = m[1].toLowerCase();
    filesTouched++;
    // A HELPER'S ROLLOUT IS ITS CONVERSATION'S (design «what was spent», section 1): Codex gives a helper a thread and a file of its own, and its
    // own first line names the conversation it works for (`session_id`: the root at any depth, measured at 0.153.4; an older one has the thread above
    // it alone). Its requests were booked under the helper's own thread, which no account, pool or person's conversation is known of. As a Claude
    // helper's: `sid` the conversation, `origin` 'subagent', `agent` the helper's thread; `rid` keeps the helper's own (its totals are its own).
    // Kept in the cursor (`par`: the conversation, null: no helper); a cursor of before reads the file's head once (`headPar`)
    if (!zst && cur.forkTs !== undefined && cur.par === undefined) yield* headPar(codexDir, fp, cur);
    const scanRollout = function* (onLine) {
      if (!zst) { yield* scanFileWith(codexDir, fp, cur, st.size, onLine); return; }
      if (leave(codexDir)) return;
      let plain; try { plain = zstdPlain(yield* disk('whole', fp)); } catch (e) { missed(e, fp); return; }
      if (plain.length < cur.offset) { cur.offset = 0; cur.lastRid = null; }
      if (cur.forkTs !== undefined && cur.par === undefined) parOfHead(plain.subarray(0, HEAD_BYTES), cur);
      const wholeRead = yield* scanBufferSteps(plain, cur, onLine, meter, () => { run.readAny = true; return spent(); }, passedOver);
      cur.zsize = st.size;
      if (wholeRead || cur.offset >= plain.length) delete cur.zpart; else cur.zpart = 1; // `zpart`: a run stopped part-way (its bound) — the next one reads on from its offset (r557: a stop on the last line is the end)
    };
    yield* scanRollout((line) => {
      // FORK REPLAY (2.369.203): a forked rollout (session_meta
      // .forked_from_id) opens by REPLAYING its ancestors' token_count records,
      // every one stamped at the fork instant — requests already counted from
      // the ancestor's own rollout under ITS thread id, so the per-thread rid
      // never dedups them (1,661 double-counted ledger rows on the author's
      // instance, 104 with a null model: the replay precedes the fork's first
      // turn_context). A token_count in a forked rollout stamped within 2 s of
      // the fork instant is a replay (local corpus 2026-10-03: 1,714 of 1,714
      // replays, 0 genuine requests). The fork instant is read from the FIRST
      // line a cursor sees and PERSISTS IN THE CURSOR (a scan may start
      // mid-file; a pre-upgrade cursor is past the replay already ⇒ 0).
      // The window is only the OUTER bound: the replay ENDS at the fork's own
      // first turn — its task_started / turn_context carries a turn id minted
      // AFTER the fork's thread id (both UUIDv7), every replayed turn an
      // ancestor's id minted before it (48 of 48 local forks: the replay ends
      // exactly there). From that line on nothing is skipped, so a fast first
      // turn inside the 2 s still counts (verify r1). `forkOwn` (the fork id's
      // ms) persists with forkTs; ids of another shape leave the window alone.
      if (cur.forkTs === undefined) {
        cur.forkTs = 0; cur.par = null;
        if (line.indexOf('"session_meta"') >= 0) {
          let r; try { r = JSON.parse(line); } catch { r = null; }
          if (r && r.type === 'session_meta') cur.par = codexParentOf(r.payload);
          if (r && r.type === 'session_meta' && r.payload && r.payload.forked_from_id) {
            cur.forkTs = Date.parse(r.payload.timestamp || r.timestamp) || 0;
            cur.forkOwn = uuid7Ms(r.payload.id);
          }
          return;
        }
      }
      if (cur.forkTs && cur.forkOwn != null && (line.indexOf('"task_started"') >= 0 || line.indexOf('"turn_context"') >= 0)) {
        let r; try { r = JSON.parse(line); } catch { r = null; }
        const p = r && r.payload, tid = p ? uuid7Ms(p.turn_id) : null;
        if (tid != null && tid >= cur.forkOwn && (r.type === 'turn_context' || p.type === 'task_started')) cur.forkTs = 0; // the fork's own first turn: the replay is over
      }
      if (line.indexOf('"turn_context"') >= 0) {
        let r; try { r = JSON.parse(line); } catch { return; }
        if (r.type === 'turn_context' && r.payload) {
          // B-5278 (L3): persisted in the CURSOR — bounded as the event is (an over-long value reads as unknown)
          if (r.payload.model) cur.model = overB(r.payload.model, NAME_MAX) ? null : r.payload.model;
          if (r.payload.cwd) cur.cwd = overB(r.payload.cwd, PATH_MAX) ? null : r.payload.cwd;
          if (r.payload.effort) cur.effort = overB(String(r.payload.effort), NAME_MAX) ? undefined : String(r.payload.effort); // reasoning effort per turn (0.149+) — persisted like model
        }
        return;
      }
      if (line.indexOf('"token_usage_record"') >= 0) {
        // 0.153 per-response ledger twin: PRECEDES its token_count by 1–5 lines
        // (830/830 real pairs: same turn_id, usage.total_tokens equal) and names
        // the vendor response id — codex's `mid` join field (the popup's second
        // key; rid stays the cumulative-total key already baked into every
        // ledger). Parked in the CURSOR so a scan boundary between the pair
        // loses nothing; consumed by the next token_count, matched on the total.
        let r; try { r = JSON.parse(line); } catch { return; }
        if (r.type === 'token_usage_record' && r.payload) {
          const u = r.payload.usage || {};
          cur.pendMid = r.payload.response_id ? idKey(String(r.payload.response_id)) : null; // B-5278 (L3): bounded in the cursor (over: still over, dropped)
          cur.pendTotal = typeof u.total_tokens === 'number' ? u.total_tokens : null;
          return;
        }
      }
      if (line.indexOf('"token_count"') < 0) return;
      let r; try { r = JSON.parse(line); } catch { return; }
      if (r.type !== 'event_msg' || r.payload?.type !== 'token_count') return;
      const info = r.payload.info;
      const last = info && info.last_token_usage;
      if (!last || !(last.input_tokens || last.output_tokens)) return;
      const ts = Date.parse(r.timestamp) || Date.now();
      const cum = info.total_token_usage ? info.total_token_usage.total_tokens : null;
      const rid = `cx:${sid}:${cum != null ? cum : cur.offset + '-' + ts}`;
      const pendMid = cur.pendMid || null, pendTotal = cur.pendTotal;
      delete cur.pendMid; delete cur.pendTotal; // consumed by this token_count whether or not it emits
      if (cur.forkTs && ts <= cur.forkTs + 2000) return; // a fork's replay of its ancestors' requests (FORK REPLAY above)
      if (idKey(rid) === cur.lastRid) return;
      cur.lastRid = idKey(rid); // B-5278 (L3): bounded in the cursor
      const cached = last.cached_input_tokens || 0;
      const mid = pendMid && (pendTotal == null || typeof last.total_tokens !== 'number' || pendTotal === last.total_tokens) ? pendMid : undefined;
      emit({
        rid, mid, be: 'codex', ts, sid: cur.par || sid,
        model: cur.model || null,
        cwd: cur.cwd || null,
        origin: cur.par ? 'subagent' : 'main',
        agent: cur.par ? sid : undefined,
        effort: cur.effort || undefined,
        i: Math.max(0, (last.input_tokens || 0) - cached),
        cw5: 0, cw1: 0,
        cr: cached,
        o: last.output_tokens || 0,
        tier: null,
      });
    });
    cursors[fp] = cur;
  }

  return { events: out, cursors, cursorFile, filesTouched, more: run.full, oversize: run.oversize, pruned: run.pruned, ...(run.notRead.records ? { notRead: { ...run.notRead } } : {}), ...(run.unread ? { unread: { ...run.unread } } : {}) };
}

// zstd rollouts (codex ≥0.153 may write rollout-*.jsonl.zst; S3). Node ≥22.15
// has zlib.zstd*; an older runtime skips compressed rollouts (their events are
// simply absent — never a crash). Every frame is decompressed (zstdDecompressSync
// stops after the first); output capped so a rollout can never inflate past
// ZST_MAX_PLAIN. The cursor for a compressed file is {offset: PLAIN bytes
// consumed, zsize: COMPRESSED size seen} — unchanged compressed size ⇒ skip.
const ZST_MAX_PLAIN = 256 * 1024 * 1024;
const ZSTD_OK = typeof zlib.zstdDecompressSync === 'function';
function zstdPlain(buf) {
  const parts = []; let at = 0, total = 0;
  while (at < buf.length) {
    if (buf.length - at >= 8 && (buf[at] & 0xf0) === 0x50 && buf[at + 1] === 0x2a && buf[at + 2] === 0x4d && buf[at + 3] === 0x18) { at += 8 + buf.readUInt32LE(at + 4); continue; } // skippable frame
    if (!(buf[at] === 0x28 && buf[at + 1] === 0xb5 && buf[at + 2] === 0x2f && buf[at + 3] === 0xfd)) break;
    let r; try { r = zlib.zstdDecompressSync(buf.subarray(at), { info: true, maxOutputLength: ZST_MAX_PLAIN - total }); } catch { break; }
    parts.push(r.buffer); total += r.buffer.length;
    const consumed = Number(r.engine && r.engine.bytesWritten) || 0;
    if (consumed <= 0) break;
    at += consumed;
  }
  return parts.length === 1 ? parts[0] : Buffer.concat(parts);
}
// A decompressed rollout's lines — the same budget points as a file's.
function* scanBufferSteps(data, cur, onLine, meter, stopAfterLine = null, onOver = null) {   // → false when the run's bound stopped it before the end
  let lineStart = cur.offset, idx;
  while ((idx = data.indexOf(10, lineStart)) !== -1) {
    // row B-54e3: a line past the bound, judged from its two ends BEFORE any decode — never decoded, counted (onOver), passed
    if (idx - lineStart > walkLineBound) {
      const nb = idx - lineStart + 1;
      if (onOver) onOver(idx - lineStart);
      lineStart = idx + 1;
      cur.offset += nb;
      if (stopAfterLine && stopAfterLine()) return false;
      if ((meter.spent += nb) >= meter.budget) { meter.spent %= meter.budget; yield; }
      continue;
    }
    const line = data.subarray(lineStart, idx).toString('utf8');
    lineStart = idx + 1;
    const nb = Buffer.byteLength(line, 'utf8') + 1;
    cur.offset += nb;
    onLine(line);
    if (stopAfterLine && stopAfterLine()) return false; // B-5278 (L1): after a WHOLE line
    if ((meter.spent += nb) >= meter.budget) { meter.spent %= meter.budget; yield; }
  }
  return true;
}
/** The synchronous spelling (exported; the budget never fires). */
function scanBufferWith(data, cur, onLine) {
  const steps = scanBufferSteps(data, cur, onLine, { spent: 0, budget: Infinity });
  while (!steps.next().done) { }
}

module.exports = { runUsageWalk, uuid7Ms, defaultCursorFile, zstdPlain, scanBufferWith, ZSTD_OK, makeProjectCwdReader, encodeCwd, ID_MAX, NAME_MAX, PATH_MAX, boundedEvent,
  _setWalkLineBoundForTest: (n) => { walkLineBound = n == null ? LINE_BOUND : n; } };   // row B-54e3: the suite's small bound
