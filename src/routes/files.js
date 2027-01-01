/**
 * File System API routes — file browsing, content read/write, upload/download,
 * clipboard image paste, binary chunks, Excel/Word preview.
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { serviceEnv } = require('../agent-env.js');
const { SYNC_FILE, SYNC_TREE } = require('../install-slot.js');   // B-bcb8 slice 1 (主开发 r5680): a copy's bytes synced on the machine it lands on — THAT file's data (a tree: its file system), never the machine
const { childStarter } = require('../server/child-starter');   // the paste's clipboard reads start in the small process, never the hub (r1066)
const { zipReply, zipLeftOutWords } = require('../server/file-reply.js');   // 主开发 r10528 R1: the zip download's end by the program's own law
const multer = require('multer');

const router = express.Router();

function expandTilde(p) {
  if (p === '~' || p.startsWith('~/')) return path.join(os.homedir(), p.substring(1));
  return p;
}
function safePath(p) { return path.resolve(expandTilde(p)); }

// Files cross-host: when ?host=<id> is present, dispatch to the RemoteFs
// (ssh-backed) instead of the local filesystem. rfs(req) returns the
// RemoteFs instance + host id, or null for local.
function rfs(req) {
  const host = req.query.host || req.body?.host;
  if (!host) return null;
  const inst = remoteFsFor(req);
  return inst ? { fs: inst, host } : null;
}
/** lane device-act-audit: the RemoteFs bound to THIS request's subject — every act it sends a device names the person's
 *  sign-in (src/device-audit.js byOfReq). */
function remoteFsFor(req) {
  const inst = req.app.locals.getRemoteFs?.();
  return inst && typeof inst.as === 'function' ? inst.as(require('../device-audit.js').byOfReq(req)) : inst || null;
}
// remote paths are used verbatim (no local path.resolve — they live on the
// remote); '~' expands remotely inside RemoteFs
const remotePath = (p) => String(p || '~');
// 主开发 r13936 (THE MUST) and r13941 (a): A NAME A REQUEST HANDS A ROUTE THAT REMOVES OR MOVES WHAT IT NAMES — a copy's or a move's
// source, the delete's path — LOSES ITS TRAILING SLASHES ONCE, AT THE DOOR (never the root, «/»), before any road reads it: one law in
// one place. A link named «link/» is the folder it points to for every program that reads the name: a recursive removal of it EMPTIES
// that folder and leaves the link standing. So no later line (the folder test, the count, the pack, the link's probe, a rename, the
// removal of a move's source or of a deleted path, on every road) can name a link through a slash. Only a hand-made request names one:
// the page builds every source and every deleted path as «<folder>/<entry>» (主开发 r13937)
// 主开发 r14051 F4: A WINDOWS DRIVE ROOT IS A ROOT — «C:/» is never stripped to «C:» (on that system the drive's current folder)
const slashesOffAtDoor = (p) => (typeof p === 'string' && /[^/]\/+$/.test(p) && !/^[A-Za-z]:\/+$/.test(p) ? p.replace(/\/+$/, '') : p);
const srcAtDoor = (req) => { const b = req && req.body; if (b && typeof b.src === 'string') b.src = slashesOffAtDoor(b.src); };
// 主开发 r14051 F3: A SOURCE THAT IS NOT ONE PATH is refused at the door, by name, before anything reads it (an array passed the door and
// became a string behind it)
const srcNotOnePath = (req, move) => { const b = req && req.body; return b && b.src != null && typeof b.src !== 'string' ? { error: `the source is not one path: nothing was ${move ? 'moved' : 'copied'}`, code: 'src_not_one_path' } : null; };
// 主开发 r14051 F2: A REMOTE FOLDER IS OPENED BY ITS PLAIN PATH — «.» and «..» parts folded by name, as the ssh road's own `cd` and `pwd`
// fold them; a paired device's listing and a Windows agent's answered the path as given, and every delete inside such a folder was
// refused by the delete's door. Absolute paths and a drive's («C:/…»); a `~` path is folded by the page's own path field
const plainPath = (p) => { const s = String(p); if (!/(^|\/)\.\.?(\/|$)/.test(s)) return s; const dr = /^[A-Za-z]:(?=\/)/.exec(s); if (dr) return dr[0] + path.posix.normalize(s.slice(2)); return s.startsWith('/') ? path.posix.normalize(s) : s; };
// A remote STREAM helper that throws synchronously inside an async route is a
// request NEVER ANSWERED: express 4 does not see a rejected handler and
// server.js's unhandledRejection only logs. It happened twice — the dial
// `_spawn` (B-0d70 review) and a CJK name in the attachment header (lane
// raw-filename r2: remote Download of `截图.png` hung). Every remote streaming
// dispatch goes through here, so such a throw is an answer (502, no name).
/** What a stat that is not a regular file names (its st_mode's type bits). */
const notRegularKind = (mode) => ({ 0o040000: 'a folder', 0o010000: 'a pipe', 0o020000: 'a character device', 0o060000: 'a block device', 0o140000: 'a socket' })[Number(mode) & 0o170000] || 'not a file';

function remoteStream(res, fn) {
  try { return fn(); }
  catch (e) {
    if (!res.headersSent) { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(502).json({ error: String((e && e.message) || e) }); }   // r11956 W5c: the error is labelled as what it is (JSON), never the file's type
    else { try { res.end(); } catch { } }
  }
}

// ── SafeFs facade (2.109.0) ──
// LOCAL (non-?host=) filesystem calls run in a dedicated worker_threads pool
// (own thread, per-op deadline, kill+respawn) so a hung mount can NEVER starve
// the main event loop / shared libuv pool again — the structural fix behind the
// tactical canary/watchdog/circuit-breaker. path.resolve / safePath / traversal
// checks stay HERE in the main process; the worker only executes the already-
// resolved absolute path. app.locals.safeFs is wired in server.js; if the pool
// couldn't start, sfs() REFUSES by name (B-3b03: a path op never runs on the main thread). Timeouts surface as
// err.status===503 → the routes map that to a "storage not responding" reply.
const { parseArchiveListing, archiveSaid, fsErrorBody, dec, atHome, rel } = require('../remote-fs');   // B-3972 (ii-b): dec / atHome / rel, the builder's words (src/remote-fs.js)
const RC = require('../remote-command.js');   // B-3972 (ii-b) (主开发 r11682): EVERY COMMAND THIS FILE SENDS DOWN THE ssh ROAD is the one builder's   // B-e0df (r6340 (6)): the one quoting pair // verify-r2: a Files refusal travels as a code the client words
const { contentDisposition, fileNameOf } = require('../file-disposition');
// B-23e5, 主开发's r275 / r316 / r1368: A PERSON'S OWN PRESS IS TRIED — the page marks a person's press with this header (the Files
// window's Refresh, a folder / a bookmark opened, the path field's Enter, Up, the context menu's Open, the code editor's open / pressed
// reload / save, the document window's and the pane editor's saves — test-safe-fs-path-memory's door census); such a call is asked
// ONCE despite the pool's memory of a dead path. Every other request — a poll, a watcher, an auto reload, an agent's loop — carries
// none. THE MARK IS A PERSON'S PRESS AND NOTHING ELSE (r1368 / r1396): the header, AND no bearer (an agent's, a job's or an automation
// key's token never sets it), AND not a FOREIGN page (write-origin.js `foreignPageWhy`: a stated same-origin site decides alone — the
// browser's own word, whatever origin a proxy shows; any other stated site is foreign; with no site stated, a stated origin must be ours;
// neither stated — a plain-http LAN address — the custom header itself is the proof: no other site can send it without a preflight
// the hub never grants). It buys ONE try despite the memory and nothing else: no deadline, size or count, never an access door.
const { pressBearer, foreignPageWhy, ownOriginOf } = require('../write-origin');
const ATTENDED_HEADER = 'x-vibespace-attended';
const attendedOf = (req) => !!(req && typeof req.get === 'function' && req.get(ATTENDED_HEADER) === '1'
  && !pressBearer(req.headers) && !foreignPageWhy(req.headers, ownOriginOf(req.headers, { encrypted: !!(req.socket && req.socket.encrypted) })));
/** the pool with NO mark — for a helper built once that closes over its first request (the folder field's dir slice): it must never
 *  read the mark from that request (r336) */
function sfsPlain(req) {
  return req.app.locals.safeFs || { call: async () => { throw require('../safe-fs').noWorkerRefusal('the file pool'); } };   // B-3b03: no pool ⇒ refused by name, never an in-main run
}
function sfs(req) {
  const pool = sfsPlain(req);
  if (!req.app.locals.safeFs) return pool;
  return attendedOf(req) ? { call: (op, payload, opts = {}) => pool.call(op, payload, { ...opts, attended: true }) } : pool;
}

// A mount-guard refusal SAID (lane file-preview-mount, userW inc-mvq4hn9x: «Error: refused: a synchronous fs call on a
// storage mount from the main thread» on opening a workbook from chat). src/server/sync-fs-witness.js refuses a SYNC fs
// call on a storage mount from the main thread (EVSMOUNTSYNC) — right, and its journal line names the call site. An
// answer of a PREVIEW read route (PREVIEW_READS — r2: never a write, rename, mkdir…, which keep their own words,
// err.message + roMountHint) that still carries the refusal is re-said: the storage by name, why, the way on — code
// storage_sync_refused (the client's fsErrorText words it in the reader's language; `error` = the English for agents).
const GUARD_REFUSAL = require('../server/sync-fs-witness').REFUSAL;
const FC = require('../fd-close.js');   // B-ddf3 unit 3 (r4634): a sync the file system does not do lands, said once (syncUnsupportedLands)
const SP = require('../storage-path');
function syncRefusedBody(req) {
  let row = null;
  for (const raw of [req.query.path, req.query.dir, req.body?.path, req.body?.src, req.body?.dest, req.body?.destDir]) {
    if (row || typeof raw !== 'string' || !raw) continue;
    try { row = SP.storageRootOf(safePath(raw)); } catch { }
  }
  const mount = row ? (row.name || path.basename(row.root)) : '';
  const on = mount ? `this file is on the storage «${mount}»` : 'this file is on a storage';
  // 主开发's merged .399 read: the person's words — what it is, what cannot be done here, the way on; no version (a «being fixed
  // (x.y.z)» was false on the hub that ran x.y.z) and none of the hub's inside (why: the guard keeps every storage read off the
  // main thread, and this view reads there — docs/kb-file-structure.md, src/routes/files.js)
  return { error: `${on}, and this kind of preview cannot be shown for a file on a storage yet — download it, or copy it to a local folder and open it there`,
    code: 'storage_sync_refused', params: { mount } };
}
const PREVIEW_READS = new Set(['/api/file/info', '/api/file/content', '/api/file/binary', '/api/file/csv', '/api/file/excel', '/api/file/docx']);
router.use((req, res, next) => {
  if (req.method !== 'GET' || !PREVIEW_READS.has(req.path.replace(/\/+$/, ''))) return next();
  const json = res.json;
  res.json = function (body) {
    if (body && typeof body.error === 'string' && !body.code && body.error.includes(GUARD_REFUSAL)) body = syncRefusedBody(req);
    return json.call(this, body);
  };
  next();
});
// B-3b03 (lane hub-loop-stalls): the file pool REFUSES a call while it has no live worker (src/safe-fs.js — never an op on the
// main thread). Every local answer of this router that carries that refusal is SAID in a person's words with its code — the
// Files window, a file's view, the chat's link-open and the downloads word storage_no_worker in the reader's language
// (fsErrorText); the folder field shows `error` after «The machine did not answer:» — never the pool's inside words, never cut.
const FILE_POOL_REFUSED = require('../safe-fs').noWorkerRefusal('the file pool').message.split(' is running')[0];   // «no worker of the file pool» — another pool's refusal keeps its own words
const PATH_HUNG_HEAD = require('../safe-fs').PATH_HUNG.message.split(' {s}')[0];   // B-23e5: «this folder or file did not answer in time and is not asked again for»
const STORAGE_PATH_HUNG = 'this folder or file did not answer in time — try again in {s} s';
// B-23e5's remainder (r1378 (2)): a call at or under a path a person's press is still trying — one worker on it, never two
const PATH_TRYING_HEAD = require('../safe-fs').PATH_TRYING.message.split(': {path}')[0];
const STORAGE_PATH_TRYING = 'this folder or file is still being tried — wait for the answer to the first press';
const NO_IDLE_HEAD = require('../safe-fs').NO_IDLE.message.split(' {pool}')[0];   // r1733 (6): «every worker of» — the looks hold every worker
const STORAGE_BUSY = 'the file readers are all busy — try again in a moment';
const STORAGE_NO_WORKER = 'the file readers are restarting — try again in a moment';   // a deadline kill, a crash, a worker that could not start — each is retried (no pool at all: server.js's boot line)
router.use((req, res, next) => {
  const json = res.json;
  res.json = function (body) {
    if (body && typeof body.error === 'string' && !body.code && body.error.startsWith(FILE_POOL_REFUSED)) body = { ...body, error: STORAGE_NO_WORKER, code: 'storage_no_worker' };
    else if (body && typeof body.error === 'string' && !body.code && body.error.startsWith(PATH_HUNG_HEAD)) {   // B-23e5: a dead path the pool remembers
      const s = Number((/not asked again for (\d+) s/.exec(body.error) || [])[1]) || 30;
      body = { ...body, error: STORAGE_PATH_HUNG.replace('{s}', String(s)), code: 'storage_path_hung', params: { s } };
    } else if (body && typeof body.error === 'string' && !body.code && body.error.startsWith(PATH_TRYING_HEAD)) body = { ...body, error: STORAGE_PATH_TRYING, code: 'storage_path_trying' };
    else if (body && typeof body.error === 'string' && !body.code && body.error.startsWith(NO_IDLE_HEAD)) body = { ...body, error: STORAGE_BUSY, code: 'storage_busy' };
    return json.call(this, body);
  };
  next();
});

// Hung-mount circuit breaker (2.108.4): while a mount is CONNECTING (IO-probe
// window) or was detected hanging, every file op under its root fails fast —
// an open explorer window pointed at a dead mountpoint used to stuff the
// libuv threadpool with never-returning fs ops and starve the whole server
// (real outage; the watchdog reclaims the mount but in-flight ops drain for
// minutes). Remote (?host=) ops don't touch the local fs and pass through.
router.use((req, res, next) => {
  const mounts = req.app.locals.mounts;
  if (!mounts?.pathBlocked) return next();
  const raw = req.query.path || req.query.dir || req.body?.path || req.body?.destDir || req.body?.dest || req.body?.src;
  if (!raw || req.query.host || req.body?.host) return next();
  let p; try { p = safePath(String(raw)); } catch { return next(); }
  if (mounts.pathBlocked(p)) {
    // B-5ce7 cure + B-edbe: a PARKED mount says so, its next try (it is tried again by itself, on its ladder) and its door
    const pk = mounts.parkedAt?.(p);
    if (pk) return res.status(503).json({ error: require('../mount-door.js').parkedSentence(pk.name, pk), code: 'storage_parked', params: { name: pk.name, at: pk.nextAt || 0, trying: !!pk.trying, stopped: pk.stopped || null } });   // B-edbe: its next try (the page words it in the reader's clock)
    return res.status(503).json({ error: require('../mount-door.js').sentenceFor(p) });   // the door's own words (one spelling)
  }
  // A registered storage that is NOT mounted: its mount point is a bare local
  // directory — anything written there is stranded (and blocks the next
  // connect). Refuse instead of pretending the folder is the storage.
  const shadow = mounts.shadowedBy?.(p);
  if (shadow) {
    return res.status(503).json({ error: `“${shadow.name}” is not connected — this folder is its mount point; connect the storage before using it.` });
  }
  next();
});
// B-fcc7 (the remainder): a machine's PULL folder while it is not mounted (its machine offline, a heal pending) is a bare local
// folder — an empty one that reads as «the machine's files are gone», a write there stranded under the next mount. Refused with
// the row's state, as a code the client words in the reader's language (fsErrorText); its own pass, so it never waits on the
// storage manager above. EVERY path the request names (its read 2: a copy, a move or a compress FROM the bare folder succeeded
// empty when only its destination was asked) — a remote side (?host, srcHost, destHost) is not this machine's; an upload's
// multipart destDir is read inside its route, so an upload is not refused here. B-02f6 remainder: ASYNC — a writer refused under a
// record whose real folder never resolved waits for the proof (pullShadowOfReal: the record's real folder by the starter, kept)
router.use(async (req, res, next) => {
  const q = req.query || {}, b = req.body || {};
  if (q.host || b.host) return next();
  // what the request READS or takes away — a folder probed empty is refused (one holding files shows them, a stray can be
  // deleted or moved out) — and what it ADDS there: refused under ANY such folder (read 4: hidden under the next mount, or
  // blocking it). A POST's / PUT's `path` is where it writes; a GET's or a DELETE's is what it reads or removes
  const route = String(req.path || '').replace(/\/+$/, '').toLowerCase();   // as express matches it: no trailing slash, any case (read 6)
  const writes = req.method === 'POST' && (PATH_WRITES.has(route) || /^\/api\/tasks\/[^/]+\/export$/.test(route));   // read 5: only the routes whose `path` IS what they write (an archive's path is read); read 6: a task group's export writes its path
  const reads = [q.path, q.dir, b.oldPath, ...(Array.isArray(b.paths) ? b.paths : []), b.srcHost ? null : b.src, writes ? null : b.path];
  const adds = [b.newPath, b.destHost ? null : b.dest, b.destHost ? null : b.destDir, writes ? b.path : null];
  // read 5: a removal or a move OUT of such a folder (a stray cleared) has it probed again once it answered — never the sweep's wait
  if (req.method !== 'GET' && req.method !== 'HEAD') res.on('finish', () => { if (res.statusCode < 300) for (const raw of reads) { if (typeof raw === 'string' && raw) { try { require('../machine-mounts.js').pullTouched(safePath(raw)); } catch { } } } });
  for (const [list, writer] of [[reads, false], [adds, true]]) {
    for (const raw of list) {
      if (typeof raw !== 'string' || !raw) continue;
      let p; try { p = safePath(raw); } catch { continue; }
      const pull = await require('../machine-mounts.js').pullShadowOfReal(p, { writer });
      if (pull) return res.status(503).json(pullShadowBody(pull));
    }
  }
  next();
});
const PATH_WRITES = new Set(['/api/mkdir', '/api/file/write', '/api/file/new']);   // the routes whose body `path` is what they CREATE
const pullShadowBody = (s) => require('../machine-mounts.js').pullShadowBody(s);   // the words live with the door (WebDAV says the same)

router.get('/api/home', async (req, res) => {
  const R = rfs(req);
  if (R) { try { return res.json({ home: await R.fs.home(R.host) }); } catch (e) { return res.status(400).json(fsErrorBody(e)); } }
  // repoDir: where THIS server runs from — the ⚙ "Update VibeSpace…" action
  // runs scripts/update.sh there (the client can't know the install path).
  // harnesses: installed-state per backend (S8) — the New Session picker hides
  // an ACP harness whose CLI is not on this machine (claude/codex/shell always listed)
  let harnesses = null;
  try { harnesses = typeof req.app.locals.harnessAvailability === 'function' ? req.app.locals.harnessAvailability() : null; } catch { harnesses = null; }
  // zone (lane agent-context-owner-facts, B-7960 a): the owner's zone as the hub resolved it — the board prints in it
  res.json({ zone: require('../server/owner-facts.js').zone(), home: os.homedir(), authEnabled: !!req.app.locals.authEnabled, ssoEnabled: !!req.app.locals.ssoEnabled, asksCode: !!req.app.locals.asksCode, codeWithoutPassword: !!req.app.locals.codeWithoutPassword, repoDir: path.resolve(__dirname, '..', '..'), publicUrlDefault: process.env.VIBESPACE_PUBLIC_URL || null, instancePublicUrl: req.app.locals.instancePublicUrl || null, harnesses });
});

// THE HOME'S FOLDERS (lane door-day-one-landing — the naive-user studies: every tester typed `…/work` by guessing; the
// folder holding their files was never offered). Each folder of this machine's home with a bounded count of the files it
// holds — the New Session dialog's and the tour's folder chips (src/day-one.js folderChips orders them). Local only (a
// remote machine's chips stay its recent folders); walked in the SafeFs pool (a hung mount is named, never walked); one
// answer is kept 10 s, so a dialog opened twice walks once.
let _homeFolders = { at: 0, body: null };
router.get('/api/home-folders', async (req, res) => {
  if (req.query.host) return res.json({ folders: [], unsupported: 'remote' });
  const now = Date.now();
  if (_homeFolders.body && now - _homeFolders.at < 10e3) return res.json(_homeFolders.body);
  const home = os.homedir();
  try {
    const { folders } = await sfs(req).call('folderCensus', { path: home });
    // lane path-field (study round 4: a fresh pod PRESELECTED ~/vibespace, the product's own checkout — it holds the most
    // files): the instance's own checkout, its data dir and dot-folders are never offered (PURE isExcludedPath)
    // (B-5561 / r1748 (a): each home folder's checkout fact is its OWN call, behind — the exclusion is waited for inside a bound, and an
    // answer built while a fact was still out is never kept: the next ask asks again)
    const hac = new AbortController(); res.on('close', () => { if (!res.writableEnded) hac.abort(); });   // (r2178 (4): the dialog closed: the wait ends)
    const sw = await dirSliceOf(req).selfWhole(1500, hac.signal).catch(() => null);
    const self = sw && sw.v;
    const { isExcludedPath } = require('../path-candidates.js');
    const kept = (Array.isArray(folders) ? folders : []).filter((f) => !(f && f.path && isExcludedPath(f.path, self || { home, roots: [] })));
    const body = { home, folders: kept };
    _homeFolders = sw && sw.whole ? { at: now, body } : { at: 0, body: null };
    res.json(body);
  } catch (e) { res.status(e.status || 500).json({ home, folders: [], error: String((e && e.message) || e).slice(0, 160) }); }
});

// Bounded filename search — the chat's relative-path resolver's last resort
// (`SCRIPTS.md` clicked in a reply, not directly under the session cwd). Depth-
// capped, dep/VCS dirs pruned, 3s kill, first 16 hits — a user-initiated click,
// never a background scan. Local machine only (remote sessions return empty).
router.get('/api/file/locate', (req, res) => {
  // Remote sessions have no bounded-find channel here — say UNSUPPORTED
  // instead of a bare empty result, which read as "the file doesn't exist"
  // and made the feature look broken rather than absent on remote hosts.
  if (req.query.host) return res.json({ hits: [], unsupported: 'remote' });
  const name = String(req.query.name || '').trim();
  const root = path.resolve(String(req.query.root || os.homedir()));
  const type = req.query.type === 'd' ? 'd' : 'f';
  if (!name || name.includes('/') || name.includes('..') || name.length > 120) return res.status(400).json({ error: 'bad name' });
  const args = [root, '-maxdepth', '5',
    '(', '-name', 'node_modules', '-o', '-name', '.git', '-o', '-name', '.venv', '-o', '-name', '__pycache__', ')', '-prune',
    '-o', '-name', name, '-type', type, '-print'];
  execFile('find', args, { timeout: 3000, maxBuffer: 256 * 1024 }, (err, stdout) => {
    // find exits non-zero on permission noise — hits on stdout still count
    const hits = String(stdout || '').split('\n').filter(Boolean).slice(0, 16);
    res.json({ hits });
  });
});

// System monospace fonts via fc-list (cached). B-360d part 1 (主开发 r2303): the lister runs THROUGH THE HUB'S STARTER
// (src/server/child-starter.js: a small process forks it, never the hub), bounded 3 s, never on the loop: run synchronously it
// held the loop for its whole run at the first ask after a start (25–54 ms on a stand-in). The list is KEPT as before (a failure
// is not: the next ask tries again); asks while it runs share the one run. Gated by scripts/test-first-ask-children.mjs.
let _cachedMonoFonts = null, _monoFontsAsk = null;
router.get('/api/fonts', async (req, res) => {
  if (_cachedMonoFonts) return res.json({ fonts: _cachedMonoFonts });
  _monoFontsAsk = _monoFontsAsk || childStarter().run('fc-list', [':spacing=mono', 'family'], { timeoutMs: 3000, capture: true, envAdd: { PATH: process.env.PATH || '' } })
    .then((r) => {
      if (!r || r.code !== 0 || r.timedOut || r.overflow || r.unknown) return null;
      const fonts = [...new Set(
        String(r.stdout || '').trim().split('\n')
          .map(line => line.split(',')[0].trim())
          .filter(f => f && !/emoji|sign/i.test(f))
      )].sort((a, b) => a.localeCompare(b));
      _cachedMonoFonts = fonts;
      return fonts;
    }, () => null)
    .finally(() => { _monoFontsAsk = null; });
  res.json({ fonts: (await _monoFontsAsk) || [] });
});

// THE PATH FIELD's answer (lane path-field): one dir-slice per server (src/server/dir-slice.js — the listing cache per
// folder, the folder index, the exclusion facts), the mounts read at most every 5 s.
function dirSliceOf(req) {
  const L = req.app.locals;
  if (!L._dirSlice) {
    let mc = { at: 0, rows: [] };
    L._dirSlice = require('../server/dir-slice.js').create({
      call: (op, payload, opts) => sfsPlain(req).call(op, payload, opts),   // built ONCE over the first request: never its mark (r336); the field's calls ride idleOnly (B-d833)
      // (B-d833: a BLOCKED mount is no row, but the walk skips it: every mounted row is handed, `blocked` said)
      mounts: () => {
        if (Date.now() - mc.at > 5000) { let rows = []; try { rows = (L.mounts?.list?.() || []).filter((m) => m && m.mounted && m.path).map((m) => ({ ...m, blocked: !!L.mounts?.pathBlocked?.(m.path) })); } catch { rows = []; } mc = { at: Date.now(), rows }; }
        return mc.rows;
      },
    });
  }
  return L._dirSlice;
}
const jsonList = (v) => { if (Array.isArray(v)) return v.map(String); if (typeof v !== 'string' || !v) return []; try { const a = JSON.parse(v); return Array.isArray(a) ? a.map(String) : []; } catch { return [v]; } };

// Directory autocomplete — returns dirs matching partial path, with 500ms timeout.
// lane path-field: with `bases` / `q` / `probe` / `kind` (the path field asks) the answer ALSO carries the listing slice
// (PURE src/path-candidates.js sliceListing: each base listed, the typed parent against each base, the fuzzy index hits,
// each probed folder's facts — exists / git / fileCount / mtime), `self` (the exclusion facts) and `took`, within the
// 500 ms budget (`partial` when the machine was slower; the caches still fill). `suggestions` is answered as before.
router.get('/api/dir-complete', async (req, res) => {
  const R = rfs(req);
  const sliced = req.query.bases != null || req.query.q != null || req.query.probe != null || req.query.kind != null;
  if (R && sliced) {
    const guard = setTimeout(() => { if (!res.headersSent) res.json({ suggestions: [], partial: true, error: 'machine did not answer in time' }); }, 2500);
    // r1633 (1): the page's abort (a newer ask of the same field) ends a paired machine's late wait at once
    const ac = new AbortController(); if (typeof res.on === 'function') res.on('close', () => { if (!res.writableEnded) ac.abort(); });
    try {
      const ans = await R.fs.dirSlice(R.host, { text: String(req.query.path || ''), bases: jsonList(req.query.bases), probe: jsonList(req.query.probe), q: String(req.query.q || ''), kind: String(req.query.kind || 'folder'), press: req.query.press === '1', late: req.query.late === '1' }, { signal: ac.signal });
      clearTimeout(guard);
      if (!res.headersSent) res.json(ans);
    } catch (e) {
      clearTimeout(guard);
      if (!res.headersSent) res.json({ suggestions: [], error: String(e.message || e).slice(0, 120), ...require('../hosts.js').refusalBody(e) });
    }
    return;
  }
  if (!R && sliced) {
    try {
      // B-d833 M1: the page's abort (a field removed, a text that moved) closes this response — the field's re-asks end with it
      const ac = new AbortController(); res.on('close', () => { if (!res.writableEnded) ac.abort(); });
      const ans = await dirSliceOf(req).slice({ text: String(req.query.path || ''), bases: jsonList(req.query.bases), probe: jsonList(req.query.probe), press: req.query.press === '1', late: req.query.late === '1', q: String(req.query.q || ''), kind: String(req.query.kind || 'folder'), budgetMs: 450, signal: ac.signal });   // r1633: `late` = the page's quiet re-ask (the late-facts wait)
      return res.json({ suggestions: require('../path-candidates.js').legacySuggestions(ans.listing, String(req.query.path || '')), ...ans });
    } catch (e) { return res.json({ suggestions: [], error: String((e && e.message) || e).slice(0, 120) }); }
  }
  if (R) {
    // A down/lagging machine was indistinguishable from "no matching folders":
    // every failure mapped to an empty list (so did the layers below), and the
    // remote leg could dangle ~6s where the local branch has a 500ms budget.
    // Bound it and NAME the failure so the caller can say so instead of
    // silently showing no completions.
    const guard = setTimeout(() => { if (!res.headersSent) res.json({ suggestions: [], error: 'machine did not answer in time' }); }, 2000);
    try {
      const suggestions = await R.fs.dirComplete(R.host, req.query.path || '');
      clearTimeout(guard);
      if (!res.headersSent) res.json({ suggestions });
    } catch (e) {
      clearTimeout(guard);
      if (!res.headersSent) res.json({ suggestions: [], error: String(e.message || e).slice(0, 120), ...require('../hosts.js').refusalBody(e) });
    }
    return;
  }
  const input = req.query.path || '';
  // row B-422c, second half (主开发 r3499 / r3507; lane mask-value-shape): the legacy local answer NAMES a refusal, as the remote one
  // does — its bound is `partial` with its words, a refusal is its error and code; only a parent that does not exist (ENOENT /
  // ENOTDIR) is a plain empty answer («nothing matches» is true then). The reply gains fields and loses none.
  const timeout = setTimeout(() => { if (!res.headersSent) res.json({ suggestions: [], partial: true, error: 'storage did not answer in time — try again in a moment' }); }, 500);

  try {
    const expanded = expandTilde(input);
    const lastSlash = expanded.lastIndexOf('/');
    const parentDir = lastSlash >= 0 ? expanded.substring(0, lastSlash) || '/' : '.';
    const prefix = lastSlash >= 0 ? expanded.substring(lastSlash + 1).toLowerCase() : expanded.toLowerCase();
    const resolved = path.resolve(parentDir);

    const { entries } = await sfs(req).call('readdirNames', { path: resolved });
    const dirs = [];
    for (const e of entries) {
      if (!e.isDirectory) continue;
      if (e.name.startsWith('.') && !prefix.startsWith('.')) continue;
      if (prefix && !e.name.toLowerCase().startsWith(prefix)) continue;
      dirs.push(path.join(resolved, e.name));
      if (dirs.length >= 20) break;
    }
    clearTimeout(timeout);
    if (!res.headersSent) res.json({ suggestions: dirs });
  } catch (e) {
    clearTimeout(timeout);
    if (res.headersSent) return;
    if (e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')) return res.json({ suggestions: [] });
    const down = e && (e.code === 'no-worker' || e.code === 'no-idle-worker' || e.safeFsTimeout === true);
    res.json({ suggestions: [], error: down ? (e.notTaken === true ? 'not read now: no worker took it in time — try again in a moment' : e.safeFsTimeout === true && !e.noWorker ? 'storage did not answer in time — try again in a moment' : 'not read now: its reader is restarting — try again in a moment') : String((e && e.message) || e).slice(0, 120), code: (e && e.code) || (e && e.safeFsTimeout ? 'timeout' : 'error') });
  }
});

router.get('/api/files', async (req, res) => {
  const R = rfs(req);
  if (R) { try { return res.json(await R.fs.list(R.host, plainPath(remotePath(req.query.path)))); } catch (e) { return res.status(400).json(fsErrorBody(e)); } }   // 主开发 r14051 F2: opened by its plain path
  const dirPath = safePath(req.query.path || os.homedir());
  try {
    const { items } = await sfs(req).call('listDir', { path: dirPath });
    items.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    res.json({ path: dirPath, items });
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }   // B-3b03: a refusal of the pool is worded by the router (storage_no_worker)
});

// File info (size + binary detection) without reading full content
router.get('/api/file/info', async (req, res) => {
  const R = rfs(req);
  if (R) { try { return res.json(await R.fs.info(R.host, remotePath(req.query.path))); } catch (e) { return res.status(400).json({ ...fsErrorBody(e), ...(/\bENOENT\b|No such file or directory/.test(String(e && e.message)) ? { code: 'file_not_there' } : {}) }); } }   // r10878 (3) N5: a machine's «no such file» (its agent's own ENOENT words) is told as the local road's code
  const filePath = safePath(req.query.path);
  try {
    const info = await sfs(req).call('fileInfo', { path: filePath });
    res.json({ path: filePath, size: info.size, modified: info.modified, isBinary: info.isBinary, isDirectory: info.isDirectory });
  } catch (err) { res.status(err.status || 400).json({ error: err.message, ...(err && err.code === 'ENOENT' ? { code: 'file_not_there' } : {}) }); }   // r11638 Z3: this machine's «no such file» says the same code as another machine's
});

// Read text file content (limit raised to 10MB)
router.get('/api/file/content', async (req, res) => {
  const R = rfs(req);
  if (R) { try { return res.json(await R.fs.readText(R.host, remotePath(req.query.path))); } catch (e) { return res.status(e && e.notRead ? 409 : 400).json({ ...fsErrorBody(e), size: e.size, ...(e && e.code === 'file_not_there' ? { code: 'file_not_there' } : {}), ...(e && e.notRead ? { code: 'not_read_whole' } : {}) }); } }   // r2221 ★ · r7522 (6): a read not whole keeps its 4097: the machine's own «not there», typed
  const filePath = safePath(req.query.path);
  try {
    const r = await sfs(req).call('readText', { path: filePath, maxSize: 10 * 1024 * 1024 });
    res.json({ path: filePath, content: r.content, size: r.size });
  } catch (err) { res.status(err.status || 400).json({ error: err.message, size: err.size, ...(err && err.code === 'ENOENT' ? { code: 'file_not_there' } : {}) }); }   // r2221 ★7: the read's OWN verdict that the entry does not exist, typed
});

// Read binary file chunk as raw bytes
router.get('/api/file/binary', async (req, res) => {
  const offset = parseInt(req.query.offset) || 0;
  const length = Math.min(parseInt(req.query.length) || 65536, 1048576); // max 1MB per chunk
  const R = rfs(req);
  if (R) {
    try {
      const info = await R.fs.info(R.host, remotePath(req.query.path));
      const buf = await R.fs.readBinary(R.host, remotePath(req.query.path), offset, length);
      res.set({ 'Content-Type': 'application/octet-stream', 'X-File-Size': info.size, 'X-Offset': offset, 'X-Bytes-Read': buf.length });
      return res.send(buf);
    } catch (e) { return res.status(400).json({ error: e.message }); }
  }
  const filePath = safePath(req.query.path);
  try {
    const r = await sfs(req).call('readChunk', { path: filePath, offset, length });
    res.set({ 'Content-Type': 'application/octet-stream', 'X-File-Size': r.size, 'X-Offset': offset, 'X-Bytes-Read': r.bytesRead });
    res.send(Buffer.from(r.buffer, 0, r.bytesRead));
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }
});

// Serve raw files (PDF, images, etc.) — NAMED (lane raw-filename, userW 2026-09-28
// "我从vibespace预览里下载文件，文件名都叫raw"): every preview element (<img>, <video>,
// <audio>, the PDF <iframe>, the chat's thumbs + overlay, the jobs panel's pictures)
// streams from this URL, and a response without a Content-Disposition is saved under
// the URL's last path segment — `raw`. `inline` keeps the preview a preview; the name
// rides only a SUCCESSFUL transfer (sendFile's `headers` are set on its 'headers'
// event, as res.download does), so a 404 / 403 answers byte-for-byte as before.
// The remote branch names the file inside RemoteFs.downloadTo (inline unless
// attachment). Census of every byte-serving route: scripts/test-raw-filename.mjs.
// B-9d93 (主开发 r11764 F1): A FILE AMONG THE PERSON'S FILES IS NEVER ANSWERED AS A PAGE OF THE HUB. This road answers inline, at
// the hub's own origin, so a link to an HTML or an SVG file (a cloned repository's, a saved attachment's) ran its script AS THE HUB.
// Every answer says «do not guess the type» (nosniff); a type a browser runs as a DOCUMENT (HTML, XHTML, SVG, XML) is SEALED: the
// sandbox directive alone, an opaque origin where nothing runs — no script, no form, no pop-up, no storage. The type is the one
// sendFile answers by (express's own table, by the name); a remote machine's file is typed by the same name here, since its stream
// names no type (a browser then guessed it from the bytes). Pictures, media and the PDF stay as they are: their types are none of
// these, and a sandbox on an <img>'s answer would change nothing anyway.
const RAW_SEALED = 'sandbox';
const DOCUMENT_TYPE = /^(?:text\/html|application\/xhtml\+xml|image\/svg\+xml|text\/xml|application\/xml|text\/xsl|application\/[\w.+-]*\+xml)$/i;
function rawSeal(res, name) {
  const type = express.static.mime.lookup(String(name || ''));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (DOCUMENT_TYPE.test(type)) res.setHeader('Content-Security-Policy', RAW_SEALED);
  return type;
}
router.get('/api/file/raw', async (req, res) => {
  const R = rfs(req);
  if (R) { res.setHeader('Content-Type', rawSeal(res, fileNameOf(remotePath(req.query.path)))); return remoteStream(res, () => R.fs.downloadTo(R.host, remotePath(req.query.path), res)); }
  const filePath = safePath(req.query.path);
  rawSeal(res, fileNameOf(filePath));
  // Fail-fast on a wedged mount (sendFile itself streams via main-thread fs and
  // can't be pooled without a rewrite); a missing file (non-503) falls through
  // to sendFile's own 404 so behaviour is unchanged for the normal cases.
  let st = null;
  try { st = await sfs(req).call('stat', { path: filePath }, { timeoutMs: 8000 }); }
  catch (e) { if (e.status === 503) return res.status(503).json({ error: e.code === 'no-worker' || e.code === 'path-hung' || e.code === 'path-trying' || e.code === 'no-idle-worker' ? e.message : e.code === 'storage-blocked' && e.message ? e.message : 'Storage not responding — try again in a moment.' }); }   // the door's own words (a parked mount's); B-3b03 follow-up: the pool's refusal goes to the router's words (storage_no_worker)
  // r5721 follow (主开发 r5841 (3)): ONLY A REGULAR FILE IS SERVED — refused by name from the stat just made, before anything is
  // opened: a pipe with no writer held one of the pool's threads for good in sendFile's open (a Markdown picture can name one);
  // a device, a socket or a folder is no file to show either. A HEAD gets the same answer, so a picture's «why» is one stat.
  if (st && st.isFile === false) return res.status(415).json({ error: `Not a regular file (${notRegularKind(st.mode)}): ${fileNameOf(filePath)}` });
  const named = contentDisposition(fileNameOf(filePath), 'inline');
  // dotfiles 'allow' (r2): without it send's LEGACY rule answered 404 for any basename starting
  // with '.', so `.env.png` could not be previewed — this route serves the paths the user opens
  // (the content route reads dotfiles too); the web-root protection that rule exists for is moot
  try {
    res.sendFile(filePath, { dotfiles: 'allow', ...(named ? { headers: { 'Content-Disposition': named } } : {}) });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// B-9d93 (主开发 r11764 F1): GET /api/file/serve/* is GONE. It served any file by its path with no header at all (an HTML or SVG
// file ran as the hub's page), and nothing called it: the HTML preview's folder is the frame host's door since lane
// frame-host-preview (src/server/frame-host.js), and no client, tool, CLI or manual names it (searched for the line).

// Download file
// U7 (主开发 r8207 (10)): an UPLOAD or a DOWNLOAD in flight — each request counted from its start to its answer's end (the
// response's close or finish, once), memory only; the pod update's quiet rule reads it with the ops below (transfersRunning)
let wireInFlight = 0;
const countWire = (req, res, next) => { wireInFlight++; let done = false; const end = () => { if (!done) { done = true; wireInFlight--; } }; res.once('close', end); res.once('finish', end); next(); };
router.get('/api/download', countWire, async (req, res) => {
  const R = rfs(req);
  if (R) return remoteStream(res, () => R.fs.downloadTo(R.host, remotePath(req.query.path), res, { attachment: true }));
  const filePath = safePath(req.query.path);
  try { await sfs(req).call('stat', { path: filePath }, { timeoutMs: 8000 }); }
  catch (e) { if (e.status === 503) return res.status(503).json({ error: e.code === 'no-worker' || e.code === 'path-hung' || e.code === 'path-trying' || e.code === 'no-idle-worker' ? e.message : e.code === 'storage-blocked' && e.message ? e.message : 'Storage not responding — try again in a moment.' }); }   // the door's own words (a parked mount's); B-3b03 follow-up: the pool's refusal goes to the router's words (storage_no_worker)
  try {
    res.download(filePath, { dotfiles: 'allow' }); // r2: a `.env` Download was send's legacy-dotfile 404
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// Preview Excel files
// Remote spreadsheet/doc/CSV previews (B-b87b): the parsers (xlsx/mammoth/
// csvRange) are LOCAL-only — pull the remote file into a size+TTL-validated
// local temp and run the SAME local parse. The cache matters for the CSV
// pager, which re-requests row ranges on every scroll.
const _remoteTmpCache = new Map(); // `${host}|${path}` → {tmp, size, at}
async function remoteToLocalTmp(R, p, capBytes) {
  const info = await R.fs.info(R.host, p);
  if ((info.size || 0) > capBytes) {
    const e = new Error(`file too large to preview (${((info.size || 0) / 1048576).toFixed(1)} MB > ${Math.round(capBytes / 1048576)} MB)`);
    e.status = 413; throw e;
  }
  const key = `${R.host}|${p}`;
  const hit = _remoteTmpCache.get(key);
  if (hit && hit.size === info.size && Date.now() - hit.at < 60000 && fs.existsSync(hit.tmp)) return hit.tmp;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'webui-remote-'));
  const tmp = path.join(dir, path.basename(p) || 'file');
  await R.fs.fetchToLocal(R.host, p, tmp, capBytes);
  if (hit) { try { fs.rmSync(path.dirname(hit.tmp), { recursive: true }); } catch {} }
  _remoteTmpCache.set(key, { tmp, size: info.size, at: Date.now() });
  if (_remoteTmpCache.size > 8) {
    const [k0, v0] = _remoteTmpCache.entries().next().value;
    try { fs.rmSync(path.dirname(v0.tmp), { recursive: true }); } catch {}
    _remoteTmpCache.delete(k0);
  }
  return tmp;
}

router.get('/api/file/excel', async (req, res) => {
  const R = rfs(req);
  let filePath;
  try { filePath = R ? await remoteToLocalTmp(R, remotePath(req.query.path), 20 * 1024 * 1024) : safePath(req.query.path); }
  catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
  try {
    // lane file-preview-mount (userW inc-mvq4hn9x, 2.369.358): the workbook is read AND parsed by SafeFs (xlsxSheets, in
    // its PARSE lane — r2: never an IO worker) — XLSX.readFile(path) did the lib's own readFileSync on the main thread
    // (the mount guard refused it on a storage mount) and parsed up to 20 MB in-main. Over the 20 MB cap: refused by name.
    // The parse is bounded (5000 rows, 50 sheets, 256 columns, 2000 characters a cell) and every cut is named
    // (`truncated`, `limits` — the viewer says them); a parse that waited out its turn says so (parse_busy). r3: a request
    // whose client went (the window closed, another workbook clicked) leaves the lane's queue — never parsed ahead of the
    // one on screen (the response closed before its answer ⇒ the signal; src/safe-fs.js _wait).
    const left = new AbortController();
    res.on('close', () => { if (!res.writableFinished) left.abort(); });
    const r = await sfs(req).call('xlsxSheets', { path: filePath, capBytes: 20 * 1024 * 1024, maxRows: 5000 }, { signal: left.signal });
    res.json({ sheets: r.sheets, truncated: r.truncated, limits: r.limits });
  } catch (err) {
    if (err.code === 'request_gone') return;   // nobody is left to answer
    if (err.status === 413) return res.status(413).json({ error: `Excel file too large to preview (${err.size != null ? (err.size / 1048576).toFixed(1) + ' MB > 20 MB' : 'over 20 MB'})` });
    if (err.code === 'parse_busy') return res.status(503).json({ error: err.message, code: 'parse_busy' });
    res.status(err.status || 400).json({ error: err.message });
  }
});

// Preview Word files
router.get('/api/file/docx', async (req, res) => {
  const R = rfs(req);
  let filePath;
  try { filePath = R ? await remoteToLocalTmp(R, remotePath(req.query.path), 20 * 1024 * 1024) : safePath(req.query.path); }
  catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
  try {
    // lane file-preview-mount: the bytes through the SafeFs pool (readFile, the remote road's 20 MB cap), mammoth parses
    // the BUFFER — its {path} form read the file with the main process's own fs. The conversion stays in-main, bounded by
    // the cap (mammoth is promise-chained; kb-file-structure files.js).
    const r = await sfs(req).call('readFile', { path: filePath, capBytes: 20 * 1024 * 1024 });
    const result = await require('mammoth').convertToHtml({ buffer: Buffer.from(r.buffer) });
    res.json({ html: result.value });
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }
});

// A write failing inside a READ-ONLY mount should SAY so — the bare
// "EROFS: read-only file system" (or a naked "create failed" toast) doesn't
// tell the user WHY the folder rejects writes (real report: creating a file
// in an RO share showed only "创建文件失败"). Matches the failing path
// against connected read-only mount records; falls back to a generic
// read-only note on EROFS.
function roMountHint(req, p, err) {
  const msg = `${err?.code || ''} ${err?.message || err || ''}`;
  if (!/EROFS|EACCES|EPERM|read-only/i.test(msg)) return '';
  try {
    for (const m of (req.app.locals.mounts?.list?.() || [])) {
      if (m?.mounted && m.mode === 'ro' && m.path && (p === m.path || String(p).startsWith(m.path + '/'))) {
        return ` — “${m.name}” is connected READ-ONLY (this share/mount was set up without write access; files under it can’t be created or changed)`;
      }
    }
  } catch {}
  return /EROFS|read-only/i.test(msg) ? ' — this folder is on a read-only filesystem' : '';
}

router.post('/api/mkdir', async (req, res) => {
  const R = rfs(req);
  if (R) { try { return res.json(await R.fs.mkdir(R.host, remotePath(req.body.path))); } catch (e) { return res.status(400).json(fsErrorBody(e)); } }
  try {
    const made = safePath(req.body.path);
    await sfs(req).call('mkdir', { path: made });
    // r4927: the folder field's kept listing above the folder made is dropped at the collector's one door (src/dir-collect.js
    // folderMade) — this hub's collector, when one was made; a paired machine's agent drops its own (src/agentd/agentd.js)
    const ds = req.app.locals && req.app.locals._dirSlice;
    if (ds && typeof ds.folderMade === 'function') { try { ds.folderMade(made); } catch { /* the listing ages out in its 2 s */ } }
    res.json({ success: true });
  }
  catch (err) { res.status(err.status || 400).json({ error: err.message + roMountHint(req, req.body.path, err) }); }
});

// B-23e5 line 311's musts — 主开发 r2221 / r2222 / r2299 LAW A: ONE WRITE OF ONE FILE AT A TIME, AT THE HUB (src/server/file-writes.js):
// a write starts only after the one before it of that file (machine + the path as asked) ENDED — LANDED, FAILED or UNKNOWN; UNKNOWN
// (its deadline, a sibling's, a restarted worker, the device request's timer, a broken link) is answered as unknown, «it may have been
// saved» — never «not saved» — and releases the file like the others; a write the pool shows NEVER STARTED is «not saved: it never
// started». A landed write's reply names the text it saved (length + digest) — the page compares it with its box (law 2).
const FW = require('../server/file-writes');
router.post('/api/file/write', async (req, res) => {
  const R = rfs(req);
  const content = req.body.content || '';
  if (R) {
    const p = remotePath(req.body.path), machine = String(R.host);   // the machine by its id: no hosts lookup on this road (the page words it without the name)
    // B-bcb8's save unit (r5900): the road's own answer rides to the page — «inPlace» only for a DIRECT write (no temp, or no room, on that
    // machine), once a machine, and only to a page that shows it — every page but one that asks `quiet` (a closing window, the pane
    // editor, a new empty file); on THIS request's own view of the RemoteFs
    const shared = req.app.locals.getRemoteFs?.();
    if (R.fs && R.fs !== shared) R.fs._tellDirect = req.body.quiet !== true;
    try { const w = await FW.orderedWrite(`${R.host}\n${p}`, () => R.fs.write(R.host, p, Buffer.from(content))); if (w && typeof w.inPlace === 'string') return res.json({ success: true, saved: FW.savedOf(content), inPlace: w.inPlace }); return res.json({ success: true, saved: FW.savedOf(content) }); }
    catch (e) { const a = FW.answerOf(e, machine); return a ? res.status(a.status).json(a.body) : res.status(400).json(fsErrorBody(e)); }
  }
  try {
    const p = safePath(req.body.path);
    await FW.orderedWrite(`\n${p}`, () => sfs(req).call('writeFile', { path: p, content }));
    res.json({ success: true, saved: FW.savedOf(content) });
  } catch (err) {
    const a = FW.answerOf(err, 'this machine'); if (a) return res.status(a.status).json(a.body);
    res.status(err.status || 400).json({ error: err.message + roMountHint(req, req.body.path, err) });
  }
});

// A NEW FILE IS A DOOR OF ITS OWN, never the save with no words in it (the Files window's New File sent that, and a file of that name was
// emptied): made only where nothing stands, judged where it is written (this machine's worker op `newFile`, another machine's RemoteFs
// `newFile`). A hub that has no such door answers 404, and nothing is written. Something there ⇒ 409 `file_stands` and its name
router.post('/api/file/new', async (req, res) => {
  const asked = req.body && req.body.path; if (typeof asked !== 'string' || !asked) return res.status(400).json({ error: 'path required' });
  const R = rfs(req), machine = R ? String(R.host) : 'this machine', p = R ? remotePath(asked) : safePath(asked);
  try { await FW.orderedWrite(R ? `${R.host}\n${p}` : `\n${p}`, () => (R ? R.fs.newFile(R.host, p) : sfs(req).call('newFile', { path: p }))); return res.json({ success: true }); }
  catch (e) {
    if (e && e.code === 'file_stands') return res.status(409).json({ error: e.message, code: 'file_stands', params: { name: path.posix.basename(p) } });
    const a = FW.answerOf(e, machine); if (a) return res.status(a.status).json(a.body);
    return R ? res.status(400).json(fsErrorBody(e)) : res.status(e.status || 400).json({ error: e.message + roMountHint(req, asked, e) });
  }
});

// B-3767 (lane bl-scratch, 2026-11-18): A TEMP FILE THE HUB NAMES — «open in editor» on a chat block. The client used to write
// /tmp/claude-webui/<name> (a machine-wide folder another user's hub may own); the hub now writes it into its own temp folder
// (src/server/hub-tmp.js: <tmp>/vibespace-<uid>-<data hash>/editor) and answers the path; a refusal says the path and why
router.post('/api/file/temp', async (req, res) => {
  const name = String(req.body?.name || '');
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(name)) return res.status(400).json({ error: 'name must be a plain file name', code: 'bad_name' });
  sweepOwnTmp();
  const r = await HUB_TMP.hubTmpDir('editor', { dataDir: HUB_DATA });
  if (!r.dir) return res.status(500).json({ error: `the editor's temp folder: ${r.why}`, code: 'hub_tmp_refused' });
  const p = path.join(r.dir, name);
  try { await sfs(req).call('writeFile', { path: p, content: String(req.body?.content || '') }); res.json({ success: true, path: p }); }
  catch (err) { res.status(err.status || 400).json({ error: err.message }); }
});

router.post('/api/rename', async (req, res) => {
  const R = rfs(req);
  if (R) {
    if (!req.body.oldPath || !req.body.newPath) return res.status(400).json({ error: 'oldPath and newPath required' });   // never `~` (the home)
    const from = remotePath(req.body.oldPath), to = remotePath(req.body.newPath), name = path.posix.basename(to);
    try {
      // B-6821 (also cured): that machine's `mv -n` onto a name that stands there moved the item INSIDE a standing folder and said
      // success — refused by name; the item itself under the new name (a change of case on a case-blind disk) is not another one:
      // that rename reaches that machine, its own `mv` answers it, as at the release
      // r6556 (its fresh read's MUST): two names of ONE inode are two ENTRIES — the item itself is «not another» only for a change of
      // case in its own folder; a second hard link under another name stands (the probe's `-ef` alone said «same»)
      const caseOnly = path.posix.dirname(from) === path.posix.dirname(to) && path.posix.basename(from).toLowerCase() === name.toLowerCase();
      if (await R.fs.standsAt(R.host, to, caseOnly ? { besides: from } : {})) {
        // 主开发 r6586 (1): a Windows agent reads no `besides` — a change of case ALONE finds the item itself there (NTFS is case-blind):
        // its way through is said (the case-kept sentence: another name first, then the new one), never «stands» at the item itself
        if (caseOnly && from !== to && (await R.fs.isWindowsAgent(R.host))) { const old = path.posix.basename(from); return res.status(400).json({ error: `«${old}» keeps its old case on this disk: nothing was renamed — rename it to another name first, then to the new one`, code: 'rename_case_kept', params: { name: old } }); }
        return res.status(400).json({ error: `«${name}» already stands there: nothing was renamed — pick another name, or move or rename the one that stands there first`, code: 'rename_target_stands', params: { name } });
      }
      return res.json(await R.fs.rename(R.host, from, to));
    } catch (e) { return res.status(400).json(fsErrorBody(e)); }
  }
  // B-32f1 (主开发 r6518): the local road's rename never takes a name where another entry stands — judged in the worker (renameEntry),
  // answered as the other machine's road answers it (rename_target_stands + the name): the page says the same sentence on both roads
  try { await sfs(req).call('renameEntry', { oldPath: safePath(req.body.oldPath), newPath: safePath(req.body.newPath) }); res.json({ success: true }); }
  catch (err) {
    if (err && err.code === 'rename_target_stands') return res.status(400).json({ error: err.message, code: 'rename_target_stands', params: { name: path.basename(safePath(req.body.newPath)) } });   // its read's NIT: the name from the path the worker judged (one source)
    if (err && err.code === 'rename_case_kept') return res.status(400).json({ error: err.message, code: 'rename_case_kept', params: { name: path.basename(safePath(req.body.oldPath)) } });   // r6556: a case-blind disk kept the old case — the name is the OLD one
    res.status(err.status || 400).json({ error: err.message + roMountHint(req, req.body.oldPath, err) });
  }
});

router.delete('/api/file', async (req, res) => {
  // 主开发 r13941 (a) (b), r13951: THE NAMED PATH IS JUDGED AT THE DOOR, before any road reads it. A missing one is refused by name: it
  // became the tilde, and on a PAIRED DEVICE's road the tilde IS that device's home — the release asked the device to remove its HOME,
  // recursively; a far machine's shell removed an entry NAMED by a tilde under its home and said success; this machine's road threw
  // before its answer. Its trailing slashes go once, by the source's door function, so a link is removed AS A LINK on every road. And a delete names
  // one entry plainly: the home (a bare tilde — this machine's road, a paired device's and a Windows agent's each turn it into the home
  // itself), the root (slashes alone) and a path with a «.» or «..» part («~/.» is the home there too) are refused by name, nothing run
  const named = slashesOffAtDoor(req.query.path);
  if (typeof named !== 'string' || !named) return res.status(400).json({ error: 'path required' });
  // 主开发 r14051 F4: a Windows drive root in either spelling («C:», «C:/», «C:\») is the root of that system
  if (named === '~' || /^\/+$/.test(named) || /^[A-Za-z]:[\\/]*$/.test(named) || /(^|\/)\.\.?(\/|$)/.test(named)) return res.status(400).json({ error: `«${named}» is refused: a delete names one entry by its own name — never the home, the root, or a path with a «.» or «..» part; nothing was deleted`, code: 'delete_target_refused', params: { name: named } });
  const R = rfs(req);
  if (R) { try { return res.json(await R.fs.remove(R.host, remotePath(named))); } catch (e) { return res.status(400).json(fsErrorBody(e)); } }
  const filePath = safePath(named);
  try {
    await sfs(req).call('remove', { path: filePath });
    res.json({ success: true });
  } catch (err) { res.status(err.status || 400).json({ error: err.message + roMountHint(req, filePath, err) }); }
});

// File upload
// B-3767 (lane bl-scratch, 2026-11-18): the multer temp files land in THIS hub's own temp folder (src/server/hub-tmp.js:
// <tmp>/vibespace-<uid>-<data hash>/uploads, 0700, judged before use), never a machine-wide name another user may own; a
// folder it cannot use is the request's error BY NAME (the upload route answers it, never a hang)
const HUB_TMP = require('../server/hub-tmp.js');
const HUB_DATA = path.join(__dirname, '..', '..', 'data');
// B-3767 unit 2 (B-4371): the hub's own temp root gets the tree's age sweep — asked by the roads that write there (upload, temp
// file, paste), at most once in 10 min, off the request (never awaited); what it removed or refused is said in one line
let ownTmpSweptAt = 0;
const sweepOwnTmp = () => {
  const now = Date.now(); if (now - ownTmpSweptAt < 10 * 60 * 1000) return; ownTmpSweptAt = now;
  HUB_TMP.sweepHubTmp({ dataDir: HUB_DATA }).then((r) => { if (r.removed.length || r.refused.length) console.log(`[files] the hub's own temp root: ${r.removed.length} old file(s) removed${r.refused.length ? ' — refused: ' + r.refused.join('; ') : ''}`); }, () => { });
};
const upload = multer({ storage: HUB_TMP.hubTmpStorage(multer, 'uploads', { dataDir: HUB_DATA }) });
const uploadFiles = (req, res, next) => { sweepOwnTmp(); upload.array('files')(req, res, (err) => (err ? res.status(err.status || 500).json({ error: err.message, code: err.code || 'upload_failed' }) : next())); };
// lane chat-attachments-persist (road a): a file the person gives a conversation whose cwd is TEMPORARY — chat.uploadDir
// unset, the cwd under os.tmpdir() / /tmp / /var/tmp — is kept with the conversation instead (data/chat-attachments/<conv>/
// files/, a remote host's ~/.vibespace/chat-attachments/<conv>/), and the answer says where; a cwd that is not temporary
// keeps today's road (the agent wants the file beside its work). A same-named file is never overwritten: «name (1).ext».
const CA = require('../server/chat-attachments.js');
const ATTACH_ROOT = path.join(__dirname, '..', '..', 'data', 'chat-attachments');
const TEMP_ROOTS = () => [...new Set([os.tmpdir(), '/tmp', '/var/tmp'].map((p) => path.resolve(p)))];
const underTempRoot = (p, roots = TEMP_ROOTS()) => roots.some((r) => p === r || p.startsWith(r + path.sep));
const REMOTE_TEMP_RE = /^\/(?:tmp|var\/tmp)(?:\/|$)/;
/** «a.png» → «a (1).png», «a (2).png»… — the first name `taken(name)` answers false for (bounded). */
async function freeName(name, taken) {
  if (!(await taken(name))) return name;
  const dot = name.lastIndexOf('.'), base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
  for (let n = 1; n < 1000; n++) { const c = `${base} (${n})${ext}`; if (!(await taken(c))) return c; }
  throw new Error(`Too many files named ${name}`);
}
/** The top-level component of every upload name renamed once when it is taken (a file, or a folder's root). */
async function freeTops(names, taken) {
  const map = new Map();
  for (const n of names) { const top = String(n).split('/')[0]; if (top && !map.has(top)) map.set(top, await freeName(top, taken)); }
  return (n) => { const parts = String(n).split('/'); parts[0] = map.get(parts[0]) || parts[0]; return parts.join('/'); };
}
// lane artifacts-registries: the composer names its chat (`sessionId`) ⇒ each landed file is that conversation's `upload`
// row (src/server/artifact-registry.js); a file-explorer upload names none and feeds nothing
function noteChatUploads(req, files) {
  const sessionId = req.body && req.body.sessionId ? String(req.body.sessionId) : '';
  if (!sessionId || !files.length) return;
  try { require('../server/artifact-registry.js').noteUploads({ sessionId, host: req.query.host ? String(req.query.host) : '', files }); } catch (e) { console.warn('[upload] artifacts rows not fed:', e.message); }
}
// B-1db4 (主开发 r6556, lane nl-mounts): AN UPLOAD NEVER REPLACES AN ENTRY THAT STANDS AT ITS NAME WITHOUT THE PERSON'S WORD. The page
// asks the paste's own question («Overwrite?») once for a batch BEFORE it sends, from /api/upload/check (below: the upload's OWN road —
// the kept-with-conversation road numbers a same name and is never asked); the word rides the upload as `overwrite=1`. Without it the
// hub refuses a name that stands (an old tab, the retry road, a direct call) at the first such file — `upload_target_stands`, its
// name; the files before it LANDED and say so (`landed`, B-422c) — never replaced. A test, then the write on another machine (its
// window); on this machine the worker's copy takes a FILE's name by link(2) (no window)
// B-e0c3 (主开发 r8078, its ELEVENTH condition): AFTER AN UNKNOWN OUTCOME NOTHING IS PLACED TWICE ON A CONVERSATION's KEPT FOLDER. The
// page sends a mark with its first try (`uploadMark`, 128 bits); what the kept road placed under it is remembered here (KEPT_MARKS:
// at most 500 marks, 24 h); the page's re-send first asks it (POST /api/upload/landed) and says those files «there»; a re-send that
// did not ask meets the same fact at the place (the belt): the file placed under its mark is answered as placed, never numbered again
const KEPT_MARKS = new Map(), MARK_RE = /^[0-9a-f-]{16,64}$/i, MARKS_MAX = 500, MARK_AGE_MS = 24 * 3600 * 1000;
const markOf = (req) => { const m = String((req.body && req.body.uploadMark) || ''); return MARK_RE.test(m) ? m : ''; };
const keptUnder = (mark, name, size) => { const e = mark ? KEPT_MARKS.get(mark) : null; if (!e || Date.now() - e.at > MARK_AGE_MS) return null; const f = e.files.get(name); return f && f.size === size ? f : null; };
const noteKept = (mark, name, f) => { if (!mark) return; let e = KEPT_MARKS.get(mark); if (!e) { e = { at: Date.now(), files: new Map() }; KEPT_MARKS.set(mark, e); while (KEPT_MARKS.size > MARKS_MAX) KEPT_MARKS.delete(KEPT_MARKS.keys().next().value); } e.files.set(name, f); };
const UPLOAD_STANDS = 'upload_target_stands';
const uploadStands = (name) => Object.assign(new Error(`«${name}» already stands there: not uploaded — upload it again to be asked whether to replace it`), { status: 409, pullBody: { error: `«${name}» already stands there: not uploaded — upload it again to be asked whether to replace it`, code: UPLOAD_STANDS, params: { name } } });
// every top the upload would place is asked about (its read: a name the check skipped is refused by the guard, and «upload it again» loops)
const uploadTops = (names) => [...new Set((Array.isArray(names) ? names : []).map((n) => String(n).split('/')[0]).filter((n) => n && n !== '.' && n !== '..'))];
router.post('/api/upload/check', async (req, res) => {
  const b = req.body || {};
  const tops = uploadTops(b.names);
  // its round (r6657 4): at most CHECK_MAX top names a call — the page asks a bigger batch in slices (src/lib/upload-ask.js)
  const { CHECK_MAX } = require('../upload-plan.js');
  if (tops.length > CHECK_MAX) return res.status(400).json({ error: `more than ${CHECK_MAX} names in one check — upload fewer at a time`, code: 'check_too_many', params: { max: CHECK_MAX } });
  const conv = b.sessionId ? String(b.sessionId) : '';
  const keepWithConv = String(b.uploadDirSet || '') !== '1' && CA.convOk(conv);   // the upload route's own rule
  const destDir = b.destDir || os.homedir();
  const R = rfs(req);
  try {
    if (R) {
      if (keepWithConv && REMOTE_TEMP_RE.test(String(destDir)) && String(await R.fs.home(R.host) || '').replace(/\/+$/, '')) return res.json({ kept: true, stand: [] });   // road a: numbered there (its home known, as the route's own rule)
      const dir = String(destDir).endsWith('/') ? String(destDir) : String(destDir) + '/';
      const flags = await R.fs.standsMany(R.host, tops.map((top) => dir + top));   // ONE probe for the batch
      return res.json({ kept: false, stand: tops.filter((_, i) => flags[i]) });
    }
    const destRoot = path.resolve(expandTilde(destDir));
    if (keepWithConv && underTempRoot(destRoot, req.app.locals.chatTempRoots || TEMP_ROOTS())) return res.json({ kept: true, stand: [] });
    const inside = tops.filter((top) => { const p = path.resolve(destRoot, top); return p !== destRoot && p.startsWith(destRoot + path.sep); });
    const { stands } = await sfs(req).call('standing', { paths: inside.map((top) => path.resolve(destRoot, top)) });
    return res.json({ kept: false, stand: inside.filter((_, i) => stands[i]) });
  } catch (e) { return res.status(400).json(fsErrorBody(e)); }   // never «nothing stands»: the page says it could not ask, and sends nothing
});
const uploadPlace = async (req, res) => {   // B-e0c3: named — the resume's finish places its staged whole by this very road
  let destDir = req.body.destDir || os.homedir();
  const conv = req.body && req.body.sessionId ? String(req.body.sessionId) : '';
  const keepWithConv = req.body.uploadDirSet !== '1' && CA.convOk(conv);   // chat.uploadDir unset (today's default = the cwd) and a conversation named
  let keptFrom = null;   // the temporary folder the files were kept away from (said in the answer)
  const preservePaths = req.body.preservePaths === '1'; // folder upload: keep relative paths
  const overwrite = String(req.body.overwrite || '') === '1';   // B-1db4: the person's word (the page asked); else a standing name is refused
  // Client sends correct UTF-8 filenames as JSON to avoid multer encoding issues
  let clientNames = [];
  try { clientNames = JSON.parse(req.body.fileNames || '[]'); } catch {}
  // Remote upload: stream each temp file to the host over ssh
  const R = rfs(req);
  // row B-422c, second half (主开发 r3499 / r3507; lane mask-value-shape): a refusal at file k of n says what LANDED before it — `landed`
  // (files 1..k−1, in order, as a success lists them) and `landedOf` — so the page's retry never places a landed file a second time (the
  // kept road numbers a same-named file). The reply gains fields and loses none.
  const landedBody = (results, dir) => (results && results.length ? { landed: results, landedOf: (req.files || []).length, ...(keptFrom ? { keptWithConversation: true, keptFrom, dir } : {}) } : {});
  let landedL = null, landedDir = null, noted = false;
  // line 834's round (主开发 r3771): the files that LANDED before a refusal are the conversation's `upload` rows too — the page takes
  // them as uploaded and never posts them again, so the refusal road notes them (once: never a second time after the success road's)
  const note = (results) => { if (noted || !results || !results.length) return; noted = true; noteChatUploads(req, results); };
  if (R) {
    try {
      const results = []; landedL = results;
      if (keepWithConv && REMOTE_TEMP_RE.test(String(destDir))) {   // road a, a remote host: its own persistent folder, absolute
        const home = String(await R.fs.home(R.host) || '').replace(/\/+$/, '');
        if (home) { keptFrom = destDir; destDir = `${home}/.vibespace/chat-attachments/${conv}`; await R.fs.mkdir(R.host, destDir); }
      }
      const dir = destDir.endsWith('/') ? destDir : destDir + '/';
      const names = req.files.map((f, i) => clientNames[i] || f.originalname);
      for (const n of names) if (n.includes('..')) throw new Error('Invalid file name: ' + n);
      // B-1db4: without the word, which names stand there — ONE probe for the batch (its read: a probe a file was a round trip a file)
      const standing = !keptFrom && !overwrite ? await R.fs.standsMany(R.host, names.map((n) => dir + n)) : [];
      const placedHere = new Set();
      // a same-named file is numbered ONLY on the kept-with-conversation road (the hub's own folder); elsewhere it is replaced only
      // with the person's word (B-1db4: the explorer, a chat in an ordinary folder — the page asked)
      const rename = keptFrom ? await freeTops(names, async (top) => { try { return !!(await R.fs.stat(R.host, dir + top)); } catch { return false; } }) : (n) => n;
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        const name = rename(names[i]);
        const dest = dir + name;
        const was = keptFrom ? keptUnder(markOf(req), names[i], file.size) : null;   // B-e0c3 (11): placed under this upload's mark already
        if (was) { await fs.promises.unlink(file.path).catch(() => {}); results.push({ ...was }); continue; }
        if (standing[i] || (!keptFrom && !overwrite && placedHere.has(dest))) throw uploadStands(name);   // B-1db4: never replaced without the word (a test, then the writes: that machine's window; one name twice in a batch: the second refused, as this machine's copy refuses it)
        placedHere.add(dest);
        await R.fs.write(R.host, dest, await fs.promises.readFile(file.path));
        await fs.promises.unlink(file.path).catch(() => {});
        results.push({ name, path: dest, size: file.size });
        if (keptFrom) noteKept(markOf(req), names[i], results[results.length - 1]);
      }
      note(results);
      return res.json({ success: true, files: results, ...(keptFrom ? { keptWithConversation: true, keptFrom, dir: destDir } : {}) });
    } catch (e) {
      for (const f of req.files || []) await fs.promises.unlink(f.path).catch(() => { });   // B-e0c3 (主开发 r8361 (e)): off the loop — the finish's file is a link in the staging folder
      note(landedL);
      if (e && e.pullBody && e.pullBody.code === UPLOAD_STANDS) return res.status(409).json({ ...e.pullBody, ...landedBody(landedL, destDir) });   // B-1db4
      return res.status(400).json({ ...fsErrorBody(e), ...landedBody(landedL, destDir) });   // B-7f0b D8: a refusal by code (a file over the device link's line) is worded on the page
    }
  }
  try {
    const results = []; landedL = results;
    let destRoot = path.resolve(expandTilde(destDir)); // chat.uploadDir may be ~/Downloads
    if (keepWithConv && underTempRoot(destRoot, req.app.locals.chatTempRoots || TEMP_ROOTS())) { keptFrom = destRoot; destRoot = path.join(req.app.locals.chatAttachmentsRoot || ATTACH_ROOT, conv, 'files'); }   // road a: kept with the conversation (a gate's root: app.locals.chatAttachmentsRoot)
    // B-fcc7 (read 5): an upload ADDS to its folder — a machine's pull folder that is not mounted refuses it (its multipart destDir
    // is read only here, after multer: the router's pass above saw an empty body); the catch below lets the temp files go
    const pullUp = await require('../machine-mounts.js').pullShadowOfReal(destRoot, { writer: true });   // B-02f6 remainder: the writers' door
    if (pullUp) throw Object.assign(new Error(pullShadowBody(pullUp).error), { status: 503, pullBody: pullShadowBody(pullUp) });
    // dest side may be a mount → all dest-touching fs ops go through SafeFs.
    // The multer temp files live in /tmp (fast, local) — their unlink stays fs.
    landedDir = destRoot;
    await sfs(req).call('mkdir', { path: destRoot }); // ensure target exists (plain-file uploads to a fresh dir)
    // lane chat-attachments-persist: on the KEPT road a same-named file (or folder) is never overwritten — «name (1).ext»;
    // anywhere else a same-named file is replaced only with the person's word (B-1db4: the page asked «Overwrite?»)
    const names = req.files.map((f, i) => clientNames[i] || f.originalname);
    const rename = !keptFrom ? (n) => n : await freeTops(names, async (top) => { const p = path.resolve(destRoot, top); if (p !== destRoot && !p.startsWith(destRoot + path.sep)) return false; try { return !!(await sfs(req).call('exists', { path: p })).exists; } catch { return false; } });
    if (keptFrom) {   // THE LINK beside the files: which conversation they belong to — it outlives the hub's session record
      // B-a09e: the link is ON DISK before the first file is placed (its write is the store writer's): a crash between them leaves a
      // link with no files (nothing to offer for removal), never files with no link (Settings' Remove door would offer them as gone)
      // (its smalls, 主开发 09:18Z): the landing's ANSWER is read — not on disk (rejected, or held past the writer's bound) ⇒ NO file is
      // placed and the upload is refused by name (the person uploads again); the same link already on disk is not written again
      const live = req.app.locals.activeSessions && req.app.locals.activeSessions.get(conv);
      const L = await CA.linkOnDisk(path.dirname(path.dirname(destRoot)), conv, live ? CA.linkOfSession(live) : {});
      if (!L.ok) { const msg = `nothing was uploaded: this conversation's folder link is not on disk yet (${L.why}) — upload again in a moment`; throw Object.assign(new Error(msg), { status: 503, pullBody: { error: msg, code: 'not-on-disk', notOnDisk: true } }); }
    }
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const name = rename(names[i]);
      const dest = path.resolve(destRoot, name);
      // Confine to the chosen folder: a name containing ../ would otherwise
      // silently write outside the upload destination
      if (dest !== destRoot && !dest.startsWith(destRoot + path.sep)) {
        throw new Error(`Invalid file name: ${name}`);
      }
      // For folder uploads, create intermediate directories
      if (preservePaths && name.includes('/')) {
        await sfs(req).call('mkdir', { path: path.dirname(dest) });
      }
      if (keptFrom) {   // road a: into the conversation's own folder as a temp file LINKED to a free name — never overwriting
        const was = keptUnder(markOf(req), names[i], file.size);   // B-e0c3 (11): placed under this upload's mark already ⇒ that file, never a second
        if (was && await sfs(req).call('exists', { path: was.path }).catch(() => false)) { await fs.promises.unlink(file.path).catch(() => { }); results.push({ ...was }); continue; }
        const got = await CA.placeFile(file.path, destRoot, name);
        await fs.promises.unlink(file.path).catch(() => { });
        results.push({ name: got, path: path.join(destRoot, got), size: file.size });
        noteKept(markOf(req), names[i], results[results.length - 1]);
        continue;
      }
      try { await sfs(req).call('copy', { src: file.path, dest, overwrite }); }   // B-1db4: replaced only with the person's word
      catch (e) { if (!overwrite && e && e.code === 'EEXIST') throw uploadStands(name); throw e; }
      await fs.promises.unlink(file.path).catch(() => { });   // B-e0c3 (r8361 (e)): off the loop
      results.push({ name, path: dest, size: file.size });
    }
    note(results);
    res.json({ success: true, files: results, ...(keptFrom ? { keptWithConversation: true, keptFrom, dir: destRoot } : {}) });
  } catch (err) {
    // Clean up remaining multer temp files on failure (they leaked in /tmp)
    for (const f of req.files || []) await fs.promises.unlink(f.path).catch(() => { });   // B-e0c3 (r8361 (e)): off the loop
    note(landedL);
    res.status(err.status || 400).json({ ...(err.pullBody || { error: err.message, ...mergeStopped(err) }), ...landedBody(landedL, landedDir) });   // B-fcc7: a pull folder's refusal keeps its code — r7823 (2): an upload over a file that stops midway, coded (the page words it)
  }
};
router.post('/api/upload', countWire, uploadFiles, uploadPlace);
// B-e0c3 (11): what the kept road placed under this upload's mark (the page's re-send asks before it sends again)
router.post('/api/upload/landed', (req, res) => {
  const e = KEPT_MARKS.get(markOf(req));
  res.json({ landed: e && Date.now() - e.at <= MARK_AGE_MS ? [...e.files.entries()].map(([name, f]) => ({ name, path: f.path, size: f.size })) : [] });
});

// B-e0c3 (主开发 r8015 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD THAT SURVIVES A BREAK. A file of one piece or more goes
// up in pieces the hub counts (src/server/upload-resume.js: the store and its laws); the page goes on from what is held after a break,
// a background, a hub's restart, a reload. The door is today's upload's: none of these routes is in src/door.js (PAGE — the owner's
// cookie when sign-in is on — under the same-origin rule), and the sign-in is the request's own (device-audit byOfReq). The whole is
// placed ONCE, at finish, by the upload's own road above (uploadPlace) from a hard link of the staged whole — the kept road numbers,
// this machine's link(2) never replaces without the word, another machine's write as today — and any refusal keeps the staged whole:
// a name made meanwhile is asked then and its word finishes it (r8019 (3)); another machine's write that broke is asked again, never
// re-sent from the page. The record's fields are the destination judged at start; a piece's query and headers name no path.
const UR = require('../server/upload-resume.js');
const resumeStore = UR.createResume({
  dir: () => HUB_TMP.hubTmpDir('resume', { dataDir: HUB_DATA }),
  freeBytes: async (d) => { const s = await fs.promises.statfs(d); return s.bavail * s.bsize; },
  floorBytes: require('../app-manifest.js').DISK_FLOOR_BYTES,   // the tree's one floor (2 GiB), on this new road only (r8019 (1))
  log: (s) => console.log(s),
});
const resumeWho = (req) => require('../device-audit.js').byOfReq(req);
const resumeRefused = (res, e) => { if (res.headersSent) return; res.status(e && e.status ? e.status : 400).json(e && e.pullBody ? e.pullBody : e && e.code ? { error: e.message, code: e.code, params: e.params || {} } : fsErrorBody(e)); };
// 主开发 r8361 MUST 1 / (f): THE DESTINATION JUDGED AT THE START, as far as it can be, by the roads the finish will take — refused by name
// before an id is minted, never after every piece went up. Another machine: a dialed one (no ssh road) takes the whole in ONE request of
// its device link — what fits is computed as its send point does (src/agentd/client.js fsWrite: the line less the request's own frame,
// three quarters of it); one reached by ssh takes it in one write the hub holds in memory, at most REMOTE_WHOLE_MAX. This machine: the
// kept road is the hub's own folder; else a pull folder not mounted refuses (the writers' door), and the nearest folder that stands must
// be one this hub may write in (a stored storage that is down was refused by the route's own guard above, from the body's destDir)
const RESUME_PATH_SLACK = 1024, RESUME_WIN_LOOK_MS = 3000;   // the device resolves the path (its home, its separators): room kept for it
const resumeJudge = (req) => async (rec) => {
  if (rec.host) {
    const R = rfs(req); if (!R) return;
    const AC = require('../agentd/answer-caps.js');
    // the device link is the file road of a machine DIALED (no ssh road) and of one whose device answers as Windows (src/remote-fs.js
    // write: _win's fsWrite, no second road) — r8391 (7): both take the link's bound; every other machine's write goes by ssh
    let viaLink = false; try { viaLink = R.fs.hosts?.get?.(R.host)?.transport === 'dial'; } catch { viaLink = false; }
    // r8402 (3): that look is BOUNDED (RESUME_WIN_LOOK_MS) — a machine that does not reply never holds the start; then the 512 MiB bound
    // stands and the finish refuses as today
    if (!viaLink && typeof R.fs._win === 'function') { const ms = Number(req.app.locals.resumeWinLookMs) || RESUME_WIN_LOOK_MS; let tm = null; try { viaLink = !!(await Promise.race([R.fs._win(R.host), new Promise((r) => { tm = setTimeout(() => r(null), ms); })])); } catch { viaLink = false; } finally { clearTimeout(tm); } }
    if (viaLink) {
      const most = UR.linkCarryMost(`${rec.destDir}/${rec.name}`, resumeWho(req), AC.LINE_MAX, RESUME_PATH_SLACK);   // r8391 (6): the sender's own arithmetic, one helper
      if (rec.size > most) throw Object.assign(new Error(`a write of ${AC.sizeOf(rec.size)} is over the ${AC.sizeOf(most)} one request to that machine may carry — not sent (control-line-too-large)`), { status: 400, code: 'control-line-too-large', params: { size: AC.sizeOf(rec.size), cap: AC.sizeOf(most) } });
    } else if (rec.size > UR.REMOTE_WHOLE_MAX) {
      throw Object.assign(new Error(`a file of ${AC.sizeOf(rec.size)} is over the ${AC.sizeOf(UR.REMOTE_WHOLE_MAX)} the hub sends to another machine in one write — not sent`), { status: 400, code: 'upload_remote_whole', params: { size: AC.sizeOf(rec.size), max: AC.sizeOf(UR.REMOTE_WHOLE_MAX) } });
    }
    return;
  }
  const destRoot = path.resolve(expandTilde(rec.destDir || os.homedir()));
  if (!rec.uploadDirSet && CA.convOk(String(rec.sessionId || '')) && underTempRoot(destRoot, req.app.locals.chatTempRoots || TEMP_ROOTS())) return;   // the kept road: the hub's own folder
  const pullUp = await require('../machine-mounts.js').pullShadowOfReal(destRoot, { writer: true });
  if (pullUp) throw Object.assign(new Error(pullShadowBody(pullUp).error), { status: 503, pullBody: pullShadowBody(pullUp) });
  // r8391 (4): a storage that does not answer is said as that (its own words), never as «may not write here»; only a refusal of the
  // right to write (EACCES / EPERM / EROFS) is «may not write»
  // r8402 (2): the door's own refusals (a hung path's sentence, status set, no errno) keep their words; a RAW failure of the file call
  // (an errno with a path) never reaches a toast: it is said by its code — upload_dest_unread {dir, why: the errno's code}
  const said = (e, dir) => (e && e.status && !e.errno && !e.syscall ? e : Object.assign(new Error(`${dir} could not be read (${(e && e.code) || 'no answer'}) — nothing was sent`), { status: 503, code: 'upload_dest_unread', params: { dir, why: String((e && e.code) || 'no answer') } }));
  let at = destRoot;
  for (let i = 0; i < 64; i++) { let stands = false; try { const r = await sfs(req).call('exists', { path: at }); stands = !!(r && r.exists); } catch (e) { throw said(e, at); } if (stands) break; const up = path.dirname(at); if (up === at) break; at = up; }
  try { await sfs(req).call('access', { path: at, w: true }); } catch (e) {
    if (e && ['EACCES', 'EPERM', 'EROFS'].includes(e.code)) throw Object.assign(new Error(`this hub may not write in ${at} — nothing was sent`), { status: 400, code: 'upload_dest_unwritable', params: { dir: at } });
    throw said(e, at);
  }
};
// 主开发 r8788: the pod update's quiet rule (U7) counts a transfer in flight through countWire — the routes that carry bytes or place
// the file (the piece, the finish) pass it first; the start, the status and the removal carry nothing and do not. A staged upload AT
// REST holds no pod's quiet: it survives the restart by design (the page goes on from what is held)
router.post('/api/upload/resume/start', async (req, res) => {
  sweepOwnTmp();
  const b = req.body || {};
  try { res.json(await resumeStore.start(resumeWho(req), { ...b, host: req.query.host || b.host || '' }, resumeJudge(req))); } catch (e) { resumeRefused(res, e); }
});
router.put('/api/upload/resume/piece', countWire, async (req, res) => {
  const said = req.get('content-length');
  if (said == null || !/^\d+$/.test(String(said))) return res.status(411).json({ error: 'a piece says its length before its first byte', code: 'upload_piece_size', params: { max: UR.PIECE_MAX } });
  const offset = /^\d+$/.test(String(req.query.offset || '')) ? Number(req.query.offset) : -1;
  try { res.json(await resumeStore.piece(resumeWho(req), String(req.query.id || ''), offset, Number(said), req)); } catch (e) { resumeRefused(res, e); }
});
router.get('/api/upload/resume/status', async (req, res) => {
  try { res.json(await resumeStore.status(resumeWho(req), String(req.query.id || ''))); } catch (e) { resumeRefused(res, e); }
});
router.post('/api/upload/resume/finish', countWire, async (req, res) => {
  let f = null;
  try { f = await resumeStore.finishBegin(resumeWho(req), String(req.query.id || '')); } catch (e) { return resumeRefused(res, e); }
  const r = f.rec, word = r.overwrite || String((req.body || {}).overwrite || '') === '1';   // r8019 (3): the person's word may come now
  // the upload's own road, handed the RECORD's destination and the staged whole as its one file (a request of its own over this one)
  const inner = Object.create(req), own = (k, value) => Object.defineProperty(inner, k, { value, writable: true, enumerable: true, configurable: true });
  own('body', { destDir: r.destDir, sessionId: r.sessionId, uploadDirSet: r.uploadDirSet ? '1' : '', preservePaths: r.preservePaths ? '1' : '', overwrite: word ? '1' : '', fileNames: JSON.stringify([r.name]), uploadMark: r.mark || '' });
  own('query', r.host ? { host: r.host } : {});
  own('files', [{ path: f.link, size: f.size, originalname: r.name }]);
  const out = { code: 200, body: null }, fake = { status(c) { out.code = c; return fake; }, json(o) { out.body = o; return fake; } };
  try { await uploadPlace(inner, fake); } catch (e) { out.code = 500; out.body = fsErrorBody(e); }
  await f.end(out.code === 200 && !!out.body && out.body.success === true, out.body);   // placed ⇒ the upload goes; else the staged whole stays (a Cancel that waited for this end is told which, r8361 (c))
  res.status(out.code).json(out.body);
});
router.delete('/api/upload/resume', async (req, res) => {
  try { res.json(await resumeStore.cancel(resumeWho(req), String(req.query.id || ''))); } catch (e) { resumeRefused(res, e); }
});

// Paste temp hygiene (restart audit #29): a REMOTE host's ~/.vibespace/paste/ was never cleaned by anything — it grew forever.
// Sweep its files older than 24h, fire-and-forget, at most once per hour per host. THIS machine's pastes live in the hub's own
// folder (<tmp>/vibespace-<uid>-<data hash>/paste, B-3767), swept with the rest of that root by HUB_TMP.sweepHubTmp (judged, by
// age). B-5527 (one release after B-3767, 主开发 r590): the legacy leg — a delete by the name prefix claude-paste-* over the SHARED
// temp folder, which reached a sibling scratch hub's files — is retired; nothing here looks at the shared temp folder.
const _pasteSweepAt = new Map(); // hostId → last sweep ts
function sweepPasteTemps(rfsInst, host) {
  if (!host || !rfsInst) return;
  const now = Date.now();
  if (now - (_pasteSweepAt.get(host) || 0) < 60 * 60 * 1000) return;
  _pasteSweepAt.set(host, now);
  // B-3972 (ii-b): the script's own sh may be BusyBox, whose find runs before PATH's (machine 1, measured: the release's «-mmin +1440 -delete»
  // swept nothing there) — POSIX's own predicates: older than a day, each removed by rm (what a GNU or BSD find did, the same files)
  rfsInst._run(host, RC.remoteCommand('find ~/.vibespace/paste -type f -mtime +0 -exec rm -f -- {} + 2>/dev/null || true')).catch(() => {});
}

// THE CLIPBOARD'S POLL (the paste below): how long the clipboard is asked whether it holds the picture — today's bound
const CLIPBOARD_POLL_MS = 5000;
/** macOS: the pasted picture onto the clipboard (osascript) through the hub's starter — its whole env built HERE (the service
 *  env; the old road gave it the hub's whole env, its secrets included) */
function macClipboardWrite(starter, tmpPath) {
  return starter.run('osascript', ['-e', `set the clipboard to (read POSIX file "${tmpPath}" as «class PNGf»)`], { timeoutMs: 5000, capture: true, wholeEnv: true, env: serviceEnv(process.env) });
}
/** a picture the clipboard never took, BY NAME (the terminal words the code): the program missing, the display not opened, or no
 *  picture in time — from the last read's own answer */
function clipboardWhy(r, display) {
  if (r && r.error === 'ENOENT') return { code: 'clipboard_no_program', words: `the clipboard program is not installed on the machine VibeSpace runs on` };
  // r1090: the HELPER could not ask (the starter down, restarting, never answering) — its own fault, never the clipboard's
  if (r && r.unknown) return { code: 'clipboard_no_helper', words: 'could not ask the clipboard (the helper process did not answer) — paste again' };
  if (r && /can't open display/i.test(String(r.stderr || ''))) return { code: 'clipboard_no_display', words: `the display ${display || '(none)'} could not be opened for the clipboard` };
  return { code: 'clipboard_not_taken', words: 'the clipboard did not take the picture in time' };
}
// Paste image from clipboard → save to temp file + set X clipboard via xclip
router.post('/api/paste-image', async (req, res) => {
  try {
    const { dataUrl, sessionId } = req.body; // "data:image/png;base64,..."
    if (!dataUrl || !dataUrl.startsWith('data:image/')) return res.status(400).json({ error: 'Not an image' });
    const match = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!match) return res.status(400).json({ error: 'Invalid data URL' });
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const mimeType = `image/${match[1]}`;
    const buf = Buffer.from(match[2], 'base64');
    // REMOTE terminal session (B-65ec): the CLI reads the clipboard ON ITS OWN
    // machine — the local xclip dance below can never reach it. Instead land
    // the image as a file on the host and hand the client the remote path to
    // TYPE into the PTY (the drag-drop model). Server-side host resolution:
    // the session object is authoritative (client openSpec can lag).
    const sess = sessionId && req.app.locals.activeSessions?.get?.(String(sessionId));
    if (sess?.host) {
      const rfsInst = remoteFsFor(req);
      if (!rfsInst) return res.status(500).json({ error: 'remote fs unavailable' });
      const remotePath = `~/.vibespace/paste/paste-${Date.now()}.${ext}`;
      await rfsInst.mkdir(sess.host, '~/.vibespace/paste');
      await rfsInst.write(sess.host, remotePath, buf);
      sweepPasteTemps(rfsInst, sess.host);
      return res.json({ ready: true, remotePath });
    }
    // B-3767: the paste lands in THIS hub's own temp folder (never the shared root, where any user could read it)
    sweepOwnTmp();
    const pasteDir = await HUB_TMP.hubTmpDir('paste', { dataDir: HUB_DATA });
    if (!pasteDir.dir) return res.status(500).json({ error: `the paste's temp folder: ${pasteDir.why}`, code: 'hub_tmp_refused' });
    const tmpPath = path.join(pasteDir.dir, `claude-paste-${Date.now()}.${ext}`);
    await fs.promises.writeFile(tmpPath, buf);   // B-3767 follow-up: off the loop (a reader's should); swept by sweepOwnTmp above (B-5527)
    // Set system clipboard with image — macOS uses osascript, Linux uses xclip
    // B-323e's family, 主开发 r1066 — the paste's own site: the clipboard's READS (the poll below, every 200 ms for up to 5 s) and
    // macOS's one write run through the hub's STARTER (src/server/child-starter.js: a small process forks them, never the hub; each
    // awaited, each bounded, its env the one this route built) — they no longer hold the hub's loop. A poll that runs out re-probes
    // the display ONCE and awaits it (req.app.locals.refreshXEnv → src/x-env.js, 主开发 r7303: off the loop too — every child
    // through the starter, one deadline for the whole probe, one probe at a time).
    // The program that OWNS the clipboard (xclip: it lives until another program takes the clipboard, by design) is started as before.
    // A picture the clipboard never takes is ANSWERED BY NAME within the same bound (`code` + `error`; the terminal words it) — before,
    // the answer was a silent `ready: false`; a read that finds NO program answers that at once (no further read, no re-probe)
    const isMac = process.platform === 'darwin';
    const starter = childStarter();
    try {
      if (isMac) {
        const r = await macClipboardWrite(starter, tmpPath);
        if (r && r.code === 0 && !r.timedOut && !r.unknown) res.json({ path: tmpPath, ready: true });
        else { const why = clipboardWhy(r, null); res.json({ path: tmpPath, ready: false, code: why.code, error: why.words }); }
      } else {
        // Use the display the server PROBED at startup (app.locals.xEnv) — the
        // inherited DISPLAY is often stale, and XWayland needs the compositor's
        // XAUTHORITY cookie or xclip fails with "Can't open display". If the
        // cycle fails, re-probe ONCE and retry: a compositor restart rotates
        // the cookie out from under a long-running server (real incident).
        const attempt = (retriesLeft) => {
          const xEnv = req.app.locals.xEnv || {};
          // xclip's env is BUILT (lane spawn-env-debts): it lives until another app takes the clipboard — the service list
          // + the display it pastes to and its cookie, chosen exactly as before (the probed one, else the inherited one:
          // detectXDisplay's '' cookie candidate IS the inherited XAUTHORITY), never the hub's tokens
          const clipEnv = serviceEnv(process.env, { add: { DISPLAY: xEnv.DISPLAY || process.env.DISPLAY || ':0', XAUTHORITY: xEnv.XAUTHORITY || process.env.XAUTHORITY || null } });
          const cp = spawn('bash', ['-c', `cat "${tmpPath}" | xclip -selection clipboard -t ${mimeType}`], {
            env: clipEnv, detached: true, stdio: 'ignore',
          });
          cp.on('error', (e) => console.warn(`[files] the clipboard helper could not be started: ${(e && e.code) || e}`));   // ckpt61 cure 2: the hub survives a start that fails (the road's own failure words owed: the next unit)
          cp.unref();
          const pollStart = Date.now(), pollFor = Number(req.app.locals.clipboardPollMs) > 0 ? Number(req.app.locals.clipboardPollMs) : CLIPBOARD_POLL_MS;   // a suite's seam: its own shorter bound
          let last = null;
          const poll = async () => {
            try {
              last = await starter.run('xclip', ['-selection', 'clipboard', '-t', 'TARGETS', '-o'], { timeoutMs: 1000, capture: true, wholeEnv: true, env: clipEnv });
              if (last && last.code === 0 && String(last.stdout || '').includes('image/')) return res.json({ path: tmpPath, ready: true });
              // r1090: the program is not there — said AT ONCE (no further read, no re-probe: neither can bring it)
              if (last && last.error === 'ENOENT') { const why = clipboardWhy(last, clipEnv.DISPLAY); return res.json({ path: tmpPath, ready: false, code: why.code, error: why.words }); }
            } catch { }
            if (Date.now() - pollStart < pollFor) return void setTimeout(poll, 200);
            if (retriesLeft > 0 && req.app.locals.refreshXEnv) {
              await req.app.locals.refreshXEnv();
              return attempt(retriesLeft - 1);
            }
            const why = clipboardWhy(last, clipEnv.DISPLAY);
            res.json({ path: tmpPath, ready: false, code: why.code, error: why.words });
          };
          setTimeout(poll, 300);
        };
        attempt(1);
      }
    } catch {
      res.json({ path: tmpPath, ready: false });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Quote-aware CSV field split (commas inside "..." stay in one field,
// "" unescapes to "). Embedded newlines inside quotes are not supported —
// the endpoint streams line-by-line by design.
function splitCsvLine(line, sep) {
  const out = [];
  let cur = '', inQ = false, wasQuoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = false;
      } else cur += ch;
    } else if (ch === '"' && cur === '') {
      inQ = true; wasQuoted = true;
    } else if (ch === sep) {
      out.push(wasQuoted ? cur : cur.trim()); cur = ''; wasQuoted = false;
    } else cur += ch;
  }
  out.push(wasQuoted ? cur : cur.trim());
  return out;
}

// CSV/TSV row-range read. The line-scan (offset/limit/sep threaded through)
// runs in the SafeFs pool via the csvRange op — a SYNC port of the old
// streaming reader that returns the identical response shape — so a huge or
// mount-backed CSV never touches the main thread. Handles arbitrarily large
// files by chunked reads inside the worker.
router.get('/api/file/csv', async (req, res) => {
  const R = rfs(req);
  let filePath;
  try { filePath = R ? await remoteToLocalTmp(R, remotePath(req.query.path), 64 * 1024 * 1024) : safePath(req.query.path); }
  catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
  const offset = parseInt(req.query.offset) || 0;
  const limit = parseInt(req.query.limit) || 100;
  const sep = req.query.sep || ',';
  try {
    const r = await sfs(req).call('csvRange', { path: filePath, offset, limit, sep });
    res.json(r);
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }
});

// Format code via server-side CLI tools (for languages not supported by Prettier). 主开发 r18183 (1): THE FORMATTER RUNS BESIDE THE
// LOOP — it was a synchronous start (the hub stood still for its whole run, 10 s at the most, 20 s where Python's second program is
// tried after the first). It rides the hub's starter, the text on its stdin; the program, its arguments and its 10 s are as before, and
// so are the words of a failure. What is new: a text over FORMAT_MAX is refused, in or out, and a run that was cut (its bound of time or
// of size, a signal) is a failure — part of a file is never handed back as the file formatted (it was, from the 1 MiB default on).
const FORMAT_MS = 10000, FORMAT_MAX = 4 * 1024 * 1024;
const FORMAT_ENV = ['PATH', 'CARGO_HOME', 'RUSTUP_HOME', 'RUSTUP_TOOLCHAIN', 'XDG_CONFIG_HOME', 'XDG_CACHE_HOME', 'PYTHONPATH'];   // where the programs and their own settings are (rustfmt is rustup's shim)
const FORMATTERS = {   // tried in this order: the next one when the one before it gave no text
  python: [['ruff', ['format', '-']], ['black', ['-', '-q', '--fast']]],
  shell: [['shfmt', ['-']]],
  go: [['gofmt', []]],
  rust: [['rustfmt', ['--edition', '2021']]],
};
async function runFormatter(cmd, args, code) {
  const envAdd = {}; for (const k of FORMAT_ENV) if (process.env[k]) envAdd[k] = process.env[k];
  const r = await childStarter().run(cmd, args, { timeoutMs: FORMAT_MS, maxBuffer: FORMAT_MAX, capture: true, input: code, envAdd });
  const no = (words, missing = false) => Object.assign(new Error(words), { missing });
  if (!r || r.unknown) throw no(`${cmd} gave no answer`);
  if (r.started === false) throw no(`spawnSync ${cmd} ${r.error || 'failed'}`, r.error === 'ENOENT');
  if (r.overflow) throw no('the formatted text is over 4 MB: nothing changed');
  if (r.timedOut) throw no(`spawnSync ${cmd} ETIMEDOUT`);
  if (r.code === 0 || (r.code != null && r.stdout)) return r.stdout;   // some formatters return non-zero but still output
  throw no(r.stderr || `Command failed: ${[cmd, ...args].join(' ')}`);
}
// ONE AT A TIME FOR A FILE: a second press (another window, another person) waits for the one before it; whoever has gone meanwhile (the
// editor closed) starts nothing. Two files are formatted side by side. The file → the end of its last press, dropped at that end
const formatsOut = new Map();
router.post('/api/format', async (req, res) => {
  const { code, language, filePath, host } = req.body || {};
  if (!code || !language) return res.status(400).json({ error: 'code and language required' });
  const tries = Object.hasOwn(FORMATTERS, language) ? FORMATTERS[language] : null;
  if (!tries) return res.status(400).json({ error: `No server-side formatter for ${language}` });
  if (typeof code !== 'string' || Buffer.byteLength(code) > FORMAT_MAX) return res.status(422).json({ error: 'the text is over 4 MB: too large to format here' });
  let gone = false; res.on('close', () => { gone = true; });
  const key = typeof filePath === 'string' && filePath ? JSON.stringify([String(host || ''), filePath]) : null, before = key && formatsOut.get(key);
  let done; const mine = new Promise((r) => { done = r; });
  if (key) formatsOut.set(key, mine);
  try {
    if (before) await before;
    let formatted = null, said = null;
    for (const [cmd, args] of tries) {
      if (gone) return;
      try { formatted = await runFormatter(cmd, args, code); break; }
      catch (e) { if (!said || !e.missing || said.missing) said = e; }   // the last one's words — a program that is not there never speaks over one that answered
    }
    if (gone) return;
    if (formatted !== null) return res.json({ formatted });
    res.status(422).json({ error: said.message.split('\n')[0].substring(0, 200) || 'Format failed' });
  } finally { done(); if (key && formatsOut.get(key) === mine) formatsOut.delete(key); }
});


// ── Archive operations (zip / tar family via system tools) ──
// All subprocess calls use execFile with arg arrays — no shell interpolation.
const { execFile } = require('child_process');

function archiveType(p) {
  const n = p.toLowerCase();
  if (n.endsWith('.zip')) return 'zip';
  if (n.endsWith('.tar') || n.endsWith('.tar.gz') || n.endsWith('.tgz')
    || n.endsWith('.tar.bz2') || n.endsWith('.tbz2') || n.endsWith('.tar.xz') || n.endsWith('.txz')) return 'tar';
  return null;
}

// r11815 (r11812 M2 on THIS machine): which tar runs here is told by its OWN version line, ONCE — the starter's child (off the loop),
// bounded 5 s; an ask that did not answer is not kept. Only GNU tar's «1» at a create is a finished archive (a file changed while it
// was read); any other tar ends 1 for any error (bsdtar, busybox)
let _gnuTar = null, _gnuTarAsk = null;
function gnuTarHere() {
  if (_gnuTar !== null) return Promise.resolve(_gnuTar);
  _gnuTarAsk = _gnuTarAsk || childStarter().run('tar', ['--version'], { timeoutMs: 5000, capture: true, envAdd: { PATH: process.env.PATH || '' } })
    .then((r) => { if (!r || r.timedOut || r.overflow || r.unknown) return false; _gnuTar = r.code === 0 && /GNU tar/.test(String(r.stdout || '')); return _gnuTar; }, () => false)
    .finally(() => { _gnuTarAsk = null; });
  return _gnuTarAsk;
}

// Create an archive from files/folders that share one parent directory.
// Runs with cwd = parent so the archive holds clean relative paths.
router.post('/api/archive', async (req, res) => {
  const { paths, dest, overwrite } = req.body || {};
  if (!Array.isArray(paths) || !paths.length || !dest) return res.status(400).json({ error: 'paths[] and dest required' });
  const R = rfs(req);
  if (R) {
    try {
      const parent = path.posix.dirname(remotePath(paths[0]));
      const names = paths.map(p => path.posix.basename(p));
      const made = await R.fs.makeArchive(R.host, remotePath(dest), parent, names);
      return res.json({ success: true, dest, ...(made && made.warnings ? { warnings: made.warnings } : {}) });   // r11812 M2: made, and what the archiver said it left out or changed
    } catch (e) { return res.status(400).json(fsErrorBody(e)); }
  }
  const absPaths = paths.map(safePath);
  const destPath = safePath(dest);
  const parent = path.dirname(absPaths[0]);
  if (!absPaths.every(p => path.dirname(p) === parent)) return res.status(400).json({ error: 'all paths must share one parent directory' });
  const names = absPaths.map(p => path.basename(p));
  // dest existence/cleanup on a mount → SafeFs; the zip/tar work is a child
  // process (kept as-is — child procs don't touch the libuv pool).
  try {
    if ((await sfs(req).call('exists', { path: destPath })).exists) {
      if (!overwrite) return res.status(409).json({ error: 'exists', dest: destPath });
      await sfs(req).call('unlink', { path: destPath });
    }
  } catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
  const type = archiveType(destPath);
  let cmd, args;
  // r11841 (r11685's law, on THIS machine): A NAME IS NEVER AN OPTION OF THE PROGRAM IT IS HANDED TO — a selected file another party
  // named «--logfile-path=…» or «--checkpoint-action=exec=…» is a member, never a command: zip's names ride behind «./» (zip stores them
  // without it), tar's after its end-of-options mark «--», and a name beginning with «@» behind «./» (bsdtar reads one as another archive);
  // r11844: and zip reads no name as a PATTERN («-nw»): a selected «a[1].txt» is that file, never «a1.txt» in its place
  if (type === 'zip') { cmd = 'zip'; args = ['-r', '-q', '-y', '-nw', destPath, ...names.map((n) => './' + n)]; }
  else if (type === 'tar') {
    const n = destPath.toLowerCase();
    const flag = n.endsWith('.tar') ? '-cf' : (n.endsWith('.bz2') || n.endsWith('.tbz2')) ? '-cjf' : (n.endsWith('.xz') || n.endsWith('.txz')) ? '-cJf' : '-czf';
    cmd = 'tar'; args = [flag, destPath, '--', ...names.map((x) => (x.startsWith('@') ? './' + x : x))];
  } else return res.status(400).json({ error: 'dest must end in .zip, .tar, .tar.gz/.tgz, .tar.bz2 or .tar.xz' });
  execFile(cmd, args, { cwd: parent, timeout: 10 * 60 * 1000, maxBuffer: 8 * 1024 * 1024 }, async (err, out, stderr) => {
    // r11815: AN ARCHIVE ITS ARCHIVER FINISHED IS MADE — its own «finished, with something left out or changed» end (zip's 18, GNU
    // tar's 1 at a create) lands it as the release's other machine did, and the answer says made with the program's words and the
    // size; every other end as before (the archive removed, the program's first line the act's error)
    const end = err && typeof err.code === 'number' && !err.killed ? err.code : null;   // the program's own end (never a bound or a start that failed)
    const finished = !err || (type === 'zip' && end === 18) || (type === 'tar' && end === 1 && await gnuTarHere());
    if (!finished) { try { await sfs(req).call('unlink', { path: destPath }); } catch {} return res.status(400).json({ error: (stderr || err.message).split('\n')[0] }); }
    let size = 0; try { size = (await sfs(req).call('stat', { path: destPath })).size; } catch {}
    const said = archiveSaid(`${out || ''}\n${stderr || ''}`) || (end === 18 ? 'zip ended 18: it could not read some of the files and left them out' : end === 1 ? 'tar ended 1: some files changed while they were being archived' : '');
    res.json({ success: true, dest: destPath, size, ...(said ? { warnings: said } : {}) });
  });
});

// List archive contents (preview without extracting)
router.get('/api/archive/list', async (req, res) => {
  const R = rfs(req);
  if (R) { try { return res.json(await R.fs.archiveList(R.host, remotePath(req.query.path))); } catch (e) { return res.status(400).json(fsErrorBody(e)); } }
  const fp = safePath(req.query.path || '');
  const type = archiveType(fp);
  if (!type) return res.status(400).json({ error: 'unsupported archive type' });
  try { if (!(await sfs(req).call('exists', { path: fp })).exists) return res.status(404).json({ error: 'not found' }); }
  catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
  const opts = { timeout: 60000, maxBuffer: 64 * 1024 * 1024 };
  // ONE parser for local and remote listings (src/remote-fs.js
  // parseArchiveListing) — the shapes drifted once and crashed the remote
  // archive viewer (B-b87b); sharing the implementation retires the class.
  if (type === 'zip') {
    execFile('unzip', ['-l', '-qq', fp], opts, (err, out) => {
      if (err) return res.status(400).json({ error: 'failed to read zip: ' + (err.message || '').split('\n')[0] });
      res.json({ ...parseArchiveListing('zip', out), type });
    });
  } else {
    execFile('tar', ['-tvf', fp], opts, (err, out) => {
      if (err) return res.status(400).json({ error: 'failed to read tar: ' + (err.message || '').split('\n')[0] });
      res.json({ ...parseArchiveListing('tar', out), type });
    });
  }
});

// Extract ONE entry to a temp file and return its path — the client then opens
// it through the normal viewer pipeline (editor / image / pdf / …).
router.post('/api/archive/extract-entry', (req, res) => {
  const { path: ap, entry } = req.body || {};
  if (!ap || !entry) return res.status(400).json({ error: 'path and entry required' });
  if (entry.endsWith('/')) return res.status(400).json({ error: 'cannot open a directory entry' });
  // Remote archives (B-b87b): extract the entry OFF the host into a local
  // temp file — the viewer pipeline that opens it is local by definition.
  const R = rfs(req);
  if (R) {
    const rTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'webui-archive-'));
    const rOut = path.join(rTmp, path.basename(entry) || 'entry');
    return R.fs.archiveExtractEntry(R.host, remotePath(ap), entry, rOut)
      .then((r) => res.json({ path: rOut, size: r.size }))
      .catch((e) => { try { fs.rmSync(rTmp, { recursive: true }); } catch {} res.status(e.status || 400).json(fsErrorBody(e)); });
  }
  const fp = safePath(ap);
  const type = archiveType(fp);
  if (!type) return res.status(400).json({ error: 'unsupported archive type' });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'webui-archive-'));
  const outPath = path.join(tmpDir, path.basename(entry) || 'entry');
  // ckpt61 cure 3 — THE LAW, widened: ANY stream the hub opens on these roads has its error listener before anything that can
  // throw (a full file table fails its open on a later tick: unheard, the hub ended); r10638: by the very next statement
  let outErr = null;
  const outStream = fs.createWriteStream(outPath);
  outStream.on('error', (e) => { outErr = outErr || e; });
  let cmd, args;
  if (type === 'zip') {
    // unzip treats [ ] * ? as globs — escape for a literal member name
    const literal = entry.replace(/([\[\]*?])/g, '\\$1');
    cmd = 'unzip'; args = ['-p', fp, literal];
  } else { cmd = 'tar'; args = ['-xOf', fp, entry]; }
  // spawn (not execFile): execFile buffers stdout internally and maxBuffer
  // kills the child — for streaming, pipe from a spawned process instead
  const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'ignore'] });
  child.on('error', (e) => console.warn(`[files] an archive entry's reader could not be started: ${(e && e.code) || e}`));   // ckpt61 cure 2: the hub survives a start that fails (the road's own failure words owed: the next unit)
  if (!child.stdout) { try { outStream.destroy(); } catch {} try { fs.rmSync(tmpDir, { recursive: true }); } catch {} return res.status(503).json({ error: 'the archive could not be read now (its reader did not start)' }); }   // ckpt61 cure 3
  child.stdout.pipe(outStream);
  let written = 0, killed = false;
  const CAP = 200 * 1024 * 1024;
  const timer = setTimeout(() => { killed = true; child.kill(); }, 120000);
  child.stdout.on('data', (c) => { written += c.length; if (written > CAP && !killed) { killed = true; child.kill(); } });
  child.on('close', (code) => {
    clearTimeout(timer);
    if (killed) { try { fs.rmSync(tmpDir, { recursive: true }); } catch {} return res.status(413).json({ error: 'entry too large (>200MB)' }); }
    if (code !== 0) { try { fs.rmSync(tmpDir, { recursive: true }); } catch {} return res.status(400).json({ error: `extract failed (exit ${code})` }); }
    if (outErr) { try { fs.rmSync(tmpDir, { recursive: true }); } catch {} return res.status(503).json({ error: `the entry could not be written (${outErr.code || outErr.message})` }); }   // ckpt61 cure 3
    outStream.end(() => res.json({ path: outPath, size: written }));
  });
});

// Extract a whole archive into dest
// ── Async extraction ops with progress (2.111.18) ──
// POST /api/archive/extract with progress:1 returns {opId} immediately; the
// extraction runs detached from the request with a per-entry counter (total
// from a streamed listing pass), polled via GET /api/archive/extract-status.
// A big archive used to hold the HTTP request for minutes with zero feedback.
const extractOps = new Map(); // opId → {done,total,status,error,dest,child}
// ── Interrupted-extraction journal (restart audit #23): a server death mid-
// extraction truncates the file being inflated at that instant, and the
// natural retry posts overwrite:false → unzip -n / tar -xk SKIP the truncated
// (existing) file and report success — silent corruption surviving the visible
// recovery. Persist archive+dest across restarts: a re-extract into a
// journaled dest escalates to overwrite so the fresh pass rewrites (repairs)
// every file from the archive; the entry clears only on clean completion. ──
const EXTRACT_JOURNAL_AT = { file: path.join(__dirname, '..', '..', 'data', 'extract-journal.json') };   // the suites' seam moves it (router.__extractJournal.at)
// r3333 unit 2 (lane lg-group-parents, the store-read family): THE JOURNAL IS HELD when it cannot be read — never «no extraction
// was cut short». It is read ONCE (at its first use, the one sync read as before) through the family's helper
// (src/store-read-hold.js), kept in memory, read again OFF the loop while held, lifted with no restart:
//   · HELD (a read that failed): every local extraction is refused BY NAME before anything starts — no folder made, no mark,
//     no spawn — a mark cannot be written while held, so an extraction that is cut short would be lost to the next retry
//   · TORN BYTES: kept aside ONCE, then it starts empty — and for the rest of this run an extraction into a folder that already
//     holds something is refused by name (whether an earlier one into it was cut short is unknown: the journal's silence calls
//     nothing whole); a NEW or EMPTY folder cannot hold a cut-short file, so that one goes on (the page offers no «Overwrite»)
//   · nothing is written over the file while held (the helper's writable())
const SR = require('../store-read.js');
const SRH = require('../store-read-hold.js');   // the family's hold (one read again off the loop, torn bytes kept aside once)
const EXTRACT_JOURNAL_WORDS = 'the extraction journal could not be read, so it is not known whether an earlier extraction into this folder was cut short — try again when it reads (it is read again by itself)';
const EXTRACT_TORN_WORDS = 'the extraction journal\'s earlier record did not parse (it is kept aside), so it is not known whether an earlier extraction into this folder was cut short — extract it into a new or empty folder';
// B-574d (lane nl-journals): a mark that could not reach the disk starts NOTHING — the extraction it guards would be lost to the next retry
const EXTRACT_UNWRITTEN_WORDS = 'the extraction journal could not be written, so an extraction cut short here could not be repaired by a later one — nothing was extracted; try again when VibeSpace can write its data folder again';
const FCJ = require('../fd-close.js');   // B-574d: the tree's one synced replace (renameSynced) — the journal's mark is on disk before the spawn
let journalNoSyncSaid = false;   // a file system that does no sync at all: said once (the mark still lands)
// B-ae8c (r12020 (E)): the once-guard stands APART from the journal's writer, so the writer is handed on whole — the words it says are
// src/fd-close.js's own (the place named by the caller, a code), read in that file by the journal-names census
const sayOnce = (f) => (w) => { if (journalNoSyncSaid) return; journalNoSyncSaid = true; f(w); };
const journalValid = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
let extractJournal = null, journalHold = null, journalTorn = false;
function journalLoad() {
  if (journalHold) return;
  journalHold = SRH.create({ file: EXTRACT_JOURNAL_AT.file, valid: journalValid, aside: (mark) => `${EXTRACT_JOURNAL_AT.file}.corrupt-${mark}`, words: () => EXTRACT_JOURNAL_WORDS, code: 'extract_journal_unread', log: (m) => console.warn(`[extract] ${m}`),
    onLift: (v, f) => { extractJournal = journalValid(v) ? v : {}; if (f && f.setAside) journalTorn = true; } });
  let read; try { read = { text: fs.readFileSync(EXTRACT_JOURNAL_AT.file, 'utf-8') }; } catch (error) { read = { error }; }
  const a = SR.storeAnswer(read, { valid: journalValid });
  const st = journalHold.start(a);
  extractJournal = st === 'data' ? a.value : st === 'missing' ? {} : null;
}
/** the refusal of a local extraction while the journal is HELD — null: it goes on */
function extractJournalRefusal() {
  journalLoad();
  return journalHold.held() ? { error: EXTRACT_JOURNAL_WORDS, code: 'extract_journal_unread' } : null;
}
/** torn in this run: only a new or empty folder goes on — `names` = the folder's listing ([] when it is not there; null: unread) */
function extractTornRefusal(names) {
  if (!journalTorn) return null;
  return Array.isArray(names) && !names.length ? null : { error: EXTRACT_TORN_WORDS, code: 'extract_journal_torn' };
}
function readExtractJournal() { journalLoad(); return extractJournal || {}; }
function writeExtractJournal(j) {
  // B-574d (lane nl-journals): THE MARK IS ON DISK BEFORE ITS NAME POINTS AT IT — its temp written, SYNCED, closed, then renamed (src/
  // fd-close.js renameSynced): after a power cut the next start reads the mark (#23), never a name over no bytes. A write that fails
  // (the sync, the close, the rename) is a FAILED WRITE — false, and the memory keeps what the disk holds: a start is refused by its
  // caller; a clear takes the memory anyway (the extraction ended whole — clearExtractMark). A file system that does no sync lands it, said once.
  // Never over a held journal (nothing written over a file that could not be read).
  if (!journalHold || !journalHold.writable('a mark of the extraction journal')) return;
  const f = EXTRACT_JOURNAL_AT.file;
  // NO TEMP LEFT on any road: the door removes its temp on a failed write, sync, close or rename (r4938)
  try { FCJ.renameSynced(f + '.tmp', f, JSON.stringify(j), { where: '[extract] the extraction journal', say: sayOnce((w) => console.warn(w)) }); }
  catch (e) { console.warn(`[extract] the extraction journal could not be written (${(e && e.code) || (e && e.message) || e})`); return false; }
  extractJournal = j;
  return true;
}
function markExtractStart(fp, destDir) {
  const j = { ...readExtractJournal() };
  j[fp + '\n' + destDir] = Date.now();
  const keys = Object.keys(j);
  if (keys.length > 200) for (const k of keys.sort((a, b) => j[a] - j[b]).slice(0, keys.length - 200)) delete j[k];
  return writeExtractJournal(j) === true;   // B-574d: false = the mark is not on disk (a failed write, or a held journal) — its caller starts nothing
}
function clearExtractMark(fp, destDir) {
  const j = { ...readExtractJournal() };
  if ((fp + '\n' + destDir) in j) {
    delete j[fp + '\n' + destDir];
    // B-574d: an extraction that ENDED WHOLE is known whole in this run even when its clear did not reach the disk — the memory takes
    // the clear (a later extraction into that folder is never turned into an overwrite in this run, over the person's edits since);
    // the mark left on disk goes at the journal's next write (every write is the whole journal)
    if (writeExtractJournal(j) === false) { extractJournal = j; console.warn('[extract] an ended extraction\'s mark stays on disk until the journal\'s next write'); }
  }
}
function hadInterruptedExtract(fp, destDir) {
  return (fp + '\n' + destDir) in readExtractJournal();
}
router.get('/api/archive/extract-status', (req, res) => {
  const op = extractOps.get(String(req.query.id || ''));
  if (!op) return res.status(404).json({ error: 'unknown op' });
  res.json({ done: op.done, total: op.total, status: op.status, error: op.error, dest: op.dest, code: op.code, params: op.params });
});
router.delete('/api/archive/extract-status', (req, res) => {
  const op = extractOps.get(String(req.query.id || ''));
  if (!op) return res.status(404).json({ error: 'unknown op' });
  op.status = 'cancelled';
  try { op.child?.kill('SIGTERM'); } catch {}
  res.json({ success: true });
});

router.post('/api/archive/extract', async (req, res) => {
  const { path: ap, dest, overwrite } = req.body || {};
  if (!ap || !dest) return res.status(400).json({ error: 'path and dest required' });
  const R = rfs(req);
  if (R) {
    // Remote extraction runs as the SAME polled op as local: the synchronous
    // call held the request for up to 5 minutes (RemoteFs timeoutMs) with zero
    // client feedback — the pre-2.111.18 "frozen for minutes" bug, remote-only.
    // No per-entry count is available (one ssh command, nothing to tally), so
    // the op stays indeterminate: total 0, status running → done/error.
    if (req.body.progress) {
      const opId = 'ex-' + require('crypto').randomBytes(6).toString('hex');
      const op = { done: 0, total: 0, status: 'running', error: null, dest: String(dest), child: null };
      extractOps.set(opId, op);
      res.json({ success: true, opId });
      R.fs.archiveExtract(R.host, remotePath(ap), remotePath(dest))
        .then(() => { if (op.status !== 'cancelled') op.status = 'done'; })
        .catch((e) => { if (op.status !== 'cancelled') { op.status = 'error'; op.error = String(e.message || e).split('\n')[0]; Object.assign(op, fsErrorBody(e), { error: op.error }); } })
        .finally(() => setTimeout(() => extractOps.delete(opId), 5 * 60 * 1000).unref());   // unref: a finished op's table entry never holds a process (B-fcc7's find)
      return;
    }
    try { return res.json(await R.fs.archiveExtract(R.host, remotePath(ap), remotePath(dest))); } catch (e) { return res.status(400).json(fsErrorBody(e)); }
  }
  const fp = safePath(ap);
  const destDir = safePath(dest);
  const type = archiveType(fp);
  if (!type) return res.status(400).json({ error: 'unsupported archive type' });
  { const refused = extractJournalRefusal(); if (refused) return res.status(503).json(refused); }   // r3333 unit 2: before any folder, mark or spawn
  if (journalTorn) {   // r3333 unit 2: the journal was torn in this run — only a new or empty folder (it cannot hold a cut-short file)
    let names = null;
    try { ({ entries: names } = await sfs(req).call('readdirNames', { path: destDir })); } catch (e) { names = e && e.code === 'ENOENT' ? [] : null; }
    const refused = extractTornRefusal(names); if (refused) return res.status(503).json(refused);
  }
  try { await sfs(req).call('mkdir', { path: destDir }); } catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
  // #23: a prior extraction of this archive into this dest was interrupted —
  // its truncated files EXIST, so skip-existing would silently keep them.
  // Escalate to overwrite: the fresh pass only rewrites the archive's own
  // entries, repairing any truncated survivors.
  const effOverwrite = !!overwrite || hadInterruptedExtract(fp, destDir);
  if (req.body.progress) {
    const opId = 'ex-' + require('crypto').randomBytes(6).toString('hex');
    const op = { done: 0, total: 0, status: 'listing', error: null, dest: destDir, child: null };
    extractOps.set(opId, op);
    res.json({ success: true, opId });
    const lineCounter = (onLine) => {
      let rem = '';
      return (d) => { const parts = (rem + d.toString()).split('\n'); rem = parts.pop(); onLine(parts.filter(Boolean).length); };
    };
    const startExtract = () => {
      if (op.status === 'cancelled') return;
      op.status = 'running';
      // #23: journal BEFORE spawning (on disk — B-574d); cleared only on clean completion. A mark not written starts nothing, by name
      if (!markExtractStart(fp, destDir)) { Object.assign(op, { status: 'error', error: EXTRACT_UNWRITTEN_WORDS, code: 'extract_journal_unwritten' }); setTimeout(() => extractOps.delete(opId), 5 * 60 * 1000).unref(); return; }
      const args = type === 'zip'
        ? [effOverwrite ? '-o' : '-n', fp, '-d', destDir]          // verbose by default: one " inflating:" line per entry
        : [effOverwrite ? '-xvf' : '-xvkf', fp, '-C', destDir];    // -v: one line per entry
      const child = spawn(type === 'zip' ? 'unzip' : 'tar', args);
      op.child = child;
      const bump = lineCounter((n) => { op.done = op.total ? Math.min(op.done + n, op.total) : op.done + n; });
      let errTail = '';
      child.stdout.on('data', bump);
      child.stderr.on('data', (d) => { errTail = (errTail + d.toString()).slice(-2000); bump(d); });
      child.on('error', (e) => { op.status = 'error'; op.error = e.message; });
      child.on('close', (code) => {
        if (op.status === 'cancelled') { setTimeout(() => extractOps.delete(opId), 60000); return; }
        // tar -k exits non-zero on already-existing files (skip semantics);
        // unzip exit 1 = warnings only — both are success for our purposes.
        const ok = code === 0 || (type === 'zip' && code === 1) || (type !== 'zip' && !effOverwrite && /(already |: File )exists/i.test(errTail));
        if (ok) { op.status = 'done'; if (op.total) op.done = op.total; clearExtractMark(fp, destDir); }
        else { op.status = 'error'; op.error = (errTail.split('\n').filter(Boolean)[0] || `exit ${code}`); }
        setTimeout(() => extractOps.delete(opId), 5 * 60 * 1000).unref();
      });
    };
    // total pass: streamed entry count (never buffers the listing)
    try {
      const lister = spawn(type === 'zip' ? 'unzip' : 'tar', type === 'zip' ? ['-Z1', fp] : ['-tf', fp]);
      let cnt = 0;
      lister.stdout.on('data', lineCounter((n) => { cnt += n; }));
      lister.on('close', () => { op.total = cnt; startExtract(); });
      lister.on('error', () => startExtract()); // no total → indeterminate count
    } catch { startExtract(); }
    return;
  }
  let cmd, args;
  if (type === 'zip') { cmd = 'unzip'; args = [effOverwrite ? '-o' : '-n', '-q', fp, '-d', destDir]; }
  else { cmd = 'tar'; args = [effOverwrite ? '-xf' : '-xkf', fp, '-C', destDir]; }
  if (!markExtractStart(fp, destDir)) return res.status(503).json({ error: EXTRACT_UNWRITTEN_WORDS, code: 'extract_journal_unwritten' }); // #23 + B-574d: on disk before the spawn, or nothing starts
  execFile(cmd, args, { timeout: 10 * 60 * 1000, maxBuffer: 8 * 1024 * 1024 }, (err, _o, stderr) => {
    // tar -k exits non-zero when files already existed — treat as success (skip-existing semantics)
    if (err && !(cmd === 'tar' && !effOverwrite && /(already |: File )exists/i.test(stderr || ''))) {
      return res.status(400).json({ error: (stderr || err.message).split('\n')[0] });
    }
    clearExtractMark(fp, destDir);
    res.json({ success: true, dest: destDir });
  });
});

// ── Copy/move progress ops (2.215.0, user ask: a big — especially
// CROSS-MACHINE — copy held the HTTP request with ZERO feedback). Same
// pattern as archive extraction: POST with progress:true returns an opId
// immediately, GET /api/file/transfer-status polls {done,total(bytes),
// status,error,dest}, DELETE cancels (best-effort — a local worker copy
// can't be aborted mid-flight; the op is marked cancelled and the UI moves
// on). Cross-host relays count bytes INLINE on the stream; local/same-host
// branches poll `du` on the destination. ──
const transferOps = new Map(); // opId → {done,total,status,error,dest,cancel}
// Staged-write suffix (restart audit #22) — keep in sync with copy/move in
// src/safe-fs-worker.js: dest is written as `<dest>.vs-partial-<tag>` and renamed
// into place on success, so an interrupted transfer leaves only a clearly
// marked partial (never a truncated file at the final name). The du progress
// poll must watch both names. B-ddf3 (r5732): the tag is the call's own (`partTag`), handed to the worker so the poll watches that
// very name — two copies of one name at once never share a partial
const PARTIAL_SUFFIX = '.vs-partial';
// 主开发 r13934 FORM H (the measure of 12-19, scripts/test-tar-names-probe.mjs, never lined): NO FORM OF HANDING A NAME TO tar HOLDS ON
// EVERY ARCHIVER — GNU tar unquotes a backslash in any name on its command line (-C's too), busybox knows none of GNU's switches; so the
// name never reaches tar: the pack runs INSIDE the folder and packs «.», the extract runs INSIDE «<stage>/<name>» made by mkdir, and the
// rename puts it at its name. bsdtar stands on no test machine (NOT MEASURED): tar sees only «.» and a plain folder, which holds there by
// construction. The pack (the source machine's): a linked root refused by name (it went its own road, r13935 (A)), a folder its owner may
// not enter refused by name, never a partial
const PACK_INSIDE = 'cd "$d" || exit 2; if [ -L "./$b" ]; then printf "%s\\n" "$b is a link: it is not packed" >&2; exit 9; fi; cd -- "./$b" || { printf "%s\\n" "the folder $b may not be entered there: nothing was copied" >&2; exit 5; }; exec tar -cf - .';
/** 主开发 r13935 (A): the source root's LINK target, or null — this machine's by lstat, another's by one built probe (a probe that fails:
 *  null, and the pack's own belt refuses a linked root by name) */
async function linkRootOf(inst, srcHost, src) {
  const p = src.replace(/\/+$/, '');
  if (!srcHost) { let l = null; try { l = await fs.promises.lstat(safePath(p)); } catch { return null; } return l.isSymbolicLink() ? fs.promises.readlink(safePath(p)) : null; }
  let out = ''; try { out = String(await inst._run(srcHost, RC.remoteCommand(`${dec('p', 1)}; ${atHome('p')}; ${rel('p')}; if [ -L "$p" ]; then printf "%s\\n" VS-LINK; readlink -- "$p"; else printf "%s\\n" VS-NOLINK; fi`, [p]), { timeoutMs: 20000, maxBuffer: 64 * 1024 })); } catch { return null; }
  if (!out.startsWith('VS-LINK\n')) return null;
  const t = out.slice('VS-LINK\n'.length); return t.endsWith('\n') ? t.slice(0, -1) : t;
}
/** 主开发 r13935 (A): a linked root carried AS A LINK, its target as written — the release's results: a name that stands nowhere gets the
 *  link; onto what stands (only with Replace: without it the road answered 409) the release's merge refused it in these words; a move
 *  removes its source link only after the new one stands */
async function carryLinkRoot(res, { inst, srcHost, src, destHost, destPath, base, linkTo, move, stands }) {
  try {
    if (destHost) {
      await inst._run(destHost, RC.remoteCommand(`${dec('l', 1)}; ${dec('t', 2)}; ${atHome('t')}; ${dec('P', 3)}; ${atHome('P')}; ${dec('D', 4)}; ${dec('B', 5)}; said() { printf "%s\\n" "$*" >&2; }; if [ -L "$t" ]; then said "a link stands at $D: a folder is not copied over it"; exit 3; fi; if [ -d "$t" ]; then said "the copy of $B is a link or a file: it is not merged into the folder $D"; exit 3; fi; if [ -e "$t" ]; then said "a file stands at $D: a folder is not copied over it"; exit 3; fi; ${SYNC_TREE}; mkdir -p -- "$P" && ln -s -- "$l" "$t" && sync_tree "$P"`, [linkTo, destPath, path.posix.dirname(destPath), destPath, base]), { timeoutMs: 30000 });
    } else {
      const dp = safePath(destPath);
      let ds = null; if (stands) { try { ds = await fs.promises.lstat(dp); } catch (le) { if (!le || le.code !== 'ENOENT') throw le; } }
      if (ds && ds.isDirectory() && !ds.isSymbolicLink()) return res.status(400).json({ error: `the copy of ${base} is a link or a file: it is not merged into the folder ${destPath}` });
      if (ds) return res.status(400).json({ error: `a ${ds.isSymbolicLink() ? 'link' : 'file'} stands at ${destPath}: a folder is not copied over it` });
      await fs.promises.mkdir(path.dirname(dp), { recursive: true });
      await fs.promises.symlink(linkTo, dp);
    }
  } catch (e) { return res.status(400).json({ ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) }); }
  if (move) { try { if (srcHost) await inst.remove(srcHost, src); else await fs.promises.unlink(safePath(src.replace(/\/+$/, ''))); } catch (e) { return res.status(400).json({ ...fsErrorBody(e), error: `the link now stands at ${destPath}, but the source could not be removed: ${e.message}` }); } }
  return res.json({ success: true, dest: destPath });
}
// r6810: how long a failed or cancelled copy waits for its partial's write stream to close before it removes the partial anyway (this
// machine's own stream only: a folder on a storage that hangs never holds the answer); a close that lands later removes it then
const PARTIAL_CLOSE_MS = 2000;
const partTag = () => `${process.pid}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
router.get('/api/file/transfer-status', (req, res) => {
  const op = transferOps.get(String(req.query.id || ''));
  if (!op) return res.status(404).json({ error: 'unknown op' });
  res.json({ done: op.done, total: op.total, status: op.status, error: op.error, dest: op.dest, code: op.code, params: op.params, ...(op.notes ? { notes: op.notes } : {}), ...(op.cancelUncarried ? { cancelUncarried: true } : {}), ...(op.cancelRoad ? { cancelRoad: op.cancelRoad } : {}) });   // B-e0df: what a merge said · r7975: a Cancel that reached the hub while the op ran and did not stop it
});
router.delete('/api/file/transfer-status', (req, res) => {
  const op = transferOps.get(String(req.query.id || ''));
  if (!op) return res.status(404).json({ error: 'unknown op' });
  // 主开发 r7975: THE HUB's OWN FACT of a Cancel's moment — a press that reaches an op that has ENDED asks nothing and says so («ended»: the
  // page may then say the copy had already finished); a press that reaches it while it RUNS is asked of its road, and the road's end says
  // whether it stopped (opSink: a whole landing after such a press is `cancelUncarried`, never «had already finished»)
  if (op.status !== 'running') return res.json({ success: true, ended: op.status });
  op.cancelAsked = true;
  if (!op.holdsCancel) op.status = 'cancelled';   // B-e0df (r6340 (4)(b)): a road that holds its own cancel says itself whether it stopped (what finished whole is never «cancelled»)
  try { op.cancel?.(); } catch {}
  res.json({ success: true });
});
// du-based byte totals/progress. Portable: GNU `du -sb`, BSD falls back to
// -sk × 1024 (macOS hosts have no -b).
const DU_SH = (p) => { const q = `'${String(p).replace(/'/g, `'\\''`)}'`; return `du -sb ${q} 2>/dev/null | cut -f1 | grep . || du -sk ${q} 2>/dev/null | awk '{print $1*1024}'`; };
// lane hub-fuse-sync-guard: the destination is wherever the person copies to — a storage mount too — and this runs every
// 1.2 s for the whole copy: an async stat (never the loop), the walk in a child — B-323e's remainder (lane bl-chat-b, r2681):
// that child asked of the hub's starter, never started from the hub's own process (two a tick: the destination and its partial
// twin); the same 30 s bound; a no-reply reads 0, as a failed du did — the bar keeps its last value, the copy goes on
function localDuBytes(p) {
  return fs.promises.stat(p).then((st) => (!st.isDirectory() ? st.size
    : Promise.resolve().then(() => require('../server/child-starter').childStarter().run('sh', ['-c', DU_SH(p)], { timeoutMs: 30000, capture: true, maxBuffer: 64 * 1024, envAdd: { PATH: process.env.PATH || '' } }))
      .then((r) => parseInt(String((r && r.stdout) || ''), 10) || 0, () => 0)), () => 0);
}
// B-3972 (ii-b): the remote du, the builder's form — the path ONE encoded argument (no ~ resolved, as DU_SH quoted it whole), never an
// option (r11685: «--»); DU_SH stays this machine's own line
const DU_REMOTE = `${dec('p', 1)}; du -sb -- "$p" 2>/dev/null | cut -f1 | grep . || du -sk -- "$p" 2>/dev/null | awk '{print $1*1024}'`;
// 主开发 r13480 / r13679 / r13683: THE PACKED ROAD's COUNT STEP — a copy between two machines packs a folder with `tar -cf - "./<name>"`, and
// GNU tar leaves a SOCKET out with one stderr line and exits nought (it carries a pipe; measured by the kit, run b343c2210-20261218011703-both)
// — so the source machine counts the folder's sockets BEFORE the pack. On another machine through the road's one quoting (the builder, the
// same ./name the pack hands tar; find's own status kept: a folder it could not read makes the count NOT KNOWN, never low); here, one find
// through the starter, bounded, its argv the absolute path (no shell). → { n: 0 } | { n, rel } (the first socket, its path inside the
// folder) | null, NOT KNOWN (the step failed, or its lines not read strictly: the first VS-SOCKETS line digits alone; the first
// VS-SOCKET-AT line under ./<name>/, at most 4096 characters). The path is carried as text and drawn by the chain's sentence, never journaled
const SOCKETS_REMOTE = `${dec('d', 1)}; ${atHome('d')}; ${rel('d')}; ${dec('b', 2)}; cd "$d" || exit 2; c=$(find "./$b" -type s -exec printf x \\;) || exit 3; n=\${#c}; printf "VS-SOCKETS %s\\n" "$n"; if [ "$n" -gt 0 ]; then find "./$b" -type s -print | head -n 1 | while IFS= read -r f; do printf "VS-SOCKET-AT %s\\n" "$f"; done; fi`;
const SOCKET_PATH_MAX = 4096;
const socketsOf = (out, base) => {
  const lines = String(out == null ? '' : out).split('\n');
  const cl = lines.find((l) => l.startsWith('VS-SOCKETS ')), m = cl ? /^VS-SOCKETS (\d{1,9})$/.exec(cl) : null;
  if (!m) return null;
  const n = Number(m[1]);
  if (n === 0) return { n: 0 };
  const al = lines.find((l) => l.startsWith('VS-SOCKET-AT ')), p = al == null ? null : al.slice('VS-SOCKET-AT '.length), top = `./${base}/`;
  if (p == null || p.length > SOCKET_PATH_MAX || !p.startsWith(top) || p.length === top.length) return null;
  return { n, rel: p.slice(top.length) };
};
async function socketsIn(inst, srcHost, src, base, timeoutMs) {   // 主开发 r13685 (4): a MOVE's count is bounded at two minutes (it decides the move), a COPY's at thirty seconds (beside its pack)
  try {
    if (srcHost) { const r = await inst._run(srcHost, RC.remoteCommand(SOCKETS_REMOTE, [path.posix.dirname(src.replace(/\/+$/, '')), base]), { timeoutMs, maxBuffer: 64 * 1024 }); return socketsOf(r && r.stdout != null ? r.stdout : r, base); }
    const sp = safePath(src);
    const r = await require('../server/child-starter').childStarter().run('find', [sp, '-type', 's', '-print0'], { timeoutMs, capture: true, maxBuffer: 1024 * 1024, envAdd: { PATH: process.env.PATH || '' } });
    if (!r || !r.started || r.timedOut || r.overflow || r.code !== 0) return null;
    const all = String(r.stdout || '').split('\0').filter(Boolean);
    if (!all.length) return { n: 0 };
    if (!all[0].startsWith(sp + '/') || all[0].length - sp.length - 1 > SOCKET_PATH_MAX) return null;
    return { n: all.length, rel: all[0].slice(sp.length + 1) };
  } catch { return null; }
}
// the chain's refusal of a special item (the worker's WHY.ESPECIAL, worded by the page's MERGE_WHY: the same key, never a new sentence)
const SPECIAL_WHY = 'it is a socket, a pipe or a device, which cannot be copied';
const especialStop = (dest, file) => { const e = { message: `nothing landed in ${dest}: ${file}: ${SPECIAL_WHY}`, params: { landed: 0, total: null, dest, file, why: SPECIAL_WHY } }; return { error: e.message, ...mergeStopped(e) }; };
function remoteDuBytes(inst, host, p) {
  return inst._run(host, RC.remoteCommand(DU_REMOTE, [p])).then((r) => parseInt(r.stdout ?? r, 10) || 0).catch(() => 0);
}
// Poll dest size into op.done while a branch we can't instrument runs.
function attachDuPoll(op, duFn) {
  let busy = false; // one measurement at a time: a slow mount never stacks a stat per tick
  const t = setInterval(async () => { if (busy) return; busy = true; try { const b = await duFn(); if (b > op.done) op.done = b; } finally { busy = false; } }, 1200);
  t.unref?.();
  return () => clearInterval(t);
}
// Run a route body detached from the HTTP response: the sink records the
// outcome on the op; the client learns it from the poll.
function opSink(op, opId) {
  const done = (o) => {
    if (op.status === 'cancelled') return;
    if (op.cancelAsked && op.holdsCancel && o && o.error === 'exists' && !o.cancelled) { op.status = 'cancelled'; op.error = null; return; }   // 主开发 r9578: a Cancel pressed while the far road asked what stands — its question never asked
    if (o && o.cancelled) { op.status = 'cancelled'; op.error = o.error || null; if (o.code) { op.code = o.code; op.params = o.params; } return; }   // B-e0df: the road stopped for the Cancel, its count said — r7340: coded, the page words it
    if (o && o.error) { op.status = 'error'; op.error = o.error; op.dest = o.dest || op.dest; if (o.code) { op.code = o.code; op.params = o.params; } }
    else { op.status = 'done'; op.dest = o?.dest || op.dest; if (op.total) op.done = op.total; if (op.cancelAsked) op.cancelUncarried = true; }   // r7975: landed whole though a Cancel reached it while it ran (one file written in one piece, a road that holds no mark) — in the same turn as «done»
    if (o && Array.isArray(o.notes) && o.notes.length) op.notes = o.notes;   // B-e0df: what a merge said — on a failure too (S-5)
    setTimeout(() => transferOps.delete(opId), 5 * 60 * 1000).unref();   // unref: a finished op's table entry never holds a process (B-fcc7's find: a suite lived 5 min past its verdict)
  };
  return { json: done, status: () => ({ json: done }) };
}
// progress:true entry — answer with the opId immediately, run the normal
// route body detached with an opSink. The synchronous-409 overwrite check
// still runs INSIDE the body; in op mode it surfaces as error:'exists',
// which the client maps back onto its confirm-overwrite flow.
function startTransferOp(req, res, body) {
  const opId = 'tf-' + require('crypto').randomBytes(6).toString('hex');
  const op = { done: 0, total: 0, status: 'running', error: null, dest: req.body?.dest || null, cancel: null };
  transferOps.set(opId, op);
  req._transferOp = op;
  res.json({ success: true, opId });
  Promise.resolve(body(req, opSink(op, opId))).catch((e) => {
    if (op.status === 'running') { op.status = 'error'; op.error = e.message; }
    setTimeout(() => transferOps.delete(opId), 5 * 60 * 1000).unref();
  }).then(() => { const src = req.body?.src; if (typeof src === 'string' && src && !req.body?.srcHost && !(req.query?.host || req.body?.host)) { try { require('../machine-mounts.js').pullTouched(safePath(src)); } catch { } } });   // B-fcc7 (read 6): a stray moved OUT of a pull folder — probed once the move ENDED (its reply came first)
}

// Cross-host transfer relay: stream src (local or remote) → dest (local or
// remote) through the server. Smart selection: same host uses remote cp/mv
// (handled below); different hosts (or host↔local) stream here.
/** B-e0df (主开发 r5902): A COPY UNDER A NAME LANDS UNDER THAT NAME OR NOT AT ALL — the archive opens in a FRESH stage of the copy's
 *  own (r6076 (1): INSIDE a standing folder, so its renames stay on that folder's file system; beside it only when none stands), made
 *  exclusively under the hub's random name, removed on every road, never among a person's folders; «REPLACE» IS ONE MERGE on every machine: the copy's files land in the
 *  standing folder under its name, a file there with the same name is replaced, every other file there STAYS. A folder in the copy
 *  where a FILE stands (or the reverse) is a failure said by name — never a nesting, never a link written through (a link at a file's
 *  name is replaced by the file; a link where the copy has a folder is a file standing there). A failure in the middle leaves the
 *  standing folder with what had landed and says so: «landed N of M in <dest>: <name>: <why>»; a MOVE removes its source only after
 *  every file landed. THE REMOTE ROAD, one sh command under SYNC_TREE (slice 1's sync of the stage before any name, the parent's — and
 *  a standing mount point's own — after the merge): exit 3 a file standing at the destination (nothing landed), exit 4 a merge that
 *  stopped («VS-MERGE <landed> <total>» on stdout, the failing name on stderr). POSIX find -exec … {} + carries any name (a space, a
 *  quote, a newline); one stop mark ends every later batch. */
function folderMergeScript({ rnd, parent, dest, base, shq, shqp = shq, ownFs, shown = dest }) {
  const P = shqp(parent), T = shqp(dest), B = shq(base), D = shq(shown), R = String(rnd || '').replace(/[^0-9a-f]/g, '').slice(0, 24) || '0';
  // the stage's own book (K = $S/.vs-keep-$R: the stop mark, the landed count, the modes) beside the copy's root, never a name of the copy
  // mo: an `ls -l` mode string → octal, by the shell alone (no process per letter), the set-id and sticky bits kept (M3)
  const MO = `mo() { s=\${1#?}; o=0; i=0; for w in 256 128 64 32 16 8 4 2 1; do i=$((i+1)); c=\${s%"\${s#?}"}; s=\${s#?}; case $c in r|w|x) o=$((o+w)) ;; s) o=$((o+w)); if [ "$i" = 3 ]; then o=$((o+2048)); else o=$((o+1024)); fi ;; S) if [ "$i" = 3 ]; then o=$((o+2048)); else o=$((o+1024)); fi ;; t) o=$((o+w+512)) ;; T) o=$((o+512)) ;; esac; done; printf "%o" "$o"; }`;
  // UNLOCK (M2, M7): pre-order, a folder of the copy its owner may not read, write or enter is opened IN THE STAGE before anything counts
  // it (find runs chmod before it descends: -exec … \;), its own mode recorded first (K/was) so a folder made from it gets it back
  const UNLOCK = `K=$1; p=$2; ${MO}; set -f; set -- $(ls -ld -- "$p" 2>/dev/null); set +f; md=$(mo "\${1-}"); r=\${p#./}; mkdir -p -- "$K/was/$r" && : > "$K/was/$r/.vs-mode-$md" && chmod u+rwx -- "$p"`;
  // the passes (run by find -exec … {} +, any name): pre-order folders — a standing folder is merged into, one that stands nowhere is made
  // (its stage mode recorded, put back after its files: M3); a file / a link standing where the copy has a folder stops the merge, said
  const DIRS = `T=$1; K=$2; shift 2; if [ -e "$K/stop" ]; then exit 1; fi; ${MO}; for p; do [ "$p" = . ] && continue; r=\${p#./}; q=$T/$r; if [ -d "$q" ]; then if [ -L "$q" ]; then :; else continue; fi; fi; if [ -e "$q" ] || [ -L "$q" ]; then w=file; if [ -L "$q" ]; then w=link; fi; printf "%s\\n" "$r: a $w stands there where the copy has a folder" >&2; : > "$K/stop"; exit 1; fi; md=; for f in "$K/was/$r"/.vs-mode-*; do [ -e "$f" ] && md=\${f##*/.vs-mode-}; done; if [ -z "$md" ]; then set -f; set -- $(ls -ld -- "$p" 2>/dev/null); set +f; md=$(mo "\${1-}"); fi; mkdir -- "$q" || { printf "%s\\n" "$r: its folder could not be made" >&2; : > "$K/stop"; exit 1; }; mkdir -p -- "$K/made/$r" && : > "$K/made/$r/.vs-mode-$md"; done`;
  // r6340 (1): a link at a file's name is removed only when it names a FOLDER (the one case mv would move INTO); a link to a file or a
  // dangling one is replaced by the rename itself, so a mv that fails loses nothing
  const FILES = `T=$1; K=$2; shift 2; if [ -e "$K/stop" ]; then exit 1; fi; for p; do q=$T/\${p#./}; if [ -d "$q" ]; then if [ -L "$q" ]; then :; else printf "%s\\n" "\${p#./}: a folder stands there where the copy has a file" >&2; : > "$K/stop"; exit 1; fi; fi; if [ -L "$q" ] && [ -d "$q" ]; then rm -f -- "$q" || { : > "$K/stop"; exit 1; }; fi; mv -f -- "$p" "$q" || { printf "%s\\n" "\${p#./}: could not be moved into place" >&2; : > "$K/stop"; exit 1; }; printf . >> "$K/landed"; done`;
  const MODES = `T=$1; K=$2; shift 2; for h; do r=\${h#"$K"/made/}; r=\${r%/.vs-mode-*}; chmod "\${h##*/.vs-mode-}" "$T/$r" 2>/dev/null || :; done`;
  return [
    `S=; K=; m=; P=${P}; T=${T}; B=${B}; D=${D}; R=${R}`,
    // r6340 (3): every sentence and protocol line that carries a path or a name is printf's (dash and BusyBox echo read backslashes)
    'say() { printf "%s\\n" "$*"; }; said() { printf "%s\\n" "$*" >&2; }',
    // 主开发 r13935 (C): a folder's file number, to know after a rename-in whether it NESTED in a name made meanwhile
    'inode_of() { ls -di -- "$1" 2>/dev/null | { read -r ino rest; printf %s "$ino"; }; }',
    // r6340 (4)(c): a signal's trap in the middle says the count before it ends (exit 7: «stopped there before it ended»)
    // r6399 (c): what is known — the copy already at its name (nw), nothing landed before the merge's total (m), else the count
    'nw=; m=; count() { if [ -n "$nw" ]; then say VS-MERGE-NEW; return; fi; if [ -z "$m" ]; then say VS-MERGE-EARLY; return; fi; n=0; if [ -n "$K" ] && [ -f "$K/landed" ]; then n=$(wc -c < "$K/landed" | tr -d \' \'); fi; say "VS-MERGE ${n:-0} $m"; }',
    // (b) the stage removed on EVERY road — an exit, a signal, and a link that closed (PIPE: a Cancel or a dropped link after the
    // extract; the next word to the hub ends the script here, never by the kernel's default); its read-only folders opened first (M-3)
    'rmstage() { [ -z "$S" ] || { chmod -R u+rwx -- "$S" 2>/dev/null; rm -rf -- "$S" 2>/dev/null; }; }',   // quiet: the failing step speaks last; a stage that stays is said by the next merge
    `trap 'rmstage' EXIT; trap 'count; rmstage; exit 7' HUP INT TERM; trap 'rmstage; exit 1' PIPE`,   // PIPE: the link is gone, nothing to say to
    // the front checks: a file / a link at the destination (exit 3); a standing folder the person may not write (exit 5, (e)) — asked
    // before any byte, and again after the extract when the destination appeared meanwhile (never a link followed: M-4)
    `tcheck() { if [ -L "$T" ]; then said "a link stands at $D: a folder is not copied over it"; exit 3; fi; if [ -d "$T" ]; then :; else said "a file stands at $D: a folder is not copied over it"; exit 3; fi; if [ -w "$T" ] && [ -x "$T" ]; then :; else said "the folder $D may not be written here: nothing was copied"; exit 5; fi; }`,
    'mkdir -p -- "$P" || exit 1',
    // THE STAGE INSIDE a standing folder (its renames on its own file system), BESIDE it only when nothing stands there (r6076 (1))
    'if [ -e "$T" ] || [ -L "$T" ]; then',
    '  tcheck',
    '  for x in "$T"/.vs-partial-*; do { [ -e "$x" ] || [ -L "$x" ]; } || continue; say "VS-MERGE-LEFT ${x##*/}"; done',
    '  st=$T/.vs-partial-$R',
    'else st=$P/.vs-partial-$R; fi',
    // (a) EXCLUSIVE: mkdir fails on any name that stands there (a planted link included) — nothing touched
    'mkdir -- "$st" || exit 1; S=$st; K=$S/.vs-keep-$R; mkdir -- "$K" || exit 1',
    // 主开发 r13934 FORM H: THE NAME NEVER REACHES tar — the archive holds the folder's CONTENTS («.»); the copy's root is made here by
    // mkdir and the extract runs INSIDE it (no -C: GNU tar unquotes a backslash in any name it is handed, -C's too)
    'mkdir -- "$S/$B" || exit 1',
    '{ ( cd -- "$S/$B" && exec tar -xf - ) && sync_tree "$S"; } || exit 1',
    // 主开发 r13935 (C): THE RENAME's WINDOW — a name made at the destination between the look and the move makes mv NEST the copy inside
    // it: read by the file number after the move, the nested copy taken back out of the person's folder, refused by name
    'if [ -e "$T" ] || [ -L "$T" ]; then :; else ci=$(inode_of "$S/$B"); mv -- "$S/$B" "$T" || exit 1; if [ "$(inode_of "$T")" = "$ci" ]; then :; else cn=$T/$B; [ "$(inode_of "$cn")" = "$ci" ] && rm -rf -- "$cn"; said "a name was made at $D meanwhile: nothing was copied"; exit 3; fi; nw=1; sync_tree "$P" || exit 1; say VS-MERGE-NEW; exit 0; fi',
    'tcheck',
    // M1: a LINKED (or non-folder) copy root is never walked on the destination: renamed in where nothing stands, else refused
    // 主开发 r13963: A BELT, NO ROAD REACHES IT ANY MORE — under FORM H «$S/$B» is a folder this script made itself (mkdir, the extract
    // INSIDE it) and a linked root goes the link road first (carryLinkRoot; the pack refuses a link); it stays as a belt: no leg reaches
    // it, so nothing pins it and nothing cures it (test-folder-copy-merge ⑪'s RED cuts the guard that holds, the link road's)
    'c=; [ -L "$S/$B" ] && c=1; [ -d "$S/$B" ] || c=1; if [ -n "$c" ]; then said "the copy of $B is a link or a file: it is not merged into the folder $D"; exit 3; fi',
    // the copy's ROOT opened in the stage when its owner may not enter it (an archive read by a more privileged user): its own mode is
    // never put on anything (the standing folder keeps its own)
    '{ [ -r "$S/$B" ] && [ -w "$S/$B" ] && [ -x "$S/$B" ]; } || chmod u+rwx -- "$S/$B" 2>/dev/null; cd -- "$S/$B" || exit 1',
    `find . -type d -perm -700 -o -type d -exec sh -c '${UNLOCK}' sh "$K" {} \\; 2>"$K/err"`,   // a folder its owner may not enter, read or write: «-perm -700» true passes it by
    // (c) an OLDER stage inside the copy is never content: skipped by its name's form, said
    `find . -path './.vs-partial-*' -prune -exec sh -c 'for p; do printf "%s\\n" "VS-MERGE-SKIPPED \${p#./}"; done' sh {} + 2>>"$K/err"`,
    `m=$(find . -path './.vs-partial-*' -prune -o -type d -o -exec sh -c 'for p; do printf .; done' sh {} + 2>>"$K/err" | wc -c | tr -d ' ')`,   // what is no folder: «-type d» true passes a folder by
    // M-7: the copy is read WHOLE before a byte moves — a folder find could not read would leave its files out of both counts
    'if [ -s "$K/err" ]; then say "VS-MERGE 0 $m"; said "the copy could not be read whole in its stage ($(tail -n 1 "$K/err")): nothing was merged"; exit 4; fi',
    `find . -path './.vs-partial-*' -prune -o -type d -exec sh -c '${DIRS}' sh "$T" "$K" {} +`,
    `find . -path './.vs-partial-*' -prune -o -type d -o -exec sh -c '${FILES}' sh "$T" "$K" {} +`,
    `n=0; if [ -f "$K/landed" ]; then n=$(wc -c < "$K/landed" | tr -d ' '); fi; n=\${n:-0}; cd / || exit 1`,   // nothing landed: no file, no shell noise in the person's words
    // r6340 (2): the made folders' modes put back DEEPEST FIRST, level by level (a folder closed to its owner first would leave its
    // children's chmod unable to reach them), as this machine's road does
    `if [ -d "$K/made" ]; then d=$(find "$K/made" -type f -name '.vs-mode-*' -exec sh -c 'K=$1; shift; for h; do r=\${h#"$K"/made/}; o=$IFS; IFS=/; set -f; set -- $r; IFS=$o; set +f; printf "%s\\n" "$#"; done' sh "$K" {} + | sort -n | tail -n 1); d=\${d:-0}; while [ "$d" -ge 2 ]; do find "$K/made" -mindepth "$d" -maxdepth "$d" -type f -name '.vs-mode-*' -exec sh -c '${MODES}' sh "$T" "$K" {} +; d=$((d-1)); done; fi`,
    'if [ -e "$K/stop" ] || [ "$n" -ne "$m" ]; then say "VS-MERGE $n $m"; exit 4; fi',
    // every file landed: the file systems it landed in synced before the copy is said done — a sync that fails says so (exit 6)
    `sync_tree "$P" && ${ownFs} || { say "VS-MERGE $n $m"; exit 6; }; say "VS-MERGE $n $m"`,
  ].reduce((a, l) => (a ? a + (/(?:then|do|else)$/.test(a) ? ' ' : '; ') + l.trim() : l.trim()), '');   // B-3972 (ii-b): ONE line (the builder's alphabet): a line after then / do / else joined by a blank
}

// r6340 law (A): THIS machine's landing of a folder copied from another machine is the WORKER's one merge (src/safe-fs-worker.js
// landStage: the folder's older stages said, the copy read whole and opened in the stage, each file synced before its rename, counted,
// a Cancel heard through a mark, the stage removed whole) — never a walk of a person's folder in the hub's own pool

// B-e0df: the merge's words (one word one thing, S-4): a refusal in its own line; a stop «landed N of M in <dest>: <its last line>» as
// this machine says it; every file landed but its sync failed (exit 6): said so, never «extract failed»
const lastWords = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).pop() || '';
function mergeWordsOf(c, dstErr, dstOut, destPath, tailWords) { if (c === 3 || c === 5) return lastWords(dstErr); const m = /VS-MERGE (\d+) (\d+)/.exec(dstOut); if (c === 6) return `the copy landed in ${destPath} but its file system could not be synced there: ${tailWords(dstErr) || c}`; if (c === 7) { if (/^VS-MERGE-NEW$/m.test(dstOut)) return `the copy took its name at ${destPath} on that machine and was stopped there before its file system was synced`; if (/^VS-MERGE-EARLY$/m.test(dstOut)) return `the copy was stopped on that machine before its merge began: nothing landed in ${destPath}`; return `landed ${m ? m[1] : '?'} of ${m ? m[2] : '?'} in ${destPath}: the merge was stopped there before it ended`; } return `landed ${m ? m[1] : '?'} of ${m ? m[2] : '?'} in ${destPath}: ${lastWords(dstErr) || c}`; }   // r6399 (c): what is known

// 主开发 r6632 (4): a file on THIS machine that states its size as 0 — one byte asked of it, off the loop (a file its system writes as
// it is read gives one); one that cannot be opened reads «no» here: its reader then fails in its own words
const zeroHasBytes = async (p) => { let h = null; try { h = await fs.promises.open(p, 'r'); return (await h.read(Buffer.alloc(1), 0, 1, null)).bytesRead > 0; } catch { return false; } finally { if (h) { const c = await h.close().then(() => null, (x) => x); if (c) console.warn(`[files] ${p}: its one-byte read did not close (${c.code || c.message})`); } } };
/** B-e0df round 3 (r6076 (2): the same-host roads, their own commit): Replace onto a FOLDER that stands on ONE ssh machine is the same counted
 *  merge as every road's — round 2's own script (folderMergeScript: its stage inside the folder, removed on every road, the copy read
 *  whole, the destination checked again, the modes kept, the notes), its stdin a tar of the source made ON that machine; a FILE onto a
 *  file there is replaced whole (a partial, synced, renamed — a move: one rename), a folder standing where a file goes refused by name.
 *  The source's tar failing is said (its words) and a MOVE then keeps its source, as it does after any stop or skip; a MOVE removes its
 *  source only after every file landed. A Cancel writes the merge's own stop mark there; a mark not written, or a merge not ended
 *  CANCEL_END_MS after it, ends the hub's own child (SIGTERM to the local ssh client) — the far merge may still be ending, and the
 *  answer says only that (主开发 r7248). → { status, body }. */
const deviceRoad = async (R) => !!(await R.fs._win(R.host)) || (R.fs._host && R.fs._host(R.host)?.transport === 'dial');   // B-e0df round 3 (r6339)
const LAND_MS = 600000;   // the pool's deadline for a landing (src/safe-fs.js DEFAULT_TIMEOUTS.landStage) — and for this machine's move with Replace (主开发 r7147 (3))
const CANCEL_END_MS = 15000;   // 主开发 r7147 (2): how long a Cancel lets the ssh merge stop by its own mark before its child is ended by its handle
// 主开发 r7147: the kind conflict's refusal (the merge's own words, src/safe-fs-worker.js refusal) as a CODE the page words in its language
const KIND_RE = /^(.+) is (a folder, not a file|a file, not a folder|a link, not a folder \(a copy never writes through a link\)) — nothing was replaced$/;
// round 3's second follow (主开发 r7340 F1 / r7516 (2)): THIS machine's copy and move with Replace stop in ONE sentence — «landed N of M in
// <the folder pasted into>: <file>: <why>», the why one of the worker's plain phrases (src/safe-fs-worker.js WHY) — coded, so the page
// words it in three languages; a Cancel's stop carries `cancelled` (said as a Cancel with its count, never as a failure)
const MERGE_STOP_RE = /^landed (\d+) of (\d+) in (.+?): (.+): (permission denied|the disk is full|the disk is read-only|the disk could not read or write it|it was no longer there|its name is too long for that disk|too many files were open|it could not be copied|it is a socket, a pipe or a device, which cannot be copied|a link stands in its place|a file stands in its place|a folder stands in its place|cancelled)$/;
const NOTHING_LANDED_RE = new RegExp(MERGE_STOP_RE.source.replace('^landed (\\d+) of (\\d+) in ', '^nothing landed in '));   // r7823 (2): a stop before the first file
// 主开发 r7975 (3): THE STOP's PARTS, as the worker carried them (src/safe-fs-worker.js plainStop / nothingLanded → src/safe-fs.js) — a person's
// own names are never parsed back out of the line; the parse below answers only a stop that carries no parts
const stopParts = (q) => (q && Number.isInteger(q.landed) && typeof q.dest === 'string' && typeof q.file === 'string' && typeof q.why === 'string' ? q : null);
const mergeStopped = (e) => { const q = stopParts(e && e.params); if (q) return { code: 'merge_stopped', params: { landed: q.landed, total: Number.isInteger(q.total) ? q.total : null, dest: q.dest, file: q.file, why: q.why, ...(Number.isInteger(q.bytes) && Number.isInteger(q.size) ? { bytes: q.bytes, size: q.size } : {}) }, ...(q.why === 'cancelled' ? { cancelled: true } : {}) }; const n = NOTHING_LANDED_RE.exec(String((e && e.message) || '')); if (n) return { code: 'merge_stopped', params: { landed: 0, total: null, dest: n[1], file: n[2], why: n[3] } }; const m = MERGE_STOP_RE.exec(String((e && e.message) || '')); return m ? { code: 'merge_stopped', params: { landed: Number(m[1]), total: Number(m[2]), dest: m[3], file: m[4], why: m[5] }, ...(m[5] === 'cancelled' ? { cancelled: true } : {}) } : {}; };
/** r7516 (1): this machine's copy or move with Replace reads the Cancel's MARK between files — a file in the hub's OWN temp folder
 *  (src/server/hub-tmp.js, <purpose> «cancel»: never the shared temp folder, never the person's): → { mark, done() } — the op's cancel
 *  writes it; nothing that landed before the press is removed or moved back. The op HOLDS its Cancel from the first line: a press while
 *  the folder is judged only asks, and the mark is written as soon as it has a place; with no folder of its own (refused, said in its
 *  journal) the road runs to its end and says what it did — a Cancel it could not carry is never said as one */
// 主开发 r9689 (c): THIS MACHINE's item that landed after a press — a folder (never a link to one) is said as a folder; its kind read through the
// pool (never the hub's own read of a person's path), and only once a press came
const LANDED_LOOK_MS = 3000;   // 主开发 r9783 (7): the look behind a press is bounded (a hung mount delays the answer at most this long — r12178 F1: then «not known»)
// 主开发 r12178 F1, r12427: THE LOOK NEVER ENDS ANOTHER ITEM'S TRANSFER — every option of the pool (src/safe-fs.js) that bears on a look:
//   idleOnly ON  — sent only to a worker with no call in flight, else refused at once (never queued behind another's call);
//   look     ON  — its worker leaves the hand-out while the look is out (rec.looking): no other call is handed to it meanwhile, so the
//                  look's bound ends nothing but the look (without it a copy of another item was handed to that worker and died with it);
//                  it also skips the path memory's refusal (the path just answered a landing: a remembered path would have refused it);
//   keepOne  ON  — never the LAST worker in the hand-out: with no other live worker left to take calls it is refused at once (the kind
//                  then not known) instead of every other call told busy for its bound;
//   noHung   ON  — its deadline remembers no path (a person's path is never marked hung by a look);
//   attended OFF — not a person's press; the lane rule: none (the file pool is not a serial lane); the bound: LANDED_LOOK_MS.
// The two calls one after the other (a file needs the first alone), never side by side. → 'folder' | 'other' | null: where the look did
// not answer, the item's KIND IS NOT KNOWN (the plain landed words)
const LANDED_LOOK = Object.freeze({ timeoutMs: LANDED_LOOK_MS, idleOnly: true, look: true, keepOne: true, noHung: true });
const landedKind = async (req, d) => {
  try {
    const st = await sfs(req).call('stat', { path: d }, LANDED_LOOK);
    if (!(st && st.isDirectory)) return 'other';
    const lk = await sfs(req).call('lstatKinds', { paths: [d] }, LANDED_LOOK);
    return lk && lk.links && lk.links[0] ? 'other' : 'folder';   // a link to a folder is not a folder
  } catch { return null; }
};
const landedRoad = (k) => (k === 'folder' ? 'folder' : k === null ? 'kind-unknown' : null);   // r12178 F1: a kind not known is said by the plain landed words
const localCancelMark = async (op) => {
  if (!op) return { mark: null, done: () => { } };
  op.holdsCancel = true;   // the copy and the move HOLD their Cancel (the DELETE only asks)
  const own = await HUB_TMP.hubTmpDir('cancel', { dataDir: HUB_DATA }).catch((e) => ({ dir: null, why: e && e.message }));
  if (!own.dir) { console.warn(`[files] a Cancel cannot stop this copy between files: ${own.why}`); return { mark: null, done: () => { } }; }
  const mark = path.join(own.dir, `mark-${require('crypto').randomBytes(6).toString('hex')}`);
  const press = () => fs.promises.writeFile(mark, '').catch(() => { });
  op.cancelMark = mark; op.cancel = () => { press(); };
  if (op.cancelAsked) await press();   // pressed while the folder was judged: the worker stops before its first file
  return { mark, done: () => { op.cancel = null; fs.promises.rm(mark, { force: true }).catch(() => { }); } };   // r7823's should: a press after the road ended writes no mark
};
// row B-420a (主开发 r9362): A CANCEL INSIDE ONE LARGE FILE (the worker's pieces) — its stage taken back by the paste's own record, the
// file's bytes landed of its size said; a move keeps its source whole
const inFileStop = (e, name, move) => { const q = e && e.params; return q && q.inFile && Number.isInteger(q.bytes) && Number.isInteger(q.size) ? { error: `the Cancel stopped ${name} at ${q.bytes} of ${q.size} bytes: its unfinished copy was removed${move ? ', the source stands as it was' : ''}`, cancelled: true, code: 'cancel_in_file', params: { name, bytes: q.bytes, size: q.size, move: !!move } } : null; };
const kindStands = (e) => { const q = e && e.params; if (q && typeof q.name === 'string' && ['folder', 'file', 'link'].includes(q.kind)) return { code: 'kind_stands', params: { name: q.name, kind: q.kind } }; const m = KIND_RE.exec(String((e && e.message) || '')); return m ? { code: 'kind_stands', params: { name: m[1], kind: m[2].startsWith('a folder') ? 'folder' : m[2].startsWith('a file') ? 'file' : 'link' } } : {}; };
const winRoad = async (R) => !!(await R.fs._win(R.host));   // fresh read 3 (M4): a Windows agent's own fs ops — its copy keeps every same-name file (cpSync, force: false); a dialled machine's copy is `cp -rn` (it nests)
const rootedPath = (p) => typeof p === 'string' && (p.startsWith('/') || p === '~' || p.startsWith('~/'));
/** fresh read 3 (M1, S10): THE DOOR before a merge on ONE ssh machine — a path neither absolute nor at the home refused by name (r6340 (7)'s,
 *  as between machines); a destination AT or INSIDE the source refused before any question (the merge there would read the stage it writes,
 *  and a move would remove what landed), in this machine's own words; a move onto itself is nothing to do. → { status, body } | null */
// 主开发 r9453 MUST 1: A CANCEL PRESSED BEFORE ANYTHING STARTED STARTS NOTHING — read just before a far copy, merge or move (or a device's own op)
// is started; a pressed one ends as cancelled with nothing written: the one true «Cancelled» of those roads
const pressedBefore = (op, verb) => (op && op.cancelAsked ? { status: 400, body: { error: `cancelled before anything was ${verb}`, cancelled: true } } : null);
const sameHostDoor = (from, to, move) => {
  for (const [what, p] of [['source', from], ['destination', to]]) if (!rootedPath(p)) return { status: 400, body: { error: `the ${what} «${p}» is neither absolute nor at the home (~): nothing was sent to any machine`, code: 'path_not_rooted' } };
  const f = from.replace(/\/+$/, ''), t = to.replace(/\/+$/, '');
  if (t === f) return move ? { status: 200, body: { success: true, dest: to } } : { status: 400, body: { error: 'source and destination are the same' } };
  return t.startsWith(f + '/') ? { status: 400, body: { error: `cannot ${move ? 'move' : 'copy'} a folder into itself` } } : null;
};
const tailOf = (t) => { const w = String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).join(' · '); return w.length > 200 ? '…' + w.slice(-199) : w; };
/** row B-420a (主开发 r9362 (b), r9363): A COPY TO A NEW NAME ON ONE ssh MACHINE, STAGED AND CARRIED — the release ran ONE `cp -rn` straight
 *  at the final name under a 120 s bound: a copy that took longer was ended in the middle and left a truncated file (a part of a tree)
 *  under the name the person asked for, looking whole; a Cancel was not held (the page said «Cancelled» while cp ran on). Now ONE far sh:
 *  the copy goes to its STAGE `<to>.vs-partial-<rnd>` (the paste's own name, made exclusively: `set -C` for a file, mkdir for a folder),
 *  a FILE over `at` bytes in `size`-byte dd pieces, a FOLDER file by file (find -exec, any name), the stop MARK (`<parent>/.vs-stop-<rnd>`,
 *  the paste's own) read between pieces and between files; synced; the name taken only at its END and never over a name (a file by
 *  ln(1), refused where a name stands; a folder only where none stands; looked at once more just before, and a folder made at the name in the
 *  last instant never keeps the stage inside it). Its trap removes its OWN stage and mark at any end the shell sees
 *  (exit, HUP, INT, TERM, PIPE). THE HUB OR ITS LINK GONE: an ssh command with no terminal gets no hang-up, so the script writes one dot
 *  after each piece and each file and once more before the name is taken — a link that is gone raises PIPE at the next one, and the
 *  trap removes the stage: a copy the hub no longer hears never takes the name. The one end no trap sees (that machine losing power) leaves the stage
 *  under its partial name: nothing removes it by its looks (a later paste says it, VS-COPY-LEFT). Exit 3: a name stands (or was made
 *  meanwhile); exit 4: the Cancel's stop («VS-COPY-STOP <landed> <total> <bytes> <size>»); 0: «VS-COPY-DONE». `holdS` is a suite's hold
 *  after each piece or file (the routes never hand it). `replace` (主开发 r9366 (1)): a Replace of ONE FILE — its words for a folder at the name
 *  (refused, exit 5, at the first look and the last), the name taken by mv -f only at its end (only a link naming a FOLDER removed first, as
 *  the release's Replace), the source's times kept; at a Cancel or any failure the file standing there is untouched. `move` (主开发 r9366 (2)):
 *  ON ONE DISK one rename, as the release's move (nothing to stop); ACROSS DISKS the staged copy (the source's times kept), the name taken at
 *  its end, and THE SOURCE REMOVED ONLY AFTER THE NAME STANDS — a removal that fails leaves both standing, said (exit 6, «VS-MOVE-SOURCE-LEFT»),
 *  never «moved»; at a Cancel the source is untouched. `xdev` is a suite's seam for «across disks» (the routes never hand it). */
function stagedCopyScript({ rnd, at = 64 * 1024 * 1024, size = 8 * 1024 * 1024, holdS = 0, replace = '', move = false, xdev = false }) {
  const R = String(rnd || '').replace(/[^0-9a-f]/g, '').slice(0, 24) || '0';   // the hub's own hex: the script's only text that varies, never a name
  const AT = Math.max(1, Math.floor(Number(at) || 0)), PC = Math.max(1, Math.floor(Number(size) || 0)), H = Math.max(0, Math.min(5, Number(holdS) || 0));
  // 主开发 r9689 MUST 3 / r9783 (6): THE OWNER KEPT where the release's cp -p / mv kept it — chown to the source's own, BEFORE its exact mode
  // (the chmod after it gives back a bit chown clears); where the login COULD have given it (root, or the source's own owner with one of its
  // groups) and the disk refused, a mark ($S.o) said once (VS-COPY-OWNERLESS) — never silent; a login that could not is silent, as cp -p was
  const keepOwner = (src, dst, h = '') => `o=$(stat -c %u:%g -- ${src} 2>/dev/null || stat -f %u:%g -- ${src} 2>/dev/null) && { chown ${h}"$o" -- ${dst} 2>/dev/null || { { [ "$ME" = 0 ] || { [ "\${o%%:*}" = "$ME" ] && case " $MG " in *" \${o#*:} "*) true ;; *) false ;; esac; }; } && : > "$S.o"; }; }; `;
  // ONE sh line (the builder refuses a newline): after a word that opens a list («then», «else», «do», «{») or a connector a space, else «; »
  const shLine = (lines) => lines.reduce((a, l, i) => (i === 0 ? l : a + (/(?:^|\s)(?:then|else|do|\{|&&|\|\||\|)$|;$/.test(a.trimEnd()) ? ' ' : '; ') + l), '');
  // 主开发 r12178 F2: NO SET-USER OR SET-GROUP BIT THE RELEASE'S SAME ROAD WOULD NOT HAVE GIVEN — after the exact mode, the two bits taken off
  // (symbolic: GNU chmod keeps a folder's set-group bit under a numeric mode): a copy to a new name ALWAYS (the release's cp -rn, no -p,
  // created each file «minus the set-user-ID, set-group-ID, and sticky bits»; the sticky bit stays this road's exact mode, r9453 (a)); a
  // Replace or a move unless the landed item stands owned as its source ($o, read by keepOwner just before — POSIX cp -p: «If the user ID or
  // the group ID cannot be duplicated, the file permission bits S_ISUID and S_ISGID shall be cleared»). No single quote (MODES rides one).
  // 主开发 r12205 (B): ON A FOLDER THE SET-GROUP BIT IS NO PRIVILEGE (what is made inside takes the folder's group): a folder of a copy to a new
  // name keeps the bit its MAKING gave it — inherited from a group-shared destination, read before the mode pass ($g) and put back after —
  // as the release's cp -rn left it (its mkdir gave it; the source's own bit never rides a mkdir); only its files lose both bits; a source
  // folder's SET-USER bit (no meaning on a folder here) is taken off too: the release's copy never gave it (主开发 r12219)
  // a MOVE across disks (the owned road) gives a FOLDER its source's two bits EXACTLY, after the numeric mode (GNU chmod's numeric mode
  // keeps a folder's set-group bit: the one its stage inherited from a group-shared destination stayed, where the release's move gives the
  // source's exact mode — the kit's walk at 57d830361); the single file and the top item are never folders ("$p" is the MODES pass's source)
  // 主开发 r12427: THE STAGE NEVER CARRIES EITHER BIT — the source's mode read by stat is taken WITHOUT the set-user and set-group bits before
  // every exact chmod (the sticky bit kept: a leading digit's lowest bit), so no staged item holds them even for an instant; bitsOff then
  // GIVES a file its source's bits only where it stands owned as its source (the owned road), and a folder its bits as before
  // r12871 (1) / r12876: A FILE's BITS ARE THE ONE READ's — the stat's mode string keeps its two bits aside (mb) before the strip, and the
  // owned road gives a FILE those, never a second test of the source's path; where the string has three digits mb is nought and a moved
  // file's bits are not given (the release's exact chmod of three digits cleared them there: a NAMED limit, not measured on a machine of
  // that kind). A FOLDER's bits stay the release's two tests of the source's own path: what the stat's second form prints for a folder
  // carrying the set-group bit is not measured (主开发 r12876)
  const NOBITS_C = 'case $m in [0-7][0-7][0-7][0-7]) mb=${m%???}; m=$(( mb & 1 ))${m#?} ;; *) mb=0 ;; esac';
  const bitsOff = (owned, dst) => (owned ? `if [ -d ${dst} ]; then { { [ -g "$p" ] && chmod g+s -- ${dst}; } || chmod g-s -- ${dst}; { [ -u "$p" ] && chmod u+s -- ${dst}; } || chmod u-s -- ${dst}; } 2>/dev/null || :; fi; if [ "$(stat -c %u:%g -- ${dst} 2>/dev/null || stat -f %u:%g -- ${dst} 2>/dev/null)" = "$o" ]; then if [ -d ${dst} ]; then :; else { if [ $(( mb & 4 )) -ne 0 ]; then chmod u+s -- ${dst}; fi; if [ $(( mb & 2 )) -ne 0 ]; then chmod g+s -- ${dst}; fi; } 2>/dev/null || :; fi; else chmod u-s,g-s -- ${dst} 2>/dev/null || :; fi; `
    : `if [ -d ${dst} ]; then { chmod u-s -- ${dst}; if [ -n "$g" ]; then chmod g+s -- ${dst}; else chmod g-s -- ${dst}; fi; } 2>/dev/null || :; else chmod u-s,g-s -- ${dst} 2>/dev/null || :; fi; `);   // r12219: a source folder's set-user bit never rides (its making never gives it)
  // the folder's file pass (find -exec … {} +, any name): the mark read before each file, every later batch ended by it; a landed file a dot
  const FILES = `S=$1; M=$2; H=$3; shift 3; if [ -e "$M" ]; then exit 1; fi; for p; do if [ -e "$M" ]; then exit 1; fi; cp -RP -- "$p" "$S/\${p#./}" || exit 1; ${move ? `[ -L "$p" ] || touch -r "$p" -- "$S/\${p#./}" 2>/dev/null || :; ` : ''} printf . >> "$S.n"; printf . || exit 1; if [ -z "$VS_STD" ] || [ -e "$VS_STD/at-bytes" ]; then :; else case ",$VS_ST," in *,bytes,*) : > "$VS_STD/at-bytes"; until [ -e "$VS_STD/go-bytes" ]; do sleep 0.02; done ;; esac; fi; [ "$H" = 0 ] || sleep "$H"; done`;   // -R: a pipe, a socket, a device made again as what it is, never opened
  const DIRS = `S=$1; shift; for p; do [ "$p" = . ] || mkdir -m 700 -- "$S/\${p#./}" || exit 1; done`;   // 主开发 r9453 MUST 2: every folder made PRIVATE first
  // MUST 2 + (a): A COPY NEVER WIDENS WHAT IT COPIES — every folder and file of the stage given its source's EXACT mode, deepest first, before the name
  const MODES = `S=$1; shift; for p; do ${move ? '' : 'g=; if [ -d "$S/${p#./}" ] && [ -g "$S/${p#./}" ]; then g=1; fi; '}m=$(stat -c %a -- "$p" 2>/dev/null || stat -f %Lp -- "$p" 2>/dev/null) || { : > "$S.v"; continue; }; ${NOBITS_C}; ${move ? keepOwner('"$p"', '"$S/${p#./}"') : ''}chmod "$m" -- "$S/\${p#./}" 2>/dev/null || : > "$S.m"; ${bitsOff(move, '"$S/${p#./}"')}done`;   // (6) a refusal marked, said once; r9689 (d) a source gone first marked apart; MUST 3 a move keeps the owner (r9783: its refusal marked too)
  return shLine([
    `${dec('F', 1)}; ${atHome('F')}; ${dec('T', 2)}; TN=$T; ${atHome('T')}; ${dec('P', 3)}; ${atHome('P')}; ${dec('W', 6)}; R=${R}; S=$T.vs-partial-$R; M=$P/.vs-stop-$R; own=`,   // B-3972: the source, the name and its folder: arguments 1 to 3; a Replace's words for a folder at the name (they hold the name): 6
    // a path NOT ROOTED (an API's «proj»: the release's cp read it from the shell's start folder, that machine's home) is rooted here, BEFORE
    // any cd — the folder's copy runs from inside its source and then from /, where a relative stage, mark or source names another place
    'case "$F" in /*) ;; *) F="$PWD/$F" ;; esac; case "$T" in /*) ;; *) T="$PWD/$T"; S="$PWD/$S" ;; esac; case "$P" in /*) ;; *) P="$PWD/$P"; M="$PWD/$M" ;; esac',   // rooted before any cd
    `MV=${move ? 1 : ''}; XD=${xdev ? 1 : ''}`,
    // 主开发 r12511 (1): a Replace's words arrive with «@@» where the name stands (stagedCopyArgs): filled here from the name AS GIVEN — a move's
    // words name its last part (path.posix.basename's: trailing «/» off first) — so the destination never rides twice among the arguments
    ...(replace ? [(move ? 'WN=$TN; while case $WN in */) true ;; *) false ;; esac; do WN=${WN%/}; done; WN=${WN##*/}' : 'WN=$TN') + '; case $W in *@@*) W="${W%%@@*}$WN${W#*@@}" ;; esac'] : []),
    'umask 077',   // 主开发 r9578 MUST 1: everything this script makes is PRIVATE until it is given its source's exact mode (the stage, its marks, a pipe made again)
    // — and so a copy whose source's mode could not be read stands readable by its owner only: the note source_changed (src/lib/file-explorer-ops.js) says exactly that, from this line
    'ME=$(id -u 2>/dev/null); MG=$(id -G 2>/dev/null); export ME MG',   // 主开发 r9783 (6): who this login is — whether it could have given an owner
    // 主开发 r9578: a suite's STALL at one step's edge (the routes never hand it): the script marks it and waits, so the walk of cut points can read
    // the far disk there, press Cancel or lose the link; with none it is one empty test
    `${dec('VS_ST', 4)}; ${dec('VS_STD', 5)}; export VS_ST VS_STD`,   // the suite's stall: arguments 4 and 5 (empty from the routes)
    'stall() { [ -n "$VS_STD" ] || return 0; case ",$VS_ST," in *",$1,"*) ;; *) return 0 ;; esac; : > "$VS_STD/at-$1"; until [ -e "$VS_STD/go-$1" ]; do sleep 0.02; done; }',   // a list of labels, each its own mark
    'said() { printf "%s\\n" "$*" >&2; }; say() { printf "\\n%s\\n" "$*"; }',   // 主开发 r9689 MUST 1 / (e): every marker on a line of its own — the dots before it never join it
    'gone() { [ -z "$own" ] || { [ -L "$S" ] || chmod -R u+rwx -- "$S" 2>/dev/null || :; rm -rf -- "$S" "$S.n" "$S.m" "$S.v" "$S.o" 2>/dev/null; own=; }; rm -f -- "$M" 2>/dev/null; }',   // (5): never a chmod given a link; once (a PIPE then the EXIT trap runs it once)
    `trap 'gone' EXIT; trap 'gone; exit 7' HUP INT TERM; trap 'gone; exit 1' PIPE`,
    // the END once the name stands: a move removes its source only now; a removal that fails leaves both standing, said by name (never «moved»)
    'fin() { say VS-COPY-DONE; [ -n "$MV" ] || exit 0; stall removing; rm -rf -- "$F" 2>/dev/null; if [ -e "$F" ] || [ -L "$F" ]; then say VS-MOVE-SOURCE-LEFT; exit 6; fi; say VS-MOVE-SOURCE-GONE; exit 0; }',
    'if [ -L "$F" ]; then :; elif [ -d "$F" ]; then say VS-COPY-FOLDER; fi',   // 主开发 r9783 (3): said FIRST — no left-stage line pushes it out of the head (r9689 (c))
    'for x in "$T".vs-partial-*; do { [ -e "$x" ] || [ -L "$x" ]; } || continue; say "VS-COPY-LEFT $(printf %s "${x##*/}" | tr \'\\n\\r\' \'??\')"; done',   // 主开发 r9689 (e): a name's own line breaks never make a marker
    replace ? `if [ -L "$T" ]; then :; elif [ -d "$T" ]; then said "$W"; exit 5; fi` : 'if [ -e "$T" ] || [ -L "$T" ]; then said "exists"; exit 3; fi',
    ...(move ? [   // a move ON ONE DISK: one rename, as the release's (nothing to stop)
    'fd=$(stat -c %d -- "$F" 2>/dev/null || stat -f %d -- "$F" 2>/dev/null); pd=$(stat -L -c %d -- "$P" 2>/dev/null || stat -L -f %d -- "$P" 2>/dev/null)',
    'if [ -z "$XD" ] && [ -n "$fd" ] && [ "$fd" = "$pd" ]; then',
    replace ? '  stall renaming; say VS-NAMING; if [ -L "$T" ] && [ -d "$T" ]; then rm -f -- "$T" && say VS-NAME-FREED; fi; stall removed; mv -f -- "$F" "$T" || exit 1'   // 主开发 r9783 (1): «naming» said BEFORE what stands at the name is removed
      : '  stall renaming; say VS-NAMING; if mv -n -- "$F" "$T"; then :; else { [ -e "$T" ] || [ -L "$T" ]; } && { said "a name was made at $T meanwhile: nothing was moved"; exit 3; }; exit 1; fi',
    '  if [ -e "$F" ] || [ -L "$F" ]; then said "a name was made at $T meanwhile: nothing was moved"; exit 3; fi',
    '  say VS-MOVE-RENAMED; exit 0',
    'fi',
    ] : []),
    ...(replace && !move ? [] : [   // a LINK at the top is copied AS THE LINK (the release's cp -rn kept it so; a move's mv moved the link itself): never followed, a link to a folder never walked
    'if [ -L "$F" ] || [ -p "$F" ] || [ -S "$F" ] || [ -b "$F" ] || [ -c "$F" ]; then',   // (d): a pipe, a socket, a device made again as what it is, never opened
    `  if [ -L "$F" ]; then ln -s -- "$(readlink -- "$F")" "$S" || exit 1; ${move ? keepOwner('"$F"', '"$S"', '-h ') : ''}else cp -RP -- "$F" "$S" || exit 1; ${move ? keepOwner('"$F"', '"$S"') : ''}if m=$(stat -c %a -- "$F" 2>/dev/null || stat -f %Lp -- "$F" 2>/dev/null) && ${NOBITS_C}; then chmod "$m" -- "$S" 2>/dev/null || say VS-COPY-NOMODES; ${bitsOff(move, '"$S"')}else say VS-COPY-CHANGED; fi; fi; own=1; if [ -e "$S.o" ]; then rm -f -- "$S.o"; say VS-COPY-OWNERLESS; fi; printf . || exit 1`,   // made exclusively under the paste's own partial name
    replace ? `  if [ -L "$T" ]; then :; elif [ -d "$T" ]; then said "$W"; exit 5; fi` : '  if [ -e "$T" ] || [ -L "$T" ]; then said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',
    replace ? '  say VS-NAMING; if [ -L "$T" ] && [ -d "$T" ]; then rm -f -- "$T" && say VS-NAME-FREED; fi; stall removed; mv -f -- "$S" "$T" || exit 1; b=${S##*/}' : '  say VS-NAMING; mv -- "$S" "$T" || exit 1; b=${S##*/}',
    '  if [ -e "$T/$b" ] || [ -L "$T/$b" ]; then mv -- "$T/$b" "$S" 2>/dev/null || rm -f -- "$T/$b"; said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',
    '  own=; stall taken; say VS-NAME-TAKEN; fin',
    'fi',
    ]),
    'if [ -L "$F" ]; then :; elif [ -d "$F" ]; then',
    '  mkdir -m 700 -- "$S" || exit 1; own=1; : > "$S.n"',
    '  stall staged',
    '  cd -- "$F" || exit 1',
    `  t=$(find . -type d -o -exec sh -c 'for p; do printf .; done' sh {} + | wc -c | tr -d ' ')`,
    `  find . -type d -exec sh -c '${DIRS}' sh "$S" {} + || exit 1`,
    `  find . -type d -o -exec sh -c '${FILES}' sh "$S" "$M" ${H} {} +`,
    '  n=$(wc -c < "$S.n" | tr -d \' \')',
    '  if [ -e "$M" ]; then say "VS-COPY-STOP ${n:-0} ${t:-0} 0 0"; exit 4; fi',
    '  [ "${n:-0}" = "${t:-0}" ] || { said "the copy of $F stopped after ${n:-0} of ${t:-0} files"; exit 1; }',
    ...(move ? [`  find . -type l -exec sh -c 'S=$1; shift; for p; do ${keepOwner('"$p"', '"$S/${p#./}"', '-h ')}done' sh "$S" {} + || :`] : []),   // 主开发 r9689 MUST 3: a move's links keep their owner
    `  find . -depth -type l -o -exec sh -c '${MODES}' sh "$S" {} + || exit 1; if [ -e "$S.m" ]; then rm -f -- "$S.m"; say VS-COPY-NOMODES; fi; stall modes`,   // the modes, deepest first (a read-only folder still holds its files)
    '  if [ -e "$S.o" ]; then rm -f -- "$S.o"; say VS-COPY-OWNERLESS; fi',   // 主开发 r9783 (6): the owner the login could have given, refused — said once
    '  if [ -e "$S.v" ]; then rm -f -- "$S.v"; say VS-COPY-CHANGED; fi',   // 主开发 r9689 (d): a source file gone before its mode was read — said as that, never as a disk without modes
    '  cd / || exit 1; sync_tree "$S" || exit 1; printf . || exit 1',
    '  if [ -e "$T" ] || [ -L "$T" ]; then said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',
    '  say VS-NAMING; mv -- "$S" "$T" || exit 1; b=${S##*/}',
    '  if [ -e "$T/$b" ] || [ -L "$T/$b" ]; then chmod u+w -- "$T/$b" 2>/dev/null; mv -- "$T/$b" "$S" 2>/dev/null || rm -rf -- "$T/$b"; said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // a folder made there in the last instant took the stage INSIDE it: taken back out
    '  rm -f -- "$S.n"; own=; stall taken; say VS-NAME-TAKEN; stall named; stall syncing; sync_tree "$P" || :; fin',   // 主开发 r9578 MUST 2: the name taken, said at once
    'fi',
    '[ -f "$F" ] || { said "$F is not a regular file (a pipe, a socket or a device): it was not copied"; exit 1; }',   // (d): never opened, never a hang
    '( umask 077; set -C; : > "$S" ) || exit 1; own=1',   // 主开发 r9578 MUST 1: the stage PRIVATE from its first byte — its source's exact mode only once it is whole
    'stall staged',
    `z=$(wc -c < "$F" | tr -d ' ') || exit 1`,
    `if [ "$z" -le ${AT} ]; then cp -- "$F" "$S" || exit 1; stall bytes; else`,
    `  say VS-COPY-PIECES; i=0; n=$(( (z + ${PC} - 1) / ${PC} ))`,
    `  while [ "$i" -lt "$n" ]; do if [ "$i" = 1 ]; then stall bytes; fi; if [ -e "$M" ]; then say "VS-COPY-STOP 0 1 $((i * ${PC})) $z"; exit 4; fi; dd if="$F" of="$S" bs=${PC} skip=$i seek=$i count=1 conv=notrunc 2>/dev/null || exit 1; i=$((i + 1)); printf . || exit 1; [ ${H} = 0 ] || sleep ${H}; done`,
    `  [ "$(wc -c < "$S" | tr -d ' ')" = "$z" ] || { said "the copy of $F was not whole"; exit 1; }`,
    'fi',
    `if m=$(stat -c %a -- "$F" 2>/dev/null || stat -f %Lp -- "$F" 2>/dev/null) && ${NOBITS_C}; then ${replace || move ? keepOwner('"$F"', '"$S"') : ''}chmod "$m" -- "$S" 2>/dev/null || say VS-COPY-NOMODES; ${bitsOff(!!(replace || move), '"$S"')}else say VS-COPY-CHANGED; fi`,   // MUST 3 (r9689): a Replace or a move keeps the owner first (its chmod after it gives back a bit chown clears); (d)   // (6): a disk that keeps no modes — the copy lands, said
    'if [ -e "$S.o" ]; then rm -f -- "$S.o"; say VS-COPY-OWNERLESS; fi',   // 主开发 r9783 (6): the owner the login could have given, refused — said once (the single file)
    ...(replace || move ? ['touch -r "$F" -- "$S" 2>/dev/null || :'] : []),   // a Replace keeps the source's times, as its cp -p did (a move too)
    'stall modes',
    'sync_file "$S" || exit 1',
    'printf . || exit 1',   // the hub's link asked once more before the name is taken: a link gone raises PIPE here (or fails the write), the trap removes the stage
    ...(replace ? [
    `if [ -L "$T" ]; then :; elif [ -d "$T" ]; then said "$W"; exit 5; fi`,   // a Replace's LAST look: a folder at the name is never replaced
    'say VS-NAMING; if [ -L "$T" ] && [ -d "$T" ]; then rm -f -- "$T" && say VS-NAME-FREED; fi; stall removed; b=${S##*/}; mv -f -- "$S" "$T" || exit 1',   // 主开发 r9783 (1)
    'if [ -e "$T/$b" ] || [ -L "$T/$b" ]; then mv -- "$T/$b" "$S" 2>/dev/null || rm -f -- "$T/$b"; said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // a folder made there in the last instant: taken back out
    'own=; stall taken; say VS-NAME-TAKEN; stall named; fin',
    ] : []),
    'if [ -e "$T" ] || [ -L "$T" ]; then said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // the LAST look before the name: a folder made at it meanwhile would take the stage INSIDE it (ln and mv put a file into a folder)
    'b=${S##*/}; say VS-NAMING; if ln -- "$S" "$T" 2>/dev/null; then',   // 主开发 r9689 (a): said BEFORE every take — an end after it with no «taken» is not known
    '  if [ -e "$T/$b" ] || [ -L "$T/$b" ]; then rm -f -- "$T/$b"; said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // made in the last instant: the link inside it taken back
    '  rm -f -- "$S"; own=; else',
    '  if [ -e "$T" ] || [ -L "$T" ]; then said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',
    '  mv -- "$S" "$T" || exit 1',
    '  if [ -e "$T/$b" ] || [ -L "$T/$b" ]; then mv -- "$T/$b" "$S" 2>/dev/null || rm -f -- "$T/$b"; said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi; own=',
    'fi',
    'stall taken',
    'say VS-NAME-TAKEN',
    'stall named',
    'fin',
  ]);
}
/** B-3972 (主开发 r12439 (1)): THE STAGED COPY's ONE COMMAND — the builder's form: SYNC_FILE, SYNC_TREE and the script as one fixed sh line,
 *  the source, the name, the name's folder, the suite's stall (label, folder) and a Replace's words its six encoded arguments; past the bound refused by name */
const stagedCopyLine = (o) => `${SYNC_FILE}; ${SYNC_TREE}; ${stagedCopyScript(o)}`;
const stagedCopyArgs = ({ from, to, stall = null, replace = '', move = false }) => {
  // a Replace's words with «@@» where the name stands (the script fills it): the destination is never a second argument (主开发 r12511 (1))
  const w = String(replace || ''), nm = move ? path.posix.basename(to) : String(to), k = nm ? w.indexOf(nm) : -1;
  return [from, to, path.posix.dirname(to), stall ? String(stall.label || '') : '', stall ? String(stall.dir || '') : '', k >= 0 ? `${w.slice(0, k)}@@${w.slice(k + nm.length)}` : w];
};
const promised = (fn) => { try { return Promise.resolve(fn()); } catch (e) { return Promise.reject(e); } };   // a throw is the promise's refusal
const stagedCopyBuilt = (o) => RC.remoteCommand(stagedCopyLine(o), stagedCopyArgs(o));   // the same command whole (the suites' handle)
/** the hub's side of stagedCopyScript: its child (no bound: the held Cancel is the stop), the Cancel written as the stop mark over the
 *  link and the child ended by its handle CANCEL_END_MS later (its trap removes the stage at the hang-up), the answer from its lines */
async function sameHostStagedCopy(R, { from, to, op, rnd, replace = '', move = false }) {
  from = String(from).replace(/(.)\/+$/, '$1'); to = String(to).replace(/(.)\/+$/, '$1');   // 主开发 r9578 (4): «link/» read as its folder would let a move empty the link's target
  const seam = (op && op.farSeam) || null;   // 主开发 r9578: the walk of cut points' seam (a stall, across disks, small pieces, a short end) — a suite's only
  const built = { from, to, rnd, replace, move, ...(seam ? { stall: seam.stall ? { label: seam.stall, dir: seam.dir } : null, xdev: !!seam.xdev, ...(seam.at ? { at: seam.at, size: seam.size } : {}) } : {}) };
  const kept = (replace ? 'the file standing at its name stays as it was' : 'nothing stands at its name') + (move ? ' — the source stands as it was' : ''), rp = { ...(replace ? { replace: true } : {}), ...(move ? { move: true } : {}) };
  { const p = pressedBefore(op, move ? 'moved' : 'copied'); if (p) return p; }
  let child;   // B-3972 (主开发 r12439 (1)): the builder's form — the names its encoded arguments; a name past its bound answers in this road's shape, nothing started
  // (主开发 r12517) the catch also answers a throw of the runner's own spawn (R.fs._spawn), with the last line of its words
  try { child = R.fs._spawn(R.host, RC.remoteCommand(stagedCopyLine(built), stagedCopyArgs(built))); } catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) } }; }
  child.on('error', () => { });
  if (!child.stdout || !child.stderr) return { status: 400, body: { error: 'the copy could not be started on that machine' } };
  let out = '', err = '', head = '';   // head: the lines the script says before its first dot (a stage left, pieces) — no dot pushes them out
  let named = false, naming = false, endT = null;   // 主开发 r9578 MUST 2: from the name taken the copy HAS LANDED — a Cancel then ends nothing
  child.stdout.on('data', (d) => { if (head.length < 4096) head += d; out = (out + d).slice(-8192); if (!naming && /^(VS-NAMING|VS-NAME-TAKEN|VS-MOVE-RENAMED)$/m.test(out)) { naming = true; if (endT) { clearTimeout(endT); endT = null; } } if (!named && /^(VS-NAME-TAKEN|VS-MOVE-RENAMED)$/m.test(out)) named = true; });   // r9689 (a)/(e): whole lines; from «naming» on no end is armed
  child.stderr.on('data', (d) => { err = (err + d).slice(-8192); });
  const mark = `${path.posix.dirname(to)}/.vs-stop-${rnd}`;
  // (c): the mark is written only while the copy is open, and removed once it closed — a press that lands after the trap leaves no file
  let closed = false, markSent = null;
  child.once('close', () => { closed = true; if (markSent) markSent.finally(() => promised(() => R.fs._run(R.host, RC.remoteCommand(`${dec('m', 1)}; ${atHome('m')}; rm -f -- "$m"`, [mark]))).catch(() => { })); });
  let ended = false;
  const endChild = () => { if (child.pid > 0 && Number.isInteger(child.pid) && child.exitCode === null && child.signalCode === null) { ended = true; try { child.kill('SIGTERM'); } catch { } } };
  if (op) { op.holdsCancel = true; op.cancel = () => { if (closed || markSent) return; if (naming) { op.cancelRoad = 'landed'; return; } markSent = promised(() => R.fs._run(R.host, RC.remoteCommand(`${dec('m', 1)}; ${atHome('m')}; : > "$m"`, [mark]))).catch(endChild); const t = endT = setTimeout(endChild, (seam && seam.endMs) || CANCEL_END_MS); if (t.unref) t.unref(); child.once('close', () => clearTimeout(t)); }; if (op.cancelAsked) op.cancel(); }
  // the mark's command built inside promised (主开发 r12511 (2)): a refused build ends the child as a failed mark does — never a throw out of the press
// DEFENSIVE ONLY (主开发 r12517): its scene cannot form — the mark's command is shorter than the start, which already built
  const code = await new Promise((resolve) => child.on('close', (c) => resolve(c)));
  const left = [...head.matchAll(/^VS-COPY-LEFT (.+)$/gm)].map((m) => ({ code: 'stage_left', name: m[1], dest: path.posix.dirname(to) }));   // the folder it stands in
  if (/^VS-COPY-NOMODES$/m.test(out)) left.push({ code: 'modes_not_kept', name: path.posix.basename(to), dest: path.posix.dirname(to) });   // (6): said, never silent
  if (/^VS-COPY-OWNERLESS$/m.test(out)) left.push({ code: 'owner_not_kept', name: path.posix.basename(to), dest: path.posix.dirname(to) });   // 主开发 r9783 (6): an owner the login could have given, refused
  if (/^VS-COPY-CHANGED$/m.test(out)) left.push({ code: 'source_changed', name: path.posix.basename(to), dest: path.posix.dirname(to) });   // 主开发 r9689 (d): a source gone mid-copy, said as that
  if (op && /^VS-COPY-PIECES$/m.test(head)) op.cancelRoad = 'pieces';   // (b): a Cancel that still lands came after its last look, never «in one piece»
  if (op && op.cancelAsked && !op.cancelRoad && /^VS-MOVE-RENAMED$/m.test(out)) op.cancelRoad = 'renamed';   // 主开发 r9783 (2): a move on one disk is ONE rename — nothing was written
  if (op && op.cancelAsked && !op.cancelRoad && /^VS-COPY-FOLDER$/m.test(head)) op.cancelRoad = 'folder';   // 主开发 r9689 (c): a folder that landed after a press, said as a folder
  const withNotes = (body) => (left.length ? { ...body, notes: left } : body);
  const name = path.posix.basename(to);
  if (code === 0 && /^(VS-COPY-DONE|VS-MOVE-RENAMED)$/m.test(out)) return { status: 200, body: withNotes({ success: true, dest: to }) };
  // a move whose copy stands at its name but whose source could not be removed whole: BOTH stand, said by name — never «moved»
  if (move && code === 6 && /^VS-MOVE-SOURCE-LEFT$/m.test(out)) return { status: 400, body: withNotes({ error: `${name} was copied to its new place, but its source could not be removed whole: both stand — what is left of it stays at ${from}`, code: 'move_source_left', params: { name, from } }) };
  if (named) {   // MUST 2: the name was taken — landed, whatever came after (a press, the hub's end, a lost link)
    if (!move || /^(VS-MOVE-SOURCE-GONE|VS-MOVE-RENAMED)$/m.test(out)) return { status: 200, body: withNotes({ success: true, dest: to }) };
    return { status: 400, body: withNotes({ error: `${name} stands at its new place, but the link was lost before its source's removal was heard: the source may still stand`, code: 'move_source_unknown', params: { name } }) };
  }
  // 主开发 r9689 (a): the link ended AFTER «naming» and before «taken» (the hub's own end, a lost link, a signal there): whether it landed is NOT KNOWN
  if (naming && (ended || code === 255 || code === null || code === 7)) return { status: 400, body: withNotes(move ? { error: `the link to that machine ended while ${name} was taking its new name there: whether it was moved is not known — look in «${path.posix.dirname(to)}» and at its source`, code: 'landing_unknown', params: { name, dest: path.posix.dirname(to), move: true } } : { error: `the link to that machine ended while ${name} was taking its name there: whether it landed is not known — look in «${path.posix.dirname(to)}»`, code: 'landing_unknown', params: { name, dest: path.posix.dirname(to) } }) };
  const st = /^VS-COPY-STOP (\d+) (\d+) (\d+) (\d+)$/m.exec(out);
  if (op && op.cancelAsked && code === 4 && st) {
    if (Number(st[4]) > 0) return { status: 400, body: withNotes({ error: `the Cancel stopped ${name} at ${st[3]} of ${st[4]} bytes: its unfinished copy was removed${replace || move ? ` — ${kept.replace(/^nothing stands at its name — /, '')}` : ''}`, cancelled: true, code: 'cancel_in_file', params: { name, bytes: Number(st[3]), size: Number(st[4]), move: false, ...rp } }) };
    return { status: 400, body: withNotes({ error: `cancelled after ${st[1]} of ${st[2]} files: the unfinished copy of ${name} was removed, ${kept}`, cancelled: true, code: 'cancel_staged', params: { name, landed: Number(st[1]), total: Number(st[2]), ...rp } }) };
  }
  if (op && op.cancelAsked && ended) return { status: 400, body: withNotes({ error: `cancelled: the hub ended its link to the copy of ${name} on that machine — its unfinished copy is removed there as it ends, ${kept}`, cancelled: true }) };
  // (b): the ssh client's own end with no closing line of the script: UNKNOWN — the copy there may still finish (its name taken) or end by itself
  if (/^VS-COPY-DONE$/m.test(out) && !ended && (code === 255 || code === null)) return move && !/^VS-MOVE-SOURCE-GONE$/m.test(out) ? { status: 400, body: withNotes({ error: `${name} stands at its new place, but the link was lost before its source's removal was heard: the source may still stand`, code: 'move_source_unknown', params: { name } }) } : { status: 200, body: withNotes({ success: true, dest: to }) };
  if (!ended && (code === 255 || code === null)) return { status: 400, body: withNotes({ error: `the link to that machine was lost: the copy of ${name} there may still finish or be removed by itself`, code: 'link_lost', params: { name } }) };
  if (code === 5 && replace) return { status: 400, body: withNotes({ error: lastWords(err) }) };   // a folder at a Replace's name: the release's words
  if (code === 3) return { status: /made at .* meanwhile/.test(err) ? 400 : 409, body: /made at .* meanwhile/.test(err) ? { error: lastWords(err), code: 'made_meanwhile', params: { name, ...rp } } : { error: 'exists', dest: to } };
  // 主开发 r12178 F3: once «naming» was said, what stood at the name (a link to a folder) may have been removed — never «stays as it was»
  // r12427 S1: EXACT — only a link to a folder is ever removed at the name, and the script says VS-NAME-FREED once it was: then the reply
  // says that; without it the rename that failed left the name as it stood («stays as it was» is true)
  const afterNaming = naming && replace && /^VS-NAME-FREED$/m.test(out), keptNow = afterNaming ? `the link to a folder that stood at its name was removed${move ? ' — the source stands as it was' : ''}` : kept;
  return { status: 400, body: withNotes({ error: `the copy of ${name} on that machine did not finish (${tailOf(err) || `exit ${code}`}): ${keptNow}`, code: 'copy_unfinished', params: { name, ...rp, ...(afterNaming ? { named: true } : {}) } }) };
}
async function sameHostMerge(R, { from, to, move, op }) {
  let dir; try { dir = (await R.fs.info(R.host, from)).isDirectory; } catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: 'source not found: ' + e.message } }; }   // verify-r2: the code rides along
  if (!dir) {
    // row B-420a (主开发 r9366 (1)): a Replace of ONE FILE there was one cp -p into a partial and mv -f onto the name under the 120 s bound, its
    // Cancel not held (the page said «Cancelled» while it ran on and landed): now the far script's Replace form — pieces, the mark read between
    // them, a folder at the name refused in these words, mv -f only at its end, the file standing there untouched at a Cancel; held, no bound
    const stageRnd = require('crypto').randomBytes(6).toString('hex');   // the paste's own stage name there (its own line: the merge's anchors stay once)
    // follow (主开发 r9366 (2)): its MOVE too (one mv -f under the bound, the Cancel not held: across disks a copy that ran on) — on one disk one
    // rename, across disks carried, the source removed only after the name stands
    return sameHostStagedCopy(R, { from, to, op, rnd: stageRnd, replace: move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`, move });
  }
  const base = path.posix.basename(from.replace(/\/+$/, '')), parent = path.posix.dirname(to);
  // B-3972 (ii-b) (主开发 r11682, THE THREE-LAYER ROAD): the login shell sees only the builder's form; ONE script — the reader (tar of the
  // source in its parent) | the merge in a SUBSHELL (its traps and its exit there, the pipe's last: its status the script's) — every name an
  // encoded argument decoded once at its head, the merge reading them through its own variables (folderMergeScript's P T B D)
  const ownFs = '{ [ "$(stat -L -c %d -- "$T" 2>/dev/null)" = "$(stat -L -c %d -- "$P" 2>/dev/null)" ] || sync_tree "$T"; }';
  const rnd = require('crypto').randomBytes(6).toString('hex');
  const asVar = (v) => `"$${v}"`;
  const merge = folderMergeScript({ rnd, parent: 'xP', dest: 'xT', base: 'xB', shq: asVar, shqp: asVar, ownFs, shown: 'xD' });
  const names = `${dec('xs', 1)}; ${atHome('xs')}; ${rel('xs')}; ${dec('xB', 2)}; ${dec('xP', 3)}; ${atHome('xP')}; ${dec('xT', 4)}; ${atHome('xT')}; ${dec('xD', 5)}`;
  // 主开发 r13934 FORM H: the pack runs INSIDE the folder and packs «.» (its name never reaches tar). 主开发 r13935 (A): A LINKED ROOT — the
  // release's tar stored it as a link: to a name that stood nowhere it landed as a link, its target as written; onto what stands the merge
  // refused it in these words (a link, a file, a folder: its tcheck and M1). Carried here as a link, refused only there
  const linkRoot = 'said() { printf "%s\\n" "$*" >&2; }; if [ -L "$xT" ]; then said "a link stands at $xD: a folder is not copied over it"; exit 3; fi; if [ -d "$xT" ]; then said "the copy of $xB is a link or a file: it is not merged into the folder $xD"; exit 3; fi; if [ -e "$xT" ]; then said "a file stands at $xD: a folder is not copied over it"; exit 3; fi; '
    + 'l=$(readlink -- "$xs/$xB"; printf .); l=${l%.}; l=${l%?}; mkdir -p -- "$xP" && ln -s -- "$l" "$xT" || exit 1; sync_tree "$xP" || exit 1; printf "%s\\n" VS-MERGE-NEW';
  const script = `${names}; ${SYNC_TREE}; if [ -L "$xs/$xB" ]; then ${linkRoot}; else { ( cd "$xs" && cd -- "./$xB" && exec tar -cf - . ) || echo "VS-SRC-FAILED $?" >&2; } | ( ${merge} ); fi`;
    { const p = pressedBefore(op, move ? 'moved' : 'copied'); if (p) return p; }
  // 主开发 r12142 F2, A ROAD NEVER THROWS OUT OF ITS REPLY SHAPE: the command built (and started) inside a try, as the file branch's is —
  // a name past the builder's bound (remote_command_too_long) answers in this road's own shape, the builder's words in it, nothing started
  let child;
  try { child = R.fs._spawn(R.host, RC.remoteCommand(script, [path.posix.dirname(from.replace(/\/+$/, '')), base, parent, to, to])); }   // one sh whatever the login shell (M-2)
  catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) } }; }
  child.on('error', () => { });   // heard here; its close answers (RemoteFs._spawn says a start that failed)
  if (!child.stdout || !child.stderr) return { status: 400, body: { error: 'the merge could not be started on that machine' } };
  let out = '', err = '';   // its consumers in the same turn as its start (the reader law: nothing between them)
  child.stdout.on('data', (d) => { out = (out + d).slice(-8192); });
  child.stderr.on('data', (d) => { err = (err + d).slice(-8192); });
  // fresh read 3 (S2): a Cancel writes the merge's own STOP MARK on that machine (its book K: the DIRS / FILES passes stop at their next
  // batch, the count said, exit 4) — the road holds its cancel and answers it. 主开发 r7147 (2): a mark NOT written (before the book exists,
  // a far disk that hangs, a link down) or a merge that has not ended CANCEL_END_MS after the Cancel: its child is ended by its OWN handle
  // (still running, read again at the signal), as the road between machines ends its children — never a Cancel left waiting on that machine
  const book = `${to.replace(/\/+$/, '')}/${PARTIAL_SUFFIX}-${rnd}/.vs-keep-${rnd}`;
  let ended = false;   // the road ended its child by its handle after a Cancel
  const endChild = () => { if (child.pid > 0 && Number.isInteger(child.pid) && child.exitCode === null && child.signalCode === null) { ended = true; try { child.kill('SIGTERM'); } catch { } } };
  if (op) { op.holdsCancel = true; op.cancel = () => { R.fs._run(R.host, RC.remoteCommand(`${dec('k', 1)}; ${atHome('k')}; [ -d "$k" ] && : > "$k/stop"`, [book])).catch(endChild); const t = setTimeout(endChild, CANCEL_END_MS); if (t.unref) t.unref(); child.once('close', () => clearTimeout(t)); }; }
  const code = await new Promise((resolve) => child.on('close', (c) => resolve(c)));
  const notes = [...out.matchAll(/^VS-MERGE-(LEFT|SKIPPED) (.+)$/gm)].map((m) => ({ code: m[1] === 'LEFT' ? 'stage_left' : 'stage_skipped', name: m[2], dest: to }));
  const srcFailed = /VS-SRC-FAILED (\d+)/.exec(err);
  const withNotes = (body) => (notes.length ? { ...body, notes } : body);
  // 主开发 r7147 (2): a merge the road ENDED after a Cancel — what had landed is not counted there; a move removes its source only on a
  // whole merge (code 0), so it kept it. 主开发 r7248: SAID ONLY AS THE ROAD KNOWS IT — the hub ended its own end of the link (its ssh
  // client); a far `tar | sh` with no pty may still be ending there (until its next write meets the closed pipe)
  if (op && op.cancelAsked && ended) return { status: 400, body: withNotes({ error: `cancelled: the hub ended its link to the merge into ${to} on that machine — that merge may still be ending there${move ? '; the move kept its source' : ''}`, cancelled: true }) };
  const stopped = op && op.cancelAsked && code === 4 ? { cancelled: true } : {};   // S2: the Cancel's own stop, its count said
  // fresh read 3 (S1): the source's failure is said only when the merge TOOK the archive (exit 0, 4, 6) — a refusal before it read (3, 5),
  // a failed extract or a stop ends the archive's reader itself: the merge's own words alone
  if (srcFailed && [0, 4, 6].includes(code) && !stopped.cancelled) return { status: 400, body: withNotes({ error: `the source could not be read whole on that machine (${tailOf(err.replace(/VS-SRC-FAILED \d+/g, '')) || srcFailed[1]}); ${move ? 'the move kept its source' : 'what landed stays'}` }) };
  if (code !== 0) return { status: 400, body: withNotes({ error: stopped.cancelled ? `landed ${(/VS-MERGE (\d+) (\d+)/.exec(out) || [])[1] || '?'} of ${(/VS-MERGE (\d+) (\d+)/.exec(out) || [])[2] || '?'} in ${to}: cancelled` : [3, 4, 5, 6, 7].includes(code) ? mergeWordsOf(code, err.replace(/^VS-SRC-FAILED \d+$/gm, ''), out, to, tailOf) : 'the merge failed on that machine: ' + (tailOf(err) || code), ...stopped }) };
  if (move && notes.some((n) => n.code === 'stage_skipped')) notes.push({ code: 'source_kept', name: base, dest: to });
  else if (move) { try { await R.fs.remove(R.host, from); } catch (e) { return { status: 400, body: withNotes({ ...fsErrorBody(e), error: `merged into ${to}, but the source could not be removed there: ${e.message}` }) }; } }   // verify-r2: the code rides along
  return { status: 200, body: withNotes({ success: true, dest: to }) };
}

/** B-e0df round 3, law (B) (主开发 r6341): A MOVE NEVER REMOVES A SOURCE ITS OWN DESTINATION STANDS IN. Before any byte of a move with Replace
 *  onto a name that stands (a COPY with Replace too: its archive would read the stage it writes): (i) ONE MACHINE UNDER TWO NAMES — each
 *  machine asked once, read-only, its identity (/etc/machine-id, else its boot id — the same two on this machine and over ssh; neither: it
 *  «cannot say») handed back as a DIGEST salted with this ask's random word (where it has sha256sum / shasum; none: it «cannot
 *  say»), compared here in memory and kept nowhere, and the device:inode of the source and of the destination and each folder above it:
 *  the same identity (or neither can say) with the source among the destination's chain is refused; one that can say and one that cannot
 *  are two machines. (ii) ONE FOLDER SEEN FROM TWO MACHINES over shared storage — onto a standing FOLDER: an empty folder of the stage's
 *  form made exclusively inside it (one command there), looked for DIRECTLY inside the source from the source's machine (one read), removed
 *  by its exact name on every road; onto a standing FILE of the same name (主开发 r7147 (1)(c)): the mark made beside it, looked for beside
 *  the source. ONE question for every move with Replace: between two machines, on one ssh machine, and on this machine's own move (r7147
 *  (1)). → the refusal's words (what is known), or null. Unreached, said: over shared storage between two identities, a destination INSIDE
 *  the source (not the source itself): the mark is looked for directly inside the source only. */
async function moveIntoItself({ inst, srcHost, src, destHost, destPath, destIsDir, verb = 'moved', noun = 'folder' }) {
  const salt = require('crypto').randomBytes(8).toString('hex'), R = require('crypto').randomBytes(6).toString('hex');
  const digest = (raw) => (raw ? require('crypto').createHash('sha256').update(salt + raw).digest('hex') : '');
  const PROBE = `i=$(cat /etc/machine-id 2>/dev/null); [ -n "$i" ] || i=$(cat /proc/sys/kernel/random/boot_id 2>/dev/null); h=; [ -z "$i" ] || h=$( { printf '%s' "$2$i" | sha256sum 2>/dev/null || printf '%s' "$2$i" | shasum -a 256 2>/dev/null; } | cut -c1-64); printf 'ID %s\\n' "$h"; d() { stat -L -c '%d:%i' -- "$1" 2>/dev/null || stat -L -f '%d:%i' -- "$1" 2>/dev/null; }; p=$1; while :; do if [ -e "$p" ]; then printf 'DI %s\\n' "$(d "$p")"; fi; [ "$3" = chain ] || break; case $p in /|.) break ;; esac; p=$(dirname -- "$p"); done`;   // dirname: no comment opening in this string (a census's stripper reads one)
  const ask = async (host, p, chain) => {
    if (host) { const out = String(await inst._run(host, RC.remoteCommand(`${dec('q', 1)}; ${atHome('q')}; ${dec('w', 2)}; set -- "$q" "$w" ${chain ? 'chain' : 'one'}; ${PROBE}`, [p, salt]))); return { id: ((/^ID (\S*)$/m.exec(out) || [])[1]) || '', di: [...out.matchAll(/^DI (\d+:\d+)$/gm)].map((m) => m[1]) }; }
    let raw = ''; for (const f of ['/etc/machine-id', '/proc/sys/kernel/random/boot_id']) { try { raw = (await fs.promises.readFile(f, 'utf8')).trim(); if (raw) break; } catch { } }
    const di = []; let q = safePath(p);
    for (;;) { try { const st = await fs.promises.stat(q, { bigint: true }); di.push(`${st.dev}:${st.ino}`); } catch { } if (!chain || q === path.dirname(q)) break; q = path.dirname(q); }   // bigint: a 64-bit inode exact, as stat prints it
    return { id: digest(raw), di };
  };
  const words = `the destination ${destPath} is the ${noun} being ${verb}${noun === 'folder' ? ', or stands inside it' : ''}: nothing was ${verb}`;   // fresh read 3 (S9): a file is said as a file
  const [a, b] = await Promise.all([ask(srcHost, src, false), ask(destHost, destPath, true)]);
  if ((a.id === b.id) && a.di[0] && b.di.includes(a.di[0])) return words;   // the same machine (or neither can say), the source in the chain
  // 主开发 r7147 (1)(c): A FILE too — its mark made BESIDE the destination (in its folder) and looked for BESIDE the source when the two names
  // are equal (one file seen through a second mount, or from two machines over shared storage); another name: two files, nothing to ask
  const fileOf = (p) => ({ dir: path.posix.dirname(String(p).replace(/\/+$/, '')), name: path.posix.basename(String(p).replace(/\/+$/, '')) });
  if (!destIsDir && fileOf(src).name !== fileOf(destPath).name) return null;
  const markIn = destIsDir ? destPath.replace(/\/+$/, '') : fileOf(destPath).dir, seenIn = destIsDir ? src.replace(/\/+$/, '') : fileOf(src).dir;
  const mark = `${markIn}/${PARTIAL_SUFFIX}-${R}`, seen = `${seenIn}/${PARTIAL_SUFFIX}-${R}`;
  const make = () => (destHost ? inst._run(destHost, RC.remoteCommand(`${dec('m', 1)}; ${atHome('m')}; mkdir -- "$m"`, [mark])) : fs.promises.mkdir(safePath(mark)));
  const drop = () => (destHost ? inst._run(destHost, RC.remoteCommand(`${dec('m', 1)}; ${atHome('m')}; rmdir -- "$m"`, [mark])) : fs.promises.rmdir(safePath(mark))).catch(() => { });
  // fresh read 3 (S8): only a destination that may not be written lets the move go on without the mark (the merge refuses it by name);
  // any other failure to make it (a link that dropped, a probe out of time) is this move's failure, said — never «not refused»
  try { await make(); } catch (me) { if ((me && /^(EACCES|EPERM|EROFS)$/.test(me.code || '')) || /Permission denied|Read-only file system/.test(String(me && me.message))) return null; throw me; }   // nothing made (a folder that may not be written: the merge refuses it by name)
  try {
    const there = srcHost ? /^seen$/m.test(String(await inst._run(srcHost, RC.remoteCommand(`${dec('s', 1)}; ${atHome('s')}; if [ -d "$s" ]; then echo seen; else echo not-seen; fi`, [seen])))) : await fs.promises.lstat(safePath(seen)).then((st) => st.isDirectory(), (e) => { if (e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')) return false; throw e; });   // (no answer is not «not seen»: the move fails by it)
    return there ? words : null;
  } finally { await drop(); }
}

/** law (B) on ONE ssh machine (fresh read 3, M1): the door's string test cannot see a destination reached through a link or named by `~`
 *  beside an absolute path — the machine's own device:inode chain answers; 主开发 r7147 (1)(a): AND THE MARK — a second mount of the same
 *  storage (other device numbers) is one folder the chain cannot see: the destination's own kind is asked, its mark made. 主开发 r7248
 *  («unknown refuses» made whole): a kind that cannot be asked is «not there» only when the machine says nothing stands there
 *  (standsAt); any other failure is that storage's own refusal, never «a file». → body | null */
const sameHostChain = async (R, from, to, move, dir) => { let destIsDir = false; try { destIsDir = !!(await R.fs.info(R.host, to)).isDirectory; } catch (e) { let there = true; try { there = await R.fs.standsAt(R.host, to); } catch (e2) { return fsErrorBody(e2); } if (there) return fsErrorBody(e); } const no = await moveIntoItself({ inst: R.fs, srcHost: R.host, src: from, destHost: R.host, destPath: to, destIsDir, verb: move ? 'moved' : 'copied', noun: dir ? 'folder' : 'file' }); return no ? { error: no, code: 'into_itself' } : null; };
async function crossHostTransfer(req, res, { move }) {
  { const no = srcNotOnePath(req, move); if (no) return res.status(400).json(no); }   // 主开发 r14051 F3
  srcAtDoor(req);   // 主开发 r13936: its own door too (its callers' doors strip first)
  const { src, dest, srcHost, destHost, overwrite } = req.body || {};
  if (!src || !dest) return res.status(400).json({ error: 'src and dest required' });
  // r6340 (7): THE DOOR — a path on either machine is absolute or starts at its home (`~`); any other is refused by name before anything
  // is sent to any machine (a relative one would resolve against wherever each command stands)
  for (const [what, p] of [['source', src], ['destination', dest]]) if (typeof p !== 'string' || !(p.startsWith('/') || p === '~' || p.startsWith('~/'))) return res.status(400).json({ error: `the ${what} «${p}» is neither absolute nor at the home (~): nothing was sent to any machine`, code: 'path_not_rooted', params: { what, path: String(p) } });
  const inst = remoteFsFor(req);
  const op = req._transferOp || null;
  if (op) op.holdsCancel = true;   // r6470 (1): held from the road's start — a Cancel pressed during the checks over the link is answered by the road, never «Cancelled» while it runs on
  if (op) (srcHost ? remoteDuBytes(inst, srcHost, src) : localDuBytes(safePath(src))).then((b) => { if (b) op.total = b; });
  const count = (stream) => { if (op && stream) stream.on('data', (d) => { op.done += d.length; }); };
  const isDir = async (host, p) => host ? (await inst.info(host, p)).isDirectory : (await fs.promises.stat(safePath(p))).isDirectory();   // r6340 (5): off the hub's loop
  let dir;
  try { dir = await isDir(srcHost, src); } catch (e) { return res.status(400).json({ error: 'source not found: ' + e.message }); }
  const base = path.posix.basename(src.replace(/\/+$/, ''));
  const destPath = dest.endsWith('/') ? dest + base : dest;
  // B-bcb8 slice 1's follow (主开发 r5816): ONE RULE for the other machine's words on a failed copy — the folder's, the file's and the
  // source's alike: their last 200 characters, lines joined (the failing step speaks last: the sync's own line, or tar's error and its
  // closing line)
  const tailWords = (t) => { const w = String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).join(' · '); return w.length > 200 ? '…' + w.slice(-199) : w; };
  // NOTE: inst.info() exits 0 even for missing paths (its trailing echo wins),
  // so existence needs a real `[ -e ]` probe.
  // B-e0df (主开发 r6159): THE MACHINE's OWN ANSWER whether a name stands — RemoteFs.standsAt (B-6821's: quoted as the move quotes, `~` its
  // home, a probe that cannot run THROWS: said, never «absent»; the release's `[ -e ${shq(p)} ]` read `~` literally and a failure as
  // absent); this machine's by an async lstat (ENOENT = absent; any other error thrown) — no sync fs on the hub's loop
  const exists = async (host, p) => (host ? inst.standsAt(host, p) : fs.promises.lstat(safePath(p)).then(() => true, (e) => { if (e && e.code === 'ENOENT') return false; throw e; }));
  let stands;
  try { stands = await exists(destHost, destPath); } catch (e) { return res.status(400).json(fsErrorBody(e)); }
  if (!overwrite && stands) return res.status(409).json({ error: 'exists', dest: destPath });
  // law (B): a move never removes a source its own destination stands in (a folder's copy never reads the stage it writes) — asked before
  // any byte of EVERY move between machines and every folder's copy (fresh read 3, M3: a fresh name inside the source too, with or without
  // Replace), and of a file's copy with Replace onto a name that stands; the shared-storage mark only onto a standing folder
  if (move || dir || (overwrite && stands)) { let no = null; try { const dIs = stands && (destHost ? (await inst.info(destHost, destPath)).isDirectory : (await fs.promises.lstat(safePath(destPath))).isDirectory()); no = await moveIntoItself({ inst, srcHost, src, destHost, destPath, destIsDir: dIs, verb: move ? 'moved' : 'copied', noun: dir ? 'folder' : 'file' }); } catch (e) { return res.status(400).json(fsErrorBody(e)); } if (no) return res.status(400).json({ error: no, code: 'into_itself' }); }
  if (dir) {
    // r6470 (1): a Cancel asked during the checks (the source's kind, the name standing there, law (B)'s probes) ends the road here — nothing
    // was started, the source stands, and «Cancelled» is then true
    if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was sent', cancelled: true });
    // 主开发 r13683 (law (C) on every road): THE COUNT — a MOVE waits for it BEFORE THE PACK: a folder holding a socket is REFUSED here, before
    // anything is sent: the chain's own refusal (merge_stopped, the special kind's words), its first item named; NOT KNOWN keeps a move's
    // source, said below. A COPY never waits (r13685 (1)): its count starts beside the pack and is read at the end, its note when known
    // 主开发 r13935 (A): A SOURCE ROOT THAT IS A LINK — form H packs from INSIDE the folder, so a linked root never reaches tar (its cd would
    // follow it). The release's tar stored it as a link: a copy landed it as a link whose target is as written; its Replace onto what
    // stood refused it in these words. Read here, it is carried as a link with no archiver, refused only where the release refused
    const linkTo = await linkRootOf(inst, srcHost, src);
    if (linkTo != null) return carryLinkRoot(res, { inst, srcHost, src, destHost, destPath, base, linkTo, move, stands });
    const socketsP = socketsIn(inst, srcHost, src, base, move ? 120000 : 30000), sockets = move ? await socketsP : null;
    if (move && op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was sent', cancelled: true });   // r13685 (2): a Cancel pressed while the move's count ran: nothing started, the source stands
    if (move && sockets && sockets.n > 0) console.warn(`[files] ESPECIAL: a move between machines met ${sockets.n} socket(s) in the folder: refused before the pack`);   // the count alone, never a name
    if (move && sockets && sockets.n > 0) return res.status(400).json(especialStop(destPath, sockets.rel));
    // Folder transfer: tar stream from the source side piped straight into a
    // tar extract on the destination side (through the server) — no temp
    // archive, arbitrary trees, preserves permissions/symlinks.
    const { spawn } = require('child_process');
    const srcParent = path.posix.dirname(src.replace(/\/+$/, ''));
    const destParent = path.posix.dirname(destPath);
    const destBase = path.posix.basename(destPath);
    // the source's reader: started below, in the one synchronous run that gives it its consumer (主开发 r6493 (3)); a reader that never
    // started is said by its name (r6399: what is said is what happened), never «extract failed»
    let srcChild = null, srcStartFailed = null, srcClosed = false, srcEnd = null;
    let stageLocal = null, destChild = null, merging = false, localMergeTo = null;
    const localNotes = [];   // B-e0df: what THIS machine's merge said (an older stage left / skipped)
    let dstOut = '';   // the remote merge's own lines (its count, what it said)
    // B-e0df (r6076 (b) / (c)): what the merge SAID rides the answer, success or failure — another copy's stage standing in the folder (never
    // removed by its look), an earlier stage inside the copy, not copied; M-5: a MOVE whose copy skipped one did not land whole — its source
    // STAYS, said (source_kept): never a sweep of what it did not copy (r6076 (1)(b); r5902: a move removes its source only after all landed)
    const mergeNotes = () => [...String(dstOut || '').matchAll(/^VS-MERGE-(LEFT|SKIPPED) (.+)$/gm)].map((m) => ({ code: m[1] === 'LEFT' ? 'stage_left' : 'stage_skipped', name: m[2], dest: destPath })).concat(localNotes);   // worded by the page (fsNoteText)
    try {
      if (op && op.cancelAsked) throw new Error('cancelled before anything was sent');   // a Cancel asked during the road's first checks (fresh read 2, M2): nothing started, the source kept
      let localRename = null;
      if (destHost) {
        const h = inst._host(destHost);
        if (overwrite) {
          // B-e0df (主开发 r5902): «REPLACE» IS ONE MERGE — the archive opens in a FRESH stage inside the standing folder, beside it when
          // none stands (r6076 (1); slice 1's sync of it before any name), then: the destination absent → the stage's folder renamed in; a FOLDER → merged into it file by file,
          // counted (folderMergeScript); a FILE → refused by name, nothing landed. The release extracted straight into the parent and
          // renamed: over a standing folder of another name it NESTED inside it, and a sibling of the source's name was merged into and
          // carried off. The merge's sync after: the parent's file system, and a standing mount point's own (slice 1's ownFs).
          const ownFs = '{ [ "$(stat -L -c %d -- "$T" 2>/dev/null)" = "$(stat -L -c %d -- "$P" 2>/dev/null)" ] || sync_tree "$T"; }';   // B-3972 (ii-b): the merge's own variables
          merging = true;
          // M-2: the merge runs under `sh -c` whatever that machine's login shell (a zsh login aborts a whole command on a glob that matches
          // nothing; standsAt's road): its stdin, the archive, rides through
          // B-3972 (ii-b): the builder's form, its names encoded (the merge reads them through its own variables); stdin the archive
          const asVar = (v) => `"$${v}"`, merge = folderMergeScript({ rnd: require('crypto').randomBytes(6).toString('hex'), parent: 'xP', dest: 'xT', base: 'xB', shq: asVar, shqp: asVar, ownFs, shown: 'xD' });
          destChild = spawn('ssh', [...inst.hosts.sshArgs(h), '--', RC.remoteCommand(`${dec('xB', 1)}; ${dec('xP', 2)}; ${atHome('xP')}; ${dec('xT', 3)}; ${atHome('xT')}; ${dec('xD', 4)}; ${SYNC_TREE}; ${merge}`, [base, destParent, destPath, destPath])], { env: inst.hosts.sshEnv() });
        } else {
          // Staged extract (#22): untar into a marked temp sibling and mv into
          // place only when tar exits clean — a truncated stream (server death
          // mid-copy) makes tar fail, and the guard removes the partial instead
          // of leaving a half tree at the final name. The 409 pre-check above
          // guarantees destPath is free, so the mv never collides.
          const stage = destParent + '/' + PARTIAL_SUFFIX + '-' + Date.now().toString(36);
          // 主开发 r13934 FORM H: the extract runs INSIDE «$g/$b» (made by mkdir; no -C), synced, then the rename-in — 主开发 r13935 (C): a name
          // made at «$t» meanwhile is refused before the move, and a move that NESTED in one made in the instant after (read by the file
          // number) takes the nested copy back out of the person's folder, refused by name in the words the person named it by ($D, r13936 (2));
          // the stage removed on every road
          destChild = spawn('ssh', [...inst.hosts.sshArgs(h), '--', RC.remoteCommand(`${dec('g', 1)}; ${atHome('g')}; ${dec('b', 2)}; ${dec('t', 3)}; ${atHome('t')}; ${dec('D', 4)}; ${SYNC_TREE}; inode_of() { ls -di -- "$1" 2>/dev/null | { read -r ino rest; printf %s "$ino"; }; }; mkdir -p -- "$g" && mkdir -- "$g/$b" && { ( cd -- "$g/$b" && exec tar -xf - ) && sync_tree "$g"; } || { rm -rf -- "$g"; exit 1; }; if [ -e "$t" ] || [ -L "$t" ]; then rm -rf -- "$g"; printf "%s\\n" "a name was made at $D meanwhile: nothing was copied" >&2; exit 3; fi; ci=$(inode_of "$g/$b"); mv -- "$g/$b" "$t" || { rm -rf -- "$g"; exit 1; }; if [ "$(inode_of "$t")" = "$ci" ]; then :; else cn=$t/$b; [ "$(inode_of "$cn")" = "$ci" ] && rm -rf -- "$cn"; rm -rf -- "$g"; printf "%s\\n" "a name was made at $D meanwhile: nothing was copied" >&2; exit 3; fi; rm -rf -- "$g"`, [stage, base, destPath, destPath])], { env: inst.hosts.sshEnv() });   // B-3972 (ii-b): the builder's form   // B-bcb8 slice 1: the staged tree synced before its name
        }
      } else {
        const dp = safePath(destPath), dParent = path.dirname(dp);
        await fs.promises.mkdir(dParent, { recursive: true });   // r6340 (5): off the hub's loop
        if (overwrite) {
          // B-e0df: THIS machine's «Replace» is the same merge (the release refused it: a rename onto a folder that is not empty); a
          // FILE standing at the destination is refused by name before anything is read
          let ds = null; try { ds = await fs.promises.lstat(dp); } catch (le) { if (!le || le.code !== 'ENOENT') throw le; }
          if (ds && (!ds.isDirectory() || ds.isSymbolicLink())) throw new Error(`a ${ds.isSymbolicLink() ? 'link' : 'file'} stands at ${destPath}: a folder is not copied over it`);   // r6340 (3): a link said as a link
          if (ds) {
            try { await fs.promises.access(dp, fs.constants.W_OK | fs.constants.X_OK); } catch { throw new Error(`the folder ${destPath} may not be written here: nothing was copied`); }   // r6076 (1)(e)
            for (const n of await fs.promises.readdir(dp)) if (n.startsWith(PARTIAL_SUFFIX + '-')) localNotes.push({ code: 'stage_left', name: n, dest: destPath });   // (b): said on every road — an extract that fails too (fresh read 3, S5) — never swept
          }
          // r6076 (1): the stage INSIDE the standing folder (its renames on its own file system), beside it only when none stands; (a)
          // mkdtemp makes it exclusively under a random name (never a planted link followed)
          stageLocal = await fs.promises.mkdtemp(path.join(ds ? dp : dParent, PARTIAL_SUFFIX + '-'));
          if (ds) localMergeTo = dp; else localRename = { from: path.join(stageLocal, base), to: dp };
        } else {
          // Staged extract (#22), local flavor: an interrupted stream leaves
          // only the marked `.vs-partial-*` dir, never a half tree at dp.
          stageLocal = await fs.promises.mkdtemp(path.join(dParent, PARTIAL_SUFFIX + '-'));
          localRename = { from: path.join(stageLocal, base), to: dp };
        }
        // 主开发 r13934 FORM H: the copy's root made here by its name (never handed to tar); the extract runs INSIDE it (below, no -C)
        await fs.promises.mkdir(path.join(stageLocal, base));
      }
      // 主开发 r6493 (3), THE READER LAW: a process whose output is read is started only in the one synchronous run that gives it its
      // consumer — no await and no turn of the loop between. The setup above is awaited: a reader started before it could END during it
      // (a small archive fits in the pipe) and Node resumes a child's untouched output on the tick after its exit (its flushStdio): the
      // archive dropped, the copy refused «not a tar archive» (B-e0df cure; scripts/test-folder-copy-reader.mjs THE READER LAW)
      if (op && op.cancelAsked) throw new Error('cancelled before anything was sent');   // a Cancel asked while THIS machine set up the destination: nothing started, the stage removed by the catch (fresh read 2, M2)
      if (!destHost) destChild = spawn('tar', ['-xf', '-'], { cwd: path.join(stageLocal, base) });   // this machine's extract, INSIDE the copy's root in the stage made above (FORM H: no -C)
      destChild.on('error', (e) => console.warn(`[files] a copy's writer could not be started: ${(e && e.code) || e}`));   // ckpt61 cure 2: the hub survives a start that fails (the road's own failure words owed: the next unit)
      // 主开发 r13934 FORM H: the pack runs INSIDE the folder and packs «.» — its name never reaches tar; a linked root went its own road
      // above (r13935 (A)): here it is refused by name (a belt), never followed; a folder its owner may not enter refused by name, never a partial
      // S-12: the folder named as `./<name>` — a name that starts with a dash is never read by tar as an option (its members still land as <name>/…)
      if (srcHost) srcChild = inst._spawn(srcHost, RC.remoteCommand(`${dec('d', 1)}; ${atHome('d')}; ${rel('d')}; ${dec('b', 2)}; ${PACK_INSIDE}`, [srcParent, base]));
      else { const sp = safePath(src); srcChild = spawn('tar', ['-cf', '-', '.'], { cwd: sp }); }
      srcChild.on('error', (e) => { srcStartFailed = e; console.warn(`[files] a copy's reader could not be started: ${(e && e.code) || e}`); });   // ckpt61 cure 2's owed words, said (r6399): the copy's answer names a reader that never started
      srcEnd = new Promise((resolve) => srcChild.on('close', (code) => { srcClosed = true; resolve(code); }));
      // ckpt61 cure 3: a side that failed at once has no pipe — refused in the copy's own words; the catch below ends the side that
      // DID start (never left holding the hub's handles while the table is full)
      if (!srcChild.stdout || !destChild.stdin) throw new Error('the copy could not be started');
      destChild.stdin.on('error', () => { });   // B-e0df (S-2): an early refusal's EPIPE heard; its close answers
      count(srcChild.stdout);
      const cancelMark = stageLocal ? path.join(stageLocal, `.vs-cancel-${require('crypto').randomBytes(6).toString('hex')}`) : null;
      if (op) op.cancel = () => { try { srcChild.kill('SIGTERM'); } catch {} try { destChild.kill('SIGTERM'); } catch {} if (cancelMark) fs.promises.writeFile(cancelMark, '').catch(() => { }); };   // law (A): the worker's merge hears a Cancel by this mark
      srcChild.stdout.pipe(destChild.stdin);
      let srcErr = '', dstErr = '';
      srcChild.stderr?.on('data', d => { srcErr += d; });
      destChild.stderr?.on('data', d => { dstErr += d; });
      if (merging) destChild.stdout?.on('data', d => { dstOut = (dstOut + d).slice(-4096); });   // B-e0df: the merge's count
      const mergeWords = (c) => mergeWordsOf(c, dstErr, dstOut, destPath, tailWords);
      // the merge's own end first (what landed is its word); a side that failed: the source's pipe closed so its read ends there (no signal)
      const dc = await new Promise((resolve) => destChild.on('close', resolve));
      // r6399 M1: the other machine refused or failed while the source still ran — the hub closes the source's pipe itself, and that end is
      // the hub's: never said as the source's failure (only a source that had already ended speaks for itself)
      const cut = dc !== 0 && !srcClosed;
      const saidAtCut = cut ? String(srcErr).length : null;   // r6470 (2): what the source had said when the hub cut its pipe — its own words; anything after is the cut's
      if (cut) { try { srcChild.stdout.destroy(); } catch {} }
      const sc = await srcEnd;
      if (sc !== 0 || dc !== 0) {
        // r6399 M1: the source's end is the hub's cut only when the source says no more than a failed write (or nothing); a source that failed
        // on its own (a file it could not read, a reader that never started) is said even when the other machine's end came first
        // r6470 (2): judged by what the hub knows, in any language — a source that had said nothing when the hub cut it ended by the cut; one that
        // had said something failed on its own, and only that is said (the broken pipe that followed is the cut's)
        const ownWords = cut ? String(srcErr).slice(0, saidAtCut) : String(srcErr);
        const cutsOwn = cut && !srcStartFailed && !ownWords.trim();
        const srcWords = srcStartFailed ? `the copy's reader could not be started (${srcStartFailed.code || srcStartFailed.message})` : sc !== 0 && !cutsOwn ? 'source read failed: ' + (tailWords(ownWords) || sc) : '';
        const dstWords = dc !== 0 ? (merging && [3, 4, 5, 6, 7].includes(dc) ? mergeWords(dc) : 'extract failed: ' + (tailWords(dstErr) || dc)) : '';
        // r6340 (4)(a): the source's read failing AFTER the other machine merged what came — what landed and where, beside the failure
        const there = sc !== 0 && dc === 0 && merging && /VS-MERGE (\d+) (\d+)/.exec(dstOut);
        // r6399 (a): a rename-in road on the other machine (nothing stood: VS-MERGE-NEW, or the staged copy without Replace) took its name
        // after a whole archive — the folder stands there with what was read, said; a move keeps its source
        const named = sc !== 0 && dc === 0 && !!destHost && (!merging || /^VS-MERGE-NEW$/m.test(dstOut)), kept = move ? '; the move kept its source' : '';
        throw new Error(there ? `${srcWords} — landed ${there[1]} of ${there[2]} in ${destPath}${kept}` : named ? `${srcWords} — the folder now stands at ${destPath} with what was read${kept}` : [srcWords, dstWords].filter(Boolean).join(' · '));
      }
      if (localRename) await fs.promises.rename(localRename.from, localRename.to);
      if (localMergeTo) {
        if (op && op.cancelAsked) await fs.promises.writeFile(cancelMark, '').catch(() => { });   // a Cancel asked before the merge began
        try { const r = await sfs(req).call('landStage', { stage: stageLocal, base, dest: localMergeTo, shown: destPath, tag: partTag(), cancel: cancelMark }); localNotes.push(...((r && r.notes) || [])); stageLocal = null; }   // counted; a Cancel stops it at the next file (r6340 (4)(b))
        catch (le) {
          localNotes.push(...((le && le.notes) || []));
          // fresh read 3 (M2): a landing that outran its deadline ended with its worker — what landed stays, its stage is removed here (a new
          // worker) and the stop is said as a stop whose count is not known, never as storage that does not answer; any other end: the worker
          // removed its stage itself
          if (le && le.deadline) throw new Error(`the merge into ${destPath} did not end within ${Math.round(LAND_MS / 60000)} minutes and was stopped: the files it had landed stay there, the rest of the copy was removed${move ? '; the move kept its source' : ''}`);
          stageLocal = null; throw le;
        }
      }
      if (stageLocal) await sfs(req).call('removeStage', { stage: stageLocal }).catch(() => { });
      const notes = mergeNotes();
      const counted = move ? sockets : await socketsP;   // r13685 (1): the copy's count, read at its end (it ran beside the pack)
      if (!move && counted && counted.n > 0) { console.warn(`[files] ESPECIAL: a copy between machines left out ${counted.n} socket(s) of the folder`); notes.push(leftOutNote(path.posix.basename(destPath), counted.n)); }   // r13683: the chain's note, its count (the journal: the count alone)
      if (move && notes.some((n) => n.code === 'stage_skipped')) notes.push({ code: 'source_kept', name: base, dest: destPath });
      else if (move && !sockets) notes.push({ code: 'source_unchecked', name: base, dest: destPath });   // r13685 (3): a count NOT KNOWN keeps the source, said as it is
      else if (move) { if (srcHost) await inst.remove(srcHost, src); else await fs.promises.rm(safePath(src), { recursive: true, force: true }); }   // r6340 (5): off the hub's loop
      return res.json({ success: true, dest: destPath, ...(notes.length ? { notes } : {}) });
    } catch (e) {
      // ckpt61 cure 3: a side that failed never leaves the other running — cure 4 (THE KILL LAW): only a child this request STARTED
      // and holds is signalled: a real pid beside the two codes (a start that failed in this same tick has none yet: its kill went to
      // whatever that slot held — 0 is the hub's own process group)
      for (const c of [srcChild, destChild]) { try { if (c && Number.isInteger(c.pid) && c.pid > 0 && c.exitCode === null && c.signalCode === null) c.kill('SIGTERM'); } catch {} }
      if (stageLocal) await sfs(req).call('removeStage', { stage: stageLocal }).catch(() => { });   // r6076 (1)(b): removed on every failure road (the worker's own removal: its read-only folders opened)
      const notes = mergeNotes();   // S-5: what the merge said rides a failure too
      return res.status(400).json({ error: e.message, ...(op && op.cancelAsked ? { cancelled: true } : {}), ...(notes.length ? { notes } : {}) });
    }
  }
  // r6470 (1): the FILE road — a Cancel asked during the checks ends it here (nothing started); from here a Cancel is the release's («Cancelled» at
  // once, r6399 M3), and one asked before the reader exists is applied the moment it does
  if (op) { if (op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was sent', cancelled: true }); op.holdsCancel = false; }
  // Source byte count for the staged-write size guard below (#22): `cat` ends
  // CLEANLY on a dead pipe's EOF (server death mid-copy), so byte-count
  // equality is the only truncation signal either side has.
  // B-e0df unit X (主开发 r6497): A FILE THAT IS NO LONGER THERE, OR MAY NOT BE READ THERE, IS REFUSED BY ITS NAME BEFORE ANYTHING IS
  // WRITTEN — the listing's «a file» answers a missing path too (RemoteFs.info), and a reader that cannot read ends cleanly with no bytes
  let srcSize = null, srcSaid = '', probeSaid = '';
  try {
    if (srcHost) {
      // under sh whatever that machine's login shell (M-2's road); a folder that may not be entered is «may not be read», never «gone».
      // 主开发 r6632 (4): EACH FORM OF THE SIZE IS ASKED ON ITS OWN and its answer read alone — only digits are a size (on GNU `-f` is the
      // FILE SYSTEM's form: a failed `-c` fell into it, its text mixed with wc's number, and the size was lost); a file that states its
      // size as 0 is asked for one byte — a file its system writes as it is read (/proc's kind) gives one: refused by name, never «truncated»
      srcSaid = String(await inst._run(srcHost, RC.remoteCommand(`${dec('f', 1)}; ${atHome('f')}; num() { case $1 in "") return 1 ;; esac; [ -z "$(printf %s "$1" | tr -d '0123456789')" ]; }; if [ -e "$f" ]; then if [ -r "$f" ]; then n=$(stat -L -c %s -- "$f" 2>/dev/null); num "$n" || n=$(stat -L -f %z -- "$f" 2>/dev/null); num "$n" || { n=$(wc -c < "$f") || exit 1; n=$(echo $n); }; if [ "$n" = 0 ] && [ -f "$f" ]; then case $(head -c 1 -- "$f" | wc -c) in *1*) n=VS-SRC-ZERO-BYTES ;; esac; fi; echo "$n"; else echo VS-SRC-DENIED; fi; elif [ -L "$f" ]; then echo VS-SRC-DANGLING; elif [ -d "$(dirname -- "$f")" ] && [ -x "$(dirname -- "$f")" ]; then echo VS-SRC-GONE; elif [ -d "$(dirname -- "$f")" ]; then echo VS-SRC-DENIED; else echo VS-SRC-GONE; fi`, [src]))).trim();
      srcSize = parseInt(srcSaid, 10);
    } else { const st = await fs.promises.stat(safePath(src)); srcSize = st.size; if (srcSize === 0 && st.isFile() && await zeroHasBytes(safePath(src))) srcSaid = 'VS-SRC-ZERO-BYTES'; }   // r6340 (5) · r6632 (4)
    if (!Number.isFinite(srcSize)) srcSize = null;
  } catch (pe) { srcSize = null; probeSaid = tailWords(pe && pe.message); }
  const verb = move ? 'moved' : 'copied';
  // 主开发 r6632 (5): every refusal of this road carries its CODE and params — the page says it in the reader's language (src/lib/
  // file-explorer-ops.js fsErrorText); the English `error` beside it stays for logs and older pages
  const refuse = (code, error, params = {}) => res.status(400).json({ error, code, params: { src, move: !!move, ...params } });
  if (srcSaid === 'VS-SRC-GONE') return refuse('src_gone', `the file ${src} is no longer there: nothing was ${verb}`);
  if (srcSaid === 'VS-SRC-DANGLING') return refuse('src_dangling', `the file ${src} is a link to nothing there: nothing was ${verb}`);
  if (srcSaid === 'VS-SRC-DENIED') return refuse('src_denied', `the file ${src} may not be read there: nothing was ${verb}`);
  if (srcSaid === 'VS-SRC-ZERO-BYTES') return refuse('size_zero_with_bytes', `the file ${src} states its size as 0 but has bytes (a file its system writes as it is read): nothing was ${verb}`);
  // another machine takes the file's name when its stream ends — only the size tells it the stream was whole: with none, nothing is sent
  if (destHost && srcSize == null) return refuse('size_unknown', `the size of ${src} could not be read${probeSaid ? ` (${probeSaid})` : ''}: nothing was ${verb}`, { why: probeSaid });
  // 主开发 r6493 (2): A MOVE REMOVES ITS SOURCE ONLY WHEN THE BYTES THAT LANDED ARE KNOWN WHOLE — the size guard compares them with the
  // source's size before they take the name (this machine: the partial's size below; another machine: its write's own `wc -c` test); a
  // move whose source's size could not be read is refused before any byte, its source standing
  if (move && srcSize == null) return refuse('move_size_unknown', `the size of ${src} could not be read${probeSaid ? ` (${probeSaid})` : ''}: without it a move cannot know the copy whole — nothing was moved`, { why: probeSaid });
  // 主开发 r6493 (3), THE READER LAW: THIS machine's checks are awaited BEFORE the reader starts — a reader started before them could flow
  // (a progress row's count) or END (Node resumes a child's untouched output after its exit) before its pipe: its bytes dropped (B-e0df cure)
  let dPath = null;
  if (!destHost) {
    try {
      dPath = safePath(destPath);
      // B-e0df M8: a FOLDER standing at the destination is refused by name before any byte (a link there is replaced by the rename)
      { let dst = null; try { dst = await fs.promises.lstat(dPath); } catch (e) { if (!(e && (e.code === 'ENOENT' || e.code === 'ENOTDIR'))) throw e; } if (dst && dst.isDirectory()) throw Object.assign(new Error(`a folder stands at ${destPath}: a file is not copied over it`), { vsCode: 'dest_is_folder', vsParams: { dest: destPath, move: !!move } }); }
      await fs.promises.mkdir(path.dirname(dPath), { recursive: true });   // r6340 (5)
    } catch (e) { return res.status(400).json({ error: e.message, ...(e.vsCode ? { code: e.vsCode, params: e.vsParams } : {}) }); }
  }
  // a Cancel asked while the road read the source's size or made the destination's folder: nothing has started — said so (fresh read S4)
  if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was sent', cancelled: true });
  // 主开发 r6632 (1): THE CANCEL IS A FACT EVERY WAIT ON THE FAR SIDE RACES — the reader's end (its output may be over while its link hangs)
  // and the far write (stuck after every byte): a Cancel ends the wait; the catch below ends the children by their handles. Made HERE,
  // before any start (THE READER LAW: nothing that turns the loop between a start and its consumer — its census reads the text)
  let cancelled = () => { };
  const cancelAsked = new Promise((resolve) => { cancelled = resolve; });
  const farEnd = () => Promise.race([readerFailed, cancelAsked.then(() => { throw new Error('cancelled'); })]);
  let readerChild = null, writerChild = null;   // the two processes this road starts — a failed transfer ends both by their handles (主开发 r6513 (b))
  let partGone = null;   // the laws unit's should (r6759): THIS machine's partial's removal, started in the landing's catch, awaited after both ends
  // reader stream
  // B-e0df unit X (主开发 r6497): the remote reader's END and its last words are heard from its start, in the run of the start (主开发
  // r6493 (3)): a reader that failed or never started fails the copy in its own words before anything takes the name
  let reader, readerFailed = Promise.resolve(null);
  if (srcHost) {
    const rc = inst._spawn(srcHost, RC.remoteCommand(`${dec('f', 1)}; ${atHome('f')}; ${rel('f')}; cat "$f"`, [src]));   // r11685: never an option — a path that is not absolute rides behind «./» (the house rule of remote-fs.js)
    readerChild = rc;
    let rSaid = '', rErr = null;
    rc.on('error', (e) => { rErr = e; });
    rc.stderr?.on('data', (d) => { rSaid = (rSaid + d).slice(-4096); });
    readerFailed = new Promise((resolve) => rc.on('close', (code, sig) => resolve(rErr ? `the copy's reader could not be started (${rErr.code || rErr.message})` : code === 0 ? null : `${src} could not be read: ${tailWords(rSaid) || sig || code}`)));
    reader = rc.stdout;
  } else { reader = fs.createReadStream(safePath(src)); reader.on('error', () => { }); }   // 主开发 r10638: a LOCAL reader heard by its very next statement (its open fails on a later tick)
  // ckpt61 cure 3 (THE LAW, widened to streams): a remote reader that never started (its child has no stdout at a full table) is
  // refused BEFORE any stream is made; a local one has its error listener at once (its open fails on a later tick)
  if (!reader) return res.status(503).json({ error: 'the copy could not be started (its reader did not start)' });
  if (srcHost) reader.on('error', () => { });   // 主开发 r10848 R4: the REMOTE reader (its child's stdout) heard here, before it is counted or piped — the local one is heard at its creation (above); the transfer's own promise below answers each
  count(reader);
  if (op) op.cancel = () => { try { reader.destroy(new Error('cancelled')); } catch {} };
  if (op) { const readerCancel = op.cancel; op.cancel = () => { try { readerCancel(); } finally { cancelled(); } }; }   // r6632 (1): the Cancel's fact (made above, before any start)
  try {
    if (destHost) {
      const h = inst._host(destHost);
      const { spawn } = require('child_process');
      // Staged write (#22): land bytes at the .vs-partial name and only mv to
      // the final name when the byte count matches the source — `cat` exits 0
      // on the EOF a dying server produces, which used to leave a truncated
      // file that looked complete at the real destination.
      // 主开发 r6846: A PERSON's OWN FILE UNDER THE BARE NAME `<name>.vs-partial` IS NEVER WRITTEN NOR REMOVED, and a transfer removes only
      // the file it made — the partial takes this call's own tag (made here, handed to the other machine quoted: nothing it says is a path)
      const part = `${destPath}${PARTIAL_SUFFIX}-${partTag()}`;
      const sizeGuard = srcSize != null ? ` && [ "$(wc -c < "$p")" -eq ${Number(srcSize)} ]` : '';   // B-3972 (ii-b): the partial by its variable; the size the hub's own number
      // B-3972 (ii-b): the builder's form — the destination and the partial encoded arguments (~ at that machine's home), the refusal's
      // words one more; no «!»: a FOLDER at the name refused before any byte, a link to a folder removed first, a link to a file replaced
      const w = spawn('ssh', [...inst.hosts.sshArgs(h), '--', RC.remoteCommand(`${dec('t', 1)}; ${atHome('t')}; ${dec('p', 2)}; ${atHome('p')}; ${dec('w', 3)}; ${SYNC_FILE}; if [ -d "$t" ]; then if [ -L "$t" ]; then :; else printf '%s\\n' "$w" >&2; exit 3; fi; fi; mkdir -p -- "$(dirname -- "$t")" && { cat > "$p"${sizeGuard} && sync_file "$p" && { if [ -L "$t" ] && [ -d "$t" ]; then rm -f -- "$t"; fi; } && mv -f -- "$p" "$t"; } || { rm -f -- "$p"; exit 1; }`, [destPath, part, `a folder stands at ${destPath}: a file is not copied over it`])], { env: inst.hosts.sshEnv() });   // B-e0df M8: a FOLDER standing there is refused by name before any byte (mv -f would move the file INTO it); a LINK there is replaced, never written through   // B-bcb8 slice 1: the partial's DATA synced on THAT machine before its name; a failed sync is a failed copy
      // ckpt61 cure 3: the writer's error listener FIRST — with none, any failed start (a full file table, no ssh) ended the hub;
      // a start that failed at once has no stdin (the reader then ended, the copy refused in its own words)
      writerChild = w;
      let wErr = null;
      w.on('error', (e) => { wErr = e; });
      let wSaid = '';   // B-bcb8 slice 1: the remote side's words (a failed sync's own line) ride the failed write, as the folder copies' do
      w.stderr?.on('data', (d) => { wSaid = (wSaid + d).slice(-4096); });   // its LAST 4 KB: the failing step speaks last (主开发 r5816's one rule)
      if (!w.stdin) { try { reader.destroy(); } catch {} throw new Error('the remote write could not be started'); }
      w.stdin.on('error', () => { });   // B-e0df (S-2): a writer that refused before any byte (exit 3) — its EPIPE heard here, its close answers
      reader.pipe(w.stdin);
      // unit X: a reader that failed has ended its stream (one that never started ends it at once, empty) — the pipe ends the other
      // machine's write UNWHOLE, its own size test refuses it, nothing takes the name; the answer is the reader's own words
      const now = (q) => Promise.race([q, Promise.resolve(null)]);   // the reader's verdict if it is in, never a wait on a reader still running
      // r6632 (1), the far WRITE: a Cancel never waits on a write there that is stuck (its sync or its rename on a hung mount, every byte sent)
      // — the file there stands whole or not at all; a Cancel while the reader still runs says «cancelled» (its error comes first)
      try { await new Promise((resolve, reject) => { cancelAsked.then(() => reject(new Error(`cancelled while the other machine was still landing the file: it stands whole at ${destPath} or not at all (its size is tested there before its name)${move ? '; the move kept its source' : ''}`))); w.on('close', c => c === 0 ? resolve() : reject(Object.assign(new Error(wErr ? `the remote write could not be started (${wErr.code || wErr.message})` : c === 3 ? String(wSaid).split('\n').map((l) => l.trim()).filter(Boolean).pop() : `remote write failed${tailWords(wSaid) ? ': ' + tailWords(wSaid) : ''}`), !wErr && c === 3 ? { vsCode: 'dest_is_folder', vsParams: { dest: destPath, move: !!move } } : {}))); reader.on('error', reject); }); }   // B-e0df (S-4): a refusal in its own words, as this machine says it · r6632 (5): its code
      catch (we) { const why = await (reader.readableEnded && !(op && op.cancelAsked) ? readerFailed : now(readerFailed)); throw why ? new Error(why) : we; }   // a reader whose stream ended has its end coming: awaited (its words win); one still running: never waited on
      // 主开发 r6632 (2): THE FILE ROAD SAYS WHAT STANDS — here the other machine's write took the name whole (its size test passed): a
      // reader that then failed is said WITH that fact, as the folder road says it (a move kept its source)
      // the laws unit's should (r6759): from here the other machine's write HAS TAKEN THE NAME whole — the road holds a Cancel and says what
      // stands, in the page's one rule for a road a Cancel stopped («landed N of M in …»); before it (r6399 M3) a Cancel says «Cancelled» at once
      if (op) op.holdsCancel = true;
      { let why; try { why = await farEnd(); } catch (ce) { throw Object.assign(new Error(`landed 1 of 1 in ${path.posix.dirname(destPath)}: cancelled — ${path.posix.basename(destPath)} stands whole (its size matched)${move ? '; the move kept its source' : ''}`), { vsCancelled: true }); }
        if (why) throw Object.assign(new Error(`${why} — the file now stands whole at ${destPath} (its size matched)${move ? '; the move kept its source' : ''}`), { vsCode: 'read_failed_after_landed', vsParams: { why, dest: destPath, move: !!move } }); }   // its stream ended: its end is in
    } else {
      // Staged write (#22): stream into .vs-partial, rename only after a clean
      // 'finish' AND a source-size match (a remote `cat` reader that dies
      // mid-stream still 'end's cleanly) — an interrupted transfer leaves the
      // marked partial, never a truncated file at the final name.
      // 主开发 r6846: the partial is this call's own (its tag), CREATED by this stream (`wx`: never a file that stood), and removed only when
      // this stream made it (`made`: its own open answered) — a person's `<name>.vs-partial`, or another call's, is never written nor removed
      const part = `${dPath}${PARTIAL_SUFFIX}-${partTag()}`;
      let w = null, made = false;   // the partial's write stream — ended and closed before the partial is removed (r6805, below)
      try {
        await new Promise((resolve, reject) => { w = fs.createWriteStream(part, { flags: 'wx' }); w.on('error', reject); w.once('open', () => { made = true; }); w.on('finish', resolve); reader.on('error', reject); reader.pipe(w); readerFailed.then((why) => { if (why) { if (w.closed) reject(new Error(why)); else { w.once('close', () => reject(new Error(why))); w.destroy(); } } }); });   // ckpt61 cure 3: the listeners before the pipe
        { const why = await farEnd(); if (why) throw new Error(why); }   // unit X: the reader's own end judges, its size known or not
        // 主开发 r6632 (3): NOTHING SYNCHRONOUS AGAINST THE DESTINATION ON THE LOOP (it may be a storage that hangs): its size, its rename and
        // its removal awaited, in the same order
        if (srcSize != null && (await fs.promises.stat(part)).size !== srcSize) throw new Error('transfer truncated (source changed or connection dropped)');
        // B-ddf3 (lane bl-vault, r4361): the copy's bytes are on disk before its name points at them — the partial synced ONCE at its
        // end through the thread pool (never on the hub's loop); a failed sync is a failed copy, said by name (the partial removed below);
        // r4634: a file system that does not do a sync at all lands, said once (src/fd-close.js syncUnsupportedLands); the open its own try
        { let h = null, fault = null; try { h = await fs.promises.open(part, 'r+'); } catch (oe) { fault = oe; } if (h) { try { await h.sync(); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a copy between machines', (l) => console.warn(`[files] ${l}`))) fault = se; } const c = await h.close().then(() => null, (x) => x); if (!fault && c) fault = c; } if (fault) throw new Error(`${path.basename(dPath)} could not be put on disk (${(fault && fault.code) || 'failed'}) — not saved, nothing was replaced`); }
        await fs.promises.rename(part, dPath);
      } catch (e) {
        // r6805 (the hosted proof of 2.369.427): a Cancel can land BEFORE the partial's write stream has opened its file — removed first,
        // the open landing after made it again (an empty `<name>.vs-partial` left in the person's folder): the stream is ended and its
        // close (its open included) awaited BEFORE the partial's removal — r6810: BOUNDED (PARTIAL_CLOSE_MS, this machine's own stream:
        // never a wait on the far side); past the bound the partial is removed now AND once more when the late close lands
        if (w && !w.closed) { const ws = w; let closed = false; await Promise.race([new Promise((z) => { ws.once('close', () => { closed = true; z(); }); ws.destroy(); }), new Promise((z) => { const t = setTimeout(z, PARTIAL_CLOSE_MS); if (t.unref) t.unref(); })]); if (!closed) ws.once('close', () => { if (made) fs.promises.rm(part, { force: true }).catch(() => { }); }); }
        // the laws unit's should (r6759): the removal STARTED here and awaited only after the catch below has ended the far reader by its
        // handle — a destination that hangs never delays that end
        if (made) partGone = fs.promises.rm(part, { force: true }).catch(() => { });
        // a reader whose stream ended has its end coming: its words win (a write failed by its death — a signal mid-stream — says the reader's, never «write after a stream was destroyed»); one still running: never waited on
        // 主开发 r6632 (1): A CANCEL NEVER WAITS ON THE FAR SIDE — the Cancel destroyed the reader, and a far read that is stuck (a hung mount
        // there, its link alive) never ends: not awaited (the catch below ends its child by its handle); a reader a signal ended: awaited
        const why = await ((reader.readableEnded || reader.destroyed) && !(op && op.cancelAsked) ? readerFailed : Promise.race([readerFailed, Promise.resolve(null)]));
        throw why ? new Error(why) : e;
      }
    }
    if (move) { if (srcHost) await inst.remove(srcHost, src); else await fs.promises.rm(safePath(src), { force: true }); }   // r6340 (5)
    res.json({ success: true, dest: destPath });
  } catch (e) {
    try { reader.destroy(); } catch {}   // B-e0df (S-3): a refused or failed write closes its reader
    // 主开发 r6513 (b): BOTH processes this road started end with a failed transfer — a reader left blocked on a full pipe, a writer left with
    // its input open (THE KILL LAW: only a child this request started and holds — a real pid, not yet ended)
    for (const c of [readerChild, writerChild]) { try { if (c && c.pid > 0 && Number.isInteger(c.pid) && c.exitCode === null && c.signalCode === null) c.kill('SIGTERM'); } catch {} }
    if (partGone) await partGone;   // THIS machine's partial gone before the answer (its removal began in the landing's catch, above)
    res.status(400).json({ error: e.message, ...(e.vsCode ? { code: e.vsCode, params: e.vsParams } : {}), ...(e.vsCancelled ? { cancelled: true } : {}) });   // r6632 (5): a code the page words · a Cancel the road held: said as stopped
  }
}

// Copy file/dir (recursive). dest is the FULL target path.
// B-6821 (the fresh read's S6): a request that names its machine by `host` (the page's road on ONE machine) names srcHost / destHost
// only as that same machine — `{ host, destHost }` alone was read as a copy / move FROM this machine (its src read here, and a move
// removed it here). A disagreement is refused by name, never guessed. The page sends `host` alone, or all three equal (a drag).
function machinesDisagree(req) {
  const h = req.query.host || req.body?.host, { srcHost, destHost } = req.body || {};
  return !!h && (srcHost != null || destHost != null) && (srcHost !== h || destHost !== h);
}
const MACHINES_DISAGREE = { error: 'this request names two different machines (host, and srcHost / destHost): nothing was done', code: 'machines_disagree' };
// 主开发 r13111 (A): what a copy LEFT OUT (a pipe, a socket or a device inside the folder) is said to the person at its end — one note the page
// words in three languages (fsNoteText `left_out`), in the answer and on the transfer row (carried there, drawn in the paste's end toast), by the copied item's name and the count
const leftOutNote = (name, count) => ({ code: 'left_out', name, count });
async function doCopy(req, res) {
  { const no = srcNotOnePath(req, false); if (no) return res.status(400).json(no); }   // 主开发 r14051 F3
  srcAtDoor(req);   // 主开发 r13936: the source's trailing slashes gone before anything reads it
  const { srcHost, destHost } = req.body || {};
  const op = req._transferOp || null;
  if (machinesDisagree(req)) return res.status(400).json(MACHINES_DISAGREE);
  // cross-host (or host↔local) → relay stream through the server
  if ((srcHost || destHost) && srcHost !== destHost) return crossHostTransfer(req, res, { move: false });
  const R = rfs(req) || (srcHost ? { fs: remoteFsFor(req), host: srcHost } : null);
  if (R) {
    if (!req.body.src || !req.body.dest) return res.status(400).json({ error: 'src and dest required' });   // B-6821: never `~` (the home) for a missing one
    const from = remotePath(req.body.src), to = remotePath(req.body.dest), name = path.posix.basename(to);
    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: THE HOLD BEGINS WITH THE FAR BRANCH — a press during its round trips is held, read before the start
    let stop = null;
    if (op) {
      remoteDuBytes(R.fs, R.host, req.body.src).then((b) => { if (b) op.total = b; });
      stop = attachDuPoll(op, () => remoteDuBytes(R.fs, R.host, req.body.dest));
    }
    try {
      // B-e0df round 3 (r6076 (2); r6339): a machine served by its device agent (a Windows machine's own fs ops, or one reached only by its
      // device link) keeps the release's copy — no question (it adds the new files and keeps every one standing) — and a Replace sent there
      // onto a standing name is REFUSED BY NAME, teaching what can be done; an ssh machine ASKS first (409, as its move does) and merges
      if (await deviceRoad(R)) {
        // row B-420a (c): the Cancel cannot reach inside the agent's op — HELD (never «Cancelled» while it runs), ended uncarried with its words
        if (op) { op.holdsCancel = true; op.cancelRoad = 'device'; op.cancel = () => { }; }
        if (req.body.overwrite && await R.fs.standsAt(R.host, to)) { const keeps = await winRoad(R); return res.status(400).json({ error: `«${name}» already stands there — that machine does not merge a copy into it yet: rename or remove the one standing there first${keeps ? ', or copy without Replace, which adds the new files and keeps those standing' : ''}`, code: 'replace_not_here', params: { name, keeps } }); }   // fresh read 3 (M4): the copy-without-Replace advice only where that copy keeps what stands
        { const p = pressedBefore(op, 'copied'); if (p) return res.status(p.status).json(p.body); }
        { const rc = await R.fs.copy(R.host, from, to), left = Number(rc && rc.leftOut) || 0; return res.json({ success: true, ...(left ? { notes: [leftOutNote(name, left)] } : {}) }); }   // r13111 (A): the agent's count carried, never dropped
      }
      if (await R.fs.standsAt(R.host, to)) {
        { const no = sameHostDoor(from, to, false); if (no) return res.status(no.status).json(no.body); }   // fresh read 3 (M1, S10): the door before the question
        { const no = await sameHostChain(R, from, to, false, await R.fs.info(R.host, from).then((i) => i.isDirectory, () => true)); if (no) return res.status(400).json(no); }   // law (B): the machine's own answer (a source info cannot read: worded as a folder)
        if (!req.body.overwrite) return res.status(409).json({ error: 'exists', dest: to });
        const m = await sameHostMerge(R, { from, to, move: false, op });
        return res.status(m.status).json(m.body);
      }
      // row B-420a (主开发 r9362 (b), r9363): THE COPY TO A NEW NAME there — staged under the paste's own partial name, carried between pieces
      // (a file) and between files (a folder), the name taken only at its end; no 120 s bound (the held Cancel stops it); the bar counts the stage
      { const no = sameHostDoor(from, to, false); if (no) return res.status(no.status).json(no.body); }   // a copy into itself refused by name before anything is made (the round's should)
      const rnd = require('crypto').randomBytes(6).toString('hex');
      if (op) { stop?.(); stop = attachDuPoll(op, async () => Math.max(await remoteDuBytes(R.fs, R.host, req.body.dest), await remoteDuBytes(R.fs, R.host, `${to}${PARTIAL_SUFFIX}-${rnd}`))); }
      const sc = await sameHostStagedCopy(R, { from, to, op, rnd });
      return res.status(sc.status).json(sc.body);
    } catch (e) { return res.status(400).json(fsErrorBody(e)); }
    finally { stop?.(); }
  }
  const { src, dest, overwrite } = req.body || {};
  if (!src || !dest) return res.status(400).json({ error: 'src and dest required' });
  const s = safePath(src), d = safePath(dest);
  if (s === d) return res.status(400).json({ error: 'source and destination are the same' });
  if (d.startsWith(s + '/')) return res.status(400).json({ error: 'cannot copy a folder into itself' });
  let stop = null;
  try {
    // B-1db4's round (主开发 r6657 1): a name held by a DANGLING link stands too — lstat (the worker's `standing`), never a test that
    // follows the link: the page asks its question instead of the worker refusing in raw words
    if (!overwrite && (await sfs(req).call('standing', { paths: [d] })).stands[0]) return res.status(409).json({ error: 'exists', dest: d });
    const tag = partTag();
    if (op) { localDuBytes(s).then((b) => { if (b) op.total = b; }); stop = attachDuPoll(op, async () => Math.max(await localDuBytes(d), await localDuBytes(`${d}${PARTIAL_SUFFIX}-${tag}`))); }
    if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was copied', cancelled: true });   // r7516 (1): a Cancel asked before the worker: nothing copied
    const cm = await localCancelMark(op);   // 主开发 r7823 (1): a copy to a new name holds its Cancel too — never «Cancelled» while it lands whole
    let left = 0;   // r13111 (A): what the copy left out, its count from the worker's answer
    try { await sfs(req).call('copy', { src: s, dest: d, overwrite: !!overwrite, tag, ...(cm.mark ? { cancel: cm.mark } : {}), shown: d }, overwrite ? { timeoutMs: LAND_MS } : {}).then((cr) => { if (op && cr && cr.pieces) op.cancelRoad = 'pieces'; left = Number(cr && cr.leftOut) || 0; }); } finally { cm.done(); }
    if (op && op.cancelAsked && !op.cancelRoad) { const road = landedRoad(await landedKind(req, d)); if (road) op.cancelRoad = road; }   // 主开发 r9689 (c): a folder's late Cancel said as a folder — r12178 F1: a kind not known, plainly
    res.json({ success: true, dest: d, ...(left ? { notes: [leftOutNote(path.basename(d), left)] } : {}) });
  } catch (e) {
    if (!overwrite && e && e.code === 'EEXIST') return res.status(409).json({ error: 'exists', dest: d });
    // 主开发 r7823 (2): the copy with Replace stopped at the landing's deadline — coded, worded by the page, no second path; the one
    // file it was writing may stand half-written under a temporary name beside its own: SAID (never its name)
    if (e && e.deadline && overwrite) { const min = Math.round(LAND_MS / 60000); return res.status(400).json({ error: `the copy into ${d} did not end within ${min} minutes and was stopped: what it had copied stands there; the one file it was writing may be left beside its own name, half-written, under a temporary name`, code: 'merge_deadline', params: { verb: 'copy', dest: d, min } }); }
    // r7823 (1): a copy to a new name stopped by its Cancel took its stage back — nothing landed, said as a Cancel
    if (!overwrite && e && (e.code === 'ECANCELED' || e.cancelled === true || String(e.message) === 'cancelled')) return res.status(400).json(inFileStop(e, path.basename(d), false) || { error: 'cancelled before anything was copied', cancelled: true });
    res.status(e.status || 400).json({ error: e.message, ...kindStands(e), ...mergeStopped(e) });
  } finally { stop?.(); }   // a name made during the copy (the worker's link landing refused it): the page's question, never raw words
}
router.post('/api/file/copy', async (req, res) => {
  if (req.body?.progress) return startTransferOp(req, res, doCopy);
  return doCopy(req, res);
});

// Move file/dir. dest is the FULL target path. Falls back to copy+rm across devices.
async function doMove(req, res) {
  { const no = srcNotOnePath(req, true); if (no) return res.status(400).json(no); }   // 主开发 r14051 F3
  srcAtDoor(req);   // 主开发 r13936: the source's trailing slashes gone before anything reads it
  const { srcHost, destHost } = req.body || {};
  const op = req._transferOp || null;
  if (machinesDisagree(req)) return res.status(400).json(MACHINES_DISAGREE);
  if ((srcHost || destHost) && srcHost !== destHost) return crossHostTransfer(req, res, { move: true });
  // B-6821 (主开发 r6081): a move on ONE remote machine — the paste sends `host`, no srcHost — goes to THAT machine, as a copy
  // does (rfs). The release ran it on THIS machine's worker with the remote's paths: where they stood here it moved the hub
  // machine's own files (and with Overwrite first removed its standing folder); else it failed and nothing moved there.
  const R = rfs(req) || (srcHost ? { fs: remoteFsFor(req), host: srcHost } : null);
  if (R) {
    if (!req.body.src || !req.body.dest) return res.status(400).json({ error: 'src and dest required' });   // never `~` (the home) for a missing one
    const to = remotePath(req.body.dest), name = path.posix.basename(to);
    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: the hold begins with the far branch (a device's move, an ssh machine's)
    // a destination that stands there: asked first (409), as this machine's road asks — and with Overwrite ONE counted merge on that
    // machine (B-e0df round 3), the source removed only after every file landed. A machine served by its device agent keeps its move's
    // own refusal of a standing name (r6339 (1)), said at once — never a question it would then refuse — and teaching what can be done
    // (r6339 (2)). Only the machine's own «not there» lets the move go on: a probe that could not run is this move's failure, said
    try {
      if (await R.fs.standsAt(R.host, to)) {
        if (await deviceRoad(R)) { const keeps = await winRoad(R); return res.status(400).json({ error: `«${name}» already stands there — a move on that machine does not replace it: rename or remove the one standing there first${keeps ? ', or copy it without Replace, which adds the new files and keeps those standing' : ''}`, code: 'move_target_stands', params: { name, keeps } }); }   // fresh read 3 (M4)
        { const no = sameHostDoor(remotePath(req.body.src), to, true); if (no) return res.status(no.status).json(no.body); }   // fresh read 3 (M1, S10): the door before the question
        { const no = await sameHostChain(R, remotePath(req.body.src), to, true, await R.fs.info(R.host, remotePath(req.body.src)).then((i) => i.isDirectory, () => true)); if (no) return res.status(400).json(no); }   // law (B): the machine's own answer (a source info cannot read: worded as a folder)
        if (!req.body.overwrite) return res.status(409).json({ error: 'exists', dest: to });
        const m = await sameHostMerge(R, { from: remotePath(req.body.src), to, move: true, op });
        return res.status(m.status).json(m.body);
      }
      // row B-420a (c): a device's own MOVE (its agent's op) — the Cancel cannot reach inside it: HELD (never «Cancelled» while it runs), said by name
      if (op && await deviceRoad(R)) { op.holdsCancel = true; op.cancelRoad = 'device-move'; op.cancel = () => { }; }
      // follow (主开发 r9366 (2)): a MOVE to a new name on one ssh machine was one mv -n under the 120 s bound, its Cancel not held (across disks a
      // copy that ran on: «Cancelled» at the press while it landed; past the bound «failed» while it landed and the source went) — now one rename
      // on one disk, across disks the far script's staged copy, the name taken at its end, the source removed only after it; held, no bound
      if (!(await deviceRoad(R))) { const no = sameHostDoor(remotePath(req.body.src), to, true); if (no) return res.status(no.status).json(no.body); }   // 主开发 r9578 (3): a move into itself refused by name before anything is built — r9689 MUST 2: on the ssh road only (a device's own paths, C:/…, never meet it)
      if (!(await deviceRoad(R))) { const stageRnd = require('crypto').randomBytes(6).toString('hex'); const sm = await sameHostStagedCopy(R, { from: remotePath(req.body.src), to, op, rnd: stageRnd, move: true }); return res.status(sm.status).json(sm.body); }
      { const p = pressedBefore(op, 'moved'); if (p) return res.status(p.status).json(p.body); }
      return res.json(await R.fs.move(R.host, remotePath(req.body.src), to));
    } catch (e) { return res.status(400).json(fsErrorBody(e)); }
  }
  const { src, dest, overwrite } = req.body || {};
  if (!src || !dest) return res.status(400).json({ error: 'src and dest required' });
  const s = safePath(src), d = safePath(dest);
  if (s === d) return res.json({ success: true, dest: d }); // no-op
  if (d.startsWith(s + '/')) return res.status(400).json({ error: 'cannot move a folder into itself' });
  let stop = null;
  try {
    // B-1db4's round (主开发 r6657 1): a name held by a DANGLING link stands too — lstat (the worker's `standing`), never a test that
    // follows the link: the page asks its question instead of the worker refusing in raw words
    if (!overwrite && (await sfs(req).call('standing', { paths: [d] })).stands[0]) return res.status(409).json({ error: 'exists', dest: d });
    // same-device rename is instant — the poll only matters on the EXDEV
    // copy+rm fallback, where dest grows measurably
    const tag = partTag();
    // the laws unit's should (r6759): a move on THIS machine is ONE call of the pool's worker — a Cancel cannot stop it, so the road holds it
    // and answers what happened, its notes too (r6340 (4)(b): what finished whole is never «Cancelled»); one asked during the checks moves nothing
    if (op) { if (op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was moved', cancelled: true }); op.holdsCancel = true; }
    if (op) { localDuBytes(s).then((b) => { if (b) op.total = b; }); stop = attachDuPoll(op, async () => Math.max(await localDuBytes(d), await localDuBytes(`${d}${PARTIAL_SUFFIX}-${tag}`))); }
    // 主开发 r7147 (1)(b)(c): LAW (B) ON THIS MACHINE's OWN MOVE — a move with Replace onto a name that stands asks the ONE question (the
    // identity, the device:inode chain, the mark: inside a standing folder, beside a file of the same name) before the worker moves a byte;
    // the same folder or file under a second name (another mount of one storage) is refused, never merged into itself and removed. 主开发 r7248
    // («unknown refuses» made whole): a destination that cannot be read for another reason than «not there» answers the storage's own
    // refusal — never «nothing stands there». A LINK at
    // the name is replaced and never merged into (r7001): nothing of the source can be lost through it
    if (overwrite) { let dl = null; try { dl = await fs.promises.lstat(d); } catch (e) { if (!e || e.code !== 'ENOENT') return res.status(400).json(fsErrorBody(e)); dl = null; } if (dl && !dl.isSymbolicLink()) { const no = await moveIntoItself({ inst: null, srcHost: '', src: s, destHost: '', destPath: d, destIsDir: dl.isDirectory(), verb: 'moved', noun: dl.isDirectory() ? 'folder' : 'file' }); if (no) return res.status(400).json({ error: no, code: 'into_itself' }); } }
    // worker `move`: the destination kept until its replacement landed (B-ddf3), the rename or its EXDEV fallback staged and synced; with
    // Replace the merge across disks syncs each file: the landing's deadline (主开发 r7147 (3)), never the pool's 120 s for a plain move
    // 主开发 r7248: ONE MORE LOOK at a Cancel after law (B)'s question (its mark's mkdir and lstat may wait on a slow mount) and before the
    // worker is called — a Cancel pressed meanwhile moves nothing
    if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was moved', cancelled: true });
    const cm = await localCancelMark(overwrite ? op : null);
    if (!overwrite && op) Object.assign(cm, await localCancelMark(op));   // row B-420a: a move to a new name holds its Cancel too — across disks it is a staged copy, carried
    let moved; try { moved = await sfs(req).call('move', { src: s, dest: d, overwrite: !!overwrite, tag, ...(cm.mark ? { cancel: cm.mark } : {}), shown: d }, overwrite ? { timeoutMs: LAND_MS } : {}); } finally { cm.done(); }
    if (op && moved && moved.pieces) op.cancelRoad = 'pieces';   // row B-420a (b): a late Cancel on a file written in pieces is said so
    if (op && moved && moved.renamed && op.cancelAsked && !op.cancelRoad) op.cancelRoad = 'renamed';   // 主开发 r9783 (2): one rename on this disk — nothing was written
    if (op && op.cancelAsked && !op.cancelRoad) { const road = landedRoad(await landedKind(req, d)); if (road) op.cancelRoad = road; }   // 主开发 r9689 (c): and a folder's as a folder — r12178 F1: a kind not known, plainly
    // 主开发 r6651 (7), handed from lane bl-vault: A SET-ASIDE THAT COULD NOT BE REMOVED AFTER THE MOVE IS TOLD TO THE PERSON, not only to the
    // journal — the reply names the folder left and where (a note the page words: src/lib/file-explorer-ops.js fsNoteText)
    // B-e0df round 3 (fresh read 3, S7): a merge's source that kept files written into it while it moved, said — beside r6651 (7)'s set-aside
    const notes = [...(moved && Array.isArray(moved.notes) ? moved.notes : []), ...(moved && moved.asideKept ? [{ code: 'aside_kept', name: path.basename(d), aside: path.basename(moved.asideKept), dir: path.dirname(moved.asideKept), why: moved.asideWhy || '' }] : [])];
    res.json({ success: true, dest: d, ...(notes.length ? { notes } : {}) });
  } catch (e) {
    if (!overwrite && e && e.code === 'EEXIST') return res.status(409).json({ error: 'exists', dest: d });
    // row B-420a: a move to a new name stopped by its Cancel (across disks: its staged copy taken back) — the source stands as it was
    if (!overwrite && e && (e.code === 'ECANCELED' || e.cancelled === true)) return res.status(400).json(inFileStop(e, path.basename(d), true) || { error: 'cancelled before anything was moved', cancelled: true });
    // 主开发 r7147 (3): a merge that outran its deadline was stopped with its worker — said as the stop it is, never «storage not responding»
    if (overwrite && e && e.deadline) return res.status(400).json({ error: `the move into ${d} did not end within ${Math.round(LAND_MS / 60000)} minutes and was stopped: what it had moved stands there, the rest stays where it was`, code: 'merge_deadline', params: { verb: 'move', dest: d, min: Math.round(LAND_MS / 60000) } });   // r7823 (2): coded, worded by the page, ONE path
    res.status(e.status || 400).json({ error: e.message, ...kindStands(e), ...mergeStopped(e) });
  } finally { stop?.(); }   // a name made during the copy (the worker's link landing refused it): the page's question, never raw words
}
router.post('/api/file/move', async (req, res) => {
  if (req.body?.progress) return startTransferOp(req, res, doMove);
  return doMove(req, res);
});

// Stream a folder (or file) as a zip download — no temp archive on disk
router.get('/api/download-zip', countWire, async (req, res) => {
  const R = rfs(req);
  if (R) return remoteStream(res, () => R.fs.downloadZipTo(R.host, remotePath(req.query.path), res, { notice: zipLeftOutNotice }));   // r10638: the same zip law on the remote road
  const fp = safePath(req.query.path || '');
  try { if (!(await sfs(req).call('exists', { path: fp })).exists) return res.status(404).json({ error: 'not found' }); }
  catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
  // r11638 Z2: A ROOT IS NOT ONE ARCHIVE — «./» with an empty base would take this machine's whole root: refused by name
  if (!path.basename(fp)) return res.status(400).json({ error: 'a file system\'s root cannot be downloaded as one archive — choose a folder', code: 'zip_root_refused' });
  const base = path.basename(fp) || 'archive';
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(base)}.zip`);
  const child = spawn('zip', ['-r', '-y', '-nw', '-', `./${base}`], { cwd: path.dirname(fp), stdio: ['ignore', 'pipe', 'pipe'] });   // r10878 (3): the folder's name is never an option («./» before it)
  // 主开发 r10854 (as measured): no quiet switch — with it the program names no file it left out and says no count
  // 主开发 r10528 R1 (its order r10134 (d) amended): the zip's end by ITS OWN law (src/server/file-reply.js zipReply) — its 18 is a FINISHED
  // archive with files left out (delivered, the person told what it left out); any other non-zero end or a signal is a cut (destroyed, or
  // a 500 with its reason before any header); heard BEFORE its pipe is touched (r9801 (4): a start that failed has no stdout). The pipe
  // never ends the reply itself: the zip's own end does
  zipReply(child, res, { base, notice: zipLeftOutNotice });
  if (child.stdout) child.stdout.pipe(res, { end: false });
});

// Extended properties: stat + optional recursive size/count for directories
router.get('/api/file/stat', async (req, res) => {
  const R = rfs(req);
  if (R) {
    try {
      const s = await R.fs.stat(R.host, remotePath(req.query.path), !!req.query.du);
      // duSize = the field the Properties dialog actually reads; emitting only
      // `du` here meant every REMOTE folder showed "unknown" after a du that
      // had run, shipped, and was dropped (B-b87b shape-drift class). `du` is
      // kept for any older client.
      return res.json({ path: s.path, isDirectory: s.kind === 'directory', size: s.size, modified: s.modified, created: 0, mode: s.mode, uid: s.uid, gid: s.gid, du: s.du, duSize: s.du, duPartial: s.duPartial });
    } catch (e) { return res.status(400).json(fsErrorBody(e)); }
  }
  const fp = safePath(req.query.path || '');
  try {
    const st = await sfs(req).call('stat', { path: fp, entryCount: true });
    const out = {
      path: fp,
      isDirectory: st.isDirectory,
      size: st.size,
      modified: st.mtimeMs,
      created: st.birthtimeMs,
      mode: '0' + (st.mode & 0o777).toString(8),
      uid: st.uid, gid: st.gid,
    };
    if (st.isDirectory) {
      if (st.entryCount != null) out.entryCount = st.entryCount;
      if (req.query.du) {
        // du can crawl for a while on huge trees — bounded, best-effort (child
        // process, not the libuv pool — kept as-is)
        return execFile('du', ['-sb', fp], { timeout: 15000, maxBuffer: 1024 * 1024 }, (err, o) => {
          if (!err) { const n = parseInt(o.split('\t')[0]); if (Number.isFinite(n)) out.duSize = n; }
          res.json(out);
        });
      }
    }
    res.json(out);
  } catch (e) { res.status(e.status || 400).json({ error: e.message }); }
});

// r3333 unit 2: the suites' ONE seam — the journal's file moved to a scratch folder (the real logic, never the checkout's data/)
router.__extractJournal = Object.freeze({
  at(file) { if (journalHold) journalHold.stop(); journalHold = null; extractJournal = null; journalTorn = false; EXTRACT_JOURNAL_AT.file = file; },
  refusal: () => extractJournalRefusal(), torn: (names) => extractTornRefusal(names), mark: (fp, d) => markExtractStart(fp, d), clear: (fp, d) => clearExtractMark(fp, d), had: (fp, d) => hadInterruptedExtract(fp, d),
});
// U7 (主开发 r7875 (1) / r8207 (10)): a file transfer IN FLIGHT is not quiet — a copy, a move or an extract running (this module's
// own maps), an upload or a download (the count above; a resumable upload's piece and finish too, r8788); memory only, read by the pod update's quiet rule (src/server/pod-update-quiet-facts.js)
router.transfersRunning = () => wireInFlight > 0 || [...transferOps.values(), ...extractOps.values()].some((o) => o && o.status === 'running');
// 主开发 r10528 R1: a finished zip that left files out is SAID to the person — the hub's notice (a toast on every page of theirs, and its
// history): how many, and the first names (file-made strings: the toast draws them as text). server.js hands its serverNotice here
let fileNotice = null, zipSeq = 0;
function zipLeftOutNotice(base, lo) {
  if (typeof fileNotice !== 'function' || !lo) return;
  const { key, params, text } = zipLeftOutWords(base, lo);   // r10638: the words in the helper, filled in one pass (a name shown as it is)
  try { fileNotice(`zip-left-out-${Date.now()}-${++zipSeq}`, text, { level: 1, i18n: { key, params }, keep: false, journal: `${Number(lo.n) > 0 ? Number(lo.n) : '?'} left out` }); } catch { }   // B-ae8c step two (A1): the count alone
}
router.useNotice = (fn) => { fileNotice = typeof fn === 'function' ? fn : null; return router; };

module.exports = router;
