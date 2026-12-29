#!/usr/bin/env node
// test-mount-day-listings — FOLDERS KEPT A DAY, AND WHAT THE HUB HAS THE PROGRAM FORGET (主开发 r19000 / r19047, lane bl-storage; src/mounts.js heard, farFolders, _forgets).
// A OneDrive storage keeps its folder listings for 24 hours and learns of changes by asking once a minute, from a place in the vendor's list of changes that it was given at its start and moves on
// with every answer. Two things that question never tells: a place the vendor has forgotten is refused for as long as the program runs, and the program says so nowhere; and a folder that somebody
// shared lies on another drive, whose changes it does not ask for. For both the hub uses the program's own word over its control socket, vfs/forget: nothing is taken down for it.
//   ① both sides of the day, on the real sweep and check: 23 h 46 min of silence say nothing; behind 24 h 19 min every listing is dropped at the first good word and once an hour from then on, until
//     the program's next start. The record carries both over a new start of the hub. A storage of another kind, the China region, a check that asked nobody: no word of this
//   ② a file that waits to be uploaded: the folders above it are marked old by the same word with the name of a file, and all is said again at the next good word while something waits
//   ③ a folder that lies on another drive, by the number of its entry, at each good word; the whole, where the storage itself lies in one; one drive written in two ways is one drive
//   ④ a program that does not answer is left alone, said once and asked again; one word at a time; a storage that is not mounted is not asked
//   ⑤ the value and the rule stand in one row: listings kept longer than an hour with no `stale` are refused. RED: the rule left out, a mark that outlives a start, the waiting left out, a drive's
//     number compared letter for letter
//   ⑥ beside it, found on the way: a Disconnect in the moment before an automatic connect has the last word
// The folders, the program and its socket are stand-ins; the clock is the scene's (`_clockNow`). What the word does is read in the vendor's text at the pin, not here. Run: node scripts/test-mount-day-listings.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { diskAnswered } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify, ROOT = scratchDir('mount-day-listings');
const { ok, report } = checker(), MC = mutantCopies('mount-day-listings', REPO), MSRC = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
const CS = require(path.join(REPO, 'src/server/child-starter.js')), BOX = require(path.join(REPO, 'src/secret-box.js')), ARGV = require(path.join(REPO, 'src/mount-argv.js')), { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const said = []; for (const k of ['warn', 'log']) { const real = console[k]; console[k] = (...a) => { const l = a.map(String).join(' '); if (l.startsWith('[mounts]')) said.push(l); else real(...a); }; }
const STEP = 31 * 60e3, up = setInterval(() => { }, 1000);   // (the product's own timers hold no process up; a hub has others)

let worlds = 0;
const OWN = 'd1#11;Letters/\nd1#12;Pictures/\n';
/** a hub's storages: one OneDrive and one Google Drive, connected and well. `was`: the records another hub left behind */
async function world(M = MountManager, was = null) {
  const at0 = path.join(ROOT, `w${++worlds}`), data = path.join(at0, 'data'), proc = path.join(at0, 'proc'); fs.mkdirSync(path.join(data, 'bin'), { recursive: true }); fs.writeFileSync(path.join(data, 'bin', 'rclone'), 'the program');
  const off = BOX.registerVault(data, { keyFor: (name, o) => o.legacy(), state: () => 'not_set_up' }), mm = new M({ dataDir: data }), live = new Set(['od', 'gd']);
  const w = { mm, off, live, t: was ? was.t : Date.UTC(2026, 11, 28, 12), vendor: 'well', listing: OWN, starts: [], looks: [], asks: [], queue: [], saves: 0, hold: null, mute: false, long: false, socket: true, onClear: null };
  const sealed = mm._enc(J({ access_token: 'made', refresh_token: 'up' }));
  mm._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'mounted', driveId: 'D1', driveType: 'personal' }, { id: 'gd', name: 'gd', type: 'drive', desired: 'mounted' });
  for (const m of mm._state.mounts) Object.assign(m, was && was.rows.find((r) => r.id === m.id), { tokenEnc: sealed });
  const at = (mp) => mm._state.mounts.find((m) => mm.pathOf(m) === mp); fs.mkdirSync(path.join(proc, 'self'), { recursive: true }); fs.writeFileSync(path.join(proc, 'self', 'stat'), '1 (node) S');
  Object.assign(mm, { _procOpts: { procRoot: proc }, _clockNow: () => w.t, _rcloneFlagsHelp: '--rc-addr', _save() { w.saves++; }, isMounted: (m) => live.has(m.id), _daemonAlive: async (mp) => live.has((at(mp) || {}).id), _probeMountpoint: async () => ({ health: 'ok', ms: 1 }),
    _daemonPids: async () => [], _adoptable: async () => 0, _ensureMountpointDir: async () => null, _carryCache: async () => true, _lookCache: async () => { }, _waitMounted: async (m) => { live.add(m.id); return 'mounted'; }, _rcSocketReady: (m) => (w.socket ? path.join(at0, `${m.id}.sock`) : null), _rcSocketPick: (m) => (w.socket ? { path: path.join(at0, `${m.id}.sock`) } : { path: null, why: 'none' }),
    _rcAsk: async (m, cmd, args = []) => { const what = args[0] === '--json' ? JSON.parse(args[1]) : args.length ? args : null; w.asks.push([m.id, cmd.replace('vfs/', ''), what]); if (w.hold) await w.hold; return w.mute || (cmd === 'vfs/queue' && !w.queue) ? { ok: false, error: 'no answer in 3000 ms', ms: 1 } : { ok: true, out: cmd === 'vfs/queue' ? J({ queue: w.queue.map((name) => ({ name, uploading: false })) }) : J({ forgotten: [] }), ms: 1 }; } });
  w.here = () => CS.setChildStarter(w.starter); w.starter = { stats: () => ({}), run: async (cmd, args, o = {}) => {
    if (/^fusermount/.test(cmd)) { const m = at(args.at(-1)); if (m && live.has(m.id)) live.delete(m.id); else if (args[0] !== '-u') w.onClear?.(); return { started: true, code: 0 }; }
    if (cmd === 'test') return { started: true, code: 1 };   // the drive with the hub's data is well
    if (o.detach) { w.starts.push({ id: (o.env || {}).RCLONE_CONFIG_VS_TYPE, args }); return { started: true, code: 0, pid: 7, starttime: 1 }; }
    if (args[0] === 'lsf') { const od = (o.env || {}).RCLONE_CONFIG_VS_TYPE === 'onedrive'; w.looks.push([od ? 'od' : 'gd', args]); if (od && w.long && args.includes('--format')) return { started: true, code: null, overflow: true, stdout: '' }; return w.vendor === 'away' ? { started: true, code: 1, stdout: '', stderr: 'dial tcp: lookup graph.example.test: no such host' } : { started: true, code: 0, stdout: od ? w.listing : 'f.txt\n', stderr: '' }; }
    return { started: true, code: 0, stdout: '', stderr: '' }; } }; w.here();   // (one starter for all worlds: the last one made has it, `here` takes it back)
  w.od = mm._state.mounts[0]; w.gd = mm._state.mounts[1]; mm._state.mounts.forEach((m) => fs.mkdirSync(mm._cacheDirOf(m), { recursive: true })); await mm._lookProg();
  /** `n` rounds of the hub, a half hour (`step`) apart, the vendor as it is said to be → what the program was asked in them */
  w.go = async (vendor, n = 1, step = STEP) => { w.vendor = vendor; w.asks.length = 0; for (let i = 0; i < n; i++) { w.t += step; await mm._healthSweep(); await w.quiet(); } return w.asks.splice(0); };
  w.quiet = async () => { while (!w.hold && mm._forgetting && mm._forgetting.size) await new Promise((r) => setImmediate(r)); await diskAnswered(); };
  w.owe = async (hours46 = 46) => { await w.go('well'); await w.go('away', hours46); return w.go('well'); };
  w.connects = async () => { w.here(); await mm.unmount('od', { internal: true }); await mm.mount('od', { via: 'auto' }); await diskAnswered(); };
  return w;
}
const MIN = 60e3, lines = (re) => said.filter((l) => re.test(l)), DAY = /what its program keeps of its folders is dropped once an hour/, ALL = [['od', 'forget', null], ['od', 'queue', null]], cell = (args, f) => args[args.indexOf(f) + 1], times = (asks) => asks.filter((a) => a[1] === 'forget').length;
console.log('① both sides of the day');
{
  const w = await world(); await w.go('well'); const first = w.od.heardAt; await w.go('away', 45); const near = await w.go('well'), gap = (w.od.heardAt - first) / MIN;
  ok(near.length === 0 && gap === 46 * 31 && !w.od.stale && !lines(DAY).length, `a silence of ${Math.floor(gap / 60)} h ${gap % 60} min: nothing is said to the program`, { near, gap, said });
  const t = w.od.heardAt; await w.go('away', 46); const at = await w.go('well'), end = (w.t - t) / MIN; ok(J(at) === J(ALL) && w.od.stale === true && end === 47 * 31, `one of ${Math.floor(end / 60)} h ${end % 60} min: at the first good word every listing is dropped`, { at, end });
  const half = await w.go('well'), hour = await w.go('well'), ten = await w.go('well', 20); ok(half.length === 0 && J(hour) === J(ALL) && times(ten) === 10 && lines(DAY).length === 1 && / for 24 h /.test(lines(DAY)[0]), 'then once an hour, the time they were kept before; the journal says why, once', { half, hour, ten: times(ten), said });
  ok(w.starts.length === 0 && w.live.has('od') && w.od.desired === 'mounted', 'nothing was taken down, and nothing started'); await w.connects(); const none = await w.go('well', 6), a = w.starts[0].args; ok(!('stale' in w.od) && none.length === 0, 'its next start asked for a place of its own: the listings are trusted again', { od: w.od, none });
  ok(cell(a, '--dir-cache-time') === '24h' && cell(a, '--poll-interval') === '1m', 'the listings are kept 24 hours, the changes asked for each minute', a);
  const looks = Object.fromEntries(w.looks.filter(([, args]) => !args.includes('--files-only'))); ok(J(looks.od.slice(2, 7)) === J(['--max-depth', '1', '--format', 'ip', '--dirs-only']) && !looks.gd.includes('--format') && w.gd.heardAt === undefined, 'the half-hour look reads the numbers with the names, one level, the folders alone; a Google Drive storage, its listings kept five minutes, has no such rule (the look for a file to read, behind a connect, is another)', looks);
  const cn = await world(); Object.assign(cn.od, { region: 'cn' }); const no = await cn.owe(); await cn.connects(); const c = cn.starts.at(-1).args; ok(no.length === 0 && cn.od.heardAt === undefined && cell(c, '--dir-cache-time') === '1h' && !c.includes('--poll-interval'), 'the China region gives no list of changes: its listings are kept the hour they were', c); cn.off(); w.off();
  const bare = await world(); bare.socket = false; await bare.connects(); const b1 = bare.starts[0].args, asked = await bare.owe(); ok(cell(b1, '--dir-cache-time') === '1h' && cell(b1, '--poll-interval') === '1m' && asked.length === 0, 'a program with no control socket could not be told: its listings are kept an hour too', { b1, asked }); bare.off();
  // the hub is stopped in the silence, or behind it, the program runs on: the next hub reads both in the record
  const b = await world(); await b.go('well'); await b.go('away', 20); const n = await world(MountManager, { t: b.t, rows: JSON.parse(J(b.mm._state.mounts)) }); const quiet = await n.go('away', 26), word = await n.go('well'); const p = await world(MountManager, { t: n.t, rows: JSON.parse(J(n.mm._state.mounts)) }), next = await p.go('well');
  ok(quiet.length === 0 && J(word) === J(ALL) && J(next) === J(ALL), 'a new start of the hub in the silence: the day is counted from the word before it; one behind it: the listings are still not trusted', { quiet, word, next }); for (const x of [b, n, p]) x.off();
  const s = await world(); await s.go('well'); const saves = s.saves; for (let i = 0; i < 5; i++) { s.t += MIN; await s.mm._probeBackendAccess(s.od); } ok(s.saves === saves && s.looks.length > 6, 'five good words a minute apart write no record');
  const real = s.mm._rcloneFor, h = s.od.heardAt; s.mm._rcloneFor = () => { throw new Error('its sign-in cannot be opened'); }; await s.go('well', 47); s.mm._rcloneFor = real; ok(s.od.heardAt === h && J(await s.go('well')) === J(ALL), 'a check whose sign-in could not be opened asked nobody: no good word, and the day goes on', s.od); s.off();
}
console.log('② something waits to be uploaded');
{
  const w = await world(); w.queue = ['a/b/report.md', 'a/b/notes.md', 'c.txt']; const first = await w.owe(), again = await w.go('well'); w.queue = []; const free = await w.go('well'), then = await w.go('well'); w.off();
  const MARKS = ['od', 'forget', { file: 'a/b/-', file1: 'a/-', file2: '-' }];
  ok(J(first) === J([...ALL, MARKS]) && J(again) === J([...ALL, MARKS]), 'every listing is dropped, and the folders above the files that wait are marked old by the name of a file in each; all of it once more at the next good word', { first, again });
  ok(J(free) === J(ALL) && then.length === 0, 'when nothing waits any more: once more, and then the hour', { free, then });
  const u = await world(); u.queue = null; const blind = await u.owe(), more = await u.go('well'); u.queue = Array.from({ length: 900 }, (_, i) => `${'\u6863\u6848'.repeat(20)}/${i}/x`); const many = (await u.go('well')).filter((a) => a[2]), names = new Set(many.flatMap((a) => Object.values(a[2]))); u.off();
  ok(J(blind) === J([...ALL, ['od', 'forget', { file: '-' }]]) && J(more) === J(blind), 'nobody can say what waits: the top is marked, and all is said again in half an hour', { blind, more }); ok(many.length > 1 && names.size === 902 && many.every((a) => Buffer.byteLength(J(a[2])) < 100e3), 'very many files: the names go in portions, for one argument of a program has a bound', { portions: many.length, names: names.size });
}
console.log('③ a folder that lies on another drive');
{
  const w = await world(); w.listing = `${OWN}d2#7;From a colleague/\n0d1#13;Taxes/\nD1#14;Notes; old/\n`; const each = await w.go('well', 3); w.queue = ['From a colleague/plans/x.md', 'Letters/y.md']; const waits = await w.go('well');
  const FAR = [['od', 'forget', { dir: 'From a colleague' }], ['od', 'queue', null]]; ok(J(each) === J([...FAR, ...FAR, ...FAR]), 'its listings are dropped at each good word, and no other folder\'s: one drive\'s number is written with other letters here and there, or a nought in front', each);
  ok(J(waits) === J([...FAR, ['od', 'forget', { file: 'From a colleague/plans/-', file1: 'From a colleague/-' }]]), 'a file waits in it: the folders above that one alone are marked', waits); w.queue = [];
  w.listing = Array.from({ length: 201 }, (_, i) => `d2#${i};s${i}/`).join('\n') + '\n' + OWN; ok(J(await w.go('well')) === J(ALL), 'very many of them: every listing'); w.listing = 'Letters/\n'; ok((await w.go('well')).length === 0, 'a listing with no numbers says nothing of them'); w.off();
  const d = await world(); d.od.remotePath = 'From a colleague/plans'; d.listing = 'd2#8;x.md\nd2#9;more/\n'; const in1 = await d.go('well', 3); d.listing = ''; const gone = await d.go('well', 2); d.listing = 'd1#8;x.md\nd2#9;more/\n'; const in2 = await d.go('well'), args = d.looks[0][1]; d.off();
  ok(J(in1) === J([...ALL, ...ALL]) && J(gone) === J(ALL) && J(in2) === J([['od', 'forget', { dir: 'more' }], ['od', 'queue', null]]) && !args.includes('--dirs-only'), 'the storage itself lies in such a folder, or in one that is empty by now: every listing, once an hour; its files are read with it', { in1, gone, in2, args });
  const l = await world(); l.listing = `${OWN}d2#7;From a colleague/\n`; await l.go('well'); let more = 0; for (let i = 0; i < 20; i++) { l.t += MIN; await l.mm._probeBackendAccess(l.od); await l.quiet(); } more = l.asks.length; l.long = true; l.t += STEP; l.looks.length = 0; const word = await l.mm._probeBackendAccess(l.od); await l.quiet();
  ok(more === 0, 'a root that lists slowly is asked after each minute: the word is said no more often for it', more); ok(word === 'ok' && l.looks.length === 2 && !l.looks[1][1].includes('--format') && l.asks.length === 0, 'with the numbers the listing is too long for a check: it is asked as ever, and stays the good word it was', { word, looks: l.looks }); l.off();
}
console.log('④ a program that does not answer');
{
  const w = await world(); said.length = 0; w.mute = true; const first = await w.owe(), again = await w.go('well'); w.mute = false; const then = await w.go('well');
  ok(times(first) === 1 && times(again) === 1 && J(then) === J(ALL) && lines(/could not be asked to drop its listings/).length === 1 && w.live.has('od') && w.starts.length === 0, 'it is left alone, said once, and asked again at the next good word', { first, again, then, said });
  let go; w.hold = new Promise((r) => { go = r; }); const one = await w.go('well', 6); w.hold = null; go(); await w.quiet(); ok(times(one) === 1, 'one word at a time, however long it stands', one); w.asks.length = 0; w.live.delete('od'); w.od.desired = 'unmounted'; await w.mm._probeBackendAccess(w.od); await w.quiet(); ok(w.asks.length === 0, 'a storage that is not mounted is not asked'); w.off();
}
console.log('⑤ the value and the rule in one row, and the reds');
{
  const cells = (dirCache) => ARGV.dirCacheOf({ dirCache }).ok; ok(cells({ ttl: '24h', poll: '1m', stale: '24h' }) && !cells({ ttl: '24h', poll: '1m' }) && !cells({ ttl: '24h', poll: '1m', stale: '48h' }) && cells({ ttl: '1h', poll: '1m' }) && cells({ ttl: '24h' }), 'listings kept longer than an hour that rest on the question for changes name after how long a silence they are not trusted, within the time they are kept');
  const red = async (tag, from, to, scene) => { const w = await world(MC.load('src/mounts.js', anchored(MSRC, from, to, tag), tag).MountManager); try { return await scene(w); } finally { w.off(); } };
  ok((await red('no-rule', 'else if (silent > bound && !was) {', 'else if (false) {', (w) => w.owe())).length === 0, 'RED (no rule): nothing is said behind a day of silence');
  ok(times(await red('stays', 'if (start) { delete m.stale; x._forgetNext?.delete(m.id); }', 'if (start) { }', async (w) => { await w.owe(); await w.connects(); return w.go('well', 4); })) === 2, 'RED (a mark that outlives a start): every hour for good');
  const kept = await red('no-marks', "marked = old.length ? await forget('file'", "marked = false ? await forget('file'", (w) => { w.queue = ['a/x']; return w.owe(); }); ok(times(kept) === 1, 'RED (the waiting left out): the folders above it keep their old listing', kept);
  const by = await red('by-letters', ".toLowerCase().replace(/^0+/, '')", '', (w) => { w.listing = OWN; return w.go('well'); }); ok(J(by[0]) === J(['od', 'forget', { dir: 'Letters', dir1: 'Pictures' }]), 'RED (a drive\'s number letter for letter): the storage\'s own folders are taken for somebody else\'s', by);
}
console.log('⑥ a Disconnect in the moment before an automatic connect');
{
  const at = async (M) => { const w = await world(M); w.live.delete('od'); let end = null; w.onClear = () => { end = end || w.mm.unmount('od'); }; await w.mm._maybeAutoRemount(w.od); await end; w.off(); return { asked: !!end, starts: w.starts.length, desired: w.od.desired }; }, now = await at(MountManager);
  const red = await at(MC.load('src/mounts.js', anchored(MSRC, "if ((this._word?.get(m.id) || 0) !== word || m.desired !== 'mounted') {", 'if (false) {', 'connects-anyway'), 'connects-anyway').MountManager);
  ok(now.asked && now.starts === 0 && now.desired === 'unmounted', 'nothing is started', now); ok(red.starts === 1, 'RED (not asked again): the storage comes back against the person\'s word', red);
}
clearInterval(up);
report();
