'use strict';
// PLUGIN INSTALL SOURCES (Plugin Ph4, 2.369.30 — docs/design-harness-plugins.md
// §3.2 "打包/分发/版本", docs/plugins.md). Four ways a plugin package reaches
// data/plugins/<id>/, ONE staging pipeline:
//   path            copy a local directory holding vibespace-plugin.json
//   git             one ref fetched at depth 1 (60 s and a bound in bytes, https/ssh forms only — no shell)
//   zip             a `.vsp` (= zip) upload, extracted with the system `unzip`
//                   (the same tool src/routes/files.js archive ops use), Zip-Slip-proof
//   github-release  owner/repo[@tag] → the release's *.vsp asset via the public
//                   GitHub API (no token) → the zip path
// Every source lands in <rootDir>/data/plugins-staging/<random>/ (same
// filesystem as data/plugins so the final step is a rename), the manifest is
// validated THERE (host version, capability paths against the forbidden roots),
// symlinks anywhere in the package are refused (a symlink to / plus a file
// under it is the classic Zip-Slip-by-link), and only then does the package
// move into place. A previous copy of the same id is MOVED to the trash, never
// deleted — same for uninstall: data/plugins-trash/<id>-<ts>/{plugin,state}.
// ORCH tier. Pure staging helpers are exported for the test suite.
// 2.369.43: the walk + the copy are ASYNC (an owner-supplied path must never
// block the event loop), auditTree also returns a package contentHash (the
// loader's "is this the same package?" test for reinstall consent), and the
// uploaded temp file is removed on EVERY exit path (the source whitelist used
// to throw above the try/finally).
// lane engine-distribution (P4 of the custom browser kernel, design-custom-browser-plugin §5.1): a PRIVATE git repository.
// The credential is ONE integration row (`plugin-git`: host + an https token or an ssh deploy key, kept by the integration
// store — sealed, the vault's key), resolved HERE at install time and handed to git ONLY through files: https ⇒ GIT_ASKPASS
// names a 0700 script that cats a 0600 token file; ssh ⇒ GIT_SSH_COMMAND names a 0600 key file. Both live in a 0700 folder
// inside the stage and are SHREDDED (overwritten, then unlinked) on every way out — never argv, never a URL with the token
// (the git-source grammar refuses `user@` in an https URL anyway), never an env value: every git child is serviceEnv + named git switches (§94 FIXED
// row), `-c credential.helper=` so no configured helper stores it; round 2: GIT_CONFIG_GLOBAL=/dev/null beside
// GIT_CONFIG_NOSYSTEM=1 — the hub user's HOME git config (a url.insteadOf would send the clone, and the askpass's token, to
// another host than the one the credential is bound to) is never read by a plugin's git child; a throw while the files are
// written shreds the ones already there. The clone fetches ONE ref at depth 1 (a tag, a branch or
// a full sha — the trust anchor of a fleet install is the sha) and records `{ref, sha}`; every failure is a NAMED code
// (GIT_CODES) that reaches the owner (the Plugins panel; a boot install's For-you notice).
// THE HOST-KEY PIN (lane lg-remote-hardening, B-7f0b — design q-042 D6, merged B-4ff5): a pod has no known_hosts, so an ssh
// clone that trusts the first key it sees (accept-new) is a man-in-the-middle window at the first credential-bearing clone of
// every fresh hub. The row's optional `knownHosts` closes it: its keys FOR THIS HOST (pinnedHostsText) are written as a 0600
// known_hosts in the same shredded folder, ssh runs with StrictHostKeyChecking=yes over that file alone (no HOME, no /etc
// file), and another key is refused by name: plugin_git_hostkey. Without it the ssh road is what it was.
const fs = require('fs');
const { safeFetch } = require('../safe-fetch');
const fsp = require('fs/promises');
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { validateManifest } = require('../plugin-manifest');
const { SafeFs } = require('../safe-fs.js');   // a folder moved across disks is copied by the file pool's worker (moveDir)
const { serviceEnv } = require('../agent-env.js');
const { childStarter } = require('./child-starter.js');
const { shredFile } = require('../secret-file.js');
const { readExact } = require('../read-exact.js');   // THE counted reader (test-positional-read-census)
const IR = require('../integration-registry.js'); // PURE: the credential's `why` in words (a locked vault, none set)
const EK = require('../engine-kernel.js'); // PURE: THE ONE git-source grammar (gitSourceVerdict / gitRepoOf) — the kernel's credential verdict reads the same
const N = require('../plugin-news.js'); // PURE: which release or tag an Update takes, which file of a release
const SKF = require('../ssh-key-format.js'); // PURE: the known_hosts lines of the pin (lane lg-remote-hardening)

const MANIFEST = 'vibespace-plugin.json';
const MOVING = 'moving';                      // in a trash copy: this one was taken from its place, and no other stands there yet
const MAX_ZIP_BYTES = 50 * 1024 * 1024;       // upload / release asset cap
const MAX_PACKAGE_BYTES = 200 * 1024 * 1024;  // unpacked cap (path/git/zip)
const MAX_PACKAGE_FILES = 20000;
const MAX_MANIFEST_BYTES = 1024 * 1024;
const TITLES_DEPTH = 60;                      // the history read for a plugin that keeps no notes: its commits' titles
const MAX_PACKAGE_DEPTH = 32;                 // a bounded walk (symlinks are refused, but depth is still capped)
const GIT_TIMEOUT_MS = 60000;
const TITLES_BYTES = 16 * 1024 * 1024;        // …and what that history may weigh (a host may send the files with it all the same)
const MEASURE_MS = 1000;                      // a git child's folder is measured this often while it writes
const SAID_MAX = 8 * 1024 * 1024;             // what a program may say
const MAX_VERSION_LENGTH = 100;
const isEngine = (m) => !!(m && m.contributes && m.contributes.browserEngine), kernelSays = (text) => { if (!text) return null; try { return JSON.parse(text); } catch { return {}; } };
const GH_SPEC_RE = /^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)(?:@([A-Za-z0-9._\/+@-]{1,200}))?$/;   // (a tag may be «kit@0.2.0» or «v1.0.0+b1»: the record of an install names it)
/** lane engine-distribution: a git ref — a tag, a branch or a full sha (no leading `-`, no `..`, no `@{`); the ONE grammar, src/plugin-news.js */
const GIT_REF_RE = N.REF_OK;
const GIT_SHA_RE = /^[0-9a-f]{40}$/;
/** The ONE integration row a private repository's credential is kept in (src/integration-registry.js). */
const GIT_CREDENTIAL_ROW = 'plugin-git';
/** Every named refusal of a git install (the route answers `{error, code}`; the panel and the boot notice say them). */
const GIT_CODES = Object.freeze(['plugin_git_spec', 'plugin_git_auth', 'plugin_git_ref_missing', 'plugin_git_timeout', 'plugin_git_credential', 'plugin_git_failed', 'plugin_tree_rejected', 'plugin_git_hostkey', 'plugin_too_large', 'plugin_git_sent_on']);
const codedErr = (status, code, msg) => Object.assign(httpErr(status, msg), { code, payload: { code } });

/** a refusal that is about the package itself: read again, the same one is refused again, so a look remembers it (row B-44c1) */
const unfit = (status, msg) => Object.assign(codedErr(status, status === 413 ? 'plugin_too_large' : 'plugin_tree_rejected', msg), { unfit: true });
const sizeOf = (b) => (b >= 1048576 ? `${Math.round(b / 1048576)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** GIT AND UNZIP RIDE THE HUB'S STARTER (src/server/child-starter.js; row B-44c1, 主开发 r18703): the look for a new version runs by itself each day, and a
 *  program started from here forks the whole hub and holds everybody. `env` = the child's whole env → the starter's answer */
const runProgram = (cmd, args, { env, timeout, ...more }) => childStarter().run(cmd, args, { wholeEnv: true, env, timeoutMs: timeout, maxBuffer: SAID_MAX, capture: true, ...more });
const ended = (r) => !!r && r.code === 0 && !r.unknown && !r.timedOut && !r.overflow;
/** why it did not end well, where it said nothing itself */
const endWords = (cmd, r) => (!r || r.unknown ? `VibeSpace's helper that starts programs gave no answer about ${cmd}` : r.timedOut ? `${cmd} did not finish in time` : r.overflow ? `${cmd} said more than ${sizeOf(SAID_MAX)}` : r.error ? `${cmd} could not be started (${r.error})` : `${cmd} ended with ${r.signal || `code ${r.code}`}`);
/** unzip. `own` = what it refused is the archive itself, by its exit code (never a full disk, 50, nor memory, 4 to 7) */
const ARCHIVE_FAULTS = [2, 3, 9, 11, 51, 81, 82];
async function run(cmd, args, { timeout = 30000 } = {}) {
  const r = await runProgram(cmd, args, { env: serviceEnv(process.env), timeout }); if (ended(r)) return r;
  throw Object.assign(new Error((String((r && r.stderr) || '').trim() || endWords(cmd, r)).split('\n')[0].slice(0, 300)), { code: r ? r.code : null, own: !!r && !r.timedOut && ARCHIVE_FAULTS.includes(r.code) });
}

/** what a folder holds, in bytes, counted no further than past `most`: each file by its own size, rounded up to 4 KiB (many small ones fill a disk too), never by
 *  the blocks the disk names: XFS tells a file that is still written at up to three times its size. A file that goes meanwhile is nothing */
async function bytesIn(dir, most) {
  let n = 0;
  const walk = async (d) => {
    for (const e of await fsp.readdir(d, { withFileTypes: true }).catch(() => [])) {
      if (n > most) return;
      const p = path.join(d, e.name); if (e.isDirectory()) await walk(p); else n += await fsp.lstat(p).then((st) => Math.ceil(Math.max(st.size, 1) / 4096) * 4096, () => 0);
    }
  };
  await walk(dir); return n;
}
/** WHAT A GIT CHILD MAY WRITE (row B-44c1: the look fetches with nobody there, onto the disk where every store lies, and git knows no such bound): `dir` is measured
 *  while `act` runs, and once when it has ended; past `most` bytes it is ended there and then, by a name of its own. `act` gets the signal that ends it */
async function within(dir, { most, everyMs = MEASURE_MS, cap = most }, act) {
  const end = new AbortController(); let over = false, done = false, timer = null;
  const look = async () => { const n = await bytesIn(dir, most); if (done) return; if (n > most) { over = true; end.abort(); } else timer = setTimeout(look, everyMs); };
  timer = setTimeout(look, everyMs);
  const r = await act(end.signal).then((v) => ({ v }), (e) => ({ e })); done = true; clearTimeout(timer);
  if (over || (await bytesIn(dir, most)) > most) throw unfit(413, `git: the package is larger than ${sizeOf(cap)}, the most a plugin may hold — nothing of it was kept`);
  if (r.e) throw r.e; return r.v;
}

const httpErr = (status, msg) => Object.assign(new Error(msg), { status });

/** Walk a directory tree: refuse symlinks, count files/bytes, cap both, and
 *  (opt-in) fingerprint the CONTENT — sha256 over `relpath\0size\0filehash` in
 *  sorted order. That fingerprint is the installer's answer to "is this the
 *  same package?", which is what lets the loader decide whether an existing
 *  plugin's consent may survive a reinstall.
 *  ASYNC BY LAW (2.369.43): this walks an OWNER-SUPPLIED path — the old sync
 *  walk + sync ≤200 MB copy blocked the whole instance's event loop (the "never
 *  block the event loop" law; three past outages came from exactly this). Depth
 *  is bounded too: symlinks are refused, but a pathological tree must not
 *  recurse without a limit. */
async function auditTree(root, { maxFiles = MAX_PACKAGE_FILES, maxBytes = MAX_PACKAGE_BYTES, maxDepth = MAX_PACKAGE_DEPTH, hash = true } = {}) {
  let files = 0, bytes = 0;
  const entries = [];
  const walk = async (dir, depth) => {
    if (depth > maxDepth) throw unfit(400, `package nests deeper than ${maxDepth} directories`);
    for (const d of await fsp.readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      if (d.isSymbolicLink()) throw unfit(400, `package contains a symlink (${path.relative(root, p)}) — symlinks are refused in plugin packages`);
      if (d.isDirectory()) { await walk(p, depth + 1); continue; }
      if (!d.isFile()) throw unfit(400, `package contains a non-regular file (${path.relative(root, p)})`);
      const st = await fsp.stat(p);
      files++; bytes += st.size;
      if (files > maxFiles) throw unfit(413, `package has more than ${maxFiles} files`);
      if (bytes > maxBytes) throw unfit(413, `package is larger than ${sizeOf(maxBytes)}`);
      entries.push({ rel: path.relative(root, p), size: st.size, abs: p });
    }
  };
  await walk(root, 0);
  let contentHash = null;
  if (hash) {
    const h = crypto.createHash('sha256');
    for (const e of entries.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0))) h.update(`${e.rel}\0${e.size}\0${await hashFile(e.abs)}\n`);
    contentHash = h.digest('hex');
  }
  return { files, bytes, contentHash };
}

/** sha256 of one file, STREAMED (a 200 MB readFile would spike memory). */
function hashFile(p) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const s = fs.createReadStream(p);
    s.on('error', reject);
    s.on('data', (c) => h.update(c));
    s.on('end', () => resolve(h.digest('hex')));
  });
}

/** Does it stand? — existsSync's answer, off the loop (B-574d: every look and every write of a stage, a move and the trash). */
const stands = (p) => fsp.stat(p).then(() => true, (e) => { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return false; throw e; });   // a disk or a file table in trouble is no answer: whoever asked fails by it, and moves nothing on it
/** …of a file that a package must have: only «there is none» is the package's fault */
const holds = stands;

/** The directory inside `stage` that holds the manifest: the root, or a single
 *  top-level folder (GitHub zips / cp of a folder wrap the package once). */
async function findPackageRoot(stage) {
  if (await holds(path.join(stage, MANIFEST))) return stage;
  const entries = (await fsp.readdir(stage, { withFileTypes: true })).filter((d) => !d.name.startsWith('.') && d.name !== '__MACOSX');
  if (entries.length === 1 && entries[0].isDirectory() && await holds(path.join(stage, entries[0].name, MANIFEST))) return path.join(stage, entries[0].name);
  throw unfit(400, `no ${MANIFEST} at the package root`);
}

function expandTilde(p) { return p === '~' || p.startsWith('~/') ? path.join(os.homedir(), p.slice(1)) : p; }

// ── staging per source (each returns the directory holding the manifest) ──
async function stageFromPath(value, stage) {
  const src = path.resolve(expandTilde(String(value || '').trim()));
  if (!src || src === '/') throw httpErr(400, 'path: give the directory that holds vibespace-plugin.json');
  let st; try { st = await fsp.stat(src); } catch { throw httpErr(400, `path: ${src} does not exist`); }
  if (!st.isDirectory()) throw httpErr(400, `path: ${src} is not a directory`);
  if (!(await stands(path.join(src, MANIFEST)))) throw httpErr(400, `path: ${src} has no ${MANIFEST}`);
  await auditTree(src, { hash: false }); // refuse symlinks + size before copying anything (the STAGED copy is what gets fingerprinted)
  const dest = path.join(stage, 'pkg');
  await fsp.cp(src, dest, { recursive: true, verbatimSymlinks: true, filter: (p) => path.basename(p) !== '.git' });
  return dest;
}

/** The host a git URL names (`host` or `host:port`, lower case, the default port dropped) — what a credential is bound to.
 *  Lane kernel-asset-credential round 2: read by THE ONE git-source grammar (PURE EK.gitRepoOf), the one the kernel's
 *  credential verdict reads — a repository that installs is a repository that verdict knows. Round 3: the same PARSED RECORD
 *  gitSpecOf reads (EK.gitSourceVerdict), so the two cannot disagree on a value. */
function gitHostOf(url) {
  const r = EK.gitSourceVerdict(url);
  return r.ok ? r.host : null;
}
/** A git URL + ref, judged before any child runs: `value` may carry `#<ref>` (the older form) — `ref` names it otherwise.
 *  Round 3: the URL git is handed is the PARSED RECORD's `url` (the value trimmed, `#ref` cut off — the string the grammar
 *  judged, never a slice of the caller's own); a space or a control character anywhere in the value, before or after `#`, is
 *  refused like every other shape: plugin_git_spec, with the grammar's reason. */
function gitSpecOf(value, refIn = null) {
  const src = EK.gitSourceVerdict(value);
  if (!src.ok) throw codedErr(400, 'plugin_git_spec', `git: URL must be https://host/owner/repo(.git) or git@host:owner/repo.git (optionally #branch) — ${src.why}`);
  let ref = refIn == null || refIn === '' ? null : String(refIn).trim();
  if (ref && src.ref && src.ref !== ref) throw codedErr(400, 'plugin_git_spec', `git: the URL names #${src.ref.slice(0, 40)} and the ref field names ${ref.slice(0, 40)} — give one`);
  ref = ref || src.ref;
  if (ref && !GIT_REF_RE.test(ref)) throw codedErr(400, 'plugin_git_spec', 'git: invalid ref (a tag, a branch or a full 40-character sha)');
  return { url: src.url, ref, https: src.https, host: src.host };
}
/** THE PIN of one ssh clone (lane lg-remote-hardening, B-7f0b): the row's `knownHosts` → the known_hosts text for THIS host
 *  only — every key whose names hold the host (plain, or `[host]:port` off port 22; a hashed name checked by its HMAC), or
 *  that names no host at all — each written under the clone's HostKeyAlias (pinAliasOf: the host's name alone), which the
 *  clone's ssh is handed: no ssh config (a HostName / Port rewrite, a config alias) can move the lookup off these lines.
 *  A paste for several hosts pins only this one's. → text | throws plugin_git_hostkey (unreadable, or no key for this host:
 *  there would be nothing to check its key against).
 *  B-7f0b: a key this host publishes of a type this VibeSpace does not know is LEFT OUT, and the others pin the host (a preset skips
 *  the form, and one new line must not refuse every clone of a fleet). `onLeftOut([{line, type}])` hears this host's own; a pin with
 *  nothing else for the host is refused as before, and the refusal names what was left out. */
/** THE DOOR every host-key refusal names (主开发's must on unit 1: «a refusal names its door») — where the pin is set or changed */
const HOSTKEY_DOOR = "Integrations → Plugins → Plugin Git repository → Host keys, or the cluster's preset";
/** «line 4 ssh-…, line 6 …»: the lines left out, by number and type (the key itself is never said). The journal names them all; a
 *  refusal the first three and how many more (a notice clips a long one, and its door comes last) */
const leftOutWords = (left, max = left.length) => left.slice(0, max).map((k) => `line ${k.line} ${k.type}`).join(', ') + (left.length > max ? ` and ${left.length - max} more` : '');
const pinAliasOf = (spec) => String(spec.host).trim().toLowerCase().replace(/:\d+$/, '');
function pinnedHostsText(spec, knownHosts, onLeftOut = null) {
  const alias = pinAliasOf(spec);
  const names = [...new Set([alias, SKF.knownHostName(spec.host)])];
  const p = SKF.parseKnownHosts(knownHosts, { leaveOutUnknown: true });
  if (!p.ok) throw codedErr(400, 'plugin_git_hostkey', `git: the host keys of the Plugin Git credential cannot be read — ${p.line ? `line ${p.line}: ` : ''}${p.why} (${HOSTKEY_DOOR})`);
  const hmac = (salt, n) => { try { return crypto.createHmac('sha1', Buffer.from(salt, 'base64')).update(n).digest('base64'); } catch { return null; } };
  const mine = (k) => k.names === null || names.some((n) => k.names.includes(n)) || k.hashed.some((h) => names.some((n) => hmac(h.salt, n) === h.hash));
  const keys = p.keys.filter(mine), left = p.left.filter(mine).map((k) => ({ line: k.line, type: k.type }));
  if (!keys.length) throw codedErr(400, 'plugin_git_hostkey', `git: the host keys of the Plugin Git credential hold none for ${names.join(' / ')}${left.length ? ` that this VibeSpace can check (left out, a key type it does not know: ${leftOutWords(left, 3)})` : ''} — nothing to check its key against (${HOSTKEY_DOOR})`);
  if (left.length && typeof onLeftOut === 'function') onLeftOut(left);
  return keys.map((k) => `${alias} ${k.type} ${k.key}\n`).join('');
}
/** POSIX single-quoting for the askpass script's file paths (the stage path is ours; quoted anyway). */
const shq = (p) => `'${String(p).replace(/'/g, `'\\''`)}'`;
/** ONE git child: serviceEnv + the named git switches (the egress door: a pod reaches its git host through the operator's
 *  proxy), a timeout, no shell — §94's FIXED row holds it on serviceEnv. No config but the repository's own: no system file
 *  (GIT_CONFIG_NOSYSTEM), no HOME / XDG file (GIT_CONFIG_GLOBAL=/dev/null) — the URL git dials is the URL credentialFor
 *  judged. A TLS-inspecting egress's trust root therefore rides the egress door's GIT_SSL_CAINFO / GIT_SSL_CAPATH (round 3:
 *  a HOME `http.sslCAInfo` is never read, and a git on libcurl-GnuTLS ignores SSL_CERT_FILE). → {stdout, stderr} | throws
 *  {killed, exit}. */
async function gitRun(gitBin, args, { add = {}, timeout = GIT_TIMEOUT_MS, net = false, signal = null } = {}) {
  const env = serviceEnv(process.env, { egress: true, add: { GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_SSH_COMMAND: 'ssh -o BatchMode=yes', ...add } });
  const r = await runProgram(gitBin, args, { env, timeout, ...(net ? { session: {} } : {}), ...(signal ? { signal } : {}) });   // `net`: the programs it starts for the road end with it
  if (ended(r)) return { stdout: r.stdout, stderr: r.stderr };
  if (!r || r.unknown) throw codedErr(503, 'plugin_git_failed', `git: ${endWords('git', r)} — try again in a moment`);
  throw Object.assign(new Error(String(r.stderr || '').trim().slice(0, 600) || endWords('git', r)), { killed: !!r.timedOut || r.signal === 'SIGTERM', exit: r.code });
}
/** is it the proxy that git's children are handed (serviceEnv's egress door)? */
const isProxy = (host) => ['https_proxy', 'HTTPS_PROXY', 'http_proxy', 'HTTP_PROXY', 'all_proxy', 'ALL_PROXY'].some((k) => { const v = process.env[k]; if (!v) return false; try { return new URL(v.includes('://') ? v : `http://${v}`).host.toLowerCase() === host.replace(/:80$/, ''); } catch { return false; } });
/** A git failure → its NAMED code + the owner's words (the first line of git's own, never a value). */
function gitFailure(e, { url, ref, cred, timeout = GIT_TIMEOUT_MS }) {
  const t = String((e && e.message) || '');
  const line = t.split('\n').map((x) => x.replace(/^(?:fatal|error|remote):\s*/i, '').trim()).filter(Boolean).slice(-1)[0] || 'git failed';
  // lane lg-remote-hardening: ssh's own words for a key it will not trust. A CHANGED key (ssh's banner) is that on any road;
  // «Host key verification failed» / «No … host key is known» alone is that only on the PINNED road — unpinned, it is the
  // anonymous / first clone that BatchMode could not ask about (a fresh pod knows no key): the auth words below, as before.
  const changed = /REMOTE HOST IDENTIFICATION HAS CHANGED|Host key for \S+ has changed/i, strict = /Host key verification failed|No \S+ host key is known for/i;
  const pinnedRoad = !!(cred && cred.knownHosts);
  if (!(e && e.killed) && (changed.test(t) || (pinnedRoad && strict.test(t)))) {
    const lines = t.split('\n').map((x) => x.trim());
    const said = lines.find((x) => /^(?:Host key for|No \S+ host key is known for)/.test(x)) || lines.find((x) => changed.test(x) || strict.test(x)) || 'Host key verification failed';
    const fp = /key sent by the remote host is\s+(SHA256:[A-Za-z0-9+/=]{20,64})/.exec(t); // the fingerprint it showed (only a changed key's banner says it)
    const host = gitHostOf(url) || 'the host';
    const what = changed.test(t)
      ? `showed an ssh host key that is not ${pinnedRoad ? 'one of the host keys the Plugin Git credential pins' : 'the one this instance\'s ssh knows for it'}`
      : 'showed no ssh host key the Plugin Git credential pins';
    // the door: pinned ⇒ where the pin is changed; unpinned ⇒ pinning the host's published keys there is the fix (the pinned road
    // reads no ~/.ssh/known_hosts)
    // B-7f0b: a pin of NOTHING BUT the newest type fails with the same words in an ssh client that does not know it (the type came with
    // OpenSSH 10.6, and an older client skips the line): «paste its published ones» was done, so the door says what is missing
    const newestOnly = pinnedRoad && !changed.test(t) && String(cred.knownHosts).trim().split('\n').every((l) => l.split(' ')[1] === 'ssh-mldsa44-ed25519');
    const door = newestOnly ? `paste the host's other published keys beside them in ${HOSTKEY_DOOR} (the pin holds only ssh-mldsa44-ed25519 keys, which an ssh client before OpenSSH 10.6 cannot check)`
      : pinnedRoad ? `if the host really changed its keys, paste its published ones in ${HOSTKEY_DOOR}` : `pin the keys the host publishes in ${HOSTKEY_DOOR}`;
    return codedErr(400, 'plugin_git_hostkey', `git: ${host} ${what} — nothing was fetched; compare the keys the host publishes${fp ? ` (it showed ${fp[1]})` : ''}, then ${door} (${said.slice(0, 160)})`);
  }
  if (e && e.killed) return codedErr(504, 'plugin_git_timeout', `git: ${gitHostOf(url) || 'the host'} did not finish within ${+(timeout / 1000).toFixed(1)} s (its limit) — nothing was installed`);
  const asked = /could not read (?:Username|Password) for '(https?):\/\/(?:[^@'\/]*@)?([^'\/]+)/i.exec(t), whom = asked && asked[2].toLowerCase();   // git's question names who asked for a sign-in
  if (whom && isProxy(whom)) return codedErr(400, 'plugin_git_failed', `git: the proxy ${whom.slice(0, 100)} asks for a sign-in that this instance's proxy setting does not hold (HTTPS_PROXY / HTTP_PROXY)`);
  if (whom && cred && cred.kind === 'token' && (asked[1].toLowerCase() !== 'https' || whom.replace(/:443$/, '') !== cred.host)) return codedErr(400, 'plugin_git_sent_on', `git: ${cred.host} sent git on to ${asked[1].toLowerCase()}://${whom.slice(0, 100)}, and the Plugin Git credential is for https://${cred.host} alone — if the repository has moved, install the plugin from its new address`);
  if (/could not read (?:Username|Password)|Authentication failed|terminal prompts disabled|Permission denied \(publickey|HTTP Basic: Access denied|Invalid username or password|\b40[13]\b|not authorized|access denied|Repository not found|repository '.*' not found|Host key verification failed/i.test(t))
    return codedErr(400, 'plugin_git_auth', `git: ${gitHostOf(url) || 'the host'} refused ${cred ? `the ${cred.kind === 'key' ? 'deploy key' : 'token'} of the Plugin Git credential (${cred.host})` : 'an anonymous clone'} — ${cred ? 'check that it can read this repository' : 'a private repository needs the Plugin Git credential (Integrations → Plugins, or the cluster\'s preset)'} (${line.slice(0, 160)})`);
  if (/couldn't find remote ref|not our ref|no such remote ref|unknown revision|Could not find remote branch|invalid refspec|did not match any|no matching remote head/i.test(t))
    return codedErr(400, 'plugin_git_ref_missing', `git: the repository has no ${ref ? `ref ${ref}` : 'default branch'} (${line.slice(0, 160)})`);
  return codedErr(400, 'plugin_git_failed', `git clone failed: ${line.slice(0, 240)}`);
}
/** The credential files of ONE clone, in a 0700 folder: https ⇒ the token (0600) + its user + the askpass script (0700, it
 *  names the FILES — never a value); ssh ⇒ the key (0600). → {add (the env names git reads), files, dir}. A throw part way
 *  (a full disk at the second file) SHREDS the files already written, like every other way out (round 2). `writeFile` is a
 *  suite's door (the second write that fails). */
async function credentialFiles(stage, cred, { writeFile = fsp.writeFile } = {}) {
  const dir = await fsp.mkdtemp(path.join(stage, '.cred-'));
  const files = [];
  try {
    await fsp.chmod(dir, 0o700);
    const put = async (name, text, mode) => { const f = path.join(dir, name); files.push(f); await writeFile(f, text, { mode, flag: 'wx' }); return f; };
    if (cred.kind === 'token') {
      const tok = await put('token', cred.token, 0o600);
      const usr = await put('user', cred.username, 0o600);
      // git's question ENDS with the host that asks («Username for 'https://host': », «Password for 'https://user@host': »). A host may send git on to another
      // one, which then asks: only the credential's own host is answered, over https (row B-44c1: a look asks each day, with nobody there)
      const own = [cred.host, ...(/:\d+$/.test(cred.host) ? [] : [`${cred.host}:443`])].flatMap((h) => [`*${shq(` for 'https://${h}': .`)}`, `*${shq(" for 'https://")}*${shq(`@${h}': .`)}`]).join('|');
      const ask = await put('askpass', `#!/bin/sh\ncase "$(printf '%s.' "$1" | tr '[:upper:]' '[:lower:]')" in\n  ${own}) ;;\n  *) exit 1 ;;\nesac\ncase "$1" in\n  [Uu]sername*) cat ${shq(usr)} ;;\n  *) cat ${shq(tok)} ;;\nesac\n`, 0o700);
      return { dir, files, add: { GIT_ASKPASS: ask } };
    }
    const key = await put('key', cred.key.endsWith('\n') ? cred.key : cred.key + '\n', 0o600);
    if (!cred.knownHosts) return { dir, files, add: { GIT_SSH_COMMAND: `ssh -i ${shq(key)} -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=accept-new` } };
    // THE PIN (B-7f0b): this file ALONE says which keys the host may show (no HOME / no /etc known_hosts); ssh's option parser
    // splits a value on spaces, so the path rides in double quotes inside the shell-quoted word (a root dir with a space)
    const kh = await put('known_hosts', cred.knownHosts, 0o600);
    return { dir, files, add: { GIT_SSH_COMMAND: `ssh -i ${shq(key)} -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o ${shq(`HostKeyAlias=${cred.alias}`)} -o ${shq(`UserKnownHostsFile="${kh}"`)} -o GlobalKnownHostsFile=/dev/null` } };
  } catch (e) { await shredCredentials({ dir, files }); throw e; } // a name never written is a no-op for shredFile
}
/** Every credential file overwritten, then unlinked, then the folder — on every way out of a clone. → true when gone. */
async function shredCredentials(c) {
  if (!c) return true;
  let gone = true;
  for (const f of c.files) gone = (await shredFile(f)) && gone;
  await fsp.rm(c.dir, { recursive: true, force: true }).catch(() => {});
  return gone && !(await stands(c.dir).catch(() => true));   // (no answer: not known to be gone, and the clone's own fault stays the one that is told)
}
/** a tree that could not be read is refused by the tree's name; one that was judged keeps its own */
const rejected = (e) => (e.unfit ? e : Object.assign(e, { code: 'plugin_tree_rejected', payload: { code: 'plugin_tree_rejected' } }));
/** THE CLONE: an empty repository, ONE ref fetched at depth 1 (the remote's HEAD when none is named; a tag, a branch or a full
 *  sha otherwise), checked out detached; the sha recorded (a named sha must be what arrived); `.git` removed. */
async function stageFromGit(value, stage, { ref: refIn = null, cred = null, gitBin = 'git', timeout = GIT_TIMEOUT_MS, bytes = MAX_PACKAGE_BYTES, files = MAX_PACKAGE_FILES, everyMs = MEASURE_MS } = {}) {
  const spec = gitSpecOf(value, refIn);
  const dest = path.join(stage, 'pkg');
  let c = null, sha = null;
  try {
    if (cred) c = await credentialFiles(stage, cred);
    const add = c ? c.add : {};
    await gitRun(gitBin, ['init', '--quiet', dest]);
    // the pack (about as large as the files are, at most), then the files beside it, each rounded up as they are counted
    await within(dest, { most: bytes * 1.1, cap: bytes, everyMs }, (signal) => gitRun(gitBin, ['-C', dest, '-c', 'credential.helper=', 'fetch', '--depth', '1', '--quiet', '--no-tags', '--', spec.url, spec.ref || 'HEAD'], { add, timeout, net: true, signal }));
    await within(dest, { most: bytes * 2.2 + files * 4096, cap: bytes, everyMs }, (signal) => gitRun(gitBin, ['-C', dest, 'checkout', '--quiet', '--detach', 'FETCH_HEAD'], { signal }));
    sha = (await gitRun(gitBin, ['-C', dest, 'rev-parse', 'HEAD'])).stdout.trim();
  } catch (e) { throw e && e.code && GIT_CODES.includes(e.code) ? e : gitFailure(e, { url: spec.url, ref: spec.ref, cred, timeout }); }
  finally { await shredCredentials(c); }
  if (!GIT_SHA_RE.test(sha || '')) throw codedErr(400, 'plugin_git_failed', 'git: the clone names no commit');
  if (spec.ref && GIT_SHA_RE.test(spec.ref) && sha !== spec.ref) throw codedErr(400, 'plugin_git_ref_missing', `git: asked for ${spec.ref}, the repository answered ${sha}`);
  await fsp.rm(path.join(dest, '.git'), { recursive: true, force: true }).catch(() => {});
  try { await auditTree(dest, { hash: false, maxBytes: bytes, maxFiles: files }); } catch (e) { throw rejected(e); }
  return { dir: dest, ref: spec.ref, sha, url: spec.url };
}
/** ONE `git ls-remote <url> <patterns>` with the credential (the same files, the same shredding): the credential row's Test asks for HEAD, the
 *  look for a new version (row B-44c1) for the recorded ref. Nothing is fetched. `text` = its answer as it came */
async function lsRemote(url, { patterns = ['HEAD'], cred = null, gitBin = 'git', scratch, timeout = 15000 } = {}) {
  const spec = gitSpecOf(url);
  await fsp.mkdir(scratch, { recursive: true });
  const stage = await fsp.mkdtemp(path.join(scratch, 'ls-'));
  let c = null;
  try {
    if (cred) c = await credentialFiles(stage, cred);
    const r = await gitRun(gitBin, ['-c', 'credential.helper=', 'ls-remote', '--', spec.url, ...patterns], { add: c ? c.add : {}, timeout, net: true });
    const head = (r.stdout.split('\n')[0] || '').split(/\s+/)[0];
    return { ok: true, host: spec.host, head: GIT_SHA_RE.test(head) ? head : null, text: r.stdout };
  } catch (e) { throw e && e.code && GIT_CODES.includes(e.code) ? e : gitFailure(e, { url: spec.url, ref: null, cred }); }
  finally { await shredCredentials(c); await fsp.rm(stage, { recursive: true, force: true }).catch(() => {}); }
}

/** unzip with a Zip-Slip audit first: every member name is checked before a
 *  single byte is extracted (unzip itself strips leading / and refuses .. in
 *  recent versions, but a listing pass is cheap and version-proof). */
async function stageFromZip(zipPath, stage) {
  let st; try { st = await fsp.stat(zipPath); } catch { throw httpErr(400, 'zip: file missing'); }
  if (st.size > MAX_ZIP_BYTES) throw unfit(413, `zip: larger than ${Math.round(MAX_ZIP_BYTES / 1048576)} MB`);
  let listing;
  try { listing = (await run('unzip', ['-Z1', zipPath], { timeout: 30000 })).stdout; }
  catch (e) { throw (e.own ? unfit : httpErr)(400, `not a readable .vsp/.zip archive: ${e.message}`); }
  // what it says it unpacks to is read before a byte is written (its archive is small, its files may not be)
  const total = /, (\d+) bytes uncompressed/.exec((await run('unzip', ['-Zt', zipPath], { timeout: 30000 }).catch(() => ({ stdout: '' }))).stdout || '');
  if (total && Number(total[1]) > MAX_PACKAGE_BYTES) throw unfit(413, `zip: it unpacks to more than ${Math.round(MAX_PACKAGE_BYTES / 1048576)} MB`);
  const names = listing.split('\n').filter(Boolean);
  if (!names.length) throw unfit(400, 'zip: archive is empty');
  if (names.length > MAX_PACKAGE_FILES) throw unfit(413, `zip: more than ${MAX_PACKAGE_FILES} entries`);
  for (const n of names) {
    if (n.startsWith('/') || n.includes('\\') || n.split('/').some((seg) => seg === '..')) throw unfit(400, `zip: refused entry "${n.slice(0, 80)}" (path traversal)`);
  }
  const dest = path.join(stage, 'pkg');
  await fsp.mkdir(dest, { recursive: true });
  try { await run('unzip', ['-q', '-o', zipPath, '-d', dest], { timeout: 120000 }); }
  catch (e) { if (!(e.code === 1)) throw (e.own ? unfit : httpErr)(400, `unzip failed: ${e.message}`); } // exit 1 = warnings only
  await auditTree(dest, { hash: false });
  return dest;
}

// a release a person named (its GitHub lookup + the asset it lists, wherever that redirects) ⇒ safeFetch (lane
// runtime-floor's belt: gzip or nothing — never a decoder the answering server picks)
async function fetchWithTimeout(url, opts = {}, ms = 20000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try { return await safeFetch(url, { ...opts, signal: ctl.signal, maxBytes: MAX_ZIP_BYTES + 1024 * 1024 }); }
  finally { clearTimeout(timer); }
}

const GH_HEADERS = { accept: 'application/vnd.github+json', 'user-agent': 'vibespace-plugin-installer' };
const LISTED = '?per_page=30';   // a repository's releases, the newest first
function ghSpecOf(value) {
  const m = GH_SPEC_RE.exec(String(value || '').trim());
  if (!m) throw httpErr(400, 'github-release: use owner/repo or owner/repo@tag');
  return { owner: m[1], repo: m[2], tag: m[3] };
}
/** one question to GitHub about a repository's releases (public, no token) → its JSON | throws, in words */
async function askGithub(value, what) {
  const { owner, repo } = ghSpecOf(value);
  try {
    const r = await fetchWithTimeout(`https://api.github.com/repos/${owner}/${repo}/releases${what}`, { headers: GH_HEADERS });
    if (!r.ok) throw new Error(r.status === 404 ? 'release not found (public repositories only)' : `GitHub API answered ${r.status}`);
    return await r.json();
  } catch (e) { throw httpErr(400, `github-release: ${e.message}`); }
}
/** the release its value names (`owner/repo@tag`), else the latest one. Which newer release an Update takes: src/server/plugin-news.js `target` */
async function stageFromGithubRelease(value, stage) {
  const { owner, repo, tag } = ghSpecOf(value);
  const rel = await askGithub(value, tag ? '/tags/' + encodeURIComponent(tag) : '/latest');
  const assets = Array.isArray(rel.assets) ? rel.assets : [], asset = N.releaseAsset(rel);
  if (!asset) throw httpErr(400, `github-release: release ${rel.tag_name || ''} has no *.vsp asset (assets: ${assets.map((a) => a.name).join(', ') || 'none'})`);
  if (Number(asset.size) > MAX_ZIP_BYTES) throw unfit(413, `github-release: asset ${asset.name} is larger than ${Math.round(MAX_ZIP_BYTES / 1048576)} MB`);
  const zipPath = path.join(stage, 'asset.vsp'); let answered = false;
  try {
    const r = await fetchWithTimeout(asset.browser_download_url, { headers: { 'user-agent': GH_HEADERS['user-agent'] } }, 120000); answered = true;
    if (!r.ok) throw new Error(`download answered ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_ZIP_BYTES) throw new Error('asset exceeds the size cap');
    if (Number.isFinite(asset.size) && buf.length !== asset.size) throw new Error(`the download of ${asset.name} is not the file that was released (${buf.length} bytes, GitHub names ${asset.size})`);   // (a proxy's own page in its place: no fault of the package)
    answered = false; await fsp.writeFile(zipPath, buf);
  } catch (e) { throw answered ? Object.assign(codedErr(400, 'plugin_file_missed', `github-release: ${e.message}`), { passing: true }) : httpErr(400, `github-release: ${e.message}`); }   // `passing` (B-5e72): the host is there, this one file is not: a look goes on to the next version
  const dir = await stageFromZip(zipPath, stage);
  return { dir, resolvedValue: `${owner}/${repo}@${rel.tag_name || tag || 'latest'}` };
}

/** A folder moved to its new place. Across disks (主开发 r12904 / r12905, r12936, r15331 (3)) it is COPIED OFF THE HUB's LOOP by the file
 *  pool's staged copy (a worker thread; src/safe-fs-worker.js `copy`: each link as written and never read, a pipe, a socket or a device
 *  left out and counted, the place taken whole by one rename — never Node's recursive copy) and only then removed, off the loop too. The
 *  pool is this move's own, ended with it: such a move is rare (the plugins' folders on two disks). A place that stands is refused. */
const MOVE_MS = 600000;
async function moveDir(from, to) {
  await fsp.mkdir(path.dirname(to), { recursive: true });
  try { await fsp.rename(from, to); return; }
  catch (e) { if (e.code !== 'EXDEV') throw e; }
  const pool = new SafeFs({ name: 'plugin-move', poolSize: 1 });
  try {
    const r = await pool.call('copy', { src: from, dest: to, overwrite: false }, { timeoutMs: MOVE_MS });
    if (r && r.leftOut) console.warn(`[plugins] ESPECIAL: a folder move left out ${r.leftOut} item(s) of a kind it does not copy`);
  } finally { pool.close(); }
  await fsp.rm(from, { recursive: true, force: true }); // only after the copy succeeded — a move, never a delete
}

function create({ rootDir, hostVersion = null, forbiddenRoots = [], log = console, integrations = () => null, gitBin = 'git', gitTimeoutMs = GIT_TIMEOUT_MS, filePool = () => null, bounds = {} } = {}) {   // `bounds` = {bytes, files, everyMs}: a suite's small package cap
  const pluginsDir = path.join(rootDir, 'data', 'plugins');
  const stateDir = path.join(rootDir, 'data', 'plugins-state');
  const stagingDir = path.join(rootDir, 'data', 'plugins-staging');
  const trashDir = path.join(rootDir, 'data', 'plugins-trash');

  /** THE CREDENTIAL of a git install (lane engine-distribution): `mode` = null (none — a public repository) | 'plugin-git'
   *  (the person chose it: unset / locked / for another host ⇒ refused by name) | 'auto' (the fleet's boot install: the row
   *  when it holds a credential for this host, else none). Resolved through the integration store — THE one reader of the
   *  sealed values — at the moment of the clone, never kept. → {kind:'token'|'key', host, username, token|key} | null. */
  function credentialFor(spec, mode) {
    if (!mode) return null;
    if (mode !== GIT_CREDENTIAL_ROW && mode !== 'auto') throw codedErr(400, 'plugin_git_credential', `git: unknown credential "${String(mode).slice(0, 40)}" — the one a plugin install uses is the Plugin Git credential (${GIT_CREDENTIAL_ROW})`);
    const strict = mode === GIT_CREDENTIAL_ROW;
    const no = (why) => { if (strict) throw codedErr(400, 'plugin_git_credential', `git: the Plugin Git credential cannot be used — ${why}`); return null; };
    let store = null; try { store = typeof integrations === 'function' ? integrations() : integrations; } catch { store = null; }
    if (!store || typeof store.resolveIntegration !== 'function') return no('this instance has no integration store');
    let r;
    try { r = store.resolveIntegration('plugin-git'); } catch (e) { return no(String(e && e.message).slice(0, 160)); }
    // a credential that EXISTS but cannot be read now (the vault locked, a rotated key) is refused even for 'auto' — an anonymous
    // clone in its place would only fail as «auth» and hide the reason
    if (r && r.source === 'none' && (r.whyCode === 'vault-locked' || r.whyCode === 'undecryptable')) throw Object.assign(codedErr(400, 'plugin_git_credential', `git: the Plugin Git credential cannot be used — ${IR.credentialWhyText(r)}`), { whyCode: r.whyCode });   // whyCode: a look for a new version waits for the vault (row B-44c1)
    if (!r || r.source === 'none') return no(`${IR.credentialWhyText(r || {}) || 'none is set'} (Integrations → Plugins → Plugin Git repository)`);
    const v = r.values || {};
    const host = String(v.host || '').trim().toLowerCase();
    if (!host || host !== spec.host) return no(`it is for ${host || 'no host'}, the repository is on ${spec.host}`);
    if (spec.https) return v.token ? { kind: 'token', host, username: String(v.username || '').trim() || 'x-access-token', token: String(v.token) } : no('it holds no token for an https repository');
    // lane lg-remote-hardening: a pin that is set but unreadable / names no key for this host is refused even for 'auto' — an
    // unpinned clone in its place is exactly the first-key trust the pin was set to end
    if (!v.deployKey) return no('it holds no deploy key for an ssh repository');
    const knownHosts = String(v.knownHosts || '').trim() ? pinnedHostsText(spec, String(v.knownHosts), (left) => log.log?.(`[plugins] the host keys of the Plugin Git credential: left out, a key type this VibeSpace does not know — ${leftOutWords(left)}; the other keys pin the host`)) : null;
    return { kind: 'key', host, key: String(v.deployKey).replace(/\r\n/g, '\n'), knownHosts, ...(knownHosts ? { alias: pinAliasOf(spec) } : {}) };
  }
  /** The row's Test (registered by the loader with a repository it knows on that host): ls-remote with the credential. */
  async function testCredential(url) {
    const spec = gitSpecOf(url);
    const cred = credentialFor(spec, GIT_CREDENTIAL_ROW);
    return lsRemote(url, { cred, gitBin, scratch: stagingDir });
  }

  // WHAT A STOP LEFT IN THE STAGING FOLDER (row B-44c1: looks run unattended every day): a clone, an archive, the credential a clone was made with, its bytes
  // shredded. Only what is older than this start: a stage of this run is its own maker's to remove
  const startedAt = Date.now();
  const swept = (async () => {
    for (const n of await fsp.readdir(stagingDir).catch(() => [])) {
      const dir = path.join(stagingDir, n), st = await fsp.lstat(dir).catch(() => null); if (!st || st.mtimeMs > startedAt - 1000) continue;
      for (const c of (await fsp.readdir(dir).catch(() => [])).filter((x) => x.startsWith('.cred-'))) { const d = path.join(dir, c); await shredCredentials({ dir: d, files: (await fsp.readdir(d).catch(() => [])).map((f) => path.join(d, f)) }); }
      await fsp.rm(dir, { recursive: true, force: true }).catch((e) => log.warn?.(`[plugins] an old stage could not be removed: ${n} (${(e && e.code) || 'error'})`));
    }
  })().catch((e) => log.warn?.(`[plugins] the staging folder could not be swept (${(e && e.code) || 'error'})`));

  /** the trash copies that still hold the mark of a move, the newest first → [{id, dir, mark}] */
  async function markedCopies() {
    const out = [];
    for (const n of (await fsp.readdir(trashDir).catch(() => [])).sort().reverse()) { const dir = path.join(trashDir, n), mark = path.join(dir, MOVING), id = await fsp.readFile(mark, 'utf8').then((x) => path.basename(x), () => null); if (id) out.push({ id, dir, mark }); }
    return out;
  }
  /** A STOP IN THE MIDDLE OF AN UPDATE: the old folder was taken from its place and the new one was not there yet (its trash copy still holds the mark of that move).
   *  At the next start the old one is put back, the newest where there are more, and only of a plugin that is `installed` still → the ids */
  async function putBack(installed) {
    const back = [];
    for (const { id, dir, mark } of await markedCopies()) {
      if (moving.has(id)) continue;
      const old = path.join(dir, 'plugin'), place = path.join(pluginsDir, id);
      try {
        if (installed(id) && !(await stands(place)) && await stands(old)) { await holdFor(id, () => moveDir(old, place)); back.push(id); log.warn?.(`[plugins] ${id}: VibeSpace stopped in the middle of its update — the version before is back in its place`); }
        await fsp.rm(mark, { force: true });
      } catch (e) { log.warn?.(`[plugins] ESPECIAL: ${id}: an update was cut short and the version before could not be put back (${(e && e.code) || 'error'}) — it is in ${old}`); }
    }
    return back;
  }

  // ONE MOVE A PLUGIN AT A TIME: a move across disks takes seconds with the loop free, and a second act on the same plugin in between would
  // meet a folder half gone (its removal's last step would take away what an install had just put there)
  const moving = new Set();
  const holdFor = async (id, fn) => {
    if (moving.has(id)) throw httpErr(409, `the plugin "${id}" is being moved right now — try again in a moment`);
    moving.add(id);
    try { return await fn(); } finally { moving.delete(id); }
  };
  /** Move a plugin's dir + state dir to the trash (never rmSync). Returns the trash path or null. */
  const trash = (id, { reason = 'uninstall' } = {}) => holdFor(id, async () => {
    const dest = await trashNow(id, reason); if (reason === 'uninstall') for (const m of await markedCopies()) if (m.id === id) await fsp.rm(m.mark, { force: true }).catch(() => { });   // (a plugin that is removed is put back by no start)
    return dest;
  });
  async function trashNow(id, reason) {
    const pdir = path.join(pluginsDir, id), sdir = path.join(stateDir, id);
    const hasDir = await stands(pdir), hasState = await stands(sdir);
    if (!hasDir && !hasState) return null;
    const dest = path.join(trashDir, `${id}-${new Date().toISOString().replace(/[:.]/g, '-')}`);
    await fsp.mkdir(dest, { recursive: true });
    if (hasDir && reason !== 'uninstall') await fsp.writeFile(path.join(dest, MOVING), id);   // until the new package stands: a stop in between is put right by the next start (putBack)
    if (hasDir) await moveDir(pdir, path.join(dest, 'plugin'));
    if (reason === 'uninstall' && hasState) await moveDir(sdir, path.join(dest, 'state'));
    try { await fsp.writeFile(path.join(dest, 'why.json'), JSON.stringify({ id, reason, at: new Date().toISOString() }, null, 2)); } catch { }
    return dest;
  }

  /** one source staged → {root: the folder that holds the manifest, value, ref, sha} */
  async function stageOf({ source, value, file = null, ref = null, credential = null }, stage) {
    let pkgDir, out = { value, ref: null, sha: null };
    if (source === 'path') pkgDir = await stageFromPath(value, stage);
    else if (source === 'git') {
      const spec = gitSpecOf(value, ref), cred = credentialFor(spec, credential);
      const g = await stageFromGit(spec.url, stage, { ref: spec.ref, cred, gitBin, timeout: gitTimeoutMs, ...bounds });
      pkgDir = g.dir; out = { value: g.url, ref: g.ref, sha: g.sha };
    } else if (source === 'zip') {
      if (!file) throw httpErr(400, 'zip: upload the .vsp file as the multipart field "file"');
      pkgDir = await stageFromZip(file, stage);
      out.value = path.basename(String(value || file));
    } else { const r = await stageFromGithubRelease(value, stage); pkgDir = r.dir; out.value = r.resolvedValue; }
    try { return { ...out, root: await findPackageRoot(pkgDir) }; } catch (e) { throw rejected(e); }
  }
  /** what a manifest that is not valid here says of itself → {id, version, needs} | null: where it names a newer VibeSpace, that one may know what it holds */
  const selfOf = (raw) => { const { id, version, engines } = raw || {}, v = validateManifest({ id, version, engines }); return v.ok && version.length <= MAX_VERSION_LENGTH ? factsOf(v) : null; };
  /** a package's manifest, judged (`host` null: a package that wants a newer VibeSpace is judged too, and says what it needs) → the verdict | throws */
  const judge = (raw, host) => { const v = validateManifest(raw, { hostVersion: host, homeDir: os.homedir(), forbiddenRoots }); if (!v.ok) throw Object.assign(unfit(400, `invalid manifest: ${v.errors.join('; ')}`), { of: selfOf(raw) }); if (v.manifest.version.length > MAX_VERSION_LENGTH) throw unfit(400, `invalid manifest: its version is longer than ${MAX_VERSION_LENGTH} characters`); return v; };
  async function judged(root, host) {
    let raw;
    try {
      const file = path.join(root, MANIFEST), { size } = await fsp.stat(file); if (size > MAX_MANIFEST_BYTES) throw new Error(`it is larger than ${Math.round(MAX_MANIFEST_BYTES / 1024)} KB`);
      raw = JSON.parse(await fsp.readFile(file, 'utf-8'));
    } catch (e) { const said = `${MANIFEST}: ${e.message}`; throw e.code ? codedErr(400, 'plugin_tree_rejected', said) : unfit(400, said); }   // (`code`: the read failed, not the text)
    const v = judge(raw, host), m = v.manifest;
    // the files it names: without one of them the loader calls the installed plugin invalid. Refused here, the installed version stays and the look says why
    for (const [says, file] of [['server: true', m.server ? 'server.js' : null], ['client: module', m.client === 'module' ? m.clientEntry : null]]) if (file && !(await holds(path.join(root, file)))) throw unfit(400, `manifest says ${says} but the package has no ${file}`);
    return v;
  }
  const printOf = async (root) => { try { return (await auditTree(root)).contentHash; } catch (e) { throw rejected(e); } };

  /**
   * Install (or replace) from a source. `expectId` (update) refuses a package
   * whose id differs from the record being updated.
   * `contentHash` fingerprints the staged package so the loader can tell a
   * byte-identical reinstall from a DIFFERENT package claiming the same id.
   * lane engine-distribution: a git source takes `ref` (a tag, a branch or a full sha) and `credential` (credentialFor).
   * Row B-44c1: `onReady` runs under the hold, when the new package lies
   * staged and judged and before anything of the installed one is moved — what must end first ends there, and a throw leaves all as it was.
   * A new package that cannot take the place: the one that stood there is put back.
   * @returns {{ id, version, dir, replaced: boolean, previous: string|null, source, value, contentHash, warnings, ref, sha }}
   */
  async function install({ source, value, file = null, expectId = null, ref = null, credential = null, onReady = null } = {}) {
    // The uploaded temp file is cleaned in EVERY exit path — the source
    // whitelist used to throw ABOVE the try/finally, so a bad `source` left the
    // multipart upload sitting in os.tmpdir() forever (2.369.43). Off the loop (B-574d), so an install that LANDS takes it away under its hold.
    let uploaded = file;
    const dropUpload = async () => { const f = uploaded; uploaded = null; if (f) await fsp.rm(f, { force: true }).catch(() => { }); };
    try {
      source = String(source || '').trim();
      if (!['path', 'git', 'zip', 'github-release'].includes(source)) throw httpErr(400, 'source must be path | git | zip | github-release');
      await fsp.mkdir(stagingDir, { recursive: true });
      const stage = await fsp.mkdtemp(path.join(stagingDir, 'st-'));
      let resolvedValue = value, gitRef = null, gitSha = null, staged = true;
      const dropStage = async () => { staged = false; try { await fsp.rm(stage, { recursive: true, force: true }); } catch { } };   // the long removals: off the loop
      try {
        const s = await stageOf({ source, value, file, ref, credential }, stage);
        const { root } = s; resolvedValue = s.value; gitRef = s.ref; gitSha = s.sha;
        const v = await judged(root, hostVersion);
        const id = v.manifest.id;
        if (expectId && id !== expectId) throw httpErr(409, `the package is "${id}" but this record is "${expectId}" — install it as a new plugin instead`);
        const contentHash = await printOf(root); // the fingerprint of what actually lands on disk
        const target = path.join(pluginsDir, id);
        const { replaced, previous } = await holdFor(id, async () => {
          if (onReady) await onReady({ version: v.manifest.version, contentHash });
          const stood = await stands(target), prev = stood ? await trashNow(id, expectId ? 'update' : 'reinstall') : null;
          await fsp.mkdir(pluginsDir, { recursive: true });
          try { await moveDir(root, target); }
          catch (e) {
            if (prev && !(await stands(target).catch(() => true))) await moveDir(path.join(prev, 'plugin'), target).catch((x) => log.warn?.(`[plugins] ESPECIAL: ${id}: the new package could not take its place, and the one before could not be put back (${(x && x.code) || 'error'}) — it is in ${prev}`));
            throw e;
          }
          if (prev) await fsp.rm(path.join(prev, MOVING), { force: true }).catch(() => { });
          // r15384 (2) a: the new package stands, and the loader has not judged its consent yet. The stage and the upload go UNDER THE HOLD, so nothing is
          // awaited between the hold's end and the loader's registry row: another package under a trusted id is never reached as the trusted one
          await dropStage();
          await dropUpload();
          return { replaced: stood, previous: prev };
        });
        log.log?.(`[plugins] installed ${id}@${v.manifest.version} from ${source}${gitSha ? ` @${gitRef || 'HEAD'} (${gitSha.slice(0, 12)})` : ''}${replaced ? ' (previous copy in trash)' : ''}`);
        return { id, version: v.manifest.version, dir: target, replaced, previous, source, value: resolvedValue, contentHash, warnings: v.warnings, ref: gitRef, sha: gitSha };
      } finally {
        if (staged) await dropStage();   // an install that was refused or failed
      }
    } finally {
      if (uploaded) await dropUpload();   // an install that was refused or failed
    }
  }

  // ── a look for a new version (row B-44c1; what counts as new: PURE src/plugin-news.js, when: src/server/plugin-news.js) ──
  const asks = {
    /** the refs a repository names, for these patterns: `ls-remote`'s own text. Nothing is fetched */
    refs: async (inst, patterns) => { const spec = gitSpecOf(inst.value); return (await lsRemote(inst.value, { patterns, cred: credentialFor(spec, inst.credential || null), gitBin, scratch: stagingDir })).text; },
    releases: (value) => askGithub(value, LISTED),
    /** a folder's manifest, and a browser engine's kernel.json, read by the hub's file pool (a person's folder may be a mount that does not answer), else by one of its own → {id, version, needs, kernel} */
    manifestAt: async (value) => {
      const dir = path.resolve(expandTilde(String(value || '').trim())), hub = filePool(), pool = hub || new SafeFs({ name: 'plugin-look', poolSize: 1 }), textOf = async (name, maxSize) => (await pool.call('readText', { path: path.join(dir, name), maxSize })).content;
      try {
        const text = await textOf(MANIFEST, MAX_MANIFEST_BYTES); let raw; try { raw = JSON.parse(text); } catch (e) { throw unfit(400, `${MANIFEST}: ${e.message}`); }
        const v = judge(raw, null); return { ...factsOf(v), kernel: isEngine(v.manifest) ? kernelSays(await textOf(EK.KERNEL_FILE, NOTES_READ).catch(() => '')) : null };
      } finally { if (!hub) pool.close(); }
    },
    /** ONE package read, as an install reads it, and thrown away → {id, version, needs, contentHash, sha, ref, kernel: its kernel.json | null} */
    read: async (inst) => {
      await fsp.mkdir(stagingDir, { recursive: true });
      const stage = await fsp.mkdtemp(path.join(stagingDir, 'look-'));
      try { const s = await stageOf(inst, stage), v = await judged(s.root, null); return { ...factsOf(v), contentHash: await printOf(s.root), sha: s.sha, ref: s.ref, kernel: await kernelIn(s.root, v.manifest) }; }
      finally { await fsp.rm(stage, { recursive: true, force: true }).catch(() => { }); }
    },
  };
  const NOTES_READ = 256 * 1024;   // of each notes file at most
  const tagOf = (value) => (/^[^@]+@(.+)$/.exec(String(value || '')) || [])[1] || null;   // of a release's record, `owner/repo@tag`
  /** the head of a text file of the staged package | '' (none, not a file) */
  const headOf = async (root, name) => {
    let fh = null;
    try { fh = await fsp.open(path.join(root, name), 'r'); const b = Buffer.alloc(NOTES_READ); return b.subarray(0, await readExact(fh, b, 0, NOTES_READ, 0)).toString('utf8'); }
    catch (e) { if (e.code !== 'ENOENT' && e.code !== 'EISDIR') throw e; return ''; } finally { await fh?.close(); }
  };
  /** the kernel.json of a browser engine → what it says | {}: it does not read | null: it has none, or the package is no browser engine (another plugin's file of that name is its own) */
  const kernelIn = async (root, m) => (isEngine(m) ? kernelSays(await headOf(root, EK.KERNEL_FILE)) : null);
  /** ONE PACKAGE READ FOR THE DIALOG and thrown away (row B-44c1; which one: src/server/plugin-news.js): its manifest judged, its fingerprint, its kernel.json, and what
   *  changed since `from` (the installed one: {version, ref, sha, value}) in `lang` where it has that file: its CHANGELOG, else the releases' texts, else the commits' titles */
  asks.open = async (inst, { from, lang = 'en' }) => {
    await fsp.mkdir(stagingDir, { recursive: true });
    const stage = await fsp.mkdtemp(path.join(stagingDir, 'look-'));
    try {
      const s = await stageOf(inst, stage), v = await judged(s.root, null), to = v.manifest.version, had = tagOf(from.value), tag = tagOf(s.value);
      const own = lang === 'en' ? '' : await headOf(s.root, `CHANGELOG.${lang}.md`), files = [own, await headOf(s.root, 'CHANGELOG.md')];
      let notes = { kind: 'none', entries: [], more: 0 };
      for (const [i, text] of files.entries()) { const n = N.cutNotes(text, { from: from.version, to }); if (n.entries.length) { notes = { kind: 'changelog', lang: i ? 'en' : lang, ...n }; break; } }
      if (!notes.entries.length && inst.source === 'github-release' && had && tag && tag !== had) { const n = N.releaseNotes(await askGithub(inst.value, LISTED), had, tag); if (n.entries.length) notes = { kind: 'release', ...n }; }
      if (!notes.entries.length && inst.source === 'git' && from.sha && s.sha && s.sha !== from.sha) { const n = await titlesOf(inst, s, from.sha, stage); if (n.entries.length) notes = { kind: 'commits', ...n }; }
      return { ...factsOf(v), manifest: v.manifest, contentHash: await printOf(s.root), sha: s.sha, ref: s.ref, tag: inst.source === 'github-release' ? tag : null, notes, kernel: await kernelIn(s.root, v.manifest) };
    } finally { await fsp.rm(stage, { recursive: true, force: true }).catch(() => { }); }
  };
  /** the titles of the commits between two of them: a short history without its files. A host that does not give it, or a past that is further back: no titles, or the newest of them */
  async function titlesOf(inst, s, since, stage) {
    const spec = gitSpecOf(inst.value), dir = path.join(stage, 'titles'); let c = null;
    try {
      const cred = credentialFor(spec, inst.credential || null); if (cred) c = await credentialFiles(stage, cred);
      const add = c ? c.add : {};
      await gitRun(gitBin, ['init', '--quiet', '--bare', dir]);
      await within(dir, { most: Math.min(bounds.bytes || TITLES_BYTES, TITLES_BYTES), everyMs: bounds.everyMs }, (signal) => gitRun(gitBin, ['-C', dir, '-c', 'credential.helper=', 'fetch', '--depth', String(TITLES_DEPTH), '--filter=tree:0', '--quiet', '--no-tags', '--', spec.url, s.ref || 'HEAD'], { add, timeout: 20000, net: true, signal }));
      const l = (await gitRun(gitBin, ['-C', dir, 'log', '--format=%H %s', `--max-count=${TITLES_DEPTH}`, 'FETCH_HEAD'])).stdout.split('\n').filter(Boolean), at = l.findIndex((x) => x.startsWith(since));
      return { ...N.titleNotes((at >= 0 ? l.slice(0, at) : l).map((x) => x.slice(41))), since: at >= 0 };   // `since`: the installed commit is among them, so these are the changes since it
    } catch (e) { log.log?.(`[plugins] the titles of ${spec.host}'s commits were not given (${(e && e.code) || 'error'})`); return { entries: [], more: 0 }; }
    finally { await shredCredentials(c); }
  }
  const factsOf = (v) => ({ id: v.manifest.id, version: v.manifest.version, needs: (v.manifest.engines && v.manifest.engines.vibespace) || null });

  return { install, asks, trash, putBack, moving: (id) => moving.has(id), testCredential, pluginsDir, stateDir, trashDir, stagingDir };
}

module.exports = { create, auditTree, findPackageRoot, stageFromZip, GH_SPEC_RE, MAX_ZIP_BYTES, MANIFEST,
  GIT_REF_RE, GIT_SHA_RE, GIT_CODES, GIT_CREDENTIAL_ROW, gitHostOf, gitSpecOf, credentialFiles, shredCredentials, pinnedHostsText, gitFailure }; // lane engine-distribution
