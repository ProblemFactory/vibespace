// opslog — OPTIONAL persistent ops logging into a deployment-provided directory
// (typically a path-scoped CephFS subtree shared with a fleet admin, so server
// logs survive pod recreation and are centrally scannable). Fully env-gated:
// without VIBESPACE_OPSLOG_DIR this module is a no-op.
//
// Env contract (all optional except DIR):
//   VIBESPACE_OPSLOG_DIR            target directory (logs land here)
//   VIBESPACE_OPSLOG_KEEP_DAYS      retention, default 30
//   VIBESPACE_OPSLOG_CEPHFS_MONS    if set, kernel-mount this CephFS subtree at DIR first:
//   VIBESPACE_OPSLOG_CEPHFS_PATH      `mount -t ceph <mons>:<path> <dir> -o name=,secret=,mds_namespace=`
//   VIBESPACE_OPSLOG_CEPHFS_NAME      (client id without the "client." prefix)
//   VIBESPACE_OPSLOG_CEPHFS_SECRET
//   VIBESPACE_OPSLOG_CEPHFS_FSNAME    default "cephfs"
//
// What it does: tees console.log/warn/error to <dir>/server-YYYY-MM-DD.log
// (daily files, retention-pruned), plus boot/exit/crash markers. Failure of
// any step disables the logger — it must NEVER break or slow the app.
//
// Hung-mount defense (the 2.108.3 lesson): a dead CephFS mount makes every fs
// op on it hang and poison the libuv threadpool. All writes are async, queued,
// and behind a circuit breaker — one write stuck >10s permanently disables the
// logger (max 1 threadpool slot lost). Never use sync fs on the opslog dir.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { cutMountSecret } = require('./mount-argv.js');   // B-98a7: the one cut of both CephFS sites (PURE)
const { placesOf, placeText, addressText } = require('./journal-place.js');   // B-ae8c the path half (主开发 r11933): what leaves names no person's place, and (r15452 (5)) no address
const { redactSecrets } = require('./secret-shapes.js');          // …and no hidden value (the existing reader, nothing new in it)

const DIR = process.env.VIBESPACE_OPSLOG_DIR || '';
const KEEP_DAYS = Math.max(1, parseInt(process.env.VIBESPACE_OPSLOG_KEEP_DAYS || '30', 10) || 30);

let _enabled = false;
let _queue = [];
let _writing = false;
let _dead = false;
// B-ae8c (主开发 r11929 / r11933, lane bl-ci): THE COPY THAT LEAVES THE MACHINE. Each queued line is masked as its batch is written —
// the hidden-value shapes (src/secret-shapes.js redactSecrets, line by line: it judges 64 KiB a call) and then the places
// (src/journal-place.js: home, the data folder, the install, longest first), then a person's address. The console and the journal keep the
// whole line (the tee calls the original first). The places and their real paths are read at activation (never at load:
// test-architecture §113 (i) names the modules that read a home when they load), the real paths once, off the loop.
const _INSTALL = path.resolve(__dirname, '..');
let _places = null;
function _outward(line) {
  try { const t = addressText(placeText(redactSecrets(line).text, _places)); return t.endsWith('\n') ? t : t + '\n'; }
  catch { return '[a journal line the door could not read]\n'; }
}

function _today() { return new Date().toISOString().slice(0, 10); }
function _file() { return path.join(DIR, `server-${_today()}.log`); }

function _flush() {
  if (_writing || _dead || !_queue.length) return;
  _writing = true;
  const batch = _queue.splice(0, _queue.length).map(_outward).join('');   // B-ae8c: what leaves is masked, line by line
  const t = setTimeout(() => { _dead = true; console.warn('[opslog] write stuck >10s — disabling (hung mount?)'); }, 10000);
  fs.appendFile(_file(), batch, (err) => {
    clearTimeout(t);
    _writing = false;
    if (err && !_dead) { _dead = true; console.warn('[opslog] write failed — disabling:', String(err.message || err).slice(0, 120)); return; }
    if (_queue.length) _flush();
  });
}

function _emit(level, args) {
  if (!_enabled || _dead) return;
  try {
    const line = `${new Date().toISOString()} [${level}] ` + args.map((a) =>
      typeof a === 'string' ? a : (a instanceof Error ? (a.stack || a.message) : (() => { try { return JSON.stringify(a); } catch { return String(a); } })())
    ).join(' ') + '\n';
    // Bounded queue — if the disk is wedged we drop, never balloon memory.
    if (_queue.length < 2000) _queue.push(line);
    _flush();
  } catch {}
}

function _prune() {
  fs.readdir(DIR, (err, names) => {
    if (err || _dead) return;
    const cutoff = Date.now() - KEEP_DAYS * 86400000;
    for (const n of names || []) {
      const m = /^server-(\d{4}-\d{2}-\d{2})\.log$/.exec(n);
      if (!m) continue; // never touch files we didn't create
      if (new Date(m[1] + 'T00:00:00Z').getTime() < cutoff) fs.unlink(path.join(DIR, n), () => {});
    }
  });
}

function _activate(version) {
  _places = placesOf({ home: os.homedir(), install: _INSTALL });   // B-ae8c: before the tee, so every line that leaves is masked
  _enabled = true;
  // Tee console — keep originals; the terminal/journal remains primary.
  for (const lvl of ['log', 'warn', 'error']) {
    const orig = console[lvl].bind(console);
    console[lvl] = (...args) => { orig(...args); _emit(lvl, args); };
  }
  _emit('boot', [`server start pid=${process.pid} host=[this machine] version=${version} node=${process.version}`]);   // B-ae8c: the machine's own name stays on the machine
  { const real = { home: [], data: [] }, home = os.homedir(), data = path.join(_INSTALL, 'data'); let left = 2;
    const land = () => { if (--left === 0) _places = placesOf({ home, install: _INSTALL, real }); };
    fs.realpath(home, (e, r) => { if (!e && r) real.home.push(r); land(); });
    fs.realpath(data, (e, r) => { if (!e && r) real.data.push(r); land(); }); }
  process.on('exit', (code) => { try { fs.appendFileSync(_file(), `${new Date().toISOString()} [exit] code=${code}\n`); } catch {} });
  process.on('uncaughtExceptionMonitor', (err) => _emit('crash', [err && (err.stack || err.message) || 'uncaught']));
  _prune();
  setInterval(_prune, 6 * 3600000).unref();
  console.log(`[opslog] persistent ops log active → ${DIR} (keep ${KEEP_DAYS}d)`);
}

function _isMounted(dir, cb) {
  fs.readFile('/proc/mounts', 'utf-8', (err, txt) => {
    if (err) return cb(false);
    cb(txt.split('\n').some((l) => { const p = l.split(' '); return p[1] === dir && (p[2] === 'ceph' || p[2] === 'fuse.ceph'); }));
  });
}

// B-98a7 (主开发 r9359): a failed or timed-out mount is SAID by its exit code, its end signal and the program's own last error line —
// never Node's execFile message, which is «Command failed: <the program and every argument>»: the mount's -o word holds the secret.
// The program's own line is said with the secret CUT OUT of the WHOLE output first (src/mount-argv.js cutMountSecret: the -o word,
// the value, each line of a value with a break), THEN the line chosen and cut to length: sudo's refusal («Sorry, user … is not
// allowed to execute '<the command>' …») quotes every argument, a value with a break across lines (主开发 r9420 F1)
function _mountFailWords(err, stderr, secret, word) {
  if (!err) return 'not mounted';
  const how = typeof err.code === 'number' ? `exit ${err.code}` : err.signal ? `ended by ${err.signal}${err.killed ? ' at its 30 s bound' : ''}`
    : /^spawn\b/.test(String(err.syscall || '')) ? `not started (${String(err.code || 'no code')})` : `ended (${String(err.code || 'no code')})`;
  const own = cutMountSecret(stderr, { word, value: secret }).trim().split('\n').filter(Boolean).pop() || '';
  return (own ? `${how} — ${own}` : how).slice(0, 160);
}

function setupOpslog(version) {
  if (!DIR) return; // feature off
  const mons = process.env.VIBESPACE_OPSLOG_CEPHFS_MONS || '';
  const done = () => fs.mkdir(DIR, { recursive: true }, () => _activate(version));
  if (!mons) return done();
  // CephFS-backed dir: kernel-mount the subtree first (idempotent). The mount
  // point usually lives under a root-owned path (e.g. /var/opslog) while the
  // server runs unprivileged, so BOTH the mkdir and the mount go through sudo
  // (fs.mkdir would EACCES). mount.ceph may print a harmless "modprobe not
  // found" line while the kernel module is already loaded — that is NOT a
  // failure (exit 0), so gate on the exit code + a /proc/mounts re-check only.
  _isMounted(DIR, (mounted) => {
    if (mounted) return _activate(version);
    const src = `${mons}:${process.env.VIBESPACE_OPSLOG_CEPHFS_PATH || '/'}`;
    const opts = `name=${process.env.VIBESPACE_OPSLOG_CEPHFS_NAME || ''},secret=${process.env.VIBESPACE_OPSLOG_CEPHFS_SECRET || ''},mds_namespace=${process.env.VIBESPACE_OPSLOG_CEPHFS_FSNAME || 'cephfs'}`;
    // Two sudo calls with plain argv (same shape as the known-good My-storage
    // cephfs mount) — no `sudo sh -c`, so a command-restricted sudoers still works.
    execFile('sudo', ['-n', 'mkdir', '-p', DIR], { timeout: 15000 }, () => {
      execFile('sudo', ['-n', 'mount', '-t', 'ceph', src, DIR, '-o', opts], { timeout: 30000 }, (err, _out, stderr) => {
        _isMounted(DIR, (nowMounted) => {
          if (!nowMounted) { console.warn('[opslog] cephfs mount failed — ops log disabled:', _mountFailWords(err, stderr, process.env.VIBESPACE_OPSLOG_CEPHFS_SECRET || '', opts)); return; }
          _activate(version);
        });
      });
    });
  });
}

module.exports = { setupOpslog };
