#!/usr/bin/env node
// THE rclone mount argv (lane mount-argv-dir-cache, owner 2026-10-09 — the OneDrive disconnect forensics):
// src/mount-argv.js is ONE PURE builder the hub (MountManager._mountArgv) and the device pull mount
// (device-mount.js pullMountArgs) both call; the directory cache is a ROW fact with rclone's poll < ttl law.
//   ① the production OneDrive argv (measured, wf_629c8ad8) is the FIXTURE: every token identical but the moved cells
//   ② the dirCache census: every rclone row declares it, poll < ttl, only a ChangeNotify backend's row declares poll
//   ③ the s3 proxy-signing flag only on an s3 backend; a CHILD builds from its parent's row (drive child: no s3 flag)
//   ④ the rc socket: never under the data dir, never on a network fs, sun_path bound, hasFlag gated, stale file removed
//   ⑤ the twin: the device pull mount = today's argv; both sides give the same cells for the same row; no mount flag
//     literal outside src/mount-argv.js
//   ⑥ the log survives a remount (append, a marker per spawn, 1 MB rotate, a bounded tail)
//   ⑦ _rcStats over a fake rclone: parsed JSON, a 2 s-style bound, no socket = {error}
//   ⑧ patched-copy controls: poll ≥ ttl ⇒ red; a child built from rowOf(child) ⇒ red; the log opened 'w' ⇒ red
// B-069b (lane mount-argv-vsdav-twin) — the ssh-host push mount (machine-mounts.js, a `sh -c` line on the user's machine)
// is the THIRD caller of the builder:
//   ⑩ its row's cells (daemon + log file, the vfs / dir-cache cells, the macOS volname, the nfs rung) + shellWords
//     round-tripped through a real sh
//   ⑪ byte parity: the REAL mountPush (stubbed _run) vs the base's hand-built line, both run by sh into a fake rclone
//     that records its argv + env — the same words in the same order (Linux, macOS fuse + nfs); a `'` in the folder
//     broke the old line, the new one hands the word over intact
//   ⑫ the drift census over every src/ module (agentd included): no rclone mount flag, `rclone … mount` shell line or
//     mount subcommand cell outside src/mount-argv.js — twin-sets = 0, re-measured every run; planted controls red
// B-1754 (lane nl-mounts, 主开发 r5717) — the push mount's share pass rides the run's INPUT, the machine's sh reads it:
//   ⑪ restated: the line is fed its input (the pass) and rclone still gets the same words + the same env
//   ⑬ both roads (ssh through a stand-in ssh that runs the remote line under a real sh; the device road through a stand-in
//     device), Linux and macOS (nfs refused ⇒ mount_webdav): the made-up pass is in NO argument list of any process
//     but mount_webdav's own (its manual's one road: the URL — the census's named row), and rclone / mount_webdav
//     RECEIVE it; the run's door refuses a secret in the words before any process starts; RED: the release's lines.
//     Windows (B-1754 (3)): the device road hands the pass in cmd's ENV (net use takes it in its words alone — the census's
//     named row; cmd's %VS_PASS% substitution is Microsoft's documented one, no cmd.exe here); a machine reached by ssh
//     alone is refused by name, the pass revoked, no run of net use made
//   ⑬c B-dfaf (主开发 r5954): a Windows push mount's mount point is the drive letter net use's answer names (any language);
//     a letter not known (none named; a release-made posix path) is said on the row, and Unmount runs nothing there and says so
//   ⑬b B-1754's follow (主开发 r5828): a re-mount the new mount would refuse keeps the row (refused before anything is undone); a
//     PAIRED machine whose link did not answer is told so (never «pair it»); a link that dropped after net use was asked keeps
//     the pass and says the state; rclone's and net use's failure words hold no pass; the device's act line never names a
//     run's env; the run's door itself; the machine kind (a run that did not answer is unknown, never Windows) — each with its red
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf as verdictOfGuard, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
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
const A = require(path.join(REPO, 'src/mount-argv.js'));
const PROV = require(path.join(REPO, 'src/mount-providers/index.js'));
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const DM = require(path.join(REPO, 'src/device-mount.js'));
const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-margv-'));
const RCLONE_1693 = ['vfs-fast-fingerprint', 'vfs-read-ahead', 'use-accept-encoding-gzip', 'rc-addr', 'disable-http2'];   // of what v1.69.3 knows, and v1.76.1 too (disable-http2: fs/config.go «disable_http2» at both tags)

function makeMgr(MM, tag, recs, flags = RCLONE_1693) {
  const dataDir = path.join(D, 'data-' + tag); fs.mkdirSync(dataDir, { recursive: true });
  const mgr = new MM({ dataDir, broadcast: () => {} });
  mgr._rcloneHasFlag = (f) => flags.includes(f);
  for (const r of recs) mgr._state.mounts.push({ desired: 'unmounted', ...r });
  return mgr;
}
const argvOf = (mgr, id, o = {}) => mgr._mountArgv(mgr._get(id), { remote: 'VS:', mp: '/MP', cacheDir: '/CACHE', ...o });
const cell = (args, flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const S3F = '--s3-use-accept-encoding-gzip=false';

try {
  console.log('① the production OneDrive argv is the fixture');
  const FIXTURE = 'mount VS: /MP --vfs-cache-mode full --cache-dir /CACHE --vfs-cache-max-size 10G --vfs-cache-max-age 168h --vfs-cache-poll-interval 1m --vfs-write-back 5s --buffer-size 16M --timeout 60s --contimeout 15s --low-level-retries 10 --retries 3 --dir-cache-time 30s --log-level NOTICE --vfs-fast-fingerprint --vfs-read-ahead 128M'.split(' ');
  const mgr = makeMgr(MountManager, 'main', [
    { id: 'od', name: 'od', type: 'onedrive' }, { id: 'gd', name: 'gd', type: 'drive' },
    { id: 'gdc', name: 'gdc', parentId: 'gd', remotePath: 'Shared' }, { id: 's3p', name: 's3p', type: 's3', bucket: 'b' },
    { id: 's3c', name: 's3c', parentId: 's3p', bucket: 'c' }, { id: 'rs3', name: 'rs3', type: 'rclone', rcloneType: 's3' },
    { id: 'rlo', name: 'rlo', type: 'rclone', rcloneType: 'local' }, { id: 'ro', name: 'ro', type: 'webdav', mode: 'ro' },
    { id: 'odc', name: 'odc', parentId: 'od', remotePath: 'Docs' }, { id: 'odro', name: 'odro', type: 'onedrive', mode: 'ro' },   // B-edbe: a OneDrive CHILD, a read-only OneDrive
  ]);
  const SOCK = '/run/user/1/vibespace-mounts/od.sock', od = argvOf(mgr, 'od', { rcSocket: SOCK });   // with its control socket, as the hub starts it (r19047: a program that cannot be told to forget keeps its listings an hour)
  const moved = FIXTURE.slice(); moved.splice(moved.indexOf('--dir-cache-time'), 2, '--dir-cache-time', '24h', '--poll-interval', '1m', '--tpslimit', '2', '--tpslimit-burst', '4', '--disable-http2');
  const RC = ['--rc', '--rc-addr', `unix://${SOCK}`, '--rc-no-auth'], hour = moved.map((x) => (x === '24h' ? '1h' : x));
  ok(JSON.stringify(argvOf(mgr, 'od')) === JSON.stringify(hour), '① …and one with no control socket: the same tokens, its listings kept 1h (r19047)', JSON.stringify(argvOf(mgr, 'od')));
  ok(JSON.stringify(od) === JSON.stringify([...moved, ...RC]), '① onedrive: every production token identical, only --dir-cache-time 30s → 24h (r19000; 1h since B-edbe, 5m before), + --poll-interval 1m, + the cap --tpslimit 2 --tpslimit-burst 4 (B-edbe; its burst 4 since r10315), + --disable-http2 (r10195: HTTP/1.1 by default), + its control socket', JSON.stringify(od));
  ok(cell(argvOf(mgr, 'od', { rcSocket: null }), '--log-level') === 'NOTICE' && !od.includes('--log-file'), '① --log-level stays NOTICE (the owner\'s log volume), no --log-file (stdio append)');
  mgr._getSetting = (k) => (k === 'mounts.vfsCacheMaxSizeGB' ? 25 : undefined);
  ok(cell(argvOf(mgr, 'od'), '--vfs-cache-max-size') === '25G', '① the cache budget setting still reaches the argv');
  mgr._getSetting = () => undefined;
  const old = makeMgr(MountManager, 'old', [{ id: 'od', name: 'od', type: 'onedrive' }], []);
  const odOld = argvOf(old, 'od', { rcSocket: '/run/user/1/vibespace-mounts/od.sock' });
  ok(cell(odOld, '--vfs-cache-mode') === 'writes' && !odOld.includes('--vfs-fast-fingerprint') && !odOld.includes('--vfs-read-ahead') && !odOld.includes('--rc'), '① an rclone without the flags gets none of them (writes cache, no rc)', JSON.stringify(odOld));

  console.log('② the directory cache is a row fact');
  const census = (rows) => rows.flatMap((r) => {
    if (r.rclone === false) return r.dirCache ? [`${r.id}: no rclone, yet a dirCache`] : [];
    if (!r.dirCache) return [`${r.id}: an rclone row without dirCache`];
    const d = A.dirCacheOf(r), bad = [];
    if (!d.ok) bad.push(`${r.id}: ${d.why}`);
    if (d.poll && !A.CHANGE_NOTIFY_BACKENDS.includes(r.rcloneType)) bad.push(`${r.id}: declares poll but ${r.rcloneType || 'its backends'} has no ChangeNotify`);
    return bad;
  });
  ok(census(PROV.rows).length === 0, `② every rclone row declares dirCache, poll < ttl, poll only on a ChangeNotify row (${PROV.rows.length} rows)`, census(PROV.rows).join('; '));
  ok(JSON.stringify(PROV.byId.onedrive.dirCache) === '{"ttl":"24h","poll":"1m","stale":"24h"}' && JSON.stringify(PROV.byId.drive.dirCache) === '{"ttl":"5m","poll":"1m"}', '② onedrive = {24h, 1m, not trusted behind 24h of silence} (r19000; test-mount-day-listings); drive = {5m, 1m} (rclone\'s own defaults for a polling backend — unchanged)');
  ok(verdictOfGuard(PROV.rows.filter((r) => r.rclone !== false && !['onedrive', 'drive'].includes(r.id)).every((r) => JSON.stringify(r.dirCache) === '{"ttl":"30s"}')), '② every other rclone row = {ttl: 30s}, no poll');
  for (const [id, ttl, poll] of [['od', '24h', '1m'], ['gd', '5m', '1m'], ['s3p', '30s', null], ['rlo', '30s', null], ['ro', '30s', null]]) {
    const a = argvOf(mgr, id, { rcSocket: SOCK });
    ok(cell(a, '--dir-cache-time') === ttl && cell(a, '--poll-interval') === poll, `② ${id}: --dir-cache-time ${ttl}${poll ? ' --poll-interval ' + poll : ', no --poll-interval'}`, JSON.stringify(a));
  }
  ok(A.dirCacheOf({}).ttl === '30s' && A.dirCacheOf({ dirCache: { ttl: '5m', poll: '5m' } }).ok === false && A.dirCacheOf({ dirCache: { ttl: 'soon' } }).ok === false, '② the judge: an undeclared row = 30s; poll = ttl is refused; a non-duration is refused');

  console.log('②b the request-rate cap is a row fact too (B-edbe — the owner\'s word for OneDrive, 主开发 r7284)');
  // THE TABLE, pinned whole: every rclone row's [ttl, poll, tps, burst] as THE builder writes them — only OneDrive moved
  const tableOf = (AA, rows) => Object.fromEntries(rows.filter((r) => r.rclone !== false).map((r) => {
    let a = []; try { a = AA.rcloneMountArgs({ row: r, remote: 'VS:', mountpoint: '/m', cacheDir: '/c', rcSocket: SOCK, hasFlag: (f) => f === 'rc-addr' }); } catch (e) { a = ['THREW', String(e && e.message)]; }
    return [r.id, [cell(a, '--dir-cache-time'), cell(a, '--poll-interval'), cell(a, '--tpslimit'), cell(a, '--tpslimit-burst')]];
  }));
  const WANT = Object.fromEntries(PROV.rows.filter((r) => r.rclone !== false).map((r) => [r.id, r.id === 'onedrive' ? ['24h', '1m', '2', '4'] : r.id === 'drive' ? ['5m', '1m', null, null] : ['30s', null, null, null]]));
  const T = tableOf(A, PROV.rows);
  ok(JSON.stringify(T) === JSON.stringify(WANT) && Object.keys(WANT).length >= 6, `②b THE TABLE (${Object.keys(WANT).length} rclone rows): onedrive 24h · 1m · 2 · 4; drive 5m · 1m, no cap; every other row 30s, no poll, no cap — no other row moved`, JSON.stringify(T));
  ok(JSON.stringify(PROV.byId.onedrive.rate) === '{"tps":2,"burst":4}' && verdictOfGuard(PROV.rows.filter((r) => r.id !== 'onedrive').every((r) => r.rate === undefined)), '②b ONE place: the onedrive row\'s `rate: {tps: 2, burst: 4}`; no other row declares one');
  // every road of a OneDrive mount carries both cells: the hub's MountManager._mountArgv → rcloneMountArgs (its cached-mount branch)
  // for the storage itself, a CHILD (the manager hands it its PARENT's row) and a read-only one
  const rateCells = (a) => [cell(a, '--tpslimit'), cell(a, '--tpslimit-burst'), cell(a, '--dir-cache-time'), cell(a, '--poll-interval')].join(' ');
  const roads = Object.fromEntries(['od', 'odc', 'odro'].map((id) => [id, argvOf(mgr, id, { rcSocket: SOCK })]));
  ok(gateOf(Object.values(roads).every((a) => rateCells(a) === '2 4 24h 1m')) && gateOf(roads.odro.includes('--read-only')) && !roads.od.includes('--read-only'),
    '②b every road of a OneDrive mount carries the cap and the cache — the storage, its CHILD (parentId, no type: its parent\'s row) and a READ-ONLY one, each through MountManager._mountArgv → rcloneMountArgs', JSON.stringify(Object.fromEntries(Object.entries(roads).map(([k, a]) => [k, rateCells(a)]))));
  ok(verdictOfGuard(['gd', 'gdc', 's3p', 'rlo', 'ro'].every((id) => !argvOf(mgr, id).includes('--tpslimit'))), '②b no cap on Google Drive, its child, s3, a raw rclone record or webdav');
  ok(A.rateOf({}) === null && A.rateOf({ rate: { tps: 0, burst: 20 } }).ok === false && A.rateOf({ rate: { tps: 2, burst: 1.5 } }).ok === false && A.rateArgs({ rate: { tps: -1, burst: 20 } }).length === 0 && A.rateArgs({ rate: { tps: 0.5, burst: 1 } }).join(' ') === '--tpslimit 0.5 --tpslimit-burst 1',
    '②b the judge: no cell ⇒ no cap; a tps ≤ 0 or a burst not a whole number ≥ 1 ⇒ refused and nothing written; a sound cell ⇒ its two flags');

  console.log('③ the s3 flag only on an s3 backend; a child builds from its parent\'s row');
  for (const id of ['od', 'gd', 'rlo', 'ro']) ok(!argvOf(mgr, id).includes(S3F), `③ ${id}: no s3 flag`);
  ok(gateOf(argvOf(mgr, 's3p').includes(S3F)) && verdictOfGuard(argvOf(mgr, 'rs3').includes(S3F)), '③ s3 row + a raw rclone s3 record: the s3 flag');
  const nos3 = makeMgr(MountManager, 'nos3', [{ id: 's', name: 's', type: 's3' }], ['vfs-fast-fingerprint']);
  ok(!argvOf(nos3, 's').includes(S3F), '③ an rclone without the flag never gets it (hasFlag gates)');
  const gdc = argvOf(mgr, 'gdc');
  ok(!gdc.includes(S3F) && cell(gdc, '--dir-cache-time') === '5m' && cell(gdc, '--poll-interval') === '1m', '③ a drive CHILD (parentId, no type): no s3 flag, its parent\'s 5m / 1m (/mnt/gdrive_39ai_shared)', JSON.stringify(gdc));
  ok(verdictOfGuard(argvOf(mgr, 's3c').includes(S3F)), '③ an s3 child keeps the s3 flag');
  // r15207 (lane bl-storage): the newer switch, for a program that knows it and a start that may have it (`bare`) — right behind the other flag, nothing else moved
  const BARE = '--s3-sign-accept-encoding=false', newer = makeMgr(MountManager, 's3new', [{ id: 's', name: 's', type: 's3' }, { id: 'c', name: 'c', parentId: 's' }, { id: 'r', name: 'r', type: 'rclone', rcloneType: 's3' }, { id: 'wd', name: 'wd', type: 'webdav' }], [...RCLONE_1693, 's3-sign-accept-encoding']);
  ok(['s', 'c', 'r'].every((id) => { const on = argvOf(newer, id, { bare: true }), off = argvOf(newer, id); return on[on.indexOf(S3F) + 1] === BARE && on.filter((w) => w !== BARE).join(' ') === off.join(' ') && !off.includes(BARE); }), '③ v1.76.1\'s own switch: an s3 storage, its child and a raw s3 record carry it once, right behind the flag, at a start that may have it — and not at one that may not');
  ok(argvOf(newer, 'wd', { bare: true }).every((w) => !w.startsWith('--s3-')) && !argvOf(mgr, 's3p', { bare: true }).includes(BARE), '③ …never on another kind of storage, never for a program that does not know it');
  ok(gateOf(argvOf(mgr, 'ro').includes('--read-only')) && !argvOf(mgr, 'od').includes('--read-only'), '③ mode ro ⇒ --read-only, rw ⇒ none');

  console.log('④ the rc socket');
  const run = path.join(D, 'run'); fs.mkdirSync(run, { mode: 0o700 });
  const pk = A.rcSocketPath({ id: 'od', dataDir: '/srv/data', xdgRuntimeDir: run, uid: 1000 });
  ok(pk.path === path.join(run, 'vibespace-mounts', 'od.sock') && pk.via === 'runtime-dir', '④ $XDG_RUNTIME_DIR/vibespace-mounts/<id>.sock', JSON.stringify(pk));
  const under = A.rcSocketPath({ id: 'od', dataDir: '/srv/data', xdgRuntimeDir: '/srv/data/run', uid: 1000, tmpBase: '/tmp' });
  ok(under.path === '/tmp/vs-mounts-1000/od.sock' && under.via === 'tmp', '④ a runtime dir under the data dir is skipped (the tmp rung)', JSON.stringify(under));
  const netfs = A.rcSocketPath({ id: 'od', dataDir: '/d', xdgRuntimeDir: '/run/user/1', uid: 1, network: () => true });
  ok(netfs.path === null && verdictOfGuard(/network filesystem/.test(netfs.why)), '④ every rung on a network filesystem ⇒ no socket, refused by name', netfs.why);
  const both = A.rcSocketPath({ id: 'od', dataDir: '/tmp', xdgRuntimeDir: '', uid: 1, tmpBase: '/tmp' });
  ok(both.path === null && verdictOfGuard(/under the data dir/.test(both.why)), '④ nothing outside the data dir ⇒ no socket', both.why);
  ok(A.rcSocketPath({ id: 'od', xdgRuntimeDir: '/' + 'x'.repeat(100), uid: 1 }).via === 'tmp' && A.rcSocketPath({ id: '../od' }).path === null, '④ the 107-byte sun_path bound skips a long rung; an id that is not a file name has no socket');
  for (const [name, o, want] of [['hasFlag', { rcSocket: '/r/x.sock' }, true], ['no rc-addr flag', { rcSocket: '/r/x.sock', hasFlag: () => false }, false], ['under dataDir', { rcSocket: '/d/x.sock', dataDir: '/d' }, false]]) {
    const a = A.rcloneMountArgs({ row: PROV.byId.onedrive, remote: 'VS:', mountpoint: '/m', cacheDir: '/c', hasFlag: (f) => RCLONE_1693.includes(f), ...o });
    const has = a.join(' ').endsWith(`--rc --rc-addr unix://${o.rcSocket} --rc-no-auth`);
    ok(has === want, `④ builder, ${name}: ${want ? 'the rc cells' : 'no --rc'}`, a.slice(-4).join(' '));
  }
  const env0 = process.env.XDG_RUNTIME_DIR;
  process.env.XDG_RUNTIME_DIR = run;
  try {
    const sock = mgr._rcSocketReady(mgr._get('od'));
    ok(sock === path.join(run, 'vibespace-mounts', 'od.sock') && (fs.statSync(path.dirname(sock)).mode & 0o777) === 0o700, '④ _rcSocketReady: the dir created 0700 (sock-path\'s verdict)', sock);
    fs.writeFileSync(sock, 'stale');
    ok(mgr._rcSocketReady(mgr._get('od')) === sock && !fs.existsSync(sock), '④ a dead daemon\'s socket file is removed before the spawn (v1.69.3: "address already in use" kills the mount)');
    fs.chmodSync(path.dirname(sock), 0o755);
    ok(mgr._rcSocketReady(mgr._get('od')) === null, '④ a dir with group/other bits ⇒ no rc for this daemon (the mount still spawns)');
    fs.chmodSync(path.dirname(sock), 0o700);
    ok(old._rcSocketReady(old._get('od')) === null, '④ an rclone without --rc-addr ⇒ null');
    ok(MountManager._onNetworkFs(run) === false && MountManager._onNetworkFs(path.join(run, 'not', 'yet')) === false, '④ statfs: the scratch runtime dir is local (a missing dir asks its nearest ancestor)');
  } finally { if (env0 === undefined) delete process.env.XDG_RUNTIME_DIR; else process.env.XDG_RUNTIME_DIR = env0; }

  console.log('⑤ the twin: hub and device call the ONE builder');
  ok(JSON.stringify(DM.pullMountArgs('/m')) === JSON.stringify(['mount', 'vsdev:', '/m', '--read-only', '--dir-cache-time', '5s', '--vfs-cache-mode', 'minimal', '--timeout', '30s', '--contimeout', '10s', '--attr-timeout', '1s'])
    && JSON.stringify(DM.pullMountArgs('/m', '/c').slice(-2)) === '["--cache-dir","/c"]', '⑤ the device pull argv is today\'s, token for token (+ --cache-dir when given)');
  ok(gateOf(A.dirCacheOf(DM.PULL_ROW).ok) && !DM.PULL_ROW.dirCache.poll && census([{ ...DM.PULL_ROW, rcloneType: 'webdav' }]).length === 0, '⑤ the pull row passes the census (webdav: no poll; 5 s = the held-file tick)');
  const CELLS = ['--dir-cache-time', '--poll-interval', '--rc-addr'];
  const drift = [...PROV.rows.filter((r) => r.rclone !== false), DM.PULL_ROW].filter((r) => {
    const o = { remote: 'VS:', mountpoint: '/m', cacheDir: '/c', hasFlag: () => true, rcSocket: '/r/s.sock' };
    const hub = A.rcloneMountArgs({ ...o, row: { ...r, pull: false } }), dev = A.rcloneMountArgs({ ...o, row: { ...r, pull: true } });
    return CELLS.some((c) => cell(hub, c) !== cell(dev, c));
  }).map((r) => r.id);
  ok(drift.length === 0, '⑤ for the same row, the hub and the device shapes carry the same dirCache + rc cells', drift.join());
  const FLAGS = ['--dir-cache-time', '--poll-interval', '--vfs-cache-mode', '--log-level', '--rc-addr', '--cache-dir', '--vfs-cache-max-size', '--attr-timeout', '--tpslimit', '--tpslimit-burst'];
  const codeOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  const strays = ['src/mounts.js', 'src/device-mount.js'].flatMap((f) => FLAGS.filter((fl) => codeOf(f).includes(`'${fl}'`)).map((fl) => `${f} ${fl}`));
  ok(strays.length === 0, '⑤ no mount flag literal in src/mounts.js or src/device-mount.js — only src/mount-argv.js writes them', strays.join(', '));
  ok(verdictOfGuard(FLAGS.filter((fl) => fl !== '--attr-timeout').every((fl) => codeOf('src/mount-argv.js').includes(`'${fl}'`))), '⑤ (census scope: the builder holds every one of them)');

  console.log('⑥ the log survives a remount');
  const logOf = (g, id) => fs.readFileSync(path.join(g._logDir, id + '.log'), 'utf8');
  // the log as a start opens it: the path the manager judged, its marker and its bound (src/mounts.js _mountInner), opened by src/server/child-starter.js
  const CS_REL = 'src/server/child-starter.js', CSM = require(path.join(REPO, CS_REL));
  const say = async (g, id, line, M = CSM) => { const h = await M.openStartLog({ log: g._mountLogFile(id), mark: `${MountManager.LOG_MARK} ${new Date().toISOString()}`, rotateAt: A.LOG_ROTATE_BYTES }, 20000); await h.write(line + '\n'); await h.close(); };
  await say(mgr, 'od', 'CRITICAL: daemon 1 last words'); await say(mgr, 'od', 'NOTICE: daemon 2 up');
  ok(verdictOfGuard(/daemon 1 last words[\s\S]*daemon 2 up/.test(logOf(mgr, 'od'))), '⑥ the previous daemon\'s last line is still in the log after a remount');
  const cur = await mgr.tailMountLog('od', 2, { current: true }), three = await mgr.tailMountLog('od', 3);
  ok(cur.join('|') === 'NOTICE: daemon 2 up', '⑥ tail {current}: the newest daemon\'s lines only (the start verdict reads this)', cur.join('|'));
  ok(gateOf(three.some((l) => l.includes('daemon 1 last words'))) && verdictOfGuard(three.some((l) => l.startsWith(MountManager.LOG_MARK))), '⑥ tail: the dead daemon\'s last words + the spawn marker');
  fs.appendFileSync(path.join(mgr._logDir, 'od.log'), ('x'.repeat(99) + '\n').repeat(11000));
  const t0 = await mgr.tailMountLog('od', 4);
  ok(t0.length === 4 && verdictOfGuard(t0.every((l) => l === 'x'.repeat(99))), '⑥ the tail is a bounded read of a 1 MB log');
  await say(mgr, 'od', 'NOTICE: daemon 3 up');
  ok(fs.statSync(path.join(mgr._logDir, 'od.log.1')).size > A.LOG_ROTATE_BYTES && gateOf(/daemon 1 last words/.test(fs.readFileSync(path.join(mgr._logDir, 'od.log.1'), 'utf8'))) && logOf(mgr, 'od').split('\n').length === 3, '⑥ past 1 MB the log rotates to <id>.log.1 before the spawn (nothing of it lost)');
  ok((await mgr.tailMountLog('nope', 5)).length === 0, '⑥ no log ⇒ []');

  console.log('⑦ _rcStats over a fake rclone');
  const FAKE = path.join(D, 'rclone');
  // the hang knob is a FILE (lane spawn-env-debts): the rc child's env is BUILT (rcloneEnv) — a test's own name never reaches it
  fs.writeFileSync(FAKE, '#!/bin/bash\n[ "$1" = rc ] || exit 2\n[ "$2" = --unix-socket ] || exit 3\n[ -e "' + path.join(D, 'hang') + '" ] && sleep 5\ncase "$4" in core/stats) echo \'{"bytes": 7, "errors": 1}\';; vfs/queue) echo \'{"queue": [{"name": "a.txt"}]}\';; *) exit 4;; esac\n', { mode: 0o755 });
  mgr.rcloneBin = () => FAKE;
  process.env.XDG_RUNTIME_DIR = run;
  try {
    ok(verdictOfGuard(/no rc socket/.test((await mgr._rcStats(mgr._get('od'))).error || '')), '⑦ no socket ⇒ {error}, no child');
    const sp = mgr._rcSocketPick(mgr._get('od')).path;
    const srv = net.createServer(); await new Promise((r) => srv.listen(sp, r));
    try {
      const st = await mgr._rcStats(mgr._get('od'));
      ok(st.stats?.bytes === 7 && st.queue?.queue?.[0]?.name === 'a.txt', '⑦ core/stats + vfs/queue parsed', JSON.stringify(st));
      fs.writeFileSync(path.join(D, 'hang'), '');
      const t1 = Date.now(), h = await mgr._rcStats(mgr._get('od'), 300);
      // the bound's own word (lane wall-clock-ratchet-down: `< 2500 ms` judged the machine): the 300 ms kill answered —
      // the fake left to run would print its stats after 5 s, no error; the ms are information
      ok(gateOf(/no answer in 300 ms/.test(h.error || '')) && !h.stats, '⑦ a daemon that does not answer ⇒ {error} from the bound\'s own kill', `${h.error} ${Date.now() - t1} ms`);
      fs.rmSync(path.join(D, 'hang'), { force: true });
    } finally { srv.close(); }
  } finally { if (env0 === undefined) delete process.env.XDG_RUNTIME_DIR; else process.env.XDG_RUNTIME_DIR = env0; }

  console.log('⑧ patched-copy controls');
  const MC = mutantCopies('mount-argv', REPO);
  const odSrc = fs.readFileSync(path.join(REPO, 'src/mount-providers/onedrive.js'), 'utf8');
  const POLL = "dirCache: { ttl: '24h', poll: '1m', stale: '24h' }";
  ok(odSrc.split(POLL).length === 2, '⑧ control anchor: the onedrive dirCache cell exists once');
  const odMut = require(MC.write('src/mount-providers/onedrive.js', editAnchor(odSrc, POLL, "dirCache: { ttl: '1m', poll: '1m' }", "src/mount-providers/onedrive.js"), 'poll'));
  ok(census([odMut]).length === 1, '⑧ NEGATIVE CONTROL: a cache no longer than its poll (1m under a 1 m poll) ⇒ the census is red (the file\'s rule: poll < ttl)', census([odMut]).join());
  // B-edbe's reds: the cap on EVERY row (a builder copy) ⇒ the table moves; the onedrive row WITHOUT its cap ⇒ its roads lack it
  const argvSrc = fs.readFileSync(path.join(REPO, 'src/mount-argv.js'), 'utf8');
  const RATE_CALL = '...dirCacheArgs(row), ...rateArgs(row),';
  const capAll = require(MC.write('src/mount-argv.js', editAnchor(argvSrc, RATE_CALL, "...dirCacheArgs(row), '--tpslimit', '2', '--tpslimit-burst', '20',", 'src/mount-argv.js'), 'capall'));
  const Tall = tableOf(capAll, PROV.rows);
  ok(JSON.stringify(Tall) !== JSON.stringify(WANT) && gateOf(Tall.drive) && Tall.drive[2] === '2', '⑧ NEGATIVE CONTROL: the cap written on every row (a copy of the builder) ⇒ the pinned table is red (drive gets 2 · 20)', JSON.stringify(Tall.drive));
  const RATE_CELL = '  rate: { tps: 2, burst: 4 },\n';
  const noCap = require(MC.write('src/mount-providers/onedrive.js', editAnchor(odSrc, RATE_CELL, '', 'src/mount-providers/onedrive.js'), 'nocap'));
  const Tno = tableOf(A, [noCap]);
  ok(gateOf(Tno.onedrive) && Tno.onedrive[2] === null && JSON.stringify(Tno.onedrive) !== JSON.stringify(WANT.onedrive), '⑧ NEGATIVE CONTROL: the onedrive row without its cap (a copy) ⇒ its argv lacks --tpslimit — the table is red', JSON.stringify(Tno.onedrive));
  const mSrc = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
  const EFF = 'const conn = this._connOf(m), row = rowFor(this, m);';
  const cSrc = fs.readFileSync(path.join(REPO, CS_REL), 'utf8'), OPEN = "const h = await fs.promises.open(file, 'a');";
  ok(mSrc.split(EFF).length === 2 && cSrc.split(OPEN).length === 2, '⑧ control anchors: the effective-row line and the append open exist once');
  const childMut = makeMgr(require(MC.write('src/mounts.js', editAnchor(mSrc, EFF, 'const conn = this._connOf(m), row = rowOf(m);', "src/mounts.js"), 'child')).MountManager, 'mutc',
    [{ id: 'gd', name: 'gd', type: 'drive' }, { id: 'gdc', name: 'gdc', parentId: 'gd' }]);
  const gm = argvOf(childMut, 'gdc');
  ok(gateOf(gm.includes(S3F)) && cell(gm, '--dir-cache-time') === '30s', '⑧ NEGATIVE CONTROL: a child built from rowOf(child) gets the s3 flag and the s3 row\'s 30 s (red)', JSON.stringify(gm));
  const logMut = makeMgr(MountManager, 'mutw', []), CSW = require(MC.write(CS_REL, editAnchor(cSrc, OPEN, "const h = await fs.promises.open(file, 'w');", CS_REL), 'w'));
  await say(logMut, 'L', 'daemon 1 last words', CSW); await say(logMut, 'L', 'daemon 2 up', CSW);
  ok(!/daemon 1 last words/.test(logOf(logMut, 'L')), '⑧ NEGATIVE CONTROL: the log opened \'w\' again ⇒ the dead daemon\'s last words are gone (red)');

  // ⑨ lane vfs-cache-local: the builder takes the RECORD's cacheDir (m.cacheDir, placed at a remount) — the legacy
  // <root>/<id> only for a record that never moved; the device twin passes a given dir through, none ⇒ rclone's default
  const cm = makeMgr(MountManager, 'cache', [{ id: 'K', name: 'k', type: 'rclone', rcloneType: 'local', cacheDir: '/home/u/.cache/vibespace/vfs-cache/K' }, { id: 'J', name: 'j', type: 'rclone', rcloneType: 'local' }]);
  const cdOf = (a) => a[a.indexOf('--cache-dir') + 1];
  ok(cdOf(argvOf(cm, 'K', { cacheDir: cm._cacheDirOf(cm._get('K')) })) === '/home/u/.cache/vibespace/vfs-cache/K' && cdOf(argvOf(cm, 'J', { cacheDir: cm._cacheDirOf(cm._get('J')) })) === path.join(D, 'data-cache', 'vfs-cache', 'J'),
    '⑨ --cache-dir = the record\'s own cacheDir; a record that never moved keeps <dataDir>/vfs-cache/<id>');
  ok(!DM.pullMountArgs('/MP').includes('--cache-dir') && cdOf(DM.pullMountArgs('/MP', '/c/x')) === '/c/x', '⑨ the device twin: no dir ⇒ no --cache-dir (rclone\'s local default); a given dir is passed through');

  console.log('⑩ the ssh-host push mount: its row on the builder (B-069b)');
  const H = A.SSH_HOST_WEBDAV_ROW;
  const hostArgs = (o) => A.rcloneMountArgs({ row: H, remote: 'vsdav:', mountpoint: '/m', logFile: '/L', ...o });
  ok(JSON.stringify(hostArgs({ hostOs: 'linux', folderName: 'Project X' })) === JSON.stringify(['mount', 'vsdav:', '/m', '--daemon', '--log-file', '/L', '--log-level', 'NOTICE',
    '--vfs-cache-mode', 'writes', '--dir-cache-time', '10s', '--timeout', '30s', '--contimeout', '10s']), '⑩ Linux rw: the hand-built cells, in their order (no --volname, no --read-only)', JSON.stringify(hostArgs({ hostOs: 'linux' })));
  ok(JSON.stringify(hostArgs({ via: 'nfs', hostOs: 'macos', folderName: "Bob's notes/ü", readOnly: true })) === JSON.stringify(['nfsmount', 'vsdav:', '/m', '--daemon', '--log-file', '/L', '--log-level', 'NOTICE',
    '--volname', 'VibeSpace Bobs notes', '--vfs-cache-mode', 'off', '--read-only', '--dir-cache-time', '10s', '--timeout', '30s', '--contimeout', '10s']), '⑩ macOS ro over the nfs rung: nfsmount, the folder-named volume (only [\\w .-] kept), cache off + --read-only', JSON.stringify(hostArgs({ via: 'nfs', hostOs: 'macos', folderName: "Bob's notes/ü", readOnly: true })));
  const throws = (f) => { try { f(); return ''; } catch (e) { return String(e.message); } };
  ok(gateOf(/no "sshfs" rung/.test(throws(() => hostArgs({ via: 'sshfs' })))) && verdictOfGuard(/onedrive row has no "nfs" rung/.test(throws(() => A.rcloneMountArgs({ row: PROV.byId.onedrive, remote: 'VS:', mountpoint: '/m', cacheDir: '/c', via: 'nfs' })))),
    '⑩ a rung a row does not declare is refused by name (the hub rows: FUSE mount only)');
  ok(verdictOfGuard(/needs its log file/.test(throws(() => hostArgs({ logFile: null })))), '⑩ a --daemon row without its log file is refused (--daemon detaches stderr: the reason would be lost, inc-mtl78uhs)');
  ok(census([{ ...H, rcloneType: 'webdav' }]).length === 0 && JSON.stringify(H.dirCache) === '{"ttl":"10s"}', '⑩ the row passes the dirCache census (webdav: a ttl, no poll)');
  const WORDS = ['plain', 'two words', "Bob's", "''", '$HOME', '`id`', '"dq"', 'back\\slash', '', '*', '-n', 'a\nb', 'ü 名'];
  const splitBySh = (line) => execFileSync('sh', ['-c', `printf '%s\\0' ${line}`], { env: { PATH: '/usr/bin:/bin' } }).toString().split('\0').slice(0, -1);
  ok(JSON.stringify(splitBySh(A.shellWords(WORDS))) === JSON.stringify(WORDS), '⑩ shellWords: a real sh hands back every word as written (quote, $, backtick, space, empty, glob, newline, UTF-8)', JSON.stringify(splitBySh(A.shellWords(WORDS))));

  console.log('⑪ byte parity: the real push mount vs the base\'s hand-built line, both run by sh');
  const { MachineMounts } = require(path.join(REPO, 'src/machine-mounts.js')), PP = require(path.join(REPO, 'src/push-place.js'));
  const HOME = path.join(D, 'home'), RCLONE = path.join(HOME, '.vibespace', 'bin', 'rclone'), EMPTY = path.join(D, 'empty-path');
  fs.mkdirSync(path.dirname(RCLONE), { recursive: true }); fs.mkdirSync(EMPTY);
  const OUT = path.join(D, 'rclone-seen');
  // the fake rclone records what sh handed it (builtins only — the line runs under an empty PATH, so no setsid either)
  fs.writeFileSync(RCLONE, `#!/bin/sh\nfor a in "$@"; do printf '%s\\0' "$a"; done > '${OUT}.argv'\nprintf '%s\\0' "$RCLONE_CONFIG_VSDAV_TYPE" "$RCLONE_CONFIG_VSDAV_URL" "$RCLONE_CONFIG_VSDAV_VENDOR" "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN" > '${OUT}.env'\n`, { mode: 0o755 });
  // ff33cdf1e src/machine-mounts.js:350–353, VERBATIM — the hand-built line this lane retired (the parity fixture)
  const OLD_LINE = ({ env, rclone, sub, mp, logf, osKind, abs, mode }) => {
    const roFlag = mode === 'rw' ? '' : '--read-only';
    const volname = osKind === 'macos' ? `--volname 'VibeSpace ${path.basename(abs).replace(/[^\w .-]/g, '')}'` : '';
    return `${env} $(command -v setsid >/dev/null 2>&1 && echo setsid) "${rclone}" ${sub} vsdav: '${mp}' --daemon --log-file '${logf}' --log-level NOTICE ${volname} --vfs-cache-mode ${mode === 'rw' ? 'writes' : 'off'} ${roFlag} --dir-cache-time 10s --timeout 30s --contimeout 10s </dev/null >/dev/null 2>>'${logf}'`;
  };
  const SETSID = '$(command -v setsid >/dev/null 2>&1 && echo setsid)';
  // B-1754: the line reads the pass from its input into rclone's own env (the old line spelled it in the env words)
  const READ_IN = `IFS= read -r VS_PASS; [ -n "$VS_PASS" ] || { echo 'no share pass on the input' >&2; exit 3; };`;
  const ENV_IN = "RCLONE_CONFIG_VSDAV_TYPE=webdav RCLONE_CONFIG_VSDAV_URL='https://vs.example/dav' RCLONE_CONFIG_VSDAV_VENDOR=rclone RCLONE_CONFIG_VSDAV_BEARER_TOKEN=\"$VS_PASS\"";   // the kind whose time it believes (r19284; test-push-place-real)
  const ENV = "RCLONE_CONFIG_VSDAV_TYPE=webdav RCLONE_CONFIG_VSDAV_URL='https://vs.example/dav' RCLONE_CONFIG_VSDAV_VENDOR=rclone RCLONE_CONFIG_VSDAV_BEARER_TOKEN='vsmt_TOKEN'";
  const runSeen = (line, input) => {
    for (const x of ['.argv', '.env']) fs.rmSync(OUT + x, { force: true });
    try { execFileSync('/bin/sh', ['-c', line], { env: { PATH: EMPTY }, stdio: 'pipe', ...(input != null ? { input } : {}) }); } catch (e) { return { code: e.status ?? 1, argv: null, env: null, why: String(e.stderr || e.message).trim().slice(0, 200) }; }
    const rd = (x) => fs.readFileSync(OUT + x, 'utf8').split('\0').slice(0, -1);
    return { code: 0, argv: rd('.argv'), env: rd('.env') };
  };
  const pushOnce = async ({ osKind, mode, folder, nfs = false }) => {
    const abs = path.join(D, 'share', folder); fs.mkdirSync(abs, { recursive: true });
    const dataDir = path.join(D, 'mm-' + Math.random().toString(16).slice(2)); fs.mkdirSync(dataDir);
    const mm = new MachineMounts({ dataDir, hosts: { get: () => ({ id: 'h1', name: 'h1', transport: 'ssh' }) }, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: 'vsmt_TOKEN', rec: { id: 'tk1' } }), revoke: () => {} } });
    const lines = [], inputs = [];
    mm.detectOS = async () => osKind; mm._remoteHome = async () => HOME; mm._ensureRclone = async () => RCLONE;
    mm._davBase = async () => ({ base: 'https://vs.example', tunnelPort: null });
    mm._run = async (_h, cmd, args, o = {}) => {
      if (cmd === 'sh' && /nfsmount --help/.test(args[1])) return { code: 0, stdout: nfs ? 'yes' : 'no', stderr: '' };
      if (cmd === 'sh' && /help backend webdav/.test(args[1])) return { code: 0, stdout: 'no', stderr: '' };   // a program that can have its pass read by no command: started as before (with one: test-push-place)
      if (cmd === 'sh' && /macfuse\.fs/.test(args[1])) return { code: 0, stdout: 'yes', stderr: '' };
      if (cmd === 'sh' && /pwd -P$/.test(args[1])) return { code: 0, stdout: `${args.at(-1)}\n`, stderr: '' };   // the mount point by its real path (test-push-place-link)
      if (cmd === 'sh' && (args[1] === PP.TAKEN || args[1] === PP.UP)) return { code: 0, stdout: args[1] === PP.UP ? 'mine\n' : 'free\n', stderr: '' };   // nothing stands there before the start, ours behind it (test-push-place-link)
      if (cmd === 'sh') { lines.push(args[1]); inputs.push(o.input); }
      return { code: 0, stdout: '', stderr: '' };
    };
    const log0 = console.log; console.log = () => {};
    let r; try { r = await mm.mountPush('h1', { folder: abs, mode }); } finally { console.log = log0; }
    const sub = nfs ? 'nfsmount' : 'mount', mp = `${HOME}/vibespace-remote/${folder}`, logf = `${HOME}/.vibespace/host-mount-${r.id}.log`;
    return { r, lines, inputs, old: OLD_LINE({ env: ENV, rclone: RCLONE, sub, mp, logf, osKind, abs, mode }), mp, logf, sub };
  };
  for (const c of [{ osKind: 'linux', mode: 'rw', folder: 'Project X' }, { osKind: 'linux', mode: 'ro', folder: 'plain' },
    { osKind: 'macos', mode: 'ro', folder: 'Project X', nfs: false }, { osKind: 'macos', mode: 'rw', folder: 'Notes (2026)', nfs: true }]) {
    const p = await pushOnce(c), tag = `${c.osKind} ${c.mode} ${p.sub} "${c.folder}"`;
    const nw = p.lines[0] || '', a = runSeen(p.old), b = runSeen(nw, p.inputs[0]);
    ok(p.lines.length === 1 && p.r.method === (c.nfs ? 'rclone-nfs' : 'rclone-webdav'), `⑪ ${tag}: one sh line, rung ${p.r.method}`, JSON.stringify(p.lines));
    ok(gateOf(nw.startsWith(`${READ_IN} echo 'vibespace: a start of this mount' >> '${p.logf}' 2>/dev/null; ${ENV_IN} ${SETSID} '${RCLONE}' '${p.sub}' 'vsdav:' `)) && gateOf(nw.endsWith(` </dev/null >/dev/null 2>>'${p.logf}'`)) && verdictOfGuard(p.old.startsWith(`${ENV} ${SETSID} `)),
      `⑪ ${tag}: the caller composes only the pass's read + the mark of this start in its log (test-push-place-link ③) + env + the setsid prefix + shellWords + the fd redirect`, nw);
    ok(!nw.includes('vsmt_TOKEN') && p.inputs[0] === 'vsmt_TOKEN\n', `⑪ ${tag}: B-1754 the line holds no pass — it rides the run's input`, JSON.stringify(p.inputs));
    ok(a.code === 0 && b.code === 0 && JSON.stringify(a.argv) === JSON.stringify(b.argv) && JSON.stringify(a.env) === JSON.stringify(b.env) && verdictOfGuard(a.argv.includes(p.mp)),
      `⑪ ${tag}: sh hands rclone the SAME words in the SAME order + the same env (${(b.argv || []).length} words)`, `old ${JSON.stringify(a.argv)} ${a.why || ''} new ${JSON.stringify(b.argv)} ${b.why || ''}`);
    ok(c.osKind === 'macos' ? verdictOfGuard((b.argv || []).join(' ').includes(`--volname VibeSpace ${c.folder.replace(/[^\w .-]/g, '')} `)) : !(b.argv || []).includes('--volname'), `⑪ ${tag}: ${c.osKind === 'macos' ? 'the folder-named volume' : 'no --volname'}`);
  }
  const q = await pushOnce({ osKind: 'linux', mode: 'rw', folder: "Bob's notes" });
  const qa = runSeen(q.old), qb = runSeen(q.lines[0] || '', q.inputs[0]);
  ok(qa.code !== 0 && qb.code === 0 && qb.argv[2] === q.mp, '⑪ a `\'` in the folder name: the old line was a sh syntax error (the mount never ran), the new one hands the mountpoint over intact', `old exit ${qa.code} (${qa.why}), new ${JSON.stringify(qb.argv && qb.argv[2])}`);

  console.log('⑫ the drift census: no rclone mount argv spelled outside src/mount-argv.js (twin-sets = 0, re-measured every run)');
  const acorn = require('acorn');
  // a string / template token (acorn — a comment is not an argv) that carries a mount-layer flag; xpra's `--daemon=no`
  // is another program's cell. --timeout / --retries / --low-level-retries are not here: rclone lsf / cat probes use them
  const MOUNT_FLAG = /(?:^|[\s'"`])--(?:vfs-[a-z-]+|dir-cache-time|poll-interval|attr-timeout|volname|daemon|allow-other|allow-non-empty|network-mode)(?=$|[\s'"`=])(?!=no\b)/;
  const SHELL_MOUNT = /\brclone["'`]?\s+(?:nfs)?mount\b/;
  const PROSE = [   // a `rclone … mount` that is TEXT, never run — each declared with its site count (a new site or a dead row is red)
    { needle: 'rclone mount {name}: ', count: 5, why: 'the share dialog\'s hint for the user\'s OWN shell (sidebar-mounts.js + its zh / ja keys and values)' },
    { needle: '=== vibespace: rclone mount spawned', count: 1, why: 'mounts.js LOG_MARK — the line written into a mount\'s log before each spawn' },
  ];
  const driftCensus = (files) => {
    const red = [], seen = new Map(PROSE.map((x) => [x.needle, 0]));
    let tokens = 0, excused = 0;
    for (const { rel, src } of files) {
      let toks = null;
      for (const sourceType of ['script', 'module']) { try { toks = [...acorn.tokenizer(src, { ecmaVersion: 'latest', allowHashBang: true, sourceType, allowReturnOutsideFunction: true, locations: true })]; break; } catch { } }
      if (!toks) { red.push(`${rel}: not tokenizable — the census cannot judge it`); continue; }
      const onLine = new Map();
      for (const t of toks) { const l = t.loc.start.line; if (!onLine.has(l)) onLine.set(l, []); onLine.get(l).push(t); }
      toks.forEach((t, i) => {
        if (t.type !== acorn.tokTypes.string && t.type !== acorn.tokTypes.template) return;
        tokens++;
        const v = String(t.value), at = `${rel}:${t.loc.start.line}`;
        if (MOUNT_FLAG.test(v)) red.push(`${at} mount flag ${JSON.stringify(v.trim().slice(0, 60))}`);
        else if (/--daemon=no\b/.test(v)) excused++;
        if (SHELL_MOUNT.test(v)) { const pr = PROSE.find((x) => v.includes(x.needle)); if (pr) seen.set(pr.needle, seen.get(pr.needle) + 1); else red.push(`${at} shell \`rclone … mount\` ${JSON.stringify(v.slice(0, 60))}`); }
        if (v === 'mount' || v === 'nfsmount') {
          // the subcommand cell on a line that spells rclone — unless it is READ (argv.includes('mount') over a ps table)
          const spells = onLine.get(t.loc.start.line).some((x) => /rclone/i.test(x.type === acorn.tokTypes.regexp ? x.value.pattern : String(x.value ?? '')));
          const read = toks[i - 1]?.type === acorn.tokTypes.parenL && ['includes', 'indexOf'].includes(toks[i - 2]?.value) && toks[i - 3]?.type === acorn.tokTypes.dot;
          if (spells && !read) red.push(`${at} the ${JSON.stringify(v)} subcommand cell beside rclone`);
        }
      });
    }
    for (const x of PROSE) if (seen.get(x.needle) !== x.count) red.push(`prose row ${JSON.stringify(x.needle)}: ${seen.get(x.needle)} sites, declared ${x.count} (${x.why})`);
    return { red, tokens, excused };
  };
  const scope = [];
  (function walk(d) { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const rel = d + '/' + e.name; if (e.isDirectory()) walk(rel); else if (/\.[cm]?js$/.test(e.name) && rel !== 'src/mount-argv.js') scope.push(rel); } })('src');
  // every red / prose row needs `rclone` or a mount flag in the file's text — only those files are tokenized (sound: a
  // file that spells neither cannot hit; it keeps the leg at a fraction of a second over ~770 modules)
  const CAN_HIT = /rclone|--(?:vfs-|dir-cache-time|poll-interval|attr-timeout|volname|daemon|allow-other|allow-non-empty|network-mode)/i;
  const all = scope.map((rel) => ({ rel, src: fs.readFileSync(path.join(REPO, rel), 'utf8') }));
  const judge = (list) => driftCensus(list.filter((f) => CAN_HIT.test(f.src)));
  const files = all.filter((f) => CAN_HIT.test(f.src));
  const real = judge(all), agentd = scope.filter((f) => f.startsWith('src/agentd/')).length;
  ok(real.red.length === 0, `⑫ twin-sets = 0: ${scope.length} src/ modules walked (${agentd} under src/agentd), ${files.length} spell rclone or a mount flag, ${real.tokens} string tokens judged — no mount argv outside the builder`, real.red.join('; '));
  ok(agentd > 0 && gateOf(files.some((f) => f.rel.startsWith('src/agentd/'))) && real.excused >= 1 && verdictOfGuard(files.some((f) => f.rel === 'src/machine-mounts.js')), '⑫ (the scope is derived and live: the daemon\'s modules walked + judged, xpra\'s --daemon=no seen and excused, machine-mounts.js judged)', `${agentd} agentd, ${real.excused} excused`);
  const plant = (rel, extra) => { if (!scope.includes(rel)) throw new Error(`control target ${rel} is not in the scope`); return judge(all.map((f) => (f.rel === rel ? { rel, src: f.src + '\n' + extra + '\n' } : f))).red; };
  // the base's own line (ff33cdf1e machine-mounts.js:353), planted back VERBATIM
  const BASE_353 = "const rcloneCmd = (sub) => `${env} $(command -v setsid >/dev/null 2>&1 && echo setsid) \"${rclone}\" ${sub} vsdav: '${mp}' --daemon --log-file '${logf}' --log-level NOTICE ${volname} --vfs-cache-mode ${mode === 'rw' ? 'writes' : 'off'} ${roFlag} --dir-cache-time 10s --timeout 30s --contimeout 10s </dev/null >/dev/null 2>>'${logf}'`;";
  const c1 = plant('src/machine-mounts.js', BASE_353);
  ok(c1.length === 3 && verdictOfGuard(c1.every((x) => x.startsWith('src/machine-mounts.js:'))), '⑫ CONTROL: the base\'s hand-built line planted back ⇒ red (its --daemon, --vfs-cache-mode, --dir-cache-time cells)', c1.join('; '));
  const c2 = plant('src/mounts.js', "execFile(this.rcloneBin(), ['mount', remote, mp, '--read-only']);");
  ok(c2.length === 1 && verdictOfGuard(/"mount" subcommand cell/.test(c2[0])), '⑫ CONTROL: a hand-built argv array (the subcommand cell beside rclone, no mount flag) ⇒ red', c2.join('; '));
  ok(!files.some((f) => f.rel === 'src/agentd/mux.js'), '⑫ (control target: src/agentd/mux.js spells neither rclone nor a mount flag today — the prefilter skips it)');
  const c3 = plant('src/agentd/mux.js', 'const line = `rclone mount vsdav: ${mp}`;');
  ok(c3.length === 1 && verdictOfGuard(/^src\/agentd\/mux\.js:\d+ shell/.test(c3[0])), '⑫ CONTROL: a literal `rclone mount` shell line planted in a daemon module the prefilter skipped ⇒ red (the filter reads the planted text)', c3.join('; '));
  const c4 = plant('src/lib/sidebar-mounts.js', "tr('Then: rclone mount {name}: /mnt/x');");
  ok(c4.length === 1 && verdictOfGuard(/prose row .*6 sites, declared 5/.test(c4[0])), '⑫ CONTROL: a sixth copy of the declared prose ⇒ red (the row counts its sites)', c4.join('; '));
  const c5 = plant('src/desktop-display.js', "spawn(rcloneBin, [mountWord, remote, mp, '--daemon']);");
  ok(c5.length === 1 && verdictOfGuard(/mount flag "--daemon"/.test(c5[0])), '⑫ CONTROL: a bare rclone --daemon beside the excused xpra --daemon=no ⇒ red', c5.join('; '));

  console.log('⑬ B-1754: the push mount\'s share pass rides the run\'s INPUT — in no argument list of any process (the hub\'s ssh client, the machine\'s sh, rclone), received by rclone / mount_webdav');
  {
    const PASS = ['vsmt', 'Qx7', 'Lw2', 'Zp9', 'Kd4', 'Ry'].join('_');   // made up, joined at runtime
    const P13 = path.join(D, 'p13'), BIN = path.join(P13, 'bin'), HOME13 = path.join(P13, 'home'), REC = path.join(P13, 'rec');
    for (const d of [BIN, path.join(HOME13, '.vibespace'), REC]) fs.mkdirSync(d, { recursive: true });   // the machine's ~/.vibespace holds the mount's log (as rclone's install made it)
    // the stand-ins: each records its argv (NUL-separated) and what it was handed. ssh runs the remote line under a REAL sh, as
    // sshd runs a command through the account's shell, the run's input on that line's stdin
    const stand = (n, body) => fs.writeFileSync(path.join(BIN, n), '#!/bin/sh\n' + body, { mode: 0o755 });
    stand('ssh', '[ -n "$SSH_DOWN" ] && { echo "ssh: connect to host h13.example.test port 22: Connection timed out" >&2; exit 255; }\nn=$$; for a in "$@"; do printf \'%s\\0\' "$a"; done > "$REC/ssh-$n.argv"; cat > "$REC/ssh-$n.in"; seen=; line=; for a in "$@"; do if [ -n "$seen" ]; then line="${line:+$line }$a"; elif [ "$a" = "--" ]; then seen=1; fi; done; exec sh -c "$line" < "$REC/ssh-$n.in"\n');   // as sshd: every word after -- joined, run by the account's shell
    stand('rclone', 'n=$$; for a in "$@"; do printf \'%s\\0\' "$a"; done > "$REC/rclone-$n.argv"; printf \'%s\' "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN" > "$REC/rclone-$n.token"\n[ "$1 $2" = "nfsmount --help" ] && exit 0\n[ "$1" = nfsmount ] && [ -n "$NFS_REFUSED" ] && { echo \'nfs refused (stand-in)\' >&2; exit 1; }\n[ -n "$RC_ECHO_FAILS" ] && { echo "rclone: the bearer $RCLONE_CONFIG_VSDAV_BEARER_TOKEN was refused" >&2; exit 1; }\n[ "$1" = mount ] && echo "vsdav: on $3 type fuse.rclone (rw)" >> "$HOME/table"\nexit 0\n');
    // that machine's table of mounts, which the hub asks before a start and behind it (主开发 r19271); `mac`: its Mac's form, once its own mount_webdav stood there
    stand('mount', 'echo "/dev/root on / type ext4 (rw)"; cat "$HOME/table" 2>/dev/null; exit 0\n'); stand('uname', '[ -e "$HOME/mac" ] && echo Darwin || echo Linux\n');
    for (const n of ['fusermount', 'umount']) stand(n, '[ "$1" = -u ] && shift; grep -v -F " on $1 " "$HOME/table" > "$HOME/table.new" 2>/dev/null; mv "$HOME/table.new" "$HOME/table"; exit 0\n');
    stand('mount_webdav', 'n=$$; for a in "$@"; do printf \'%s\\0\' "$a"; done > "$REC/mount_webdav-$n.argv"; [ -n "$MW_ECHO_FAILS" ] && { echo "mount_webdav: cannot reach $2" >&2; exit 1; }; : > "$HOME/mac"; echo "https://hub.example.test/dav/ on $3 (webdav, nodev)" >> "$HOME/table"; exit 0\n');
    const RC13 = path.join(BIN, 'rclone'), ENV13 = { PATH: `${BIN}:/usr/bin:/bin`, HOME: HOME13, REC, NFS_REFUSED: '1' };
    let echo13 = false, rcEcho13 = false, netEcho13 = false, sshDown13 = false;
    let netOut13 = 'Drive Z: is now connected to https://hub.example.test/dav.\r\n\r\nThe command completed successfully.\r\n';   // net use's answer (B-dfaf: the letter it chose)
    let netCheck13 = null;   // «net use Z:»'s own answer a leg names: a string (its table, exit 0) or a whole answer { code, stdout, stderr }; null ⇒ the table naming the mount's own address   // the stand-ins fail echoing what they were handed (S3's scenes: mount_webdav its URL, rclone its token, net use its password)
    let netDel13 = null, base13 = null, netHold13 = null, netOutSeen13 = null;   // netOutSeen13: r6271 — the machine's own receipt of a net use *, the S4 scene's premise as a FACT; netHold13: B-dfaf's cure round (its fresh read's S4) — a net use * the leg holds out until it says
    let netDel13x = null;   // B-dfaf's cure round: «net use Z: /delete /y»'s answer when a leg makes it fail; the leg's DAV base (null ⇒ the public https://hub.example.test; the tunnel's shape is http://127.0.0.1:<port>)
    // what a real `net use Z:` prints: a table — its remote name the tunnel's backslash form (the port after an at sign), or the URL form
    const table13 = (remote) => `Local name        Z:\r\nRemote name       ${remote}\r\nResource type     Disk\r\nStatus            OK\r\n# Opens           0\r\n# Connections     1\r\nThe command completed successfully.\r\n`;
    const own13 = () => (base13 ? `\\\\${new URL(base13.base).hostname}@${new URL(base13.base).port}\\DavWWWRoot\\dav` : 'https://hub.example.test/dav');
    const envNow = () => ({ ...ENV13, ...(echo13 ? { MW_ECHO_FAILS: '1' } : {}), ...(rcEcho13 ? { RC_ECHO_FAILS: '1' } : {}), ...(sshDown13 ? { SSH_DOWN: '1' } : {}) });
    // the ssh road AS A GRADUATED HUB HAS IT (the fresh read's M1): the device asked first for every machine, none linked here
    const sshHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'ssh' }), sshArgs: () => ['-o', 'BatchMode=yes', 'h13.example.test'], sshEnv: envNow, dataPlaneOn: () => true, deviceBounded: async () => { throw new Error('no device link (stand-in)'); } };
    const asks = [];
    let revoked13 = 0;
    const device = { runCmd: async (cmd, args, o = {}) => {
      asks.push({ cmd, args: [...args], stdin: o.stdin == null ? null : String(o.stdin), env: o.env || null });
      if (cmd === 'cmd' && args.length === 2 && /^net use [A-Z]:$/.test(args[1])) return netCheck13 && typeof netCheck13 === 'object' ? netCheck13 : { code: 0, stdout: netCheck13 || table13(own13()), stderr: '' };   // «net use Z:» — what the letter holds now
      if (cmd === 'cmd' && netOutSeen13 && /^net use \* /.test(args[1] || '')) { const f = netOutSeen13; netOutSeen13 = null; f(); }   // r6271: the machine RECEIVED that net use — the scene's premise, a fact
      if (cmd === 'cmd' && netHold13 && /^net use \* /.test(args[1] || '')) await netHold13;   // its fresh read's S4: out until the leg says
      if (cmd === 'cmd' && args.length === 2 && /^net use [A-Z]: \/delete \/y$/.test(args[1]) && netDel13) return netDel13;   // B-dfaf's cure round: a delete that fails there
      if (cmd === 'cmd') return netEcho13 ? { code: 2, stdout: '', stderr: `System error 1326 has occurred: the password ${(o.env && o.env.VS_PASS) || ''} is not valid` } : { code: 0, stdout: netOut13, stderr: '' };   // Windows' cmd: none here — the leg reads what the device is handed
      try { return { code: 0, stdout: String(execFileSync(cmd, args, { env: envNow(), input: o.stdin == null ? '' : o.stdin, stdio: 'pipe' })), stderr: '' }; }
      catch (e) { return { code: e.status ?? 1, stdout: String(e.stdout || ''), stderr: String(e.stderr || '') }; }
    } };
    const devHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial' }), deviceBounded: async () => device };
    const mk = (MMx, hosts, osKind) => {
      const mm = new MMx({ dataDir: fs.mkdtempSync(path.join(P13, 'mm-')), hosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: PASS, rec: { id: 'tk13' } }), revoke: () => { revoked13++; } } });
      mm._ensureRclone = async () => RC13; mm._davBase = async () => base13 || ({ base: 'https://hub.example.test', tunnelPort: null });
      mm.detectOS = async () => osKind || 'linux';   // the OS is the leg's to name (the box's own uname is no fact of the leg)
      return mm;
    };
    const clear = () => { for (const f of fs.readdirSync(REC)) fs.rmSync(path.join(REC, f)); for (const f of ['table', 'mac']) fs.rmSync(path.join(HOME13, f), { force: true }); asks.length = 0; };
    const recs = () => fs.readdirSync(REC).map((f) => ({ f, prog: f.replace(/-\d+\.\w+$/, ''), kind: f.split('.').pop(), t: fs.readFileSync(path.join(REC, f), 'utf8') }));
    // THE JUDGE of one push: which programs' argument lists held the pass; who received it
    const judge13 = (rs) => ({
      holding: [...new Set([...rs.filter((r) => r.kind === 'argv' && r.t.includes(PASS)).map((r) => r.prog), ...asks.filter((a) => [a.cmd, ...a.args].some((w) => String(w).includes(PASS))).map((a) => 'device:' + a.cmd)])].sort(),
      rclone: rs.filter((r) => r.kind === 'token' && r.t).map((r) => r.t),   // a probe (nfsmount --help) is handed no pass
      webdav: rs.filter((r) => r.prog === 'mount_webdav' && r.kind === 'argv').map((r) => r.t.split('\0')[1]),
      inputs: [...rs.filter((r) => r.prog === 'ssh' && r.kind === 'in').map((r) => r.t), ...asks.map((a) => a.stdin)].filter((x) => x && x.includes(PASS)),
      runs: rs.filter((r) => r.prog === 'ssh' && r.kind === 'argv').length + asks.length,
      envPass: asks.filter((a) => a.env && a.env.VS_PASS === PASS).map((a) => a.cmd + ' ' + a.args.join(' ')),
    });
    const push13 = async (MMx, hosts, osKind, folder) => {
      clear(); fs.mkdirSync(path.join(D, 'share13', folder), { recursive: true });
      const mm = mk(MMx, hosts, osKind), log0 = console.log, warn0 = console.warn; console.log = () => {}; console.warn = () => {};
      let r = null, err = null; try { r = await mm.mountPush('h13', { folder: path.join(D, 'share13', folder), mode: 'ro' }); } catch (e) { err = e; } finally { console.log = log0; console.warn = warn0; }
      return { r, err, mm, ...judge13(recs()) };
    };
    const URL13 = 'https://' + ['vibespace', PASS].join(':') + '@' + 'hub.example.test/dav';   // the sign-in URL mount_webdav must be handed (joined here: no credentialed URL in the tree's text)
    for (const [road, hosts] of [['the ssh road', sshHosts], ['the device road', devHosts]]) {
      const lx = await push13(MachineMounts, hosts, null, 'lin13');
      ok(!lx.err && lx.r.method === 'rclone-webdav' && lx.holding.length === 0 && lx.rclone.length === 1 && lx.rclone[0] === PASS && lx.inputs.length === 1 && lx.inputs[0] === PASS + '\n' && lx.runs >= 3,
        `⑬ ${road}, Linux: ${lx.runs} runs, the pass in NO argument list; rclone received it (its own env), once, from the run's input`, JSON.stringify({ err: lx.err && lx.err.message, method: lx.r && lx.r.method, holding: lx.holding, rclone: lx.rclone.length, inputs: lx.inputs.length }));
      const mx = await push13(MachineMounts, hosts, 'macos', 'mac13');
      ok(!mx.err && mx.r.method === 'mount_webdav' && JSON.stringify(mx.holding) === '["mount_webdav"]' && mx.webdav.length === 1 && mx.webdav[0] === URL13 && mx.rclone.length === 1 && mx.rclone[0] === PASS && mx.inputs.length === 2,
        `⑬ ${road}, macOS (nfs refused ⇒ mount_webdav): the pass in mount_webdav's own words alone (its URL, put together on the machine — the named row), received there and by the refused rclone; never the hub's words`, JSON.stringify({ err: mx.err && mx.err.message, method: mx.r && mx.r.method, holding: mx.holding, webdav: mx.webdav.length, inputs: mx.inputs.length }));
      echo13 = true; const ef = await push13(MachineMounts, hosts, 'macos', 'mac13e'); echo13 = false;
      ok(!!ef.err && gateOf(/mount_webdav failed: mount_webdav: cannot reach https:\/\/vibespace:…@hub\.example\.test\/dav/.test(String(ef.err.message))) && !String(ef.err.message).includes(PASS),
        `⑬ ${road}, macOS: every rung failed and mount_webdav echoed its URL — the failure's words carry the URL with the pass cut out (S3)`, String(ef.err && ef.err.message).slice(0, 300));
    }
    // WINDOWS: the device road hands the pass in cmd's env (net use's own words take it on the machine — the named row)
    const wx = await push13(MachineMounts, devHosts, 'windows', 'win13');
    ok(!wx.err && wx.r.method === 'net-use' && wx.holding.length === 0 && wx.envPass.length === 1 && gateOf(wx.envPass[0].includes(' /user:vibespace %VS_PASS% ')) && wx.inputs.length === 0,
      '⑬ the device road, Windows: the pass in NO word the hub hands — cmd is handed it in its env (VS_PASS) and puts it into net use\'s words (%VS_PASS%)', JSON.stringify({ err: wx.err && wx.err.message, holding: wx.holding, envPass: wx.envPass }));
    revoked13 = 0;
    const ws = await push13(MachineMounts, sshHosts, 'windows', 'win13s');
    ok(!!ws.err && ws.err.code === 'push_windows_needs_device' && ws.holding.length === 0 && revoked13 === 1 && !recs().some((r) => r.prog === 'ssh' && r.kind === 'argv' && r.t.includes('net use')),
      '⑬ the ssh road, Windows: refused by name (push_windows_needs_device: the env road needs the device link) — the pass revoked, no run of net use made, none of it in any word', JSON.stringify({ err: ws.err && [ws.err.code, ws.err.message], revoked13, holding: ws.holding }));
    // THE RUN'S DOOR: a secret in the words is refused by name before any process starts or any device is asked
    for (const [road, hosts] of [['the ssh road', sshHosts], ['the device road', devHosts]]) {
      clear(); let e13 = null;
      try { await mk(MachineMounts, hosts, 'linux')._run('h13', 'sh', ['-c', 'echo ' + PASS], { input: PASS + '\n', secret: PASS }); } catch (e) { e13 = e; }
      ok(!!e13 && e13.code === 'secret_in_words' && !String(e13.message).includes(PASS) && recs().length === 0 && asks.length === 0, `⑬ ${road}: the run's door refuses a secret in its words (its sentence says none of it) — no process started, no device asked`, e13 ? e13.message : 'not refused');
    }
    // RED: the release's lines planted back (the pass in the env words, in mount_webdav's URL; no input) — the same judge
    const MC13 = mutantCopies('mount-argv-b1754', REPO), MMR = path.join(REPO, 'src/machine-mounts.js');
    const rel = [
      ["RCLONE_CONFIG_VSDAV_BEARER_TOKEN=\"$VS_PASS\"`;", "RCLONE_CONFIG_VSDAV_BEARER_TOKEN='${shareToken}'`;"],   // stale-pins: kept — the release's line, planted back as ⑬'s red
      ["line: `${READ_PASS} ${env} ${setsid} ", "line: `${env} ${setsid} "],   // stale-pins: kept — the release's line, planted back as ⑬'s red
      ["const r = await this._run(hostId, 'sh', ['-c', line], passIn);", "const r = await this._run(hostId, 'sh', ['-c', line]);"],   // stale-pins: kept — the release's line, planted back as ⑬'s red
      ["const r = await this._run(hostId, 'sh', ['-c', `${READ_PASS} exec mount_webdav -S \"$1$VS_PASS$2\" \"$3\"`, 'sh', davUrl.slice(0, at) + 'vibespace:', '@' + davUrl.slice(at), mp], passIn);",
        "const r = await this._run(hostId, 'mount_webdav', ['-S', davUrl.replace('://', `://vibespace:${shareToken}@`), mp]);"],
      ["      { const pre = await this._windowsRoadRefusal(hostId, by); if (pre) throw pre; }\n", ''],
      ["/user:vibespace %VS_PASS% /persistent:no`], { env: { VS_PASS: shareToken }, secret: shareToken, by });", "/user:vibespace ${shareToken} /persistent:no`]);"],   // stale-pins: kept — the release's line, planted back as ⑬'s red
      ["throw new Error('mount_webdav failed: ' + scrub(r.stderr || r.stdout).slice(0, 200));", "throw new Error('mount_webdav failed: ' + (r.stderr || r.stdout).slice(0, 200));"],   // stale-pins: kept — the release's failure words
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8'));
    const { MachineMounts: MMrel } = MC13.load('src/machine-mounts.js', rel, 'b1754-release');
    for (const [road, hosts] of [['the ssh road', sshHosts], ['the device road', devHosts]]) {
      const lr = await push13(MMrel, hosts, null, 'lin13r'), mr = await push13(MMrel, hosts, 'macos', 'mac13r'), wr = await push13(MMrel, hosts, 'windows', 'win13r');
      echo13 = true; const er = await push13(MMrel, hosts, 'macos', 'mac13re'); echo13 = false;
      ok(!!er.err && verdictOfGuard(String(er.err.message).includes(PASS)), `⑬ RED ${road}: the release's failure words planted back ⇒ mount_webdav's echo carries the pass into the push's error`, String(er.err && er.err.message).slice(0, 120).split(PASS).join('<PASS>'));
      const at = road === 'the ssh road' ? 'ssh' : 'device:sh', atW = road === 'the ssh road' ? 'ssh' : 'device:mount_webdav', atN = road === 'the ssh road' ? 'ssh' : 'device:cmd';
      ok(!lr.err && gateOf(lr.holding.includes(at)) && !mr.err && gateOf(mr.holding.includes(atW)) && gateOf(wr.holding.includes(atN)) && lr.inputs.length === 0 && wr.envPass.length === 0,
        `⑬ RED ${road}: the release's lines planted back ⇒ the pass rides the hub's own words (${at} for rclone, ${atW} for mount_webdav, ${atN} for net use), no input or env carries it`, JSON.stringify({ lin: lr.holding, mac: mr.holding, win: wr.holding, err: (lr.err || mr.err || {}).message }));
    }

    // ── ⑬b B-1754's follow (主开发 r5828) ──
    console.log('⑬b B-1754 follow (r5828): the row kept through a refused re-mount, a paired machine told the truth, every road\'s failure words, the act line, the door, the machine kind');
    const quiet = async (f) => { const l0 = console.log, w0 = console.warn; console.log = () => {}; console.warn = () => {}; try { return await f(); } finally { console.log = l0; console.warn = w0; } };
    // (2) a PAIRED Windows machine whose link did not answer is told so — never «pair this machine»
    const pairedSilent = { ...sshHosts, get: () => ({ id: 'h13', name: 'h13', transport: 'ssh', deviceId: 'd13' }) };
    revoked13 = 0;
    const ps = await push13(MachineMounts, pairedSilent, 'windows', 'win13p');
    ok(!!ps.err && ps.err.code === 'push_device_silent' && revoked13 === 1 && !recs().some((r) => r.prog === 'ssh' && r.kind === 'argv' && r.t.includes('net use')),
      '⑬b a PAIRED Windows machine whose device link did not answer: «did not answer — try again» (push_device_silent), never «pair this machine»; nothing run, the pass revoked (nothing mapped)', JSON.stringify({ err: ps.err && [ps.err.code, ps.err.message], revoked13 }));
    // (2) the link drops AFTER net use was asked: the drive may be mapped — the row is made, its pass KEPT, its state said
    const dropDevice = { runCmd: async (cmd, args, o = {}) => { if (cmd === 'cmd') { asks.push({ cmd, args: [...args], stdin: null, env: o.env || null }); throw Object.assign(new Error('device link lost'), { code: 'link_lost' }); }   /* as the device client rejects a request whose link went while it was out */ return device.runCmd(cmd, args, o); } };
    const dropHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial' }), deviceBounded: async () => dropDevice };
    revoked13 = 0;
    const dd = await push13(MachineMounts, dropHosts, 'windows', 'win13d');
    const ddRow = dd.mm && dd.r ? dd.mm.list().find((x) => x.id === dd.r.id) : null;
    ok(!dd.err && dd.r.unconfirmed === true && revoked13 === 0 && !!ddRow && ddRow.unconfirmed === true && !!ddRow.said && ddRow.said.code === 'push_unconfirmed',
      '⑬b the device link dropped AFTER net use was asked: the row is made, its pass KEPT (no revoke under a drive that may be mapped), the row says the state (push_unconfirmed)', JSON.stringify({ err: dd.err && dd.err.message, r: dd.r, revoked13, row: ddRow && ddRow.said }));
    // (1) a re-mount the new mount would refuse is refused BEFORE anything is undone
    const flip = { mode: 'dial' };
    const flipHosts = { get: () => (flip.mode === 'dial' ? { id: 'h13', name: 'h13', transport: 'dial' } : { id: 'h13', name: 'h13', transport: 'ssh' }), sshArgs: sshHosts.sshArgs, sshEnv: envNow, dataPlaneOn: () => true, deviceBounded: async () => { if (flip.mode !== 'dial') throw new Error('no device link (stand-in)'); return device; } };
    const remount13 = async (MMx) => {
      flip.mode = 'dial'; revoked13 = 0;
      const w = await push13(MMx, flipHosts, 'windows', 'win13m');
      if (w.err) return { err: w.err };
      flip.mode = 'ssh'; clear();
      let e = null; await quiet(async () => { try { await w.mm.remount(w.r.id); } catch (x) { e = x; } });
      const row = w.mm.list().find((x) => x.id === w.r.id) || null;
      return { e, row, revoked: revoked13, deleted: asks.some((a) => a.cmd === 'cmd' && a.args.join(' ').includes('/delete')) || recs().some((r) => r.prog === 'ssh' && r.kind === 'argv' && r.t.includes('/delete')) };
    };
    const rm = await remount13(MachineMounts);
    ok(!rm.err && !!rm.e && rm.e.code === 'push_windows_needs_device' && !!rm.row && !!rm.row.said && rm.row.said.code === 'push_windows_needs_device' && rm.revoked === 0 && !rm.deleted,
      '⑬b a re-mount the new mount would refuse is refused BEFORE anything is undone: the row stays (folder, mount point), its pass kept, nothing deleted on the machine, the refusal\'s words on the row', JSON.stringify({ err: rm.err && rm.err.message, e: rm.e && rm.e.code, row: rm.row && rm.row.said, revoked: rm.revoked, deleted: rm.deleted }));
    const MMrm = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "      { const pre = await this._remountRefusal(rec, by); if (pre) throw said(pre); }\n", '', 'src/machine-mounts.js'), 'b1754-remount').MachineMounts;
    const rmr = await remount13(MMrm);
    ok(!rmr.err && !rmr.row && rmr.revoked >= 1, '⑬b RED: the release\'s re-mount (undo first) planted back ⇒ the row is gone and its pass revoked before the refusal', JSON.stringify({ row: !!rmr.row, revoked: rmr.revoked }));

    // the read's M1: a refusal BEFORE the send (the ask's gate) ran nothing — said as itself, the pass revoked, no «unconfirmed» row
    // (two rules let it be said as itself: a refusal by the list's name (row B-0577), and one of the machine's own allow list, which «may it have run» alone tells)
    const gateHosts = (code) => ({ get: () => ({ id: 'h13', name: 'h13', transport: 'dial' }), deviceBounded: async () => ({ runCmd: async (cmd, args, o = {}) => { if (cmd === 'cmd') throw Object.assign(new Error(`refused before the send, ${code} (stand-in)`), { stage: 'gate', code }); return device.runCmd(cmd, args, o); } }) });
    const gate13 = async (MMx, code) => { revoked13 = 0; const g = await push13(MMx, gateHosts(code), 'windows', 'win13g'); return { code: g.err && g.err.code, unconfirmed: !!(g.r && g.r.unconfirmed), revoked: revoked13 }; };
    const g13 = await gate13(MachineMounts, 'hub_act_denied'), g13o = await gate13(MachineMounts, 'op-not-allowed');
    ok(g13.code === 'hub_act_denied' && g13o.code === 'op-not-allowed' && [g13, g13o].every((g) => !g.unconfirmed && g.revoked === 1), '⑬b a refusal before the send (the ask\'s gate answered «never», or the machine\'s own allow list): said as itself, nothing kept — the pass revoked, no «may be mapped» row', JSON.stringify([g13, g13o]));
    const MMg = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "          if (MachineMounts.mayHaveRun(e)) throw silent(true);\n          throw e;\n", "          throw silent(true);\n", 'src/machine-mounts.js'), 'b1754-asked').MachineMounts;
    const g13r = await gate13(MMg, 'op-not-allowed');
    ok(gateOf(g13r.unconfirmed) && g13r.revoked === 0, '⑬b RED: «asked» once the link answered (any failure after it) ⇒ the gate\'s refusal leaves a live pass and a false «may be mapped» row', JSON.stringify(g13r));
    // reds for the paired machine's words and for the kept pass
    const MMpair = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "    if (!(hw && (hw.transport === 'dial' || hw.deviceId))) return MW.refusal('push_windows_needs_device');\n", "    return MW.refusal('push_windows_needs_device');\n", 'src/machine-mounts.js'), 'b1754-paired').MachineMounts;
    const psr = await push13(MMpair, pairedSilent, 'windows', 'win13pr');
    ok(!!psr.err && psr.err.code === 'push_windows_needs_device', '⑬b RED: a road check that does not ask whether the machine is paired ⇒ a paired machine is told «pair this machine»', psr.err && psr.err.code);
    const MMkeep = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "        if (e && e.code === 'device_silent' && e.asked) pushSaid = { code: 'push_unconfirmed', params: {} };\n", "        if (false) pushSaid = null;\n", 'src/machine-mounts.js'), 'b1754-keep').MachineMounts;
    revoked13 = 0;
    const ddr = await push13(MMkeep, dropHosts, 'windows', 'win13dr');
    ok(!!ddr.err && revoked13 === 1, '⑬b RED: a dropped link after net use was asked taken for a refusal ⇒ the pass revoked under a drive that may be mapped', JSON.stringify({ err: ddr.err && ddr.err.code, revoked13 }));
    // a DIAL machine whose link is silent, read by the REAL machine kind: «did not answer — try again», never Windows' road
    const dialSilent = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial' }), deviceBounded: async () => { throw new Error('device link not responding within 10s (stand-in)'); } };
    revoked13 = 0; clear();
    const ds = await (async () => { const m0 = new MachineMounts({ dataDir: fs.mkdtempSync(path.join(P13, 'mm-')), hosts: dialSilent, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: PASS, rec: { id: 'tk13' } }), revoke: () => { revoked13++; } } }); m0._ensureRclone = async () => RC13; m0._davBase = async () => ({ base: 'https://hub.example.test', tunnelPort: null }); fs.mkdirSync(path.join(D, 'share13', 'dial13'), { recursive: true }); let e = null; await quiet(async () => { try { await m0.mountPush('h13', { folder: path.join(D, 'share13', 'dial13'), mode: 'ro' }); } catch (x) { e = x; } }); return e; })();
    ok(!!ds && ds.code === 'os_unknown' && revoked13 === 1, '⑬b a dial machine whose link is silent, read by the real machine kind: os_unknown («did not answer — try again»), the pass revoked, never the Windows road', ds && [ds.code, ds.message].join(' '));
    // the read's M2: a re-mount of a LINUX row on an ssh machine that is down keeps the row (the machine kind asked before the undo)
    const down13 = async (MMx) => {
      const w = await push13(MMx, sshHosts, 'linux', 'lin13m');
      if (w.err) return { err: w.err };
      w.mm.detectOS = MMx.prototype.detectOS;   // the REAL machine kind for the re-mount
      sshDown13 = true; revoked13 = 0; let e = null;
      await quiet(async () => { try { await w.mm.remount(w.r.id); } catch (x) { e = x; } });
      sshDown13 = false;
      const row = w.mm.list().find((x) => x.id === w.r.id) || null;
      return { e: e && e.code, row: row && ((row.said && row.said.code) || 'up'), revoked: revoked13 };
    };
    const dn = await down13(MachineMounts);
    ok(!dn.err && dn.e === 'os_unknown' && dn.row === 'os_unknown' && dn.revoked === 0, '⑬b a re-mount on a machine that does not answer (ssh down): refused before the undo — the row kept with its words (os_unknown), its pass not revoked', JSON.stringify(dn));
    const dnr = await down13(MMrm);
    ok(!dnr.err && dnr.e === 'push_remount_lost' && !dnr.row && dnr.revoked >= 1, '⑬b RED: the re-mount without its pre-check ⇒ the row gone and its pass revoked; the failure after the undo says so (push_remount_lost), never «nothing was changed»', JSON.stringify(dnr));

    // ── the cure round (主开发 r5954) ──
    const PV = await import(new URL('../src/lib/mount-page-verdicts.js', import.meta.url).href);
    const MWX = require(path.join(REPO, 'src/mount-error-words.js'));
    // THE MUST: an unconfirmed mount is a SUCCESS — its real answer (as res.json sends it) through the page's OWN verdict
    const verdictOf = (body) => PV.answerFailed({ ok: true, status: 200 }, JSON.parse(JSON.stringify(body)));
    const pageUses = fs.readFileSync(path.join(REPO, 'src/lib/mounts-dialog.js'), 'utf8').includes('if (answerFailed(res, d)) {');
    const MMerr = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "...(pushSaid ? { unconfirmed: true, said: { code: pushSaid.code, params: pushSaid.params } } : method === 'net-use' && !drive ? { said: { code: 'push_drive_unknown', params: {} } } : {}) };", "...(pushSaid ? { unconfirmed: true, errorCode: pushSaid.code, errorParams: pushSaid.params, error: MW.wordsFor(pushSaid.code, pushSaid.params) } : {}) };", 'src/machine-mounts.js'), 'b1754-errbody').MachineMounts;   // stale-pins: kept — the cure's own first form, planted back as the red
    const de = await push13(MMerr, dropHosts, 'windows', 'win13e');
    ok(gateOf(pageUses) && !!dd.r && dd.r.unconfirmed === true && !('error' in dd.r) && verdictOf(dd.r) === false && !!de.r && verdictOf(de.r) === true,
      '⑬b r5954 THE MUST: an unconfirmed mount\'s answer names no failure — the page\'s own verdict (mounts-dialog api → answerFailed) reads it as the success it is: the dialog closes, the state is said, no second Mount — RED: the answer carrying `error` reads as a failure', JSON.stringify({ pageUses, real: verdictOf(dd.r), red: de.r ? verdictOf(de.r) : null }));
    // (a) the unconfirmed mark is ON THE RECORD: a restart reads it, the card draws it (never «on machine»)
    const restart13 = (MMx, mm0) => new MMx({ dataDir: mm0.dataDir, hosts: dropHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => {} } });
    const after = restart13(MachineMounts, dd.mm).list().find((x) => x.id === dd.r.id) || null;
    const sbText = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8');
    const drawn = sbText.includes("pushUnconf ? tr('asked, not confirmed') : pushGone ? tr('gone on machine') : tr('on machine')") && sbText.includes("pushGone || pushUnconf ? 'off' : 'ok'");
    revoked13 = 0;
    const MMmem = MC13.load('src/machine-mounts.js', [
      ["mountedAt: Date.now(), ...(pushSaid ? { unconfirmed: true } : {}) };", 'mountedAt: Date.now() };'],   // stale-pins: kept — the mark kept in memory only (the cure's first form), planted back as the red
      ["    if (door) (this._doors || (this._doors = new Map())).set(id, Promise.resolve(door));\n", "    if (door) (this._doors || (this._doors = new Map())).set(id, Promise.resolve(door));\n    if (pushSaid) this._said().set(id, pushSaid);\n"],   // stale-pins: kept — the cure's first form's memory mark
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8')), 'b1754-memory').MachineMounts;
    const dm2 = await push13(MMmem, dropHosts, 'windows', 'win13a');
    const beforeR = dm2.r ? dm2.mm.list().find((x) => x.id === dm2.r.id) || null : null;
    const afterR = dm2.r ? restart13(MMmem, dm2.mm).list().find((x) => x.id === dm2.r.id) || null : null;
    ok(!!after && after.unconfirmed === true && !!after.said && after.said.code === 'push_unconfirmed' && PV.pushRowState(after) === 'unconfirmed' && PV.pushRowState(after, { down: true }) === 'unconfirmed' && gateOf(drawn)
      && !!beforeR && !!beforeR.said && beforeR.said.code === 'push_unconfirmed' && !!afterR && PV.pushRowState(afterR) === 'up',
      '⑬b r5954 (a): the unconfirmed mark is on the RECORD — after a restart the row is still «asked, not confirmed» (online or not: its badge never «on machine») — RED: the mark kept in memory says it until the restart, then reads «up»', JSON.stringify({ after: after && [after.unconfirmed, after.said], state: after && [PV.pushRowState(after), PV.pushRowState(after, { down: true })], drawn, red: [beforeR && beforeR.said && beforeR.said.code, afterR && PV.pushRowState(afterR)] }));
    // (b) «it left and no answer came» by CODE on both shapes: the client's timeout now has its own
    const toDevice = { runCmd: async (cmd, args, o = {}) => { if (cmd === 'cmd') { asks.push({ cmd, args: [...args], stdin: null, env: o.env || null }); throw Object.assign(new Error('run-cmd timeout'), { code: 'request-timeout', timedOut: true }); } return device.runCmd(cmd, args, o); } };   /* the client's own timeout shape */
    const toHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial' }), deviceBounded: async () => toDevice };
    const clientCoded = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8').includes("reject(Object.assign(new Error(payload.op + ' timeout'), { code: 'request-timeout', timedOut: true }));");
    revoked13 = 0; const tt = await push13(MachineMounts, toHosts, 'windows', 'win13t'); const ttRev = revoked13;
    const MMto = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "  static mayHaveRun(e) { return !!e && !e.stage && (e.code === 'link_lost' || e.code === 'request-timeout'); }", "  static mayHaveRun(e) { return !!e && !e.stage && e.code === 'link_lost'; }", 'src/machine-mounts.js'), 'b1754-timeout').MachineMounts;
    revoked13 = 0; const ttr = await push13(MMto, toHosts, 'windows', 'win13tr');
    ok(gateOf(clientCoded) && !tt.err && tt.r.unconfirmed === true && ttRev === 0 && !!ttr.err && revoked13 === 1,
      '⑬b r5954 (b): a request whose answer timed out (the client\'s own code, request-timeout) keeps the pass and says the state — RED: a timeout read as a refusal revokes the pass under a drive that may be mapped', JSON.stringify({ clientCoded, unconfirmed: tt.r && tt.r.unconfirmed, kept: ttRev === 0, red: ttr.err && ttr.err.code }));
    // (c) the device road carries «timed out»: a name read the device killed at its cap is «no answer», never Windows
    const capDevice = { runCmd: async (cmd, args, o = {}) => (cmd === 'uname' ? { code: 1, stdout: '', stderr: '', timedOut: true, signal: 'SIGTERM' } : device.runCmd(cmd, args, o)) };
    const capHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial' }), deviceBounded: async () => capDevice };
    const kindOn = async (MMx) => { const m0 = new MMx({ dataDir: fs.mkdtempSync(path.join(P13, 'mm-')), hosts: capHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => {} } }); try { return await m0.detectOS('h13'); } catch (e) { return 'refused:' + e.code; } };
    const MMcap = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "        return { code: r.code, stdout: r.stdout, stderr: r.stderr, ...(r.timedOut ? { ended: 'no-code' } : {}) };", "        return { code: r.code, stdout: r.stdout, stderr: r.stderr };", 'src/machine-mounts.js'), 'b1754-cap').MachineMounts;   // stale-pins: kept — the release's device return
    const kc = await kindOn(MachineMounts), kcr = await kindOn(MMcap);
    ok(kc === 'refused:os_unknown' && kcr === 'windows', '⑬b r5954 (c): a uname the device killed at its cap (timedOut) is «no answer» — os_unknown, never Windows — RED: the device road without its timedOut takes a Linux machine for Windows', JSON.stringify({ kc, red: kcr }));
    // (d) what costs nothing is asked BEFORE the undo (the folder, the loop guard); EVERY failure after the undo names the loss
    const fold13 = async (MMx) => {
      const w = await push13(MMx, sshHosts, 'linux', 'lin13d');
      if (w.err) return { err: w.err };
      fs.rmSync(path.join(D, 'share13', 'lin13d'), { recursive: true, force: true }); revoked13 = 0; let e = null;
      await quiet(async () => { try { await w.mm.remount(w.r.id); } catch (x) { e = x; } });
      const row = w.mm.list().find((x) => x.id === w.r.id) || null;
      return { e: e && e.code, row: row && ((row.said && row.said.code) || 'up'), revoked: revoked13 };
    };
    const fd = await fold13(MachineMounts), fdr = await fold13(MMrm);
    ok(!fd.err && fd.e === 'folder_missing' && fd.row === 'folder_missing' && fd.revoked === 0 && !fdr.err && fdr.e === 'push_remount_lost' && !fdr.row,
      '⑬b r5954 (d): a re-mount whose folder is gone is refused BEFORE the undo (folder_missing on the row, its pass kept) — RED: without the pre-check the row is gone, and its failure says so', JSON.stringify({ fd, fdr }));
    const late = await push13(MachineMounts, sshHosts, 'linux', 'lin13l');
    let lateE = null;
    if (late.r) { late.mm._davBase = async () => { throw MWX.refusal('no_dav_path'); }; await quiet(async () => { try { await late.mm.remount(late.r.id); } catch (x) { lateE = x; } }); }
    const MMlate = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "        throw MW.refusal('push_remount_lost', { detail: String(MW.wordsFor(e && e.code, (e && e.params) || {}) || (e && e.message) || e).slice(0, 240), ...(e && MW.known(e.code) ? { detailCode: e.code, detailParams: e.params || {} } : {}), ...left }); }", "        if (e && /^(?:os_unknown|push_device_silent|push_windows_needs_device)$/.test(String(e.code))) throw MW.refusal('push_remount_lost'); throw e; }", 'src/machine-mounts.js'), 'b1754-late').MachineMounts;   // stale-pins: kept — the follow's three-code wrap
    const lateR = await push13(MMlate, sshHosts, 'linux', 'lin13lr');
    let lateRE = null;
    if (lateR.r) { lateR.mm._davBase = async () => { throw MWX.refusal('no_dav_path'); }; await quiet(async () => { try { await lateR.mm.remount(lateR.r.id); } catch (x) { lateRE = x; } }); }
    const zhLate = lateE ? MWX.wordsFor(lateE.code, lateE.params || {}, { t: (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? p[k] : m)), lang: 'zh' }) : '';
    ok(!!lateE && lateE.code === 'push_remount_lost' && gateOf(/no path for the remote to reach this instance/.test(String(lateE.params && lateE.params.detail))) && gateOf(/its row is gone/.test(String(lateE.message))) && lateE.params.detailCode === 'no_dav_path'
      && !!lateRE && lateRE.code === 'no_dav_path',
      '⑬b r5954 (d): a failure only AFTER the undo (the address read) names the loss — push_remount_lost, its own cause inside, worded by its code in the reader\'s language — RED: the follow\'s three-code wrap lets that failure pass as itself, the loss unsaid', JSON.stringify({ code: lateE && lateE.code, cause: lateE && lateE.params && lateE.params.detailCode, red: lateRE && lateRE.code, zh: String(zhLate).slice(0, 60) }));
    // (e) a REFUSED undo stops the re-mount: never two rows, two passes
    const held13 = async (MMx) => {
      let minted = 0;
      const m0 = new MMx({ dataDir: fs.mkdtempSync(path.join(P13, 'mm-')), hosts: sshHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => { minted++; return { raw: PASS, rec: { id: 'tk13-' + minted } }; }, revoke: () => {} } });
      m0._ensureRclone = async () => RC13; m0._davBase = async () => ({ base: 'https://hub.example.test', tunnelPort: null }); m0.detectOS = async () => 'linux';
      fs.mkdirSync(path.join(D, 'share13', 'lin13h'), { recursive: true }); clear();
      let r0 = null; await quiet(async () => { r0 = await m0.mountPush('h13', { folder: path.join(D, 'share13', 'lin13h'), mode: 'ro' }); });
      const errs = [];
      await quiet(async () => { await Promise.all([m0.remount(r0.id), m0.remount(r0.id)].map((p) => p.catch((x) => { errs.push(x && x.code); }))); });   // two presses at once
      return { e: errs.join(','), rows: m0.list().filter((x) => x.dir === 'push').length, minted };
    };
    const hd = await held13(MachineMounts);
    const MMswallow = MC13.load('src/machine-mounts.js', [
      ["      try { undo = await this.unmount(id, { now, by }); } catch (e) { throw said(e); }", "      try { undo = await this.unmount(id, { now, by }); } catch { }"],   // stale-pins: kept — the release's swallow
      ["      if (inFlight.has(id)) return inFlight.get(id);\n", ''],
      ["    if (this._actRunning(key)) throw MW.refusal('push_running');", ''],   // r12412 (d): the one-act key, a later guard of the same road — the release had neither
      ["      if (this._actKindOf(rkey) === 'remount') throw MW.refusal('push_remount_running');", ''],   // r12770 (e): another re-mount of that folder said by name — the release had neither
      ["      if (this._actRunning(rkey)) throw MW.refusal('push_running');", ''],   // r12696 M-R (1): the re-mount asks the same key before its undo — the release had neither
      ["if (stood) throw MW.refusal(stood[1] === 'left' ? 'push_still_used' : again ? 'push_point_taken_again' : 'push_point_taken', { mountpoint: mp });", ''],   // r19271: nor that machine's table asked before a start, where the first of the two stands by then
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8')), 'b1754-swallow').MachineMounts;
    const hdr = await held13(MMswallow);
    ok(hd.e === '' && hd.rows === 1 && hd.minted === 2 && hdr.rows === 2 && hdr.minted === 3,
      '⑬b r5954 (e): two re-mounts of one row at once JOIN — one undo, one mount, one new pass, both presses answered by it — RED: the release\'s two undos (each found the record before either removed it, a refusal swallowed) make a second row and a second live pass', JSON.stringify({ hd, hdr }));

    // its read's S3: net use KILLED at the device's cap (timedOut — it may have mapped the drive): kept, said
    const capCmd = { runCmd: async (cmd, args, o = {}) => (cmd === 'cmd' ? { code: 1, stdout: '', stderr: '', timedOut: true, signal: 'SIGTERM' } : device.runCmd(cmd, args, o)) };
    const capCmdHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial' }), deviceBounded: async () => capCmd };
    revoked13 = 0; const kn = await push13(MachineMounts, capCmdHosts, 'windows', 'win13k'); const knRev = revoked13;
    const MMkn = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "      if (r && r.ended === 'no-code') pushSaid = { code: 'push_unconfirmed', params: {} };", "      if (false) pushSaid = null;", 'src/machine-mounts.js'), 'b1754-netcap').MachineMounts;
    revoked13 = 0; const knr = await push13(MMkn, capCmdHosts, 'windows', 'win13kr');
    ok(!kn.err && kn.r.unconfirmed === true && knRev === 0 && !!knr.err && knr.err.code === 'net_use_failed' && revoked13 === 1,
      '⑬b net use killed at the device\'s cap (it may have mapped the drive): the pass KEPT, the state said — RED: read as a failed net use, the pass revoked under a drive that may be mapped', JSON.stringify({ kept: knRev === 0, unconfirmed: kn.r && kn.r.unconfirmed, red: knr.err && knr.err.code }));

    // ── ⑬c B-dfaf (主开发 r5954) ──
    console.log('⑬c B-dfaf: the drive letter net use names is the mount point; one not known is said; Unmount removes it by its letter or says it cannot');
    const DRV = ['Drive Z: is now connected to https://hub.example.test/dav.\r\n\r\nThe command completed successfully.\r\n', '驱动器 Y: 现已连接到 https://hub.example.test/dav。\r\n命令成功完成。\r\n', 'The command completed successfully.\r\n', 'https://hub.example.test:443/dav', 'HTTPS://HUB.EXAMPLE.TEST:443/DAV', '驱动器 X:现已连接到 https://hub.example.test/dav。', 'Drive Z: is now connected to https://hub.example.test/dav.\r\nDrive Y: is now connected to https://hub.example.test/dav.\r\n', 'Drive z: is now connected to https://hub.example.test/dav.', 'Drive Z： is now connected to https://hub.example.test/dav.', 'Drive Ｚ: is now connected to https://hub.example.test/dav.', 'Drive Z: is now connected to https://hub.example.test/dav. (Z: again)'];
    const drives = DRV.map((s) => MachineMounts.driveOf(s));
    ok(JSON.stringify(drives) === JSON.stringify(['Z:', 'Y:', null, null, null, 'X:', null, null, null, null, 'Z:']), '⑬c driveOf: the letter net use names, in English or in Chinese (a CJK word right after its colon too); an answer naming none ⇒ unknown; a URL\'s scheme or port — upper case too — is no drive; r6092 (f): two letters, a lower-case one, a full-width colon or letter ⇒ none (the same letter twice is one)', JSON.stringify(drives));
    const unmount13 = async (mm, id) => { clear(); let r = null, e = null; await quiet(async () => { try { r = await mm.unmount(id); } catch (x) { e = x; } }); const del = asks.filter((a) => a.cmd === 'cmd' && a.args.join(' ').includes('/delete')).map((a) => a.args.join(' ')); return { side: r && r.machineSide, drive: r && r.drive, asked: asks.filter((a) => a.cmd === 'cmd' && /^net use [A-Z]:$/.test(a.args[1] || '')).length, del, err: e && e.code }; };
    const wz = await push13(MachineMounts, devHosts, 'windows', 'win13z');
    const wzRow = wz.mm && wz.r ? wz.mm.list().find((x) => x.id === wz.r.id) : null;
    const wzU = wz.r ? await unmount13(wz.mm, wz.r.id) : null;
    ok(!wz.err && wz.r.mountpoint === 'Z:' && !!wzRow && wzRow.mountpoint === 'Z:' && !wzRow.said && !!wzU && !wzU.side && JSON.stringify(wzU.del) === JSON.stringify(['/c net use Z: /delete /y']),
      '⑬c the drive letter net use named (Z:) is the row\'s mount point, and Unmount removes THAT drive (net use Z: /delete)', JSON.stringify({ mp: wz.r && wz.r.mountpoint, row: wzRow && [wzRow.mountpoint, wzRow.said], unmount: wzU }));
    netOut13 = 'The command completed successfully.\r\n';
    revoked13 = 0; const wn = await push13(MachineMounts, devHosts, 'windows', 'win13n');
    netOut13 = 'Drive Z: is now connected to https://hub.example.test/dav.\r\n\r\nThe command completed successfully.\r\n';
    const wnRow = wn.mm && wn.r ? wn.mm.list().find((x) => x.id === wn.r.id) : null;
    const wnU = wn.r ? await unmount13(wn.mm, wn.r.id) : null;
    const dlgSaid = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8').split("if (r.said) showToast(pushSaidText(r.said), r.unconfirmed ? { type: 'error' } : undefined);").length - 1;
    ok(!wn.err && wn.r.mountpoint === null && !!wn.r.said && wn.r.said.code === 'push_drive_unknown' && verdictOf(wn.r) === false && dlgSaid === 2 && !!wnRow && !!wnRow.said && wnRow.said.code === 'push_drive_unknown' && !!wnU && wnU.side === 'drive-unknown' && wnU.del.length === 0 && revoked13 === 1,
      '⑬c an answer naming no letter: the answer says so (a success the page words — both dialogs —, never «Mounted at null»), the row too (push_drive_unknown); Unmount runs nothing there and says so (drive-unknown), the pass revoked', JSON.stringify({ said: wn.r && wn.r.said, row: wnRow && wnRow.said, unmount: wnU, revoked13, dlgSaid }));
    // a record the release made (a posix path, net use) read by this hub: said, and its Unmount honest — RED: the release's own
    const MMold = MC13.load('src/machine-mounts.js', [
      ["mountpoint: method === 'net-use' ? drive : mp, ...(method === 'net-use' ? { davAddr: MachineMounts.davAddrOf(davUrl) } : {}),", 'mountpoint: mp,'],
      ["        if (!drive || !rec.davAddr) side = 'drive-unknown';\n",
        "        { const r = await this._run(rec.hostId, 'cmd', ['/c', `net use ${rec.mountpoint} /delete /y`]); if (this._notReached(r)) side = 'not-reached'; }\n        if (true) { }\n"],   // stale-pins: kept — the release's unmount: the path deleted whatever it holds (the chain after it never runs)
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8')), 'b1754-dfaf-release').MachineMounts;
    const wo = await push13(MMold, devHosts, 'windows', 'win13o');
    const woNow = wo.mm ? new MachineMounts({ dataDir: wo.mm.dataDir, hosts: devHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => { revoked13++; } } }) : null;   // the hub updated: this code reads the release's record
    const woRow = woNow && wo.r ? woNow.list().find((x) => x.id === wo.r.id) : null;
    const woU = woNow && wo.r ? await unmount13(woNow, wo.r.id) : null;
    const wo2 = await push13(MMold, devHosts, 'windows', 'win13o2'), woRU = wo2.r ? await unmount13(wo2.mm, wo2.r.id) : null;
    const sbDf = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8');
    ok(!!woRow && gateOf(/^\//.test(String(woRow.mountpoint))) && !!woRow.said && woRow.said.code === 'push_drive_unknown' && !!woU && woU.side === 'drive-unknown' && woU.del.length === 0
      && gateOf(sbDf.includes("r && r.machineSide === 'drive-unknown' ? tr('")) && gateOf(sbDf.includes("? '(' + tr('a drive whose letter is not known here') + ')' : m.mountpoint"))
      && !!woRU && !woRU.side && woRU.del.length === 1 && verdictOfGuard(/net use \/.+ \/delete/.test(woRU.del[0])),
      '⑬c a release-made Windows record (its mount point a posix path) read by this hub: the row says the letter is unknown, the card never shows that path, Unmount runs nothing there and says the drive stays — RED: the release\'s Unmount runs net use <a path> /delete, removes nothing and says «Unmounted»', JSON.stringify({ row: woRow && [woRow.mountpoint, woRow.said], unmount: woU, red: woRU }));

    // its read's S1: the letter is another mapping's now (dropped at a logoff, taken again) — left alone, said; RED: the release deletes it
    const wa = await push13(MachineMounts, devHosts, 'windows', 'win13x');
    netCheck13 = 'Local name        Z:\r\nRemote name       \\\\other.example.test\\share\r\nThe command completed successfully.\r\n';
    const waU = wa.r ? await unmount13(wa.mm, wa.r.id) : null;
    const MMnocheck = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "        if (!drive || !rec.davAddr) side = 'drive-unknown';\n", "        if (drive) { const r = await this._run(rec.hostId, 'cmd', ['/c', `net use ${drive} /delete /y`]); if (this._notReached(r)) side = 'not-reached'; }\n        else side = 'drive-unknown';\n        if (true) { }\n", 'src/machine-mounts.js'), 'b1754-dfaf-nocheck').MachineMounts;   // this unit's first form: the letter recorded, deleted unchecked
    const wa2 = await push13(MMnocheck, devHosts, 'windows', 'win13xr');
    const wa2U = wa2.r ? await unmount13(wa2.mm, wa2.r.id) : null;
    netCheck13 = null;
    ok(!!waU && waU.side === 'drive-other' && waU.drive === 'Z:' && waU.del.length === 0 && !!wa2U && JSON.stringify(wa2U.del) === JSON.stringify(['/c net use Z: /delete /y']),
      '⑬c a letter now held by ANOTHER mapping (net use Z: names another address): Unmount leaves it alone and says so (drive-other, r6092) — RED: a letter deleted unchecked (this unit\'s first form) removes that other drive, forced', JSON.stringify({ unmount: waU, red: wa2U }));
    // its read's S3: no probe confirms a Windows mount (`mount | grep` is no Windows probe) — the sweep gives no verdict, never «gone»
    const onHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial', deviceId: 'd13' }), deviceBounded: async () => device, dialOnline: () => true };
    const sweep13 = async (MMx) => { const w = await push13(MMx, onHosts, 'windows', 'win13s'); if (!w.r) return null; await quiet(async () => { try { await w.mm._healthSweep(); } catch { } }); const row = w.mm.list().find((x) => x.id === w.r.id); return row && row.remoteMounted; };
    const sw = await sweep13(MachineMounts);
    const MMsw = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "      const win = rec.method === 'net-use';\n", "      const win = false;\n", 'src/machine-mounts.js'), 'b1754-dfaf-sweep').MachineMounts;
    const swr = await sweep13(MMsw);
    ok(sw === true && swr === false, '⑬c the health sweep gives a Windows row no verdict (`mount | grep` is no Windows probe) — RED: probed by sh, a mapped drive reads «gone on machine»', JSON.stringify({ sw, red: swr }));
    // its read's S3: a re-mount of a row whose old drive is not known says the old drive stays (never a bare «Mounted»)
    const rmo = await push13(MMold, devHosts, 'windows', 'win13ro');
    let rmoR = null;
    if (rmo.r) { const now13 = new MachineMounts({ dataDir: rmo.mm.dataDir, hosts: onHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: PASS, rec: { id: 'tk13r' } }), revoke: () => {} } }); now13._ensureRclone = async () => RC13; now13._davBase = async () => ({ base: 'https://hub.example.test', tunnelPort: null }); now13.detectOS = async () => 'windows'; await quiet(async () => { try { rmoR = await now13.remount(rmo.r.id); } catch (x) { rmoR = { err: x.code }; } }); }
    ok(!!rmoR && rmoR.undoSide === 'drive-unknown' && rmoR.mountpoint === 'Z:', '⑬c a re-mount of a release-made row: the new drive\'s letter is its mount point, and the answer says the old drive stays (undoSide drive-unknown — the page\'s own words)', JSON.stringify(rmoR));
    // ── B-dfaf's cure round (主开发 r6092, THE LAW): Unmount removes a drive ONLY when `net use Z:` names the EXACT address this mount
    // mapped — host and port, a whole word, the host without regard to case; everything else is another's, left and said ──
    const PU = 'http://127.0.0.1:50001/dav', PUB = 'https://hub.example.test/dav';
    const NA = [
      [table13('\\\\127.0.0.1@50001\\DavWWWRoot\\dav'), PU, true], [table13('\\\\127.0.0.1@50001\\dav'), PU, true], [table13('http://127.0.0.1:50001/dav'), PU, true], [table13('http://127.0.0.1:50001/dav/'), PU, true],
      [table13('\\\\127.0.0.1@50002\\DavWWWRoot\\dav'), PU, false], [table13('http://127.0.0.1:50002/dav'), PU, false], [table13('\\\\127.0.0.10@50001\\DavWWWRoot\\dav'), PU, false],
      [table13('\\\\127.0.0.1\\DavWWWRoot\\dav'), PU, false], [table13('\\\\127.0.0.1@SSL@50001\\DavWWWRoot\\dav'), PU, false], [table13('\\\\127.0.0.1@50001\\DavWWWRoot\\dav2'), PU, false],
      [table13('\\\\127.0.0.1@50001\\DavWWWRoot\\dav\\sub'), PU, false], [table13('x\\\\127.0.0.1@50001\\DavWWWRoot\\dav'), PU, false], [table13('\\\\127.0.0.1@50001\\dav \\\\127.0.0.1@50002\\dav'), PU, false], [table13('\\\\127.0.0.1@50001\\dav extra'), PU, false], ['', PU, false],
      [table13('\\\\HUB.Example.TEST@SSL@443\\DavWWWRoot\\dav'), PUB, true], [table13('HTTPS://HUB.EXAMPLE.TEST/dav'), PUB, true], [table13('https://otherhub.example.test/dav'), PUB, false],
      [table13('https://hub.example.test.other/dav'), PUB, false], [table13('https://hub.example.test:8443/dav'), PUB, false], [table13('\\\\hub.example.test@SSL\\DavWWWRoot\\dav'), PUB, false],
    ];
    const naBad = NA.map(([out, addr, want], i) => (MachineMounts.namesAddress(out, addr) === want ? null : i)).filter((x) => x !== null);
    ok(naBad.length === 0 && MachineMounts.davAddrOf(PU) === PU && MachineMounts.davAddrOf(URL13) === PUB && MachineMounts.davAddrOf('https://hub.example.test:443/dav/') === PUB,
      '⑬c r6092 namesAddress: mine ONLY on the exact address — the backslash form with its port after an at sign, or the URL form; a whole word; the host without regard to case — and another\'s on the same host at another port, a longer host, no port, another scheme or path, a second address beside it, more after it on its line (its fresh read\'s S1: compared whole); the record keeps no sign-in', JSON.stringify({ naBad }));
    const uOf = async (MMx, folder, answer) => { const w = await push13(MMx, devHosts, 'windows', folder); netCheck13 = answer; try { return w.r ? { ...(await unmount13(w.mm, w.r.id)), rec: w.mm._state.mounts.length } : { err: w.err && w.err.code }; } finally { netCheck13 = null; } };
    const D1 = JSON.stringify(['/c net use Z: /delete /y']);
    base13 = { base: 'http://127.0.0.1:50001', tunnelPort: 50001 };   // THE TUNNEL'S SHAPE: the road a Windows mount really takes
    const tA = await push13(MachineMounts, devHosts, 'windows', 'win13t');
    const tRec = tA.mm && tA.r ? tA.mm._state.mounts.find((x) => x.id === tA.r.id) : null;
    const tAU = tA.r ? await unmount13(tA.mm, tA.r.id) : null;   // the letter holds this mount's own address (the table's backslash form)
    const tU = await uOf(MachineMounts, 'win13tu', table13('http://127.0.0.1:50001/dav'));
    const tP = await uOf(MachineMounts, 'win13tp', table13('\\\\127.0.0.1@50002\\DavWWWRoot\\dav'));   // the same host on ANOTHER port: a second hub's tunnel, a row of this hub whose letter was never recorded
    const tL = await uOf(MachineMounts, 'win13tl', table13('\\\\127.0.0.10@50001\\DavWWWRoot\\dav'));
    const tN = await uOf(MachineMounts, 'win13tn', table13('\\\\127.0.0.1\\DavWWWRoot\\dav'));   // a form this hub does not know (no port)
    // the reds of this cure round, as d54c971ad judged (ONE copy: each leg below reads its own symptom in it) — the host found anywhere,
    // any failed ask «nothing there», a failed delete unsaid, the newer row's old words, no same-address check, the first of two letters
    const MMd54 = MC13.load('src/machine-mounts.js', [
      ["          else if (!MachineMounts.namesAddress(q.stdout, rec.davAddr)) side = 'drive-other';\n", "          else if (!String(q.stdout || '').includes(new URL(rec.davAddr).hostname)) side = 'drive-other';\n"],
      ["          else if (q.code !== 0) side = MachineMounts.freeLetterAnswer(q) ? null : 'drive-not-said';   // (a): only its own «not found» means nothing is left there\n", "          else if (q.code !== 0) side = null;\n"],
      ["side = this._notReached(r) ? 'not-reached' : r.code !== 0 ? 'drive-left' : null; }", "side = this._notReached(r) ? 'not-reached' : null; }"],
      ["(x.mountedAt || 0) > (rec.mountedAt || 0))) side = 'drive-newer';", "(x.mountedAt || 0) > (rec.mountedAt || 0))) side = 'drive-unknown';"],
      ["this._state.mounts.some((x) => sib(x) && !MachineMounts.isDrive(x.mountpoint) && (x.davAddr ? x.davAddr === rec.davAddr : !x.tunnelPort && !rec.tunnelPort)) || ", ''],
      ["      const win = rec.method === 'net-use';\n", "      if (rec.method === 'net-use') continue;\n      const win = false;\n"],
      ["  static driveOf(out) { const ls = new Set([...String(out || '').matchAll(/(?:^|[^A-Za-z0-9])([A-Z]):(?![\\w\\\\/])/gm)].map((m) => m[1])); return ls.size === 1 ? [...ls][0] + ':' : null; }", "  static driveOf(out) { const m = /(?:^|[^A-Za-z0-9])([A-Z]):(?![\\w\\\\/])/m.exec(String(out || '')); return m ? m[1] + ':' : null; }"],   // stale-pins: kept — d54c971ad's driveOf (the first of two letters), planted back
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8')), 'b-dfaf-d54').MachineMounts;   // stale-pins: kept — d54c971ad's lines, planted back as this round's reds
    const tPr = await uOf(MMd54, 'win13tpr', table13('\\\\127.0.0.1@50002\\DavWWWRoot\\dav'));
    base13 = null;
    ok(!!tRec && tRec.davAddr === PU && !JSON.stringify(tRec).includes(PASS) && !!tAU && !tAU.side && JSON.stringify(tAU.del) === D1 && !!tU && !tU.side && JSON.stringify(tU.del) === D1
      && !!tP && tP.side === 'drive-other' && tP.drive === 'Z:' && tP.del.length === 0 && !!tL && tL.side === 'drive-other' && tL.del.length === 0 && !!tN && tN.side === 'drive-other' && tN.del.length === 0
      && !!tPr && JSON.stringify(tPr.del) === D1,
      '⑬c r6092 THE MUST, in the tunnel\'s shape (http://127.0.0.1:<port>): the record keeps the whole address (no pass); its own port, in either form ⇒ the drive removed; the same host on ANOTHER port, a longer host, a form with no port ⇒ left and said (drive-other, its letter) — RED: d54c971ad\'s compare (the host found anywhere) removes the drive on the same host\'s other port', JSON.stringify({ rec: tRec && tRec.davAddr, own: tAU, url: tU, port: tP, longer: tL, noPort: tN, red: tPr }));
    // (a) only the machine's own «not found» means nothing is left there
    const NF = { code: 2, stdout: '', stderr: 'The network connection could not be found.\r\n\r\nMore help is available by typing NET HELPMSG 2250.\r\n' };
    const NFzh = { code: 2, stdout: '', stderr: '找不到网络连接。\r\n\r\n请键入 NET HELPMSG 2250 以获得更多的帮助。\r\n' };
    const E67 = { code: 2, stdout: '', stderr: 'System error 67 has occurred.\r\n\r\nThe network name cannot be found.\r\n' };
    const aNF = await uOf(MachineMounts, 'win13af', NF), aZH = await uOf(MachineMounts, 'win13az', NFzh), a67 = await uOf(MachineMounts, 'win13a6', E67), a1 = await uOf(MachineMounts, 'win13a1', { code: 1, stdout: '', stderr: '' });
    const a67r = await uOf(MMd54, 'win13a6r', E67);
    ok(!!aNF && !aNF.side && aNF.del.length === 0 && !!aZH && !aZH.side && aZH.del.length === 0 && !!a67 && a67.side === 'drive-not-said' && a67.drive === 'Z:' && a67.del.length === 0 && !!a1 && a1.side === 'drive-not-said' && a1.del.length === 0
      && !!a67r && !a67r.side,
      '⑬c r6092 (a): only the machine\'s own «not found» (NET HELPMSG 2250, in English or Chinese) means nothing is left there; any other failed ask is not known — said (drive-not-said), nothing removed — RED: d54c971ad read every failed ask as «nothing there», a plain «Unmounted»', JSON.stringify({ aNF, aZH, a67, a1, red: a67r }));
    // (b) a delete that was reached and FAILED is said
    netDel13 = { code: 2, stdout: '', stderr: 'System error 2404 has occurred.\r\n\r\nThe device is being accessed by an active process.\r\n' };
    const bL = await uOf(MachineMounts, 'win13bl', null);
    const bLr = await uOf(MMd54, 'win13blr', null);
    netDel13 = null;
    ok(!!bL && bL.side === 'drive-left' && bL.drive === 'Z:' && JSON.stringify(bL.del) === D1 && !!bLr && !bLr.side && bLr.del.length === 1,
      '⑬c r6092 (b): a delete reached that failed (the drive in use) is said — drive-left, its letter — RED: d54c971ad said a plain «Unmounted» over a drive still mapped', JSON.stringify({ bL, red: bLr }));
    // (c) a newer row of this hub on that letter; and a row of this hub with the SAME address whose letter may be this one (the public road)
    const two13 = async (MMx, secondOut, newerFirst = false) => {
      clear(); const mm = mk(MMx, devHosts, 'windows'); let a = null, b = null;
      for (const f of ['win13n1', 'win13n2']) fs.mkdirSync(path.join(D, 'share13', f), { recursive: true });
      await quiet(async () => {
        try { a = await mm.mountPush('h13', { folder: path.join(D, 'share13', 'win13n1'), mode: 'ro' }); } catch { }
        await new Promise((r) => setTimeout(r, 5));   // the second row is the NEWER (mountedAt)
        const o = netOut13; if (secondOut != null) netOut13 = secondOut;
        try { b = await mm.mountPush('h13', { folder: path.join(D, 'share13', 'win13n2'), mode: 'ro' }); } catch { } finally { netOut13 = o; }
      });
      if (!a || !b) return { err: 'not mounted' };
      if (newerFirst) { const ub = await unmount13(mm, b.id); netCheck13 = NF; const ua = await unmount13(mm, a.id); netCheck13 = null; return { a: a.mountpoint, b: b.mountpoint, ua, ub }; }   // the newer's delete freed the letter: its «not found» answers the older's ask
      const ua = await unmount13(mm, a.id), ub = await unmount13(mm, b.id);
      return { a: a.mountpoint, b: b.mountpoint, ua, ub };
    };
    const NOLETTER = 'The command completed successfully.\r\n';
    const nw = await two13(MachineMounts, null), sh = await two13(MachineMounts, NOLETTER), nf = await two13(MachineMounts, null, true);
    const nwr = await two13(MMd54, null), shr = await two13(MMd54, NOLETTER);
    ok(!!nw.ua && nw.a === 'Z:' && nw.b === 'Z:' && nw.ua.side === 'drive-newer' && nw.ua.drive === 'Z:' && nw.ua.asked === 0 && nw.ua.del.length === 0 && !!nw.ub && !nw.ub.side && JSON.stringify(nw.ub.del) === D1
      && !!sh.ua && sh.a === 'Z:' && sh.b === null && sh.ua.side === 'drive-shared' && sh.ua.asked === 0 && sh.ua.del.length === 0 && !!sh.ub && sh.ub.side === 'drive-unknown'
      && !!nf.ub && !nf.ub.side && JSON.stringify(nf.ub.del) === D1 && !!nf.ua && !nf.ua.side && nf.ua.asked === 1 && nf.ua.del.length === 0
      && !!nwr.ua && nwr.ua.side === 'drive-unknown' && !!shr.ua && JSON.stringify(shr.ua.del) === D1,
      '⑬c r6092 (c): a newer row of this hub holding the letter — said as the newer mount\'s (drive-newer), nothing asked or removed; a row of this hub with the same address whose letter is not known — cannot tell whose, said (drive-shared), nothing removed; the NEWER row unmounted first removes its own drive (its fresh read\'s NIT: an older row on that letter is no «shared»), then the older finds the letter free — RED: d54c971ad\'s words there (drive-unknown: «a drive it mapped there stays», false); without the same-address check the drive that may be the other row\'s is removed', JSON.stringify({ nw, sh, nf, red: [nwr.ua, shr.ua] }));
    // its fresh read's S2: a tunnel port this hub does not hold now (a hub restart, before its forward is owned again) — the address proves nothing
    base13 = { base: 'http://127.0.0.1:50001', tunnelPort: 50001 };
    const reboot13 = (mm) => (mm ? new MachineMounts({ dataDir: mm.dataDir, hosts: devHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => { revoked13++; } } }) : null);   // a hub restart: the same records, nothing held yet
    const tR = await push13(MachineMounts, devHosts, 'windows', 'win13tr'), tRnow = reboot13(tR.mm);
    const tRU = tRnow && tR.r ? await unmount13(tRnow, tR.r.id) : null;
    // the reds of its fresh read, as the cure's first form judged (ONE copy): no tunnel-port check, no count of a net use out, the Unpair's answers thrown away
    const MMpre = MC13.load('src/machine-mounts.js', [
      ["          else if (rec.tunnelPort && !this._pushTunnelOwned.has(rec.id)) side = 'drive-port';   // its fresh read's S2: a tunnel port this hub does not hold now may be another's — its address proves nothing\n", ''],
      [" || (this._netUseFlight && this._netUseFlight.get(`${rec.hostId} ${rec.davAddr}`))) side = 'drive-shared';", ") side = 'drive-shared';"],
      ["      try { const r = await this.unmount(rec.id, { by, leaving: true }); if (r && r.machineSide) sides.push({ side: r.machineSide, ...(r.drive ? { drive: r.drive } : {}) }); else if (r && r.left) sides.push({ side: 'files-left', left: r.left }); } catch { }\n", "      try { await this.unmount(rec.id); } catch { }\n"],   // stale-pins: kept — the release's Unpair (its answers thrown away), planted back
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8')), 'b-dfaf-pre').MachineMounts;   // stale-pins: kept — the release's Unpair (its answers thrown away) planted back
    const tR2 = await push13(MMpre, devHosts, 'windows', 'win13tr2'), tR2now = tR2.mm ? new MMpre({ dataDir: tR2.mm.dataDir, hosts: devHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => { revoked13++; } } }) : null;
    const tR2U = tR2now && tR2.r ? await unmount13(tR2now, tR2.r.id) : null;
    // its fresh read's S3: the Unpair says each mount's machine side that was not plain (the route answers machineSides; its toast words each)
    const up = await push13(MachineMounts, devHosts, 'windows', 'win13up'), upNow = reboot13(up.mm);
    let ups = null; if (upNow) await quiet(async () => { ups = await upNow.onMachineUnpaired('h13'); });
    const up2 = await push13(MMpre, devHosts, 'windows', 'win13up2'), up2Now = up2.mm ? new MMpre({ dataDir: up2.mm.dataDir, hosts: devHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => { revoked13++; } } }) : null;
    let ups2 = null; if (up2Now) await quiet(async () => { ups2 = await up2Now.onMachineUnpaired('h13'); });
    base13 = null;
    const er13 = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8'), dp13 = fs.readFileSync(path.join(REPO, 'src/server/dial-pairing.js'), 'utf8');
    ok(!!tRU && tRU.side === 'drive-port' && tRU.drive === 'Z:' && tRU.asked === 1 && tRU.del.length === 0 && !!tR2U && JSON.stringify(tR2U.del) === D1
      && JSON.stringify(ups) === JSON.stringify([{ side: 'drive-port', drive: 'Z:' }]) && JSON.stringify(ups2) === '[]'
      && gateOf(dp13.includes('  return { machineSides };\n}\n')) && gateOf(er13.includes('  return { machineSides, again: false };\n}\n')) && gateOf(er13.includes('const made = { success: true, ...(machineSides.length ? { machineSides } : {}), ...(again ? { pairedAgain: true } : {}) };'))
      && verdictOfGuard(fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8').includes('const fates = ((gone && gone.machineSides) || []).map((x) => driveFateText(x.side, x.drive, tr, x.left)).filter(Boolean);')),
      '⑬c its fresh read (S2, S3): after a hub restart this mount\'s tunnel port is not held — the letter naming its address is left and said (drive-port), never removed; the Unpair answers each mount\'s machine side (machineSides) and its toast words each — REDs: without the port check the drive is removed; the release\'s Unpair throws every answer away', JSON.stringify({ tRU, red: tR2U, ups, ups2 }));
    // its fresh read's S4: a push on the public road whose net use is out (its row not written yet) holds the same address — an Unmount meanwhile cannot tell whose the letter is
    // r6271 (the train's first-try red, PLACED and cured): the scene's premise is awaited as a FACT — the stand-in machine's own receipt
    // of B's net use, or B's end (the scene unformed: red by that name) — never a count of loop turns; every part of both sides printed
    const fl13 = async (MMx, { stall = 0, oldWait = false } = {}) => {
      clear(); const mm = mk(MMx, devHosts, 'windows'); let a = null, b = null, rel = null;
      for (const f of ['win13q1', 'win13q2']) fs.mkdirSync(path.join(D, 'share13', f), { recursive: true });
      await quiet(async () => { try { a = await mm.mountPush('h13', { folder: path.join(D, 'share13', 'win13q1'), mode: 'ro' }); } catch { } });
      if (!a) return { scene: 'A was not mounted', out: false };
      clear(); netHold13 = new Promise((r) => { rel = r; });
      const received = new Promise((r) => { netOutSeen13 = r; });
      if (stall) { const f0 = mm._pushFolderChecks.bind(mm); mm._pushFolderChecks = async (...x) => { await new Promise((r) => setTimeout(r, stall)); return f0(...x); }; }   // THE WINDOW, placed: B's road to its net use held (no load, no signal)
      const netOut = () => asks.some((x) => x.cmd === 'cmd' && /^net use \* /.test(x.args[1] || ''));
      const l0 = console.log, w0 = console.warn; console.log = () => {}; console.warn = () => {};
      const bp = mm.mountPush('h13', { folder: path.join(D, 'share13', 'win13q2'), mode: 'ro' }).then((x) => { b = x; }, () => { });
      let scene;
      if (oldWait) { for (let i = 0; i < 2000 && !netOut(); i++) await new Promise((r) => setImmediate(r)); scene = netOut() ? 'out' : 'not out: the count of 2000 loop turns gave up first'; }   // stale-pins: kept — the leg's old wait, placed
      else scene = await Promise.race([received.then(() => 'out'), bp.then(() => (netOut() ? 'out' : 'B ended before its net use'))]);
      const out = scene === 'out';
      console.log = l0; console.warn = w0;
      const ua = out || oldWait ? await unmount13(mm, a.id) : null;
      netOutSeen13 = null; netHold13 = null; await quiet(async () => { rel(); await bp; });
      return { scene, out, ua, b: b && b.mountpoint };
    };
    const fl = await fl13(MachineMounts), flr = await fl13(MMpre);
    const sum13 = (x) => (x && x.ua ? `${x.ua.side || 'no side'}, asked ${x.ua.asked}, deleted ${x.ua.del.length}` : 'no Unmount');
    ok(fl.out === true && !!fl.ua && fl.ua.side === 'drive-shared' && fl.ua.asked === 0 && fl.ua.del.length === 0 && fl.b === 'Z:' && flr.out === true && !!flr.ua && JSON.stringify(flr.ua.del) === D1,
      `⑬c its fresh read (S4): while another push of the same address is out on that machine (net use RECEIVED by the machine, its row not written — scene: product «${fl.scene}», red copy «${flr.scene}»), an Unmount says it cannot tell whose the letter is — product: ${sum13(fl)}; B's letter ${fl.b} — RED (without the count): ${sum13(flr)}`, JSON.stringify({ fl, flr }));
    // r6271 PLACED AT WILL: a stall on B's road before its net use — the leg's OLD wait (a count of 2000 loop turns) gives up first and
    // reads the scene unformed (the false conjunct the train's line did not print); the cured wait (the machine's receipt) waits it out
    const STALL13 = 250;
    const flo = await fl13(MMpre, { stall: STALL13, oldWait: true }), fls = await fl13(MachineMounts, { stall: STALL13 }), flsr = await fl13(MMpre, { stall: STALL13 });
    ok(flo.out === false && fls.out === true && !!fls.ua && fls.ua.side === 'drive-shared' && fls.ua.asked === 0 && fls.ua.del.length === 0 && flsr.out === true && !!flsr.ua && JSON.stringify(flsr.ua.del) === D1,
      `⑬c r6271 PLACED: a ${STALL13} ms stall on the other push's road before its net use — the leg's OLD wait reads «${flo.scene}» (the train's first-try red); the cured wait reads «${fls.scene}» / «${flsr.scene}»: the product ${sum13(fls)}, the red copy ${sum13(flsr)}`, JSON.stringify({ flo, fls, flsr }));
    // (d) a re-mount says the new mount's own sentence AND the removed mount's drive — never one for the other
    const tId = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? p[k] : m)), said13 = (s) => 'SAID:' + s.code;
    const rms = await push13(MMold, devHosts, 'windows', 'win13rs');
    let rmsR = null;
    if (rms.r) { const n13 = new MachineMounts({ dataDir: rms.mm.dataDir, hosts: onHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: PASS, rec: { id: 'tk13s' } }), revoke: () => {} } }); n13._ensureRclone = async () => RC13; n13._davBase = async () => ({ base: 'https://hub.example.test', tunnelPort: null }); n13.detectOS = async () => 'windows'; const o = netOut13; netOut13 = NOLETTER; await quiet(async () => { try { rmsR = await n13.remount(rms.r.id); } catch (x) { rmsR = { err: x.code }; } }); netOut13 = o; }
    const rmd = await push13(MachineMounts, onHosts, 'windows', 'win13rd');
    let rmdR = null;
    if (rmd.r) { netCheck13 = table13('\\\\other.example.test@8080\\dav'); await quiet(async () => { try { rmdR = await rmd.mm.remount(rmd.r.id); } catch (x) { rmdR = { err: x.code }; } }); netCheck13 = null; }
    const rmsT = rmsR ? PV.remountToastText(rmsR, { t: tId, saidText: said13 }) : '', rmdT = rmdR ? PV.remountToastText(rmdR, { t: tId, saidText: said13 }) : '';
    const PVR = path.join(REPO, 'src/lib/mount-page-verdicts.js'), pvRed = path.join(P13, 'pv-said-only.mjs');
    fs.writeFileSync(pvRed, editAnchor(fs.readFileSync(PVR, 'utf8'), "  return fate ? `${now} ${fate}` : now;\n", "  return r && r.said ? now : fate ? `${now} ${fate}` : now;\n", 'src/lib/mount-page-verdicts.js'));   // stale-pins: kept — d54c971ad's page: the new mount's sentence alone
    const PVX = await import(require('url').pathToFileURL(pvRed).href);
    const rmsTr = rmsR ? PVX.remountToastText(rmsR, { t: tId, saidText: said13 }) : '';
    const sb13 = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8');
    ok(!!rmsR && !!rmsR.said && rmsR.said.code === 'push_drive_unknown' && rmsR.undoSide === 'drive-unknown' && gateOf(rmsT.startsWith('SAID:push_drive_unknown ')) && gateOf(rmsT.includes('did not know which drive on that machine was the removed mount’s'))
      && !!rmdR && rmdR.mountpoint === 'Z:' && rmdR.undoSide === 'drive-other' && rmdR.undoDrive === 'Z:' && gateOf(rmdT.startsWith('Mounted again. Drive Z: on that machine did not name'))
      && gateOf(PV.remountToastText({ mountpoint: 'Z:', undoSide: 'not-reached' }, { t: tId, saidText: said13 }).startsWith('Mounted again. That machine did not answer')) && PV.remountToastText({ mountpoint: 'Z:' }, { t: tId, saidText: said13 }) === 'Mounted'
      && sb13.split('showToast(remountToastText(r, { t: tr, saidText: pushSaidText }), r && r.unconfirmed ? { type: \'error\' } : undefined);').length - 1 === 3
      && rmsTr === 'SAID:push_drive_unknown',
      '⑬c r6092 (d): a re-mount says the new mount\'s own sentence AND the removed mount\'s drive (unknown; another\'s, with its letter; not reached) — all three ↻ doors — RED: d54c971ad\'s page said the new mount\'s sentence alone', JSON.stringify({ rms: rmsT.slice(0, 120), rmd: rmdT.slice(0, 80), red: rmsTr }));
    const FATES = ['drive-unknown', 'drive-newer', 'drive-other', 'drive-shared', 'drive-port', 'drive-not-said', 'drive-left', 'not-reached'].map((s) => PV.driveFateText(s, 'Z:', tId));
    ok(gateOf(FATES.every((x) => x && !x.includes('{drive}'))) && gateOf(FATES.slice(1, 7).every((x) => x.includes('Z:'))) && PV.driveFateText('not-listed', 'Z:', tId) === '' && PV.driveFateText(undefined, 'Z:', tId) === ''
      && verdictOfGuard(sb13.includes("r && driveFateText(r.machineSide, r.drive, tr) ? `${tr('Unmounted here.')} ${driveFateText(r.machineSide, r.drive, tr)}`")),
      '⑬c r6092 (a)–(c): every fate of the drive has its sentence, its letter in it, on the Unmount toast too', JSON.stringify(FATES.map((x) => x.slice(0, 40))));
    // (e) the delete closes the files open on that drive: the kb says it, and the dial Unpair's confirm (the one Unmount that asks) names the drives it removes
    const kb13 = fs.readFileSync(path.join(REPO, 'docs/kb-file-structure.md'), 'utf8');
    ok(gateOf(kb13.includes('the delete closes every file open on that drive')) && gateOf(sb13.includes("tr('The drives this hub mapped on it ({drives}) are removed there only where that machine still names this hub’s exact address for them — any file open on them is closed; any other drive is left, and the toast after the Unpair says so.', { drives: winDrives.join(', ') })"))
      && verdictOfGuard(sb13.includes("x.hostId === h.id && x.dir === 'push' && x.method === 'net-use'")),
      '⑬c r6092 (e): the kb says the delete closes every file open on that drive; the Unpair confirm names a Windows machine\'s drives and says so');
    // (f) an answer naming two letters, a lower-case letter, a full-width colon: no letter guessed — said; the row's line has no leading space
    const f3 = [];
    for (const [out, folder] of [['Drive Z: is now connected to https://hub.example.test/dav.\r\nDrive Y: is now connected to https://hub.example.test/dav.\r\n', 'win13f2'], ['Drive z: is now connected to https://hub.example.test/dav.\r\n', 'win13fl'], ['Drive Z： is now connected to https://hub.example.test/dav.\r\n', 'win13fw']]) {
      const o = netOut13; netOut13 = out; const w = await push13(MachineMounts, devHosts, 'windows', folder); netOut13 = o;
      f3.push(w.r ? [w.r.mountpoint, w.r.said && w.r.said.code] : [w.err && w.err.code]);
    }
    const f2r = MMd54.driveOf('Drive Z: is now connected to https://hub.example.test/dav.\r\nDrive Y: is now connected to https://hub.example.test/dav.\r\n');
    ok(JSON.stringify(f3) === JSON.stringify([[null, 'push_drive_unknown'], [null, 'push_drive_unknown'], [null, 'push_drive_unknown']]) && f2r === 'Z:'
      && !sb13.includes("' ' + tr('a drive whose letter is not known here')") && verdictOfGuard(sb13.includes("? '(' + tr('a drive whose letter is not known here') + ')' : m.mountpoint")),   // stale-pins: kept — the old leading space's ABSENCE, checked (r6092 (f))
      '⑬c r6092 (f): an answer naming two letters, a lower-case letter or a full-width colon names no drive — the mount says so (push_drive_unknown), never a letter guessed; the row\'s line has no leading space — RED: d54c971ad\'s driveOf took the first of two letters', JSON.stringify({ f3, red: f2r }));
    // ITS CURE ROUND (found at its line): a Windows tunnel NOT held is owned again by the sweep — a re-own that failed at the link's start is
    // retried, never left until the next link — and no sh is asked of a Windows machine (no mount table, no curl probe)
    const fwd13 = [];
    const devFwd = { runCmd: (cmd, args, o) => device.runCmd(cmd, args, o), reverseForward: async ({ port }) => { fwd13.push(port); return { port }; } };
    const fwdHosts = { get: () => ({ id: 'h13', name: 'h13', transport: 'dial', deviceId: 'd13' }), deviceBounded: async () => devFwd, dialOnline: () => true };
    const reown13 = async (MMx, folder) => {
      base13 = { base: 'http://127.0.0.1:50001', tunnelPort: 50001 };
      const w = await push13(MMx, fwdHosts, 'windows', folder);
      base13 = null;
      if (!w.r) return { err: w.err && w.err.code };
      const n = new MMx({ dataDir: w.mm.dataDir, hosts: fwdHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => { } } });   // a hub restart: nothing held yet
      n._doorOf = async () => ({ port: 1 }); n.localPort = () => 1;   // its own door and the hub's port, as the product has them (no socket here)
      const before = n._pushTunnelOwned.has(w.r.id);
      clear(); fwd13.length = 0;
      await quiet(async () => { try { await n._healthSweep(); } catch { } });
      const row = n.list().find((x) => x.id === w.r.id);
      return { before, owned: n._pushTunnelOwned.has(w.r.id), fwd: [...fwd13], sh: asks.filter((a) => a.cmd === 'sh').length, up: !!row && row.remoteMounted };
    };
    const ro13 = await reown13(MachineMounts, 'win13rw'), ro13r = await reown13(MMd54, 'win13rwr');
    ok(ro13.before === false && ro13.owned === true && JSON.stringify(ro13.fwd) === '[50001]' && ro13.sh === 0 && ro13.up === true && ro13r.before === false && ro13r.owned === false && ro13r.fwd.length === 0,
      '⑬c its cure round: a Windows tunnel not held (a hub restart) is owned again by the sweep, its own port, no sh asked, the row still «on machine» — RED: d54c971ad skipped the whole sweep for a Windows row, so a re-own that failed at the link\'s start stayed failed', JSON.stringify({ ro13, red: ro13r }));
    // ── B-dfaf's follow (主开发 r6198): (1) the tunnel's mark goes with the link; (2) the fate sentences in the page's needs table; (3) the
    // Unpair confirm says what the code does; also (its round's page): a release-made row of the public road counts as same-address ──
    // the reds, as ab3c33ced judged (ONE copy): the mark kept across an unlink, the offline belt without it, a release-made row not counted
    const MMfol = MC13.load('src/machine-mounts.js', [
      ["    for (const rec of this._state.mounts) if (rec.dir === 'push' && rec.hostId === hostId) this._pushTunnelOwned.delete(rec.id);\n", ''],
      ["      if (!this._online(rec.hostId)) { if (!this.hosts.held?.()) this._pushTunnelOwned.delete(rec.id); continue; }   // B-dfaf's follow (r6198 (1)): the belt for a missed link close — an offline machine holds no tunnel of this hub (a HELD machines list is no «offline»: its fresh read's S1)\n", "      if (!this._online(rec.hostId)) continue;\n"],
      ["(x.davAddr ? x.davAddr === rec.davAddr : !x.tunnelPort && !rec.tunnelPort)", "x.davAddr === rec.davAddr"],
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8')), 'b-dfaf-follow').MachineMounts;   // stale-pins: kept — ab3c33ced's lines, planted back as the follow's reds
    const unlink13 = async (MMx, folder, how) => {
      base13 = { base: 'http://127.0.0.1:50001', tunnelPort: 50001 };
      const w = await push13(MMx, devHosts, 'windows', folder);
      if (!w.r) { base13 = null; return { err: w.err && w.err.code }; }
      const before = w.mm._pushTunnelOwned.has(w.r.id);
      if (how === 'unlink') w.mm.onMachineUnlinked('h13');
      else await quiet(async () => { try { await w.mm._healthSweep(); } catch { } });   // devHosts: no dial link — the sweep finds the machine offline
      const after = w.mm._pushTunnelOwned.has(w.r.id);
      try { return { before, after, ...(await unmount13(w.mm, w.r.id)) }; } finally { base13 = null; }   // the letter names THIS mount's tunnel address (its fresh read's MUST)
    };
    const ulk = await unlink13(MachineMounts, 'win13ul', 'unlink'), blt = await unlink13(MachineMounts, 'win13bt', 'sweep');
    const ulkr = await unlink13(MMfol, 'win13ulr', 'unlink'), bltr = await unlink13(MMfol, 'win13btr', 'sweep');
    ok(ulk.before === true && ulk.after === false && ulk.side === 'drive-port' && ulk.del.length === 0 && blt.before === true && blt.after === false && blt.side === 'drive-port' && blt.del.length === 0
      && ulkr.after === true && JSON.stringify(ulkr.del) === D1 && bltr.after === true && JSON.stringify(bltr.del) === D1,
      '⑬c r6198 (1): the mark that this hub holds a mount\'s tunnel goes when its machine unlinks (and by the sweep\'s belt when it is offline): the port guard holds from the first moment — drive-port, nothing removed — RED: ab3c33ced kept the mark until a failed re-own, the letter naming that port removed', JSON.stringify({ ulk, blt, red: [ulkr, bltr] }));
    // also (its round's page): a release-made Windows row (a posix path, no address kept) of the public road maps the same /dav
    const rel13 = async (MMx, folder) => {
      const old = await push13(MMold, devHosts, 'windows', folder);   // the release's record
      if (!old.mm) return { err: 'no release row' };
      const now = new MMx({ dataDir: old.mm.dataDir, hosts: devHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: PASS, rec: { id: 'tk13rel' } }), revoke: () => { } } });
      now._ensureRclone = async () => RC13; now._davBase = async () => ({ base: 'https://hub.example.test', tunnelPort: null }); now.detectOS = async () => 'windows';
      fs.mkdirSync(path.join(D, 'share13', folder + 'n'), { recursive: true });
      let r = null; await quiet(async () => { try { r = await now.mountPush('h13', { folder: path.join(D, 'share13', folder + 'n'), mode: 'ro' }); } catch { } });
      if (!r) return { err: 'not mounted' };
      return { mp: r.mountpoint, ...(await unmount13(now, r.id)) };
    };
    const rl = await rel13(MachineMounts, 'win13rl'), rlr = await rel13(MMfol, 'win13rlr');
    ok(rl.mp === 'Z:' && rl.side === 'drive-shared' && rl.asked === 0 && rl.del.length === 0 && JSON.stringify(rlr.del) === D1,
      '⑬c its round\'s page: a release-made Windows row of the public road (no address kept, its letter not known) maps the same /dav — the new row\'s Unmount cannot tell whose the letter is: said (drive-shared), nothing asked or removed — RED: ab3c33ced counted only rows that keep an address', JSON.stringify({ rl, red: rlr }));
    // (2) every fate sentence and the Unpair confirm's are claimed by the page's needs table (its own notNeedOf); (3) the confirm's words
    const UNR = path.join(REPO, 'src/ui-needs.js'), UN13 = require(UNR);
    const UPTPL = 'The drives this hub mapped on it ({drives}) are removed there only where that machine still names this hub’s exact address for them — any file open on them is closed; any other drive is left, and the toast after the Unpair says so.';
    const tpl13 = ['drive-unknown', 'drive-newer', 'drive-other', 'drive-shared', 'drive-port', 'drive-not-said', 'drive-left', 'not-reached'].map((s) => PV.driveFateText(s, '{drive}', (x) => x)).concat([UPTPL]);
    const UNX = MC13.load('src/ui-needs.js', editAnchor(fs.readFileSync(UNR, 'utf8'), 'match: oneOf(DRIVE_FATES) },', 'match: /^Removing drive \\{drive\\} on that machine failed, so it stays mapped; / },', 'src/ui-needs.js'), 'b-dfaf-needs');   // stale-pins: kept — ab3c33ced's one row
    const unclaimed = tpl13.filter((s) => !UN13.notNeedOf(s)), unclaimedR = tpl13.filter((s) => !UNX.notNeedOf(s));
    const sbF = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8');
    ok(tpl13.length === 9 && gateOf(tpl13.every((s) => s && !/^\s*$/.test(s))) && unclaimed.length === 0 && unclaimedR.length === 8 && verdictOfGuard(sbF.includes("tr('" + UPTPL + "', { drives: winDrives.join(', ') })")),
      '⑬c r6198 (2), (3): every fate sentence of a Windows drive and the Unpair confirm\'s are claimed by the page\'s needs table (a non-need: an outcome, its way out inside it); the confirm says a drive goes only where the machine names this hub\'s exact address, the others left and said — RED: ab3c33ced\'s table claimed one of them', JSON.stringify({ unclaimed, red: unclaimedR.length }));
    // (5) the failure words of EVERY road hold no pass: rclone's log tail, net use's own words
    const fail13 = async (MMx) => {
      rcEcho13 = true; const rf = await push13(MMx, devHosts, 'linux', 'lin13f'); rcEcho13 = false;   // the device road: the line's stderr is empty, so the failure words are rclone's log tail (ssh says node's «Command failed: …», which holds no pass)
      netEcho13 = true; const nf = await push13(MMx, devHosts, 'windows', 'win13f'); netEcho13 = false;
      return { rf: String((rf.err && rf.err.message) || ''), nf: String((nf.err && nf.err.message) || ''), nfCode: nf.err && nf.err.code };
    };
    const f13 = await fail13(MachineMounts);
    ok(gateOf(/rclone mount failed: rclone: the bearer … was refused/.test(f13.rf)) && !f13.rf.includes(PASS) && f13.nfCode === 'net_use_failed' && gateOf(/the password … is not valid/.test(f13.nf)) && !f13.nf.includes(PASS),
      '⑬b rclone failing with its token in its log, net use failing with its password in its words: each failure says its words with the pass cut out', JSON.stringify({ rf: f13.rf.slice(0, 160).split(PASS).join('<PASS>'), nf: f13.nf.slice(0, 160).split(PASS).join('<PASS>') }));
    const MMsc = MC13.load('src/machine-mounts.js', [
      ["const detail = scrub((r.stderr || r.stdout || '').trim() || (tail.stdout || '').trim() || `no output — see ${logf} on the machine`);", "const detail = ((r.stderr || r.stdout || '').trim() || (tail.stdout || '').trim() || `no output — see ${logf} on the machine`);"],   // stale-pins: kept — the release's failure words
      ["throw MW.refusal('net_use_failed', { detail: scrub(r.stderr || r.stdout).slice(0, 200) });", "throw MW.refusal('net_use_failed', { detail: (r.stderr || r.stdout).slice(0, 200) });"],   // stale-pins: kept — the release's failure words
    ].reduce((s, [now, was]) => editAnchor(s, now, was, 'src/machine-mounts.js'), fs.readFileSync(MMR, 'utf8')), 'b1754-scrub').MachineMounts;
    const f13r = await fail13(MMsc);
    ok(gateOf(f13r.rf.includes(PASS)) && verdictOfGuard(f13r.nf.includes(PASS)), '⑬b RED: the release\'s failure words planted back ⇒ rclone\'s log tail and net use\'s words carry the pass into the push\'s error', JSON.stringify({ rf: f13r.rf.includes(PASS), nf: f13r.nf.includes(PASS) }));
    // (5) the device's act line for a run names its words and its input's SIZE — never its env (the env road rests on it)
    const DAR = path.join(REPO, 'src/device-acts.js'), DA13 = require(DAR);
    const ask13 = { op: 'run-cmd', cmd: 'cmd', args: ['/c', 'net use * https://hub.example.test/dav /user:vibespace %VS_PASS% /persistent:no'], env: { VS_PASS: PASS }, stdin64: Buffer.from(PASS + '\n').toString('base64'), by: 'system:machine-mounts' };
    const s13 = String(DA13.summaryOf(ask13));
    const DAX = MC13.load('src/device-acts.js', editAnchor(fs.readFileSync(DAR, 'utf8'), "case 'run-cmd': return clean(x.shell != null ? `shell: ${x.shell}` : argvOf(x.cmd, x.args)) + (x.stdin64 ? ` · stdin ${size(b64len(x.stdin64))}` : '');", "case 'run-cmd': return clean(x.shell != null ? `shell: ${x.shell}` : argvOf(x.cmd, x.args)) + (x.stdin64 ? ` · stdin ${size(b64len(x.stdin64))}` : '') + (x.env ? ' · env ' + Object.values(x.env).join(',') : '');", 'src/device-acts.js'), 'b1754-actenv');
    const s13x = String(DAX.summaryOf(ask13));
    ok(!s13.includes(PASS) && gateOf(s13.includes('net use')) && gateOf(/stdin \d+ B/.test(s13)) && verdictOfGuard(s13x.includes(PASS)),
      '⑬b the device\'s act line for a run names its words and its input\'s size, never its env — RED: an act line that prints the env carries the pass', JSON.stringify({ line: s13.slice(0, 160), red: s13x.includes(PASS) }));
    // (5) the run's door itself: a copy without it starts the process with the secret in its words
    const MMdoor = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), '    if (secret && [cmd, ...(args || [])].some(', '    if (false && [cmd, ...(args || [])].some(', 'src/machine-mounts.js'), 'b1754-door').MachineMounts;
    clear(); let eDoor = null;
    try { await mk(MMdoor, sshHosts, 'linux')._run('h13', 'sh', ['-c', 'echo ' + PASS], { input: PASS + '\n', secret: PASS }); } catch (e) { eDoor = e; }
    ok(!eDoor && verdictOfGuard(recs().some((r) => r.prog === 'ssh' && r.kind === 'argv' && r.t.includes(PASS))), '⑬b RED: the run\'s door taken away ⇒ the ssh client is started with the secret in its words', eDoor ? eDoor.message : 'started');
    // (6) the machine kind: a run that did not answer is UNKNOWN (asked again, then refused by name) — never «Windows»
    const os13 = async (MMx, answers) => {
      const m0 = new MMx({ dataDir: fs.mkdtempSync(path.join(P13, 'mm-')), hosts: sshHosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({}), revoke: () => {} } });
      let i = 0; m0._run = async () => answers[Math.min(i++, answers.length - 1)];
      try { return await m0.detectOS('h13'); } catch (e) { return 'refused:' + e.code; }
    };
    const A255 = { code: 255, stdout: '', stderr: 'ssh: connect to host h13.example.test port 22: Connection timed out' }, ALIN = { code: 0, stdout: 'Linux\n', stderr: '' };
    const A127 = { code: 127, stdout: '', stderr: 'sh: 1: uname: not found' }, ACMD = { code: 1, stdout: '', stderr: "'uname' is not recognized as an internal or external command,\r\noperable program or batch file." };
    const ADEV = { code: 1, stdout: '', stderr: 'device unreachable: device link not responding within 10s' };
    const APS7 = { code: 1, stdout: '', stderr: "uname: The term 'uname' is not recognized as a name of a cmdlet, function, script file, or executable program." };
    const ALOC = { code: 1, stdout: '', stderr: "'uname' n'est pas reconnu en tant que commande interne ou externe." }, ANOCODE = { code: 1, stdout: '', stderr: '', ended: 'no-code' };
    const kinds = [await os13(MachineMounts, [A255, ALIN]), await os13(MachineMounts, [A255, A255]), await os13(MachineMounts, [A127]), await os13(MachineMounts, [ACMD]), await os13(MachineMounts, [ADEV, ADEV]),
      await os13(MachineMounts, [APS7]), await os13(MachineMounts, [ALOC]), await os13(MachineMounts, [ANOCODE, ANOCODE])];
    ok(JSON.stringify(kinds) === JSON.stringify(['linux', 'refused:os_unknown', 'windows', 'windows', 'refused:os_unknown', 'windows', 'windows', 'refused:os_unknown']),
      '⑬b the machine kind: ssh failing once then «Linux» ⇒ linux; ssh failing twice ⇒ os_unknown; uname not there, ANSWERED (sh 127, cmd, PowerShell 7, in French) ⇒ windows; an unreachable device, a run with no code of its own ⇒ os_unknown', JSON.stringify(kinds));
    const MMos = MC13.load('src/machine-mounts.js', editAnchor(fs.readFileSync(MMR, 'utf8'), "      if (MachineMounts.unameAbsent(r)) return 'windows';\n", "      return 'windows';   // the release: any run that named no system\n", 'src/machine-mounts.js'), 'b1754-os').MachineMounts;
    const kr = await os13(MMos, [A255, A255]);
    ok(kr === 'windows', '⑬b RED: the release\'s machine kind planted back ⇒ an ssh run that did not answer is taken for Windows (a Linux machine sent to the Windows road)', kr);
  }
  // ── B-98a7 (主开发 r9359): THE OPS LOG's FAILED MOUNT SAYS NO PART OF ITS SECRET — src/opslog.js mounts its CephFS folder at the hub's
  // start with the client key in mount's -o word (a named row of the spawn census until the file option is proven); a failed or timed-out
  // mount was said with Node's own execFile message, «Command failed: <the program and every argument>»: the key's head, or all of it, in
  // the journal. A stand-in execFile (nothing runs) fails the mount in Node's own error shapes — an ended failure with its own error
  // line, a kill at the call's bound — and the warn line holds no part of the planted key; RED (the release's line, in a copy): the key
  {
    console.log('B-98a7: the ops log\'s failed CephFS mount is said by its code, its signal and its own error line — never its arguments');
    const MCB = mutantCopies('mount-argv-b98a7', REPO), cp = require('node:child_process'), CP0 = cp.execFile, ENV0 = { ...process.env };
    const OLR = path.join(REPO, 'src/opslog.js'), OLSRC = fs.readFileSync(OLR, 'utf8');
    const KEY = ['AQB', 'x9QtZmVy', 'c2V5Y2xp', 'ZW50a2V5', 'MTIzNA=='].join('');   // a client key's shape, put together here (never a literal)
    const holds = (t) => { for (let i = 0; i + 8 <= KEY.length; i++) if (String(t).includes(KEY.slice(i, i + 8))) return true; return false; };
    const ENV = { VIBESPACE_OPSLOG_DIR: '/srv/vs-opslog', VIBESPACE_OPSLOG_CEPHFS_MONS: '10.0.0.1:6789', VIBESPACE_OPSLOG_CEPHFS_PATH: '/o', VIBESPACE_OPSLOG_CEPHFS_NAME: 'ops', VIBESPACE_OPSLOG_CEPHFS_SECRET: KEY };
    const ENDED = { stderr: 'mount error 13 = Permission denied\n', err: { code: 32, killed: false, signal: null } }, KILLED = { stderr: '', err: { code: null, killed: true, signal: 'SIGTERM' } };
    const SPAWN = { stderr: '', err: { code: 'ENOENT', errno: -2, syscall: 'spawn sudo', path: 'sudo', killed: false, signal: null } };   // the program never started (Node's spawn failure)
    // sudo's own refusal quotes the whole command (sudoers: «Sorry, user %s is not allowed to execute '%s%s%s' as %s%s%s on %s.»)
    const DENIED = { stderr: `Sorry, user vibe is not allowed to execute '/usr/bin/mount -t ceph 10.0.0.1:6789:/o /srv/vs-opslog -o name=ops,secret=${KEY},mds_namespace=cephfs' as root on h.\n`, err: { code: 1, killed: false, signal: null } };
    // r9420 F1: a key value holding a line break (an env value made from a file with a break in it), wrapped by sudo across lines
    const KEY_A = KEY.slice(0, 20), KEY_B = KEY.slice(20), ENV_NL = { ...ENV, VIBESPACE_OPSLOG_CEPHFS_SECRET: `${KEY_A}\n${KEY_B}` };
    const WRAPPED = { stderr: `Sorry, user vibe is not allowed to execute '/usr/bin/mount -t ceph 10.0.0.1:6789:/o /srv/vs-opslog -o name=ops,secret=${KEY_A}\n    ${KEY_B},mds_namespace=cephfs' as root on h.\n`, err: { code: 1, killed: false, signal: null } };
    const failOnce = async (src, tag, how, env = ENV) => {
      const lines = [], warn = console.warn, seen = { mount: null };
      cp.execFile = (file, args, o, cb) => {   // the stand-in: nothing runs; the mkdir answers, the mount fails as Node says a failure
        if (typeof o === 'function') { cb = o; o = {}; }
        if (args[1] === 'mount') {
          seen.mount = [file, ...args].join(' ');
          // r9420 F2: the runtime's REAL shape — its message AND the whole command (cmd) and the argument list (spawnargs) as fields
          const e = Object.assign(new Error(`Command failed: ${[file, ...args].join(' ')}\n${how.stderr}`), { cmd: [file, ...args].join(' '), spawnargs: [file, ...args] }, how.err);
          setImmediate(() => cb(e, '', how.stderr));
        } else setImmediate(() => cb(null, '', ''));
        return { on() { } };
      };
      Object.assign(process.env, env);
      console.warn = (...a) => lines.push(a.map(String).join(' '));
      try {
        MCB.load('src/opslog.js', src, tag, src === OLSRC ? { same: true } : {}).setupOpslog('0.0.0-test');   // the product as it is: a copy of its own (env read at load)
        for (let i = 0; i < 400 && !lines.some((l) => l.startsWith('[opslog]')); i++) await new Promise((r) => setTimeout(r, 5));
      } finally {
        console.warn = warn; cp.execFile = CP0;
        for (const k of Object.keys(env)) { if (k in ENV0) process.env[k] = ENV0[k]; else delete process.env[k]; }
      }
      return { line: lines.find((l) => l.startsWith('[opslog]')) || '', mount: seen.mount };
    };
    const e1 = await failOnce(OLSRC, 'b98a7-ended', ENDED), k1 = await failOnce(OLSRC, 'b98a7-killed', KILLED), s1 = await failOnce(OLSRC, 'b98a7-spawn', SPAWN), d1 = await failOnce(OLSRC, 'b98a7-denied', DENIED);
    const w1 = await failOnce(OLSRC, 'b98a7-wrapped', WRAPPED, ENV_NL);
    const HEAD = '[opslog] cephfs mount failed — ops log disabled: ';
    ok([e1, k1, s1, d1].every((x) => String(x.mount).includes(`secret=${KEY}`) && !holds(x.line))
      && e1.line === HEAD + 'exit 32 — mount error 13 = Permission denied' && k1.line === HEAD + 'ended by SIGTERM at its 30 s bound' && s1.line === HEAD + 'not started (ENOENT)'
      && d1.line.startsWith(HEAD + "exit 1 — Sorry, user vibe is not allowed to execute '/usr/bin/mount -t ceph") && d1.line.includes(' -o …'),   // r9420: the whole -o word is the primary cut

      `B-98a7: the key rode the mount's words (the premise), and each failure says its code, its signal and its own error line with no part of the key — «${e1.line}» · «${k1.line}» · «${s1.line}» · sudo's refusal «${d1.line}»`, { e1: e1.line, k1: k1.line, s1: s1.line, d1: d1.line });
    ok(String(w1.mount).includes(KEY_A) && String(w1.mount).includes(KEY_B) && w1.line.startsWith(HEAD + 'exit 1 — ') && !holds(w1.line),
      `B-98a7 (r9420 F1): a key holding a line break, wrapped by sudo across lines — the cut comes over the WHOLE output before the last line is chosen: «${w1.line}»`, w1.line);
    const WRAPR = editAnchor(OLSRC, "  const own = cutMountSecret(stderr, { word, value: secret }).trim().split('\\n').filter(Boolean).pop() || '';\n",
      "  let own = String(stderr || '').trim().split('\\n').filter(Boolean).pop() || '';\n  if (secret) own = own.split(String(secret)).join('…');\n", 'src/opslog.js');   // stale-pins: kept — 9041d5db5's order puts back
    const w2 = await failOnce(WRAPR, 'b98a7-wrapped-red', WRAPPED, ENV_NL);
    ok(holds(w2.line), `B-98a7 (r9420 F1) RED (9041d5db5's order — the last line chosen, then the whole value cut — in a copy): the key's second line stands in the journal — «${w2.line.split(KEY_B).join('<KEY-LINE-2>').slice(0, 150)}»`);
    const CMDR = editAnchor(OLSRC, "_mountFailWords(err, stderr, process.env.VIBESPACE_OPSLOG_CEPHFS_SECRET || '', opts)", "String((err && err.cmd) || '')", 'src/opslog.js'), c2 = await failOnce(CMDR, 'b98a7-cmd-red', ENDED);
    const ARGR = editAnchor(OLSRC, "_mountFailWords(err, stderr, process.env.VIBESPACE_OPSLOG_CEPHFS_SECRET || '', opts)", "String((err && err.spawnargs) || '')", 'src/opslog.js'), a2 = await failOnce(ARGR, 'b98a7-args-red', ENDED);
    ok(holds(c2.line) && holds(a2.line), 'B-98a7 (r9420 F2) REDs (a copy printing the error\'s cmd field; one printing its spawnargs): the stand-in carries the runtime\'s real fields, so either print puts the key in the journal');
    const OLD = editAnchor(OLSRC, "console.warn('[opslog] cephfs mount failed — ops log disabled:', _mountFailWords(err, stderr, process.env.VIBESPACE_OPSLOG_CEPHFS_SECRET || '', opts));", "console.warn('[opslog] cephfs mount failed — ops log disabled:', String(err?.message || 'not mounted').slice(0, 160));", 'src/opslog.js');   // stale-pins: kept — the RED puts the release's line back
    const e2 = await failOnce(OLD, 'b98a7-ended-red', ENDED), k2 = await failOnce(OLD, 'b98a7-killed-red', KILLED);
    ok(holds(e2.line) && holds(k2.line), `B-98a7 RED (the release's line, in a copy): Node's «Command failed: …» puts the key's characters in the journal — «${e2.line.split(KEY).join('<KEY>').slice(0, 150)}…»`);
    const NOCUT = editAnchor(OLSRC, "  const own = cutMountSecret(stderr, { word, value: secret }).trim().split('\\n').filter(Boolean).pop() || '';\n", "  const own = String(stderr || '').trim().split('\\n').filter(Boolean).pop() || '';\n", 'src/opslog.js'), d2 = await failOnce(NOCUT, 'b98a7-denied-red', DENIED);
    ok(holds(d2.line), `B-98a7 RED (the key not cut out of the program's own line, in a copy): sudo's refusal puts it in the journal — «${d2.line.split(KEY).join('<KEY>').slice(0, 150)}…»`);
  }

  // ⑭ 主开发 r10191 / r10195 (the owner's word, 2026-12-08): OneDrive mounts default to HTTP/1.1 — ONE row cell (http1), ONE place in the
  // builder (httpArgs), the person's setting mounts.onedriveHttp1 turns it back; a daemon takes it at its START only (one transport a
  // process), so nothing running is torn down for it — not at the update, not at a change of the setting
  console.log('⑭ r10195: OneDrive mounts default to HTTP/1.1 (one row cell, one place, one setting; a running daemon untouched)');
  {
    const ROW_OD = PROV.rowOf('onedrive'), others = PROV.rows.filter((r) => r.id !== 'onedrive');
    const has = (f) => RCLONE_1693.includes(f);
    const build = (Ax, row, o = {}) => Ax.rcloneMountArgs({ row, remote: 'VS:', mountpoint: '/MP', cacheDir: '/CACHE', hasFlag: has, ...o });
    // the positive control: a OneDrive row yields the flag (the storage, its child, a read-only one), another provider's row does not, the
    // setting turned off yields none, a program without the flag yields none
    const mgr14 = makeMgr(MountManager, 'http1', [{ id: 'od', name: 'od', type: 'onedrive' }, { id: 'odc', name: 'odc', parentId: 'od', remotePath: 'Docs' },
      { id: 'odro', name: 'odro', type: 'onedrive', mode: 'ro' }, { id: 'gd', name: 'gd', type: 'drive' }, { id: 's3p', name: 's3p', type: 's3', bucket: 'b' },
      { id: 'rlo', name: 'rlo', type: 'rclone', rcloneType: 'local' }, { id: 'wd', name: 'wd', type: 'webdav' }]);
    mgr14._getSetting = () => undefined;   // the schema's default (unset ⇒ on)
    const on = Object.fromEntries(['od', 'odc', 'odro', 'gd', 's3p', 'rlo', 'wd'].map((id) => [id, argvOf(mgr14, id)]));
    mgr14._getSetting = (k) => (k === 'mounts.onedriveHttp1' ? false : undefined);
    const off = Object.fromEntries(Object.keys(on).map((id) => [id, argvOf(mgr14, id)]));
    const dh = (a) => a.filter((w) => w === '--disable-http2').length;
    ok(dh(on.od) === 1 && dh(on.odc) === 1 && dh(on.odro) === 1 && ['gd', 's3p', 'rlo', 'wd'].every((id) => dh(on[id]) === 0),
      '⑭ the positive control: a OneDrive storage, its child and a read-only one carry --disable-http2 once; Google Drive, s3, a local rclone and WebDAV rows carry none', JSON.stringify({ od: on.od.slice(-6), gd: dh(on.gd) }));
    ok(Object.keys(off).every((id) => dh(off[id]) === 0) && JSON.stringify(off.od) === JSON.stringify(on.od.filter((w) => w !== '--disable-http2')),
      '⑭ the setting turned back (mounts.onedriveHttp1 off): no mount carries the flag, and the OneDrive argv is the same words without it');
    ok(['gd', 's3p', 'rlo', 'wd'].every((id) => JSON.stringify(on[id]) === JSON.stringify(off[id])), '⑭ every other provider\'s argv is the same whatever the setting (byte for byte)');
    ok(dh(build(A, ROW_OD, { hasFlag: (f) => f !== 'disable-http2' && has(f) })) === 0, '⑭ a program that does not know the flag gets none (an unknown flag makes rclone refuse to start)');
    ok(others.every((r) => r.http1 === undefined) && ROW_OD.http1 === true, `⑭ the census: only the OneDrive row declares the cell (${others.length} other rows declare none)`);
    ok(A.httpFormOf(on.od) === 'HTTP/1.1' && /^HTTP\/2/.test(A.httpFormOf(off.od)) && /^HTTP\/2/.test(A.httpFormOf(on.gd)), '⑭ the form a daemon starts on, as its journal line names it: HTTP/1.1 with the flag, HTTP/2 without');
    const MSRC = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
    ok(/const args = this\._mountArgv\(m, \{ remote, mp, cacheDir, rcSocket: this\._rcSocketReady\(m\), bare \}\);\n\s*const httpLine = httpLineOf\(rowFor\(this, m\), args\);[^\n]*\n\s*if \(httpLine\) console\.warn\(`\[mounts\] \$\{m\.id\}: \$\{httpLine\}`\);/.test(MSRC)
      && (MSRC.match(/httpLineOf\(/g) || []).length === 1 && !/httpFormOf\(/.test(MSRC), '⑭ ONE journal line at a daemon\'s start names its form, right where its argv is built, by the row the argv was built from (the record id, never its name)');
    // r10257 (the .438 reader round): the line ONLY for a row that declares the cell — an s3, Google Drive, local or WebDAV start says
    // nothing about a setting it does not have; a OneDrive storage and its child say their form either way
    const lineOf = (row, a) => A.httpLineOf(row, a);
    ok(lineOf(ROW_OD, on.od) === 'its mount program starts on HTTP/1.1' && /^its mount program starts on HTTP\/2/.test(lineOf(ROW_OD, off.od))
      && ['drive', 's3', 'rclone', 'webdav'].every((t) => lineOf(PROV.rowOf(t), on.od) === null) && lineOf(null, on.od) === null,
      '⑭ the journal\'s words: a OneDrive start names HTTP/1.1 (the setting on) or HTTP/2 (off); a Google Drive, s3, local rclone or WebDAV start says nothing');
    // r10257: A HELP TEXT NEVER READ (three asks unanswered) — the program's flags unknown, so no version-gated flag: the mount quietly starts
    // on HTTP/2 and its one journal line says so (the hub's real flag reader, no stand-in for it)
    const mgrH = makeMgr(MountManager, 'http1-nohelp', [{ id: 'od', name: 'od', type: 'onedrive' }]);
    delete mgrH._rcloneHasFlag; mgrH._rcloneFlagsHelp = undefined; mgrH._getSetting = () => undefined;
    const warnH = console.warn; let argvH; console.warn = () => {}; try { argvH = argvOf(mgrH, 'od'); } finally { console.warn = warnH; }
    ok(dh(argvH) === 0 && /^its mount program starts on HTTP\/2/.test(lineOf(ROW_OD, argvH)), `⑭ a help text never read: the OneDrive argv carries no flag (${dh(argvH)}) and the journal says «${lineOf(ROW_OD, argvH)}» — the degradation said, never silent`);
    // REDS, each a copy through editAnchor: the cell on every row; the setting ignored; the row's cell taken out
    const MC14 = mutantCopies('mount-argv-http1', REPO), ASRC = fs.readFileSync(path.join(REPO, 'src/mount-argv.js'), 'utf8');
    const ARow = require(MC14.write('src/mount-argv.js', editAnchor(ASRC, 'row && row.http1 === true && http1 !== false', 'http1 !== false', 'src/mount-argv.js'), 'every-row'));
    ok(dh(build(ARow, PROV.rowOf('drive'))) === 1, '⑭ RED: the cell read on every row (a copy) ⇒ Google Drive would carry the flag — the leg above sees it');
    const ASet = require(MC14.write('src/mount-argv.js', editAnchor(ASRC, 'row && row.http1 === true && http1 !== false', 'row && row.http1 === true', 'src/mount-argv.js'), 'no-setting'));
    ok(dh(build(ASet, ROW_OD, { http1: false })) === 1, '⑭ RED: the setting ignored (a copy) ⇒ turned back, the OneDrive argv still carries the flag');
    const odSrc14 = fs.readFileSync(path.join(REPO, 'src/mount-providers/onedrive.js'), 'utf8');
    const OD0 = require(MC14.write('src/mount-providers/onedrive.js', editAnchor(odSrc14, '  http1: true,\n', '', 'src/mount-providers/onedrive.js'), 'no-cell'));
    ok(dh(build(A, OD0)) === 0, '⑭ RED: the OneDrive row without its cell (a copy) ⇒ no flag: the default lives in the row');
    const ALine = require(MC14.write('src/mount-argv.js', editAnchor(ASRC, '(row && row.http1 === true ? `its mount program', '(true ? `its mount program', 'src/mount-argv.js'), 'line-every-row'));
    ok(ALine.httpLineOf(PROV.rowOf('webdav'), on.wd) !== null, '⑭ RED: the line written for every row (a copy) ⇒ a WebDAV start would name an HTTP form it has no setting for — the leg above sees it');
    // A RUNNING DAEMON UNTOUCHED: the setting changed while a OneDrive mount is up — sweeps after it unmount, kill and mount nothing; a hub
    // that starts over a daemon still up (the update) adopts it and starts none
    const run14 = async (MM, tag) => {
      const m = makeMgr(MM, tag, [{ id: 'od', name: 'od', type: 'onedrive', desired: 'mounted' }]);
      const calls = { unmount: 0, kill: 0, mount: 0 };
      m.isMounted = () => true; m._daemonAlive = async () => true; m._daemonPids = async () => []; m._kindOf = () => 'mount';
      m._probeMountpoint = async (mp, ms, verb) => ({ health: 'ok', ms: verb === 'attr' ? 4 : 900 }); m._probeBackendAccess = async () => 'ok'; m._accessErrorFor = async () => null;
      m.unmount = async () => { calls.unmount++; }; m._killMountDaemon = async () => { calls.kill++; return []; }; m._mountInner = async () => { calls.mount++; return true; };
      const warn = console.warn; console.warn = () => {};
      try {
        m._getSetting = () => undefined; await m._healthSweep();
        m._getSetting = (k) => (k === 'mounts.onedriveHttp1' ? false : undefined); await m._healthSweep(); await m._healthSweep();
        const m2 = makeMgr(MM, tag + '-restart', []); m2._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'mounted' });
        m2.isMounted = () => true; m2._daemonAlive = async () => true; m2._daemonPids = async () => []; m2._kindOf = () => 'mount'; m2._mountInner = async () => { calls.mount++; return true; };
        m2._probeMountpoint = m._probeMountpoint; m2._probeBackendAccess = m._probeBackendAccess; m2._accessErrorFor = m._accessErrorFor; m2.unmount = m.unmount; m2._killMountDaemon = m._killMountDaemon; m2._getSetting = m._getSetting;
        m2.maybeUpgradePinnedRclone = () => {}; m2.rcloneAvailable = () => true;
        await m2.restore();
      } finally { console.warn = warn; }
      return calls;
    };
    const kept = await run14(MountManager, 'untouched');
    ok(kept.unmount === 0 && kept.kill === 0 && kept.mount === 0, `⑭ a running OneDrive daemon untouched: the setting changed between sweeps and a hub started over it — ${JSON.stringify(kept)} (no unmount, no kill, no mount)`);
    const MSRC14 = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
    const MMTear = require(MC14.write('src/mounts.js', editAnchor(MSRC14, "        // decision site). A slow listing is never a teardown; the daemon's own silence (or a wedge the backend proves) is.\n",
      "        // decision site). A slow listing is never a teardown; the daemon's own silence (or a wedge the backend proves) is.\n        if (this._getSetting('mounts.onedriveHttp1') === false && m.type === 'onedrive' && !this._torn14) { this._torn14 = true; await this.unmount(m.id, { internal: true }); continue; }   // a planted teardown for the setting\n", 'src/mounts.js'), 'tear')).MountManager;
    const torn = await run14(MMTear, 'torn');
    ok(torn.unmount === 1, `⑭ RED: a teardown made for the setting (planted in a copy) ⇒ the leg above sees it (${JSON.stringify(torn)})`);
  }
  // ⑮ 主开发 r10315 (the owner's word, 2026-12-08: «都做吧»): THE OneDrive CAP's BURST 20 → 4 — ONE cell of the row (its rate stays 2 a
  // second); no other storage kind has a cap of its own; a daemon's argv is read at its START, so a mount connected before keeps its
  // burst until its next connect and nothing running is torn down for it (record 3507's ⑭ is the template). r10379 (b): the earlier
  // «every other kind byte for byte» built the SAME row twice and could never fail — the claim is dropped (the unit moves one product
  // file, the OneDrive row's); what a leg CAN read is kept: no other rclone row carries a rate cell or a cap flag, with its red
  console.log('⑮ r10315: the OneDrive cap\'s burst at 4 (one cell; no other kind capped; a running daemon untouched)');
  {
    const odSrc15 = fs.readFileSync(path.join(REPO, 'src/mount-providers/onedrive.js'), 'utf8');
    const MC15 = mutantCopies('mount-argv-burst', REPO);
    // the release's row (its burst 20), a copy: the one cell moved back
    const OD20 = require(MC15.write('src/mount-providers/onedrive.js', editAnchor(odSrc15, '  rate: { tps: 2, burst: 4 },\n', '  rate: { tps: 2, burst: 20 },\n', 'src/mount-providers/onedrive.js'), 'burst20'));   // stale-pins: kept (the copy restores the release's row, to compare)
    const build15 = (row) => A.rcloneMountArgs({ row, remote: 'VS:', mountpoint: '/MP', cacheDir: '/CACHE', hasFlag: (f) => RCLONE_1693.includes(f) });
    const now15 = build15(PROV.rowOf('onedrive')), was15 = build15(OD20);
    const moved15 = now15.map((w, i) => (w === was15[i] ? null : `${was15[i]} → ${w}`)).filter(Boolean);
    ok(now15.length === was15.length && moved15.length === 1 && cell(now15, '--tpslimit-burst') === '4' && cell(was15, '--tpslimit-burst') === '20' && cell(now15, '--tpslimit') === '2',
      `⑮ the OneDrive argv against the release's row (its burst 20, a copy): ONE token moved (${moved15.join(' · ') || 'none'}); its rate stays 2 a second`);
    const others15 = PROV.rows.filter((r) => r.id !== 'onedrive' && r.rclone !== false);
    const uncapped15 = (rows) => rows.every((r) => r.rate === undefined && cell(build15(r), '--tpslimit') === null && cell(build15(r), '--tpslimit-burst') === null);
    ok(others15.length >= 5 && uncapped15(others15),
      `⑮ no other storage kind has a cap of its own: no rate cell, no --tpslimit, no --tpslimit-burst (${others15.length} rclone rows: ${others15.map((r) => r.id).join(' · ')})`);
    ok(!uncapped15([{ ...others15[0], rate: { tps: 2, burst: 4 } }]), `⑮ RED: another row given the OneDrive row's cap (${others15[0].id}, a copy) ⇒ the leg above sees it`);
    const mgr15 = makeMgr(MountManager, 'burst', [{ id: 'od', name: 'od', type: 'onedrive' }, { id: 'odc', name: 'odc', parentId: 'od', remotePath: 'Docs' }, { id: 'odro', name: 'odro', type: 'onedrive', mode: 'ro' }]);
    mgr15._getSetting = () => undefined;
    const roads15 = ['od', 'odc', 'odro'].map((id) => { const a = argvOf(mgr15, id); return `${id} ${a.filter((w) => w === '--tpslimit-burst').length}×${cell(a, '--tpslimit-burst')}`; });
    ok(roads15.join() === 'od 1×4,odc 1×4,odro 1×4', `⑮ every road of a OneDrive storage carries the burst 4 once — the storage, its child, a read-only one (${roads15.join(' · ')})`);
    // A RUNNING DAEMON UNTOUCHED: the update over a OneDrive daemon still up (its argv the old burst) — the hub adopts it, a sweep over it
    // unmounts, kills and mounts nothing; RED (a copy): a teardown planted for the change — the leg sees it
    const adopt15 = async (MM, tag) => {
      const m2 = makeMgr(MM, tag, []);
      m2._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'mounted' });
      const calls = { unmount: 0, kill: 0, mount: 0 };
      m2.isMounted = () => true; m2._daemonAlive = async () => true; m2._daemonPids = async () => []; m2._kindOf = () => 'mount';
      m2._probeMountpoint = async (mp, ms, verb) => ({ health: 'ok', ms: verb === 'attr' ? 4 : 900 }); m2._probeBackendAccess = async () => 'ok'; m2._accessErrorFor = async () => null;
      m2.unmount = async () => { calls.unmount++; }; m2._killMountDaemon = async () => { calls.kill++; return []; }; m2._mountInner = async () => { calls.mount++; return true; };
      m2.maybeUpgradePinnedRclone = () => {}; m2.rcloneAvailable = () => true; m2._getSetting = () => undefined;
      const warn = console.warn; console.warn = () => {};
      try { await m2.restore(); await m2._healthSweep(); await m2._healthSweep(); } finally { console.warn = warn; }
      return calls;
    };
    const kept15 = await adopt15(MountManager, 'burst-adopt');
    ok(kept15.unmount === 0 && kept15.kill === 0 && kept15.mount === 0, `⑮ the update over a OneDrive daemon still up: the hub adopts it and its sweeps leave it be — ${JSON.stringify(kept15)} (the burst 4 at its next connect)`);
    const MSRC15 = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
    const MMTear15 = require(MC15.write('src/mounts.js', editAnchor(MSRC15, "        // decision site). A slow listing is never a teardown; the daemon's own silence (or a wedge the backend proves) is.\n",
      "        // decision site). A slow listing is never a teardown; the daemon's own silence (or a wedge the backend proves) is.\n        if (m.type === 'onedrive' && !this._torn15) { this._torn15 = true; await this.unmount(m.id, { internal: true }); continue; }   // a planted teardown for the new burst\n", 'src/mounts.js'), 'tear15')).MountManager;
    const torn15 = await adopt15(MMTear15, 'burst-torn');
    ok(torn15.unmount === 1, `⑮ RED: a teardown made for the new burst (planted in a copy) ⇒ the leg above sees it (${JSON.stringify(torn15)})`);
  }
} finally {
  fs.rmSync(D, { recursive: true, force: true });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
