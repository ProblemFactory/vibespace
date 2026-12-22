// vfs-cache-world — THE ONE WORLD of three fast suites (a fast row's ten seconds, 主开发 r15341; lane bl-storage, 2026-12-22): test-vfs-cache-place
// (where a cache lives), test-vfs-cache-carry (what waits is handed on) and test-vfs-cache-left (what is left behind is said, cleared, counted).
// Every line is test-vfs-cache-place's own setup, moved word for word: the strict check, the edit judged by name, the real vfsMeta bytes, a
// manager over a data dir of the suite's own, a connect that is real but for the program, the mount table and the mount point. Each suite has its
// own scratch folder and HOME, made at its load, in its own process. NOT a test-*.mjs on purpose: the tier census would demand a tier.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { folderAsRead, foldersIn, heldIn } from './cache-folder-standin.mjs';
import { noProcessPid } from './no-process.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(50); } return !!(await fn()); };

// REAL rclone vfsMeta files (rclone mount --vfs-cache-mode full --vfs-write-back 1h on a scratch local remote, this box,
// 2026-10-09): a file written through the mount (still to upload) and a file only read. Byte-for-byte, tabs included.
const META_DIRTY = "{\n\t\"ModTime\": \"2026-10-09T04:42:04.4329626-07:00\",\n\t\"ATime\": \"2026-10-09T04:42:04.433022449-07:00\",\n\t\"Size\": 6,\n\t\"Rs\": [\n\t\t{\n\t\t\t\"Pos\": 0,\n\t\t\t\"Size\": 6\n\t\t}\n\t],\n\t\"Fingerprint\": \"\",\n\t\"Dirty\": true\n}\n";
const META_CLEAN = "{\n\t\"ModTime\": \"2026-10-09T04:42:04.427219733-07:00\",\n\t\"ATime\": \"2026-10-09T04:42:04.429995683-07:00\",\n\t\"Size\": 6,\n\t\"Rs\": [\n\t\t{\n\t\t\t\"Pos\": 0,\n\t\t\t\"Size\": 6\n\t\t}\n\t],\n\t\"Fingerprint\": \"6,2026-10-09 11:42:04.28076218 +0000 UTC,175388b0347c53b5a93c13cc12efd711\",\n\t\"Dirty\": false\n}\n";

const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-vfsplace-'));
process.env.HOME = path.join(D, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
delete process.env.VIBESPACE_VFS_CACHE_DIR;
const LOCAL_ROOT = path.join(D, 'home', '.cache', 'vibespace', 'vfs-cache');

const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const DATA = path.join(D, 'data');
const mk = (MM, dataNet = true, tag = 'm', homeFs = 'local') => {
  const dataDir = path.join(DATA, tag); fs.mkdirSync(dataDir, { recursive: true });
  const g = new MM({ dataDir, broadcast: () => {} });
  g._cacheFs = (d) => (dataNet && (d === dataDir || d.startsWith(dataDir + '/'))) ? 'network' : d.startsWith(path.join(D, 'home')) ? homeFs : 'local';
  return g;
};
const CARRY = require(path.join(REPO, 'src/vfs-cache-carry.js'));

const CS = require(path.join(REPO, 'src/server/child-starter.js')), realStarter = CS.childStarter();
const S3_FLAG = '--s3-use-accept-encoding-gzip=false', S3_SWITCH = '--s3-sign-accept-encoding=false';   // what the product hands an S3 storage: the flag both programs know, the switch the newer one alone knows (`knows`)
/** a real manager whose connect runs whole but for the program, the mount table and the mount point: `starts` = what the program found where it
 *  opens its folder; `asks` = the cache child's acts, in order; `answer(act, ask)` = the child's answer in place of its own; `nameOf` = the folder
 *  a start of today's record opens, without the S3 switch or with it, signed by V4 or by V2 */
const world = (MM, tag) => {
  const g = mk(MM, false, 'carry-' + tag), up = new Set(), starts = [], asks = [];
  Object.assign(g, { _adoptable: async () => 0, _ensureMountpointDir: async () => null, _rcloneFlagsReady: async () => true, _rcloneHasFlag: (f) => f === 'use-accept-encoding-gzip' || (w.knows && f === 's3-sign-accept-encoding'), _rcloneSupportsAcceptEncodingFlag: () => true, _rcloneVersion: async () => null, _daemonAlive: async () => false,
    _rcloneProbeRun: async () => ({ started: true, code: 0, stdout: '', stderr: '' }), _rcSocketReady: () => null, rcloneBin: () => 'rclone', _seedDaemonId: () => { }, _afterMounted: async () => true, isMounted: (m) => up.has(m.id) });
  g._watchStart = async (m, mp) => { if (w.down) return false; up.add(m.id); return g._startSettled(m, mp, 'mounted'); };   // down: the program starts and its mount never comes up
  const w = { g, starts, asks, answer: null, child: null, down: false, knows: false, gone: (id) => { up.delete(id); g._bumpGen(id); }, look: (id) => { const l = g._cacheLooks && g._cacheLooks.get(id); return l && l.run; } };
  w.s3 = (name, more = {}) => g.add({ type: 's3', name, endpoint: 'https://s3.example', bucket: 'shelf', accessKey: 'A1', secretKey: 'one', ...more });
  w.sign = (id, key) => { const m = g._get(id); m.accessKey = key; m.secretKeyEnc = g._enc('secret of ' + key); };
  w.dir = (id) => g._cacheDirOf(g._get(id));
  w.nameOf = (id, { bare = false, v2 = false } = {}) => CARRY.folderName({ ...g._rcloneFor(g._get(id)).env, ...(v2 ? { RCLONE_CONFIG_VS_V2_AUTH: 'true' } : {}) }, bare ? [S3_FLAG, S3_SWITCH] : [S3_FLAG]);
  w.connect = async (id, { opens = null } = {}) => {
    const from = starts.length, m = g._get(id); up.delete(id); asks.length = 0;
    CS.setChildStarter({ run: (cmd, args, o) => {
      if (!(o && o.detach)) {
        const at = args.findIndex((a) => /vfs-cache-child/.test(a)), own = at >= 0, ask = () => realStarter.run(cmd, own && w.child ? args.map((a, i) => (i === at ? w.child : a)) : args, o);
        if (own) asks.push(args[at + 1]);
        return own && w.answer ? Promise.resolve(w.answer(args[at + 1], ask)) : ask();
      }
      const dir = args[args.indexOf('--cache-dir') + 1], name = opens || folderAsRead(o.env, args, o.env.RCLONE_CONFIG_VS_TYPE), root = args.find((a) => a.startsWith('VS:')).slice(3);
      starts.push({ name, root, stood: foldersIn(dir), waits: heldIn(dir, name, root, 'waits.txt') });
      for (const t of ['vfs', 'vfsMeta']) { if (fs.existsSync(path.join(dir, t))) fs.chmodSync(path.join(dir, t), 0o700); fs.mkdirSync(path.join(dir, t, name, root), { recursive: true }); }
      return Promise.resolve({ started: true, detached: true, pid: noProcessPid(), starttime: null });
    } });
    const r = await g._mountInner(id); await w.look(id);
    return { r, start: starts[from] || null, starts: starts.length - from, error: g._errors.get(id) || null, note: m.cacheNote, left: g.list().find((x) => x.id === id).cacheLeft, asks: [...asks] };
  };
  return w;
};
const put = (dir, folder, root, name, meta, body = 'mine') => { for (const [t, text] of [['vfs', body], ['vfsMeta', meta]]) { if (text === null) continue; const f = path.join(dir, t, folder, root, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); } };
/** the folders' names are not read (no answer in time), every other act is the child's own */
const deaf = (act, ask) => (act === 'names' ? { started: true, timedOut: true } : ask());

export { REPO, require, pass, fail, ok, editAnchor, sleep, until, META_DIRTY, META_CLEAN, D, LOCAL_ROOT, S3_SWITCH, MountManager, CARRY, CS, realStarter, mk, world, put, deaf, folderAsRead, foldersIn, heldIn };
