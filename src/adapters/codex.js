/**
 * CodexAdapter — BackendAdapter implementation for Codex CLI.
 *
 * Terminal mode uses interactive `codex` under PTY/dtach.
 * Chat mode uses the dedicated app-server wrapper under dtach.
 */

const { BackendAdapter } = require('./base');
const { QUEUE_VERBS } = require('../backend-caps');   // the closed verb set — the caps row and this constructor read the SAME list
const path = require('path');
const fs = require('fs');
const { readExactSync, readExact, readWholeSync, readWhole } = require('../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const SP = require('../sent-provenance.js'); // B-9a2e (PURE): a scan's own conversation rows, handed as data
const os = require('os');
const crypto = require('crypto');
const { isMainThread } = require('worker_threads');   // B-a60e: the finder walks only off the hub's thread (a worker's own)
// S3: the codex naming rule + zstd rollout readers live in discovery-facts
// (the tiny module the daemon bundle and every discovery collector share)
const { deriveCodexSessionName, classifyCodexThread, deriveCodexAgentName, isZstPath, readHeadText, CODEX_ROLLOUT_RE, codexThreadIdOf, codexTakenBack, codexFileIdOf, isCodexId, codexLaterFile } = require('../discovery-facts');
const { turnPreviewOf } = require('../assistant-note.js'); // PURE (B-40f8): THE preview of a user turn — the huge-session minimap too
const { userRecordOf, applyPeerOrigin } = require('../message-manager.js'); // lane minimap-person-rows r2 (LAW A′): THE message a claude user record makes — the scan never keeps a ladder of its own
const { userItemOf } = require('../codex-message-manager.js'); // …and THE message a codex user item makes
const { capsOf, toolAllowlistArgs } = require('../backend-caps');   // responseStyle enum — the ONE list, never a second copy here; the 「可用工具」 pick's PURE rule
const { codexModeOf, codexPermissionOf, codexNetworkOf, codexPolicyOf, codexHandedOver } = require('../codex-permission-table.js');   // PURE: what each permission mode is — the chat wrapper and the page read the same
const { codexWindowTokens } = require('../harness-settings.js');   // B-e670: THE one reader of codex.contextWindow's stored string (a number of tokens, or null)

const CODEX_SESSIONS_DIR = path.join(os.homedir(), '.codex', 'sessions');
const CODEX_REMOTE_ROOT = path.join(__dirname, '..', '..', 'data', 'remote-jsonl');   // the remote-jsonl cache (hosts.fetchCodexJsonl)

// ── zstd rollouts (codex ≥0.153 may write rollout-*.jsonl.zst; S3) ──
// The seek family (line index / slab / search / turn scan) needs a SEEKABLE plain file, so a compressed rollout is unpacked ONCE into a
// per-user temp folder and every reader runs unchanged on the plain copy. THE ONE PLACE is src/zst-plain.js (B-574d, 主开发 r15547):
// `plainJsonlPath` below only LOOKS (a copy that does not stand is refused by name, EZSTNOTREADY), and the transcript pool's door
// (`withDoor`, _transcriptPoolGet) has it made — in the reader's worker, or on a paired machine in the agent's own process — and asks
// the op again. Nothing of the unpacking runs on the hub's loop
const ZP = require('../zst-plain.js');
const { ZST_MAX_PLAIN, plainJsonlPath, fileIsZst } = ZP;

function pushCodexConfigOverride(args, key, value) {
  if (!Array.isArray(args) || !key || value === undefined || value === null || value === '') return;
  args.push('-c', `${key}=${JSON.stringify(String(value))}`);
}

/** THE 「可用工具」 PICK OVER THE MODE (lane new-session-form): `pick` = toolAllowlistArgs' answer for codex — its sandbox
 *  and/or approval replace the mode's own (the rest of the resolved row stands). A DEGRADED row (Codex's sandbox
 *  does not work on this machine) takes no sandbox pick: a terminal has none there, and a chat runs by the mode it is handed. */
function withCodexToolPick(resolved, pick) {
  if (!pick || !pick.dirty) return resolved;
  const out = { ...resolved };
  if (pick.approval) out.approvalPolicy = pick.approval;
  if (pick.sandbox && !resolved.degraded) { out.sandbox = pick.sandbox; out.sandboxPolicy = codexPolicyOf(pick.sandbox); }
  out.toolPick = { ...(pick.approval ? { approval: pick.approval } : {}), ...(pick.sandbox && !resolved.degraded ? { sandbox: pick.sandbox } : {}) };
  return out;
}

function resolveCodexPermissionMode(mode = 'default', { sandboxSupported = true } = {}) {
  const { approval, sandbox } = codexPermissionOf(mode);
  if (!sandboxSupported && mode !== 'yolo') {   // Codex's sandbox does not work on this machine: a terminal runs without it (row B-73e4: codexHandedOver says which mode that is taken for), and a read-only word cannot be kept
    const bare = codexHandedOver(mode, { fence: false });
    return {
      permissionMode: bare.mode,
      requestedPermissionMode: mode,
      approvalPolicy: bare.approval,
      sandbox: bare.sandbox,
      sandboxPolicy: codexPolicyOf(bare.sandbox),
      degraded: true,
      degradedReason: 'Codex\'s sandbox does not work on this machine',
    };
  }
  return { permissionMode: codexModeOf(mode), approvalPolicy: approval, sandbox, sandboxPolicy: codexPolicyOf(sandbox) };
}

function _walkJsonlFiles(rootDir) {
  const files = [];
  const stack = [rootDir];
  while (stack.length) {
    const current = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const fp = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fp);
      } else if (entry.isFile() && (fp.endsWith('.jsonl') || fp.endsWith('.jsonl.zst'))) {
        files.push(fp);
      }
    }
  }
  return files;
}

// THE LAST TURN'S MODEL AND EFFORT (owner report 2.369.32; B-21e4 item 4): the last turn_context's {model, effort} carried by a resume
// that names neither — read ONLY off the loop (lastCodexTurnContextAsync below). B-80cb: the synchronous pair (lastCodexTurnModel /
// lastCodexTurnEffort — a 32 MB string split on the loop, 115–136 ms each measured on stand-ins) had no product caller since
// resume-all-paced L2 and is gone.

/** RESUME CONTINUITY OFF THE LOOP (lane resume-all-paced, L2 — measured on a 120 MB rollout: `_lastTurnContextField` builds a 32 MB
 *  string and splits it, ~30 ms of the hub's loop, and a resume asks it TWICE — model, then effort): the last `turn_context`'s
 *  {model, effort} read BACKWARD from the end in 256 KB chunks through fs.promises, each field the LAST record that states it (nulls
 *  skipped — the sync rule), over the SAME window (the file whole up to head+tail, else the last 32 MB with its cut-off first line
 *  dropped). One read serves both knobs (memoized by size + mtime). → {model, effort} (null fields: none stated) | null (no rollout)
 *  B-437e unit 1 B2: A FILE WITH NO TURN YET — a conversation just taken back in Codex's own terminal goes on in a new one — says both in
 *  its last `thread_settings_applied` (measured on 0.177.3: its second record, before any turn): what the next turn will run at. Read
 *  only where no turn stands: a turn's own words come first, as ever. No earlier file is opened for it. */
const _turnCtxMemo = new Map();
const TURN_CTX_CHUNK = 256 * 1024;
const RESUME_UNPACK_MS = 20000;   // how long a resume waits for a compressed record's plain copy; the unpacking goes on for whoever reads it next
async function lastCodexTurnContextAsync(threadId, { fsp = fs.promises } = {}) {
  const found = await findCodexSessionJsonlPathAsync(threadId);   // B-a60e remainder: awaited in the rollout index (a resume's road)
  if (!found) return null;
  // B-574d (主开发 r15547 (2)): a compressed one is looked at with awaited calls and unpacked by the transcript reader's worker, never here (the
  // release did it in this step: 654 ms of the loop for 255 MB). Refused, or not there within its time: not known (null), as before
  let fp; try { fp = await ZP.plainPathAsync(found, (f) => { const pool = _transcriptPoolGet(); if (!pool) throw readerRefusal(null); return pool.unpack(f); }, RESUME_UNPACK_MS); } catch { return null; }
  let fh = null;
  try {
    const st = await fsp.stat(fp);
    const memo = _turnCtxMemo.get(fp);
    if (memo && memo.size === st.size && memo.mtimeMs === st.mtimeMs) return { model: memo.model, effort: memo.effort };
    const lower = st.size <= JSONL_HEAD_BYTES + JSONL_TAIL_BYTES ? 0 : st.size - JSONL_TAIL_BYTES;
    const out = { size: st.size, mtimeMs: st.mtimeMs, model: null, effort: null };
    let turn = false, set = null;
    fh = await fsp.open(fp, 'r');
    let end = st.size, carry = Buffer.alloc(0);
    while (end > lower && !(out.model && out.effort)) {
      const start = Math.max(lower, end - TURN_CTX_CHUNK);
      const buf = Buffer.alloc(end - start);
      // r7700 / r7717: the window WHOLE or «not read» — a short one was glued to the later window's head (bytes that do not meet) and
      // the walk stepped back by the ask; ESHORTREAD reaches this function's catch: unknown (null), nothing remembered, asked again
      await readWhole(fh, buf, 0, buf.length, start, 'a Codex rollout\'s tail');
      const data = Buffer.concat([buf, carry]);
      let head = 0;
      if (start > lower) {   // the bytes before the chunk's first newline belong to a line that starts in an earlier chunk
        const f = data.indexOf(10);
        if (f < 0) { carry = data; end = start; continue; }
        carry = data.subarray(0, f); head = f + 1;
      } else {
        carry = Buffer.alloc(0);
        if (lower > 0) { const f = data.indexOf(10); head = f < 0 ? data.length : f + 1; }   // the window's cut-off first line (readJsonlBounded drops it)
      }
      const lines = data.toString('utf-8', head).split('\n');
      for (let i = lines.length - 1; i >= 0 && !(out.model && out.effort); i--) {
        const l = lines[i];
        if (!turn && !set && l.indexOf('"thread_settings_applied"') >= 0) {
          try { const p = JSON.parse(l).payload, s = p && p.type === 'thread_settings_applied' && p.thread_settings; if (s && typeof s === 'object') set = { model: s.model, effort: s.reasoning_effort || (s.collaboration_mode && s.collaboration_mode.settings && s.collaboration_mode.settings.reasoning_effort) }; } catch { }
        }
        if (l.indexOf('"turn_context"') < 0) continue;
        try {
          const r = JSON.parse(l);
          if (r.type !== 'turn_context') continue;
          turn = true;
          if (!out.model && r.payload?.model) out.model = String(r.payload.model);
          if (!out.effort && r.payload?.effort) out.effort = String(r.payload.effort);
        } catch { }
      }
      end = start;
    }
    if (!turn && set) { out.model = set.model ? String(set.model) : null; out.effort = set.effort ? String(set.effort) : null; }
    _turnCtxMemo.set(fp, out);
    if (_turnCtxMemo.size > 256) _turnCtxMemo.delete(_turnCtxMemo.keys().next().value);
    return { model: out.model, effort: out.effort };
  } catch { return null; } finally { if (fh) { try { await fh.close(); } catch { } } }
}

/** 主开发 r14865 / r14868 (lane hub-loop-stalls, unit three) — THE THREAD'S OWN FOLDER, read off the loop: the `cwd` of the
 *  rollout's session_meta whose id IS the thread's (a sub-agent's and a fork's rollout carry copied ancestor metas before their
 *  own — never theirs). The program writes it once, at the thread's create (codex 0.177.3, codex-rs/rollout/src recorder: a
 *  resume's arm sets no meta and only appends), so it is the folder the thread was made in. The rollout's HEAD only
 *  (THREAD_META_HEAD_BYTES), read whole through the counted reader, never a synchronous call. → { state: 'read', folder } |
 *  { state: 'not-found' } (no rollout) | { state: 'no-own-meta' } (none in the head names the thread) | { state: 'other-machine' }
 *  (the rollout found is the remote-rollouts cache's copy) | { state: 'not-read', code } (compressed, by its name; a failed read) */
async function codexThreadOwnFolderAsync(threadId, { fsp = fs.promises } = {}) {
  const id = String(threadId || '');
  const code = (e, d) => String((e && e.code) || d).slice(0, 40);
  if (!id) return { state: 'not-found' };
  let found = null;
  try { found = await findCodexSessionJsonlPathAsync(id); } catch (e) { return { state: 'not-read', code: code(e, 'index') }; }
  if (!found) return { state: 'not-found' };
  // round 388 (主开发 r14880): NO SYNCHRONOUS CALL on this road — a compressed rollout is told by its NAME alone and not read (its
  // plain copy would be a whole decompress and a whole-file write on the hub's thread); a rollout found under the remote-rollouts
  // cache is ANOTHER machine's copy, never judged as this machine's; the found file itself is read through fs.promises
  if (String(found).startsWith(CODEX_REMOTE_ROOT + path.sep)) return { state: 'other-machine' };
  if (isZstPath(found)) return { state: 'not-read', code: 'compressed' };
  const fp = found;
  let fh = null;
  try {
    const st = await fsp.stat(fp);
    const n = Math.min(st.size, THREAD_META_HEAD_BYTES);
    const buf = Buffer.alloc(n);
    fh = await fsp.open(fp, 'r');
    if (n > 0) await readWhole(fh, buf, 0, n, 0, 'a Codex rollout\'s head');
    const lines = buf.toString('utf-8').split('\n');
    if (st.size > n) lines.pop();   // the line the bound cut
    for (const l of lines) {
      if (l.indexOf('"session_meta"') < 0) continue;
      let r = null; try { r = JSON.parse(l); } catch { continue; }
      if (!r || r.type !== 'session_meta' || !r.payload || String(r.payload.id || '') !== id) continue;
      const folder = typeof r.payload.cwd === 'string' ? r.payload.cwd : '';
      return folder ? { state: 'read', folder } : { state: 'no-own-meta' };
    }
    return { state: 'no-own-meta' };
  } catch (e) { return { state: 'not-read', code: code(e, 'error') }; }
  finally { if (fh) { try { await fh.close(); } catch (e) { console.warn(`[codex] a rollout's head: its handle could not be closed (${(e && e.code) || 'error'})`); } } }
}

/** lane roster-per-pass: every rollout `findCodexSessionJsonlPath(id)` would find, read ONCE for a liveness sweep — the
 *  same walk as `_walkJsonlFiles` (the sessions tree, directories followed, `.jsonl` / `.jsonl.zst` files) plus the remote
 *  cache's codex directories (data/remote-jsonl/<host>/codex/: exact names, as its existsSync asks), through fs.promises, one directory at a time. Keyed by the
 *  last 36 characters of each rollout's name (a thread id is a UUID: `…-<id>.jsonl` ⇔ the key), with today's `endsWith`
 *  over the walked names for an id of another length. A directory that fails (EACCES, EMFILE, one that vanished mid-walk)
 *  or a walk past `boundMs` leaves it UNKNOWN (`ok: false`). A missing sessions directory or cache is not a failure.
 *  B-a60e remainder: it is also THE ROLLOUT INDEX's walk (below) — `pathOf(id)` answers the finder's own rule over the names
 *  the walk READ (a plain rollout first in the walk's order, else its .jsonl.zst, else the remote cache's exact name, a host
 *  at a time in listing order, .jsonl before .jsonl.zst), and `onDone(index)` is called ONCE when the walk ends — after the
 *  bound too (a late walk's names serve the next ask; what this call handed out never changes).
 *  B-437e unit 1 B1 — TWO QUESTIONS, ONE WALK: a conversation taken back has several files (discovery-facts.js, the name rule).
 *  `pathOf(id)` = the PRESENT file of a conversation (its latest, codexLaterFile); `fileOf(id)` = the one file whose own id that is
 *  (what a history_base names; a conversation's first file has the conversation's id for its own). A conversation never taken back
 *  has one file, and both answer it. B3: a paired machine's later files are fetched under their own names beside the first file's copy
 *  (<conversation id>.jsonl); this machine's own file of a conversation wins over any copy, as ever.
 *  → { ok, has(id) → boolean, pathOf(id) → path|null, fileOf(id) → path|null, dirs, entries, rollouts } */
async function codexTranscriptIndex({ boundMs = 10000, fsp = fs.promises, sessionsDir = CODEX_SESSIONS_DIR, remoteRoot = CODEX_REMOTE_ROOT, onDone = null } = {}) {
  const keys = new Set(), stems = [], fps = [], cached = new Set();
  const takenBack = new Map(), laterOf = new Map();   // a conversation → its latest file a take-back began: { name, k: that file's own id } · every such file of it, in the walk's order
  const copyNow = new Map(), copyOwn = new Map();   // B3, a paired machine's copies: a conversation → the latest one a take-back began · that file's own id → it
  const firstOf = new Map(), hostsSeen = [], hostDirs = [];   // key → { plain, zst } (the first of each in the walk's order) · [{ dir, names }] in listing order
  const st = { ok: true, dirs: 0, entries: 0, rollouts: 0 };   // ok: no listing failed
  let late = false, cut = false, finished = false;   // past the bound · a one-off walk STOPPED at its bound · the walk ran to its end
  // THE ONE PLACE THAT DECIDES «WHOLE» (主开发 r1953): no listing failed AND the walk ran to its end — a walk that stopped at its
  // bound is never whole, for itself and for everyone who adopts it; its return, its settled result and the adopted copy read this
  const whole = () => st.ok && finished && !cut;
  const listOf = async (dir, { quiet = [] } = {}) => {
    try { st.dirs++; const ents = await fsp.readdir(dir, { withFileTypes: true }); st.entries += ents.length; return ents; }
    catch (e) { if (e && quiet.includes(e.code)) return []; st.ok = false; return []; }
  };
  const note = (name, dir) => {
    const plain = name.endsWith('.jsonl'), stem = plain ? name.slice(0, -6) : name.endsWith('.jsonl.zst') ? name.slice(0, -10) : null;
    if (stem == null) return;
    st.rollouts++; const k = stem.slice(-36), fp = path.join(dir, name); keys.add(k); stems.push(stem); fps.push(fp);
    const f = firstOf.get(k) || {}; if (plain ? !f.plain : !f.zst) { f[plain ? 'plain' : 'zst'] = fp; firstOf.set(k, f); }
    if (codexTakenBack(name)) { const c = codexThreadIdOf(name), was = takenBack.get(c); if (!was || codexLaterFile(name, was.name)) takenBack.set(c, { name, k }); if (!laterOf.has(c)) laterOf.set(c, []); laterOf.get(c).push(fp); }
  };
  const has = (id) => {
    const k = String(id || ''); if (!k) return false;   // a name the walk READ is a fact even when it failed later
    if ((k.length === 36 ? keys.has(k) : stems.some((x) => x.endsWith(k))) || takenBack.has(k) || copyNow.has(k)) return true;
    return cached.has(k + '.jsonl') || cached.has(k + '.jsonl.zst');
  };
  const pathOf = (id) => { const k = String(id || ''), t = takenBack.get(k); return t ? fileOf(t.k) : ownOf(k) || copyNow.get(k) || fileOf(k); };
  const filesOf = (id) => { const k = String(id || ''), first = firstOf.get(k) || {}; return [first.plain, first.zst, ...(laterOf.get(k) || []), ...[...copyOwn.values()].filter((f) => codexThreadIdOf(f) === k)].filter(Boolean); };   // every file of one conversation, by its id: no pass over every name the walk read (an older page asks it on the hub's loop)
  const ownOf = (id) => {   // this machine's own
    const k = String(id || ''); if (!k) return null;
    if (k.length === 36) { const f = firstOf.get(k); if (f) return f.plain || f.zst; }
    else { let zst = null; for (let i = 0; i < stems.length; i++) if (stems[i].endsWith(k)) { if (fps[i].endsWith('.jsonl')) return fps[i]; if (!zst) zst = fps[i]; } if (zst) return zst; }
    return null;
  };
  const fileOf = (id) => {
    const k = String(id || ''), fp = ownOf(k) || copyOwn.get(k); if (fp || !k) return fp || null;
    for (const h of hostsSeen) for (const ext of ['.jsonl', '.jsonl.zst']) if (h.names.has(k + ext)) return path.join(h.dir, k + ext);
    return null;
  };
  const key = sessionsDir + '\0' + remoteRoot;
  const out = CODEX_WALKS_OUT.get(key);
  if (out) {   // a walk of the same root is out (the channels' sweep, the attachments' door, the rollout index): never a second
    // walk, never an at-once «unknown» — WAITED for, within this read's bound, and what it read is this read's (主开发 r1638 must 1)
    let wt = null;
    const got = await Promise.race([out.done, new Promise((r) => { wt = setTimeout(() => r(null), boundMs); })]);
    clearTimeout(wt);
    if (got) { if (typeof onDone === 'function') { try { onDone(got); } catch { } } return { ...got, adopted: true }; }
    if (Date.now() - out.since > boundMs) require('../session-store.js').stuckSaid(CODEX_WALKS_OUT, key, 'codex', sessionsDir);   // said only PAST the bound, once
    return { ...st, ok: false, late: true, has: () => false, pathOf: () => null };
  }
  const walk = (async () => {
    const stack = [{ dir: sessionsDir, top: true }];
    while (stack.length) {
      const { dir, top } = stack.pop();
      for (const e of await listOf(dir, { quiet: top ? ['ENOENT'] : [] })) {
        if (e.isDirectory()) stack.push({ dir: path.join(dir, e.name), top: false });
        else if (e.isFile()) note(e.name, dir);
      }
      // a listing failed, or past the bound: a one-off read stops (unknown — CUT, never whole); THE INDEX's walk goes on to its end and
      // past a folder it cannot list (主开发 r1638 must 2: one such folder never hides every rollout after it — the walk is only never a «none»)
      if ((!st.ok || late) && !onDone) { cut = late; return; }
    }
    // the cache: findCodexSessionJsonlPath asks existsSync(<host>/codex/<id>.jsonl | .jsonl.zst) — an exact name, of any
    // kind, a link followed (a dangling one finds nothing); a host without a codex directory has none
    for (const h of await listOf(remoteRoot, { quiet: ['ENOENT'] })) {
      const d = path.join(remoteRoot, h.name, 'codex'), names = new Set();
      for (const e of await listOf(d, { quiet: ['ENOENT', 'ENOTDIR'] })) {
        if (!e.name.endsWith('.jsonl') && !e.name.endsWith('.jsonl.zst')) continue;
        if (e.isSymbolicLink()) { try { await fsp.stat(path.join(d, e.name)); } catch { continue; } }
        cached.add(e.name); names.add(e.name);
        if (codexTakenBack(e.name)) { const f = path.join(d, e.name), c = codexThreadIdOf(f), k = codexFileIdOf(f); if (!copyOwn.has(k)) copyOwn.set(k, f); if (!copyNow.has(c) || codexLaterFile(f, copyNow.get(c))) copyNow.set(c, f); }
      }
      hostDirs.push(d); if (names.size) hostsSeen.push({ dir: d, names });
      if ((!st.ok || late) && !onDone) { cut = late; return; }
    }
    finished = true;
  })();
  const startedAt = Date.now();
  let doneSettle = null; const done = new Promise((r) => { doneSettle = r; });
  CODEX_WALKS_OUT.set(key, { since: startedAt, said: false, done });
  walk.then(() => {}, () => { st.ok = false; }).finally(() => {
    if (CODEX_WALKS_OUT.get(key)?.done === done) CODEX_WALKS_OUT.delete(key);
    const full = { ok: whole(), cut, dirs: st.dirs, entries: st.entries, rollouts: st.rollouts, has, pathOf, fileOf, filesOf, hostDirs: hostDirs.slice(), startedAt };   // whole() — never a cut walk said whole; the walk's own start: «none» is judged by it
    if (typeof onDone === 'function') { try { onDone(full); } catch { } }
    doneSettle(full);
  });
  let timer = null;
  const bound = new Promise((r) => { timer = setTimeout(() => { late = true; r(); }, boundMs); });
  try { await Promise.race([walk.catch(() => { st.ok = false; }), bound]); } finally { clearTimeout(timer); }
  const ok = whole();   // at the bound the walk has not ended (not whole); a late walk that finishes after it changes nothing handed out
  return { ok, cut, dirs: st.dirs, entries: st.entries, rollouts: st.rollouts, has, pathOf, fileOf, filesOf, hostDirs: hostDirs.slice(), startedAt };
}
const CODEX_WALKS_OUT = new Map();   // roots → { since, said, done: the walk's whole result when it ends }

/** B-a60e: a thread's LOCAL rollout path, KEPT. A local codex conversation's status() (chatStatus → _ensureParsed →
 *  parseCodexSessionJsonl → here) walked the whole ~/.codex/sessions tree with readdirSync on the hub's main loop at EVERY
 *  call. The path found is kept per thread id and asked again by an existsSync (two for a .jsonl.zst): gone (codex
 *  compressed it to .jsonl.zst, archived or deleted it) ⇒ dropped and looked up again; a kept .jsonl.zst whose plain twin is
 *  there ⇒ the plain wins. The walk took a plain file from ANY folder before a .zst (its read, S1): a kept .jsonl.zst a
 *  minute old is decided again — on the hub's thread by the first rollout-index walk BEGUN after that minute (asked, never
 *  waited for: the .zst answers meanwhile), on a worker's thread by a walk there as before — so a plain rollout of the
 *  thread made elsewhere wins. Only a LOCAL hit is kept: a remote-cache hit or «none» is looked up again at the next call
 *  (a local rollout must win the moment it appears). Bounded: the oldest kept path goes first.
 *  B-437e unit 1 B1 — TWO KEY SPACES IN EVERY MAP BELOW: a plain key is a conversation (its PRESENT file), `fileKey(id)` the one file
 *  with that own id — a first file's id IS its conversation's, so one key would mix the two questions. A file's path is kept for good
 *  (until it is gone). A conversation's never is: a take-back ADDS a file and removes none, so «it still exists» proves nothing — it
 *  stands until a later file of the conversation is seen, by a walk or by the list's own walk (laterSeen). */
const FILE_KEY = 'file:';
const fileKey = (fileId) => FILE_KEY + String(fileId);
const idOfKey = (key) => (String(key).startsWith(FILE_KEY) ? String(key).slice(FILE_KEY.length) : String(key));
const pathIn = (index, key) => (String(key).startsWith(FILE_KEY) ? index.fileOf(idOfKey(key)) : index.pathOf(key));
const CODEX_PATH_KEPT = new Map();   // threadId → { fp, at }
const CODEX_PATH_KEPT_MAX = 4096;
const CODEX_ZST_KEPT_MS = 60_000;
function keptCodexPath(threadId, { walking = false } = {}) {
  const k = CODEX_PATH_KEPT.get(threadId);
  if (!k) return null;
  if (k.fp.endsWith('.jsonl.zst')) {
    const plain = k.fp.slice(0, -'.zst'.length);
    if (fs.existsSync(plain)) { CODEX_PATH_KEPT.set(threadId, { fp: plain, at: Date.now() }); return plain; }
    if (Date.now() - k.at > CODEX_ZST_KEPT_MS) {   // a minute old: decided again
      if (walking) { CODEX_PATH_KEPT.delete(threadId); return null; }   // a worker's thread: walked again there
      const last = ROLLOUT_INDEX.last;
      if (last && last.startedAt > k.at + CODEX_ZST_KEPT_MS) {   // a walk begun after the minute: its answer decides
        const fp = pathIn(last, threadId);
        if (fp && fp !== k.fp && !isRemoteCachePath(fp) && !codexLaterFile(k.fp, fp) && fs.existsSync(fp)) return keepCodexPath(threadId, fp);   // never back to an earlier file of the conversation
        CODEX_PATH_KEPT.set(threadId, { fp: k.fp, at: Date.now() });   // the .zst still the answer: kept another minute
      } else requestRolloutWalk();   // asked, never waited for here: the kept .zst answers meanwhile
    }
  }
  if (fs.existsSync(k.fp)) return k.fp;
  CODEX_PATH_KEPT.delete(threadId);
  return null;
}
function keepCodexPath(threadId, fp) {
  CODEX_PATH_KEPT.delete(threadId); CODEX_PATH_KEPT.set(threadId, { fp, at: Date.now() });
  if (CODEX_PATH_KEPT.size > CODEX_PATH_KEPT_MAX) CODEX_PATH_KEPT.delete(CODEX_PATH_KEPT.keys().next().value);
  return fp;
}
/** B-437e unit 1 B1: a LATER file of this conversation than the one in hand, seen by the last walk or noted by the list's own (never a
 *  look at a folder here) → its path, kept from now on, or null. A file's own key has no later one. This machine's own files alone: a
 *  copy of another machine's never takes the place of a file that is here (B3). */
function laterSeen(threadId, fp) {
  let later = null;
  for (const x of [ROLLOUT_INDEX.last ? pathIn(ROLLOUT_INDEX.last, threadId) : null, ROLLOUT_INDEX.noted.get(threadId)]) {
    if (x && !isRemoteCachePath(x) && codexLaterFile(x, later || fp) && fs.existsSync(x)) later = x;
  }
  return later && keepCodexPath(threadId, later);
}

// ── THE ROLLOUT INDEX (B-a60e remainder: 主开发 r1430 / r1433, from the shape of lane bl-loop-a's note) ──
// The finder never walks the sessions tree on the hub's thread, nor on the device agent's: there is ONE index of every
// rollout, built by ONE asynchronous walk (codexTranscriptIndex: fs.promises, a directory at a time). Every asker of the
// moment shares that walk. It walks THIS machine's codex home: the hub's, or a paired machine's agent over its own (the
// machine is the walk's root). An answer is one of three:
//   · a PATH;
//   · «none» — only from a whole walk BEGUN after the thread was first missed, for a minute;
//   · «NOT KNOWN YET» — a walk is running, has failed, is past its bound, or its «none» is a minute old (one walk is asked).
// A synchronous asker takes «not known yet» as it is and asks again later (it corrects itself with no press). An
// asynchronous one awaits the walk (bounded: CODEX_ASK_BOUND_MS), then answers «not known yet». A late find is never «none».
const CODEX_NONE_FRESH_MS = 60_000;   // a «none» stands a minute after the walk that found it began (the kept .zst's minute)
const CODEX_ASK_BOUND_MS = 10_000;    // what an asynchronous asker waits for a walk (the liveness index's own bound)
const CODEX_WALK_RETRY_MS = 5_000;    // a walk that failed is asked again by itself after this, doubling a failure in a row …
const CODEX_WALK_RETRY_MAX_MS = 300_000;   // … up to five minutes (a folder that cannot be listed stays so a while)
const CODEX_MISSES_MAX = 4096;        // the threads missed, each with the time it was first missed (the oldest goes first)
// gen: a reset of the index (a leg's) detaches every walk still out — its end writes nothing; ended = the walks that RAN and
// ended (a reader's re-read epoch); failStreak = failed walks in a row (the retry's doubling); noted = rollouts a fetch WROTE
// (hosts.fetchTranscript → the harness's noteFetched): known at once, never a minute's «none»; late = the epoch at which an
// AWAITED ask of a thread ended «not known yet» (the next awaited ask of it, nothing moved since, answers at once — one wait,
// not one a caller); asking = the awaited asks in flight (one a thread)
const ROLLOUT_INDEX = { last: null, running: null, walks: 0, ended: 0, asks: 0, gen: 0, failStreak: 0, retry: null, missAt: new Map(), noted: new Map(), late: new Map(), asking: new Map() };
const ROLLOUT_TIMING = { retryMs: CODEX_WALK_RETRY_MS };
function isRemoteCachePath(fp) { return String(fp || '').startsWith(CODEX_REMOTE_ROOT + path.sep); }
const keepBounded = (m, k, v) => { m.delete(k); m.set(k, v); if (m.size > CODEX_MISSES_MAX) m.delete(m.keys().next().value); };
/** One walk in flight, shared: the running one, else a new one. After a FAILED walk the next one waits its retry time (5 s,
 *  doubling a failure in a row, up to 5 min) and is then ASKED BY ITSELF (one timer): a reader that read «not known yet»
 *  meanwhile is corrected with no press. → a promise of the index the walk leaves, or null (its retry is scheduled) */
function requestRolloutWalk() {
  if (ROLLOUT_INDEX.running) return ROLLOUT_INDEX.running;
  const last = ROLLOUT_INDEX.last;
  if (last && !last.ok && !last.cut) {   // a FAILED walk waits its retry; one only cut at its bound (an adopted one-off) does not
    const due = last.endedAt + Math.min(ROLLOUT_TIMING.retryMs * 2 ** Math.max(0, ROLLOUT_INDEX.failStreak - 1), CODEX_WALK_RETRY_MAX_MS);
    if (Date.now() < due) {
      if (!ROLLOUT_INDEX.retry) {
        const g = ROLLOUT_INDEX.gen;
        ROLLOUT_INDEX.retry = setTimeout(() => { ROLLOUT_INDEX.retry = null; if (g === ROLLOUT_INDEX.gen) requestRolloutWalk(); }, Math.max(1, due - Date.now()));
        if (typeof ROLLOUT_INDEX.retry.unref === 'function') ROLLOUT_INDEX.retry.unref();   // nothing awaits it: never what holds a process up
      }
      return null;
    }
  }
  const startedAt = Date.now(), gen = ROLLOUT_INDEX.gen;
  let settle = null; const p = new Promise((r) => { settle = r; });
  ROLLOUT_INDEX.running = p; ROLLOUT_INDEX.walks++;
  let ended = false;
  const end = (idx) => {
    if (ended) return; ended = true;
    if (gen !== ROLLOUT_INDEX.gen) { settle(null); return; }   // a reset came between: this walk writes nothing
    if (ROLLOUT_INDEX.running === p) ROLLOUT_INDEX.running = null;
    if (idx) {   // ONLY A WALK THAT RAN moves the epoch (r1638: a bounce never did any work to re-read)
      ROLLOUT_INDEX.ended++;
      ROLLOUT_INDEX.last = { ...idx, startedAt: idx.startedAt || startedAt, endedAt: Date.now() };
      ROLLOUT_INDEX.failStreak = idx.ok ? 0 : idx.cut ? ROLLOUT_INDEX.failStreak : ROLLOUT_INDEX.failStreak + 1;
    }
    settle(ROLLOUT_INDEX.last);
  };
  codexTranscriptIndex({ boundMs: CODEX_ASK_BOUND_MS, onDone: end }).then((r) => { if (r && r.late) end(null); }, () => end(null));   // late: a walk of this root out past the bound — none of ours ran
  return p;
}
/** r12881 (lane lg-providers): the history file of a thread THIS hub already knows — the kept path or the last walk's name, NO disk read
 *  (it is asked on the spawn's road): a resume's wrapper stats it itself, off this loop, to say the size it loads. A copy fetched from a
 *  paired machine is not named (that conversation's file is the machine's; its size is said as not known). → a path or null */
function knownCodexRolloutPath(threadId) {
  if (!threadId) return null;
  const k = CODEX_PATH_KEPT.get(String(threadId));
  let fp = (k && k.fp) || null;
  for (const x of [ROLLOUT_INDEX.last && typeof ROLLOUT_INDEX.last.pathOf === 'function' ? ROLLOUT_INDEX.last.pathOf(String(threadId)) : null, ROLLOUT_INDEX.noted.get(String(threadId))]) if (x && !isRemoteCachePath(x) && (!fp || codexLaterFile(x, fp))) fp = x;   // B-437e unit 1 B1: the latest name known, no disk read
  return fp || null;
}
/** A thread's rollout, never walked on this thread: → { fp, known } (fp null + known = «none»; known false = «not known yet») */
function codexRolloutLookup(threadId) {
  if (!threadId) return { fp: null, known: true };
  if (!isMainThread) return { fp: findCodexSessionJsonlPathWalking(threadId), known: true };   // a worker's own thread: walked there, as before
  ROLLOUT_INDEX.asks++;
  const kept = keptCodexPath(threadId);
  if (kept) return { fp: laterSeen(threadId, kept) || kept, known: true };
  const last = ROLLOUT_INDEX.last, now = Date.now();
  const read = last ? pathIn(last, threadId) : null;   // a name a walk READ is a fact, even from a walk that failed later
  const noted = ROLLOUT_INDEX.noted.get(threadId);   // a fetch wrote it (the remote cache), or the list's own walk named it (noteCodexTakenBack): known at once
  if (noted && !isRemoteCachePath(noted) && codexLaterFile(noted, read) && fs.existsSync(noted)) { ROLLOUT_INDEX.missAt.delete(threadId); return { fp: keepCodexPath(threadId, noted), known: true }; }   // B-437e unit 1 B1: a later file outranks an older walk's answer
  if (read && !isRemoteCachePath(read) && fs.existsSync(read)) { ROLLOUT_INDEX.missAt.delete(threadId); return { fp: keepCodexPath(threadId, read), known: true }; }
  if (noted && !codexLaterFile(read, noted) && fs.existsSync(noted)) { ROLLOUT_INDEX.missAt.delete(threadId); return { fp: noted, known: true }; }   // B3: after a restart a fetch that got the first file alone (its machine down) never hides a later copy the walk read
  if (read && fs.existsSync(read)) { ROLLOUT_INDEX.missAt.delete(threadId); return { fp: read, known: true }; }
  let missAt = ROLLOUT_INDEX.missAt.get(threadId);
  if (missAt === undefined) { missAt = now; keepBounded(ROLLOUT_INDEX.missAt, threadId, now); }
  if (last && last.ok && last.startedAt >= missAt) {
    if (now - last.startedAt < CODEX_NONE_FRESH_MS) {
      // ONE EXACT LOOK before «none» (r1638): the remote cache's exact names in every host folder the walk listed — a copy a
      // fetch wrote since (an existsSync each, never a listing)
      for (const d of last.hostDirs || []) for (const ext of ['.jsonl', '.jsonl.zst']) { const f = path.join(d, idOfKey(threadId) + ext); if (fs.existsSync(f)) { ROLLOUT_INDEX.missAt.delete(threadId); return { fp: f, known: true }; } }
      return { fp: null, known: true };
    }
    ROLLOUT_INDEX.missAt.set(threadId, now);   // that «none» is a minute old: a walk begun from now decides again
  }
  requestRolloutWalk();
  return { fp: null, known: false };
}
/** The same, awaiting the walk it asks: at most two walks (a running one begun before the miss, then one after) inside
 *  `boundMs`; past them → «not known yet» (the walk goes on: the next ask reads what it left). ONE awaited ask a thread at a
 *  time (a second asker joins it), and an ask of a thread whose last awaited ask ended «not known yet» with nothing moved since
 *  answers at once — an attach, a resume's three questions, never wait the bound twice (r1638). */
function codexRolloutLookupAsync(threadId, { boundMs = CODEX_ASK_BOUND_MS } = {}) {
  const first = codexRolloutLookup(threadId);
  if (first.known) { ROLLOUT_INDEX.late.delete(threadId); return Promise.resolve(first); }
  if (ROLLOUT_INDEX.late.get(threadId) === ROLLOUT_INDEX.ended) return Promise.resolve(first);   // waited already, nothing moved since
  const joined = ROLLOUT_INDEX.asking.get(threadId);
  if (joined) return joined;
  const job = (async () => {
    let r = first;
    const until = Date.now() + boundMs;
    for (let walks = 0; !r.known && walks < 2; walks++) {
      const p = ROLLOUT_INDEX.running || requestRolloutWalk();
      const left = until - Date.now();
      if (!p || left <= 0) break;
      let timer = null;
      const late = await Promise.race([p.then(() => false), new Promise((res) => { timer = setTimeout(() => res(true), left); })]);
      clearTimeout(timer);
      r = codexRolloutLookup(threadId);
      if (late) break;
    }
    if (r.known) ROLLOUT_INDEX.late.delete(threadId); else keepBounded(ROLLOUT_INDEX.late, threadId, ROLLOUT_INDEX.ended);
    return r;
  })().finally(() => { ROLLOUT_INDEX.asking.delete(threadId); });
  ROLLOUT_INDEX.asking.set(threadId, job);
  return job;
}
/** A fetch WROTE a thread's rollout (hosts.fetchTranscript → the codex harness's noteFetched): the index knows it at once */
function noteCodexRollout(threadId, fp) {
  if (!threadId || !fp) return;
  if (isRemoteCachePath(fp) && !String(threadId).startsWith(FILE_KEY)) noteCodexRollout(fileKey(codexFileIdOf(fp) || threadId), fp);   // B-437e unit 1 B1, B3: a first file's copy bears the conversation's id alone, a later one its own name — each is the answer to both questions
  const was = ROLLOUT_INDEX.noted.get(String(threadId));
  if (was === String(fp) || codexLaterFile(was, fp)) return;   // B-437e unit 1 B1: said already, or a later file of the conversation is
  keepBounded(ROLLOUT_INDEX.noted, String(threadId), String(fp));
  ROLLOUT_INDEX.missAt.delete(String(threadId)); ROLLOUT_INDEX.late.delete(String(threadId));
}
/** r15241 (B-54e3 unit 3): THE PLACES A LOOKUP WOULD TAKE, from memory and in its own order — the kept path, the name the last walk read on
 *  this machine, a fetched copy, a name it read in the remote cache; a kept .zst a minute old gives way to a name a later walk read here
 *  (keptCodexPath's rule). Each as the plain file, then its .zst twin: a rollout is compressed, or written again, beside its old name, and
 *  the plain wins. No file call and no walk asked: whoever reads one (the transcript worker) says whether a file is there.
 *  B-437e unit 1 B1: a LATER file of the conversation goes before all of those, whichever of them names it (laterSeen's rule), and a file of
 *  this machine before a copy of another's (B3) */
function codexRolloutPlaces(threadId) {
  const id = String(threadId || ''), noted = ROLLOUT_INDEX.noted.get(id) || null;
  if (!id) return [];
  const k = CODEX_PATH_KEPT.get(id) || null, last = ROLLOUT_INDEX.last, read = last ? last.pathOf(id) : null, here = read && !isRemoteCachePath(read) ? read : null;
  const older = !!(k && here && k.fp.endsWith('.jsonl.zst') && last.startedAt > k.at + CODEX_ZST_KEPT_MS);
  const latest = (fps) => fps.filter(Boolean).sort((a, b) => (codexLaterFile(a, b) ? -1 : codexLaterFile(b, a) ? 1 : 0));
  return twinsOf([...latest([...(older ? [here, k.fp] : [k && k.fp, here]), noted && !isRemoteCachePath(noted) ? noted : null]), ...latest([noted, read])]);
}
/** each file as the plain one, then its .zst twin, every name once */
const twinsOf = (fps) => [...new Set(fps.flatMap((fp) => { const plain = fp.endsWith('.zst') ? fp.slice(0, -'.zst'.length) : fp; return [plain, plain + '.zst']; }))];
/** B-437e unit 1 B2 under r15241: EVERY FILE OF ONE CONVERSATION THAT MEMORY NAMES, this machine's before a copy — what the hub hands the
 *  worker that reads its earlier files (codexEarlierFiles), which walks only for one that is not among them; of two copies the one a fetch
 *  wrote before the one a walk read (codexRolloutLookup's rule). No file call, no walk asked */
function knownCodexFiles(threadId) {
  const id = String(threadId || ''), all = [...namedFiles(id), ...[id, fileKey(id)].map((x) => (CODEX_PATH_KEPT.get(x) || {}).fp)].filter(Boolean);
  return twinsOf([...all.filter((f) => !isRemoteCachePath(f)), ...all.filter(isRemoteCachePath)]);
}
const namedFiles = (id) => { const last = ROLLOUT_INDEX.last; return [...ROLLOUT_INDEX.noted.values(), ...(last && last.filesOf ? [...last.filesOf(id), last.fileOf(id)] : [])].filter((f) => f && path.basename(f).includes(id)); };
/** …and where the transcript worker's search found it: a rollout on this machine is kept, a remote-cache copy noted as a fetch's is */
function noteCodexPlace(threadId, fp) {
  if (!threadId || !fp) return;
  if (isRemoteCachePath(fp)) noteCodexRollout(threadId, fp);
  else { ROLLOUT_INDEX.missAt.delete(String(threadId)); keepCodexPath(String(threadId), fp); }
}
/** B-437e unit 1 B3: THE PRESENT FILE OF A PAIRED MACHINE's CONVERSATION IS NOT HERE — its fetch named it and could not bring it (null: it
 *  came). What is here ends before it, and every read says so in that place: the last file that is here was taken for the present one, its
 *  taken-back turns shown as they stood and not a word of the later ones. */
const _notFetched = new Map();
function noteCodexNotFetched(threadId, name) { if (name) keepBounded(_notFetched, String(threadId), String(name)); else _notFetched.delete(String(threadId)); }
const codexNotFetched = (threadId, present) => { const n = _notFetched.get(String(threadId || '')); return n && present && isRemoteCachePath(present) && codexLaterFile(n, present) ? n : null; };
/** B-437e unit 1 B1: THE LIST's OWN WALK (the worker reads the names of a folder that moved, every few seconds) SAW FILES A TAKE-BACK
 *  BEGAN — each is noted for its conversation (the latest stands) and for its own id, so an open conversation taken back in Codex's
 *  own terminal is read from its new file at the next open: no press, no restart, no walk of this index. */
function noteCodexTakenBack(fps) {
  for (const fp of Array.isArray(fps) ? fps : []) {
    if (!codexTakenBack(fp)) continue;
    noteCodexRollout(fileKey(codexFileIdOf(fp)), fp); noteCodexRollout(codexThreadIdOf(fp), fp);
  }
}
/** The boot's warm (before the restore's first codex read) and a test's wait: the running walk, or a new one. */
function warmCodexRolloutIndex() { return ROLLOUT_INDEX.running || requestRolloutWalk() || Promise.resolve(ROLLOUT_INDEX.last); }
/** The index's epoch: how many walks have RUN and ended. A reader that read «not known yet» reads again only once it has moved (a
 *  synchronous road asked in a loop does no work and asks no walk between two walks). */
function rolloutIndexEpoch() { return ROLLOUT_INDEX.ended; }
/** A walk begun NOW (after any running one ends): what a store's writer, or a leg that has just written rollouts, awaits so the
 *  index has seen them. → the index it left */
async function refreshCodexRolloutIndex() { if (ROLLOUT_INDEX.running) await ROLLOUT_INDEX.running; return (await (requestRolloutWalk() || Promise.resolve(ROLLOUT_INDEX.last))); }
/** What the index has done (a leg reads it): its walks, the last walk's facts, whether one runs. */
/** r2873 (d): THE INDEX's WALKS KEEP FAILING — UNREADABLE_AFTER failed walks in a row (a folder of the tree that can never be listed: a
 *  walk «could not be whole» each time). A reader's «not known yet» then says a folder cannot be read instead of promising for ever */
const UNREADABLE_AFTER = 3;
function rolloutIndexUnreadable() { const l = ROLLOUT_INDEX.last; return ROLLOUT_INDEX.failStreak >= UNREADABLE_AFTER && !!l && !l.ok && !l.cut; }
function rolloutIndexStats() { const l = ROLLOUT_INDEX.last; return { walks: ROLLOUT_INDEX.walks, ended: ROLLOUT_INDEX.ended, asks: ROLLOUT_INDEX.asks, running: !!ROLLOUT_INDEX.running, retrying: !!ROLLOUT_INDEX.retry, failStreak: ROLLOUT_INDEX.failStreak, missed: ROLLOUT_INDEX.missAt.size, kept: CODEX_PATH_KEPT.size, last: l ? { ok: l.ok, rollouts: l.rollouts, dirs: l.dirs, startedAt: l.startedAt, endedAt: l.endedAt } : null }; }
function _resetRolloutIndexForTests() {
  ROLLOUT_INDEX.gen++; ROLLOUT_INDEX.ended++;   // every walk still out is detached (its end writes nothing); readers re-read
  if (ROLLOUT_INDEX.retry) { clearTimeout(ROLLOUT_INDEX.retry); ROLLOUT_INDEX.retry = null; }
  ROLLOUT_INDEX.last = null; ROLLOUT_INDEX.running = null; ROLLOUT_INDEX.walks = 0; ROLLOUT_INDEX.failStreak = 0;
  for (const m of [ROLLOUT_INDEX.missAt, ROLLOUT_INDEX.noted, ROLLOUT_INDEX.late, ROLLOUT_INDEX.asking, CODEX_PATH_KEPT, CODEX_WALKS_OUT]) m.clear();
}
function _setRolloutTimingForTests({ retryMs } = {}) { ROLLOUT_TIMING.retryMs = retryMs == null ? CODEX_WALK_RETRY_MS : Number(retryMs); }

/** Locate a thread's rollout: `…-<threadId>.jsonl`, else its `.jsonl.zst`
 *  twin (codex ≥0.153 compression; the plain file wins when both exist), then
 *  the remote-jsonl cache. Returns the REAL path — readers materialize. A local hit is kept (B-a60e, above).
 *  B-a60e remainder: on the hub's thread (and the device agent's) it NEVER walks — the rollout index answers, and null is
 *  «none» or «not known yet» (codexRolloutLookup says which; an asynchronous caller awaits codexRolloutLookupAsync). A
 *  worker's thread (the transcript worker, the search index) walks synchronously as before: its own thread, off the loop. */
function findCodexSessionJsonlPath(threadId) {
  return threadId ? codexRolloutLookup(threadId).fp : null;
}
/** → the path (null = «none» or «not known yet» after the bounded wait) */
async function findCodexSessionJsonlPathAsync(threadId, opts) { return (await codexRolloutLookupAsync(threadId, opts)).fp; }
/** B-437e unit 1 B1: THE FILE WITH THIS OWN ID (what a history_base names), by the same index, the same three answers and the same
 *  waits as a conversation's present file above. */
const codexFileLookup = (fileId) => (fileId ? codexRolloutLookup(fileKey(fileId)) : { fp: null, known: true });
const codexFileLookupAsync = (fileId, opts) => (fileId ? codexRolloutLookupAsync(fileKey(fileId), opts) : Promise.resolve({ fp: null, known: true }));
/** B-437e unit 1 B2: EVERY FILE OF ONE CONVERSATION, the latest first — for a thing that is in one of them and names no file (a picture's
 *  place is its conversation and its call). [] for a conversation never taken back: its one file is the present one, and nothing is
 *  walked for it. The hub's thread answers from the index, a worker's walks. */
function codexConversationFiles(threadId) {
  const now = findCodexSessionJsonlPath(threadId), id = String(threadId || '');
  if (!now || !codexTakenBack(now)) return [];
  const all = isRemoteCachePath(now) ? copiesOf(now, id) : isMainThread ? (ROLLOUT_INDEX.last && ROLLOUT_INDEX.last.filesOf ? ROLLOUT_INDEX.last.filesOf(id) : []) : _walkJsonlFiles(CODEX_SESSIONS_DIR).filter((f) => codexThreadIdOf(f) === id);
  return [...new Set([now, ...all])].sort((a, b) => (codexLaterFile(a, b) ? -1 : codexLaterFile(b, a) ? 1 : 0));
}
/** B-437e unit 1 B3: the copies here of one conversation's files on a paired machine, `now` among them (its name, or its first file's copy,
 *  bears the conversation's id). The hub's thread reads no folder: what the last walk read and what a fetch has written since. */
function copiesOf(now, id) {
  const folder = path.dirname(now), known = isMainThread ? namedFiles(id) : fs.readdirSync(folder).map((n) => path.join(folder, n));
  return known.filter((f) => f && path.dirname(f) === folder && path.basename(f).includes(id) && /\.jsonl(?:\.zst)?$/.test(f));
}
function findCodexSessionJsonlPathWalking(threadId) {
  const kept = keptCodexPath(threadId, { walking: true });
  if (kept) return laterSeen(threadId, kept) || kept;   // B-437e unit 1 B2: a worker walks once a conversation and has no list to learn from — the later file is the one its asker named (noteCodexRollout)
  const id = idOfKey(threadId), byFile = id !== String(threadId);
  let zst = null, plain = null, back = null;   // back: the latest file a take-back of this conversation began (B-437e unit 1 B1: the whole tree is read for it)
  for (const fp of _walkJsonlFiles(CODEX_SESSIONS_DIR)) {
    if (!byFile && codexTakenBack(fp) && codexThreadIdOf(fp) === id) { if (!back || codexLaterFile(fp, back) || (isZstPath(back) && !isZstPath(fp) && !codexLaterFile(back, fp))) back = fp; continue; }
    if (fp.endsWith(`${id}.jsonl`)) { if (byFile) return keepCodexPath(threadId, fp); plain = plain || fp; }
    if (!zst && fp.endsWith(`${id}.jsonl.zst`)) zst = fp;
  }
  if (back || plain || zst) return keepCodexPath(threadId, back || plain || zst);
  // Remote-cache scan (B-10ed, mirrors session-store's claude cache scan):
  // hosts.fetchCodexJsonl pulls a host's rollout into
  // data/remote-jsonl/<hostId>/codex/<threadId>.jsonl — finding it here makes
  // every codex history consumer remote-capable for free. B3: a later file's copy has its own name beside it.
  try {
    const hosts = fs.readdirSync(CODEX_REMOTE_ROOT);
    let copy = null;   // the latest over every machine's folder, as the index has it — never the first folder's
    for (const hostDir of hosts) {
      let names = [];
      try { names = fs.readdirSync(path.join(CODEX_REMOTE_ROOT, hostDir, 'codex')); } catch { continue; }
      for (const n of names) if (codexTakenBack(n) && (byFile ? codexFileIdOf(n) : codexThreadIdOf(n)) === id && (!copy || codexLaterFile(n, copy))) copy = path.join(CODEX_REMOTE_ROOT, hostDir, 'codex', n);
    }
    if (copy) return copy;
    for (const hostDir of hosts) {
      for (const ext of ['.jsonl', '.jsonl.zst']) {
        const p = path.join(CODEX_REMOTE_ROOT, hostDir, 'codex', `${id}${ext}`);
        if (fs.existsSync(p)) return p;
      }
    }
  } catch { }
  return null;
}

// Bounded JSONL read: head (session_meta, early turn_context) + tail (recent
// conversation), line-aligned. Two reasons full reads are wrong for huge
// rollouts: (1) Node cannot create a string > ~512MB — readFileSync('utf-8')
// THROWS on a 541MB file and the swallowed error left attach with an empty
// history (blank chat window); (2) even below the limit, parsing hundreds of
// MB of JSON synchronously blocks the event loop for the whole server.
const JSONL_HEAD_BYTES = 2 * 1024 * 1024;
const JSONL_TAIL_BYTES = 32 * 1024 * 1024;
// E8 (b) (主开发 r12233 / r12261): THE FIRST LOAD's BOUND, ONE FUNCTION. Every read of a transcript's resident tail — readJsonlBounded
// tail-only, readJsonlTail's full and append reads, the sliced reads, the gap info's whole rule and its unstamped tail start — reads
// its bound through `tailOf`, so they never disagree on where the resident starts. THE SETTING (history.smallFirstLoad, HELD: no row
// is drawn until the owner's word on the window's numbers) makes it SMALL_TAIL_BYTES for a claude transcript on this machine (its file
// under ~/.claude/projects; a paired machine's copy lives under data/remote-jsonl). Off — the default — every read is today's bytes. A codex rollout, a paired machine's copy, the sub-agent
// viewer (whole), the artifact registry's helper reads (the head+tail road: readJsonlBounded with tailOnly false — not a first load)
// and lastCodexTurnContextAsync (not a first load) keep JSONL_TAIL_BYTES.
// THE WORKER HAS NO SETTINGS: this thread reads the bound (firstLoadTailOf) and hands it as data in every op that reads the tail
// (`tailWord`: nothing at today's bound, so the op's words are today's); a worker's op with none reads JSONL_TAIL_BYTES.
// A SPAN CARRIES ITS BOUND: readJsonlTail's entry records it (`tail`, only where it is not today's), a hit and an append are taken only
// under the same bound — a flip of the setting is one full read, never a span of two bounds.
const SMALL_TAIL_BYTES = 4 * 1024 * 1024;
const SMALL_WHOLE_BYTES = JSONL_HEAD_BYTES + SMALL_TAIL_BYTES;   // the small bound's whole rule (6 MiB): the root's keep floor under the setting
const tailOf = (t) => (Number.isInteger(t) && t > 0 ? t : JSONL_TAIL_BYTES);
let _firstLoadSetting = () => undefined;
/** the hub's settings reader, handed once (src/ws-handler.js) — unwired (a worker, a suite): today's bound */
function wireFirstLoad({ serverSetting } = {}) { _firstLoadSetting = typeof serverSetting === 'function' ? serverSetting : () => undefined; }
const _claudeProjectsDir = () => path.join(os.homedir(), '.claude', 'projects') + path.sep;
/** the setting, on (a hub that wired its reader) — no file asked */
function smallFirstLoadOn() {
  try { return _firstLoadSetting('history.smallFirstLoad') === true; } catch { return false; }
}
/** WILL A FIRST LOAD TAKE A CONVERSATION OF THIS SIZE WHOLE (the whole rule of jsonlGapInfo below, by the bound the loads may read under)? Then nothing of it stands
 *  above the hub's list (主开发 r17789, src/transcript-service.js noOlderPart) */
const wholeAtLoad = (size) => size <= (smallFirstLoadOn() ? SMALL_WHOLE_BYTES : JSONL_HEAD_BYTES + JSONL_TAIL_BYTES);
// E8 (b), THE ROOT (主开发 r12326 (1) way (i), r12328 D1–D5): THE SMALL BOUND ONLY WHERE A SEED IS AT HAND. The decision is the warm's
// (src/session-store.js decideFirstLoad, the async road every open takes before its parse, handed the opener's prefix): the small bound
// only when EVERY prefix that read this conversation in this life has a seed at hand for the file (a pass the convert worker holds, or a
// kept state whose rest fits the attach's wait — src/transcript-service.js seedAtHand, the judgement attachSeed makes). It is kept here
// by the file's path and inode; a sync read only READS it (never asks). No decision, another inode, a bulk warm: today's bound — a
// conversation never walked opens as today, once, while its walk goes on and keeps its state.
const _firstLoadAt = new Map();   // fp → { ino, small } (bounded: FIRST_LOAD_MAX, the oldest let go — a let-go one reads today's bound)
const FIRST_LOAD_MAX = 4096;
/** the warm's decision for a file (src/session-store.js): `small` only with a seed at hand for every prefix that reads it. `late`
 *  (主开发 r12347): an open read under the small bound whose seed did not come — the file takes the small bound no more in this life,
 *  whatever a later forecast says (sticky: a later decision keeps it) */
function noteFirstLoad(fp, { ino = null, small = false, late = false } = {}) {
  if (typeof fp !== 'string' || !fp) return;
  const was = _firstLoadAt.get(fp), isLate = late === true || !!(was && was.late);
  _firstLoadAt.delete(fp); _firstLoadAt.set(fp, { ino: ino == null ? (was && was.ino) || null : String(ino), small: small === true && !isLate, late: isLate });
  while (_firstLoadAt.size > FIRST_LOAD_MAX) _firstLoadAt.delete(_firstLoadAt.keys().next().value);
}
/** has an open of this file been answered late under the small bound in this life (src/session-store.js decideFirstLoad reads it) */
const firstLoadWasLate = (fp) => !!((_firstLoadAt.get(fp) || {}).late);
/** THE ONE READING: the first load's bound for this transcript's file → SMALL_TAIL_BYTES | JSONL_TAIL_BYTES. `st` (a stat in hand):
 *  a decision made for another inode is no decision */
function firstLoadTailOf(fp, st = null) {
  if (!smallFirstLoadOn() || typeof fp !== 'string' || !fp.startsWith(_claudeProjectsDir())) return JSONL_TAIL_BYTES;
  const d = _firstLoadAt.get(fp);
  return d && d.small && (!st || d.ino == null || d.ino === String(st.ino)) ? SMALL_TAIL_BYTES : JSONL_TAIL_BYTES;
}
/** an op's word for the worker: the bound, only where it is not today's — WITH the inode it was decided for (主开发 r12347: this
 *  thread has no stat in hand here; the worker compares it with its own, and another inode reads today's bound) */
const tailWord = (fp) => { const t = firstLoadTailOf(fp); if (t === JSONL_TAIL_BYTES) return {}; const d = _firstLoadAt.get(fp); return { tail: t, ...(d && d.ino != null ? { tailIno: d.ino } : {}) }; };
/** a kept span read under the bound this file's reads take now (the caller's hit checks) */
const spanBoundOk = (entry, fp) => !!entry && tailOf(entry.tail) === firstLoadTailOf(fp, entry);   // the entry's own inode (r12347)
/** the bound a read takes: the caller's (`opts.tail`, a worker's op hands it), else this thread's reading for the file */
const boundFor = (fp, opts, st = null) => {
  if (!(opts && opts.tail !== undefined)) return tailOf(firstLoadTailOf(fp, st));
  // an op's bound decided for another inode than the file read now (主开发 r12347): today's bound
  return opts.tailIno != null && st && String(st.ino) !== String(opts.tailIno) ? JSONL_TAIL_BYTES : tailOf(opts.tail);
};
/** B-437e unit 1 B1 — CUT BEFORE TAIL: where an EARLIER file ends for a history that went on from inside it. `cut` = { untilOrdinal,
 *  endOffset } — the first ordinal that is no longer part of it, and (Codex 0.177.3) that record's byte place. The place is taken where
 *  it fits: a line begins there and carries that ordinal (or a later one). Anything else — the file's end, no place given (an older
 *  Codex), a file written over — is looked for from the file's end backwards, a slab at a time, to the last record below the bound; a
 *  record with no ordinal ends nothing. No record below the bound: the first one that carries an ordinal is the end. ONE RULE FOR EVERY ROAD: a generator that asks for
 *  bytes ({ at, len } → a Buffer), driven by cutPlaceSync (a worker, the synchronous road) and by the sliced read's own handle. */
const CUT_SLAB = 1 << 20, CUT_HEAD = 512, CUT_LINE_MAX = 32 * 1048576;
function* cutPlace(size, { untilOrdinal = null, endOffset = null } = {}) {
  const bound = Number.isInteger(untilOrdinal) ? untilOrdinal : null;
  /** the ordinal of the line that begins at `at` — its head alone where the record starts as Codex writes it, else the whole line */
  function* ordinalAt(at) {
    const head = (yield { at, len: Math.min(CUT_HEAD, size - at) }).toString('latin1');
    const m = /^\{"timestamp":"[^"\\]*","ordinal":(\d+)[,}]/.exec(head);
    if (m) return Number(m[1]);
    for (let len = CUT_HEAD * 8; ; len = Math.min(len * 8, CUT_LINE_MAX)) {
      const buf = yield { at, len: Math.min(len, size - at) }, nl = buf.indexOf(10);
      if (nl === -1 && len < size - at && len < CUT_LINE_MAX) continue;
      try { const r = JSON.parse(buf.toString('utf8', 0, nl === -1 ? buf.length : nl)); return Number.isInteger(r && r.ordinal) ? r.ordinal : null; } catch { return null; }
    }
  }
  if (Number.isInteger(endOffset) && endOffset >= 0 && endOffset < size) {
    const begins = endOffset === 0 || (yield { at: endOffset - 1, len: 1 })[0] === 10;
    if (begins) { const o = yield* ordinalAt(endOffset); if (o !== null && (bound === null || o >= bound)) return endOffset; }
  }
  if (bound === null) return size;
  let end = size;
  for (let hi = size; hi > 0;) {   // the lines that begin in [lo, hi), the last one first
    const lo = Math.max(0, hi - CUT_SLAB), from = Math.max(0, lo - 1), buf = yield { at: from, len: hi - from };
    for (let i = buf.length - 1; i >= -1; i--) {
      i = i < 0 ? -1 : buf.lastIndexOf(10, i);
      if (i === -1 && from > 0) break;      // no line begins before this in the slab
      const at = from + i + 1;
      if (at < hi && at >= lo && at < size) { const o = yield* ordinalAt(at); if (o !== null) { if (o < bound) return end; end = at; } }
      if (i === -1) break;
    }
    hi = lo;
  }
  return end;
}
function cutPlaceSync(fd, size, cut) {
  const g = cutPlace(size, cut);
  let r = g.next();
  while (!r.done) { const b = Buffer.allocUnsafe(r.value.len); r = g.next(b.subarray(0, readExactSync(fd, b, 0, b.length, r.value.at))); }
  return r.value;
}
/** a cut as a read is handed it: null where nothing is cut. `max` (B-437e unit 1 B2): the most bytes before its end this file may give */
const cutOf = (c) => (c && (Number.isInteger(c.untilOrdinal) || Number.isInteger(c.endOffset)) ? { untilOrdinal: Number.isInteger(c.untilOrdinal) ? c.untilOrdinal : null, endOffset: Number.isInteger(c.endOffset) ? c.endOffset : null, ...(c.max > 0 ? { max: c.max } : {}) } : null);
/** B-437e unit 1 B2: ONE CONVERSATION, ONE BOUND. A conversation taken back in Codex's own terminal lies in several files; together they are
 *  what one file of it would be, so they share one resident: never 32 MiB a file (64 of them). Handed the newest file's bytes, then those
 *  of each file before it, the newest first (null: it cannot be unpacked here) → what that file gives: {} all it has, { max } its last
 *  bytes, { hole } nothing, and it is said in its place, null nothing: the held part begins after it, and the older pages (jsonlGapInfo's
 *  `pieces`) end there. The held part is in one piece: behind a file that is not held whole there is nothing of this conversation.
 *  `whole()`: it begins where what is here begins. */
function codexShares(first) {
  let room = JSONL_TAIL_BYTES - Math.min(JSONL_TAIL_BYTES, first || 0), whole = !(first > JSONL_HEAD_BYTES + JSONL_TAIL_BYTES);
  const next = (bytes) => {
    if (!whole) return null;
    if (bytes === null) return { hole: true };
    if (bytes <= room) { room -= bytes; return {}; }
    whole = false;
    return room > 0 ? { max: room } : null;
  };
  next.whole = () => whole;
  return next;
}
const cannotUnpack = (e) => !!e && (e.code === 'EZSTBIG' || e.code === 'EZSTUNSUPPORTED');
/** how many bytes of this file the history takes, read from the file as it stands — unpacked where it is compressed: a worker's road; null: it cannot be
 *  (`refused`: the door's mark on a compressed one, src/zst-plain.js markRefused — its copy is not looked for again) */
function codexBytesOf(f) {
  if (f.refused) return null;
  let plain; try { plain = plainJsonlPath(f.fp); } catch (e) { if (cannotUnpack(e)) return null; throw e; }
  const { size } = fs.statSync(plain), cut = cutOf(f);
  if (!cut) return size;
  const fd = fs.openSync(plain, 'r');
  try { return cutPlaceSync(fd, size, cut); } finally { fs.closeSync(fd); }
}
/** …and what each file of a whole history gives: `files` oldest first, the present one last, each { fp, threadId, untilOrdinal, endOffset }. The
 *  files of one conversation share; a fork's parent is another conversation, with a bound of its own → { gives: a file each, whole: the
 *  present one's conversation is held from where it begins here } */
function codexHeld(files, bytesOf = codexBytesOf) {
  const of = new Map(), gives = [];
  for (const f of files.slice().reverse()) {
    const share = of.get(f.threadId);
    if (share && !share.whole()) { gives.unshift(null); continue; }   // the held part ends behind it: a compressed one is not unpacked for this read
    const n = bytesOf(f);
    if (!share) of.set(f.threadId, codexShares(n));
    gives.unshift(share ? share(n) : n === null ? { hole: true } : {});
  }
  return { gives, whole: !files.length || of.get(files[files.length - 1].threadId).whole() };
}
/** the same, asked of the worker (a road that reads a file at a time on the main thread); where it cannot answer: by the places the history names
 *  and the sizes the heads' reads saw, with nothing opened here (a compressed present file by its packed size). A file refused is a hole on both,
 *  and one that is not here gives nothing: the others are asked for all the same */
async function codexHeldAsync(files, { door = true } = {}) {   // door: false — a caller in the read line: one with no copy yet is answered { needs: fp }
  const here = files.filter((f) => f.fp), pool = here.length > 1 && !here.some((f) => fileStorageHung(f.fp)) ? _transcriptPoolGet() : null;
  try {
    const r = pool && await pool.call('codexHistoryMergedPage', { files: here, plan: true }, { waitMs: 5000, ...(door ? {} : { door: false }) });
    if (r && Array.isArray(r.gives)) return { gives: files.map((f) => (f.fp ? r.gives[here.indexOf(f)] : {})), whole: r.whole };
  } catch (e) { if (!door && e && e.needs) return { needs: e.needs }; }
  return codexHeld(files, (f) => (f.refused ? null : Number.isInteger(f.endOffset) ? f.endOffset : codexHeadSize(f.fp)));
}
/** B-437e unit 1: A PART OF THE HISTORY THAT IS NOT HERE, said in its place — the hub's own record (no file has it), drawn as the notice line a
 *  record too large to read already is: 'missing' (the file before was not found), 'depth' (a bound ended the walk), 'unread' (this
 *  file is here and could not be unpacked) */
const notHereRecord = (why, fp = null) => ({ type: 'system', subtype: 'vs_earlier_not_here', uuid: `vsearlier-${why}${fp ? '-' + (codexFileIdOf(fp) || path.basename(fp)) : ''}`, why });
/** B-437e unit 1 B2: the time of the last record this file holds before `cut`, or with no cut of its first record — ms; 0 where there is
 *  none, null where it carries no time. A file that was not read throws by its code, a compressed one with no copy here too (plainJsonlPath only
 *  looks). It reads the file's end in growing slabs: a worker's road. */
function codexRecordTime(fp, cut = null) {
  const timeOf = (b) => { const m = /^\{"timestamp":"([^"\\]+)"/.exec(b.toString('latin1', 0, 200)); return (m && Date.parse(m[1])) || null; };
  const plain = plainJsonlPath(fp), size = fs.statSync(plain).size, fd = fs.openSync(plain, 'r');
  try {
    const get = (at, len) => { const b = Buffer.alloc(len); return b.subarray(0, readExactSync(fd, b, 0, len, at)); };
    if (!cut) return size ? timeOf(get(0, Math.min(200, size))) : 0;
    const end = cutPlaceSync(fd, size, cut);
    for (let len = 65536; end > 0; len *= 4) {
      const at = Math.max(0, end - len), b = get(at, end - at), nl = b.subarray(0, -1).lastIndexOf(10);
      if (nl !== -1 || at === 0) return timeOf(b.subarray(nl + 1));
    }
    return 0;
  } finally { fs.closeSync(fd); }
}
function readJsonlBounded(fp, opts = {}) {
  const fp0 = fp;   // E8 (b): the bound is the transcript's own (its path), read before the zstd twin's
  fp = plainJsonlPath(fp); // zstd rollouts read through their materialized twin (S3)
  const stat = fs.statSync(fp);
  let T = opts.tailOnly ? boundFor(fp0, opts, stat) : JSONL_TAIL_BYTES;   // the tail-only road is the first load's; the head+tail road (the artifact registry's helper reads) keeps today's window
  // B-12e0 (主开发 r7937): no `whole` here any more — the sub-agent viewer's whole read was ONE string of the file, and a transcript of
  // about 385 MiB with one character past U+00FF ended the hub there; it is read in byte pages now (transcript-worker.js wholePage)
  const cut = opts.tailOnly ? cutOf(opts.cut) : null;   // B-437e unit 1 B1: an earlier file of a history — its end is found first, the tail is read before it
  if (!cut && stat.size <= JSONL_HEAD_BYTES + T) return fs.readFileSync(fp, 'utf-8');
  const fd = fs.openSync(fp, 'r');
  try {
    const size = cut ? cutPlaceSync(fd, stat.size, cut) : stat.size;
    if (cut && cut.max) T = cut.max;   // its share of the conversation's one bound (codexShares)
    if (size <= (cut && cut.max ? T : JSONL_HEAD_BYTES + T)) { const all = Buffer.alloc(size); return all.toString('utf-8', 0, readWholeSync(fd, all, 0, size, 0)); }
    const tailBuf = Buffer.alloc(T);
    const tn = readWholeSync(fd, tailBuf, 0, T, size - T);   // r7700 / r7717: the whole window or «not read» (ESHORTREAD up to the caller: the transcript worker's op, or parseCodexSessionJsonl's «not loaded»)
    let tail = tailBuf.toString('utf-8', 0, tn);
    tail = tail.slice(tail.indexOf('\n') + 1); // drop the cut-off first line
    // Tail-only display window. The elided head+middle is NOT stitched in with a
    // seam marker anymore — the client seek-loads the whole file backward from
    // this tail as a continuous virtual scroll (no visible truncation notice).
    if (opts.tailOnly) {
      console.warn(`[jsonl] large session file ${fp} (${Math.round(stat.size / 1048576)}MB): tail-only display (last ${Math.round(T / 1048576)}MB), earlier history seek-loaded on scroll`);
      return tail;
    }
    // Legacy head+tail path (no callers pass tailOnly=false today, but keep the
    // head stitch for safety — WITHOUT the old seam-marker injection).
    const headBuf = Buffer.alloc(JSONL_HEAD_BYTES);
    const hn = readWholeSync(fd, headBuf, 0, JSONL_HEAD_BYTES, 0);   // r7700 / r7717: the whole window or «not read» (ESHORTREAD up to the caller: the transcript worker's op, or parseCodexSessionJsonl's «not loaded»)
    let head = headBuf.toString('utf-8', 0, hn);
    head = head.slice(0, head.lastIndexOf('\n') + 1);
    return head + tail;
  } finally { fs.closeSync(fd); }
}

// ── THE INCREMENTAL TAIL (perf lane chunk C, 2.369.167) ──
// readJsonlBounded's tailOnly rule as a BYTE SPAN, so a caller that already
// holds the parse of a file can fold in only what was appended. The rule, in
// bytes: a file ≤ HEAD+TAIL is kept whole (from 0); a bigger one keeps every
// line whose FIRST byte lies strictly after `size − TAIL` (the tail read drops
// the cut-off line up to and including the first '\n' at or after that byte —
// a line starting exactly there is dropped too). `jsonlTailLower(size)` is that
// bound (−1 = keep everything).
function jsonlTailLower(size, tail) { const T = tailOf(tail); return size <= JSONL_HEAD_BYTES + T ? -1 : size - T; }   // E8 (b): `tail` — the bound the read takes (tailOf: today's when none)

/** Read [from, to) of an open fd fully (readSync may return short). */
function _preadAll(fd, from, to) {
  const buf = Buffer.allocUnsafe(Math.max(0, to - from));
  const off = readExactSync(fd, buf, 0, buf.length, from);   // r7700: the hub's one counted reader — truncated under us: a short buffer
  return off === buf.length ? buf : buf.subarray(0, off);
}

/** Parse the lines of `buf` (whose byte 0 is file offset `base` and a line
 *  start). Every '\n'-terminated line is parsed exactly as the string path
 *  does (`trim()`, blank skipped, unparseable skipped, `dropSubagent` = the
 *  session-store isSubagentMessage rule); the bytes after the last '\n' (the
 *  line the writer has not finished) are parsed too — the string path parses
 *  them — but reported apart, never consumed. */
function _parseJsonlLines(buf, base, dropSubagent) {
  const s = _jsonlLineStepper(buf, base, dropSubagent);
  s.step(Infinity);
  return s.finish();
}
/** THE LINE PARSE, ONE IMPLEMENTATION (row B-422c unit 2): `_parseJsonlLines` runs it whole; the sliced road
 *  (`_stepSliced`) runs it a few hundred lines at a time with the loop free between — the same records, starts and end
 *  by construction. `step(n, maxBytes)` parses up to n '\n'-terminated lines (or until maxBytes are consumed) → true once none
 *  is left; `finish()` parses the bytes
 *  after the last '\n' (reported apart, never consumed) and answers {records, starts, end, partial}. */
function _jsonlLineStepper(buf, base, dropSubagent) {
  const records = [], starts = [];
  const keep = (msg) => !(dropSubagent && (msg.parent_tool_use_id || msg.isSidechain));
  let pos = 0;
  return {
    step(n, maxBytes = Infinity) {
      const from = pos;
      for (let i = 0; i < n; i++) {
        const nl = buf.indexOf(10, pos);
        if (nl === -1) return true;
        if (nl > pos) {
          const t = buf.toString('utf8', pos, nl).trim();
          if (t) { try { const msg = JSON.parse(t); if (keep(msg)) { records.push(msg); starts.push(base + pos); } } catch { } }
        }
        pos = nl + 1;
        if (pos - from >= maxBytes) return false;
      }
      return false;
    },
    finish() {
      let partial;
      if (pos < buf.length) {
        const t = buf.toString('utf8', pos, buf.length).trim();
        if (t) { try { const msg = JSON.parse(t); if (keep(msg)) partial = msg; } catch { } }
      }
      return { records, starts, end: base + pos, partial };
    },
  };
}

const _PROBE = 4096;
/** THE ONE tail reader with a memory. `prev` = the entry this function
 *  returned last time for the same path (or null). Returns
 *  `{entry, mode: 'hit'|'append'|'full', bytes}` — `bytes` = bytes read and
 *  parsed (the probes, ≤ 2 × 4 KiB, are verification and not counted).
 *  entry = {mtimeMs, size, ino, dev, spanStart, spanEnd, messages, starts,
 *  partial, headProbe, tailProbe, incr}: `messages` = every kept record of the
 *  complete lines in [spanStart, spanEnd) in file order, plus the parsed
 *  unterminated tail line when it parses (`partial` = 1); `starts[i]` = the
 *  file offset of messages[i]'s line. OUTPUT IDENTITY: `messages` is
 *  deep-equal to readJsonlBounded(tailOnly) + the line parse at the same size.
 *  An append is taken only when the file is the SAME inode, strictly grown,
 *  the appended region is below the tail bound, and the bytes at both ends of
 *  the cached span re-read equal (the append-only check); anything else is a
 *  full read. `opts.appendOnly` = return null instead of a full read (the
 *  async warm hands the full read to the worker). Never a new array in place:
 *  a caller holding the old `messages` never sees it change. */
function readJsonlTail(fp, prev, opts = {}) {
  const dropSubagent = !!opts.dropSubagent;
  const stat0 = opts.stat || fs.statSync(fp);
  const T = boundFor(fp, opts, stat0);   // E8 (b): the bound this read takes; a kept span read under another is never a hit nor appended to
  const sameBound = !!prev && tailOf(prev.tail) === T;
  // the hit is decided on a stat alone — before the zstd magic read, so an
  // unchanged transcript costs one stat and no read at all
  const isHit = (st) => sameBound && prev.mtimeMs === st.mtimeMs && prev.size === st.size && prev.ino === st.ino;
  if (isHit(stat0)) return { entry: prev, mode: 'hit', bytes: 0 };
  const plain = plainJsonlPath(fp);           // a zstd rollout reads through its materialized twin (S3)
  const stat = plain === fp ? stat0 : fs.statSync(plain);
  if (plain !== fp && isHit(stat)) return { entry: prev, mode: 'hit', bytes: 0 };
  fp = plain;
  const size = stat.size;
  const lower = jsonlTailLower(size, T);
  const fd = fs.openSync(fp, 'r');
  try {
    if (sameBound && prev.incr && prev.ino === stat.ino && prev.dev === stat.dev && size > prev.size
      && prev.spanEnd <= prev.size && lower < prev.spanEnd) {
      const hp = prev.headProbe, tp = prev.tailProbe;
      const headOk = _preadAll(fd, prev.spanStart, prev.spanStart + hp.length).toString('latin1') === hp;
      const tailOk = headOk && _preadAll(fd, prev.spanEnd - tp.length, prev.spanEnd).toString('latin1') === tp;
      if (headOk && tailOk) {
        const buf = _preadAll(fd, prev.spanEnd, size);
        const got = _parseJsonlLines(buf, prev.spanEnd, dropSubagent);
        const nOld = prev.messages.length - (prev.partial ? 1 : 0);
        let drop = 0;
        while (drop < nOld && prev.starts[drop] <= lower) drop++;
        // lower < prev.spanEnd (checked above) ⇒ no appended line can be at or below it
        const messages = prev.messages.slice(drop, nOld).concat(got.records);
        const starts = prev.starts.slice(drop, nOld).concat(got.starts);
        if (got.partial !== undefined) messages.push(got.partial);
        const end = got.end;
        let spanStart = prev.spanStart;
        let headProbe = hp;
        if (lower >= spanStart) {                 // the head slid: re-anchor on the first kept line
          spanStart = starts.length ? starts[0] : end;
          headProbe = _preadAll(fd, spanStart, Math.min(end, spanStart + _PROBE)).toString('latin1');
        }
        const tailFrom = Math.max(spanStart, end - _PROBE);
        const tailProbe = end - prev.spanEnd >= end - tailFrom
          ? buf.toString('latin1', tailFrom - prev.spanEnd, end - prev.spanEnd)
          : _preadAll(fd, tailFrom, end).toString('latin1');
        const readEnd = prev.spanEnd + buf.length;
        const entry = { mtimeMs: readEnd === size ? stat.mtimeMs : -1, size: readEnd, ino: stat.ino, dev: stat.dev, spanStart, spanEnd: end, messages, starts, partial: got.partial !== undefined ? 1 : 0, headProbe, tailProbe, incr: true, ...(T !== JSONL_TAIL_BYTES ? { tail: T } : {}) };
        return { entry, mode: 'append', bytes: buf.length };
      }
    }
    if (opts.appendOnly) return null;
    // FULL: exactly readJsonlBounded's tailOnly rule, on bytes
    const from = Math.max(lower, 0);
    const raw = _preadAll(fd, from, size);
    let start = from, buf = raw, incr = true;
    if (lower >= 0) {
      const nl = raw.indexOf(10);
      if (nl === -1) incr = false;              // one line longer than the tail: the string path keeps the fragment — never extended
      else { buf = raw.subarray(nl + 1); start = from + nl + 1; }
      if (opts.warnLarge !== false) console.warn(`[jsonl] large session file ${fp} (${Math.round(size / 1048576)}MB): tail-only display (last ${T / 1048576}MB), earlier history seek-loaded on scroll`);
    }
    const got = _parseJsonlLines(buf, start, dropSubagent);
    const messages = got.records;
    if (got.partial !== undefined) messages.push(got.partial);
    const end = got.end;
    const readEnd = from + raw.length;
    const entry = {
      // a short read (truncated under us) is never a hit next time
      mtimeMs: readEnd === size ? stat.mtimeMs : -1, size: readEnd, ino: stat.ino, dev: stat.dev, spanStart: start, spanEnd: end,
      messages, starts: got.starts, partial: got.partial !== undefined ? 1 : 0,
      headProbe: buf.toString('latin1', 0, Math.min(end - start, _PROBE)),
      tailProbe: buf.toString('latin1', Math.max(0, end - start - _PROBE), end - start),
      incr,
      ...(T !== JSONL_TAIL_BYTES ? { tail: T } : {}),   // E8 (b): the bound the span was read under (only where it is not today's)
    };
    return { entry, mode: 'full', bytes: raw.length };
  } finally { fs.closeSync(fd); }
}

/** A WINDOW THAT COUNTS ITS OWN READ (E8 unit 11, 主开发 r16307; src/view-list.js): TWO READS BY THE BYTE ITS LIST BEGINS AT. `jsonlHeadAt` = is a line's start there, and what
 *  stands at it (at most `len` bytes), with the file's own numbers; `end` = { at, len }: the bytes before the place the window's count went to, too. Does this file still hold what it drew */
function jsonlHeadAt(fp, byte, len, end = null) {
  const fd = fs.openSync(plainJsonlPath(fp), 'r');
  try {
    const st = fs.fstatSync(fd), head = _preadAll(fd, byte, Math.min(st.size, byte + len));
    return { ino: st.ino, dev: st.dev, size: st.size, line: byte === 0 || (byte < st.size && _preadAll(fd, byte - 1, byte)[0] === 10), head: head.toString('latin1'), len: head.length,
      end: end ? _preadAll(fd, Math.max(0, end.at - end.len), Math.min(st.size, end.at)).toString('latin1') : null };
  } finally { fs.closeSync(fd); }
}
/** `readJsonlPart` = the lines in [from, to), `from` a line's start; no `to`: to the file's end, its unfinished last line as the tail's reader has it. The same line rule, an entry of the
 *  same form, with no probes: it is one window's, never the store's entry of the file */
function readJsonlPart(fp, { from = 0, to = null, dropSubagent = false } = {}) {
  const fd = fs.openSync(plainJsonlPath(fp), 'r');
  try {
    const st = fs.fstatSync(fd), buf = _preadAll(fd, from, to == null ? st.size : Math.min(to, st.size)), got = _parseJsonlLines(buf, from, dropSubagent), messages = got.records;
    if (got.partial !== undefined) messages.push(got.partial);
    return { entry: { size: st.size, ino: st.ino, dev: st.dev, spanStart: from, spanEnd: got.end, messages, starts: got.starts, partial: got.partial !== undefined ? 1 : 0, tailProbe: buf.toString('latin1', Math.max(0, got.end - from - _PROBE), got.end - from) }, mode: 'part', bytes: buf.length };
  } finally { fs.closeSync(fd); }
}


// ── Byte-offset line index for seek-based lazy loading of huge JSONL files ──
// A full readFileSync is impossible (>512MB string) and a full normalize is
// expensive, but the MIDDLE of a big rollout is still seek-readable: build a
// line→byte-offset table ONCE (streaming, Buffer scan — never holds the whole
// file as a string), cache it by mtime+size, then read any line range by
// pread without touching the rest. This is how the WebUI lets you scroll into
// the elided middle that head+tail loading skips.
// E3 (lane lg-store-writes, 主开发 r7082 / r7106): THE LINE INDEX IS A FOLD (src/transcript-folds.js) — the same table by the same raw
// newline scan, kept in a typed array (`offsets` an exact-length view: indexed, `.length` = `totalLines`, as the release's array was),
// extended by the appended bytes only when the file is the same file (dev, ino, its first 4 KiB, its old end a newline: the release
// extended over a replaced file whose old end byte was a newline), and built in PAGES under a fold lane's page — a page spent ⇒ the
// internal FOLD_MORE, which the driver (foldedCall, below) asks again; a synchronous caller (no page) builds it whole, as the release
// did. It lives in ONE worker (the file's fold lane) under one cache bounded by counted bytes — never 32 files first-in-first-out
const LINE_INDEX_CHUNK = 16 * 1024 * 1024;   // the old way's whole-file scan's chunk (searchJsonlFull: a paired machine's agent's op body)
const FOLDS = require('../transcript-folds.js');
const _folds = FOLDS.create();   // THIS module copy's folds (a suite's mutant copy of this file judges with its own)
// 主开发 r9142 (1)–(3): THE LINE BOUND — a transcript record longer than this is NEVER handed to a parse: not by the walk
// (transcriptConvert's lineAt) and not by the slab it falls back to (readJsonlLineRange). Its length is read off the line index,
// its bytes are never read, and ONE stand-in record takes its place — the hub's own, never the CLI's («system» /
// «vs_record_not_read», its line and its size; keyed by its own uuid, so the walk's card and the slab's are one id) — which the
// manager draws as one card saying a record of that size is not shown here. 64 MiB: the coordinator's word (the kb says why).
const LINE_BOUND = FOLDS.LINE_BOUND;   // ONE constant (src/transcript-folds.js)
let lineBound = LINE_BOUND;   // tests only (_setLineBoundForTest)
const { lineCarry } = require('../line-bound.js');   // row B-54e3: the one carry — the old way's whole-file scan (searchJsonlFull) rides it
const PARSES = { n: 0, max: 0 };   // the lines these two readers handed to the parse, and the longest (a leg counts them)
const notReadRecord = (line, bytes) => ({ type: 'system', subtype: 'vs_record_not_read', uuid: `vsnotread-${line}-${bytes}`, line, bytes });
const parseCounted = (t) => { PARSES.n++; if (t.length > PARSES.max) PARSES.max = t.length; return JSON.parse(t); };

function getJsonlLineIndex(fp) { return _folds.index(plainJsonlPath(fp)); }

// Which line indices does the head+tail window cover? Lines [0, headEndLine)
// are in the head, [tailStartLine, totalLines) in the tail; the gap in between
// is what lazy loading fetches. Returns null when the file isn't elided.
// ── Worker-backed async variants (2.235.0) ──
// The sync scans above are correct but SINGLE-THREADED: on huge transcripts a
// line-index build runs seconds and a 32MB tail parse ~0.5-1s, and every such
// call blocks the ONE event loop for the whole server (the userL incident's
// degradation was exactly these, invisible in machine CPU%). The async
// variants run the SAME functions in a persistent worker (transcript-worker
// requires this module — zero duplication; the mtime+size caches live worker-
// side where the work happens). Worker down/timeout ⇒ sync inline fallback,
// identical behavior without the isolation.
// THE HISTORY READ'S BOUNDS (lane resume-all-paced L3 cure): the history lane worker's heap (above), and a page's size — 8192 lines
// AND 4 MB of their text, whichever comes first (a run of big tool outputs no longer crosses the thread line as one clone)
let HISTORY_HEAP_MB = 768, HISTORY_SOFT_CHECK = true;
const PAGE_LINES = 8192, PAGE_BYTES = 4 * 1048576;
/** tests only (test-codex-history-bound): the history lane's heap bound — its hard limit is read when the pool is made, its soft
 *  check at each page; `soft: false` sends no soft check (the red control: the hard limit alone, under a parent heap flag) */
function _setHistoryHeapMbForTest(mb, { soft = true } = {}) { HISTORY_HEAP_MB = mb; HISTORY_SOFT_CHECK = soft; }
/** row B-422c's legs: a stand-in transcript pool (`{call, inPlace?}`) in the real one's place; null = build the real one again */
function _setTranscriptPoolForTest(p) { _workerScript = true; _transcriptPool = p === false ? false : ZP.withDoor(p || null); _poolFails = p === false ? POOL_RETRY_MAX : 0; _poolRetryAt = 0; }   // false: no pool on this process, its build's tries spent (poolGone)
// what the paged reads did (the legs assert the paged road was taken; a field hub's numbers): pages served, reads done in pages,
// snapshots found gone, one-shot reads, reads that gave up (each with its reason, onFail)
const _pagedStats = { pages: 0, reads: 0, gone: 0, oneShot: 0, failed: 0 };
function pagedReadStats() { return { ..._pagedStats }; }
// B-f3f9: what the merged reads did (a conversation's whole history merged in the worker): pages, reads, snapshots gone, give-ups
const _mergedStats = { pages: 0, reads: 0, gone: 0, failed: 0 };
function mergedReadStats() { return { ..._mergedStats }; }
// A CODEX PARSE ON THE MAIN LOOP IS SAID (L3 cure, 主开发 23:16Z): every one is counted, and logged with its reason and size —
// the off-loop road failed (gone twice, the lane busy, the worker died, its heap bound, no pool), or a caller read a reader before
// its off-loop read. The road stays (a missing pool must not lose the history); it stops being invisible.
const _onLoop = { count: 0, recent: [] };
function codexParsesOnLoop() { return { count: _onLoop.count, recent: _onLoop.recent.slice() }; }
function _noteParseOnLoop(threadId, fp, why) {
  let mt = true; try { mt = require('worker_threads').isMainThread; } catch { }
  if (!mt) return;   // a worker's parse (the search index's) holds no loop of the hub's
  let mb = 0; try { mb = Math.round(fs.statSync(fp).size / 1048576); } catch { }
  _onLoop.count++;
  _onLoop.recent.push({ at: Date.now(), threadId, mb, why }); if (_onLoop.recent.length > 20) _onLoop.recent.shift();
  try { global.__vsMetric?.('codex-parse-on-loop', 1); } catch { }
  console.warn(`[codex] parsed ${threadId} (${mb} MB rollout) ON THE MAIN LOOP — ${why || 'no reason given'}`);
}

let _transcriptPool = null, _workerScript = null, _inPlace = null;
// E3 (主开发 r7106 (E), (2); r7410 THE MUST): THE TWO FOLD LANES' workers — the hung memory asked, never added to (hungMs 0: a page's
// deadline is said by its caller as the storage's). NO HEAP CAP OF THEIR OWN: the line-range read (a gap slab a person scrolls into, a
// teleport's whole read) runs here, and the release answered it on the general workers under the runtime's own limit — a slice-sized cap
// ended the worker on a large slab and every Retry rebuilt and ended again. The folds' own bound is the worker's check at each op's end
// (src/transcript-folds.js BOUND: evicting, least recently used first)
const FOLD_LANE = { hungMs: 0 };
// B-f64b cure (主开发 11:47Z): a pool whose construction failed is tried again — every POOL_RETRY_MS, POOL_RETRY_MAX times in all,
// each failure said with its try — never «inline for good» after one failure (every codex row would read «still checking» until a restart)
const POOL_RETRY_MS = 60000, POOL_RETRY_MAX = 5;
let _poolFails = 0, _poolRetryAt = 0;
function _transcriptPoolGet() {
  // B-3b03: a bundle that ships no worker script (the device agent's single file) runs every op IN PLACE, on its own loop —
  // exactly what the release's inline runner did there (the device's task scan reads its own transcript: transcript-worker's
  // taskLines, B-299b A2's MUST-2); never on the hub, whose checkout always has the script (the hub's pool refuses instead)
  if (_workerScript === null) _workerScript = fs.existsSync(path.join(__dirname, '..', 'transcript-worker.js'));   // once a process
  if (!_workerScript) return (_inPlace ||= ZP.withDoor({ inPlace: true, call: async (op, payload) => (await require('../transcript-worker').runOp(op, payload)).result }));
  if (_transcriptPool === null || (_transcriptPool === false && _poolFails < POOL_RETRY_MAX && Date.now() >= _poolRetryAt)) {
    try {
      const { SafeFs } = require('../hub-pool').hubPool(path.join(__dirname, '..', 'transcript-worker.js'));   // r2660 (B): never in the device bundle
      // THE HISTORY LANE'S HEAP IS BOUNDED, and only its (lane resume-all-paced L3 cure, 主开发 23:16Z): the bound was measured
      // for the codex history read alone — the pool's two workers also serve Claude's history reads, the line index and the turn
      // scans, unmeasured under a cap, so they keep the runtime's limit as before. Twice: the worker's resourceLimits (a hard
      // limit — which a parent --max-old-space-size REPLACES, as usage-cold-worker.js measured) and its own check of its heap at
      // each page (HISTORY_HEAP_MB, sent with each page — binds under every start of the hub). A page over it is refused by name
      // (`heap_bound`): the snapshot dropped, the worker alive, the next call served; the reader parses on the loop, SAID.
      _transcriptPool = new SafeFs({
        workerPath: path.join(__dirname, '..', 'transcript-worker.js'), name: 'transcript',
        poolSize: 2,
        pathKeys: ['fp'],   // row B-422c: every op names its transcript `fp` — a blocked mount refused by name, a deadline remembered (B-23e5)
        climb: false,       // …that file alone: a transcript op's deadline may end a long parse, so two never name their folder (a project's every conversation)
        laneFor: (op, p) => (op === 'convert' ? 'convert' : op === 'search' ? 'search' : FOLDS.FOLD_OPS.has(op) ? FOLDS.laneOf(p && p.fp) : null),   // E4: the pass in a lane of its own   // E3 (law 2): a fold op in its FILE's lane — one worker a file
        laneOpts: { fold: FOLD_LANE, fold2: FOLD_LANE, history: { resourceLimits: { maxOldGenerationSizeMb: HISTORY_HEAP_MB }, hungMs: 0 }, warm: { resourceLimits: { maxOldGenerationSizeMb: HISTORY_HEAP_MB }, hungMs: 0 }, warm2: { resourceLimits: { maxOldGenerationSizeMb: HISTORY_HEAP_MB }, hungMs: 0 }, convert: CONVERT_LANE },   // row B-422c: the history lane's pages parse a snapshot in memory — its deadline is a parse's, never a dead file: it ASKS the memory, never adds to it (B-23e5's parse-lane rule) · B-80cb cure: the claude warm's two lanes, the same bound and the same parse-lane rule each (they parse the same pages)
        // B-3b03: no inlineRun — the pool never runs an op on the main thread (a refusal reaches its callers; their own sync
        // fallback after ANY pool failure is theirs — SILENT but for parseCodexSessionJsonl's codex-parse-on-loop: row B-422c)
        // B-54e3 unit 7 (round 440): `tailFacts` — a stat and at most 4 MiB read and parsed, a reconnecting page waits on it: `locate`'s 20 s,
        // never the whole read's 60. Run out in its own file ⇒ the file is the storage's (its retry, its gaps), the facts answer as they stood.
        // NOT SHORTER: the clock starts at the send, and a reconnect sends one for each conversation it shows to these two workers at once. One
        // that runs out behind another call (as `locate`'s can) ends that call's worker, the pool remembers THAT call's file, and this ask falls to the warm
        timeouts: { tailFacts: 20000, viewHead: 20000, default: 60000, convert: 60000, search: 30000, gapInfo: 120000, lineRange: 60000, userTurns: 120000, folds: 60000, foldLine: 60000, taskLines: 120000, boundedParsed: 60000, boundedParsedPage: 60000, codexHistoryMergedPage: 120000, jsonlTail: 60000, codexThreadMetas: 30000, codexOpenThreads: 15000, locate: 20000, earlierFiles: 20000, goesOnFrom: 20000, unpack: ZP.UNPACK_MS },
      });
      ZP.withDoor(_transcriptPool);   // B-574d (主开发 r15547): an op over a compressed record whose plain copy does not stand waits for its unpacking (the lane «unpack») and is asked again — for every road below, here alone
      if (_poolFails) console.log(`[transcript-worker] the pool is up (try ${_poolFails + 1})`);
    } catch (e) {
      _transcriptPool = false; _poolFails++; _poolRetryAt = Date.now() + POOL_RETRY_MS;
      console.error(`[transcript-worker] pool unavailable (try ${_poolFails} of ${POOL_RETRY_MAX}${_poolFails < POOL_RETRY_MAX ? `, tried again in ${POOL_RETRY_MS / 1000} s` : ' — not tried again: until a restart every transcript read is refused, saying why, nothing read on the main loop (row B-422c)'}):`, e.message);
    }
  }
  return _transcriptPool || null;
}
// E3 THE DRIVER (law 1; 主开发 r7082 / r7106). A fold op (FOLDS.FOLD_OPS) runs in its file's fold lane as ONE PAGE (64 MiB of bytes or
// 1 s of work; in place on a device agent 4 MiB or 50 ms, the agent's loop turning between pages). Its internal answer `__foldMore` is
// asked again HERE, as a PAGE (a lane job that waits behind every read: safe-fs.js _wait), and nowhere else — «fold_more» reaches no
// page, no agent and no older caller (r7106 (1)). NEVER AFTER A DEADLINE: a page that overran is the storage's (poolRead says it) and
// the next try is a caller's own. The long lines a fold hands back are judged ONCE on the release's own road (foldLineJudged: the
// general pool's parse of that one line; in place on a device) and handed to it (`put`), kept by line. A request gone (opts.signal)
// stops the chain; the cursor stays for the next ask.
let _pageForTest = null;
/** tests only (test-transcript-folds): the driver's page handed small, with its seams (chunk, long, a placed hold); null restores */
function _setPageForTest(p) { _pageForTest = p || null; }
// r7410 (4): THE DRIVER's STATED BOUND — at most FOLD_ASKS_MAX asks a call, past it refused by name ('fold-pages-bound', cause busy).
// A page ends at its bytes OR its time, so the bound is in pages, not bytes (r7846 (d)): 64 MiB pages are 256 GiB, but on a device a page
// ends at 4 MiB or 50 ms and a slow disk reaches the bound well under 16 GiB — no lockout: the pass's state is kept (held 60 s), and the
// next call goes on from where this one stopped. r7410 (5): a SECOND short read says what happened (the file changed while it was read).
// BOTH REFUSALS CARRY NO STATUS, A STATED CHOICE (r7846 (d)): they are the file's answer, not the pool's — poolRead takes them as the op's
// own (poolAnswered) and writes no refusal record and no retry clock (nextReadAt); the route still answers 503 by readerRefusedAnswer
const FOLD_ASKS_MAX = 4096;
const readerRefusedAs = (message, readerCause, why) => Object.assign(new Error(message), { code: 'transcript_reader_restarting', readerCause, why, storageHung: false, readerGone: false, retryAt: Date.now() + 2000 });
let _foldCalls = 0;   // r7846 (a): each driver call's stamp — the folds ask a deadline's line once more at the NEXT call, never a page of this one
// ── E4 STAGE 1 (lane lg-rewind; 主开发 r8146 / r8154): THE CONVERTER's OWN PASS in the lane 'convert' (one worker, no heap cap — row
// B-12e0 — its bound the counted bytes below). One pass a file, resident between pages: each ask feeds the file's lines (through the
// folds' line index) to src/history-pass.js until the page is spent («more»: the driver asks again); a RANGE is answered once the pass
// has passed its end. A replaced file (another dev / inode, a shorter size, another head) starts the pass again; a grown one resumes.
// THE BOUND: every pass's counted bytes (its mint table, its ledger, its checkpoints, its window of full cards) in ONE budget; past
// it the least recently asked pass goes (one asked within its minute and not ended stays: two pages in turn never undo each other).
const PASSES = new Map();
const HISTORY_PASS = path.join(__dirname, '..', 'history-pass.js');   // the HUB's lane only: a computed path is never an input of the device bundle (§107)
const KEPT_SEED = path.join(__dirname, '..', 'kept-seed.js');   // the kept seed's main-thread half: the hub's only, by a computed path (§107)
const PASS_BUDGET = 64 * 1024 * 1024, PASS_HELD_MS = 60000, CARD_BYTES = 512;
let passBudget = PASS_BUDGET, passEvery = null;   // tests only: the budget, a checkpoint spacing
// 主开发 r8943 (A): THE BOUND STANDS, 64 MiB a lane, whatever the file. A pass that alone passes it with a single checkpoint left (its
// counts and its ledger are about 24.5 MiB a GiB: the probe's) is STOPPED and its memory let go; the file is remembered (dev, ino) and
// every later ask of it answers «over-budget» at once — its older pages are E1's slab, said on the page (stage 2's re-walk is stage 2's)
const OVER = new Map(), OVER_MAX = 256;
const WALKS = { n: 0 };   // the walks started since load (a leg counts them)
function noteOver(key, e) { OVER.delete(key); OVER.set(key, { dev: e.dev, ino: e.ino, at: Date.now() }); if (OVER.size > OVER_MAX) OVER.delete(OVER.keys().next().value); }
// ONE TURN OF A WALK (主开发 r18016 (1)): a tenth of a second, not a fold op's whole one. The lane has one worker for the walks of every conversation, and six may be opened at once after a start: a page a person asks
// for goes before every walk nobody waits on, but not before the turn that one is in
const CONVERT_PAGE = Object.freeze({ bytes: FOLDS.PAGE.bytes, ms: 100 });
const CONVERT_LANE = { hungMs: 0 };   // no heap cap (row B-12e0): the lane's bound is the counted bytes above
// (主开发 r9089 (3)) THE BOUND COUNTS WHAT IS HELD: each full card of the window by its own content — the characters of its string
// leaves (src/history-weight.js recordWeight), two bytes a character, plus CARD_BYTES for its frame — never a flat figure a card
const cardsBytes = (cards) => { let n = 0; for (const m of cards || []) n += CARD_BYTES + 2 * HW_WEIGHT(m); return n; };
const HW_WEIGHT = (m) => require('../history-weight.js').recordWeight(m);
const passBytes = (e) => e.pass.mints.bytes() + (e.pass.ledger ? e.pass.ledger.bytes() : 0) + e.pass.checkpoints.reduce((x, c) => x + c.blob.length, 0) + cardsBytes(e.pass.mm.messages) + (e.pass.marks ? e.pass.marks.size * 48 + (e.pass.marks.exactBytes || 0) : 0) + (typeof e.pass.foldBytes === 'function' ? e.pass.foldBytes() : 0);   // stage 2a: the marks by ord, about 48 bytes an entry; r9612: the fold lines too
function passTrim(keep, personAsk = false) {
  let all = 0; for (const e of PASSES.values()) all += passBytes(e);
  for (const h of KEPT_HELD.values()) all += h.bytes;
  for (const [k, h] of [...KEPT_HELD].sort((x, y) => x[1].at - y[1].at)) { if (all <= passBudget) break; all -= h.bytes; KEPT_HELD.delete(k); }   // a held kept state goes first: its file is still on disk
  for (const [k, e] of [...PASSES].sort((x, y) => x[1].at - y[1].at)) {
    if (all <= passBudget) break;
    if (e === keep || (!e.atEnd && Date.now() - e.at < PASS_HELD_MS)) continue;   // a pass short of its file's end, asked in its minute, stays
    if (!personAsk && e.person && Date.now() - e.person < PASS_HELD_MS) continue;   // r9990 MUST B: judged by the ASK that trims — any ask but a person's (a range, a seed) never pushes out a pass a person asked in its last minute; an older mark is no mark (the bound holds)
    if (e.pass.hash) keptPush(e, 'drop');   // r10160 (a): a pass dropped keeps its state (new bytes since the last, the gap)
    all -= passBytes(e); PASSES.delete(k);
  }
  // THE SECOND STEP (the ten lines §6: «past it the oldest checkpoints go first»; the probe: one pass of 1 GiB counted 106.8 MiB, 82.3 of
  // them checkpoints): still past the budget, the pass with the most checkpoint bytes is thinned — every other checkpoint goes and its
  // spacing doubles — until the counted bytes fit or no pass has two left. A range's warm-up grows with the spacing, never its answer
  const cpBytes = (e) => e.pass.checkpoints.reduce((x, c) => x + c.blob.length, 0);
  while (all > passBudget) {
    let big = null; for (const e of PASSES.values()) if (e.pass.checkpoints.length >= 2 && (!big || cpBytes(e) > cpBytes(big))) big = e;
    if (!big) break;
    all -= big.pass.thin();
  }
  // the asked pass ALONE past the budget, nothing left to thin: stopped (r8943 (A)) — the caller answers «over-budget»
  if (keep && passBytes(keep) > passBudget && keep.pass.checkpoints.length < 2) { for (const [k, e] of PASSES) if (e === keep) { PASSES.delete(k); noteOver(k, e); } keep.over = true; }
}
// ── THE KEPT SEED (主开发 r9606, the ten lines of 12-08 03:40Z, r10160) — the worker's half: it MAKES a pass's kept state (the main
// writes it through the store writer: this worker writes nothing) and RESUMES from one, read, parsed and checked here, never on the loop
const KEEP_GAP_MS = 10 * 60 * 1000;   // r10160 (a): a file's kept state is written again at most once in ten minutes
const KEPT_AT = new Map();   // r10299: a state's name → { at, byte } of its last making — the bound is a FILE's, never a pass's (bounded)
const KEPT_OUT = [];   // states made since the last answer: they ride the next FINAL answer, their buffers transferred (r10160: copied nowhere)
const KEPT_HELD = new Map();   // key → a kept state resumed here and HELD (r10160 d): a seed whose wait ran out is not lost
/** a pass's kept state, made now — r10160 (a), r10299: when its walk FIRST reaches the end, then at a later walk's end or when the pass
 *  is dropped — each only with new bytes since the file's last state and never within KEEP_GAP_MS of it (a FILE's bound: a new pass
 *  of the file too) → whether one was made. Each carries its pass's start (`since`): a state made from bytes read before its
 *  conversation's drop is never written after it (kept-seed.js keep, r10299 (3)) */
function keptPush(e, why) {
  const HP = require(HISTORY_PASS), now = Date.now();
  if (!e || !e.pass || !e.pass.hash || !e.keptDir || !e.keptKey || !e.atEnd) return false;
  if (why !== 'first' && !((e.byte || 0) > (e.keptByte || 0))) return false;   // nothing new since this pass's last
  const k = e.keptKey, name = HP.keptName(k.dev, k.ino, k.prefix, k.threadId), last = KEPT_AT.get(name);
  if (last && (now - last.at < KEEP_GAP_MS || !((e.byte || 0) > last.byte))) return false;   // the file's last state: inside the gap, or nothing new
  const head = crypto.createHash('sha1').update(e.head).digest('hex');
  // WHAT IS KEPT ON DISK MUST BE OF USE (主开发 r17893): the checkpoint that is kept lies before the place where an open of the file as it is now begins its list (its last JSONL_TAIL_BYTES), for a list that begins above
  // a checkpoint is not numbered from it: the last one of all lay behind that border till the file had grown by a whole tail. One too far from the file's end to be reached in an attach's wait is not written
  const cp = HP.keptCheckpoint(e.pass, (e.byte || 0) - JSONL_TAIL_BYTES), reach = Number(e.keptReach);
  if (cp && reach > 0 && (e.byte || 0) - cp.start > reach) return false;
  const buf = HP.keptOf(e.pass, { dev: k.dev, ino: k.ino, born: k.born || 0, head, size: e.size, byte: e.byte || 0 }, cp);
  if (!buf) return false;
  const ab = buf.byteOffset === 0 && buf.byteLength === buf.buffer.byteLength ? buf.buffer : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  KEPT_OUT.push({ name, conv: k.threadId, prefix: k.prefix, size: e.size, byte: cp.start, hash: cp.hashAt, why, since: e.madeAt, born: k.born || 0, bytes: ab.byteLength, ab });
  e.keptAt = now; e.keptByte = e.byte || 0;
  KEPT_AT.delete(name); KEPT_AT.set(name, { at: now, byte: e.byte || 0 }); if (KEPT_AT.size > 4096) KEPT_AT.delete(KEPT_AT.keys().next().value);
  return true;
}
/** THE RESUME (law f; r10160 c, d): no pass of this file held — the kept state the main named is read, parsed and checked HERE, the seed
 *  taken from it over the lines since its checkpoint, and the state HELD. → the seed answer with its kept marks | { keptBad: why } (the
 *  main drops that state and says it once; nothing of it reaches a card) | { notThisFile } | { notALine } | { keptBelow } */
function keptSeedOf({ q, keep, st, key, head, prefix, threadId, inputs, fp }) {
  const HP = require(HISTORY_PASS), name = q.kept.name;
  if (!/^[0-9a-f]{64}$/.test(name) || name !== HP.keptName(st.dev, st.ino, prefix, threadId)) return { keptBad: 'not-this-file' };
  let held = KEPT_HELD.get(key);
  if (held && held.born > 0 && held.born !== st.birthtimeMs) held = null;   // r10619 (3): another file under the same numbers
  if (!held || held.dev !== st.dev || held.ino !== st.ino || st.size < held.size) {
    KEPT_HELD.delete(key);
    let buf, fdk;
    try { fdk = fs.openSync(path.join(keep.dir, name), 'r'); } catch { return { keptBad: 'gone' }; }
    try {   // its size first: a file past the bound is refused unread (r10299)
      const sz = fs.fstatSync(fdk).size;
      if (sz > passBudget) return { keptBad: 'too-large' };
      buf = Buffer.allocUnsafe(sz);
      if (readExactSync(fdk, buf, 0, sz, 0) < sz) return { keptBad: 'unreadable' };
    } catch { return { keptBad: 'gone' }; } finally { fs.closeSync(fdk); }
    const k = HP.keptParse(buf, { maxBytes: passBudget, sig: HP.inputsSig(inputs) });
    if (!k.state) return { keptBad: k.bad };
    const f = k.state.file, h = crypto.createHash('sha1').update(head).digest('hex');
    if (String(f.dev) !== String(st.dev) || String(f.ino) !== String(st.ino) || f.head !== h || st.size < f.size) return { keptBad: 'not-this-file' };
    // r10619 (3): THE VERY CONTENT IT WAS BUILT FROM — a file rewritten (a new file: its birth) that took the old numbers again, its
    // head the same and no shorter, is another file; a state made where the file system gives no birth lives one life (kept-seed.js)
    if (Number(f.born) > 0 && f.born !== st.birthtimeMs) return { keptBad: 'not-this-file' };
    k.pass.inputs = inputs;
    held = { dev: st.dev, ino: st.ino, born: Number(f.born) > 0 ? f.born : 0, size: f.size, line: k.state.cp.line, byte: k.state.cp.start, hash: k.state.cp.hashAt, pass: k.pass, bytes: buf.length, at: Date.now() };
    KEPT_HELD.set(key, held);
  }
  held.at = Date.now();
  if (q.ino != null && String(q.ino) !== String(st.ino)) return { notThisFile: true };
  const byte = Math.max(0, Number(q.byte) || 0);
  if (byte < held.byte) return { keptBelow: true };   // a stamp below the kept checkpoint: this state cannot seed it (said; the state stays)
  if (Number.isFinite(q.reachBytes) && st.size - held.byte > q.reachBytes) return { keptBeyond: true };   // r10299: the main judged another state (one landing meanwhile): never a tail past the reach
  // THE LINES SINCE THE KEPT CHECKPOINT, read here in one read from its byte to the file's end (never the whole file's index): split at
  // their line ends; a last line with no line end is not whole and is not fed, as the walk never feeds it
  const n = st.size - held.byte, buf = Buffer.allocUnsafe(n), fd = fs.openSync(fp, 'r');
  let got = 0;
  try { got = readExactSync(fd, buf, 0, n, held.byte); } finally { fs.closeSync(fd); }
  if (got < n) throw Object.assign(new Error(`a short read of the transcript (the kept seed's tail: ${got} of ${n} bytes at ${held.byte}) — not read`), { code: FOLDS.SHORT });
  const starts = [0];
  for (let i = buf.indexOf(0x0a, 0); i !== -1 && i + 1 < got; i = buf.indexOf(0x0a, i + 1)) starts.push(i + 1);
  const wholeN = got > 0 && buf[got - 1] === 0x0a ? starts.length : starts.length - 1, end = held.line + wholeN;
  const entryAt = (k) => {
    const i = k - held.line; if (i < 0 || i >= wholeN) return null;
    const a = starts[i], b = i + 1 < starts.length ? starts[i + 1] : got, start = held.byte + a;
    if (b - a > lineBound) return { line: k, start, rec: notReadRecord(k, b - a) };
    const t = buf.toString('utf8', a, b).trim(); if (!t) return null;
    try { return { line: k, start, rec: parseCounted(t) }; } catch { return null; }
  };
  let lo = 0, hi = wholeN; const off = byte - held.byte;
  while (lo < hi) { const m = (lo + hi) >>> 1; if (starts[m] < off) lo = m + 1; else hi = m; }
  if (lo >= wholeN || starts[lo] !== off) return { notALine: true, byte };
  let seed;
  try { seed = HP.seedAt(held.pass, entryAt, held.line + lo, end); } catch { KEPT_HELD.delete(key); return { keptBad: 'unreadable' }; }
  return { seed, kept: { byte: held.byte, hash: held.hash } };
}
/** the file's first n bytes; a head not read whole is shorter than the pass's own, so the file is judged another one (the pass starts again) */
function headOf(fd, n) { const b = Buffer.alloc(n); const got = readExactSync(fd, b, 0, n, 0); return b.subarray(0, got); }
/** was the file written INTO since the walk last looked at it (an editor's save in place keeps the inode)? The line index's own two signs (src/transcript-folds.js index): the
 *  same length under another time, or what the walk read to is no line's end any more. An append shows neither, and its walk goes on */
function writtenInto(fd, e, st) {
  if (st.size === e.size && st.mtimeMs !== e.mtimeMs) return true;
  if (!(e.byte > 0)) return false;
  const one = Buffer.alloc(1);
  return readExactSync(fd, one, 0, 1, e.byte - 1) !== 1 || one[0] !== 0x0a;
}
/** the convert op (in the lane's worker). q.kind: 'pass' (advance to the file's end), 'range' {a, b} (advance to b, then its cards),
 *  'status'. `page` {bytes, ms}: the page this ask may spend (FOLDS.paged runs it; «more» ends it) */
/** the convert op, its answer carrying the kept states made since the last FINAL answer (a page's «more» is thrown: they wait) */
function transcriptConvert(fp, backend, q = {}, page = null) {
  const r = transcriptConvertOne(fp, backend, q, page);
  if (KEPT_OUT.length && r && typeof r === 'object' && !Array.isArray(r)) { const items = KEPT_OUT.splice(0); r.__kept = items; r.__transfer = items.map((x) => x.ab); }
  return r;
}
function transcriptConvertOne(fp, backend, q = {}, page = null) {
  const HP = require(HISTORY_PASS);
  if (!HP.passable(backend || 'claude')) return { noPass: 'harness' };   // this harness's converter has no pass (its hooks): E1's slab, by name
  fp = plainJsonlPath(fp);
  const kind = q && q.kind, st = fs.statSync(fp);
  const inputs = { sent: Array.isArray(q && q.sent) ? q.sent : [], hideEmptyHooks: !(q && q.hideEmptyHooks === false) }, prefix = (q && q.prefix) || 'gap', threadId = (q && q.threadId) || null;
  const key = `${fp}\n${prefix}\n${threadId || ''}`;   // (r9089 (2)) ONE WALK a file, prefix and thread: a live window and a history view of one file never restart each other's, and a send never starts a walk again
  const keep = q && q.keep && typeof q.keep.dir === 'string' ? q.keep : null;   // THE KEPT SEED (r9606)
  let keptRoad = false;
  const keptFrom = q && q.keptFrom && typeof q.keptFrom === 'object' && Number.isInteger(q.keptFrom.byte) && typeof q.keptFrom.hash === 'string' ? q.keptFrom : null;   // r10299 (1): the resident's OWN kept marks
  const over = OVER.get(key);
  if (over) { if (over.dev === st.dev && over.ino === st.ino) return { overBudget: true }; if (kind !== 'status') OVER.delete(key); }   // the same file: at once, nothing walked; a replaced one walks again
  let e = PASSES.get(key), head0 = null;
  const fd0 = fs.openSync(fp, 'r');
  try {
    const head = headOf(fd0, Math.min(4096, st.size)); head0 = head;
    if (e && (e.dev !== st.dev || e.ino !== st.ino || st.size < e.size || !head.subarray(0, e.head.length).equals(e.head) || writtenInto(fd0, e, st))) { if (kind === 'status') return { held: false, at: 0, byte: 0 }; PASSES.delete(key); e = null; }   // r9990: a status of a replaced file drops nothing
    else if (e && kind !== 'status' && e.pass.inputs && e.pass.inputs.hideEmptyHooks !== inputs.hideEmptyHooks) { PASSES.delete(key); e = null; }   // the setting flipped: every record draws otherwise — the walk starts again
    if (e && kind !== 'status' && e.pass.inputs) { e.pass.inputs.sent = inputs.sent; e.pass.sig = HP.inputsSig(e.pass.inputs); }   // new sent rows HANDED to the walk: a row matches only records after its send
    if (!e && kind === 'status') { const kh = KEPT_HELD.get(key); return kh && kh.dev === st.dev && kh.ino === st.ino && st.size >= kh.size ? { held: true, at: kh.line, byte: kh.byte, kept: true } : { held: false, at: 0, byte: 0 }; }   // 主开发 r9835 MUST TWO: a status creates nothing — what is held (a resumed kept state too, r10160 d), or nothing
    keptRoad = kind === 'seed' && !!keep && !!(q.kept && typeof q.kept.name === 'string') && (!e || (!e.atEnd && (e.byte || 0) <= Number(q.kept.byte)));   // the KEPT SEED's resume: a kept state named, and no pass held, or one still on its way to that state's place (its walk goes on beside it)
    if (!e && !keptRoad) { WALKS.n++; e = { pass: HP.createPass({ backend: backend || 'claude', prefix, threadId, inputs, ...(passEvery ? { every: passEvery } : {}), hashed: !!(keep && (keptFrom || st.size >= (Number(keep.floor) || 0))) }), dev: st.dev, ino: st.ino, head, size: st.size, mtimeMs: st.mtimeMs, pos: 0, byte: 0, at: Date.now(), madeAt: Date.now() }; PASSES.set(key, e); }
    if (e && e.pass.hash && e.keptDir === undefined && keep) {   // a new hashed pass: the resumed state it replaces is let go, its checkpoint WANTED (its digest taken as the walk passes it)
      e.keptDir = keep.dir; e.keptReach = keep.reach; e.keptKey = { dev: st.dev, ino: st.ino, born: Number(st.birthtimeMs) > 0 ? st.birthtimeMs : 0, prefix, threadId };   // born: r10619 (3)
      const kh = KEPT_HELD.get(key); if (kh && kh.dev === st.dev && kh.ino === st.ino) e.pass.want(kh.byte); KEPT_HELD.delete(key);
    }
    if (e && e.pass.hash && keptFrom && (e.byte || 0) <= keptFrom.byte) e.pass.want(keptFrom.byte);
  } finally { fs.closeSync(fd0); }
  if (kind !== 'status' && e) e.at = Date.now();   // a status is no use of the pass (r9835)
  if (kind !== 'status' && e) e.size = Math.max(e.size, st.size);   // r9990: a status grows no size either — it touches nothing
  if (kind !== 'status' && e) e.mtimeMs = st.mtimeMs;
  if (kind === 'status') return { held: true, at: e.pos, byte: e.byte || 0, checkpoints: e.pass.checkpoints.length, cpBytes: e.pass.checkpoints.reduce((x, c) => x + c.blob.length, 0), bytes: passBytes(e), passes: PASSES.size };
  const personAsk = kind === 'range' || kind === 'seed' || !!(q && q.person === true);   // r9835 (e), r9990 MUST B: a person's ask (an older page, a shown open's seed) — ITS OWN nature judges the trim it makes
  if (personAsk && e) e.person = Date.now();   // its pass is a person's for the minute after (PASS_HELD_MS: the person paging it now), never for good
  if (keptRoad) {   // the resume never builds the whole file's index
    if (e && e.pass.hash) e.pass.want(Number(q.kept.byte));   // the walk on its way confirms it when it passes there: the pages of this list ask for that
    const r = keptSeedOf({ q, keep, st, key, head: head0, prefix, threadId, inputs, fp });
    if (e) KEPT_HELD.delete(key);   // the pass is what is held of this file
    return r;
  }
  let ent;   // the folds' line index (paged: «more» while it is built, and that page's place is the index's: where the WALK has come goes with it, `walked`)
  try { ent = _folds.index(fp); } catch (err) { if (err && err.code === FOLDS.MORE) err.walked = e.byte || 0; throw err; }
  const bytesCap = page && page.bytes > 0 ? page.bytes : Infinity, msCap = page && page.ms > 0 ? page.ms : Infinity, t0 = Date.now();
  const fd = fs.openSync(fp, 'r');
  // (主开发 r9089 (1)) ONLY WHOLE LINES ARE FED: the index counts a last line with no line end (its writer is still writing it) as a line;
  // the walk stops before it and feeds it when it is whole — never past it for good (its records, its result, its turn)
  let whole;
  try { whole = ent.size > 0 && (() => { const b1 = Buffer.alloc(1); return readExactSync(fd, b1, 0, 1, ent.size - 1) === 1 && b1[0] !== 0x0a; })() ? ent.totalLines - 1 : ent.totalLines; }
  catch (err) { fs.closeSync(fd); throw err; }
  const target = whole;   // a range, a seed: the pass walks the file's whole lines to their end first (the records after b, a far result's line)
  const hashing = !!(e && e.pass && e.pass.hash);
  const lineAt = (k, walking = false) => {
    if (k < 0 || k >= whole) return null;
    const a = ent.offsets[k], b = k + 1 < ent.totalLines ? ent.offsets[k + 1] : ent.size;
    if (b - a > lineBound) return { line: k, start: a, rec: notReadRecord(k, b - a), len: b - a };   // r9142: past the line bound — never read, never parsed; its card in its place
    const buf = Buffer.allocUnsafe(b - a), got = readExactSync(fd, buf, 0, b - a, a);
    if (got < b - a) throw Object.assign(new Error(`a short read of the transcript (line ${k}: ${got} of ${b - a} bytes at ${a}) — not read`), { code: FOLDS.SHORT });   // the driver asks once more, then refuses by name
    const own = walking && hashing ? { raw: buf } : null;   // the kept seed's hash reads the walk's own bytes
    const t = buf.toString('utf8', 0, got).trim(); if (!t) return own ? { line: k, start: a, rec: null, ...own } : null;
    try { return { line: k, start: a, rec: parseCounted(t), ...(own || {}) }; } catch { return own ? { line: k, start: a, rec: null, ...own } : null; }
  };
  try {
    let spent = 0;
    while (e.pos < target) {
      if (spent >= bytesCap || Date.now() - t0 >= msCap) { passTrim(e, personAsk); if (e.over) return { overBudget: true }; throw FOLDS.more(ent.offsets[e.pos], ent.size); }   // the budget checked at each page's end (the ten lines §7)
      const batch = []; let k = e.pos;
      while (k < target && batch.length < 64 && spent < bytesCap) { const x = lineAt(k, true); if (x) batch.push(x); spent += (k + 1 < ent.totalLines ? ent.offsets[k + 1] : ent.size) - ent.offsets[k]; k++; }
      e.pass.feed(batch); e.pos = k;   // never a line twice: the pass's position is the next line to feed
      e.byte = k < ent.totalLines ? ent.offsets[k] : ent.size;   // r9990 MUST A: the same place in BYTES (the next line's start) — the unit reach is judged in
    }
    e.atEnd = e.pos >= whole;
    if (e.atEnd && e.pass.hash) keptPush(e, e.keptAt === undefined ? 'first' : 'quiet');   // r10160 (a), r10299: a walk's FIRST end; a later end past the file's gap with new bytes
    passTrim(e, personAsk);
    if (e.over) return { overBudget: true };
    if (kind === 'range') {
      // r9606 (b), r10299 (1): a resident seeded from a kept state takes the range only once this walk found, at THAT state's checkpoint
      // (the resident's own marks, asked by the range — never the state on disk now), the digest it carries (the walk has passed it: a
      // range walks the whole lines first); else «unconfirmed» — the route draws E1 (r10160 h). Different: the state is named to drop
      if (keptFrom) {
        const got = keptFrom ? e.pass.digestAt(keptFrom.byte) : undefined, differs = got !== undefined && got !== keptFrom.hash;
        if (got === undefined || differs) {
          const kn = HP.keptName(st.dev, st.ino, prefix, threadId); if (differs) KEPT_AT.delete(kn);   // its file's next walk end keeps a new one
          return { notHere: 'unconfirmed', ...(differs ? { keptDiffers: true, keptName: kn } : {}) };
        }
      }
      let a = Math.max(0, Math.min(whole, Number(q.a) || 0)), b = Math.max(a, Math.min(whole, Number(q.b) || 0));
      // THE PAGE's BYTE BOUND (the ten lines §7): a range carries at most q.maxBytes of records (one line at least) — an upward read keeps
      // its end and moves its start down the file, a downward read (q.down) keeps its start; the answer says the lines it covers
      const lim = Number(q.maxBytes) > 0 ? Number(q.maxBytes) : Infinity, endOf = (k) => (k < ent.totalLines ? ent.offsets[k] : ent.size);
      // (主开发 r9089 (4)) NO WORDS TWICE AT THE SEAM: the records at and past the resident's start (q.ceil: its stamp's line) are the
      // resident's — a range never feeds them to close its own card (an unseeded resident draws them in its own); a call's far result
      // is still paired (the resident draws no card for a result whose call it never saw)
      const ceil = Number.isFinite(Number(q.ceil)) && Number(q.ceil) > 0 ? Math.min(whole, Number(q.ceil)) : null;
      if (q.down) { while (b - a > 1 && endOf(b) - endOf(a) > lim) b--; } else { while (b - a > 1 && endOf(b) - endOf(a) > lim) a++; }
      const r = HP.rangeAt(e.pass, lineAt, a, b, { ceil, apartBelow: q.apart === true && !q.down, apartAbove: q.apart === true && !!q.down, anew: true });   // `apart`: the page it joins was drawn by itself
      return { messages: r.messages, from: r.from, to: r.to, cp: r.cp };
    }
    if (kind === 'seed') {   // the resident's numbers at its stamp (q.byte: the stamp's byte, at a line's start; q.ino: the stamp's file)
      if (q.ino != null && String(q.ino) !== String(st.ino)) return { notThisFile: true };   // a stamp of a file since replaced: no seed
      const byte = Math.max(0, Number(q.byte) || 0); let L = 0, hi = whole;
      while (L < hi) { const m = (L + hi) >>> 1; if (ent.offsets[m] < byte) L = m + 1; else hi = m; }
      if (L >= whole || ent.offsets[L] !== byte) return { notALine: true, byte };   // a stamp that is no line's start: no seed (said)
      return { seed: HP.seedAt(e.pass, lineAt, L, whole) };
    }
    return { at: e.pos, lines: whole, done: e.pos >= whole && whole === ent.totalLines, checkpoints: e.pass.checkpoints.length, bytes: passBytes(e) };
  } finally { fs.closeSync(fd); }
}
/** THE CENSUS ROW (主开发 r8154): this worker's passes, by counted bytes against the one budget — null when it holds none */
function convertCounted() {
  if (!PASSES.size && !OVER.size) return null;
  let bytes = 0; for (const e of PASSES.values()) bytes += passBytes(e);
  return { name: 'convert passes', bytes, count: PASSES.size, unit: PASSES.size === 1 ? 'pass' : 'passes', ceiling: passBudget, over: OVER.size };   // over: the conversations past the budget (r8943 (2))
}
/** the hub's ask: the convert op in its own lane, page after page (foldedCall) */
async function transcriptConvertAsync(fp, backend, q = {}, opts) {
  const pool = _transcriptPoolGet();
  if (!pool) throw readerRefusedAs('the transcript reader is not available', 'unavailable', 'no-pool');
  const r = await foldedCall(pool, 'convert', { fp, backend, q }, opts);
  // THE KEPT SEED (r9606): the states the worker made ride its answer, their buffers transferred — handed on, never copied here
  if (r && typeof r === 'object' && r.__kept) { const items = r.__kept; delete r.__kept; delete r.__transfer; try { require(KEPT_SEED).keep(items); } catch { } }
  else if (r && typeof r === 'object' && r.__transfer) delete r.__transfer;
  return r;
}
// ── E5 UNIT 1 (lane bl-chat-c; 主开发 r9257 / r9267): THE SEARCH OP — the route's page ask asks it (src/routes/sessions.js
// `search=<q>&page=1`, src/transcript-service.js searchPage: commit 2) for every file of the hub's own conversations. The loop's
// streaming scan (searchJsonlFullStream) is RETIRED with its route (ruling (2)); searchJsonlFull (below) stays only as a paired
// machine's agent's op body (today's device search, ruling (1)) — never asked for a file of the hub's own. The op runs in the transcript pool's lane 'search' (src/safe-fs.js LANES: one worker of its own — never the walk's
// 'convert' lane, never a fold lane: the walk never waits on a search and is never waited on, r9267 (7)); its walk is
// src/transcript-search.js, required by a computed path (the hub's lane only, never an input of the device bundle: ruling (1) — a
// conversation on a paired machine keeps today's search).
const SEARCH_WALK = path.join(__dirname, '..', 'transcript-search.js');
/** the search op (in the lane's worker): ONE STEP of an ask over the file's whole lines, the folds' line index first («more» while it is
 *  built) — q: the ask's state (query, cursor, bytes, found, seen, file, prefix, threadId, sent, hideEmptyHooks, step, maxBytes, maxHits,
 *  chunk). A file that is not the ask's first step's (another dev / inode, shorter) answers { gone } */
function transcriptSearch(fp, backend, q = {}) {
  const TS = require(SEARCH_WALK);
  fp = plainJsonlPath(fp);
  const ent = _folds.index(fp);   // the folds' line index (paged: «more» while it is built)
  const fd = fs.openSync(fp, 'r');
  try {
    const st = fs.fstatSync(fd), was = q && q.file;
    if (was && (String(was.dev) !== String(st.dev) || String(was.ino) !== String(st.ino) || st.size < (Number(was.size) || 0))) return { gone: true };
    // (主开发 r9089 (1)) WHOLE LINES ONLY: a last line with no line end (its writer still writing it) is searched when it is whole
    let whole = ent.totalLines;
    if (ent.size > 0) { const b1 = Buffer.alloc(1); if (readExactSync(fd, b1, 0, 1, ent.size - 1) === 1 && b1[0] !== 0x0a) whole = ent.totalLines - 1; }
    return TS.searchStep({ backend: backend || 'claude', q: q || {}, ent, whole, lineBound, notRead: notReadRecord, name: path.basename(fp), file: was || { dev: st.dev, ino: st.ino, size: st.size }, read: (buf, off, n, pos) => readExactSync(fd, buf, off, n, pos) });
  } finally { fs.closeSync(fd); }
}
// ONE ASK A CONVERSATION (r9267 (7)) AND AN ASKER (r9484 (b)): a conversation's file (its lane key: two spellings of one path are one)
// and the asking page's own token (`opts.asker`, the route's checked shape; none = one key for every asker of that file) → its ask in
// flight — two windows or devices searching one conversation each keep their own; a newer ask of the SAME asker supersedes its older
const SEARCH_ASKS = new Map();
/** why a step's failure leaves the rest not searched — a code word the page says (never «no match») */
const searchWhyOf = (e) => (e && e.deadline === true ? 'deadline' : e && /_busy$/.test(String(e.code || '')) ? 'busy' : e && (e.code === 'no-worker' || e.noWorker === true) ? 'no-worker' : e && e.code === FOLDS.SHORT ? 'changed' : 'failed');
/** THE HUB's SEARCH ASK (E5 unit 1, inert): the op's steps in the lane 'search', newest first from `opts.before` (else the file's end),
 *  until the ask's bounds (src/transcript-search.js: SEARCH_BYTES read, SEARCH_HITS hits, SEARCH_MS of time, SEARCH_HELD held) or the
 *  file's start → { hits: [{ id, line, ts, role, preview }], covered: [from, to) | null, notSearched: [{ from, to, why, bytes? }], more,
 *  before (the next ask's: the lowest line walked), bytes, held, ms } — NEVER the query. A NEWER ask of the same conversation BY THE SAME
 *  ASKER (`opts.asker`, r9484 (b)) SUPERSEDES this one: this one answers { superseded: true } at once and sends no further step (a step
 *  still queued leaves the lane's queue by its signal) — dropped, never queued. A first ask that walked nothing before its time ran out
 *  says the whole file not searched ('deadline') with `more` and no `before` (r9484 MUST 1). What could not be searched (a line past the bound, a lane's refusal or deadline, a file that
 *  changed) is named in `notSearched` with its span — never «no match». opts: before, prefix, threadId, sent, hideEmptyHooks, signal (the
 *  request gone: { stopped }), and — a caller may ask LESS, never more — ms, maxBytes, maxHits, chunk; step (one call's bytes / ms) */
async function transcriptSearchAsync(fp, backend, query, opts = {}) {
  const key = FOLDS.laneKeyOf(fp) + '|' + (opts && typeof opts.asker === 'string' ? opts.asker : ''), older = SEARCH_ASKS.get(key);
  if (older) older.supersede();
  const ac = new AbortController();
  let drop = null;
  const dropped = new Promise((res) => { drop = res; });
  const me = { supersede: () => { ac.abort(); drop({ superseded: true }); } };
  SEARCH_ASKS.set(key, me);
  const outer = opts && opts.signal, onOuter = () => ac.abort();
  if (outer) { if (outer.aborted) ac.abort(); else outer.addEventListener('abort', onOuter, { once: true }); }
  try { return await Promise.race([dropped, searchAsk(fp, backend, query, opts || {}, ac.signal)]); }
  finally { if (SEARCH_ASKS.get(key) === me) SEARCH_ASKS.delete(key); if (outer) outer.removeEventListener('abort', onOuter); }
}
async function searchAsk(fp, backend, query, opts, signal) {
  const TS = require(SEARCH_WALK);
  const t0 = Date.now(), ms = Math.min(TS.SEARCH_MS, Number(opts.ms) > 0 ? Number(opts.ms) : TS.SEARCH_MS);
  const before = opts.before == null ? null : Math.max(0, Math.floor(Number(opts.before)) || 0);
  const out = { hits: [], covered: null, notSearched: [], more: true, before, bytes: 0, held: 0, ms: 0 };
  const done = () => { out.ms = Date.now() - t0; return out; };
  if (!String(query == null ? '' : query)) { out.more = false; out.before = null; return done(); }
  const pool = _transcriptPoolGet();
  // ruling (1): THE HUB's OWN CONVERSATIONS — a pool that runs in place (a device agent's bundle) has no search op: said, never «no match»
  if (!pool || pool.inPlace) { out.notSearched.push({ from: 0, to: before, why: pool ? 'not-here' : 'no-reader' }); out.more = false; out.before = null; return done(); }
  const q = { query: String(query), prefix: opts.prefix || 'gap', threadId: opts.threadId || null,
    ...(Array.isArray(opts.sent) ? { sent: opts.sent } : {}), ...(opts.hideEmptyHooks === false ? { hideEmptyHooks: false } : {}),
    ...(Number(opts.maxBytes) > 0 ? { maxBytes: Number(opts.maxBytes) } : {}), ...(Number(opts.maxHits) > 0 ? { maxHits: Number(opts.maxHits) } : {}),
    ...(Number(opts.chunk) > 0 ? { chunk: Number(opts.chunk) } : {}), ...(opts.step ? { step: { bytes: Number(opts.step.bytes) || 0, ms: Number(opts.step.ms) || 0 } } : {}) };
  let cursor = before, file = null, top = null, fault = null;
  for (let n = 0; ; n++) {
    if (signal.aborted) return { stopped: true };
    const left = ms - (Date.now() - t0);
    if (left <= 0) break;   // THE ASK's TIME: it answers what it covered; `more` names the rest, still to be asked
    let r;
    try {
      r = await pool.call('search', { fp, backend: backend || 'claude', q: { ...q, cursor, bytes: out.bytes, found: out.hits.length, seen: out.hits.map(TS.placeKey), file }, page: _pageForTest || FOLDS.PAGE },
        { signal, page: n > 0, waitMs: Math.max(1, Math.ceil(left)) });   // a step that waits past the ask's time is refused by the lane's own words
    } catch (e) { if (signal.aborted) return { stopped: true }; fault = e; break; }
    if (r && r.__foldMore) continue;   // the folds' line index is being built (its pages, src/transcript-folds.js)
    if (!r || r.gone) { fault = Object.assign(new Error('the transcript changed while it was searched'), { code: FOLDS.SHORT }); break; }
    if (top == null) top = r.top;
    file = r.file || file; cursor = r.cursor; out.bytes = r.bytes; out.held = Math.max(out.held, Number(r.held) || 0);
    for (const h of r.hits || []) out.hits.push(h);
    for (const x of r.notSearched || []) {   // a span the steps named, joined to the last when they meet (one why)
      const last = out.notSearched[out.notSearched.length - 1];
      if (last && last.why === x.why && last.from === x.to) { last.from = x.from; if (x.bytes) last.bytes = (last.bytes || 0) + x.bytes; } else out.notSearched.push({ ...x });
    }
    if (r.done) break;
  }
  out.hits.sort((x, y) => y.line - x.line);   // newest first by the card's own line (a stable sort: one line's cards keep their order)
  if (fault) { out.notSearched.push({ from: 0, to: cursor, why: searchWhyOf(fault) }); out.more = false; out.before = null; }
  else if (top == null && cursor == null && !signal.aborted) { out.notSearched.push({ from: 0, to: null, why: 'deadline' }); out.more = true; out.before = null; }   // MUST 1 (主开发 r9484): a FIRST ask whose time ran out before any step walked (the lane's own line index still being built: every answer `__foldMore`) searched NOTHING — said (the whole file not searched yet), `more` with no number: the page asks the first page again (the lane's worker keeps the index it built), never the end
  else { out.more = top == null || cursor > 0; out.before = out.more ? cursor : null; }
  out.covered = top == null ? null : [cursor, top];
  return done();
}
async function foldedCall(pool, op, payload, opts) {
  const page = _pageForTest || (pool.inPlace ? FOLDS.DEVICE_PAGE : op === 'convert' ? CONVERT_PAGE : FOLDS.PAGE), call = ++_foldCalls;
  let put = null, shortOnce = false;
  if (payload.pieces) opts = { ...(opts || {}), onMarked: (p) => { payload = { ...payload, pieces: p.pieces }; } };   // a file of them the door refused stays marked: it is not asked again at every page
  for (let n = 0; ; n++) {
    if (n >= FOLD_ASKS_MAX) throw readerRefusedAs(`the transcript could not be read to its end within ${FOLD_ASKS_MAX} pages — try again in a moment`, 'busy', 'fold-pages-bound');
    let r;
    try {
      const asPage = opts && typeof opts.pageOf === 'function' ? !!opts.pageOf(n) : n > 0;   // E4 law (c), 主开发 r9600: a walk nobody waits on asks even its first page as a page, until a person joins it
      r = await pool.call(op, { ...payload, page, call, ...(put ? { put } : {}) }, asPage ? { ...(opts || {}), page: true } : opts);
      put = null;
      if (r && Array.isArray(r.__turns)) { const t = r.__turns; t.unjudged = r.unjudged; return t; }   // the map's code word rides the list, in-process
      const more = r && r.__foldMore;
      if (!more) return r;
      if (opts && typeof opts.onPage === 'function') { try { opts.onPage(more); } catch { } }   // E4 law (d): the walk's place (its byte, the file's size), read by the attach's seed judgement
      if (opts && opts.signal && opts.signal.aborted) throw Object.assign(new Error('the request was closed before its turn'), { status: 499, code: 'request_gone' });
      // r7410 (3): the long lines are judged INSIDE the driver — a short read there is asked once more like any other fold call's
      if (Array.isArray(more.long) && more.long.length) put = await judgeLongLines(pool, payload, more.long);
    } catch (e) {
      if (e && e.deadline === true) { e.foldPage = true; throw e; }   // never asked again after a deadline: the next try is a caller's own
      // r7299 (1): a short read is «not read» — asked once more (the file changed while it was read), then refused by name, never an
      // empty answer; r7410 (5): with its own words, never «the reader is restarting»
      if (e && e.code === FOLDS.SHORT && !shortOnce) { shortOnce = true; put = null; continue; }
      if (e && e.code === FOLDS.SHORT) throw readerRefusedAs('the transcript changed while it was read — try again in a moment', 'changed', FOLDS.SHORT);
      throw e;
    }
    if (pool.inPlace) await new Promise((res) => setImmediate(res));   // law 4: the agent's own loop turns between pages
  }
}
async function judgeLongLines(pool, payload, long) {
  const out = [];
  for (const L of long.slice(0, 64)) {
    // r7410 (3): the release's own road for one line — the general pool, asked so that its deadline (one slow parse) is never written to
    // the hung-path memory and never said as the storage's; r7410 (2): in place on a device a line past the device's own bound is not
    // parsed on the agent's loop (UNJUDGED, said)
    // r7410 (3): a short read goes back to the driver (asked once more, then refused by name); a DEADLINE (one slow parse) leaves THIS line
    // unjudged, said by the code word in the answer the route sends — never the whole map refused at every Retry, never an empty list
    let a;
    try { a = await pool.call('foldLine', { fp: payload.fp, backend: payload.backend || null, sent: payload.sent || null, line: L.line, start: L.start, end: L.end, kind: L.kind, ...(pool.inPlace ? { maxLen: FOLDS.DEVICE_LONG } : {}) }, { noHung: true }); }
    catch (e) { if (!(e && e.deadline === true && e.code !== FOLDS.SHORT)) throw e; a = { line: L.line, kind: L.kind, unjudged: FOLDS.UNJUDGED, why: 'deadline' }; }
    out.push(a);
    if (pool.inPlace) await new Promise((res) => setImmediate(res));
  }
  return out;
}
/** transcript-worker.js runOp's head: a fold op under its page (FOLDS.paged), the long lines' answers handed to the folds first */
function pagedOp(payload, run) {
  const p = { ...payload, __paged: true };
  if (Array.isArray(payload.put) && payload.fp) _folds.put(plainJsonlPath(payload.fp), payload.put);
  return FOLDS.paged(_folds, p, () => run(p));
}
/** THE RELEASE's OWN ROAD FOR ONE LONG LINE (r7106 (C)): its bytes read and parsed HERE (the general pool; in place on a device), judged
 *  by the scan's own judges (a turn under the conversation's rows) or by the cuts' facts → its answer, kept by the fold by line; a line
 *  no string can hold answers UNJUDGED (the code word the map's reader is told) */
function foldLineJudged({ fp, backend = null, sent = null, line, start, end, kind, maxLen = 0 } = {}) {
  fp = plainJsonlPath(fp);
  const from = Number(start) || 0, len = Math.max(0, (Number(end) || 0) - from);
  if (Number(maxLen) > 0 && len > Number(maxLen)) return { line, kind, unjudged: FOLDS.UNJUDGED };   // r7410 (2): never on a device's loop past its bound
  if (len > lineBound) return { line, kind, unjudged: FOLDS.UNJUDGED };   // 主开发 r9142 (7): past the LINE BOUND — never read, never parsed, on any loop (the turn map and the cuts say it by their code word)
  let text;
  try {
    const fd = fs.openSync(fp, 'r');
    try { const b = Buffer.allocUnsafe(len); const got = readExactSync(fd, b, 0, len, from); if (got < len) throw Object.assign(new Error(`a short read of the transcript (a long line: ${got} of ${len} bytes at ${from}) — not read`), { code: FOLDS.SHORT }); text = b.toString('utf8', 0, got); }   // r7299 (1)
    finally { fs.closeSync(fd); }
  } catch (e) { if (e && (e.code === 'ERR_STRING_TOO_LONG' || e instanceof RangeError)) return { line, kind, unjudged: FOLDS.UNJUDGED }; throw e; }
  let rec; try { rec = JSON.parse(text.trim()); } catch { return { line, kind, cand: false }; }   // unparsable: the release's answer (no turn, no cut)
  if (kind === 'id') return { line, kind, uuid: rec && typeof rec === 'object' && !Array.isArray(rec) && typeof rec.uuid === 'string' ? rec.uuid : null };   // E4: the id column's long candidate — its own top-level uuid
  if (kind === 'cut') return { line, kind, cut: FOLDS.cutFacts(rec) };
  const j = _turnScanOf(backend), cand = j.cand(rec);
  const turn = cand ? SP.withRows(Array.isArray(sent) ? sent : [], () => j.judge(rec, line)) : null;
  return { line, kind, sig: SP.sigOf(sent), cand, turn };
}
/** the turn scan's record test and judge for a conversation's program — the release's choice (codex, else claude), in ONE place */
const _turnScanOf = (backend) => (backend === 'codex' ? { backend: 'codex', cand: (r) => _codexUserCand(r), judge: (r, l) => _codexUserTurn(r, l) } : { backend: 'claude', cand: (r) => _claudeUserCand(r), judge: (r, l) => _claudeUserTurn(r, l) });
/** E3's op `folds` (inert: its reader is E4) — q.kind 'turnsIn' {from, to} (a range's seed: the turns before it, its base, and the
 *  turns in it), 'cutsIn' {from} (every cut row at or after a line), 'status' (what this worker holds of the file), 'idLines' {uuid}
 *  (E4: the lines whose record's own uuid it is, verified; `long` lines past the long bound handed to foldLineJudged kind 'id';
 *  `unjudged` lines no string holds), 'repeats' (the second places of the file's records: `runs` up to the line `to`), 'newestBefore'
 *  {line, lines, named} (the newest record of the conversation above a line, and the newest one of a turn, by their ids; is the one at the line `named` a compaction's summary) */
function transcriptFolds(fp, backend, q = {}, sent = null) {
  const kind = q && q.kind;
  if (kind === 'turnsIn') return FOLDS.turnsIn(scanJsonlUserTurns(fp, backend, sent), Number(q.from) || 0, q.to == null ? Infinity : Number(q.to));
  if (kind === 'cutsIn') { const rows = _folds.cuts(plainJsonlPath(fp)), from = Number(q.from) || 0; return { rows: rows.filter((r) => r.line >= from), ...(rows.unjudged ? { unjudged: rows.unjudged } : {}) }; }
  if (kind === 'status') return _folds.status(plainJsonlPath(fp));
  // THE SLAB's RESULTS (主开发 r10571): the result column — each asked call's first answering line at or after `from`, read back here;
  // only that line's tool_result blocks of the asked ids leave the worker (no other words of the line)
  if (kind === 'resultLines') {
    const r = _folds.resLines(plainJsonlPath(fp), Array.isArray(q.ids) ? q.ids : [], Number(q.from) || 0);
    // r10682 R3: the asked block alone leaves the worker, WITH its own picture ordinal (`n0`: the pictures before it in its record, the
    // converter's own count) and the record's place (its session, its agent) — a card never names another block's picture. r10747 (3): the
    // ordinal rides BESIDE the record, never in it (the hub puts it on the block under the tree's own symbol: src/message-manager.js PICTURE_N0)
    const found = r.found.map((x) => {
      const content = x.rec.message && Array.isArray(x.rec.message.content) ? x.rec.message.content : [];
      let n = 0, mine = null, n0 = 0;
      for (const b of content) {
        if (!b || typeof b !== 'object') continue;
        if (b.type === 'image') n++;
        else if (b.type === 'tool_result') { if (!mine && b.tool_use_id === x.id) { mine = { ...b }; n0 = n; } if (Array.isArray(b.content)) for (const cc of b.content) if (cc && cc.type === 'image') n++; }
      }
      return { id: x.id, line: x.line, n0, rec: { type: x.rec.type, uuid: x.rec.uuid, timestamp: x.rec.timestamp, ...(typeof x.rec.sessionId === 'string' ? { sessionId: x.rec.sessionId } : {}),
        ...(typeof x.rec.agentId === 'string' ? { agentId: x.rec.agentId } : {}), message: { role: (x.rec.message && x.rec.message.role) || 'user', content: mine ? [mine] : [] } } };
    });
    return { found, open: r.open, unread: r.unread, short: r.short, scannedTo: r.scannedTo };
  }
  if (kind === 'idLines') { const lines = _folds.idLines(plainJsonlPath(fp), String(q.uuid || '')); return { lines: lines.slice(), ...(lines.long ? { long: lines.long } : {}), ...(lines.unjudged ? { unjudged: lines.unjudged } : {}) }; }   // E4: the id column — a uuid's own lines, verified
  if (kind === 'repeats') return _folds.repeats(plainJsonlPath(fp));   // row B-54e3: the lines whose record stands further up already
  if (kind === 'newestBefore') return newestBefore(fp, Number(q.line) || 0, Number(q.lines) || 0, Number.isInteger(q.named) ? q.named : -1);
  if (kind === 'keysAt') return _folds.keysAt(plainJsonlPath(fp), { from: Number(q.from) || 0, fromByte: Number.isFinite(q.fromByte) ? q.fromByte : null, ino: q.ino != null ? q.ino : null, keys: Array.isArray(q.keys) ? q.keys : [] });   // E7 step three: the keys of the appended lines, read back
  if (kind === 'momentsAt') return _folds.momentsAt(plainJsonlPath(fp), { moments: Array.isArray(q.moments) ? q.moments.map(Number) : [], end: Number.isInteger(q.end) ? q.end : null });   // E8 unit 10: the lines the cards of no record stand before
  throw Object.assign(new Error('unknown folds ask: ' + String(kind)), { code: 'EBADQ' });
}
/** THE NEWEST RECORD OF THE CONVERSATION above `line`, and the newest one of a turn: what a program names as its uncut tip (row B-54e3; src/server/card-lines.js cutFactsOf). Read back 64 lines at a time
 *  till a turn's record is met, `lines` of them at most; a helper's records are none of the conversation's. TWO IDS LEAVE THE WORKER, never a line → { record, turn, met: false where no turn's was,
 *  summary: is the record at the line `named` a compaction's } */
function newestBefore(fp, line, lines, named) {
  let record = null, turn = null, a = line;
  while (a > 0 && !turn && line - a < lines) {
    const b = a; a = Math.max(0, b - 64);
    for (const x of readJsonlLineRange(fp, a, b).reverse()) {
      if (!x || typeof x.uuid !== 'string' || x.isSidechain || x.parent_tool_use_id) continue;
      record = record || x.uuid;
      if (x.type === 'user' || x.type === 'assistant') { turn = x.uuid; break; }
    }
  }
  const one = named < 0 ? null : readJsonlLineRange(fp, named, named + 1)[0];
  return { record, turn, met: !!turn || a === 0, summary: !!one && one.isCompactSummary === true };
}
async function transcriptFoldsAsync(fp, backend, q = {}, sent = null, opts = undefined) { return poolRead('folds', { fp, backend, q, sent }, opts); }   // `opts.background`: a look nobody waits on (backgroundRead)
// ROW B-422c (lane hub-loop-stalls, 主开发 r1006 — A for every road): AFTER A TRANSCRIPT-POOL FAILURE NOTHING IS READ ON THE HUB'S
// LOOP. A pool failure — a closed pool, no worker, a deadline, a path the pool remembers hung, a busy or bounded lane: every one a
// 503 or the history lane's own code — refuses BY NAME (`transcript_reader_restarting`; the page says it: «the transcript reader is
// restarting — try again»); an error of the op itself (the file gone, denied) stays what it was. A deadline or a hung path is the
// STORAGE's (`storageHung`): nothing is tried there. Never the release's sync whole-file function on the loop. The device's
// in-place road (a bundle with no worker script: its own loop, by design) is no pool failure.
const READER_RESTARTING = 'the transcript reader is restarting — try again in a moment';
const isPoolFailure = (e) => !!e && (e.status === 503 || e.code === 'heap_bound' || e.code === 'history_busy');
// THE STORAGE'S, said by the pool itself (unit 2's whole-state read): a deadline names the CALL that ran out it, not the file that
// hung — the pool's own memory (B-23e5, keyed `fp` for this pool) remembers the op the worker was RUNNING; the history lane never
// adds to it (its pages parse a snapshot). So a refusal is the storage's when its code says so (a path the memory refuses, a blocked
// mount) or the memory remembers THIS file — a queued call's deadline blames nothing
function poolRemembersHung(fp) { const p = _transcriptPool; try { return !!(fp && p && typeof p._hungOf === 'function' && p._hungOf({ fp }, 'jsonlTail', 0)); } catch { return false; } }
// `ownCall`: the HISTORY LANE runs one call at a time (a waiting call is refused `history_busy`, never queued on a worker) — a deadline
// there is the call's OWN, the storage's for the files it names (主开发 r1006: «a deadline … means the storage hangs»)
const isStorageHung = (e, fp, { ownCall = false } = {}) => !!e && (e.code === 'path-hung' || e.code === 'storage-blocked' || (ownCall && e.deadline === true) || poolRemembersHung(fp));   // `deadline`: the call RAN and overran (src/safe-fs.js) — never a wait that expired   // + a mount the door holds blocked (src/mount-door.js)
// THE CAUSE a refusal names to the page (主开发 r3077 — the notice says the cause it HAS): 'restarting' — no live worker (one is
// started again after a deadline's kill, none could start, or the pool itself is built again after its build failed); 'busy' — the
// reader is alive and BUSY or AT ITS BOUND (every worker out on a look, the history lane's turn not come, the heap bound, a call that
// waited behind others past its deadline); null — not known (the page then names no cause). The storage's (storageHung) and a reader
// gone for good (readerGone) outrank it at the page.
function readerCauseOf(e) {
  if (!e) return 'restarting';   // no pool object: its build is tried again (POOL_RETRY_MS) — given up for good is readerGone
  if (e.code === 'no-worker' || e.noWorker === true) return 'restarting';
  if (e.code === 'no-idle-worker' || e.code === 'history_busy' || e.code === 'warm_busy' || e.code === 'heap_bound' || e.code === 'fold_busy' || e.code === 'unpack_busy' || e.safeFsTimeout === true) return 'busy';
  return null;
}
function readerRefusal(e, fp = null, opts = {}) {
  return Object.assign(new Error(READER_RESTARTING), { code: 'transcript_reader_restarting', status: 503, why: (e && (e.code || e.message)) || 'no transcript pool on this process', storageHung: isStorageHung(e, fp, opts), readerCause: readerCauseOf(e) });
}
/** B-574d (主开发 r15547 / r15562): A COMPRESSED RECORD THAT IS NOT SHOWN, as the reader's refusal with its cause by name (src/zst-plain.js
 *  zstCauseOf) — null: `e` is none of these. `final` (too large, a node that cannot unpack): asking again says nothing new, so no next try;
 *  `readerDetail`: the figure or the node version its sentence names. THE FILE's answer, never the pool's: no status, no refusal record, no retry clock (readerRefusedAs) */
function zstRefusal(e) {
  const cause = ZP.zstCauseOf(e);
  if (!cause) return null;
  const r = readerRefusedAs(e.message, cause, e.code || 'unpacking');
  if (ZP.FINAL_CAUSES.includes(cause)) { r.final = true; r.retryAt = null; }
  if (ZP.STAYS.includes(e.code)) r.stays = true;   // r15844: it is this file that is refused, for good — in a history of several files, a part that is missing
  r.readerDetail = cause === 'too-large' ? { maxMb: Math.round(ZST_MAX_PLAIN / 1048576) } : cause === 'cannot-unpack' ? { node: process.version } : null;
  return r;
}
/** a merged history's files that were refused (the worker's `refused`: which file, its code) → their refusals, as zstRefusal says them */
const zstRefusedOf = (list) => (Array.isArray(list) ? list : []).map((r) => { const z = zstRefusal({ code: r && r.code, message: `the compressed record is not shown: ${path.basename(String((r && r.fp) || ''))}` }); return z && Object.assign(z, { fp: r.fp }); }).filter(Boolean);
/** row B-422c (r1243 / r1461): the transcript reader's refusal by name as the HTTP answer — PURE → { status, retryAfter, body }: which
 *  door refused (storageHung: the storage's own words; readerGone: the pool gone — no «moment»), its next try as the hub's instant
 *  (retryAt) and as a delay (retryIn: a page's clock is not the hub's); Retry-After in whole seconds, never under 2 */
function readerRefusedAnswer(e, now = Date.now()) {
  const at = Number(e && e.retryAt) || 0;
  return { status: 503, retryAfter: String(Math.max(2, Math.ceil((at - now) / 1000))),
    body: { error: e && e.message, code: e && e.code, storageHung: !!(e && e.storageHung), readerGone: !!(e && e.readerGone), readerCause: (e && e.readerCause) || null, ...(e && e.readerDetail ? { readerDetail: e.readerDetail } : {}), retryAt: at || null, retryIn: at ? Math.max(0, at - now) : null } };
}
/** B-574d (r15844): THE DOOR ASKED OUTSIDE A LINE OF READS (src/codex-session-store.js throughTheDoor): `fp`'s copy is made → null (the read
 *  is asked again; a record written to meanwhile, or gone, is that read's own answer), or its refusal by name — the pool's failure noted as
 *  every read notes one. `asks`: how often this read asked for this file — a copy that is gone again after three is «busy» */
async function unpackForRead(fp, asks = 1) {
  const pool = _transcriptPoolGet(), gone = (e) => poolRefusalNoted(e, fp, 'codexHistoryMergedPage');
  if (!pool || typeof pool.unpack !== 'function') return gone(null);
  if (asks > 3) return zstRefusal(Object.assign(new Error(`the unpacked copy did not stay long enough to be read: ${path.basename(fp)}`), { code: 'EZSTNOTREADY' }));
  try { const r = await pool.unpack(fp); return r.refused ? zstRefusal(ZP.refusedFor(r.refused, fp)) : null; } catch (e) {
    if (e && (e.code === 'EZSTMOVED' || e.code === 'ENOENT')) return null;
    if (!pool.inPlace && isPoolFailure(e)) return gone(e);
    if (e && typeof e === 'object') e.unpacking = true;
    return zstRefusal(e) || readerRefusal(e, fp);
  }
}
/** one op through the transcript pool → its answer; a pool failure ⇒ the refusal by name, never a read on this loop */
const POOL_BUSY = Symbol('the pool had no idle worker: the call was not sent');   // r2506: an idleOnly call's own answer, never a failure
// a pool failure as the reader's refusal BY NAME, noted on the file and on the pool, its next try said (poolRead's, and the probe's
// own door ask below)
function poolRefusalNoted(e, fp, op) { const r = readerRefusal(e, fp, { ownCall: !!(e && e.foldPage) }); if (e && e.deadline === true && !e.neverStarted) r.deadline = true; notePoolRefusing(e);   /* `deadline`: this call ran and overran; one that ran out its bound behind another says nothing of its own files */ noteFileRefusal(fp, r, { history: HISTORY_OPS.has(op) }); r.retryAt = nextReadAt(fp); r.readerGone = poolGone(); return r; }
/** B-54e3 unit 4 (主开发 r15241; the judge's must 16): A BACKGROUND LOOK AT A TRANSCRIPT BLAMES NOBODY. A read nobody waits on SAYS that it is
 *  one (`{ background: true }`) and takes this road: (1) a lane of its own (src/safe-fs.js LANES `look`) — the worker its deadline ends
 *  holds no person's read and no other conversation's index; (2) a short bound of its own, LOOK_MS a page, counted from a worker that is up
 *  (`ready`, LOOK_WAIT_MS: a thread's start and its modules are never the file's time); (3) whatever ends it, NOTHING is noted — no storage
 *  mark on the file, nothing in the hung memory, no «the reader is refusing»; (4) ONE LOOK AT A TIME, and at ITS turn it asks: NOT SENT for a
 *  file memory holds as hung, nor again for one whose look ran out its bound, until a read of that file a person's window asked was answered.
 *  WHAT LIFTS THE HOLD (readAnswered): a history read of the pool (the hub's own of a cold conversation among them), and a fold op (an older
 *  page's gap facts and its lines, a jump's, a press's) — an answer while the look's own read was out counts too; a read the storage failed
 *  (STORAGE_FAIL_CODES) does not. NOT these: an open answered from the hub's cache or by an append read on this process, the main process's own
 *  bounded read, an attach's `convert` walk, a search. The hold has no end of its own (named: a healthy file slower than the bound is held too).
 *  Its refusal is the caller's own to be silent about: no person is told, none asked */
const LOOK_MS = 5000, LOOK_WAIT_MS = 30000;
let lookMs = LOOK_MS;   // tests only (_lookForTest)
const _lookHeld = new Map();   // fp → when its look ran out its bound (keepBounded)
let _lookTurn = Promise.resolve(), _lookOut = null;   // the looks' own queue; the one look out: { fp, answered } — `answered`: a person's read of that file was, meanwhile
const readAnswered = (fp) => { if (!fp) return; _lookHeld.delete(fp); if (_lookOut && _lookOut.fp === fp) _lookOut.answered = true; };
async function backgroundRead(op, payload) {
  const before = _lookTurn;
  let done;
  _lookTurn = new Promise((r) => { done = r; });
  await before;
  try { return await lookOnce(op, payload); } finally { _lookOut = null; done(); }
}
async function lookOnce(op, payload) {
  const fp = payload && payload.fp, pool = _transcriptPoolGet();
  const notSent = (code, words) => Object.assign(new Error(words), { code, background: true });
  if (!pool) throw notSent('look_no_pool', 'no transcript pool on this process — the look was not sent');
  if (!pool.inPlace && (_lookHeld.has(fp) || fileStorageHung(fp))) throw notSent('look_held', 'a look at this transcript ran out its bound, or its storage is held as hung — not sent until a person\'s read of it was answered');
  if (!pool.inPlace) await pool.call('ready', {}, { lane: 'look', timeoutMs: LOOK_WAIT_MS, waitMs: LOOK_WAIT_MS });   // no file named: a thread that never came up holds nobody's file
  const out = _lookOut = { fp, answered: false };   // from here the file is read: what a person's read answered while the thread came up says nothing of a stall after it
  // every call of the look — its pages, and a long line's judge the driver asks — goes in ITS lane under ITS bound; once one ran it out
  // nothing more of this look is sent (its OWN deadline: the lane runs one call at a time; a wait that ran out says nothing of the file)
  let late = null;
  const via = { inPlace: pool.inPlace, call: async (what, p, o) => {
    if (late) throw late;
    try { return await pool.call(what, p, { ...(o || {}), lane: 'look', timeoutMs: lookMs, waitMs: LOOK_WAIT_MS }); }
    catch (e) { if (e && e.deadline === true) late = e; throw e; }
  } };
  try { return FOLDS.FOLD_OPS.has(op) ? await foldedCall(via, op, payload) : await via.call(op, payload); }
  finally { if (late && fp && !pool.inPlace && !out.answered) keepBounded(_lookHeld, fp, Date.now()); }
}
async function poolRead(op, payload, opts) {
  if (opts && opts.background === true) return backgroundRead(op, payload);
  const fp = payload && payload.fp;   // unit 2: the FILE's state — a refusal notes it, any answer for it (a result, or the op's own error) forgives it
  const pool = _transcriptPoolGet();
  if (!pool) { const r = readerRefusal(null); notePoolRefusing(r); noteFileRefusal(fp, r, { history: HISTORY_OPS.has(op) }); r.retryAt = nextReadAt(fp); r.readerGone = poolGone(); throw r; }
  let out;
  try { out = FOLDS.FOLD_OPS.has(op) ? await foldedCall(pool, op, payload, opts) : await pool.call(op, payload, opts); }   // E3: a fold op is pages
  catch (e) {
    if (opts && opts.idleOnly && e && (e.code === 'no-idle-worker' || e.code === 'no-worker')) return POOL_BUSY;   // NOT sent (no worker idle, or none alive at the send — r2715): nothing noted, the pool not marked refusing
    if (!pool.inPlace && isPoolFailure(e)) throw poolRefusalNoted(e, fp, op);   // its next try, after the record took the refusal
    poolAnswered(fp, op, e);   // the op's own error: a worker ran it — the pool answered
    throw zstRefusal(e) || e;
  }
  poolAnswered(fp, op);
  return out;
}
async function jsonlGapInfoAsync(fp, ceil = null, { always = false, pieces = null, runs = true, told = null } = {}) { return poolRead('gapInfo', { fp, ...(told ? { told } : {}), ...(runs ? {} : { runs: false }), ...(ceil ? { ceil } : {}), ...(always ? { always: true } : {}), ...(pieces ? { pieces } : {}), ...tailWord(fp) }); }   // E1: the stamp rides the op; E8 (b): the bound too (the worker has no settings)
async function readJsonlLineRangeAsync(fp, startLine, endLine, about = null) { return poolRead('lineRange', { fp, startLine, endLine, ...(about ? { about } : {}) }); }
async function scanJsonlUserTurnsAsync(fp, backend, sent = null) { return poolRead('userTurns', { fp, backend, sent }); }
/** readJsonlTail's FULL read in the worker (the async warm's cold path, chunk
 *  C): resolves `{entry, mode, bytes}` — the same span entry the sync reader
 *  builds, so the next change folds in as an append. Row B-422c: a pool
 *  failure REJECTS with the refusal by name (the caller keeps its kept copy or
 *  says «not loaded yet» — never parses inline on the loop); null = an answer
 *  with no entry. */
async function readJsonlTailAsync(fp, { dropSubagent = false } = {}) {
  return poolRead('jsonlTail', { fp, dropSubagent, ...tailWord(fp) });   // E8 (b): the bound rides the op
}
/** jsonlHeadAt in the worker: a stat and at most a few KiB of the file */
async function jsonlHeadAtAsync(fp, byte, len, end = null) { return poolRead('viewHead', { fp, byte, len, end }); }
/** readJsonlPart in the worker, its records crossing in the pages of every history read (PAGE_LINES lines, PAGE_BYTES of their text), the loop free between. ONE AT A TIME: the worker keeps
 *  one snapshot for these reads, and the load line lets two in; its snapshot gone all the same (30 s with no page asked): asked once more. A refusal REJECTS by name, as every history
 *  read's: nothing is read on the loop → { messages, starts, spanStart, spanEnd, … } */
let _partTurn = Promise.resolve();
function readJsonlPartAsync(fp, q = {}) { const run = _partTurn.then(() => _partPaged(fp, q)); _partTurn = run.then(() => { }, () => { }); return run; }   // the turn alone, both ends empty: a value handed through would keep the last part whole on the hub (主开发 r16682)
async function _partPaged(fp, { from = 0, to = null, dropSubagent = false }) {
  const pool = _transcriptPoolGet(), capMb = HISTORY_SOFT_CHECK && !(pool && pool.inPlace) ? HISTORY_HEAP_MB : 0;
  for (let tries = 0; tries < 2; tries++) {
    const messages = [], starts = [];
    let token = null, facts = null, at = 0, total = Infinity;
    while (at < total) {
      const r = await poolRead('boundedParsedPage', { fp, entry: true, slot: 'view', dropSubagent, start: at, count: PAGE_LINES, maxBytes: PAGE_BYTES, capMb, ...(token ? { token } : { part: { from, to } }) });
      if (!r || r.gone) { facts = null; break; }
      token = r.token; total = r.total; if (r.facts) facts = r.facts;
      for (const x of r.records) messages.push(x);
      for (const x of r.starts) starts.push(x);
      at = r.next > at ? r.next : total;
    }
    if (facts) return { ...facts, messages, starts };
  }
  throw Object.assign(new Error('another read took this one\'s place twice'), { code: 'history_busy' });
}
/** B-54e3 unit 7 (主开发 r15241): what a transcript gained since a loaded conversation's kept facts (src/session-store.js `_facts`; `prev` =
 *  that entry's facts of the file, `starts` = its lines' offsets) — the file's stat, the check that it only grew, the appended lines and
 *  their parse, all in the worker, today's bound → { mode: 'hit' } | { mode: 'append', drop, kept, facts, messages, starts, thinBytes, bytes }
 *  (`messages`: the new records' thin twins) | null: these facts cannot be followed (rewritten, cut, replaced) — the tail is read again.
 *  Not one of HISTORY_OPS: like a task scan, its answer says nothing of whether a whole tail can be read */
async function tailFactsAsync(fp, prev, starts) { return poolRead('tailFacts', { fp, prev, starts: Float64Array.from(starts) }); }
/** 主开发 r2344 (1) / r2506 / r2715: THE STORAGE RETRY'S PROBE — one small read of the file (its first bytes: the worker's `probe`,
 *  fileIsZst's open + 4 bytes + close) under a SHORT bound on the general pool. THE LAW, from the worker's side: NO CALL OTHER THAN
 *  THE PROBE IS EVER IN A WORKER WHOSE BOUND IS THE PROBE's — none before it (idleOnly: sent only to a worker idle at the send; none
 *  idle, or none alive ⇒ NOT sent), none handed to that worker while it is out (SafeFs's `look`: the worker leaves the hand-out until
 *  the probe answers or its deadline ends it). The `look` word skips the pool's path memory, so the probe asks that memory ITSELF
 *  first: a file it remembers dead is refused at the door, no worker. It never takes the LAST worker (keepOne, r2718: another live
 *  worker stays in the hand-out, else not sent). And ONE PROBE ON THE POOL AT A TIME (r2715, its third side: with
 *  every live worker out on a look the pool refuses every other call, so two probes would leave no worker for anyone): the same
 *  file's second asker gets the first's answer; another file's retry finds the probe out ⇒ 'busy' (its gap unspent).
 *  → true: the worker came back within the bound (fileIsZst swallows every error of its read, so the probe has no op error of its
 *  own: an answer means the storage answered); 'busy': NOT sent (nothing noted, the pool not marked refusing); a pool failure (its
 *  deadline above all: the storage still hangs) REJECTS with the refusal by name, noted on the file — its deadline remembered by the
 *  pool's path memory for calls this short. Answering forgives nothing (not a history read): the paged read after it does. */
let STORAGE_PROBE_MS = 1500;   // a suite's own bound: _setSlicedForTest({ probeMs })
let _probeOut = null;   // { fp, p }: the ONE probe out on the pool — set in the same turn of the loop as its send
async function probeTranscriptAsync(fp) {
  if (_probeOut) return _probeOut.fp === fp ? _probeOut.p : 'busy';
  const pool = _transcriptPoolGet();
  if (pool && !pool.inPlace && typeof pool._hungOf === 'function') {   // the path memory, asked first (the look word skips it)
    const h = pool._hungOf({ fp }, 'probe', STORAGE_PROBE_MS);
    if (h) throw poolRefusalNoted(Object.assign(new Error(`the transcript pool remembers ${h.path} hung — the probe was not sent`), { status: 503, code: 'path-hung', hungPath: h.path }), fp, 'probe');
  }
  // keepOne (r2718): THE PROBE NEVER TAKES THE LAST WORKER — while it is out every other call is handed out exactly as if the pool had
  // one worker fewer: never ended and never refused because of the probe. (A worker that dies by ITS OWN bound while the probe is out
  // is the pool's own matter — a deadline of that worker's call — not this law's.)
  const p = poolRead('probe', { fp }, { timeoutMs: STORAGE_PROBE_MS, idleOnly: true, look: true, keepOne: true }).then((out) => (out === POOL_BUSY ? 'busy' : true));
  _probeOut = { fp, p };
  try { return await p; } finally { if (_probeOut && _probeOut.p === p) _probeOut = null; }
}
async function readJsonlBoundedParsedAsync(fp, { tailOnly = true, dropSubagent = false } = {}) {
  const pool = _transcriptPoolGet();
  if (pool) { try { return await pool.call('boundedParsed', { fp, tailOnly, dropSubagent, ...(tailOnly ? tailWord(fp) : {}) }); } catch {} }
  return null; // caller falls back to its own sync parse
}
// B-12e0 (主开发 r7937): THE VIEWER's WHOLE READ, BOUNDED TWICE. The worker reads the file in byte pages from its end (transcript-worker.js
// wholePage: no step holds more than a page of text); the records come here a page at a time and are put back in file order. What THIS
// loop is handed is bounded too — WHOLE_MAX_BYTES of the file, the newest (32 MiB: below) — and the worker's soft heap check runs between pages. Either
// one ending the read after its first page answers THE NEWEST PART, told by `onPart` (the viewer says the rest is too large to show
// here: never an empty viewer, never «no messages»); the soft check refusing AT the first page is the refusal by name, as before. A
// snapshot gone (the file replaced or shortened while it was read) is asked once more from the start; any other failure is said.
// THE BOUND IS THE LOOP's (主开发 r8284 (1)): the hub turns the answer into ONE frame in ONE synchronous step (ws-handler's
// JSON.stringify of every converted message; the route's res.json the same) — 32 MiB, the long line's own bound, is what that step turns
// within the loop's 250 ms (the rate measured on test machine 1 by test-subagent-whole-heavy (3), said in the kb); the older part «in part»
const WHOLE_MAX_BYTES = 32 * 1048576;
// 主开发 r9020 — THE STEP GROWS WITH ITS RECORDS TOO: the frame's one stringify walks one object per converted record. Read on test machine 1
// (test-subagent-whole-heavy (3)): plain 32 MiB = 8 775 records → a 37.3 MiB frame in 48 ms; DENSE 32 MiB (short records) = 123 054
// records → 61.2 MiB in 162 ms — the train's hosted runner read 255 / 264 ms, past the loop's 250 (about 1.1 ms per MiB of frame and
// 0.77 µs per record on machine 1). So the loop is handed at most WHOLE_MAX_RECORDS records as well, checked between pages as the bytes
// are (at most one page past it): a dense log stops near 24 MiB, its step about 120 ms on machine 1 — half the law's figure; a plain
// log's records never reach it (its 256 MiB was 63 375). Past either bound the newest part is answered and said ('too-large').
const WHOLE_MAX_RECORDS = 80000;
const _wholeSeam = { page: 0, long: 0, max: 0, records: 0 };
/** tests only: the whole read's page, its long line's bound (sent to the worker) and this loop's bounds (bytes, records), handed small; zeros restore */
function _setWholePagesForTest({ page = 0, long = 0, max = 0, records = 0 } = {}) { _wholeSeam.page = page; _wholeSeam.long = long; _wholeSeam.max = max; _wholeSeam.records = records; }
async function wholePagedAsync(pool, fp, { slot = '', dropSubagent = false, seen, said, onPart = null }) {
  const max = _wholeSeam.max > 0 ? _wholeSeam.max : WHOLE_MAX_BYTES, maxRecords = _wholeSeam.records > 0 ? _wholeSeam.records : WHOLE_MAX_RECORDS;
  let why = null;
  for (let tries = 0; tries < 2; tries++) {
    let token = null, covered = 0, total = Infinity, gone = false, ended = null, held = 0;
    const pages = [], skipped = { n: 0, bytes: 0 };
    try {
      while (covered < total) {
        if (covered >= max) { ended = 'too-large'; break; }
        if (held >= maxRecords) { ended = 'too-large'; break; }   // r9020: the records the frame's one step walks — a dense log's bound
        const r = await pool.call('boundedParsedPage', { fp, whole: true, start: covered, capMb: HISTORY_SOFT_CHECK && !pool.inPlace ? HISTORY_HEAP_MB : 0, ...(token ? { token } : {}), ...(slot ? { slot } : {}), ...(dropSubagent ? { dropSubagent: true } : {}), ...(_wholeSeam.page > 0 ? { wholePage: _wholeSeam.page } : {}), ...(_wholeSeam.long > 0 ? { wholeLong: _wholeSeam.long } : {}) });
        if (!r || r.gone) { gone = true; _pagedStats.gone++; why = 'its snapshot was gone twice (the file was replaced or shortened while it was read)'; break; }
        _pagedStats.pages++;
        token = r.token; total = r.total;
        pages.push(r.records); held += Array.isArray(r.records) ? r.records.length : 0;
        if (r.skipped) { skipped.n += r.skipped.n; skipped.bytes += r.skipped.bytes; }
        if (!(r.next > covered) && !(r.next >= r.total)) { why = 'a page of the whole read did not move'; return said(why); }   // never a loop that does not end (an empty file ends at its first page)
        covered = r.next;
      }
    } catch (e) {
      const code = e && e.code;
      if (code === 'heap_bound' && pages.length) ended = 'bound';   // the newest part is held: answered, said
      else {
        seen(e, !token);
        if (code === 'heap_bound') return said(`the history worker's heap bound (${HISTORY_HEAP_MB} MB): ${e.message}`);
        return said(`the history worker failed (${(e && e.message) || e})`);
      }
    }
    if (gone) continue;
    const out = [];
    for (let k = pages.length - 1; k >= 0; k--) for (const x of pages[k]) out.push(x);
    if (ended || skipped.n) { try { onPart?.({ shownBytes: Math.min(covered, total), totalBytes: total, why: ended, skipped: skipped.n ? skipped : null }); } catch { } }
    _pagedStats.reads++; poolAnswered(fp, 'boundedParsedPage');
    return out;
  }
  return said(why);
}
/** readJsonlBoundedParsedAsync IN PAGES (lane resume-all-paced, L2 — measured: the reply's structured clone of 68 000 records held the
 *  MAIN loop ~100 ms at its deserialize): the worker reads the tail once and hands its records back a page at a time (≤ PAGE_LINES
 *  lines and ≤ PAGE_BYTES of their text) from one snapshot in the `history` lane's one worker, the loop free between pages. A
 *  snapshot gone (another read replaced it) ⇒ asked once more; again ⇒ the one-shot worker read. A page refused by the lane's heap
 *  bound (`heap_bound`) skips the one-shot read (it would hold more). `onFail(why)` hears why the paged road gave up. `slot` (B-299b):
 *  the worker's snapshot slot — '' the history reads' (default), 'helper' the artifact door's (a helper's page 0 never cuts a history read).
 *  B-cd4b unit 2: `entry` — the claude warm's one-shot reply (readJsonlTail's whole entry, `jsonlTail`) in pages, the worker running the
 *  same function once: page 0 carries the entry's facts, every page its messages and their line starts; assembled here → { entry, mode,
 *  bytes }, as `jsonlTail` answers; its one-shot read on the general pool is the fallback for EVERY refusal, the heap bound too (a warm
 *  refused by the history lane is read as before the unit, never parsed on the loop), `onFail` told why; `dropSubagent` is the
 *  worker's own line rule (slot 'warm').
 *  Row B-422c: `onFail(why, refusal)` — `refusal` = the reader's refusal by name when the POOL failed (closed, no worker, a deadline,
 *  a hung path, the lane's bound or wait; never on the device's in-place road), null when the op itself failed (the caller's own road).
 *  `whole` (lane lg-recovery, 主开发 r2374): the file ENTIRE — the sub-agent viewer's read (slot 'subagent',
 *  src/server/subagent-transcript.js: a null is its refusal, never a read on the loop). B-12e0 (主开发 r7937): in BYTE PAGES, newest
 *  first (wholePagedAsync below), never one string and never a one-shot; a read that ends early answers THE NEWEST PART and tells
 *  `onPart({ shownBytes, totalBytes, why, skipped })` — `why` 'too-large' (WHOLE_MAX_BYTES) or 'bound' (the worker's soft heap
 *  check after its first page), `skipped` { n, bytes } the lines longer than the worker reads alone (never decoded).
 *  `door: false` (r15844: a caller in the read line): a compressed record with no copy yet is answered { needs: fp }, never waited for.
 *  → the records (or, with `entry`, { entry, mode, bytes }), or null */
async function readJsonlBoundedParsedPagedAsync(fp, { tailOnly = true, page = PAGE_LINES, onFail = null, slot = '', entry = false, dropSubagent = false, note = true, whole = false, lane = null, onPart = null, cut = null, door = true } = {}) {   // cut: an earlier file's end (cutPlace) · note: false — a caller whose refusals say nothing of the file's history (the artifact pass's whole-file read) · B-80cb cure: `lane` — the claude warm's own (src/session-store.js pumpWarm: 'warm' / 'warm2'); unset = the history lane
  const sent = lane || !door ? { ...(lane ? { lane } : {}), ...(door ? {} : { door: false }) } : undefined;
  let refusal = null;   // the LAST pool failure on this road (a later op error clears it: then the op's failure is the answer)
  // ownCall: page 0 (it reads the FILE — later pages parse its snapshot in memory) is the history lane's own call; the one-shot runs in
  // the main pool. A pool refusal STAYS the road's answer through a later op error (never a sync parse of a refused file after it)
  const seen = (e, ownCall) => { const z = zstRefusal(e); if (z) refusal = z; else if (pool && !pool.inPlace && isPoolFailure(e)) { refusal = readerRefusal(e, fp, { ownCall }); notePoolRefusing(e); if (note) noteFileRefusal(fp, refusal, { history: true }); } };
  const said = (why) => { _pagedStats.failed++; try { onFail?.(why, refusal); } catch { } return null; };
  const pool = _transcriptPoolGet();
  if (!pool) {
    refusal = readerRefusal(null); notePoolRefusing(refusal); if (note) noteFileRefusal(fp, refusal, { history: true });
    // the WARM's road (`entry`) is told by the refusal THROWN, as its one-shot would (its caller's catch reads the main process's slices
    // when the guard allows — the move's read: a null said here ended that road, and a history stayed «not loaded» until a restart)
    if (entry) { refusal.retryAt = nextReadAt(fp); refusal.readerGone = poolGone(); throw refusal; }
    return said('no transcript pool on this process');
  }
  if (whole) return wholePagedAsync(pool, fp, { slot, dropSubagent, seen, said, onPart });   // B-12e0: in byte pages, never one string, never a one-shot
  let why = null;
  for (let tries = 0; tries < 2; tries++) {
    let token = null;   // set once page 0 answered: a page with it parses the snapshot in memory (seen in the catch below)
    try {
      const out = [], startsOut = [];
      let total = Infinity, start = 0, gone = false, head = null;
      while (start < total) {
        const r = await pool.call('boundedParsedPage', { fp, tailOnly, ...(whole ? { whole: true } : {}), ...(token || whole || !tailOnly ? {} : tailWord(fp)), ...(!token && cutOf(cut) ? { cut: cutOf(cut) } : {}), start, count: page, maxBytes: PAGE_BYTES, capMb: HISTORY_SOFT_CHECK && !pool.inPlace ? HISTORY_HEAP_MB : 0, ...(token ? { token } : {}), ...(slot ? { slot } : {}), ...(entry ? { entry: true } : {}), ...(dropSubagent ? { dropSubagent: true } : {}) }, sent);   // B-80cb cure: every page in the lane that read page 0
        if (!r || r.gone) { gone = true; _pagedStats.gone++; why = 'its snapshot was gone twice (another read replaced it)'; break; }
        _pagedStats.pages++;
        token = r.token; total = r.total;
        if (entry && r.facts) head = r;
        for (const x of r.records) out.push(x);
        if (entry && r.starts) for (const x of r.starts) startsOut.push(x);
        start = Number.isInteger(r.next) && r.next > start ? r.next : start + page;
      }
      if (!gone && entry) { _pagedStats.reads++; poolAnswered(fp, 'boundedParsedPage'); return head ? { entry: { ...head.facts, messages: out, starts: startsOut }, mode: head.mode, bytes: head.bytes } : said('the paged entry came without its facts'); }
      if (!gone) { _pagedStats.reads++; poolAnswered(fp, 'boundedParsedPage'); return out; }
    } catch (e) {
      if (!door && e && e.needs) return { needs: e.needs };
      const code = e && e.code, z = zstRefusal(e);
      if (z) { refusal = z; if (entry) throw z; return said(`its compressed record is not shown: ${e.message}`); }   // B-574d: the file's own answer — a one-shot read would say the same
      // the warm's road: the history LANE's own bound or wait says nothing of the file — its one-shot read follows by design
      if (!(entry && (code === 'heap_bound' || code === 'history_busy' || code === 'warm_busy'))) seen(e, !token);   // warm_busy: a warm lane's own wait (round wf_32f917e5-722)
      if (code === 'heap_bound' && !entry) return said(`the history worker's heap bound (${HISTORY_HEAP_MB} MB): ${e.message}`);
      if (refusal && (refusal.storageHung || fileStorageHung(fp))) { if (entry) { refusal.retryAt = nextReadAt(fp); refusal.readerGone = poolGone(); throw refusal; } return said(`its storage hung (${(e && e.message) || e}) — no one-shot read sent into it`); }   // the warm's road: thrown, its catch reads it as the storage's   // nothing more tried there (a retry of a storage file is ONE call)
      why = code === 'heap_bound' ? `the ${lane || 'history'} worker's heap bound (${HISTORY_HEAP_MB} MB): ${e.message}` : code === 'history_busy' || code === 'warm_busy' ? `the ${lane || 'history'} lane was busy past its wait` : `the ${lane || 'history'} worker failed (${(e && e.message) || e})`;
      break;
    }
  }
  _pagedStats.oneShot++;
  if (entry) { try { onFail?.(`${why} — the entry read in one piece on the general pool`); } catch { } }   // B-cd4b unit 2: a warm refused by the history lane (its heap bound too) is read as before the unit, never parsed on the loop
  // row B-422c: the one-shot read never parses on this loop — the warm's entry through readJsonlTailAsync (a pool failure there
  // refuses BY NAME, thrown: the warm notes it), the records through the pool's own op (its failure seen: the refusal by name)
  if (entry) { const e1 = await readJsonlTailAsync(fp, { dropSubagent }); return e1 == null ? said(`${why}; then the one-shot read answered nothing`) : e1; }
  let r = null;
  try { r = await pool.call('boundedParsed', { fp, tailOnly, dropSubagent: !!dropSubagent, ...(whole ? { whole: true } : {}), ...(tailOnly && !whole ? tailWord(fp) : {}), ...(cutOf(cut) ? { cut: cutOf(cut) } : {}) }, door ? undefined : { door: false }); } catch (e) { if (!door && e && e.needs) return { needs: e.needs }; seen(e, false); why = `${why}; then the one-shot read failed too (${(e && e.message) || e})`; return said(why); }
  if (r == null) return said(`${why}; then the one-shot read answered nothing`);
  poolAnswered(fp, 'boundedParsed');
  return r;
}
/** B-f3f9: a codex conversation's WHOLE history read, parsed and MERGED in the transcript worker's `history` lane (its fork
 *  ancestry's files in order, its own last — `files` = [{fp, threadId, untilOrdinal, endOffset?}]), THEN the live buffer merged last:
 *  `liveBuffer()` is asked when the history is merged (read as late as the old road read it). The final records come back a page
 *  at a time (≤ PAGE_LINES records and ≤ PAGE_BYTES of their JSON), each with the thread its file names (`threads`, '' = the live
 *  buffer's). The history call's deadline grows with the files (60 s each, as the old road's per-file reads had). A snapshot gone
 *  (another read replaced it) ⇒ asked once more; a refusal (the heap bound, the lane busy, the worker down, no pool) ⇒ null and
 *  `onFail(why)` — the caller reads the old road. A file given with `refused` (its code) is passed over and named in the answer's
 *  `refused`; `door: false` (r15844): one with no copy yet is answered { needs: fp }, never waited for.
 *  → { records, threads, refused, historyCount } | { needs } | null */
async function codexHistoryMergedPagedAsync({ files = [], liveBuffer = () => '', gap = null } = {}, { page = PAGE_LINES, onFail = null, door = true } = {}) {
  const said = (why) => { _mergedStats.failed++; try { onFail?.(why); } catch { } return null; };
  const pool = _transcriptPoolGet();
  if (!pool) return said('no transcript pool on this process');
  // row B-422c unit 2: a file of it the memory calls the STORAGE's ⇒ the merged call is never sent into it (nothing tried there)
  const read = (files || []).filter((f) => f && !f.refused), hungFile = read.find((f) => fileStorageHung(f.fp));
  if (hungFile) return said(`its file ${path.basename(hungFile.fp)} is the storage's (a deadline, a hung path, a blocked mount) — not asked`);
  const capMb = HISTORY_SOFT_CHECK ? HISTORY_HEAP_MB : 0;
  const bufferNow = () => { try { return String((typeof liveBuffer === 'function' ? liveBuffer() : liveBuffer) || ''); } catch { return ''; } };
  let why = null;
  for (let tries = 0; tries < 2; tries++) {
    let reading = true;   // the first call reads the FILES; its pages parse the snapshot in memory
    try {
      const h = await pool.call('codexHistoryMergedPage', { files, capMb, ...(gap ? { gap } : {}) }, { timeoutMs: Math.min(600000, 60000 * Math.max(2, files.length)), ...(door ? {} : { door: false }) });
      reading = false;
      if (!h || !h.token) { why = 'the history call answered nothing'; continue; }
      const records = [], threads = [], refused = zstRefusedOf(h.refused);
      let total = Infinity, start = 0, gone = false, first = true;
      while (start < total) {
        const r = await pool.call('codexHistoryMergedPage', { token: h.token, start, count: page, maxBytes: PAGE_BYTES, capMb, ...(first ? { liveBuffer: bufferNow() } : {}) });
        first = false;
        if (!r || r.gone) { gone = true; _mergedStats.gone++; why = 'its snapshot was gone twice (another read replaced it)'; break; }
        _mergedStats.pages++;
        total = r.total;
        for (let i = 0; i < r.records.length; i++) { records.push(r.records[i]); threads.push(r.tix[i] >= 0 ? r.tids[r.tix[i]] : ''); }
        start = Number.isInteger(r.next) && r.next > start ? r.next : start + page;
      }
      if (!gone) { _mergedStats.reads++; for (const f of read) poolAnswered(f.fp, 'codexHistoryMergedPage'); return { records, threads, refused, historyCount: h.historyCount }; }   // unit 2: its answer forgives every file it named
    } catch (e) {
      if (!door && e && e.needs) return { needs: e.needs };
      const code = e && e.code;
      // row B-422c unit 2: the merged call names its files in `files`, never `fp` — a POOL failure of it (a deadline above all: one of
      // them hung) is noted for EVERY file it names, so no file of it is read on the main process after a deadline
      if (!pool.inPlace && isPoolFailure(e)) { notePoolRefusing(e); for (const f of read) noteFileRefusal(f.fp, readerRefusal(e, f.fp, { ownCall: reading }), { history: true }); }   // the history lane's own call: its deadline names every file
      if (code === 'heap_bound') return said(`the history worker's heap bound (${HISTORY_HEAP_MB} MB): ${e.message}`);
      return said(code === 'history_busy' ? 'the history lane was busy past its wait' : `the history worker failed (${(e && e.message) || e})`);
    }
  }
  return said(why);
}
// ── ROW B-422c UNIT 2 (主开发 r1006 item 2): THE TWO HISTORIES' DEGRADATION ROAD ─────────────────────────────────────────────
// THE LAW: a person can always read a conversation's history, and no step of it holds the loop 250 ms. When the pool's refusal of
// ONE FILE is not the storage's and has stood SLICED_AFTER_MS (stated: 10 s — twenty times a worker's respawn), the two histories
// (the Claude tail, the codex rollout) read that file ON THE MAIN PROCESS: every file call async (libuv — never a sync call on this
// loop), the line parse in slices of SLICE_MS with the loop free between them (`_jsonlLineStepper`: the worker's records, by
// construction). THE GUARD — a storage that hung is never tried here: the file's record says the storage hung (a deadline, a hung
// path, a blocked mount: for the record's life), the mount door holds it blocked, or the pool remembers it hung ⇒ never; ONE such
// read at a time on the hub, and none while one that ran out its own deadline (SLICED_READ_DEADLINE_MS, then the file is the
// storage's) has not answered — at most one libuv thread parked in a dead file; a compressed rollout is never decompressed here
// (the worker's). Said once a file in the journal. The four other roads never take it.
let SLICED_AFTER_MS = 10000, SLICED_READ_DEADLINE_MS = 60000;
const SLICE_MS = 8, SLICE_LINES = 256, SLICE_BYTES = 1 << 20, ZSTD_MAGIC = 0xFD2FB528;
let STAND_GAP_MS = 120000;         // a refusal STANDS while the file is refused again within 2 min; past that it starts over (a re-open after «not loaded» still stands)
const FILE_REFUSALS_MAX = 4096, FILE_REFUSALS_HUNG_MAX = 8192;  // the storage's records are kept past the first bound (never forgotten first)
// THE POOL REFUSING EVERY CALL (closed, no worker, no idle one): a fact of the pool, not of one file — a parse of a session whose
// file the pool was never asked about reads nothing on the loop either while it stands; any answer of the pool ends it
const POOL_REFUSING_MS = 30000;
// a file the storage's is asked of the POOL again (off the loop — the pool's own memory refuses at once while it remembers, then one
// worker tries) at most once a gap: 30 s, doubling on each retry, at most 8 min (B-23e5's span); one caller claims each retry
let STORAGE_RETRY_MS = 30000;
const STORAGE_RETRY_MAX_MS = 8 * 60000;
function storageRetryDue(fp, { claim = true } = {}) {
  const r = fp && _fileRefusals.get(fp);
  if (!r || !(r.storage || r.ownDeadline)) return true;   // the door or the pool's memory alone: the pool's door answers at once
  if (poolGone() && _storageParked) return false;   // the pool gone: the ONE storage retry the main process may hold is parked — this one cannot run; its gap is not spent
  const now = Date.now();
  if (now < (r.retryAt || 0)) return false;
  if (claim) spendRetryGap(r, now);
  return true;
}
// the retry's gap SPENT — by a retry that was sent (主开发 r2506: a probe not sent, no worker idle, spends nothing)
const spendRetryGap = (r, now) => { r.retryGap = Math.min(STORAGE_RETRY_MAX_MS, (r.retryGap || STORAGE_RETRY_MS) * 2); r.retryAt = now + r.retryGap; };   // the next retry waits twice as long (30 s, 1 min, 2 … ≤ 8 min)
function storageRetryClaim(fp) { const r = fp && _fileRefusals.get(fp); const now = Date.now(); if (r && (r.storage || r.ownDeadline) && now >= (r.retryAt || 0)) spendRetryGap(r, now); }   // once a retry: two askers answered by one probe spend one gap
let _poolRefusedAt = 0;
const POOL_WIDE = new Set(['no-worker']);   // SafeFs's own code (src/safe-fs.js NO_WORKER); its `no-idle-worker` (NO_IDLE: an `idleOnly` call while every worker
// is busy) is ORDINARY LOAD, never a pool that refuses — dropped ON PURPOSE (round w5gioyat2 asked); the one transcript call that passes idleOnly, the storage retry's probe (r2506), takes it as its own answer — POOL_BUSY in poolRead, never a failure
function notePoolRefusing(e) { if (!e || POOL_WIDE.has(e.code) || /safeFs closed/.test(String(e.message || '')) || e.why === 'no transcript pool on this process') { _poolRefusedAt = Date.now(); _poolRefusedCause = e && e.readerCause !== undefined ? e.readerCause : readerCauseOf(e); } }
let _poolRefusedCause = null;   // r3077: the cause of the pool-wide refusal standing (its own words at the page)
// an answer of the pool ends «refusing every call»; only a HISTORY READ's answer forgives the file (a task scan or a gap read answered
// on the other worker says nothing of whether its tail can be read: the whole-state read's MUST)
const HISTORY_OPS = new Set(['jsonlTail', 'boundedParsed', 'boundedParsedPage', 'codexHistoryMergedPage']);
function poolAnswered(fp, op, e = null) {
  _poolRefusedAt = 0;
  if (HISTORY_OPS.has(op)) forgiveFile(fp);
  // B-54e3 unit 4: a person's read of the file was given (a history read, an older page's, a jump's) — its background looks go again; one the storage failed was not
  if ((HISTORY_OPS.has(op) || FOLDS.FOLD_OPS.has(op)) && !(e && STORAGE_FAIL_CODES.has(e.code))) readAnswered(fp);
}
// the pool gone (its construction failed — retried, or given up after POOL_RETRY_MAX) refuses every call too, renewed by nothing
function poolGone() { return (_transcriptPool === false && _poolFails >= POOL_RETRY_MAX) || !!(_transcriptPool && _transcriptPool._closed); }   // closed for good, or its build given up (B-f64b's tries spent): no call can answer until a restart — a build still to be tried again is NOT gone
function poolRefusing() { return _transcriptPool === false || poolGone() || (!!_poolRefusedAt && Date.now() - _poolRefusedAt <= POOL_REFUSING_MS); }   // + a pool closed for good: no call needed to say so
const _fileRefusals = new Map();   // fp → { firstAt, lastAt, count, storage, ownDeadline, why } — the pool's refusals of ONE file, standing
const _slicedSaid = new Set();
let _slicedChain = Promise.resolve(), _slicedParked = 0;
// r1461 (1): the STORAGE RETRY's own line and its own parked count — a read parked by one conversation's storage retry (the pool gone,
// its mount dead) never refuses or holds another file's read, and at most ONE storage retry is parked at a time however many
// conversations sit on the dead mount (the main process holds at most two libuv threads in dead files: one of each)
let _storageChain = Promise.resolve(), _storageParked = 0;
const _parkedFiles = new Set();   // the files a main-process read is parked in: never a second read sent into one (plain or storage retry)
const _slicedJoin = new Map();     // kind:fp → the read in flight (a second ask of the same file joins it)
function noteFileRefusal(fp, refusal, { history = false } = {}) {
  if (!fp) return null;
  const storage = !!(refusal && refusal.storageHung);
  // a PLAIN refusal says something of a file's history only when a history read was refused (a task scan or a gap read refused on a
  // restarting worker says nothing of its tail — the mirror of the forgiving); the STORAGE's is noted whatever the op
  if (!history && !storage) return _fileRefusals.get(fp) || null;
  const now = Date.now();
  let rec = _fileRefusals.get(fp);
  if (rec && !rec.storage && !rec.ownDeadline && now - rec.lastAt > STAND_GAP_MS) { rec.firstAt = now; rec.count = 0; }   // not refused for a while: it starts over
  if (rec) { _fileRefusals.delete(fp); _fileRefusals.set(fp, rec); }   // the NEWEST place: the bound goes to the files refused longest ago
  else {
    rec = { firstAt: now, lastAt: now, count: 0, storage: false, ownDeadline: false, why: '' };
    _fileRefusals.set(fp, rec);
    if (_fileRefusals.size > FILE_REFUSALS_MAX) {   // the oldest record that is NOT the storage's goes first; past the second bound, the oldest
      for (const [k, r] of _fileRefusals) if (!r.storage && !r.ownDeadline && k !== fp) { _fileRefusals.delete(k); break; }
      while (_fileRefusals.size > FILE_REFUSALS_HUNG_MAX) _fileRefusals.delete(_fileRefusals.keys().next().value);
    }
  }
  rec.lastAt = now; rec.count++;
  rec.why = (refusal && refusal.why) || rec.why || 'refused';
  rec.cause = (refusal && refusal.readerCause) || null;   // r3077: the cause the newest refusal named (the page's words)
  if (storage && !rec.storage) {   // the STORAGE's — for the record's life: only a history read's answer for the file forgives it (never a timer: the pool's own retry may still be wedged in it)
    rec.storage = true;
    rec.retryGap = STORAGE_RETRY_MS;   // the first retry waits one gap; each RETRY then doubles it (storageRetryDue) — never each refusal (a tail and a task scan refused at once are one event)
    rec.retryAt = now + rec.retryGap;
  }
  return rec;
}
const forgiveFile = (fp) => { if (fp) _fileRefusals.delete(fp); };   // the pool answered for it: the refusal no longer stands
/** r3077: the cause to name for this file's refusal — its own record's, else the pool-wide refusal's (a pool not built yet: restarting);
 *  null = not known. Memory only */
function readerCauseFor(fp) {
  const r = fp && _fileRefusals.get(fp);
  if (r && r.cause) return r.cause;
  if (_transcriptPool === false) return 'restarting';
  return _poolRefusedAt && Date.now() - _poolRefusedAt <= POOL_REFUSING_MS ? _poolRefusedCause : null;
}
/** has the pool refused this file with no answer for it since (any pool answer for it forgives the record)? — memory only */
function fileRefused(fp) { return !!(fp && _fileRefusals.get(fp)); }
/** the storage's, as far as memory knows (its record, the mount door) — never a file call */
function fileStorageHung(fp) {
  if (!fp) return false;
  const r = _fileRefusals.get(fp);
  if (r && (r.storage || r.ownDeadline)) return true;   // a refusal that named the storage, our own read's deadline — for the record's life
  if (poolRemembersHung(fp)) return true;   // the pool's memory (B-23e5): time-bounded by itself
  try { return !!require('../mount-door').blocked(fp); } catch { return false; }
}
/** May this file's history be read on the main process now? → { ok, why } (never a file call: memory only) */
function slicedRoadFor(fp, { storageRetry = false } = {}) {
  const rec = fp && _fileRefusals.get(fp);
  if (!rec) return { ok: false, why: 'no refusal of it stands' };
  if (_parkedFiles.has(fp)) return { ok: false, why: 'its own read on the main process is still parked — never a second one into the same file' };   // r1461's read: a storage retry into the file a plain read is parked in
  // `storageRetry`: the storage's DUE retry (storageRetryDue claimed it) while the pool refuses every call — the pool cannot retry it,
  // so the main process does, under the same guard (one at a time, none while one is parked, the read's own deadline)
  if (!storageRetry && fileStorageHung(fp)) return { ok: false, why: 'its storage hung (a deadline, a hung path or a blocked mount) — never tried here' };
  const stood = Date.now() - rec.firstAt;
  if (!storageRetry && stood < SLICED_AFTER_MS) return { ok: false, why: `refused for ${Math.round(stood / 1000)} s — the main process reads it past ${SLICED_AFTER_MS / 1000} s` };
  let mp = false; try { mp = require('../mount-door').blocked(fp); } catch { mp = false; }
  if (mp) return { ok: false, why: 'its mount is blocked' };
  if (_transcriptPool && typeof _transcriptPool._hungOf === 'function' && _transcriptPool._hungOf({ fp }, 'jsonlTail', 0)) return { ok: false, why: 'the transcript pool remembers it hung' };   // patience 0: any entry AT OR ABOVE it refuses (every transcript entry is one)
  if (!storageRetry && _slicedParked) return { ok: false, why: 'a read on the main process is still parked in a file that never answered' };
  if (storageRetry && _storageParked) return { ok: false, why: 'a storage retry on the main process is still parked in a file that never answered — one at a time' };
  return { ok: true, why: `the transcript reader refused it for ${Math.round(stood / 1000)} s (${rec.count} refusals: ${rec.why})` };
}
const STORAGE_FAIL_CODES = new Set(['EIO', 'ETIMEDOUT', 'ESTALE', 'EHOSTDOWN', 'EHOSTUNREACH', 'ENOTCONN', 'ECONNRESET', 'ECONNABORTED', 'EREMOTEIO', 'ENXIO']);
/** the file's bounded tail bytes, every call async, under ONE deadline (a deadline ⇒ the storage's, `storageHung`) */
function _readTailBytesAsync(fp, { storageRetry = false, cut = null } = {}) {
  let parked = false, timer = null;
  const work = (async () => {
    const fh = await fs.promises.open(fp, 'r');
    try {
      const stat = await fh.stat();
      const head = Buffer.alloc(4);
      const h = await readExact(fh, head, 0, 4, 0);   // r7700: the counted reader — four bytes or the file's end
      if (h === 4 && head.readUInt32LE(0) === ZSTD_MAGIC) throw Object.assign(new Error('a compressed rollout — only the worker decompresses it'), { code: 'sliced_zst' });
      let T = firstLoadTailOf(fp, stat);   // E8 (b): this thread's reading for the file, its inode in hand (a codex rollout: today's bound)
      let size = stat.size;
      if (cutOf(cut)) {   // B-437e unit 1 B1: an earlier file of a history ends at its cut — the same rule as readJsonlBounded's, its bytes read through this handle
        const g = cutPlace(stat.size, cutOf(cut));
        let r = g.next();
        while (!r.done) { const b = Buffer.allocUnsafe(r.value.len); r = g.next(b.subarray(0, await readExact(fh, b, 0, b.length, r.value.at))); }
        size = r.value;
        if (cut.max > 0) T = cut.max;   // its share of the conversation's one bound
      }
      const lower = cut && cut.max > 0 ? (size <= T ? -1 : size - T) : jsonlTailLower(size, T), from = Math.max(lower, 0);
      const raw = Buffer.allocUnsafe(Math.max(0, size - from));
      const off = await readExact(fh, raw, 0, raw.length, from, 4 << 20);   // r7700: the hub's one counted reader, its 4 MB pieces kept
      return { stat, size, lower, from, raw: off === raw.length ? raw : raw.subarray(0, off), tail: T };
    } finally { await fh.close().catch((e) => console.warn(`[transcript] the main-process read of ${fp}: its file handle did not close (${e.message})`)); }
  })();
  // a late reply that is the FILE's answer — its bytes, or the file's own error (a FIFO's ESPIPE, a gone file, a folder) — is the storage
  // answering; an I/O failure after the hang (EIO, ETIMEDOUT, ESTALE … a soft mount giving up) is the storage FAILING: the mark stays
  const answered = () => { if (parked) { const r = _fileRefusals.get(fp); if (r) r.ownDeadline = false; } };
  work.then(answered, (e) => { if (!STORAGE_FAIL_CODES.has(e && e.code)) answered(); }).finally(() => { if (parked) { _parkedFiles.delete(fp); if (storageRetry) _storageParked--; else _slicedParked--; } });   // a parked read that answers late frees its place — and the file answered: its own-deadline mark ends
  const deadline = new Promise((_, rej) => { timer = setTimeout(() => { parked = true; _parkedFiles.add(fp); if (storageRetry) _storageParked++; else _slicedParked++; rej(Object.assign(new Error(`no answer in ${SLICED_READ_DEADLINE_MS / 1000} s — the storage hangs`), { code: 'sliced_read_deadline', storageHung: true })); }, SLICED_READ_DEADLINE_MS); });
  return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
}
/** the line parse in slices: SLICE_LINES lines at a time until SLICE_MS, then the loop's turn */
async function _stepSliced(stepper) {
  for (;;) {
    const t0 = performance.now();
    let done = false;
    do { done = stepper.step(SLICE_LINES, SLICE_BYTES); } while (!done && performance.now() - t0 < SLICE_MS);   // ≤ 256 lines or ≥ 1 MB a step, the clock after each
    if (done) return stepper.finish();
    await new Promise((r) => setImmediate(r));
  }
}
/** one read on the main process at a time (the same file's second ask joins it); the guard asked at ITS turn; said once a file */
function _slicedTurn(kind, fp, read, { storageRetry = false } = {}) {
  const key = kind + ':' + fp;
  if (_slicedJoin.has(key)) return _slicedJoin.get(key);
  const run = async () => {
    const road = slicedRoadFor(fp, { storageRetry });
    if (!road.ok) throw Object.assign(new Error(road.why), { code: 'sliced_refused' });
    const sayOnce = (key, line) => { if (_slicedSaid.has(key)) return; if (_slicedSaid.size > 512) _slicedSaid.clear(); _slicedSaid.add(key); console.warn(line); };
    sayOnce(fp, `[transcript] ${fp}: ${road.why} — its history is read on the main process in bounded slices (row B-422c)`);
    try {
      const out = await read();
      const rec = _fileRefusals.get(fp);
      if (rec) { rec.storage = false; rec.ownDeadline = false; }   // the file ANSWERED a read: no storage of it is hung (the pool's refusal of it stands)
      return out;
    }
    catch (e) {
      if (e && (e.storageHung || e.code === 'sliced_read_deadline')) {   // our own read's deadline: the storage's for the record's life — and its retry waits a GAP (r1461's read: with no retryAt it was due at once, and went into the file its read is parked in)
        const rec = _fileRefusals.get(fp) || noteFileRefusal(fp, { why: e.message }, { history: true });
        rec.ownDeadline = true;
        if (!(rec.retryAt > Date.now())) { rec.retryGap = rec.retryGap || STORAGE_RETRY_MS; rec.retryAt = Date.now() + rec.retryGap; }
      }   // a record evicted meanwhile is made again (a history read's)
      sayOnce('failed:' + fp, `[transcript] ${fp}: the main process's read of its history failed (${(e && e.message) || e}) — «not loaded» (row B-422c)`);
      throw e;
    }
  };
  // a storage retry takes ITS OWN line (r1461 (1)): one of them at a time, never ahead of nor behind another file's read
  const turn = (storageRetry ? _storageChain : _slicedChain).then(run, run);
  if (storageRetry) _storageChain = turn.then(() => { }, () => { }); else _slicedChain = turn.then(() => { }, () => { });
  _slicedJoin.set(key, turn);
  turn.then(() => _slicedJoin.delete(key), () => _slicedJoin.delete(key));
  return turn;
}
/** readJsonlTail's FULL read on the main process, sliced — the same entry ({entry, mode: 'full', bytes}); throws its refusal */
function readJsonlTailSliced(fp, { dropSubagent = false, storageRetry = false } = {}) {
  return _slicedTurn('tail' + (dropSubagent ? '-d' : ''), fp, async () => {
    if (isZstPath(fp)) throw Object.assign(new Error('a compressed rollout — only the worker decompresses it'), { code: 'sliced_zst' });
    const { stat, size, lower, from, raw, tail: T } = await _readTailBytesAsync(fp, { storageRetry });
    let start = from, buf = raw, incr = true;
    if (lower >= 0) { const nl = raw.indexOf(10); if (nl === -1) incr = false; else { buf = raw.subarray(nl + 1); start = from + nl + 1; } }
    const got = await _stepSliced(_jsonlLineStepper(buf, start, !!dropSubagent));
    const messages = got.records;
    if (got.partial !== undefined) messages.push(got.partial);
    const end = got.end, readEnd = from + raw.length;
    const entry = {
      mtimeMs: readEnd === size ? stat.mtimeMs : -1, size: readEnd, ino: stat.ino, dev: stat.dev, spanStart: start, spanEnd: end,
      messages, starts: got.starts, partial: got.partial !== undefined ? 1 : 0,
      headProbe: buf.toString('latin1', 0, Math.min(end - start, _PROBE)),
      tailProbe: buf.toString('latin1', Math.max(0, end - start - _PROBE), end - start),
      incr,
      ...(T !== JSONL_TAIL_BYTES ? { tail: T } : {}),   // E8 (b): readJsonlTail's own entry, its bound with it
    };
    return { entry, mode: 'full', bytes: raw.length };
  }, { storageRetry });
}
/** parseCodexSessionJsonl's read and parse (readJsonlBounded tail-only + every line) on the main process, sliced → the records */
function readCodexRolloutSliced(fp, { storageRetry = false, cut = null } = {}) {
  const c = cutOf(cut);
  return _slicedTurn(c ? `rollout:${c.untilOrdinal}:${c.endOffset}:${c.max || ''}` : 'rollout', fp, async () => {   // two cuts of one file are two reads, never one joined
    if (isZstPath(fp)) throw Object.assign(new Error('a compressed rollout — only the worker decompresses it'), { code: 'sliced_zst' });
    const { lower, raw } = await _readTailBytesAsync(fp, { storageRetry, cut: c });
    let buf = raw;
    if (lower >= 0) { const nl = raw.indexOf(10); if (nl !== -1) buf = raw.subarray(nl + 1); }
    const got = await _stepSliced(_jsonlLineStepper(buf, 0, false));
    if (got.partial !== undefined) got.records.push(got.partial);
    return got.records;
  }, { storageRetry });
}
/** r1243 item 2 — WHEN A PAGE TOLD «NOT LOADED» MAY ASK AGAIN AND BE ANSWERED (it re-asks by itself then, never a re-open): a file the
 *  storage's — its retry time; a refusal that has not stood the stated time — the moment it has (the sliced road opens); a road that
 *  cannot open (a read parked in a dead file, a compressed rollout) — a minute; otherwise a worker's respawn away (2 s). Never sooner
 *  than 2 s, so a page's re-asks stay bounded. Memory only. */
function nextReadAt(fp) {
  const now = Date.now(), floor = now + 2000;
  const r = fp && _fileRefusals.get(fp);
  if (fileStorageHung(fp)) return Math.max(floor, (r && r.retryAt) || now + STORAGE_RETRY_MS, poolGone() && _storageParked ? now + 60000 : 0);   // the storage retry's one place held: not before a minute
  if (r && r.firstAt + SLICED_AFTER_MS > now) return Math.max(floor, r.firstAt + SLICED_AFTER_MS + 250);
  if (_slicedParked || (fp && isZstPath(fp))) return now + 60000;
  return floor;
}
/** row B-422c unit 2's legs: the stated time and the read's deadline (ms; null = the product's), and the file records' state */
function _setSlicedForTest({ afterMs = null, deadlineMs = null, standGapMs = null, storageRetryMs = null, probeMs = null } = {}) { STORAGE_PROBE_MS = probeMs == null ? 1500 : probeMs; SLICED_AFTER_MS = afterMs == null ? 10000 : afterMs; SLICED_READ_DEADLINE_MS = deadlineMs == null ? 60000 : deadlineMs; STAND_GAP_MS = standGapMs == null ? 120000 : standGapMs; STORAGE_RETRY_MS = storageRetryMs == null ? 30000 : storageRetryMs; }
const slicedState = () => ({ files: _fileRefusals.size, parked: _slicedParked, storageParked: _storageParked, parkedFiles: _parkedFiles.size, said: _slicedSaid.size });

/** Generic off-loop call (S3: codex discovery ops) → the worker's result. Row B-422c: `whenRefused(refusal)` is what a POOL
 *  FAILURE answers — a kept answer or null, NEVER a read on this loop (the release ran an inline walk here: the codex sessions
 *  tree on the 5 s poll while the pool was down); an error of the op itself answers the same. The device's in-place road runs the
 *  op on its own loop, as before. */
async function transcriptWorkerCall(op, payload, whenRefused = () => null) {
  try { return await poolRead(op, payload); } catch (e) { return whenRefused(e); }
}
/** does this process read its transcripts IN PLACE (a device agent's bundle, which ships no worker)? — a hub never does */
const transcriptReadsInPlace = () => !!(_transcriptPoolGet() || {}).inPlace;

// 主开发 r8097: THE UNSTAMPED CEILING KEEPS THE RESIDENT's RUN RULE. A reader that carries no stamp (a history window's first
// ask, a host ask, a paired machine's own agent, an older page) gets the ceiling of the CURRENT size: the line a load at this size
// begins its resident with. That resident handed its leading records of one message to the slab below (src/history-seam.js
// leadCut); this ceiling moves past those same records, read FORWARD from the line (a window doubled until the rule decides; the
// exit and a held call read to the end), so the first older slab ends where that resident starts. Memoised by file, size and line.
const _snapMemo = new Map();   // plain path → { ino, size, line, at: { line, runCut } } (bounded)
function _snapUnstamped(fp, stat, offsets, totalLines, line, runs = true) {
  if (line >= totalLines) return { line, runCut: null };
  const hit = _snapMemo.get(fp);
  if (hit && hit.ino === stat.ino && hit.size === stat.size && hit.line === line) return hit.at;
  const SEAM = require('../history-seam');
  const from = offsets[line];
  let at = { line, runCut: null };
  const fd = fs.openSync(fp, 'r');
  try {
    for (let to = Math.min(stat.size, from + 65536); ; to = Math.min(stat.size, from + (to - from) * 2)) {
      const buf = _preadAll(fd, from, to);
      // r8119 (4): a SHORT read (the file changed under it) is never decided on: it answers «not read» for this ask (the route's
      // transcript-unreadable) and nothing is kept for this size — the next ask reads again; never a line the resident's cut does not agree with
      if (buf.length < to - from) throw Object.assign(new Error('the transcript changed under the read of its ceiling: not read'), { code: 'ESHORTREAD' });
      const step = _jsonlLineStepper(buf, from, true);   // the history parse's own rule (dropSubagent), its own parse
      step.step(Infinity);
      const got = step.finish();
      const complete = from + buf.length >= stat.size;
      const records = got.records.slice();
      if (complete && got.partial !== undefined) records.push(got.partial);   // the tail read keeps the unfinished line too
      const cut = SEAM.leadCut(records, { complete, runs });
      if (!cut.undecided) {
        if (cut.k) { const byte = cut.k < got.starts.length ? got.starts[cut.k] : got.end; let l = line; while (l < totalLines && offsets[l] < byte) l++; at = { line: l, runCut: null }; }
        else at = { line, runCut: cut.runCut };
        break;
      }
      if (complete) break;
    }
  } finally { fs.closeSync(fd); }
  _snapMemo.delete(fp); _snapMemo.set(fp, { ino: stat.ino, size: stat.size, line, at });
  while (_snapMemo.size > 64) _snapMemo.delete(_snapMemo.keys().next().value);
  return at;
}

/** B-437e unit 1 B2: THE LINES OF ONE CONVERSATION OVER ITS FILES. `pieces` (src/codex-session-store.js codexEarlierFiles) = { files: its earlier
 *  ones, oldest first, each { fp, untilOrdinal, endOffset }, before: why there are no more of them, where there should be }, `fp` its
 *  present one. A line's number is its place in all of them together: the first file's lines, then the next one's, each up to where the
 *  history left it. → jsonlGapInfo's answer in those numbers, with `parts`: [{ fp, from, lines }] oldest first, the present one last
 *  (lines: null, it grows) — what a reader of those lines opens. The held part is the merged read's own (codexShares over the same bytes).
 *  A compressed file that cannot be unpacked here has no lines; `holes` on the part after it (and on the first one, where more came before
 *  than is here) are the records that say so, oldest first, drawn in that place by the older pages — only where the held part does not say
 *  it itself. */
function piecedGapInfo(fp, { files = [], before = null, refused = null }, opts) {   // refused: the present file is a compressed one refused for good (src/zst-plain.js markRefused)
  let own = null;
  if (!refused) try { own = jsonlGapInfo(fp, null, { ...opts, pieces: null, always: true }); } catch (e) { if (!files.length || !cannotUnpack(e)) throw e; }   // the present file is the one that cannot be: the others are read
  const share = codexShares(own ? fs.statSync(plainJsonlPath(fp)).size : null), ends = files.map(codexBytesOf), gives = ends.slice().reverse().map(share).reverse(), whole = share.whole(), parts = [];
  let from = 0, holes = before ? [notHereRecord(before)] : [];
  for (const [i, p] of files.entries()) {
    const end = ends[i];
    if (end === null) { if (!gives[i]) holes.push(notHereRecord('unread', p.fp)); continue; }
    const { offsets, totalLines } = getJsonlLineIndex(plainJsonlPath(p.fp));
    const lineAt = (byte) => { let lo = 0, hi = totalLines; while (lo < hi) { const mid = (lo + hi) >> 1; if (offsets[mid] < byte) lo = mid + 1; else hi = mid; } return lo; };   // the first line that begins at the byte or after it
    const lines = lineAt(end), give = gives[i];
    parts.push({ fp: p.fp, from, lines, holes, held: !give ? null : give.max ? from + Math.min(lines, lineAt(end - give.max + 1)) : from }); from += lines; holes = [];   // held: its first line in the held part (a tail: the lines that begin strictly after its first byte, as readJsonlBounded cuts it)
  }
  let start = from + (own ? own.tailStartLine : 0);
  if (!own || own.whole) for (const p of parts.slice().reverse()) { if (p.held === null) break; start = p.held; if (p.held > p.from) break; }
  const said = [...parts, ...(own ? [{ fp, from, lines: null, holes }] : [])].map((p) => ({ fp: p.fp, from: p.from, lines: p.lines, ...(p.holes.length && !whole ? { holes: p.holes } : {}) })), totalLines = from + (own ? own.totalLines : 0);
  const { dev, ino, size } = own ? own.fid : fs.statSync(fp), fid = { dev, ino: `${ino}+${from}`, size };   // THE MARK IS OF ALL ITS FILES: a file before it that comes or goes, or that can no longer be unpacked here, is another count of lines, so another mark («file-moved») — never one line number for two lines
  if (own && !own.whole) return { ...own, headEndLine: 0, tailStartLine: start, totalLines, gapRecords: start, fid, parts: said };
  if (start === 0 && !opts.always) return null;
  return { headEndLine: 0, tailStartLine: start, totalLines, gapRecords: start, ceiling: 'current', ...(start === 0 ? { whole: true } : {}), fid, parts: said };
}

function jsonlGapInfo(fp, ceil = null, { always = false, tail, tailIno, pieces = null, runs = true, told = null } = {}) {   // E7 step one (主开发 r9141): `always`: an answer for EVERY file
  if (pieces) return piecedGapInfo(fp, pieces, { always, tail, tailIno, runs });
  const fp0 = fp;
  fp = plainJsonlPath(fp);
  const stat = fs.statSync(fp);
  const T = boundFor(fp0, { tail, tailIno }, stat);   // E8 (b): the bound the resident was read under — its whole rule and its unstamped tail start
  // E1 (主开发 r7068 / r7081): THE STAMP — the resident start the load stamped (the file's identity + the byte of its first kept
  // line) is the ceiling of every older read, so a conversation that grew while open is never offered a line the hub holds. A file
  // that is not the stamp's (an adopted fork, a replaced file) gets the release's ceiling at the CURRENT size, and says so.
  const stamped = !!(ceil && Number.isFinite(ceil.byte) && ceil.byte >= 0 && ceil.ino === stat.ino && ceil.byte <= stat.size);
  const whole = stat.size <= JSONL_HEAD_BYTES + T && !(stamped && ceil.byte > 0);   // the file is wholly resident: no gap
  if (whole && !always) return null;
  const { offsets, totalLines, size } = getJsonlLineIndex(fp);
  const fid = { dev: stat.dev, ino: stat.ino, size: stat.size };   // E7 step two (主开发 r9479 (1)): the file read — the hub's service makes its MARK of it and never passes these on (`size`: how long a walk of it takes, src/transcript-service.js rangeCardsOf)
  const lineAt = (byte) => { let lo = 0, hi = totalLines; while (lo < hi) { const mid = (lo + hi) >> 1; if (offsets[mid] < byte) lo = mid + 1; else hi = mid; } return lo; };
  // row B-54e3: the lines the asking window's list was read from (src/history-seam.js loadOf) · `told` = { line, byte } of what is known of this file (src/server/read-once-file.js): does that line begin there
  // `still`? A file only grows; one written anew under its own number does not begin its lines where they were. The service keeps both to itself
  const linesOf = ({ from, to }) => [lineAt(from), lineAt(to)], held = { ...(stamped && ceil.load ? { held: linesOf(ceil.load) } : {}), ...(told ? { still: (told.line < totalLines ? offsets[told.line] : told.line === totalLines ? size : -1) === told.byte } : {}) };
  if (whole) return { headEndLine: 0, tailStartLine: 0, totalLines, gapRecords: 0, ceiling: stamped ? 'stamp' : 'current', whole: true, fid, ...held };   // E7: the resident is the whole file — its first line is line 0
  const tailStartByte = stat.size - T;
  // first line whose start is within the head budget is excluded once offset > head
  let headEndLine = 0;
  while (headEndLine < totalLines && offsets[headEndLine] < JSONL_HEAD_BYTES) headEndLine++;
  let tailStartLine = headEndLine;
  // E1: the tail keeps lines starting STRICTLY after `size − TAIL` (jsonlTailLower) — a line starting exactly there was in neither
  // the tail nor any slab; the stamp's line is the first at or after its byte (the resident's first kept line)
  if (stamped) { tailStartLine = 0; while (tailStartLine < totalLines && offsets[tailStartLine] < ceil.byte) tailStartLine++; }
  else while (tailStartLine < totalLines && offsets[tailStartLine] <= tailStartByte) tailStartLine++;
  let runCut = null;
  if (!stamped) { const snap = _snapUnstamped(fp, stat, offsets, totalLines, tailStartLine, runs); tailStartLine = snap.line; runCut = snap.runCut; }   // r8097: the resident's run rule, on the file
  return { headEndLine: Math.min(headEndLine, tailStartLine), tailStartLine, totalLines, gapRecords: Math.max(0, tailStartLine - Math.min(headEndLine, tailStartLine)), ceiling: stamped ? 'stamp' : 'current', ...(runCut ? { runCut } : {}), fid, ...held };
}

// Full-file user-turn scan for a whole-conversation minimap. Streams the file
// in chunks (no big string), pre-filters to lines containing a user-role marker
// (~2k of 300k lines), JSON-parses only those. Returns turns in TIME coordinates
// (the universal minimap axis) plus each turn's file line (for seek-jumping).
// E3 (主开发 r7082 / r7106): THE TURN FOLD (src/transcript-folds.js) — this scan, kept: the same needle, the same judges on those lines
// alone (each line decoded from its own bytes), extended by the appended bytes (the release rescanned the whole file at any change); a
// new `sent` signature re-judges only the lines that passed the record test before provenance (_claudeUserCand / _codexUserCand); in
// pages under a fold lane's page; a line past the long bound judged once on the release's own road (foldLineJudged)
/** `sent` = VibeSpace's own record of this ONE conversation (B-9a2e — handed as data: the worker never opens the store). */
function scanJsonlUserTurns(fp, backend, sent = null) {
  fp = plainJsonlPath(fp);
  const sig = SP.sigOf(sent), j = _turnScanOf(backend);
  return SP.withRows(Array.isArray(sent) ? sent : [], () => _folds.turns(fp, { ...j, sig, needle: '"role":"user"' }));
}

// B-40f8: THE turn preview (src/assistant-note.js) over THE message the record's
// normalizer makes (lane minimap-person-rows r2, LAW A′: message-manager
// userRecordOf / codex-message-manager userItemOf — the same stamps the attach
// slab's turnMap reads; a peer / the auto-resume continue are cards, never notes)
function _turnOf(line, ts, msg) {
  const p = turnPreviewOf(msg);
  return p ? { line, ts, preview: p.preview, isCompact: !!p.isCompact, ...(p.note ? { note: p.note } : {}), ...(p.other ? { other: p.other } : {}) } : null; // lane minimap-person-rows: `other` = nobody typed it (personRow) — the list folds it
}

// E3: THE RECORD TEST BEFORE PROVENANCE — the turn fold keeps the lines that pass it (a new `sent` signature re-judges those alone)
const _claudeUserCand = (rec) => !!rec && rec.type === 'user' && rec.message?.role === 'user' && !(Array.isArray(rec.message.content) && rec.message.content.some((b) => b.type === 'tool_result')); // a tool result is not a real user turn
const _codexUserCand = (rec) => !!rec && rec.type === 'response_item' && rec.payload?.type === 'message' && rec.payload?.role === 'user';
function _claudeUserTurn(rec, line) {
  if (!_claudeUserCand(rec)) return null;
  const u = userRecordOf(rec); // THE normalizer's stamps (lane minimap-person-rows r2) — provenance before words, never a text test of the scan's own
  if (u.companion || u.nudge) return null; // an isMeta companion line / the safety stop's nudge: the normalizer gives neither a turn of its own
  const ts = rec.timestamp ? Date.parse(rec.timestamp) || 0 : 0;
  const msg = { role: 'user', ts, content: [{ type: 'text', text: u.text }], ...u.stamps, ...(u.synthetic ? { synthetic: true } : {}) };
  if (u.peer) applyPeerOrigin(msg, u.peer.po, u.peer.said); // a peer delivery's name + PATH (a notice or another session) — and a group report's card
  return _turnOf(line, ts, msg);
}

function _codexUserTurn(rec, line) {
  if (!_codexUserCand(rec)) return null;
  const u = userItemOf(rec.payload, { conv: null, at: rec.timestamp ? Date.parse(rec.timestamp) || 0 : 0 }); // THE codex normalizer's message (lane minimap-person-rows r2): the marker OR the rollout copy's frame, the goal's continue, auto-resume
  if (!u) return null;
  const ts = rec.timestamp ? Date.parse(rec.timestamp) || 0 : 0;
  return _turnOf(line, ts, { role: 'user', content: u.content, ...u.stamps });
}

// ── The old way's whole-file search (E5 unit 1, 主开发 r9267 (1) / (2)): TODAY's DEVICE SEARCH ONLY — a paired machine's agent answers
// its `searchFull` op with it (src/transcript-service.js searchFull's local road on that machine); the hub never runs it for a file of
// its own (the page ask: the search op, src/transcript-search.js). It goes with the device's op (E10's block).
// Search the ENTIRE JSONL (including the elided middle of huge files) without
// ever holding it in memory. Chunked Buffer scan with a cheap raw-substring
// pre-filter, then JSON.parse only the candidate lines and match against the
// record's extracted text. Coordinates are {line, ts} — the same axes the
// full-extent minimap uses — so the client can seek-jump to any match.
// Caveat: the raw pre-filter can miss text whose JSON encoding differs from
// the query (embedded quotes/newlines); plain words and CJK are stored
// literally in these files, so real-world queries are unaffected.
function _searchableTextOf(rec, backend) {
  const parts = [];
  const push = (v) => { if (typeof v === 'string' && v) parts.push(v); };
  if (backend === 'codex') {
    const p = rec.payload || {};
    if (Array.isArray(p.content)) for (const b of p.content) push(b?.text);
    push(typeof p.content === 'string' ? p.content : '');
    push(p.arguments); push(p.output); push(p.text);
    if (Array.isArray(p.summary)) for (const b of p.summary) push(b?.text);
  } else {
    const m = rec.message || {};
    if (typeof m.content === 'string') push(m.content);
    else if (Array.isArray(m.content)) {
      for (const b of m.content) {
        if (!b) continue;
        push(b.text); push(b.thinking);
        if (b.type === 'tool_use' && b.input !== undefined) { try { push(JSON.stringify(b.input)); } catch {} }
        if (b.type === 'tool_result') {
          if (typeof b.content === 'string') push(b.content);
          else if (Array.isArray(b.content)) for (const c of b.content) push(c?.text);
        }
      }
    }
  }
  return parts.join(' ');
}

// Build a match object for one raw JSONL line, or null if it doesn't match.
const MATCH_KEY_MAX = 256, MATCH_WORD_MAX = 64;   // r11164 K3: a match's key and role (a message id or a uuid is a few dozen characters)
function _matchJsonlLine(raw, line, backend, q) {
  if (!raw || raw.toLowerCase().indexOf(q) === -1) return null; // cheap pre-filter
  let rec; try { rec = JSON.parse(raw); } catch { return null; }
  const text = _searchableTextOf(rec, backend);
  const idx = text.toLowerCase().indexOf(q);
  if (idx === -1) return null;
  const ts = rec.timestamp ? Date.parse(rec.timestamp) || 0 : 0;
  const said = backend === 'codex'
    ? (rec.payload?.role || rec.payload?.type || rec.type || '')
    : (rec.message?.role || rec.type || '');
  const role = typeof said === 'string' && said.length <= MATCH_WORD_MAX ? said : '';   // r11164 K3: a role is a word — past its bound, none
  const from = Math.max(0, idx - 30);
  const preview = (from > 0 ? '…' : '') + text.slice(from, idx + q.length + 50).replace(/\s+/g, ' ') + (idx + q.length + 50 < text.length ? '…' : '');
  // E1 (主开发 r7068): the record's KEY (the manager's rule: a claude message id first, else a real uuid) — the global landing compares it
  const mid = rec.message && typeof rec.message.id === 'string' && rec.message.id !== '<synthetic>' ? rec.message.id : null;
  // r11164 K3: EACH MATCH's KEY HAS A BOUND — the last part of the answer that could grow with one record: an id past MATCH_KEY_MAX
  // gives the hit NO key (it lands by its line, as a keyless hit does), never a cut id (a cut one could name another record)
  const key = mid ? (mid.length <= MATCH_KEY_MAX ? 'm:' + mid : null) : (typeof rec.uuid === 'string' && rec.uuid && rec.uuid.length <= MATCH_KEY_MAX && !/-0{11,}1?$/.test(rec.uuid) ? 'u:' + rec.uuid : null);
  return { line, ts, role, preview, ...(key ? { key } : {}) };
}

// ROW B-54e3 (主开发 r11142 / r11145, lane lg-rewind): THE OLD WAY's SCAN RIDES THE ONE CARRY (src/line-bound.js: the one number,
// the one carry). A line longer than the line bound — of BYTES — is never decoded, never handed to the pre-filter or the parse and
// never held whole: its bytes are read, counted and let go, and it is SAID once in the answer (`notRead`: its line and its bytes, the
// first NOT_READ_MAX in file order, then `notReadMore`: how many more, a count). The lines under it are matched as before, with the
// same line numbers; a line is decoded whole (a character across two chunks is never cut in two). What the scan holds at once: its
// one chunk and, of an unfinished line, at most the bound (the carry's heldMax); a line across chunks is handed as ONE buffer of at
// most the bound. `opts` (tests only): bound, chunk, and `seen` (the carry's heldMax, given back). The time of the pass on the
// agent's loop is the device op's (E10's block), not this bound's
const NOT_READ_MAX = 32;
function searchJsonlFull(fp, backend, query, maxResults = 500, { bound = lineBound, chunk = LINE_INDEX_CHUNK, seen = null, to = Infinity } = {}) {   // to: the first line not read (B-437e unit 1 B2: an earlier file's, where the history left it)
  const q = String(query || '').toLowerCase();
  if (!q) return { matches: [], truncated: false };
  fp = plainJsonlPath(fp);
  const stat = fs.statSync(fp);
  const fd = fs.openSync(fp, 'r');
  const matches = [], notRead = [];
  let truncated = false, full = false, notReadMore = 0, line = 0;
  const carry = lineCarry({ bound });
  /** one line's fact, in file order → false once the answer is full (a line past the 500th match: truncated, as before) */
  const take = (f) => {
    if (line >= to) { full = true; return false; }
    if (matches.length >= maxResults) { truncated = true; full = true; return false; }
    const at = line++;
    if (f.over) { if (notRead.length < NOT_READ_MAX) notRead.push({ line: at, bytes: f.bytes }); else notReadMore++; return true; }
    const m = _matchJsonlLine(f.line.toString('utf-8').trim(), at, backend, q);
    if (m) matches.push(m);
    return true;
  };
  try {
    const size = Math.max(1, Math.floor(Number(chunk) || LINE_INDEX_CHUNK));
    const buf = Buffer.alloc(size);
    let pos = 0;
    while (pos < stat.size && !full && matches.length < maxResults) {
      const n = readExactSync(fd, buf, 0, size, pos);   // r7700: the counted reader — the walk moves by the count
      if (n <= 0) break;
      for (const f of carry.push(buf.subarray(0, n), pos)) if (!take(f)) break;   // each fact read before the next push (a view of buf)
      pos += n;
    }
    if (matches.length >= maxResults && line < to && (pos < stat.size || carry.tail())) truncated = true;   // r11150 (2): an unfinished last line after the last match is said too («past the first N found»)
    else if (!full && matches.length < maxResults) for (const f of carry.end()) take(f);   // the last line, with no newline after it
  } finally { fs.closeSync(fd); }
  if (seen && typeof seen === 'object') seen.heldMax = carry.heldMax;
  return { matches, truncated, ...(notRead.length ? { notRead, notReadMore } : {}) };
}

// Read raw records for line range [startLine, endLine) by seeking to the
// indexed byte offsets — no full-file read, no string-limit risk.
// `about` = { a, b, from, to, max } (row B-54e3): these lines are of the ones [a, b) about a page [from, to). More than `max` bytes of
// them beside the page's own: null, and nothing is read (a line past the line bound counts for none: it is not read either)
function readJsonlLineRange(fp, startLine, endLine, about = null) {
  fp = plainJsonlPath(fp);
  const { offsets, totalLines, size } = getJsonlLineIndex(fp);
  const s = Math.max(0, Math.min(startLine, totalLines));
  const e = Math.max(s, Math.min(endLine, totalLines));
  if (e <= s) return [];
  const endOf = (k) => (k < totalLines ? offsets[k] : size);
  if (about) {
    let bytes = 0;
    for (let k = Math.max(0, about.a); k < Math.min(about.b, totalLines); k++) { const len = endOf(k + 1) - offsets[k]; if ((k < about.from || k >= about.to) && len <= lineBound) bytes += len; }
    if (bytes > about.max) return null;
  }
  const fd = fs.openSync(fp, 'r');
  try {
    const records = [];
    // the lines [a, b) read at once and parsed, as before
    const run = (a, b) => {
      const startByte = offsets[a], len = endOf(b) - startByte;
      if (b <= a || len <= 0) return;
      const buf = Buffer.alloc(len);
      // 主开发 r7299 (1) (lane lg-store-writes' find, in E1's hunk): A SHORT READ IS NEVER TAKEN FOR THE WHOLE — the release read once and
      // parsed what came back: a transcript cut or rewritten between its line index and this read handed half a slab as the whole. The
      // count is checked; a short one is «not read» (ESHORTREAD — the route answers transcript-unreadable), never a shorter slab
      let n;
      try { n = readWholeSync(fd, buf, 0, len, startByte); } catch (e) { throw e && e.code === 'ESHORTREAD' ? Object.assign(new Error('the transcript changed while its lines were read — read it again'), { code: 'ESHORTREAD' }) : e; }   // r7700 / r7717 / r8702: ONE call of the whole reader (it loops to the ask itself) — a short window is «not read» in the route's code and words
      const text = buf.toString('utf-8', 0, n);
      let li = a;
      for (const line of text.split('\n')) {
        const trimmed = line.trim();
        const curLine = li++;
        if (!trimmed) continue;
        try { const rec = parseCounted(trimmed); rec.__line = curLine; records.push(rec); } catch {}
      }
    };
    // 主开发 r9142 (1): a line past the bound is never read and never parsed — the stand-in takes its place (the walk's own, one id)
    let from = s;
    for (let k = s; k < e; k++) {
      const len = endOf(k + 1) - offsets[k];
      if (len <= lineBound) continue;
      run(from, k);
      const rec = notReadRecord(k, len); rec.__line = k; records.push(rec);
      from = k + 1;
    }
    run(from, e);
    return records;
  } finally { fs.closeSync(fd); }
}


// `fp`: the rollout's path when the caller has ALREADY looked it up (null = it looked and found none) — never walked twice (the
// checkpoint's test-task-scan-loop ⑤ red: the off-loop read's fallback walked ~/.codex/sessions a second time on the main loop)
function parseCodexSessionJsonl(threadId, { why = null, fp: known, cut = null } = {}) {
  const fp = known !== undefined ? known : findCodexSessionJsonlPath(threadId);
  // MISSING ROLLOUT (B-21e4 item 5): serve the thread/read records the store's
  // warmTranscript hook cached (0.153 paginated history with no rollout file on
  // this machine). Lazy require — codex-thread-read never requires this module.
  if (!fp) { try { return require('../codex-thread-read').cachedThreadRecords(threadId) || []; } catch { return []; } }
  _noteParseOnLoop(threadId, fp, why);   // the sync parse of a rollout is ON the caller's loop: on the hub's main thread, said
  const messages = [];
  try {
    // Tail-only: earlier history is seek-loaded on scroll (no seam marker).
    let content;
    // 主开发 r8661 (1): a file that could not be read whole (ESHORTREAD) or at all is «NOT LOADED» with its cause — never an EMPTY
    // history; a file gone meanwhile stays the release's answer (no rollout: nothing to show)
    try { content = readJsonlBounded(fp, { tailOnly: true, cut }); } catch (e) {
      if (e && e.code === 'ENOENT') return messages;
      const z = zstRefusal(e);   // B-574d: a compressed record not unpacked (yet, or for good) — this road only looks, the async one asks the door
      return Object.assign([], { notLoaded: 'transcript_reader_restarting', why: z ? `its compressed record is not shown: ${e.message}` : `the conversation file could not be read whole (${(e && e.message) || e}) — it is read again` }, z && { readerCause: z.readerCause, readerDetail: z.readerDetail, ...(z.stays ? { stays: true, fp } : {}) });
    }
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try { messages.push(JSON.parse(trimmed)); } catch {}
    }
  } catch {}
  return messages;
}

// formatCodexRoleLabel + the thread classification: MOVED to
// discovery-facts.js (2026-09-24, the sub-agent flood) — ONE rule for the
// local listing, the live wrapper_meta, the daemon snapshot and the ssh
// script's SC lines. normalizeCodexSource keeps its old signature (the live
// wrapper_meta hands a bare `source`).
function normalizeCodexSource(source) {
  return classifyCodexThread({ source });
}

// deriveCodexSessionName: MOVED to discovery-facts.js (S3) — ONE naming rule
// for the local listing, the daemon snapshot and the ssh script's NC lines.

function deriveCodexReviewName(target, hint) {
  const type = String(target?.type || '').trim();
  if (!type) return 'Review';

  if (type === 'uncommittedChanges' || type === 'workingTree') {
    return 'Review: Working Tree';
  }
  if (type === 'baseBranch') {
    const branch = String(target.branch || target.baseBranch || target.base_branch || '').trim();
    return branch ? `Review: ${branch}`.slice(0, 120) : 'Review: Base Branch';
  }
  if (type === 'commit') {
    const sha = String(target.sha || target.commit || target.commitSha || '').trim();
    return sha ? `Review: ${sha.slice(0, 12)}` : 'Review: Commit';
  }
  if (type === 'custom') {
    const custom = deriveCodexSessionName(hint || target.instructions || '');
    return custom ? `Review: ${custom}`.slice(0, 120) : 'Review: Custom';
  }

  const fallback = deriveCodexSessionName(hint || target.instructions || '');
  return fallback ? `Review: ${fallback}`.slice(0, 120) : 'Review';
}

// deriveCodexAgentName: MOVED to discovery-facts.js with the classifier.

// mtime-keyed cache: listCodexThreads runs extractCodexThreadMeta on EVERY
// thread JSONL per /api/sessions poll (and per user-state normalization) —
// uncached this re-read+re-parsed the entire ~/.codex/sessions tree each time.
// Mirrors the Claude side's _sessionMetaCache.
const _threadMetaCache = new Map(); // filePath -> { mtimeMs, meta }
const THREAD_META_HEAD_BYTES = 262144; // session_meta + first user msg live at the head

// A thread that cannot be read VANISHES from the session list (no threadId ⇒
// no card) — the loudest symptom with the quietest cause, so every failed
// extraction says so VERBATIM once per file per 10 minutes (the discovery poll
// is 5s: unthrottled this would be a log firehose). The compressed-head cap
// bug lived behind a bare `catch {}` here for exactly this reason.
const _extractFailLogged = new Map(); // filePath -> lastLoggedAt
function _noteExtractFailure(filePath, e) {
  const now = Date.now();
  if (now - (_extractFailLogged.get(filePath) || 0) < 600000) return;
  _extractFailLogged.set(filePath, now);
  if (_extractFailLogged.size > 500) _extractFailLogged.delete(_extractFailLogged.keys().next().value);
  console.warn(`[codex] thread meta unreadable, thread hidden until it reads: ${filePath}: ${e?.code || ''} ${e?.message || e}`.trim());
}

/** the size of a file whose head was read, as that read's own look at it said (no disk read here); 0 = its head was not read */
const codexHeadSize = (fp) => (_threadMetaCache.get(fp) || {}).size || 0;
function extractCodexThreadMeta(filePath) {
  let cachedStat = null;
  try {
    cachedStat = fs.statSync(filePath);
    const hit = _threadMetaCache.get(filePath);
    if (hit && hit.mtimeMs === cachedStat.mtimeMs && !(hit.meta.begun && hit.size !== cachedStat.size)) { hit.size = cachedStat.size; return hit.meta; }   // begun: the rest of its first record may come within the same tick of the file's clock
  } catch {}
  let threadId = '';
  let cwd = '';
  let name = '';
  let updatedAt = 0;
  let source = null;
  let sourceMeta = normalizeCodexSource(null);
  let forkedFromId = null;
  let forkedFromChain = null;
  // 0.153 fork boundary (SessionMeta in codex-rs protocol.rs, verified against
  // the 0.153.4 generated bindings): `forked_from_ordinal_exclusive` (PARENT-
  // numbered, exclusive) or `history_base {thread_id, end_ordinal_exclusive}`
  // (a paginated 'Referenced' fork — the child rollout carries NO copy of the
  // parent's records, its history IS the parent's prefix below that ordinal).
  // `subagent_history_start_ordinal` is CHILD-numbered: a sub-agent rollout
  // copies its inherited context in below it. Read from the thread's OWN
  // session_meta only (a copied ancestor meta describes another boundary).
  let forkedFromOrdinal = null;
  // B-437e unit 1 B1: history_base AS IT STANDS, whatever it names — a conversation taken back in Codex's own terminal (0.177.3) goes on
  // in a new file whose base is the FILE the turn lies in ({thread_id: that file's OWN id, end_ordinal_exclusive, end_byte_offset}),
  // and a fork of such a conversation names a file too. Two ids in the name and no base = its first turn was taken back: nothing before.
  let historyBase = null;
  let ownHistoryStartOrdinal = null;
  let historyMode = null;
  let sessionAgentRole = '';
  let sessionAgentNickname = '';
  let sessionAgentPath = '';
  let startedAt = 0;
  let reviewDetected = false;
  let reviewTarget = null;
  let reviewHint = '';
  let firstUserName = '';
  let scannedRecords = 0;
  let extractFailed = null;
  try {
    const stat = cachedStat || fs.statSync(filePath);
    updatedAt = stat.mtimeMs || 0;
    // Head read only — all meta-bearing records are at the start; reading
    // multi-MB session files whole just to break at record 200 wasted IO.
    // readHeadText (discovery-facts) handles a zstd rollout with a bounded
    // COMPRESSED prefix — the daemon snapshot reads heads the same way.
    const head = readHeadText(filePath, THREAD_META_HEAD_BYTES);
    for (const line of head.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      scannedRecords++;
      let msg = null;
      try { msg = JSON.parse(trimmed); } catch { continue; }

      if (msg.type === 'session_meta') {
        if (!threadId) threadId = msg.payload?.id || '';
        cwd = msg.payload?.cwd || cwd;
        const explicitName = deriveCodexSessionName(
          msg.payload?.session_name
          || msg.payload?.sessionName
          || msg.payload?.name
          || msg.payload?.threadName
          || '',
        );
        if (explicitName) name = explicitName;
        if (Array.isArray(msg.payload?.forked_from)) forkedFromChain = msg.payload.forked_from;
        if ((msg.payload?.id || '') === threadId) {
          const p = msg.payload || {};
          const ord = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
          // forked_from_id from the thread's OWN meta only, like the boundary
          // below: a sub-agent rollout copies its PARENT's session_meta at
          // line 1 (29/79 local rollouts), whose forked_from_id names the
          // GRANDPARENT — "last wins" paired the child's own boundary ordinal
          // with the grandparent's id, so a merged fork read cut the wrong
          // file (round-3 fixture: two real rollouts, byte copies).
          if (!forkedFromId && p.forked_from_id) forkedFromId = p.forked_from_id;
          if (forkedFromOrdinal === null) {
            forkedFromOrdinal = ord(p.forked_from_ordinal_exclusive);
            const hb = p.history_base && typeof p.history_base === 'object' ? p.history_base : null;
            if (forkedFromOrdinal === null && hb && p.forked_from_id && hb.thread_id === p.forked_from_id) forkedFromOrdinal = ord(hb.end_ordinal_exclusive);
            if (!historyBase && hb && typeof hb.thread_id === 'string' && hb.thread_id) historyBase = { fileId: isCodexId(hb.thread_id) ? hb.thread_id : null, untilOrdinal: ord(hb.end_ordinal_exclusive), endOffset: ord(hb.end_byte_offset) };   // no id in its form: a file is named and none is looked for («not here», never «nothing before it»)
          }
          if (ownHistoryStartOrdinal === null) ownHistoryStartOrdinal = ord(p.subagent_history_start_ordinal);
          if (!historyMode && typeof p.history_mode === 'string') historyMode = p.history_mode;
        }
        // The FIRST session_meta is the thread's own (threadId is taken from
        // it above) — classify from the WHOLE payload, not just `source`:
        // 0.153 v2 children also say `thread_source: "subagent"` at the top
        // level (classifyCodexThread, the one rule; 2026-09-24).
        if (!source && (msg.payload?.id || '') === threadId) {
          source = msg.payload?.source || null;
          sourceMeta = classifyCodexThread(msg.payload || {});
        }
        sessionAgentRole = msg.payload?.agent_role || msg.payload?.agentRole || sessionAgentRole;
        sessionAgentNickname = msg.payload?.agent_nickname || msg.payload?.agentNickname || sessionAgentNickname;
        // B-7473: the thread's own agent path + creation time (the sub-agent
        // roster the /api/subagents fallback answers with). Own meta only —
        // the inherited PARENT copy at ordinal 1 must not overwrite it.
        if ((msg.payload?.id || '') === threadId) {
          if (!sessionAgentPath) sessionAgentPath = msg.payload?.agent_path || msg.payload?.agentPath || '';
          if (!startedAt) startedAt = Date.parse(msg.payload?.timestamp || '') || 0;
        }
        continue;
      }

      if (msg.type === 'event_msg') {
        const eventType = msg.payload?.type || '';
        if (eventType === 'entered_review_mode') {
          reviewDetected = true;
          reviewTarget = msg.payload?.target || reviewTarget;
          reviewHint = msg.payload?.user_facing_hint || reviewHint;
        }
        if (eventType === 'review_started' && !reviewTarget) {
          reviewTarget = msg.payload?.target || reviewTarget;
        }
      }

      if (msg.type === 'response_item' && msg.payload?.type === 'enteredReviewMode') {
        reviewDetected = true;
        reviewTarget = msg.payload?.target || reviewTarget;
        reviewHint = msg.payload?.userFacingHint || msg.payload?.user_facing_hint || reviewHint;
      }

      if (!firstUserName && msg.type === 'response_item' && msg.payload?.type === 'message' && msg.payload?.role === 'user') {
        const content = msg.payload?.content || [];
        const firstText = content
          .filter((item) => item.type === 'input_text')
          .map((item) => item.text || '')
          .find((text) => deriveCodexSessionName(text)) || '';
        const nextName = deriveCodexSessionName(firstText);
        if (nextName) firstUserName = nextName;
      }

      if (scannedRecords >= 200 && threadId && cwd && (firstUserName || reviewDetected || sourceMeta.agentKind !== 'primary')) {
        break;
      }
    }
  } catch (e) { extractFailed = e || new Error('not read'); _noteExtractFailure(filePath, e); }

  if (!sourceMeta.agentRole && sessionAgentRole) sourceMeta.agentRole = sessionAgentRole;
  if (!sourceMeta.agentNickname && sessionAgentNickname) sourceMeta.agentNickname = sessionAgentNickname;
  if (!sourceMeta.parentThreadId && forkedFromId && sourceMeta.agentKind !== 'primary') {
    sourceMeta.parentThreadId = forkedFromId;
  }

  if (reviewDetected || sourceMeta.agentKind === 'review') {
    sourceMeta = {
      ...sourceMeta,
      sourceKind: 'review',
      agentKind: 'review',
      parentThreadId: sourceMeta.parentThreadId || forkedFromId || null,
    };
    name = deriveCodexReviewName(reviewTarget, reviewHint || firstUserName);
  } else if (sourceMeta.agentKind === 'subagent') {
    name = deriveCodexAgentName(sourceMeta.agentKind, sourceMeta.agentRole, sourceMeta.agentNickname) || firstUserName;
  } else if (!name) {
    name = firstUserName || deriveCodexAgentName(sourceMeta.agentKind, sourceMeta.agentRole, sourceMeta.agentNickname);
  }

  const meta = {
    threadId,
    cwd,
    name,
    updatedAt,
    source,
    sourceKind: sourceMeta.sourceKind,
    agentKind: sourceMeta.agentKind,
    agentRole: sourceMeta.agentRole,
    agentNickname: sourceMeta.agentNickname,
    agentPath: sourceMeta.agentPath || sessionAgentPath || '',  // '/root/water_research' (B-7473 sub-agent roster)
    depth: Number.isInteger(sourceMeta.depth) ? sourceMeta.depth : null,
    startedAt: startedAt || 0,
    parentThreadId: sourceMeta.parentThreadId,
    forkedFrom: forkedFromChain || [],
    forkedFromId: forkedFromId || null,   // codex's own fork parent (thread/fork or a sub-agent spawn)
    forkedFromOrdinal,                    // PARENT-numbered exclusive boundary (0.153 paginated forks), else null
    historyBase,                          // B-437e: { fileId, untilOrdinal, endOffset } — the file this one goes on from (a fork, a take-back), else null
    ownHistoryStartOrdinal,               // CHILD-numbered: a sub-agent's own history starts here (inherited context below)
    historyMode,                          // 'legacy' | 'paginated' (0.153), else null
    ...(extractFailed ? { failed: extractFailed } : {}),   // the head was NOT READ: what is empty above is not known, never «none» (codexEarlierFiles)
    ...(!threadId && !extractFailed && !filePath.endsWith('.zst') && cachedStat && cachedStat.size < THREAD_META_HEAD_BYTES ? { begun: true } : {}),   // a file just begun: its first record is not whole yet (one longer than the part read here never comes)
  };
  // NEVER cache a failed extraction: a transient IO error (EMFILE under fd
  // pressure, mid-write race) would otherwise be cached keyed by the file's
  // current mtime — and if the session never writes again (terminated), the
  // empty threadId is cached FOREVER and the thread silently vanishes from
  // discovery until a server restart.
  if (cachedStat && !extractFailed) {
    _threadMetaCache.set(filePath, { mtimeMs: cachedStat.mtimeMs, size: cachedStat.size, meta });
    // Bounded: evict oldest entries past 2000 files
    if (_threadMetaCache.size > 2000) {
      const firstKey = _threadMetaCache.keys().next().value;
      _threadMetaCache.delete(firstKey);
    }
  }
  return meta;
}

class CodexAdapter extends BackendAdapter {
  constructor(config = {}) {
    super();
    this.config = config;
  }

  /** Row B-73e4: did this machine's own check of Codex's sandbox fail (src/server/cli-env.js)? The page says it where a person picks the mode */
  sandboxMissing() { return this.config.codexSandboxSupported === false; }
  /** WHAT A START WITH THIS MODE REALLY RUNS AS HERE, for whoever judges a mode before it is started (an automation key's limits, src/server/automation-engine.js) → null (as it was
   *  picked) | { mode, why }. The check is waited for while it runs (at a hub's start, twenty-one seconds at most), so the start that follows reads the same answer */
  async permissionReally(mode, { terminal = false, elsewhere = false } = {}) {
    if (elsewhere) return null;   // a paired machine: the check is not of it, and its start is handed what was picked
    await this.config.codexSandboxAsked;
    const asked = codexModeOf(mode), { as } = codexHandedOver(asked, { fence: !this.sandboxMissing(), terminal });
    if (as === asked) return null;
    return { mode: as, why: terminal ? `Codex's sandbox does not work on this machine, and a terminal runs there without it: most commands and file changes are not asked about, whatever mode is named, as under ${as}`
      : `Codex's sandbox does not work on this machine, and a chat named ${asked} starts as ${as} there` };
  }

  /**
   * Build session args for Codex terminal/chat modes.
   */
  buildSessionArgs(options) {
    const { cwd, model, effort, permissionMode, resumeId, fork = false, extraArgs = [], mode = 'terminal', initialPrompt = '' } = options;
    const resolvedPermission = withCodexToolPick(resolveCodexPermissionMode(permissionMode, {
      sandboxSupported: options.remote === true || !this.sandboxMissing(),   // the check is of THIS machine: a paired one's sandbox is assumed to work (row B-73e4 (c), 主开发 r16492)
    }), toolAllowlistArgs({ backend: 'codex', pick: options.tools }));
    // B-e670 (主开发 r15151): the row codex.contextWindow — off by default, and a value that is unset, unread or refused passes
    // NOTHING. The number is a BARE TOML integer (pushCodexConfigOverride quotes: a string is not this key's type), and it stands
    // BEFORE the person's own extra arguments: codex applies its -c overrides in order, so a window typed there wins.
    // 主开发 r15169: a third-party provider's conversation gets no window.
    // 主开发 r15180: THE ACCOUNT'S OWN ITEMS (`accountArgs`: a provider's -c table) STAND FIRST AFTER THE SUBCOMMAND, never ahead of it: a
    // codex older than 0.164.0 drops every -c ahead of the subcommand once one stands after it, and the program would start without the
    // provider's address, key name and model ⇒ docs/kb-file-structure.md «A PROVIDER'S OWN ITEMS STAND FIRST AFTER THE SUBCOMMAND»
    const windowTokens = options.accountKind === 'provider' ? null : codexWindowTokens(options.settings && options.settings.contextWindow);
    const windowArgs = windowTokens === null ? [] : ['-c', `model_context_window=${windowTokens}`];
    const accountArgs = Array.isArray(options.accountArgs) ? options.accountArgs : [];

    if (mode === 'chat') {
      return {
        cmd: this.config.codexCmd || 'codex',
        args: ['app-server', ...accountArgs, ...windowArgs, ...extraArgs],
        wrapper: this.config.chatWrapper,
        cwd: cwd || os.homedir(),
        mode,
        env: {
          CODEX_WEBUI_MODEL: model || '',
          CODEX_WEBUI_EFFORT: effort || '',
          CODEX_WEBUI_RESUME_ID: resumeId || '',
          CODEX_WEBUI_RESUME_FILE: (resumeId && knownCodexRolloutPath(resumeId)) || '',   // r12881: the history file this hub knows (the wrapper says its size while it loads)
          CODEX_WEBUI_FORK: fork ? '1' : '',
          CODEX_WEBUI_PERMISSION_MODE: resolvedPermission.permissionMode,
          CODEX_WEBUI_REQUESTED_PERMISSION_MODE: resolvedPermission.requestedPermissionMode || '',
          CODEX_WEBUI_PERMISSION_FALLBACK: resolvedPermission.degradedReason || '',
          CODEX_WEBUI_APPROVAL_POLICY: resolvedPermission.approvalPolicy,
          CODEX_WEBUI_SANDBOX: resolvedPermission.sandbox,
          CODEX_WEBUI_TOOLS_PICK: resolvedPermission.toolPick ? JSON.stringify(resolvedPermission.toolPick) : '', // the wrapper's withToolsPick
          CODEX_WEBUI_CWD: cwd || os.homedir(),
          CODEX_WEBUI_SESSION_NAME: options.sessionName || '',
          // RESPONSE STYLE (2.369.58): the per-session `outputStyle` slot,
          // spelled in codex's own vocabulary (Personality: none | friendly |
          // pragmatic). '' = the user chose nothing ⇒ the wrapper omits the
          // key entirely and ~/.codex/config.toml decides. An out-of-enum
          // value never reaches the app-server.
          CODEX_WEBUI_PERSONALITY: capsOf('codex').responseStyle.values.includes(options.outputStyle || '') ? options.outputStyle : '', // codex's enum is CLOSED — an unknown value is dropped, never forwarded
          ...(options.asItRuns ? { CODEX_WEBUI_AS_IT_RUNS: '1', ...Object.fromEntries(['MODEL', 'EFFORT', 'PERSONALITY', 'PERMISSION_MODE', 'REQUESTED_PERMISSION_MODE', 'PERMISSION_FALLBACK', 'APPROVAL_POLICY', 'SANDBOX', 'TOOLS_PICK'].map((k) => [`CODEX_WEBUI_${k}`, ''])) } : {}),   // B-a69b: back into a run that stands there: nothing of ours is put on it, nor told as its own, an instance's default neither
        },
        permission: resolvedPermission,
      };
    }

    const commonArgs = [...accountArgs];
    if (model) commonArgs.push('--model', model);
    pushCodexConfigOverride(commonArgs, 'model_reasoning_effort', effort);
    if (resolvedPermission.approvalPolicy) commonArgs.push('--ask-for-approval', resolvedPermission.approvalPolicy);
    if (resolvedPermission.sandbox) commonArgs.push('--sandbox', resolvedPermission.sandbox);
    // Terminal twin of the chat wrapper's networkAccess (2.369.17): the
    // vibespace-* tools on PATH POST to loopback, which codex's sandbox
    // blocks by default. Filesystem policy stays workspace-write.
    if (resolvedPermission.sandbox !== 'danger-full-access' && codexNetworkOf(resolvedPermission.sandbox, { terminal: true })) commonArgs.push('-c', 'sandbox_workspace_write.network_access=true'); // bare TOML boolean — the quoted form is a string
    commonArgs.push(...windowArgs);

    // (the id stands before the person's own words: Codex reads the first word that is no flag as the conversation, and one typed there is what it is to do next)
    const args = [...(resumeId ? ['resume', ...commonArgs, resumeId] : commonArgs), ...extraArgs];

    if (initialPrompt) args.push(initialPrompt);

    return {
      cmd: this.config.codexCmd || 'codex',
      args,
      wrapper: this.config.ptyWrapper,
      cwd: cwd || os.homedir(),
      mode,
      permission: resolvedPermission,
    };
  }

  /** row B-eccc: THE ONE CONVERSATION A PERSON'S OWN TYPED ARGUMENTS BRING BACK (`resume <id>`, a word of Codex's own terminal; a chat is no such line; flags may stand before the word and between the two): the create takes such a start as the Resume it is → { id, args: the others } or null: none, or not by its id
   *  (`--last`, a list to pick from), or another word of Codex's before it (`exec resume`), which this start is not */
  typedResume(extraArgs, { terminal = false } = {}) {
    const all = (Array.isArray(extraArgs) ? extraArgs : []).map(String), sep = all.indexOf('--'), w = sep < 0 ? all : all.slice(0, sep), flags = (l) => l.every((x, k) => x.startsWith('-') || (k > 0 && l[k - 1].startsWith('-') && !['exec', 'e'].includes(x)));   // (a word behind a flag may be its value)
    const isId = (x) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x), at = w.indexOf('resume'), near = at < 0 ? -1 : w.findIndex((x, k) => k > at && isId(x)), past = at >= 0 && near < 0 && sep >= 0 && isId(all[sep + 1] || ''), to = past ? sep + 1 : near, between = to < 0 ? [] : w.slice(at + 1, to);
    const rest = past ? (all.length > to + 1 ? ['--', ...all.slice(to + 1)] : []) : [...w.slice(to + 1), ...all.slice(w.length)];   // (behind the program's own separator no word is a flag: the first one, where `resume` has none yet, is its id, and what follows is text)
    return terminal && to > 0 && flags(w.slice(0, at)) && flags(between) && !between.includes('--last') ? { id: all[to].toLowerCase(), args: [...w.slice(0, at), ...between, ...rest] } : null;
  }

  // ── Protocol formatting (called by ws-handler) ──

  formatChatInput(text, msgId, { origin } = {}) {
    const stdinPayload = JSON.stringify({ type: 'chat-input', text, msgId, ...(origin ? { origin } : {}) });   // `origin`: another conversation's dispatch typed it; the wrapper never gives its words back to the person (B-437e unit 3b)
    const userMsg = CodexAdapter._buildUserPreview(text, msgId);
    return { stdinPayload, userMsg };
  }

  formatInterrupt() {
    return JSON.stringify({ type: 'interrupt' });
  }

  postInterrupt() {} // no SIGINT fallback needed

  formatPermissionResponse(data) {
    // requestUserInput answers arrive from the unified AskUserQuestion UI as
    // toolInput.answers (same shape as Claude); the wrapper expects them in
    // responseData.{decision,answers} — translate here so running wrappers
    // (which persist inside dtach across server restarts) need no change.
    let responseData = data.responseData || null;
    if (!responseData && data.toolInput?.answers) {
      responseData = {
        decision: data.approved ? 'accept' : (data.abort ? 'cancel' : 'decline'),
        answers: data.toolInput.answers,
      };
    }
    return JSON.stringify({
      type: 'permission-response',
      requestId: data.requestId,
      approved: !!data.approved,
      alwaysAllow: Array.isArray(data.permissionUpdates) && data.permissionUpdates.length > 0,
      abort: !!data.abort,
      responseData,
    });
  }

  formatSetPermissionMode(mode) {
    return JSON.stringify({ type: 'set-permission-mode', mode });
  }

  // Mid-session model switch: the wrapper stores it in meta.model, which is
  // passed on every turn/start — takes effect from the next turn.
  formatSetModel(model) {
    return JSON.stringify({ type: 'set-model', model });
  }

  // Mid-session RESPONSE STYLE switch — LIVE, unlike claude's spawn-only
  // outputStyle: the wrapper turns this into `thread/settings/update
  // {threadId, personality}` on the SAME thread (0.153.4 schema). '' clears the
  // thread override and hands the choice back to ~/.codex/config.toml.
  formatSetResponseStyle(style) {
    return JSON.stringify({ type: 'set-response-style', style: style || '' });
  }

  // READ-ONLY permission-rule read (owner ruling 10): the wrapper answers with
  // `config/read {cwd, includeLayers:true}` — layers + origins, i.e. "which
  // layer won this key". It asks the SESSION's own app-server on purpose: a
  // fresh child cannot see the `sessionFlags` layer (`-c` overrides this
  // session was spawned with), so it would answer about a different session.
  // No write verb exists here and none is planned (config/value/write's
  // optimistic concurrency makes a careless write data loss).
  formatReadPermissionRules({ requestId = '' } = {}) {
    return JSON.stringify({ type: 'read-permission-rules', requestId: String(requestId || '') });
  }

  // Mid-session effort switch: wrapper stores it and passes it on the next
  // turn/start (effort is a per-turn param, like model).
  formatSetEffort(effort) {
    return JSON.stringify({ type: 'set-effort', effort });
  }

  // QUEUE OPS — every verb in codex's `inputModes.queueVerbs` row has a branch
  // here (a declared verb with no construction branch is a RED test). The
  // wrapper owns the queue THROUGH the app-server (thread/queue/list is the
  // truth) and executes the op:
  //   'steer'     turn/steer into the RUNNING turn, then thread/queue/delete
  //               the copy (measured: a steer does NOT dequeue)
  //   'remove'    thread/queue/delete
  //   'steer-all' the same, per item, in queue order (measured: several steers
  //               in one turn are accepted)
  //   'reorder'   RELATIVE here (`afterId`, null = to the front); the wrapper
  //               re-lists and computes the app-server's absolute full-order
  //               array. This layer must NOT speak in absolute orders: a full
  //               order composed against a stale render deletes whatever a
  //               peer queued in between (design-harness-features §2.1).
  //   'edit'      the new TEXT only; the wrapper rebuilds the full `input`,
  //               preserving attachments by exclusion.
  //   'run-now'   ONE item, and the id is MANDATORY — thread/queue/start with
  //               no id means "drain the whole queue", so a lost id must
  //               become an error here, never a silent run-all.
  //   'run-all'   the deliberate, separate drain verb.
  formatQueueOp({ op, id, afterId, text } = {}) {
    if (!QUEUE_VERBS.includes(op)) throw new Error(`unknown queue op "${op}"`);
    if (op === 'steer-all' || op === 'run-all') return JSON.stringify({ type: 'queue-op', op, id: null });
    if (!id) throw new Error(`queue op "${op}" needs an item id`);
    if (op === 'reorder') {
      // `afterId: null` is a POSITION (the front), not a missing argument —
      // an absent key would be an ambiguity the wrapper cannot resolve.
      if (afterId === undefined) throw new Error('queue op "reorder" needs an anchor (afterId, or null for the front of the queue)');
      const anchor = afterId === null ? null : String(afterId);
      if (anchor === id) throw new Error('queue op "reorder" cannot anchor an item to itself');
      return JSON.stringify({ type: 'queue-op', op, id, afterId: anchor });
    }
    if (op === 'edit') {
      if (typeof text !== 'string' || !text.trim()) throw new Error('queue op "edit" needs the new message text');
      return JSON.stringify({ type: 'queue-op', op, id, text });
    }
    return JSON.stringify({ type: 'queue-op', op, id });
  }

  /** B-437e unit 3: the frame that takes the conversation back to before a turn — under OUR request id, which the wrapper's record of the
   *  ask and of its answer carry (data/bin/codex-chat-wrapper.js takeRevertFrame) → { line, requestId } */
  static rewindRequest(plan, { id = null } = {}) {
    const beforeTurnId = plan && plan.targetId;
    if (typeof beforeTurnId !== 'string' || !beforeTurnId) throw new Error('rewind: no turn id');
    const { REWIND_REQUEST_PREFIX } = require('../rewind-cut.js');
    const requestId = REWIND_REQUEST_PREFIX + (typeof id === 'string' && /^[\w-]{4,40}$/.test(id) ? id : Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
    return { requestId, line: JSON.stringify({ type: 'rewind-thread', requestId, beforeTurnId }) };
  }

  // RE-STATE THE QUEUE (2026-09-09). Not a queue OP — it changes nothing and
  // carries no item: it asks the wrapper to publish `meta.queue` again with
  // `force`, because `publishQueue` dedups on its own fingerprint and a server
  // that lost the last publication to the stdout ring cannot be told "still
  // empty" any other way. No id, no text, so no size gate is possible or
  // needed.
  formatQueueResync() {
    return JSON.stringify({ type: 'queue-resync' });
  }

  /** Build a preview user message for buffer before JSONL arrives.
   *  ITS CONTENT MUST BE SPELLED EXACTLY AS THE WRAPPER SPELLS ITS OWN COPY
   *  (round 3, 2026-09-07): both carry the same `webui_msg_id`, so the merge
   *  keeps whichever lands FIRST — this one — and the ours↔codex twin claim is
   *  then made under THIS record's content key. Codex persists what
   *  `encodeUserInput` sent, i.e. the TEXT first and attachments after it
   *  (measured: 0 of 5489 user records in the local rollout corpus begin with
   *  an `input_image`), so an attachments-first preview meant every message
   *  with an image rendered twice after a reload no matter what the wrapper
   *  wrote. test-codex-p2-wrapper ⑦ compares the two producers byte for byte. */
  static _buildUserPreview(rawText, msgId) {
    let text = typeof rawText === 'string' ? rawText : '';
    const attachments = [];
    try {
      const parsed = JSON.parse(text);
      if (parsed?.type === 'user' && parsed.message) {
        text = '';
        for (const block of parsed.message.content || []) {
          if (block.type === 'text' && block.text) text = block.text;
          if (block.type === 'image' && block.source?.data) {
            attachments.push({ type: 'input_image', image_url: `data:${block.source.media_type || 'image/png'};base64,${block.source.data}` });
          }
        }
      }
    } catch {}
    const content = [
      ...(text ? [{ type: 'input_text', text }] : []),
      ...attachments.map(a => ({ type: 'input_image', image_url: a.image_url })),
    ];
    if (!content.length) return null;
    return { timestamp: new Date().toISOString(), type: 'response_item', _fromWebui: true, payload: { type: 'message', role: 'user', webui_msg_id: msgId || '', content } };
  }
}

// transcriptPool: the pool itself (test-codex-attach-off-loop ⑤ reads its routing)
module.exports = { codexTranscriptIndex, transcriptPool: _transcriptPoolGet, knownCodexRolloutPath,
  pagedReadStats, codexParsesOnLoop, _setHistoryHeapMbForTest, _setWholePagesForTest, WHOLE_MAX_BYTES, WHOLE_MAX_RECORDS, codexHistoryMergedPagedAsync, mergedReadStats, unpackForRead, // B-f3f9
  _setTranscriptPoolForTest, // row B-422c's legs
  _partTurnForTest: () => _partTurn,   // what the part reads' queue holds: nothing
  _lookForTest: ({ ms } = {}) => { if (ms !== undefined) lookMs = ms || LOOK_MS; return { held: _lookHeld, bound: lookMs }; },   // B-54e3 unit 4: the look's bound handed small (null restores), the files held
  transcriptConvert, transcriptConvertAsync, convertCounted, transcriptSearch, transcriptSearchAsync, // E5 unit 1 (lane bl-chat-c): the search op, inert
  _passesForTest: (budget, every) => { if (budget !== undefined) passBudget = budget === null ? PASS_BUDGET : budget; if (every !== undefined) passEvery = every || null; return PASSES; }, _overForTest: () => OVER, _keptForTest: () => ({ KEPT_OUT, KEPT_HELD, KEPT_AT, KEEP_GAP_MS }), _walksForTest: () => WALKS.n, LINE_BOUND, _setLineBoundForTest: (n) => { lineBound = n == null ? LINE_BOUND : n; }, _parsesForTest: () => PARSES,
  transcriptFolds, transcriptFoldsAsync, foldLineJudged, pagedOp, _foldsForTest: () => _folds, _setPageForTest, // E3 (lane lg-store-writes, 主开发 r7106): the folds
  readJsonlTailSliced, readCodexRolloutSliced, slicedRoadFor, readerRefusedAnswer, readerCauseOf, readerCauseFor, fileStorageHung, fileRefused, poolRefusing, poolGone, storageRetryDue, storageRetryClaim, nextReadAt, slicedState, _setSlicedForTest, // row B-422c unit 2: the histories' sliced road
  jsonlGapInfoAsync, readJsonlLineRangeAsync, scanJsonlUserTurnsAsync, readJsonlBoundedParsedAsync, readJsonlBoundedParsedPagedAsync, readJsonlTailAsync, tailFactsAsync, probeTranscriptAsync, transcriptWorkerCall, transcriptReadsInPlace, codexRolloutPlaces, noteCodexPlace,
  plainJsonlPath, fileIsZst, ZST_MAX_PLAIN, deriveCodexSessionName, CODEX_ROLLOUT_RE, lastCodexTurnContextAsync, codexThreadOwnFolderAsync,
  CODEX_SESSIONS_DIR,
  CodexAdapter,
  findCodexSessionJsonlPath, findCodexSessionJsonlPathAsync, codexRolloutLookup, codexRolloutLookupAsync, warmCodexRolloutIndex, refreshCodexRolloutIndex, rolloutIndexEpoch, rolloutIndexUnreadable, rolloutIndexStats, noteCodexRollout, noteCodexTakenBack, noteCodexNotFetched, codexNotFetched, codexFileLookup, codexFileLookupAsync, codexConversationFiles, knownCodexFiles, _resetRolloutIndexForTests, _setRolloutTimingForTests,   // B-a60e remainder: THE ROLLOUT INDEX
  CODEX_NONE_FRESH_MS, CODEX_ASK_BOUND_MS,
  normalizeCodexSource,
  parseCodexSessionJsonl,
  extractCodexThreadMeta, keepBounded,
  readJsonlBounded, cutPlaceSync, codexShares, codexHeld, codexHeldAsync, codexBytesOf, codexRecordTime, notHereRecord,
  readJsonlTail, jsonlTailLower, JSONL_TAIL_BYTES,
  jsonlHeadAt,
  readJsonlPart,
  jsonlHeadAtAsync,
  readJsonlPartAsync,
  SMALL_TAIL_BYTES, SMALL_WHOLE_BYTES, wireFirstLoad, firstLoadTailOf, spanBoundOk, smallFirstLoadOn, wholeAtLoad, noteFirstLoad, firstLoadWasLate,   // E8 (b): the first load's bound, ONE reading; the root: the warm's decision
  jsonlGapInfo,
  readJsonlLineRange,
  scanJsonlUserTurns,
  searchJsonlFull, NOT_READ_MAX,
};
