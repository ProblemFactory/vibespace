'use strict';
/**
 * THE AGENT BROWSER'S SPAWN ENVIRONMENT AND ITS PROFILE DIRECTORY — ORCH
 * (docs/design-agent-browser-v2.zh.md §3.2, phase P0). The decisions are PURE
 * (`src/browser-profiles.js`) and the machine fact is SHARED
 * (`src/browser-facts.js`); this module is the half that TOUCHES things:
 * it writes the generated config, makes the scratch directory, journals which
 * rung it landed on and why, re-points the pin indirection, and sweeps what it
 * created.
 *
 * IT PRODUCES `KEY=VALUE` STRINGS, ON PURPOSE. Both spawn shapes in
 * `src/ws-create.js` consume that form — the local `r6Argv`'s `env` prefix and
 * the remote `buildRemoteExec` `parts`, which shell-quote them — so one
 * composition serves both and `hostId` never becomes a branch downstream.
 *
 * A REMOTE SESSION IS DECIDED ON THE HOST, BY THE HOST (r3). Variants (D) and
 * (C) both name a LOCAL object: a generated config file we validated by
 * reading it back, or a scratch directory we own and sweep. Round 2 therefore
 * sent a remote session the three names alone and called that the floor —
 * and MEASURED (2026-09-14, 0.32.0) that shape is the design's variant (B) on
 * any host whose config names a `profile`: the second concurrent browser
 * fails to launch on `SingletonLock` where today both start. The one fact the
 * decision needs (does THAT machine's effective config name a profile) lives
 * on that machine, so it is asked there: `B.remoteBrowserPrelude` is a shell
 * fragment riding the ONE remote composition (`buildRemoteExec`'s `browser`
 * slot, after its `cd`), which exports a per-key `AGENT_BROWSER_PROFILE` under
 * `~/.vibespace/browser-profiles/` only when the host names a profile (rung C
 * there — a directory the CLI creates lazily and the same prelude sweeps once
 * stale and unlocked) and nothing otherwise (rung N — already ephemeral per
 * daemon there). The variant recorded here is `H`, because from here the rung
 * is genuinely unknown; the journal says so once.
 *
 * THE SAME FACT GOVERNS THE LOCAL FLOOR. When neither (D) nor (C) can be
 * delivered, the names alone are emitted ONLY if this machine's effective
 * config names no profile; otherwise NOTHING is emitted and the session keeps
 * today's shared browser — a stolen tab is a smaller harm than a browser that
 * cannot start, and the journal names the profile that decided it.
 *
 * MEASURED (2026-09-13/14, agent-browser 0.32.0, this box), because every rung
 * below rests on one of these:
 *   · SESSION + NAMESPACE only  ⇒ resolved --user-data-dir was still the shared
 *     `~/.agent-browser/default-profile`. That is variant B, and it is why the
 *     gate asserts the RESOLVED directory instead of the env strings.
 *   · SESSION + NAMESPACE, config names NO profile ⇒ each daemon gets its own
 *     ephemeral `/tmp/agent-browser-chrome-<uuid>`; two sessions both launch.
 *   · + AGENT_BROWSER_CONFIG (no `profile` key) ⇒ ephemeral
 *     `/tmp/agent-browser-chrome-<uuid>`. Variant D works, and a custom config
 *     REPLACES BOTH of the CLI's own files (`~/.agent-browser/config.json` AND
 *     `./agent-browser.json` in the invocation directory, the higher-priority
 *     one) rather than merging with them — which is why `layered`
 *     layers the two exactly as the CLI does before anything is generated.
 *   · + AGENT_BROWSER_PROFILE=<dir> ⇒ that exact dir, created by the CLI.
 *   · AGENT_BROWSER_CONFIG at a missing file ⇒ `⚠ config file not found`,
 *     exit 1. At invalid JSON ⇒ `⚠ invalid config file …`, exit 1. That hard
 *     dependency points the UNSAFE way — a bug in our writer breaks a tool that
 *     works today — which is the whole reason the ladder exists and the whole
 *     reason the variable is only set after a successful READ-BACK.
 *
 * THE GENERATED CONFIG IS A SECRET-BEARING FILE (r3). It is a verbatim copy of
 * the user's own config, which legitimately holds a credentialed `proxy` URL
 * and plugin credentials; round 2 wrote it with the process umask (0664 in a
 * 0775 directory, measured) and discarded a 0600 source's mode. Every file
 * this module writes is 0600 and every directory it makes is 0700 — the same
 * mode the token-bearing files beside it in ws-create already use.
 *
 * THE C RUNG IS SKIPPED UNDER A FENCE, AND IT RECORDS THE SESSION'S DIRECTORY
 * (r4). Rung C exports `AGENT_BROWSER_PROFILE`, which the CLI refuses beside a
 * fence at the argument check — so when the generated config cannot be written
 * AND the effective config carries `allowedDomains`, round 3 landed on C and
 * handed the session a browser that answered every command `✗ --allowed-domains
 * is not supported with --profile` (measured, one injected variable), while the
 * journal called it a working `D → C`. The ladder now takes `fenced` as an
 * input and the C block is not even attempted (no symlink, no scratch dir); the
 * journal says `C → N` with the fence as the reason. And because the C rung
 * replaces no config, a later pin there has to ask the CLI's two files as they
 * stand THEN — the project one lives in the session's own directory, which a
 * pin route has no other way to know — so the rung writes `<key>.cwd` beside
 * the link at spawn and `repointPin` reads it back (a missing sidecar refuses
 * the pin BY NAME rather than checking only the user file).
 *
 * THE FIFTH VARIABLE (r4): the CLI's daemon socket lives under `$HOME/.agent-
 * browser` (or `$XDG_RUNTIME_DIR/agent-browser`) and unix sockets are capped at
 * 103 bytes, so with our name shape a home longer than 38 characters made EVERY
 * agent-browser command in a VibeSpace session answer `Session name … is too
 * long` where the bare CLI's `default` name still fit — a regression round 3
 * measured and left in the manual. `socketDirDecision` (PURE) says whether the
 * root the CLI would use is over the limit; when it is, this half creates
 * `<base>/vs-ab-<uid>` 0700, VERIFIES it is a real directory this uid owns (a
 * fixed name in a shared /tmp can be pre-created by anyone), and only then
 * emits `AGENT_BROWSER_SOCKET_DIR`; a hijacked directory means no variable and
 * a journal line, never a socket inside somebody else's directory.
 *
 * THE FLOOR NOTICE LATCHES ON DELIVERY, NOT ON HAVING ASKED (r5). Round 4 set
 * `floorAnnounced = true` BEFORE `serverNotice` said whether any client got
 * the sentence, and the boot probe fires 3 s after the ws handler registers
 * — into an EMPTY client set on the systemd / update.sh restart shape. So
 * the notice was broadcast to nobody and never retried for the life of the
 * process (measured on a real worktree server: a client connecting at
 * Ready+6.3 s received zero server-notice frames while the journal carried
 * the line), and the manual's "the user has already been told" was untrue.
 * `serverNotice` now RETURNS the delivery count, `checkFloor` latches only
 * when it is > 0, and ws-create re-asks it on every client connection (plus
 * a 6 h re-probe) — free once latched, one cached probe otherwise. A channel
 * that reports nothing is treated as UNDELIVERED (the loud direction; the
 * production channel reports, and its own key dedup caps a delivered notice
 * at one per boot).
 *
 * THE CONVERSATION'S KEY OUTLIVES ITS WEBUI SESSION (r5). `priorKeyFor` read
 * only `data/session-meta`, and the product's own Terminate → Resume flow
 * UNLINKS that file (ws-handler's kill case, session-stdout's pty-exit path),
 * so the §3.2.1 `conversation` rung fired only while the previous webui
 * session's meta still existed — i.e. never in the flow it was written for:
 * every resume of a stopped conversation minted a new key, warned
 * `resume-unknown`, and orphaned the previous namespace's daemon + chromium
 * until the idle timeout (measured). The binding now lives in
 * `src/server/browser-bindings.js` (`data/browser-env/bindings.json`,
 * written at session-stdout's ONE meta choke point), consulted FIRST here;
 * the meta join stays as the second rung.
 */
const fs = require('fs');
const path = require('path');
const SP = require('../storage-path.js'); // lane hub-fuse-sync-guard: the witness's storage roots
const os = require('os');
const crypto = require('crypto');
const B = require('../browser-profiles.js');
const ENV = require('../browser-environment.js');
// 主开发 r14803 (3) / r14847 (row B-ae8c's end, lane lg-vault-file): what this file journals — and what its telemetry carries — of a
// failure is the error's code, else its name, else a closed word (the house form, r13010); never its message (a read error's message
// names a path, a parse error's quotes the file). The short socket folder's refusal is said by its KIND (src/socket-dir.js's), each
// kind by its closed sentence — the folder by no path.
const errWord = (e) => String((e && (e.code || e.name)) || 'error');
const SOCKET_REFUSED = Object.freeze({
  unwritable: 'it could not be made or used (unwritable)',
  planted: 'something else holds that name — a link or a file, not a directory (planted)',
  foreign: 'another user owns it (foreign)',
  unanswered: 'the temp folder did not answer (unanswered)',
});
const { createBrowserFacts, dirIdentity, makeBrowserTmpDir } = require('../browser-facts.js');
const { renameSyncedAsync } = require('../fd-close.js');
const LINE = require('./browser-env-line.js');   // row B-f36a: one line a conversation, the steps on the disk and their bound, the look into a project's folder
const browserBindings = require('./browser-bindings.js');
const GO = require('../browser-goes-on.js');   // row B-8656 (PURE): how a start names a conversation whose browser went along
const KB = require('../browser-kept.js');

/** tmp+rename, like every other store in this tree. A bare writeFileSync here
 *  is worse than elsewhere: a torn config file is a HARD ERROR in the CLI.
 *  MODE 0600 (r3): the content is the user's own config, proxy credentials and
 *  all; the mode is set at CREATE so the file is never readable by anyone else
 *  even for an instant, and rename carries it across. */
const FILE_MODE = 0o600;
const DIR_MODE = 0o700;
const begun = (start) => start(); begun.over = () => false;   // an `ask` with no bound (a caller of its own, a suite)
/** row B-f36a: OFF the hub's loop, each call through the step's `ask` (browser-env-line.js). No sync (r5128 (b): derived, at an agent's cadence) */
async function writeJsonAtomic(file, obj, ask = begun) {
  if (ask.over()) throw LINE.pastBound();
  const tmp = file + '.tmp-' + crypto.randomBytes(4).toString('hex');
  // an open that comes home past the bound finds nobody there: closed here, and its temp with it (late calls too: counted as such)
  const step = (p) => { p.then((h) => { if (ask.over() && h && typeof h.close === 'function') ask(h.close().then(() => fs.promises.unlink(tmp))).catch(() => { }); }, () => { }); return ask(p); };
  await renameSyncedAsync(tmp, file, JSON.stringify(obj, null, 2), { mode: FILE_MODE, where: 'a browser config', sync: false, step: ask === begun ? (p) => p : step });
}
/** mkdir -p with mode 0700, and chmod an already-existing directory to it —
 *  `mkdirSync`'s `mode` applies only to what it creates. */
function mkdirPrivate(d) {
  fs.mkdirSync(d, { recursive: true, mode: DIR_MODE });
  try { if ((fs.statSync(d).mode & 0o777) !== DIR_MODE) fs.chmodSync(d, DIR_MODE); } catch { }
}
/** the same, awaited (row B-f36a) */
async function mkdirPrivateAsync(d, ask) {
  await ask(() => fs.promises.mkdir(d, { recursive: true, mode: DIR_MODE }));
  try { if (((await ask(() => fs.promises.stat(d))).mode & 0o777) !== DIR_MODE) await ask(() => fs.promises.chmod(d, DIR_MODE)); } catch (e) { past(e); }
}
/** the end of a step's bound is never one call's own failure: it goes on up */
const past = (e) => { if (e && e.pastBound) throw e; };
/** Atomically re-point a browser's link: src/account-material.js `repointPoolSymlink`'s three calls, awaited (row B-f36a). Refuses to replace what is no link */
async function repointLink(linkPath, target, ask) {
  let st = null; try { st = await ask(() => fs.promises.lstat(linkPath)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (st && !st.isSymbolicLink()) throw new Error('not a link, refusing to replace: ' + linkPath);
  const tmp = linkPath + '.swap-' + crypto.randomBytes(4).toString('hex');
  await ask(() => fs.promises.symlink(target, tmp));
  await ask(() => fs.promises.rename(tmp, linkPath));
}

/** A create that has written its indirection but not yet its session-meta is
 *  in flight, and nothing may remove its files. One hour is far wider than any
 *  create takes and far narrower than the orphan problem being prevented. */
const SWEEP_GRACE_MS = 60 * 60 * 1000;
/** a key's entry a removal moved aside (`<entry>.removing-<ms>-<4 hex>`: the start's sweep here, a folder by the kept store's `moveAside`), by its name: when */
const LEFT_ASIDE = /^bk-[0-9a-f]{8}(?:\.\d{1,4})?(?:\.(?:json|profile|cwd))?\.removing-(\d+)-[0-9a-f]{4}$/;
/** row B-f36a: what a write cut in the middle left beside its file (a config's temp, a link's), by its name; its age is its own */
const CUT_SHORT = /^bk-[0-9a-f]{8}(?:\.\d{1,4})?\.(?:json\.tmp|profile\.swap)-[0-9a-f]{8}$/;
const aTurn = () => new Promise((r) => setImmediate(r));
/** The keeper's registry (src/server/browser-keeper.js STORE_FILE — spelled here: the keeper requires nothing of this
 *  module and this module must not require the keeper). test-browser-kept ③ pins the two agree. */
const PROFILE_REGISTRY_FILE = 'browser-profiles.json';

// B-574d «browser-stores» 7/8 (its read): the .cwd sidecars' bytes this PROCESS handed, by file — one for every instance (ws-create's
// writes it at a spawn, the pin route's reads it)
const CWD_MEMO = new Map();
// row B-f36a: does a config this PROCESS wrote name a directory, by file (one for every instance) — what a helper's copy asks where the disk does not answer for its parent's
const NAMES_DIR = new Map();
const DIRS_MADE = new Set();   // the data folders whose three folders this process has made (0700), for every instance: once, not at every start
function create({ dataDir, serverSetting = () => undefined, serverNotice = null,
  // B-50e7 (r3747 must 2): the settings HELD? (the hub's persistence router — the door the keeper has). Not given (src/ws-create.js's own
  // instance, whose ctx carries only the reader), the reader's own hold marker answers it: the held view carries Symbol.for('vibespace.settings-held')
  settingsHeld = null,
  telemetry = null, homeDir = os.homedir(), facts = null, log = console,
  // The environment the SESSION will get (r4): `agentEnv()` passes the server's
  // own `XDG_RUNTIME_DIR` through and strips every `AGENT_BROWSER_*`, so the
  // socket-root rule reads exactly those two facts from here. Injected so a
  // suite can hand a session a bare ssh-login shape (no XDG) or a long HOME.
  env = process.env,
  // Where the short socket directory lives. The LITERAL `/tmp` in production
  // (`B.SOCKET_DIR_BASE` — a short root is the point, and TMPDIR may be the
  // long path being escaped); a suite hands in a scratch base so the fast tier
  // never claims the real per-uid name (a machine-global fixture).
  socketDirBase = B.SOCKET_DIR_BASE,
  // 主开发 r9983 (g) / r9986 (B-1279): THE REMOTE socket base — what a PAIRED machine's prelude and the host rung are told (a hub-local
  // folder means nothing on another machine); null = today's socketDirBase, so every caller that sets nothing is the release byte for byte
  remoteSocketDirBase = null,
  // INJECTED so the read-back guard has a control: the failure it exists for is
  // "our writer produced a file the CLI will refuse", which cannot be staged by
  // breaking the filesystem (that also breaks the write). The suite passes a
  // writer that lands garbage; production never passes this.
  writeJson = writeJsonAtomic,
  // lane browser-resume (§3.9): is the conversation's own browser KEPT (`browser.keepConversationBrowser`, read through
  // serverSetting by default) and which browser keys the kept store names (its directory is spared by the sweep, its
  // key is never minted again) — by default READ OFF data/browser-kept.json (file-based, like the bindings: the two
  // instances of this module in one server, ws-create's and the routes', read the same object)
  keepOn = null, keptKeys = null,
  // row B-456e U3 (主开发 r10240): THE HUB's SWITCH beside the launch mark — this hub's id, only while its own mark is settled (null
  // otherwise: no switch is written). By default asked of THIS process's keeper (its hubSwitch), lazily, as ws-create asks its kept store
  hubSwitchId = null, spawnEnvArgs = null /* row B-1c15: a suite's */,
  // r3786 (LAW 4): the kept store's facts for the boot sweep — the keys whose folder's true note names a conversation (null = unknown;
  // undefined = no live store in this process: then a folder holding a note file is never removed by age)
  keptNoted = null,
  // r3961 (hold 3 (a)): the kept store's order for a create — () => Promise<{ done, code }> (its reconciled: the reconcile in flight
  // ended, or its bound is over; one that ended unknown asked again). Absent: no live store, nothing to wait for
  keptReady = null,
  // row B-f36a (主开发 r18180 A): how a file of the PROJECT's folder is read, (path) → Promise<text>: the hub hands its file door (SafeFs: off
  // the loop and off the pool all file work shares, a folder that did not answer remembered). Absent (a suite, a hub with no door): fs.promises
  readText = null,
  // the bounds of one step on the data folder's disk, of one look into the project's folder and of the look at the person's own config (a suite's are its own)
  stepMs = LINE.STEP_MS, lookMs = LINE.LOOK_MS, homeMs = LINE.STEP_MS } = {}) {
  /** row B-456e U3: the hub's switch id NOW (a suite's seam, else THIS process's keeper, asked lazily; null: no switch) */
  // row B-1c15: the language switches of the conversation's own browser (this server's own exit, or what a person set for it), asked of THIS process's keeper the same way
  const spawnEnvArgsNow = (key, user) => { try { if (typeof spawnEnvArgs === 'function') return spawnEnvArgs(key, { user }) || []; const k = require('./browser-keeper.js').keeper(); return k && typeof k.spawnEnvArgs === 'function' ? k.spawnEnvArgs(key, { user }) || [] : []; } catch (e) { log.warn?.(`[browser] a conversation's browser starts without this server's language (${(e && e.code) || 'an error'})`); return []; } };
  const hubIdNow = () => { try { if (typeof hubSwitchId === 'function') return hubSwitchId() || null; const k = require('./browser-keeper.js').keeper(); return k && typeof k.hubSwitch === 'function' ? (k.hubSwitch() || null) : null; } catch { return null; } };
  const ENV_DIR = path.join(dataDir, 'browser-env');        // generated configs + pin symlinks (+ the C rung's `<key>.cwd`)
  const PROFILE_DIR = path.join(dataDir, 'browser-profiles'); // variant C scratch dirs (ours, swept)
  // lane browser-resource-care (B-afeb): THE TMPDIR every agent-browser process VibeSpace launches gets — the CLI mints its
  // ephemeral Chrome profile (`agent-browser-chrome-<uuid>`) and its Xvfb auth file (`agent-browser-xauth-<uuid>`) under
  // TMPDIR; on the dev box that was the RAM-backed /tmp (measured 2026-10-07: 323 dirs, 8.9 GB). data/ is never a tmpfs.
  const TMP_DIR = path.join(ENV_DIR, 'tmp');
  const FOLDER = path.resolve(dataDir);   // whose disk, whose lines (browser-env-line.js): one for every instance over this folder
  const inLine = (key, work) => LINE.inLine(FOLDER, B.parentKeyOf(String(key)), work), onDisk = (work, first = false) => LINE.step(FOLDER, work, { ms: stepMs, first });   // `first`: a running conversation's command, before the starts that wait
  let tmpMade = false; // made once per server (data/ may be a network mount)
  const bf = facts || createBrowserFacts({ pinned: require('../browser-facts.js').cliPinReader(dataDir) }); // lane browser-admin 2b: the floor is judged on the CLI the sessions run (the keeper's pin file)
  const uid = () => (typeof process.getuid === 'function' ? process.getuid() : null);
  // The durable conversation → key store (r5). session-stdout's meta writer
  // records into the same file through its own instance; this one only reads.
  const bindings = browserBindings.create({ dataDir, log });

  // B-50e7 (r3747 must 2): WHILE THE SETTINGS ARE HELD the held view carries no browser.* row. Each value read while they READ is noted
  // in ONE memo of this process (memory only); held, a read answers it; nothing known ⇒ the read's SAFE SIDE (`safe`), else its default.
  // The conversation's spawn environment is built here: a default idle written into it would bind that conversation's browser for its life.
  const lastKnown = new Map();
  const heldDoor = typeof settingsHeld === 'function' ? settingsHeld : () => serverSetting(Symbol.for('vibespace.settings-held')) || null;
  const readSetting = (k) => {
    let h = null; try { h = heldDoor(); } catch { h = null; }
    if (h) return lastKnown.has(k) ? { v: lastKnown.get(k), known: true, held: true } : { v: undefined, known: false, held: true };
    let v; try { v = serverSetting(k); } catch { v = undefined; }
    lastKnown.set(k, v);
    return { v, known: true, held: false };
  };
  const setting = (k, d, safe) => { const r = readSetting(k); if (r.held && !r.known) return safe === undefined ? d : safe; const v = r.v; return v === undefined || v === null || v === '' ? d : v; };
  const enabled = () => setting('browser.isolateSessions', true) !== false;
  const keeping = () => { if (typeof keepOn === 'function') { try { return !!keepOn(); } catch { return false; } } return KB.keptLimits((k) => setting(k, undefined)).on; };
  /** The browser keys the kept store names (a set; unreadable ⇒ null, and the callers fail CLOSED: the sweep spares every
   *  key-named directory, the fresh-key rule counts the key as named).
   *  r3786 (LAW 4, the attack's finding 2): ONE VERDICT OF THE LIST — the live kept store's own (`keptKeys`: unknown while it is held,
   *  rebuilding or its notes' reconcile has not finished). With no live store in this process (`keptKeys` absent, or it answers
   *  undefined) the file is judged by THE STORE's own judge (src/server/browser-kept.js KEPT_SHAPE through the store-read helper): bytes
   *  that are not the store's shape are torn ⇒ unknown, never «no rows» (the release's own parse made a wrong shape EMPTY). */
  const keptKeySet = () => {
    if (typeof keptKeys === 'function') { try { const v = keptKeys(); if (v === null) return null; if (v !== undefined) return v instanceof Set ? v : new Set(v); } catch { return null; } }   // r3006: an unknown list stays unknown (null), never an empty set
    let read;
    try { read = { text: fs.readFileSync(path.join(dataDir, KB.KEPT_FILE), 'utf8') }; } catch (error) { read = { error }; }
    const a = require('../store-read.js').storeAnswer(read, { valid: require('./browser-kept.js').KEPT_SHAPE });
    if (a.state === 'missing') return new Set();
    if (a.state !== 'data') return null;
    return new Set(Object.keys(KB.normalizeKeptStore(a.value).entries));
  };
  /** r3786 (LAW 4, the boot sweep's second rule): the keys whose folder's note names a conversation — the live store's reconcile (null:
   *  unknown ⇒ every key-named folder spared); undefined = no live store: the sweep then spares any folder that holds a note file */
  const keptNotedSet = () => {
    if (typeof keptNoted !== 'function') return undefined;
    try { const v = keptNoted(); return v === undefined ? undefined : (v === null ? null : (v instanceof Set ? v : new Set(v))); } catch { return null; }
  };
  /** verify F1 (the same class, found fixing it): the directories a REGISTERED named profile names — an in-place
   *  `new --adopt` of a conversation's kept / scratch directory under data/browser-profiles/ makes that directory a
   *  profile's logins, and once the kept entry ends (removeEntry leaves the directory in place) nothing here named it:
   *  the sweep deleted it. Read off the keeper's registry file (file-based, like the kept store); this machine's
   *  profiles only (a remote profile's path names another machine). Unreadable ⇒ null, and the sweep spares every
   *  key-named directory (fail CLOSED). Compared by REAL identity; an unknown compare counts as registered. */
  const registryPath = path.resolve(dataDir, PROFILE_REGISTRY_FILE);
  // lane lg-store-writes (B-0248 U5b): the keeper's registry is the STORE WRITER's: while a write of it is still OWED the file is an older
  // registry than the keeper's own, and the sweep never goes by that. B-fc0d: it is waited for OFF the loop, once, before the pass's first
  // look (`registryLanded`); one still owed in a removal's own turn is «not known»: null, and the folder is spared (fail CLOSED, said as
  // registryUnreadable). Never a flush there: it holds the loop for as long as the disk takes, at every removal
  const registryOwed = () => { try { return require('../store-writer.js').storeWriter().pending(registryPath); } catch { return false; } };
  const registryLanded = async () => { if (registryOwed()) { try { await require('../store-writer.js').storeWriter().durable(registryPath); } catch { /* still owed: each removal reads that for itself */ } } };
  const registeredDirs = () => {
    if (registryOwed()) return null;
    let raw;
    try { raw = fs.readFileSync(registryPath, 'utf8'); } catch (e) { return e && e.code === 'ENOENT' ? [] : null; }
    // the B-f276 remainder (bl-jobs, its read S1): a parse that is NOT a registry (an object without its profiles list, null, an array)
    // is unknown — null (fail CLOSED), never «no profiles» (the keeper HOLDS such a file; this sweep deleted an adopted profile's folder)
    try { const doc = JSON.parse(raw); if (!doc || typeof doc !== 'object' || Array.isArray(doc) || !Array.isArray(doc.profiles)) return null; return B.normalizeRegistry(doc).profiles.filter((p) => p && p.dir && !p.host && !B.isEphemeralProfile(p)).map((p) => String(p.dir)); } catch { return null; }
  };
  /** THREE-STATE, because the honest default is "whatever the user's own
   *  ~/.agent-browser/config.json says" and there is no boolean for that.
   *  `null` ⇒ `generatedConfig` carries the user's own value across. A raw
   *  boolean is accepted too: the suites drive this resolver directly. */
  const headedSetting = () => {
    const v = setting('browser.headed', '');
    if (v === true || v === 'yes') return true;
    if (v === false || v === 'no') return false;
    return null;
  };
  /** lane browser-propose (step 1): `browser.automationFlag` — default ON; only an explicit false turns it off. */
  const automationFlagOn = () => setting('browser.automationFlag', true) !== false;

  async function ensureDirs(ask, again = false) {
    if (DIRS_MADE.has(FOLDER) && !again) return;
    let made = true;
    for (const d of [ENV_DIR, PROFILE_DIR, TMP_DIR]) { try { await mkdirPrivateAsync(d, ask); } catch (e) { past(e); made = false; } }
    if (made) DIRS_MADE.add(FOLDER);
  }

  /** The user's own `~/.agent-browser/config.json`, or {}. Read per resolve and
   *  NOT cached: it is one small file on a path that runs once per session
   *  create, and a cached copy is a promise to notice when the user edits it.
   *  By a look of ITS OWN (r18236): it lies on the home's disk, and a home that does not answer is no late call of the data folder's. Its bound is
   *  as long as a step's: no browser is composed without it. */
  async function userConfig() {
    try { return JSON.parse(await LINE.lookHome(path.join(homeDir, B.USER_CONFIG_REL), (f) => fs.promises.readFile(f, 'utf8'), { ms: homeMs })) || {}; }
    catch (e) { past(e); return {}; }   // past the bound it is not «no config»: it was not read
  }
  /**
   * THE CLI'S OTHER FILE (r3): `./agent-browser.json` in the directory a command
   * runs from, at HIGHER priority than the user file, and replaced along with
   * it by `AGENT_BROWSER_CONFIG`. Read from the SESSION's own directory — the
   * one the CLI would read from, since the agent starts there — and layered
   * over the user file with the CLI's own measured rule (`layerProjectConfig`).
   * Returns the merged config plus what it found, so the journal can name the
   * file it carried across and a reader can see why a project-level fence now
   * applies. An unparseable project file is REPORTED, not silently skipped:
   * the CLI would refuse it too, and "we ignored your file" is the sentence
   * this round exists to stop leaving out.
   *
   * TWO READS ON TWO DISKS, neither the data folder's (row B-f36a): the project's file and the user's, each by a LOOK (one asker a file, its own
   * bound, no place on the data folder's disk held meanwhile), both at once and before the step (`readConfigs`); `layered` only lays them together.
   */
  async function projectFileOf(cwd) {
    if (!(typeof cwd === 'string' && cwd && path.isAbsolute(cwd))) return null;
    const p = path.join(cwd, B.PROJECT_CONFIG_NAME);
    // lane hub-fuse-sync-guard: a session folder on a STORAGE mount is not read at a spawn — the file is reported as not read, never silently skipped
    if (SP.storageRootOf(p)) return { path: p, error: 'on a storage mount — not read from the server\'s main loop (put the keys in the user config to apply them)' };
    const own = (f) => fs.promises.readFile(f, 'utf8');
    try { return { path: p, raw: String(await LINE.look(p, (f) => (typeof readText === 'function' ? readText(f, own) : own(f)), { ms: lookMs })) }; }
    // a file that is not there, or that this user may not read, is no file (the system's own code); one whose folder did not answer, or that the file door refused, was NOT READ
    catch (e) { return e && !e.pastBound && /^E[A-Z0-9]+$/.test(String(e.code || '')) ? null : { path: p, unread: true, error: `${e && e.notAsked ? 'not asked: other project folders do not answer' : 'its folder did not answer in time — not read'} (put the keys in the user config to apply them)` }; }
  }
  const readConfigs = async (cwd) => { const [read, user] = await Promise.all([projectFileOf(cwd), userConfig()]); return { read, user }; };
  function layered({ read, user }) {
    const project = { path: null, keys: [], error: null };
    if (read) {
      project.path = read.path; project.error = read.error || null; if (read.unread) project.unread = true;
      if (!project.error) {
        try {
          const parsed = JSON.parse(read.raw);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Object.assign(new Error('not a JSON object'), { code: 'not a JSON object' });
          project.keys = Object.keys(parsed);
          return { config: B.layerProjectConfig(user, parsed), user, project, projectFile: parsed };
        } catch (e) { project.error = errWord(e); }   // r14847: SyntaxError / its code — a parse error's message quotes the person's file
      }
    }
    return { config: B.layerProjectConfig(user, null), user, project, projectFile: null };
  }

  const configPathFor = (key) => path.join(ENV_DIR, key + '.json');
  const linkPathFor = (key) => path.join(ENV_DIR, key + '.profile');
  /** The C rung's record of the session's own directory (r4): the one fact a
   *  pin there needs that the link cannot carry. `{cwd: <abs>|null}`, 0600. */
  const cwdPathFor = (key) => path.join(ENV_DIR, key + '.cwd');
  const scratchDirFor = (key) => path.join(PROFILE_DIR, key);
  // B-574d «browser-stores» 7/8 (lane nl-migrations, 主开发 r5101 / r5128 (b)): the generated driver configs are DERIVED — built again
  // from the person's config and the profile at each conversation's start (its spawn, its first browser use) — so they keep their
  // own temp and rename (no sync at an agent's cadence, no child behind the writer's queue; awaited since row B-f36a), and their read-side check is AT
  // THAT START: the file read back as an object after its write, or written again once, said once by name when it still does not read
  // (the conversation falls back as before). A torn one comes only from a power cut, after which the conversation's next start writes
  // it again. The C rung's .cwd sidecar is a RECORD (read only at a later pin): it goes to the store writer, read back from memory.
  const unreadBackSaid = new Set();
  async function writeReadBack(p, obj, ask) {
    for (let i = 0; i < 2; i++) {
      try { await writeJson(p, obj, ask); } catch (e) { if (i || !e || e.code !== 'ENOENT') throw e; await ensureDirs(ask, true); await writeJson(p, obj, ask); }   // the folder taken away since this process made it
      let back = null; try { back = JSON.parse(await ask(() => fs.promises.readFile(p, 'utf8'))); } catch (e) { past(e); back = null; }
      if (back && typeof back === 'object') { NAMES_DIR.set(p, B.configNamesProfile(back)); return back; }
    }
    const n = path.basename(p);
    if (!unreadBackSaid.has(n)) { unreadBackSaid.add(n); try { log.warn?.(`[browser] the generated browser config ${n} does not read back after two writes — this conversation's browser falls back as before; its next start writes it again`); } catch { } }
    throw new Error('read-back was not an object (written twice)');
  }
  function writeCwdSidecar(key, obj) {
    const f = cwdPathFor(key), text = JSON.stringify(obj, null, 2);
    CWD_MEMO.set(f, text);
    const W = require('../store-writer.js').storeWriter();
    W.dirty(f, { name: 'browser-env-cwd.write', rank: 0, mode: 0o600, makeDir: true, produce: () => CWD_MEMO.get(f) || text });
    W.durable(f).catch(() => { });
  }
  const readCwdSidecar = async (key, ask) => {
    try { const m = CWD_MEMO.get(cwdPathFor(key)); const r = JSON.parse(m != null ? m : await ask(() => fs.promises.readFile(cwdPathFor(key), 'utf8'))); return r && typeof r === 'object' ? { cwd: typeof r.cwd === 'string' ? r.cwd : null } : null; }
    catch (e) { past(e); return null; }
  };

  /**
   * The short per-uid socket directory (r4), or the reason it may not be used.
   * The name is FIXED and lives in a shared tmp root, so it is verified rather
   * than trusted: it must be a real directory (not a symlink somebody planted),
   * owned by THIS uid, and 0700 — the wire probe's r6 lesson, applied to a
   * directory the CLI will create a socket in. Checked with `lstat` BEFORE any
   * mkdir/chmod, because `mkdirSync({recursive})` tolerates a symlink to a
   * directory and a chmod would follow it onto somebody else's directory.
   * Row B-f36a: by the shared LOOK (off the loop, one check in flight a folder, its own bound: `unanswered`) — it is another disk than the data folder's.
   */
  async function ensureSocketDir(dir) {
    const r = await require('../socket-dir.js').lookSocketRoot({ needed: true, dir }, { uid: uid() });   // 主开发 r9426 (B-ae3c): the ONE check, shared
    return r.use ? { ok: true } : { ok: false, kind: r.refusedKind, why: r.refused };
  }

  // ── D1: the floor, probed once and remembered, with ONE notice — latched on DELIVERY (r5)
  let floorAnnounced = false;   // true once the sentence REACHED a client (or there was nothing to say)
  let lastFloor = null;
  /** Probe the installed binary and, when it is below the floor (or will not
   *  say), tell the user ONCE through the channel they already read. Never
   *  throws, never blocks a spawn: a browser floor is not a reason to fail to
   *  start a session.
   *
   *  ONCE means once DELIVERED (r5): the boot probe runs into an empty client
   *  set on a headless restart, so "asked" is not "told". The latch is the
   *  delivery count `serverNotice` reports; until it is > 0 every call
   *  re-asks (ws-create calls this on each client connection). Once latched
   *  a call is free — no probe — unless `reprobe` is passed (the 6 h health
   *  cadence: a binary upgraded mid-run should be re-read; a latched notice
   *  is still never re-sent). */
  async function checkFloor({ reprobe = false } = {}) {
    if (floorAnnounced && lastFloor && !reprobe) return lastFloor;
    let v;
    try { v = await bf.floor(); } catch (e) { v = { state: 'unknown', installed: null, floor: B.FLOOR_VERSION, sharedProfiles: false, error: e && e.message }; }
    lastFloor = v;
    if (floorAnnounced) return v;
    const text = B.floorNotice(v);
    // ok / absent: nothing to say, and nothing to re-ask. B-0b8c (lane browser-probe-transient): an 'unknown' is NOT YET
    // KNOWN — this one-shot probe never settles it, so nothing is said here and nothing is latched (the next connection
    // re-reads: a cached probe inside the TTL); a binary that never answers is the keeper's ONE For-you notice, filed when
    // ITS retry ladder is exhausted (src/server/browser-keeper.js judgeFloor) — one failed probe never decides for ever
    if (!text) { if (v.state !== 'unknown') floorAnnounced = true; return v; }
    let delivered = 0;
    try { delivered = Number(serverNotice?.('agent-browser-floor', text, { level: 'warn' })) || 0; } catch { }
    floorAnnounced = delivered > 0;
    try { telemetry?.event?.('browser-floor', `${v.state} installed=${v.installed || '-'} floor=${v.floor} delivered=${delivered}`); } catch { }
    try { log.warn?.(`[browser] ${text}${delivered > 0 ? '' : ' (no client was connected to receive this — it will be said to the next one)'}`); } catch { }
    return v;
  }
  /** The last verdict WITHOUT paying for a probe (a render or a log line). */
  const floorState = () => lastFloor;

  // ── §3.2.2 the (D) → (C) → (N) → none ladder ────────────────────────────────────
  /**
   * Land this browser key on the highest rung this machine can actually
   * deliver, and say which one and why. `pinnedDir` (P1's pin; P0 writes it
   * only through `repointPin`) decides whether the generated config carries a
   * `profile` key at all.
   *
   * AWAITED (row B-f36a): the looks at the project's file and the person's own, then ONE STEP on the data folder's disk (the kept folder, the config
   * written and read back, the C rung), then the socket folder. Called in the conversation's line (`envFor`).
   */
  async function resolveVariant(key, { pinnedDir = null, remote = false, cwd = null, live = false } = {}) {
    if (remote) {
      // NOT a fallback: rung (H) is the DESIGNED answer for another machine —
      // the rung is chosen THERE, by that machine's own config, through the
      // shell fragment the remote composition carries. Calling a permanent,
      // correct design decision a "fallback" would make every remote create
      // warn about something working as intended; it is stated ONCE instead
      // (see `journal`).
      return {
        variant: B.VARIANTS.H, configPath: null, profileDir: null, fallbacks: [],
        remote: true, remotePrelude: B.remoteBrowserPrelude({ browserKey: key, socketDirBase: remoteSocketDirBase || socketDirBase }),
        why: 'the generated config and the scratch dir are LOCAL objects, so the rung is decided ON THE HOST at spawn by its own config: a per-key scratch dir under ~/.vibespace/browser-profiles (rung C, swept there once stale and unlocked) when that config names a profile — the names alone would put every session on ONE user-data-dir and the second browser would fail to launch (measured) — else the names alone (rung N, already ephemeral per daemon there)',
      };
    }
    const configs = await readConfigs(cwd), done = await onDisk((ask) => localRung(key, { pinnedDir, cwd, configs }, ask), live);
    // THE FIFTH VARIABLE (r4): only for a rung that emits anything, only when
    // the CLI's own root would put the socket over the 103-byte limit, and only
    // at a directory this uid verifiably owns.
    let socket = null, socketDir = null;
    if (done.variant !== B.VARIANTS.NONE) {
      socket = B.socketDirDecision({ browserKey: key, home: homeDir, xdgRuntimeDir: env && env.XDG_RUNTIME_DIR, socketDir: null, uid: uid(), base: socketDirBase });
      if (socket.needed) {
        if (!socket.fits) { socket.refusedKind = 'too-long'; socket.refused = `it would itself put the socket at ${socket.dirBytes} bytes (max ${socket.max})`; }
        else { const r = await ensureSocketDir(socket.dir); if (r.ok) socketDir = socket.dir; else { socket.refusedKind = String(r.kind || 'unusable'); socket.refused = SOCKET_REFUSED[r.kind] || `it could not be used (${socket.refusedKind})`; } }   // r14847: by its kind, never socket-dir's why (a stat's message names the folder)
      }
    }
    return { ...done, socket, socketDir };
  }
  /** the step itself. A disk that REFUSES sends it down the ladder; one that did not ANSWER by the bound ends it (`past`, r18236): the rungs below
   *  are the machine's shared browser, or one with no kept folder, for the whole run */
  async function localRung(key, { pinnedDir, cwd, configs }, ask) {
    await ensureDirs(ask);
    const reasons = [];
    const eff = layered(configs);
    const user = eff.config;
    // A PIN OVER A FENCED CONFIG IS REFUSED, NOT SILENTLY UN-FENCED (§6.3).
    // Since r2 the generated config CARRIES the user's `allowedDomains` — and
    // since r3 the PROJECT file's too — so adding `profile` back would produce
    // a browser that refuses every command. The pin is dropped and SAID; the
    // session stays ephemeral, which is the only one of the two this machine's
    // effective config permits.
    const conflict = B.pinFenceConflict({ userConfig: user, pinnedDir });
    const pin = conflict ? null : pinnedDir;
    // THE FENCE DECIDES THE C RUNG TOO (r4): `AGENT_BROWSER_PROFILE` beside
    // `allowedDomains` is a browser that refuses every command, so a fenced
    // effective config skips C by rule — the ladder is told, and the block
    // below is not attempted (no symlink, no scratch dir left behind).
    const fence = B.configFence(user);
    const fenced = !!fence;
    // lane browser-resume (§3.9, the owner's ruling 1): the conversation's OWN browser keeps its logins — its directory is
    // named by its browser key (the rung-C name, used on D too) and survives the browser's stop until the conversation
    // ends or the size bound (src/server/browser-kept.js). Never beside a fence (the CLI refuses a profile with
    // allowedDomains: a fenced conversation keeps its tabs only), never under a pin. 0700: a chromium user-data-dir.
    let keptDir = null, keptWhy = null;
    const keepOff = !keeping();
    if (keepOff) keptWhy = 'the setting browser.keepConversationBrowser is off';
    else if (fenced) keptWhy = 'fenced';
    else if (!pin) {
      try { await mkdirPrivateAsync(scratchDirFor(key), ask); keptDir = scratchDirFor(key); } catch (e) { past(e); keptWhy = `its directory could not be made (${errWord(e)})`; }
    }
    // (D) — write the generated config and PROVE it readable before the env
    // variable can name it. The read-back is not belt and braces: a missing or
    // invalid file makes the CLI exit 1.
    let cfgPath = null;
    let dropped = [];
    let composed = null;
    try {
      const p = configPathFor(key);
      dropped = B.deniedKeys(user);
      // takeover r3 (finding 2): the user file and the project file are handed
      // SEPARATELY — the project file only narrows (the fence, the policy);
      // its launch keys and every raw-debugging switch in `args` are dropped
      // and said (`projectDropped` / `argsDropped`, journalled below)
      // lane H verify r4: the config carries the keeper's launch MARK for this browser key — its Chrome is then proven
      // VibeSpace's by its own command line (the binary scrubs the Chrome's environment; a directory proves nothing)
      // lane browser-stuck: a new spawn's browser holds page dialogs; lane browser-propose: …and stops announcing automation;
      // lane browser-resume: its kept directory
      composed = B.generatedConfigParts({ userConfig: eff.user, projectConfig: eff.projectFile, pinnedDir: pin, keptDir, headed: headedSetting(), mark: key, hub: hubIdNow(), moreArgs: pin ? null : (a) => ENV.withEnvironmentArgs(a, spawnEnvArgsNow(key, eff.user)), holdDialogs: true, automationFlag: automationFlagOn() });   // row B-456e U3: the pair (the conversation's own) · row B-1c15: its language (a pinned folder is a profile's: that keeps what it has)
      const cfg = composed.config;
      // B-1789 (a sub-agent's child browser stopped answering ~20–25 s after its start, fb-a0d05b52b6 / fb-9427a5f43a): lane
      // browser-stderr-pipe's defence in depth (Chrome's logging off: QUIET_LOG_ARGS) never reached this spawn file. The
      // composer above ends every launch's args with THE LAUNCH TAIL (B.launchTail: the switches — a user's own logging
      // switch wins — then the mark, last), so this file carries them, and so does a helper's copy (childConfigFor)
      await writeReadBack(p, cfg, ask);   // 7/8: read back, or written again once, said once by name
      cfgPath = p;
      // row B-4112 (round 378): the WebMCP verdict KEPT BESIDE this spawn file, from the objects in hand — the composed config, the
      // person's own user config and the project config it layered (src/server/browser-keeper.js webmcpNamedAt; no file is read for it)
      { const KW = require('./browser-keeper.js'); KW.keepWebmcpAt(p, KW.webmcpNamedBy({ configs: [cfg, eff.user, eff.projectFile] })); }
    } catch (e) { past(e); reasons[0] = `generated config unusable (${errWord(e)})`; }
    // (C) — our own scratch directory, named by the browser key, under data/,
    // swept. Reached only when (D) failed AND the config is not fenced. 0700:
    // it is a chromium user-data-dir.
    let profDir = null;
    if (!cfgPath && !fenced) {
      try {
        const link = linkPathFor(key);
        const target = pin || scratchDirFor(key);
        await mkdirPrivateAsync(target, ask);
        await repointLink(link, target, ask);
        // The session's own directory, beside the link (r4): this rung replaces
        // no config, so a later pin must ask the CLI's two files as they stand
        // THEN, and the project file lives HERE. Handed to the store writer before
        // `profDir` is claimed (B-574d browser-stores 7/8): a record that does not land
        // no longer stops the rung — this process reads it from memory; after a restart
        // before it landed the pin finds no record and refuses by name (a new session pins it).
        writeCwdSidecar(key, { cwd: typeof cwd === 'string' && cwd && path.isAbsolute(cwd) ? cwd : null });   // 7/8: a record, on the store writer
        profDir = link;
      } catch (e) { past(e); reasons[1] = `per-session profile directory unusable (${errWord(e)})`; }
    } else if (!cfgPath) {
      reasons[1] = B.fencedRungReason(fence);
    }
    // (N) / none — the names alone are safe only when the EFFECTIVE config
    // names no profile (variantLadder says why, with the measurement).
    const ladder = B.variantLadder({ configPath: cfgPath, profileDir: profDir, reasons, namesProfile: B.configNamesProfile(user), fenced });
    // lane browser-resume: what this conversation's browser keeps — its directory on D (the config names it) and C (the
    // link points at it); nothing on N / none (tabs only)
    const kept = { dir: (ladder.variant === B.VARIANTS.D && keptDir) || (ladder.variant === B.VARIANTS.C && !pin) ? scratchDirFor(key) : null, fenced, why: keptWhy, off: keepOff };
    return { ...ladder, dropped, projectDropped: composed ? composed.dropped.project : [], argsDropped: composed ? composed.dropped.args : [], automationFlag: composed ? composed.automationFlag : null, pinRefused: conflict || null, projectConfig: eff.project, kept };
  }

  /** One journal line per fallback, naming the rung it left, the rung it landed
   *  on and the reason — a degrade that only telemetry knows about is a silent
   *  failure.
   *
   *  RATE-LIMITED PER REASON, because the conditions that produce these are
   *  usually PERMANENT (an unwritable data dir; a remote transport) while this
   *  runs once per session CREATE: an unthrottled line would make the journal
   *  say one sentence for ever. The first occurrence logs at once; later ones
   *  are counted and re-logged at most every 10 minutes carrying the count —
   *  the shape the remote-degrade log already uses. The THROTTLE KEY is the
   *  reason, not the browser key, or every session would be its own "first"
   *  occurrence and nothing would ever be throttled. Telemetry still fires per
   *  occurrence: counting is what it is for.
   */
  const JOURNAL_REPEAT_MS = 10 * 60 * 1000;
  const journalSeen = new Map();   // reason → { n, lastAt }
  function journalOnce(reason, line) {
    const now = Date.now();
    const st = journalSeen.get(reason) || { n: 0, lastAt: 0 };
    st.n++;
    if (st.lastAt && now - st.lastAt < JOURNAL_REPEAT_MS) { journalSeen.set(reason, st); return false; }
    const extra = st.n > 1 ? ` (+${st.n - 1} more since the last line)` : '';
    st.lastAt = now; st.n = 1;
    journalSeen.set(reason, st);
    try { log.warn?.(`[browser] ${line}${extra}`); } catch { }
    return true;
  }
  function journal(key, res, { remote }) {
    for (const f of res.fallbacks) {
      journalOnce(`${f.from}->${f.to}:${f.why}`, `${key}: user-data-dir variant ${f.from} → ${f.to} — ${f.why}`);
      try { telemetry?.event?.('browser-variant-fallback', `${f.from}->${f.to} ${remote ? 'remote' : 'local'}: ${f.why}`); } catch { }
    }
    if (res.remote) journalOnce('remote', `${key}: remote sessions decide their user-data-dir on the host — ${res.why}`);
    // THE PROJECT FILE IS NAMED WHEN IT IS CARRIED (r3). Round 2 layered only
    // the user file, so a project-level fence vanished from every local session
    // with `dropped: []` — nothing in the journal, the second file of finding ①.
    // The line also states the one boundary the generated config has: the CLI
    // reads this file per INVOCATION directory and we read it once, from the
    // session's own directory, for the whole session.
    const pc = res.projectConfig;
    if (pc && pc.path) {
      if (pc.unread) {
        journalOnce(`project-unread:${pc.path}`, `${key}: whether this conversation's working folder holds a ${B.PROJECT_CONFIG_NAME} is not known — ${pc.error}. What such a file asks (allowedDomains too) does not apply to this conversation's browser until it is started again.`);
      } else if (pc.error) {
        journalOnce(`project-unreadable:${pc.path}`, `${key}: the project's ${B.PROJECT_CONFIG_NAME} (in this conversation's working folder) exists but could not be layered into the generated config — ${pc.error}. The CLI would refuse it too; fix the file and start a new session.`);
        try { telemetry?.event?.('browser-project-config-unreadable', `${B.PROJECT_CONFIG_NAME}: ${pc.error}`); } catch { }   // r14847 (B): the file by its code name, never its path
      } else {
        const took = pc.keys.filter((k) => !(res.projectDropped || []).includes(k));
        journalOnce(`project:${pc.path}`, `${key}: the generated agent-browser config also carries the project-level ${B.PROJECT_CONFIG_NAME} of this conversation's working folder (keys: ${took.join(', ') || 'none'}), layered over ~/${B.USER_CONFIG_REL} the way the CLI does — `
          + `it applies to this whole session; a different agent-browser.json in a directory the agent cd's into does not (the CLI reads that file per invocation directory, the generated config replaces both files).`);
        try { telemetry?.event?.('browser-project-config-layered', took.length); } catch { }
        // takeover r3: a project file only NARROWS — its launch keys are not carried, and that is SAID
        if ((res.projectDropped || []).length) {
          journalOnce(`project-dropped:${pc.path}`, `${key}: the project's ${B.PROJECT_CONFIG_NAME} also sets ${res.projectDropped.join(', ')} — NOT carried: a project file lives where the agent works, so it may only add a restriction (${require('../browser-verbs.js').PROJECT_CONFIG_KEYS.join(', ')}) that ~/${B.USER_CONFIG_REL} does not already set; how the browser launches is this machine's own file and VibeSpace's settings.`);
          try { telemetry?.event?.('browser-project-config-dropped', res.projectDropped.join(',')); } catch { }
        }
      }
    }
    // takeover r3: a raw-debugging / user-data-dir switch in `args` never reaches a browser VibeSpace hands an agent
    if ((res.argsDropped || []).length) {
      journalOnce(`args-dropped:${res.argsDropped.join(',')}`, `${key}: the generated agent-browser config drops ${res.argsDropped.join(' ')} from \`args\` — a switch that opens a raw debugging endpoint or picks the user-data-dir would go around the lease and the mediation (I3); every other launch arg is carried.`);
      try { telemetry?.event?.('browser-config-args-dropped', res.argsDropped.length); } catch { }
    }
    // lane browser-propose: a --disable-blink-features switch of the user's own decided against the automation flag — said
    // once (theirs wins, untouched); their own AutomationControlled value needs no line (nothing of theirs is lost)
    if (res.automationFlag === 'their-switch') {
      journalOnce('automation-flag:their-switch', `${key}: the generated agent-browser config does not add ${B.AUTOMATION_FLAG} — your own \`args\` carry a --disable-blink-features switch (Chromium keeps one value per switch, so a second one would drop yours); yours is carried unchanged.`);
    }
    // A DROPPED KEY IS A STATED DECISION (r2). Round 1's generated config was an
    // ALLOW list, so the user's browsing fence and the whole confirmation family
    // vanished by OMISSION — no line, nothing in the journal, no way to notice.
    // One line per KEY (the throttle key is the key, not the session) so a
    // reader learns which restriction of theirs does not apply here and why.
    const carriedFrom = `~/${B.USER_CONFIG_REL}` + (pc && pc.path && !pc.error ? ` and the project's ${B.PROJECT_CONFIG_NAME}` : '');   // r14847: the project file by its code name, never the folder a person chose
    for (const k of (res.dropped || [])) {
      journalOnce(`drop:${k}`, `${key}: the generated agent-browser config drops \`${k}\` — ${B.EPHEMERAL_DENY[k]}. `
        + `Every other key of ${carriedFrom} is carried across unchanged.`);
      try { telemetry?.event?.('browser-config-key-dropped', k); } catch { }
    }
    if (res.pinRefused) {
      journalOnce(`pin-refused:${res.pinRefused.key}`, `${key}: the profile pin was NOT applied — its fence ${res.pinRefused.key} refuses it`);   // r13013 (3): the fence's KEY alone — its words hold the sites a person configured
      try { telemetry?.event?.('browser-pin-refused', res.pinRefused.key); } catch { }
    }
    // lane browser-resume (§3.9): a conversation whose browser keeps its TABS only (fenced / the setting off / its
    // directory could not be made) is said once per reason — "the logins were not kept" must never be a surprise
    // (the setting turned OFF is the user's own choice — never journalled)
    if (res.kept && !res.kept.dir && res.kept.why && !res.kept.off && !res.remote && res.variant !== B.VARIANTS.NONE) {
      journalOnce(`kept:${res.kept.why}`, `${key}: this conversation's browser keeps its tabs but not its logins after it stops — ${res.kept.why === 'fenced' ? 'its config restricts browsing to allowed domains and the browser CLI refuses a kept profile beside that fence' : res.kept.why}`);
    }
    // THE SOCKET ROOT (r4): said once per root, because a long HOME is
    // permanent while this runs once per create. A refusal is said too — the
    // session's every agent-browser command will fail with the CLI's own
    // sentence, and the journal must say why VibeSpace could not prevent it.
    const sk = res.socket;
    if (sk && sk.needed) {
      const head = `${key}: the agent-browser daemon socket would be ${sk.bytes} bytes under ${sk.root} (${sk.via} decides the root; max ${sk.max}), so every agent-browser command would answer "Session name … is too long"`;
      if (res.socketDir) {
        // r14847 (A): the folder the hub made under the machine's place (B.SOCKET_DIR_BASE, /tmp) is a code name of the hub's own and
        // stays as printed; under the operator's VIBESPACE_BROWSER_SOCKET_BASE (any 0700 folder of this user — it can sit under a home)
        // the line names it by its code name there
        const shownDir = B.socketDirBaseOf(socketDirBase) === B.SOCKET_DIR_BASE ? res.socketDir : `${String(res.socketDir).split('/').pop()} under the operator's VIBESPACE_BROWSER_SOCKET_BASE`;   // its last part: vs-ab-<uid>, the hub's own name
        journalOnce(`socket-dir:${sk.root}`, `${head} — AGENT_BROWSER_SOCKET_DIR=${shownDir} is set for this session (a 0700 directory this user owns; ${sk.dirBytes} bytes)`);
        try { telemetry?.event?.('browser-socket-dir', `${sk.via} ${sk.bytes}`); } catch { }
      } else {
        journalOnce(`socket-dir-refused:${sk.refused}`, `${head}, and the short socket directory could NOT be used — ${sk.refused}. Nothing is set: the CLI will refuse every command in this session with that sentence until the directory is fixed or the home path is shorter.`);
        try { telemetry?.event?.('browser-socket-dir-refused', String(sk.refusedKind || 'unusable')); } catch { }   // r14847 (B): the refusal by its kind
      }
    }
  }

  // ── the one composition ──────────────────────────────────────────────────
  /**
   * THE spawn environment for one session, as `KEY=VALUE` strings.
   *
   *   @param browserKey  from `B.browserKeyFor` — the CONVERSATION's key
   *   @param integrationOn  the session's integration toggle; OFF ⇒ zero pairs
   *   @param remote      this session's CLI runs on another machine
   *   @param pinnedDir   a persistent user-data-dir (P1's pin)
   *   @param cwd         the session's own directory — where the CLI would read
   *                      `./agent-browser.json` from (local only; a remote cwd
   *                      is a path on the OTHER machine and is read there by
   *                      the prelude, never here)
   *   @returns {{pairs, remotePrelude, variant, configPath, profileDir, fallbacks, projectConfig}}
   *            `remotePrelude` is the shell fragment for `buildRemoteExec`'s
   *            `browser` slot ('' for a local session).
   *
   * AWAITED, in the conversation's line (row B-f36a): what it answers names only what stands whole on the disk by then, and it answers by
   * the step's bound. A caller asks again behind it what a person may have changed meanwhile (the pin, the groups, who holds the key).
   * WHERE THE BOUND ENDED IT NAMES NO BROWSER AT ALL (`unanswered`, variant null; r18236): the start goes its way without a browser's name, as one
   * whose isolation is off, and its first browser command composes it (src/server/browser-key.js, `live`) on a disk that answers again.
   */
  async function envFor({ browserKey, integrationOn = true, remote = false, pinnedDir = null, cwd = null, live = false } = {}) {
    const off = { pairs: [], remotePrelude: '', variant: null, configPath: null, profileDir: null, fallbacks: [], socketDir: null };
    if (!integrationOn || !enabled() || !B.isBrowserKey(browserKey)) return off;
    let res;
    try { res = remote ? await resolveVariant(browserKey, { remote }) : await inLine(browserKey, () => resolveVariant(browserKey, { pinnedDir, cwd, live })); }
    catch (e) {
      if (e && e.pastBound) {
        journalOnce('disk-unanswered', `${browserKey}: the disk of VibeSpace's data folder, or of the home folder with ~/${B.USER_CONFIG_REL}, did not answer in time — no browser is named now; this conversation's first browser command prepares its own once the disk answers`);
        try { telemetry?.event?.('browser-env-unanswered', live ? 'late' : 'start'); } catch { }
        return { ...off, unanswered: true };
      }
      // The ladder itself failing is a fallback, not "no browser env" — but the
      // names alone are only safe when the config names no profile, and a
      // resolver that threw could not read it. Fail to `none`, the shape that
      // cannot make a browser stop starting, and say why.
      res = {
        variant: B.VARIANTS.NONE, configPath: null, profileDir: null, socketDir: null,
        fallbacks: [{ from: B.VARIANTS.D, to: B.VARIANTS.NONE, why: `resolver threw (${errWord(e)}) — with the config unread the names alone might point every session at one profile dir, so nothing is emitted (today's shared browser)` }],
      };
    }
    journal(browserKey, res, { remote });
    const pairs = B.browserEnvFor({
      browserKey, enabled: true, variant: res.variant,
      configPath: res.configPath, profileDir: res.profileDir,
      idleMs: setting('browser.idleTimeoutMs', B.DEFAULT_IDLE_TIMEOUT_MS, 0),   // B-50e7: held, nothing known ⇒ 0 (never) — a default idle written into the spawn env would stop this conversation's browser for its life
      socketDir: res.socketDir || null,
    });
    return { pairs, remotePrelude: res.remotePrelude || '', ...res };
  }

  // ── §3.2.5 the pin indirection ───────────────────────────────────────────
  /**
   * Re-point what an ALREADY-SPAWNED session's environment names, so a pin in
   * the middle of a task needs no restart. The environment of a running shell
   * is immutable; the file and the symlink it points AT are not.
   *
   * Variant D: rewrite the per-session config atomically — `profile` present
   * when pinned, absent when not (its absence IS the ephemerality).
   * Variant C: re-point the symlink (symlink-to-temp + rename, the pool's own
   * way; awaited here: `repointLink`).
   *
   * IN THE CONVERSATION'S LINE (row B-f36a): a pin asked while a start of the
   * same conversation still writes waits for that start's whole file, and edits
   * it; a start that comes behind it finds the pin.
   *
   * WHEN IT TAKES EFFECT IS MEASURED (r4), and it is the opposite of what rounds
   * 1–3 inherited from the pool ("never on a browser already running; on the
   * NEXT launch"): on 0.32.0 the pin leaves the running chromium alone until
   * the NEXT COMMAND, and that command RELAUNCHES chromium onto the new
   * directory — the live page is gone (`get url` ⇒ `about:blank`, new pid on
   * the pinned dir; the no-pin control keeps page and pid). The answer says so
   * (`B.PIN_APPLIES_FROM`); P1's route owes a `close` first or a refusal while
   * a browser is live — "whether one is live" is a fact it can look up.
   *
   * AND A PIN IS REFUSED OVER A FENCED CONFIG (r2, §6.3). The generated config
   * carries the session's `allowedDomains` — the user file's since r2, the
   * project file's since r3 — so applying a pin would hand the session a
   * browser that answers every command with the CLI's own refusal. Saying no
   * with the reason is the design's ruling; accepting a flag that will be
   * silently dropped is the anti-pattern it names.
   *
   * THE PIN EDITS THE SESSION'S OWN FILE, IT DOES NOT REBUILD IT (r3). Round 2
   * regenerated the config from `~/.agent-browser/config.json` at pin time,
   * which would have re-derived the fence WITHOUT the project file that was
   * layered in at spawn (a pin route has no reason to know the session's cwd)
   * — silently un-fencing on pin, the finding-① shape through a second door.
   * The file on disk IS the session's effective config, so the pin toggles
   * exactly one key on it, `profile`, and reads the fence off that same file.
   * The variant-C rung is a symlink and never held a config, so it is
   * unchanged.
   */
  async function repointPin(browserKey, pinnedDir) {
    if (!B.isBrowserKey(browserKey)) return { ok: false, why: 'not a browser key' };
    try {
      return await inLine(browserKey, async () => {
        const v = await onDisk((ask) => repointStep(browserKey, pinnedDir, ask), true);
        if (!v.link) return v;
        const configs = await readConfigs(v.link.cwd);
        return onDisk((ask) => repointLinkStep(browserKey, pinnedDir, v.link, configs, ask), true);
      });
    } catch (e) { return { ok: false, why: String(e && e.message), ...(e && e.pastBound ? { pastBound: true } : {}) }; }
  }
  /** its first step: a config edited, or (a link's rung) what the second one needs: `link: { cwd, target, variant }` */
  async function repointStep(browserKey, pinnedDir, ask) {
    await ensureDirs(ask);
    const cfgP = configPathFor(browserKey);
    const linkP = linkPathFor(browserKey);
    // A FILE, not merely a path that exists: the C rung is reached precisely
    // when something non-file is sitting where the config should be, and asking
    // `existsSync` there picks D and then fails writing into a directory.
    const isFile = async (p) => { try { return (await ask(() => fs.promises.stat(p))).isFile(); } catch (e) { past(e); return false; } };
    const isLink = async (p) => { try { return (await ask(() => fs.promises.lstat(p))).isSymbolicLink(); } catch (e) { past(e); return false; } };
    const plan = B.pinResolution({
      variant: await isFile(cfgP) ? B.VARIANTS.D : (await isLink(linkP) ? B.VARIANTS.C : null),
      pinnedDir, ephemeralDir: scratchDirFor(browserKey),
      // lane browser-resume (§3.9): an unpin goes back to the conversation's OWN kept directory (fence-checked below)
      keptDir: keeping() ? scratchDirFor(browserKey) : null,
    });
    if (plan.variant === B.VARIANTS.D) {
      let current;
      try { current = JSON.parse(await ask(() => fs.promises.readFile(cfgP, 'utf8'))); } catch (e) { past(e); return { ok: false, why: `this session's generated config is unreadable: ${e && e.message}` }; }
      if (!current || typeof current !== 'object') return { ok: false, why: 'this session\'s generated config is not an object' };
      const conflict = B.pinFenceConflict({ userConfig: current, pinnedDir });
      if (conflict) return { ok: false, why: conflict.why, conflict: conflict.key, fence: conflict.fence };
      const next = { ...current };
      // lane browser-resume: the kept directory never lands beside the file's own fence (the pinned case was refused above)
      const target = pinnedDir ? plan.configProfile : (B.configFence(current) ? null : plan.configProfile);
      if (target) { if (!pinnedDir) await mkdirPrivateAsync(target, ask); next.profile = target; } else delete next.profile;
      await writeJson(cfgP, next, ask); NAMES_DIR.set(cfgP, B.configNamesProfile(next));
      return { ok: true, variant: plan.variant, appliesFrom: B.PIN_APPLIES_FROM, target: target || null };
    }
    if (plan.variant === B.VARIANTS.C) {
      // The C rung replaces no config, so the CLI still reads BOTH of its own
      // files there, as they stand NOW — and the project one lives in the
      // session's own directory, which this rung recorded beside the link at
      // spawn (r4). Round 3 asked with no directory, so the user file
      // alone, so a PROJECT-level fence was invisible to this check. A
      // missing record is a refusal BY NAME, not a fall-back to the user
      // file: checking half the fence is how the last hole was made.
      const rec = await readCwdSidecar(browserKey, ask);
      if (!rec) {
        return { ok: false, why: `this session spawned on the per-session directory rung, but its own directory was not recorded beside the link (${path.basename(cwdPathFor(browserKey))} is missing or unreadable), so its project-level ${B.PROJECT_CONFIG_NAME} cannot be checked for a fence — refusing rather than risking a browser that answers every command with the CLI's refusal. Start a new session to pin it.` };
      }
      return { link: { cwd: rec.cwd, target: plan.linkTarget, variant: plan.variant } };
    }
    return { ok: false, why: 'this session has no browser indirection — it spawned on rung (N), `none`, on another machine (H), or before this feature' };
  }
  async function repointLinkStep(browserKey, pinnedDir, { target, variant }, configs, ask) {
    const conflict = B.pinFenceConflict({ userConfig: layered(configs).config, pinnedDir });
    if (conflict) return { ok: false, why: conflict.why, conflict: conflict.key, fence: conflict.fence };
    if (target) await mkdirPrivateAsync(target, ask);
    await repointLink(linkPathFor(browserKey), target, ask);
    return { ok: true, variant, appliesFrom: B.PIN_APPLIES_FROM, target };
  }

  /** What the NEXT `agent-browser` command in this session would resolve its
   *  user-data-dir to, read back off the indirection itself. This is the thing
   *  the no-restart test asserts, and it deliberately reads the FILE rather
   *  than any in-memory copy — an in-memory answer would pass with a writer
   *  that never lands. `''` = ephemeral (no `profile` key). Awaited (row B-f36a); a
   *  disk that does not answer by the bound throws ETIMEDOUT: «not read» is no «none». */
  function resolvedProfileDir(browserKey) {   // in the conversation's line: behind the file a start or a pin is writing
    return inLine(browserKey, () => onDisk(async (ask) => {
      try { const c = JSON.parse(await ask(() => fs.promises.readFile(configPathFor(browserKey), 'utf8'))); return typeof c.profile === 'string' ? c.profile : ''; } catch (e) { past(e); }
      try { return await ask(() => fs.promises.readlink(linkPathFor(browserKey))); } catch (e) { past(e); }
      return null;     // no indirection at all (rung N / none / H)
    }, true));
  }

  // ── housekeeping ─────────────────────────────────────────────────────────
  /**
   * Remove the indirection objects and scratch directories of browser keys no
   * live session carries. This is the promise §3.2.2 attaches to variant C —
   * "由 `browserKey` 命名、住在 `data/` 下面、而且会被删除" — and it is the
   * difference between a fallback rung and a second orphan farm.
   *
   * `liveKeys` is a SET the caller derives from its own live sessions, or the
   * function that takes it (the hub's: asked again at every removal). An empty
   * set is a legitimate answer (a fresh boot with nothing restored yet), but a
   * MISSING one is not: pass null and this sweeps nothing and says so, because
   * "I could not enumerate the live sessions" must never be spelled the same
   * way as "there are none".
   *
   * IN STEPS (row B-fc0d). It ran whole in one turn of the hub's loop, 20 s after each start: the listing, a stat of every entry, and the
   * removal of each folder with all that lay in it. Now the listings, the first look at each age and what is IN a folder are the file
   * threads', and every entry has a turn of its own. So the world moves on while it walks, and THE RULES ARE ASKED TWICE: at the first look,
   * of what stood at the pass's start (most entries are spared there), and again AT THE REMOVAL, of what stands in that very turn: who is
   * live, the records, the kept list, the notes, the bindings, the registry, the entry's own age. Nothing runs between that answer and the
   * removal: the entry is renamed aside in that turn and deleted behind it, by the file threads (a start that begins meanwhile makes a fresh one).
   * A config, a link or a sidecar is asked of the live sessions and the records alone; the other facts are a folder's. An entry counts as swept
   * once it is gone; what could not be removed is said, by the disk's own code.
   *
   * AND A START IS AWAITED (row B-f36a): what a start, a pin or a helper's copy is writing is spared while its conversation's line is taken. A
   * config, a link, a sidecar is asked and moved aside IN that line, awaited: no writer of it runs meanwhile. A FOLDER keeps the turn of its own
   * (主开发 r18180 Q1): it holds sign-ins, and an adoption or a kept note comes to it by roads that do not know the line; one rename a turn.
   */
  async function sweep(liveKeys, { graceMs = SWEEP_GRACE_MS } = {}) {
    if (!liveKeys) return { swept: 0, kept: 0, spared: [], skipped: 'no live-session set supplied' };
    const liveOf = typeof liveKeys === 'function' ? liveKeys : () => liveKeys;
    const spared = [], tally = { swept: 0, kept: 0, keptDirs: 0, notedSpared: 0, regSpared: 0, owedSpared: 0 };   // owedSpared (B-574d browser-stores 8/8): sidecars whose write is still owed
    const failed = new Map(), notGone = (e) => { const code = (e && e.code) || 'an error'; if (code !== 'ENOENT') failed.set(code, (failed.get(code) || 0) + 1); };   // what could not be removed, by code
    /** what the rules are asked of, as it stands in this turn (a file's: who is live; a folder's: all of them) → the facts, or { stop } where the records are not known */
    const factsNow = (isDir) => {
      // THE ON-DISK HALF IS NOT OPTIONAL. A session restored at boot may not
      // carry `_browserKey` in memory at the instant this runs, and a meta file
      // exists for exactly as long as a session does (teardown deletes it), so
      // the union is what "live" means. Asking only the in-memory set would make
      // a server restart delete a running session's own indirection — the pin
      // would silently revert and the next launch would land somewhere else.
      const given = liveOf(); if (!given) return { stop: 'the live sessions are not known' };
      const live = new Set([...given].filter(Boolean));
      // r3079 (主开发; lane bl-machines-b's remover route R1): the records ARE READ, or this pass removes NOTHING. A failed listing of
      // session-meta/ answered «no conversation» and a record that did not parse was skipped, so a RUNNING conversation whose key was
      // not in memory yet lost its indirection (the pin reverted, the next launch landed elsewhere) and its own scratch folder. UNKNOWN
      // is never «none»: the pass sweeps nothing (more) and says so; the next pass reads again.
      const metaRead = metaKeysRead();
      if (!metaRead.known) {
        return { stop: metaRead.why };
      }
      for (const k of metaRead.keys) live.add(k);
      if (!isDir) return { live };
      // r3786 (LAW 4): the boot sweep's two other rules — it NEVER removes by age a folder whose note names a conversation (the store's
      // facts; with no live store, any folder holding a note file), and with the BINDINGS UNREAD it removes no key-named folder at all
      let bindingsUnread = false; try { bindingsUnread = bindings.state() === 'unknown'; } catch { bindingsUnread = true; }
      // r3963 (item 6, LAW 4 «a fact on disk»): A STANDING BINDING gives its folder to a conversation — a key-named folder any binding
      // names is never removed by age, in a process with a live store and in one with none (the same read the bindings answer)
      let boundNow = null; if (!bindingsUnread) { try { boundNow = bindings.boundKeys(); } catch { bindingsUnread = true; } }
      const regDirs = registeredDirs();
      // lane browser-resume (§3.9): a KEPT browser's directory outlives its session — the kept store owns it (its end, its
      // size bound). Its config / link / cwd files still go by the rule above (the next spawn rewrites them). An unreadable
      // store spares EVERY key-named directory (fail closed: a login is never deleted because a file could not be read).
      // regIds: each registered directory's identity ONCE a read; an unresolvable one (null) makes every compare unknown ⇒ spared
      return { live, keptSet: keptKeySet(), noted: keptNotedSet(), bindingsUnread, boundNow, regDirs, regIds: regDirs ? regDirs.map((d) => dirIdentity(d)) : null };
    };
    const noteHeld = (dir) => { try { fs.lstatSync(path.join(dir, require('./browser-kept-note.js').NOTE_NAME)); return true; } catch (e) { return !e || e.code !== 'ENOENT'; } };
    const isRegistered = ({ regIds }, p) => { if (!regIds) return true; if (!regIds.length) return false; const id = dirIdentity(p); return id === null || regIds.some((r) => r === null || r === id); };
    /** THE RULES of one entry → the count it is spared under, or null */
    const sparedAs = (f, p, isDir, key, mine = false) => {
      if (f.live.has(key) || (!mine && LINE.taken(FOLDER, key))) return 'kept';   // row B-f36a: …or a start of it is on its way (`mine`: the line is this removal's own)
      if (isDir && (!f.keptSet || f.keptSet.has(key))) return 'keptDirs';
      if (isDir && (f.bindingsUnread || f.noted === null || (f.boundNow && f.boundNow.has(key)) || (f.noted instanceof Set ? f.noted.has(key) : noteHeld(p)))) return 'notedSpared';   // r3786: the store's facts (or, with none, the note's presence)
      if (isDir && isRegistered(f, p)) return 'regSpared'; // verify F1: a registered profile's directory is its logins — never swept
      return null;
    };
    const saysUnread = (why) => { try { log.warn?.(`[browser] the boot sweep removed ${tally.swept ? `nothing more after ${tally.swept} object(s)` : 'NOTHING this pass'}: the conversations' records could not all be read (${why}) — a running conversation's browser could be among them`); } catch { } };
    const sweptAt = Date.now();
    // A create in flight has written its indirection and not yet its meta.
    // Every sweeper in this tree refuses to remove something that young,
    // and this one reports the age it spared rather than shrugging.
    // CLAMPED AT ZERO on purpose: `sweptAt` is `Date.now()` (millisecond truncation)
    // while `mtimeMs` carries sub-millisecond precision, so a file written
    // microseconds ago measures as -1 ms old. Negative is already "younger
    // than the grace", but a negative AGE in a log line is a bug report
    // against whoever reads it (measured: -1 on this box's tmpfs, first run).
    const isYoung = (name, st) => { const ageMs = st ? Math.max(0, sweptAt - st.mtimeMs) : Infinity; if (!(graceMs > 0 && ageMs < graceMs)) return false; spared.push({ name, ageMs: Math.round(ageMs) }); tally.kept++; return true; };
    /** one FILE's removal, in its conversation's line: the rules asked again as they stand, its age, then moved aside → 'aside' | null (spared, or gone) | { stop } */
    const fileAside = async (name, p, key, aside, ask) => {
      const owed = (drop) => { try { const SW = require('../store-writer.js').storeWriter(), is = SW.pending(p); if (!is && drop) SW.forget(p); return is; } catch { return false; /* nothing owed */ } };
      if (name.endsWith('.cwd') && owed(false)) { tally.owedSpared++; return null; }   // asked BEFORE its age is read: a write that lands meanwhile was owed here (the line is ours: none begins)
      let st = null; try { st = await ask(() => fs.promises.lstat(p)); } catch (e) { past(e); return null; }   // gone meanwhile
      const f = factsNow(false); if (f.stop !== undefined) return { stop: f.stop };
      const now = sparedAs(f, p, false, key, true); if (now) { tally[now]++; return null; }
      if (isYoung(name, st)) return null;   // written since the first look: a start that took this key again
      if (name.endsWith('.cwd')) {   // B-574d browser-stores 8/8 (its reads): a sidecar is the store writer's record — one whose write is still OWED is spared (its file's mtime is the old one until the write lands: the grace cannot see it); any other's memory and pending state are dropped before the removal (a late landing never writes it back)
        if (owed(true)) { tally.owedSpared++; return null; }
        CWD_MEMO.delete(p);
      }
      await ask(() => fs.promises.rename(p, aside));
      NAMES_DIR.delete(p);
      return 'aside';
    };
    await registryLanded();
    const first = factsNow(true);
    if (first.stop !== undefined) { saysUnread(first.stop); return { swept: 0, kept: 0, spared: [], skipped: 'the conversations\' records could not all be read', metaUnreadable: true, why: first.stop }; }
    let last = first, looked = 0;
    pass: for (const [dir, isDir] of [[ENV_DIR, false], [PROFILE_DIR, true]]) {
      let names = []; try { names = await fs.promises.readdir(dir); } catch { continue; }
      for (const name of names) {
        const p = path.join(dir, name), left = LEFT_ASIDE.exec(name), cut = !left && !isDir && CUT_SHORT.test(name);
        // what a hub that ended in the middle of a removal left: judged then, moved aside, never emptied (this sweep's, the kept store's); or in the middle of a write (its temp, by its own age: at zero where the file says the same millisecond, as in isYoung)
        if (left || cut) { let from = left ? Number(left[1]) : NaN; if (cut) { try { from = (await fs.promises.lstat(p)).mtimeMs; } catch { /* gone */ } } if (Math.max(0, sweptAt - from) >= graceMs) { try { await fs.promises.rm(p, { recursive: true, force: true }); tally.swept++; } catch (e) { notGone(e); } } continue; }
        // `.cwd` is the C rung's sidecar (r4) — swept with its link, or it is
        // one more thing under data/ that nothing owns.
        // A child's config (`<key>.<n>.json`, rung D's sub-agent) is OWNED by its
        // parent key: it lives exactly as long as the parent session does.
        const key = B.parentKeyOf(isDir ? name : name.replace(/\.(json|profile|cwd)$/, ''));
        if (!B.isBrowserKey(key)) continue;
        const early = sparedAs(first, p, isDir, key);
        if (early) { tally[early]++; if (++looked % 100 === 0) await aTurn(); continue; }
        let st = null; try { st = await fs.promises.lstat(p); } catch { }
        if (isYoung(name, st)) continue;
        const aside = `${p}.removing-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
        if (!isDir) {
          let how = null; try { how = await inLine(key, () => onDisk((ask) => fileAside(name, p, key, aside, ask))); } catch (e) { notGone(e); continue; }
          if (how && how.stop !== undefined) { saysUnread(how.stop); last = { ...last, stopped: how.stop }; break pass; }
          if (how !== 'aside') continue;
        } else {
          // ── THE REMOVAL'S OWN TURN: from here to the folder's rename nothing else runs
          const f = factsNow(true);
          if (f.stop !== undefined) { saysUnread(f.stop); last = { ...last, stopped: f.stop }; break pass; }
          last = f;
          const now = sparedAs(f, p, true, key); if (now) { tally[now]++; continue; }
          try { st = fs.lstatSync(p); } catch { continue; }   // gone meanwhile
          if (isYoung(name, st)) continue;   // written since the first look: a start that took this key again
          try { fs.renameSync(p, aside); } catch (e) { notGone(e); continue; }
        }
        try { await fs.promises.rm(aside, { recursive: true, force: true }); tally.swept++; } catch (e) { notGone(e); }   // what is left of it goes at a later start
      }
    }
    const { swept, kept, keptDirs, notedSpared, regSpared, owedSpared } = tally, { keptSet, noted, bindingsUnread, regDirs } = last;
    if (failed.size) { try { log.warn?.(`[browser] ${[...failed.values()].reduce((a, b) => a + b, 0)} orphaned browser env object(s) could not be removed (${[...failed].map(([code, times]) => (times > 1 ? `${code} ${times} times` : code)).join(', ')}) — tried again at a later start`); } catch { } }
    if (swept || spared.length || owedSpared) {
      try { log.log?.(`[browser] swept ${swept} orphaned browser env object(s); ${kept} live${notedSpared ? `; ${notedSpared} key-named folder(s) spared (${bindingsUnread ? 'the bindings could not be read' : noted === null ? 'the kept folders\' notes are not read to their end yet' : 'a note in the folder names its conversation'})` : ''}${keptDirs ? `; ${keptDirs} kept browser director${keptDirs === 1 ? 'y' : 'ies'} left to the kept store${keptSet ? '' : ' (its file could not be read — every key-named directory was spared)'}` : ''}${regSpared ? `; ${regSpared} director${regSpared === 1 ? 'y' : 'ies'} a named profile registered in place spared${regDirs ? '' : ' (the profile registry could not be read, or a write of it was still owed — a key-named directory is spared then)'}` : ''}${spared.length ? `; spared ${spared.length} younger than ${graceMs}ms (a create may still be in flight)` : ''}${owedSpared ? `; ${owedSpared} sidecar(s) spared: written by this process, not landed yet` : ''}`); } catch { }
    }
    return { swept, kept, spared, owedSpared, notRemoved: Object.fromEntries(failed), sweptAt, graceMs, keptDirs, keptUnreadable: !keptSet, registeredDirs: regSpared, registryUnreadable: !regDirs, notedSpared, bindingsUnread, notesUnknown: noted === null, ...(last.stopped !== undefined ? { metaUnreadable: true, why: last.stopped } : {}) };
  }

  /**
   * A sub-agent's OWN generated config on rung D (2026-09-21): the parent's
   * `<key>.json` with `profile` deleted and everything else (the fence, the
   * user's own values, `headed`) kept — written beside it as `<key>.<n>.json`,
   * PROVED readable and profile-less before its path is answered (the same
   * read-back rule as the parent's: a config the CLI cannot read is an exit 1).
   * `namesProfile` reports whether the PARENT's config names a directory, so
   * the PURE `childEnvFor` can choose between inherit and unset when this
   * write fails (where the parent's file was not read: what this process wrote
   * there last, `NAMES_DIR`; nothing remembered, a hub started again since: it is taken to name one, r18236, for a rung D
   * config names the kept folder as a rule). Swept with the parent (`sweep` owns child files by their
   * parent key). In the PARENT's line (row B-f36a): never a copy of a file a start or a pin is about to change.
   */
  async function childConfigFor(childKey) {
    if (!B.isChildKey(childKey)) return { path: null, namesProfile: null, why: 'not a child key' };
    try { return await inLine(childKey, () => onDisk((ask) => childConfigStep(childKey, ask), true)); }
    catch (e) { return { path: null, namesProfile: namedLast(configPathFor(B.parentKeyOf(childKey))), why: `child config unusable: ${e && e.message}` }; }
  }
  const namedLast = (p) => (NAMES_DIR.has(p) ? NAMES_DIR.get(p) : true);
  async function childConfigStep(childKey, ask) {
    const parentPath = configPathFor(B.parentKeyOf(childKey));
    let cfg;
    try { cfg = JSON.parse(await ask(() => fs.promises.readFile(parentPath, 'utf8'))); } catch (e) { return { path: null, namesProfile: namedLast(parentPath), why: `the parent's generated config is unreadable: ${e && e.message}` }; }
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return { path: null, namesProfile: namedLast(parentPath), why: 'the parent\'s generated config is not an object' };
    const namesProfile = B.configNamesProfile(cfg);
    const out = { ...cfg };
    delete out.profile;
    out.args = B.launchTail(out.args, childKey, { hub: hubIdNow() }); // row B-456e U3: + the hub's switch beside it (the pair) · lane H verify r4: the child's browser carries ITS OWN launch mark, never the parent's — B-1789: its launch tail (a parent's file written before the quiet switches still gives its helper a quiet Chrome)
    try {
      await ensureDirs(ask);
      const p = configPathFor(childKey);
      const back = await writeReadBack(p, out, ask);   // 7/8: read back, or written again once
      { const KW = require('./browser-keeper.js'); KW.keepWebmcpAt(p, KW.webmcpMerge(KW.webmcpNamedBy({ configs: [out] }), KW.webmcpVerdictAt(parentPath))); }   // row B-4112: a helper's copy keeps its parent's verdict + its own
      if (B.configNamesProfile(back)) throw new Error('read-back names a profile');
      return { path: p, namesProfile, why: null };
    } catch (e) { return { path: null, namesProfile, why: `child config unusable: ${e && e.message}` }; }
  }

  /** Every browser key a session-meta file on disk still names. A meta file
   *  lives exactly as long as its session does, which makes this the durable
   *  half of "live" — see the note in `sweep`. */
  /**
   * identity verify r4 (2026-09-28): does anything on THIS side name the conversation key `bk` (its parent key)? The
   * durable bindings (every conversation → key row, pruned past MAX_BINDINGS — a pruned row's key is exactly the one a
   * fresh mint must still avoid, which the meta join below covers while the meta exists), any entry of the env
   * directory named by the key (`<key>.json` / `.profile` / `.cwd`), the scratch profile
   * directory, and every session-meta file naming it. Asked by the fresh-key rule at every mint; unreadable ⇒ named.
   * Its five looks are awaited (row B-f36a), after the memory's own answers; a disk that does not answer by the bound throws (the mint says so and
   * goes on unchecked, as for any check that failed to read: sixty-four tries of twenty seconds are no answer).
   */
  async function keyNamed(bk, { live = false } = {}) {
    const K = B.parentKeyOf(String(bk || ''));
    if (!B.isBrowserKey(K)) return false;
    try { if (bindings.keys().has(K)) return true; } catch { return true; }
    try { if (liveKeysFromMeta().has(K)) return true; } catch { return true; }
    // lane browser-resume (§3.9): a KEPT browser (a tabs-only one has no directory to lstat) is its conversation's —
    // a fresh key never lands on it. r3023 (the kept-store cut's round, the coordinator's ruling): the kept rule names a key
    // only when the store READS and names it — an UNKNOWN store names nothing HERE (it used to name every candidate: a store
    // that could not be read made every mint exhaust its 64 tries, each a walk of every conversation's meta, on the loop). A
    // kept browser WITH a folder is still named by the folder's lstat above; only a tabs-only kept entry could meet a fresh
    // key, at one in 2^32. The SWEEP's rule does not change: an unknown store spares every key-named folder.
    const ks = keptKeySet(); if (ks && ks.has(K)) return true;
    // by NAME, never by a listing (row B-fc0d): the whole folder was listed on the hub's loop at every new conversation. A helper's own file alone names
    // nobody: it is written anew at each helper's start, and a helper that still counts stands in the keeper's registry, which the rule asks beside this
    return onDisk(async (ask) => {
      for (const p of [path.join(ENV_DIR, K), configPathFor(K), linkPathFor(K), cwdPathFor(K), scratchDirFor(K)]) { try { await ask(() => fs.promises.lstat(p)); return true; } catch (e) { past(e); if (!e || e.code !== 'ENOENT') return true; } }
      return false;
    }, live);
  }
  /** the conversations' records, asked as ONE INDEX (src/server/session-records.js, 主开发 r15710): in the hub from the record door's memory
   *  (no call on session-meta/ on the loop), in a process with no such door the folder itself */
  const records = () => require('./session-records.js').recordsOf(path.join(dataDir, 'session-meta'));
  /** r3079: the conversations' records AS READ → `{ keys, known, why }`. `known: false` while the records are still being read after the
   *  start, when the listing of session-meta/ failed (anything but «no such folder»: a data folder with no conversation yet) or a record
   *  could not be read or parsed (a record removed between the listing and its read is a conversation that ended — known). The boot sweep
   *  removes nothing on an unknown read; the mint's fresh-key rule keeps reading only the keys it found (an unknown list names nothing
   *  there, as before — a start of a conversation waits for the records first: startKeyOrder). */
  function metaKeysRead() {
    const r = records().read();
    return { keys: new Set(r.rows.filter((x) => B.isBrowserKey(x.browserKey)).map((x) => String(x.browserKey))), known: r.known, why: r.why };
  }
  function liveKeysFromMeta() { return metaKeysRead().keys; }

  // ── §3.2.1 recovering the key a CONVERSATION already had ─────────────────
  /**
   * A conversation owns many webui session keys over its life (`ws-create`
   * mints `sess-<seq>-<ms>` inside the same `create` case that handles resume),
   * so the browser key has to be recovered from the conversation, not from the
   * webui id. The join is the records' index (src/server/session-records.js):
   * a record's conversation id, its webui key and its moment (both derived
   * from the FILE NAME, so they survive any field going missing) and the
   * conversation its browser key may answer for.
   *
   * Newest first, because a conversation's most recent carrier is the one whose
   * browser is still around. A key that was minted but never written (a create
   * that died before `writeSessionMeta`) simply is not there, and the ladder
   * then calls this a `resume-unknown` out loud instead of silently minting.
   */
  /**
   * r3961 (hold 3 (a), THE START's ORDER AT A CREATE — the door ws-create asks): the kept folders' reconcile in flight (the start's, a
   * lift's, or one asked again after an unknown) ended, or its bound is over; THEN a resume's prior key is asked (its binding may have
   * been made again from its folder's note meanwhile) → { prior, code } — `code` (kept_reconcile_unfinished) when the wait ended unknown:
   * the create tells by name if it mints
   * 主开发 r15710: the conversations' RECORDS are waited for beside it (their fill after the start, its own bound — both waits at once). Past
   * it, a resume whose key no store names while a record not read yet may be ITS record is «not known», never «it had none»: its new browser
   * is NOT KEPT (kept_records_unfinished). r15944: once the reading has ENDED and a record still does not read, the new browser is KEPT, as
   * it always was, and told (`kept`, record_unread) — never «not kept» in every life of the hub. r15980: said only after ONE MORE LOOK, in
   * the same wait, at what the storage refused (the list: `ready`; a record: `look`). `what`, for the journal, names the store
   */
  async function startKeyOrder({ resumeId = '' } = {}) {
    let code = null, what = null, kept = false;
    const from = performance.now(), id = String(resumeId || ''), recordsRead = Promise.resolve(records().ready(from)).catch(() => null);
    if (typeof keptReady === 'function') { try { const r = await keptReady(); if (r && r.done === false) code = r.code || 'kept_reconcile_unfinished'; } catch { code = 'kept_reconcile_unfinished'; } }
    const read = await recordsRead;
    let prior = id ? priorKeyFor(id) : '';
    const went = !code && id && !prior ? wentAlong(id) : null;
    if (went) ({ code, what, done: kept } = went);
    else if (!code && id && !prior) {
      let o = recordOrder(id, { ended: !!(read && read.ended) });
      if (o.code && o.done) { const look = await records().look(from); prior = priorKeyFor(id); o = prior ? { done: true } : recordOrder(id, { ended: look.ended }); }
      if (o.code) { code = o.code; what = o.what; kept = o.done; }
    }
    return { prior, code, what, kept };
  }
  /** row B-8656: has the browser of this conversation gone along with one begun in its window (a clear), and has it none since → what the start of its new one is told (as `recordOrder` says it), or null */
  function wentAlong(conversationId) {
    let gone = false; try { gone = bindings.gaveAway(String(conversationId || '')); } catch { /* not read: nothing is known of it */ }
    return gone ? { done: true, code: 'browser_went_along', what: 'the one it had went along with the conversation begun in its window' } : null;
  }
  /** …and what a person had picked for it stays its own (主开发 r18415): its next key gets that as a fork's gets its parent's → the name a start gives the keeper where a fork names its parent's key, or ''.
   *  So it is while that browser still waits in the window for the first word to the next one, and only is about to go (主开发 r18454) */
  function leftRef(conversationId) {
    const id = String(conversationId || ''), waits = id ? require('./browser-goes-on.js').current().leaving(id) : null; if (!id || (!waits && priorKeyFor(id))) return '';
    try { return waits || bindings.leftPick(id) ? GO.leftRef(id) : ''; } catch { return ''; /* not read: nothing is known of it */ }
  }
  /** may the record of this conversation (which no store names) be one that was not read? → { done: true }: no
   *  · { done: false, waiting, code, what }: one NOT READ YET may (`waiting`: a look is out inside its bound — a door that cannot wait asks
   *    again in a moment): what is handed now is not kept
   *  · { done: true, code, what }: a record that does not read, or a folder that does not list, may, asked once more: the door goes on as it
   *    always did there, and says so
   *  `ended` = what the asker's own wait saw (left out: only whether, as it stands now) · `late` = a door that cannot wait: the index says */
  function recordOrder(conversationId, { ended = null, late = false } = {}) {
    const id = String(conversationId || ''), R = records(), r = id ? R.read() : null;
    if (!r || !r.couldName(id)) return { done: true };
    const now = late ? R.late(id) : { ended: ended === null ? !r.filling : ended, waiting: false };
    if (!now.ended) return { done: false, waiting: now.waiting, code: 'kept_records_unfinished', what: 'the conversations\' records' };
    return { done: true, code: 'record_unread', what: r.why };
  }
  function priorKeyFor(conversationId) {
    if (!conversationId) return '';
    // RUNG 1 (r5): the durable binding. The meta files below are UNLINKED by
    // the kill and pty-exit paths, so for the product's own Terminate → Resume
    // this is the only rung that can answer (measured: 0 meta files name the
    // conversation after a ws kill).
    const bound = bindings.lookup(String(conversationId));
    if (bound) return bound;
    // RUNG 2: the meta join — a store that predates the binding file, or a
    // live session whose binding write failed and was journalled.
    // r7: the same rule rung 1 was written under (`bindableId`) — a record that
    // may not BIND this conversation (a live fork still naming its parent, an
    // implicit fork naming an id its key was not decided for) may not answer
    // for it here either.
    const id = String(conversationId);
    const gave = new Set(bindings.spansOf(id).filter((x) => x.until !== null).map((x) => x.key));   // row B-8656: a browser that went along with the conversation begun in its window is that one's, whatever an older record of this one says
    const mine = records().read().rows.filter((r) => r.key && r.conversationId === id && r.bindableId === id && B.isBrowserKey(r.browserKey) && !gave.has(r.browserKey));
    return mine.length ? String(mine.sort((a, b) => (b.at || 0) - (a.at || 0))[0].browserKey) : '';
  }

  return {
    envFor, checkFloor, floorState, repointPin, resolvedProfileDir, sweep, recordsRead: () => records().whole() /* r15710: the fill's end — the boot sweep waits for it */, priorKeyFor, startKeyOrder /* r3961 */, recordOrder, wentAlong, leftRef, liveKeysFromMeta, keyNamed, bindings, childConfigFor,
    // lane browser-resume (§3.9): is keeping on, and the keys the kept store names (the routes' adopt + the suites)
    keepOn: () => keeping(), keptKeys: () => keptKeySet(),
    // B-f7ab: the late key (src/server/browser-key.js) names WHY `envFor` gave nothing — this switch off, before it asks
    isolationOn: () => enabled(),
    // lane browser-resource-care: the daemon's TMPDIR (made 0700 on first ask; null when it cannot be made — the CLI keeps its own)
    tmpDir: () => { if (tmpMade) return tmpMade; try { mkdirPrivate(ENV_DIR); } catch { } const d = makeBrowserTmpDir({ dataDir, log }); if (d) tmpMade = d; return d; }, // lane browser-tmpdir-socket-length: TMP_DIR only while Chrome's socket fits
    // paths, so the suite asserts the real ones rather than its own guess
    ENV_DIR, PROFILE_DIR, TMP_DIR, configPathFor, linkPathFor, cwdPathFor, scratchDirFor, ensureSocketDir,
    // B-574d browser-stores 8/8: a suite's read of a C rung's sidecar after an act (its owed write landed: the writer's bounded flush), and its
    // stand-in for a sidecar never written (a pre-r4 spawn: the memory and the owed write dropped, the suite removes the file)
    _cwdLanded: (key) => { try { const f = cwdPathFor(key), W = require('../store-writer.js').storeWriter(); if (!W.pending(f)) return true; const r = W.flushSync([f]); return !r.deferred && !(r.left || []).some((x) => x.file === f); } catch { return false; } },
    _cwdDrop: (key) => { const f = cwdPathFor(key); CWD_MEMO.delete(f); try { require('../store-writer.js').storeWriter().forget(f); } catch { /* nothing owed */ } },
    // takeover r2: the base the remote prelude's short socket dir is built on — `/resolve` names it to a
    // rung-H CLI, which keeps a shell AGENT_BROWSER_SOCKET_DIR only when it is `<base>/vs-ab-<its uid>`
    socketDirBase: B.socketDirBaseOf(remoteSocketDirBase || socketDirBase),   // r9983 (g): read by the host rung (routes/browser.js hostSocketBase) — the remote base
    _facts: bf,
  };
}

module.exports = { create, writeJsonAtomic, mkdirPrivate, SWEEP_GRACE_MS, FILE_MODE, DIR_MODE, PROFILE_REGISTRY_FILE };
