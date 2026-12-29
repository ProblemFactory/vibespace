#!/usr/bin/env node
// test-mount-log-place — THE LOG OF A CONNECTED STORAGE LIES BESIDE ITS CACHE (主开发 r19000, lane bl-storage; src/mounts.js _logPlace, logHome).
// The mount program writes each line straight into the file it was handed, and stands as long as the drive under it does. Where the data folder lies on a network drive the log lies beside
// the cache, on the machine's own disk; its reader and the look for a storage's program go there, and the older log stays where it lies.
//   where it lies, and that nothing of the data folder is asked for its last lines; a program started before its log moved is still this storage's; a copy of the data folder has a folder of its
//   own; no such folder to be made, a link or another user's folder in its place, the data folder on the machine's own disk, no disk of its own that stays: where it ever was. A storage that
//   is removed takes its log beside the cache along. RED: the log of another data folder, named by a copied
//   record, taken for this hub's
// The folders, the watch behind a start and the program are stand-ins; the kind of each drive is said by the leg. Run: node scripts/test-mount-log-place.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { diskAnswered } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify, ROOT = scratchDir('mount-log-place');
const { ok, report } = checker(), MC = mutantCopies('mount-log-place', REPO), MSRC = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
const CS = require(path.join(REPO, 'src/server/child-starter.js')), BOX = require(path.join(REPO, 'src/secret-box.js')), { MountManager } = require(path.join(REPO, 'src/mounts.js'));
for (const k of ['warn', 'log']) { const real = console[k]; console[k] = (...a) => { if (!a.map(String).join(' ').startsWith('[mounts]')) real(...a); }; }
const up = setInterval(() => { }, 1000);   // (the product's own timers hold no process up; a hub has others)

let worlds = 0;
/** a hub with a OneDrive and a Google Drive, connected and well. `was`: the records another hub left behind; `net`: what the machine's own disk is, beside a data folder on a network drive */
async function world(M = MountManager, was = null, net = null) {
  const data = path.join(ROOT, `w${++worlds}`, 'data'); fs.mkdirSync(path.join(data, 'bin'), { recursive: true }); fs.writeFileSync(path.join(data, 'bin', 'rclone'), 'the program');
  const off = BOX.registerVault(data, { keyFor: (name, o) => o.legacy(), state: () => 'not_set_up' }), mm = new M({ dataDir: data }), live = new Set(['od', 'gd']), w = { mm, off, live, starts: [] };
  if (net) { const root = mm._cacheRoot().root; mm._cacheFsMemo = new Map([[data, 'network'], [path.join(data, 'vfs-cache', 'od'), 'network'], [root, net], [path.join(root, 'od'), net]]); }
  const sealed = mm._enc(J({ access_token: 'made', refresh_token: 'up' }));
  mm._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'mounted', driveId: 'd1', driveType: 'personal' }, { id: 'gd', name: 'gd', type: 'drive', desired: 'mounted' });
  for (const m of mm._state.mounts) Object.assign(m, was && was.rows.find((r) => r.id === m.id), { tokenEnc: sealed });
  const at = (mp) => mm._state.mounts.find((m) => mm.pathOf(m) === mp);
  Object.assign(mm, { _rcloneFlagsHelp: '--rc-addr', _save() { }, isMounted: (m) => live.has(m.id), _daemonAlive: async (mp) => live.has((at(mp) || {}).id), _probeMountpoint: async () => ({ health: 'ok', ms: 1 }),
    _daemonPids: async () => [], _adoptable: async () => 0, _ensureMountpointDir: async () => null, _carryCache: async () => true, _lookCache: async () => { }, _waitMounted: async (m) => { live.add(m.id); return 'mounted'; },
    _rcSocketReady: () => null, _rcSocketPick: (m) => ({ path: path.join(data, `${m.id}.sock`) }) });   // never the machine's own folder of sockets
  w.here = () => CS.setChildStarter(w.starter); w.starter = { stats: () => ({}), run: async (cmd, args, o = {}) => {
    if (cmd === process.execPath) return new Promise((r) => { const c = execFile(cmd, args, { encoding: 'utf8' }, (e, stdout) => r({ started: true, code: e ? 1 : 0, stdout })); c.stdin.end(o.input || ''); });   // the look at the records of the cache on the disk, as it is: where a cache may lie hangs on it
    if (/^fusermount/.test(cmd)) { live.delete((at(args.at(-1)) || {}).id); return { started: true, code: 0 }; }
    if (cmd === 'test') return { started: true, code: 1 };   // the drive with the hub's data is well
    if (o.detach) { w.starts.push({ log: o.detach.log }); return { started: true, code: 0, pid: 7, starttime: 1 }; }
    return { started: true, code: 0, stdout: 'f.txt\n', stderr: '' }; } }; w.here();   // (one starter for all worlds: the last one made has it, `here` takes it back)
  w.od = mm._state.mounts[0]; mm._state.mounts.forEach((m) => fs.mkdirSync(mm._cacheDirOf(m), { recursive: true })); await mm._lookProg(); return w;
}
{
  const start = async (w) => { w.here(); await w.mm.unmount('od', { internal: true }); await w.mm.mount('od', { via: 'auto' }); return w.starts.at(-1).log; }, inData = (w, f = 'od.log') => path.join(w.mm.dataDir, 'mount-logs', f);
  const lay = (f, text) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  const w = await world(MountManager, null, 'local'), root = w.mm._cacheRoot().root; lay(inData(w), 'an older word\n'); const log = await start(w), dir = path.dirname(log); lay(log, 'a newer word\n');
  ok(path.dirname(dir) === root && path.basename(log) === 'od.log' && /^logs-[0-9a-f]{12}$/.test(path.basename(dir)) && (fs.statSync(dir).mode & 0o777) === 0o700 && w.od.logAt === dir && w.od.cacheDir === path.join(root, 'od'), 'the data folder on a network drive: the cache is on the machine\'s own disk, and the log beside it, in a folder of this data folder\'s own, closed to others', { log, od: w.od });
  const asked = [], open = fs.promises.open; fs.promises.open = async function (p, ...a) { asked.push(String(p)); return open.call(this, p, ...a); }; const lines = await w.mm.tailMountLog('od', 5); fs.promises.open = open;
  ok(J(lines) === J(['a newer word']) && J(asked) === J([log]) && fs.readFileSync(inData(w), 'utf8') === 'an older word\n', 'its last lines are read there, and nothing of the data folder is asked for them; the older log stays where it lies', { lines, asked });
  const mine = await w.mm._logOwners(); ok([log, `${log}.1`, inData(w)].every((f) => mine.get(f) === 'od') && mine.get(inData(w, 'gd.log')) === 'gd', 'a program is this storage\'s by either log: one started before its log moved holds the older one', [...mine.keys()]);
  const rows = JSON.parse(J(w.mm._state.mounts)), copy = await world(MountManager, { rows }, 'local'), theirs = await copy.mm._logOwners(), said2 = await copy.mm.tailMountLog('od', 5);
  ok(copy.od.logAt === dir && ![...theirs.keys()].some((f) => f.startsWith(dir)) && said2.length === 0 && await start(copy) !== log, 'a copy of the data folder, its records with it: the first one\'s log is not its own; its next start has a folder of its own', { keys: [...theirs.keys()] });
  const R = MC.load('src/mounts.js', anchored(MSRC, 'm && m.logAt && path.basename(m.logAt) === logMark(x) ? m.logAt', 'm && m.logAt ? m.logAt', 'any-folder'), 'any-folder').MountManager, r = await world(R, { rows }, 'local'); ok((await r.mm._logOwners()).get(log) === 'od', 'RED: with no look at whose folder it is, the copy takes the first one\'s log for its own');
  const shut = await world(MountManager, null, 'local'), base = shut.mm._cacheRoot().root, mk = fs.promises.mkdir; fs.promises.mkdir = async function (p, ...a) { if (/\/logs-[0-9a-f]{12}$/.test(String(p))) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return mk.call(this, p, ...a); }; const other = await start(shut); fs.promises.mkdir = mk;
  ok(other === inData(shut) && !shut.od.logAt && shut.od.cacheDir === path.join(base, 'od'), 'a folder for the caches that others of this machine use too, where none can be made for the logs: the log is in the data folder, and the storage starts', { other, od: shut.od }); shut.off();
  const taken = await world(MountManager, null, 'local'), spot = taken.mm._logPlace(path.join(taken.mm._cacheRoot().root, 'od')), far = path.join(ROOT, 'elsewhere'); fs.mkdirSync(far); fs.mkdirSync(path.dirname(spot), { recursive: true }); fs.symlinkSync(far, spot); const byLink = await start(taken); fs.rmSync(spot);
  const ls = fs.promises.lstat; fs.promises.lstat = async function (p, ...a) { const st = await ls.call(this, p, ...a); if (String(p) === spot) st.uid += 1; return st; }; const byOther = await start(taken); fs.promises.lstat = ls;
  ok(byLink === inData(taken) && byOther === inData(taken) && fs.readdirSync(far).length === 0, 'a link, or a folder of another user\'s, where the logs would lie: the log is in the data folder', { byLink, byOther });
  const own = await start(taken); lay(own, 'its words\n'); lay(`${own}.1`, 'older ones\n'); taken.here(); await taken.mm.remove('od'); await diskAnswered(); ok(!fs.existsSync(own) && !fs.existsSync(`${own}.1`) && fs.existsSync(path.dirname(own)), 'the storage is removed: its log beside the cache goes with it', { own, left: fs.readdirSync(path.dirname(own)) }); taken.off();
  const here = await world(), plain = await start(here), none = await world(MountManager, null, 'ephemeral'), kept = await start(none);
  ok(plain === inData(here) && kept === inData(none) && !here.od.logAt && !none.od.logAt, 'the data folder on the machine\'s own disk, or no disk of its own that stays: the log is where it ever was', { plain, kept });
  w.mm._cacheFsMemo.set(w.mm.dataDir, 'local'); w.mm._cacheFsMemo.set(path.join(w.mm.dataDir, 'vfs-cache', 'od'), 'local'); const back = await start(w); ok(back === inData(w) && !('logAt' in w.od), 'the data folder comes to the machine\'s own disk: the next start\'s log goes back to it', { back, od: w.od });
  for (const x of [w, copy, r, here, none]) x.off();
}
clearInterval(up);
report();
