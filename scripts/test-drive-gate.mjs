#!/usr/bin/env node
// test-drive-gate — THE GATE IN FRONT OF A DRIVE (row B-e5ba, 主开发 r19076 / r19080, lane hub-loop-stalls): src/server/drive-gate.js.
//   ① whose call it is: the table of mounts as text; the longest place decides, a disk mounted in a drive is a disk; one share seen at two places is one drive; the hub's own folders are
//     followed where a link leads them, looked up once; nothing of a drive is asked. RED: looked up at each change of the table; the kinds that the hub's other judges do not know
//   ② the places: fourteen at one drive, twenty at all, the rest in the line in its order, the own disk past it; a drive that is well goes on beside one that hangs, and beside two (RED: no place
//     of its own); the lines are served in turn (RED: always from the first); a drive that answers refuses nobody, however much is asked of it at once (RED: a bound of the line alone); what
//     waited for a drive that was taken off is refused, never begun in the folder beneath (RED: begun); a table that changed has the lines looked at again, also where nothing of the
//     old drive ever comes back (RED: at their turn alone). RED: no cap a drive
//   ③ an open file: its reads and writes are its drive's, by handle, by number, by a stream; its close stands first, behind what that file has in the line (RED: before it), and is never refused
//   ④ no knot: each function of node's fs, by callback and by promise, those of an open file, the streams, under a cap of ONE (a process of its own). RED: an inner call that asks for a place
//     too. The close of an open file, which node gives each one by itself, is a call of its drive as well. RED: past the gate
//   ⑤ a wait that ends is not a wait given up: a write behind a bound that is over lands when the drive is back. RED: a line that lets go of what waited too long. A callback comes back to its asker
//   ⑥ the line's bound: past it a refusal by its own name, which is not «no such file»; ⑦ told once at its begin and once at its end; the stop begins nothing more and lets the exit's own calls past
//   ⑧ with real threads that are really taken (a process of its own, four threads, named pipes that answer nobody): a file of the own disk, a packed answer and a name still come; all
//     thirty come through when the drive is back. RED: without the gate none of the three comes. What a call costs is printed
//   ⑨ «not asked» is not «not there»: scripts/test-drive-gate-reads.mjs
//   ⑩ the helper threads, which the gate does not know: each asks its disk itself (src/own-thread-fs.js), so what hangs there takes none of the shared file threads. RED: its promises as they
//     were. And two ended ones may stand at a disk that is away, no third is begun: the reader of a channel's archive, the pictures of a record. RED: a third beside them
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), J = JSON.stringify;
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), REL = 'src/server/drive-gate.js', { ok, report } = checker(), ROOT = scratchDir('drive-gate');
const G = require(path.join(REPO, REL)), SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), MC = mutantCopies('drive-gate', REPO), copy = (tag, ...pairs) => MC.load(REL, pairs.reduce((s, [a, b]) => anchored(s, a, b, tag), SRC), tag);
const turn = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const row = (id, dev, at, type) => `${id} 1 ${dev} / ${at} rw,relatime - ${type} src:/x rw`, TABLE = [row(20, '8:1', '/', 'ext4'), row(21, '0:50', '/mnt/nas', 'nfs4'), row(22, '0:51', '/mnt/nas/fast', 'tmpfs'), row(23, '0:50', '/home/me/share', 'nfs4'), row(24, '0:60', '/mnt/cloud', 'fuse.rclone')].join('\n') + '\n';

/** one of the two programs beside this file, in a process of its own → its one line of JSON, or { broke }; those of a part run side by side */
const child = (name, args, timeout) => new Promise((done) => { execFile(process.execPath, [path.join(REPO, 'scripts/lib', name), ...args], { encoding: 'utf8', timeout, env: { PATH: process.env.PATH, HOME: ROOT, TMPDIR: ROOT } }, (e, out, err) => { try { done(JSON.parse(out.trim().split('\n').pop())); } catch { done({ broke: `${e && e.code} ${String(err).slice(-600)}` }); } }); });

console.log('① WHOSE CALL');
{
  const asked = [], links = { '/srv/vibespace/data': '/mnt/nas/vs' }, lstat = (p) => { asked.push(p); return { symlink: !!links[p] }; }, T = G.tableOf(TABLE, { folders: ['/srv/vibespace', '/srv/vibespace/data', '/home/me'], lstat, readlink: (p) => links[p] });
  const of = (p) => { const d = T.of(p); return d ? d.key : null; };
  ok(T.drives && J(['/etc/x', '/mnt/nas/a/b', '/mnt/nas/fast/x', '/mnt/nasty/x', '/home/me/share/y', '/mnt/cloud/z', '/home/me/z'].map(of)) === J([null, '0:50', null, null, '0:50', '0:60', null]), 'the longest place decides: a disk mounted in a drive is a disk, a like name is no drive, one share at two places is one drive', ['/mnt/nas/a/b', '/mnt/nas/fast/x'].map(of));
  ok(of('/srv/vibespace/data/settings.json') === '0:50' && of('/srv/vibespace/src/x.js') === null, 'the data folder is a link to the drive: what lies in it is the drive\'s, the install beside it is not', of('/srv/vibespace/data/settings.json'));
  ok(asked.length > 0 && asked.every((p) => !p.startsWith('/mnt/nas') && !p.startsWith('/mnt/cloud') && !p.startsWith('/home/me/share')), 'and nothing of a drive was asked for it', asked);
  ok(G.tableOf(row(20, '8:1', '/', 'ext4')).drives === false, 'no drive is mounted: nothing to gate');
  const view = (id, dev, at, of) => `${id} 1 ${dev} / ${at} rw,relatime - fuse.bindfs ${of} rw\n`, V = G.tableOf(`${row(20, '8:1', '/', 'ext4')}\n${row(21, '0:50', '/mnt/nas', 'nfs4')}\n${view(22, '0:61', '/work', '/srv/disk')}${view(23, '0:62', '/far', '/mnt/nas/x')}`), R = G.tableOf(row(20, '0:30', '/', 'fuse.fuse-overlayfs'));
  ok(R.drives === false && R.of('/etc/x') === null && V.of('/work/x') === null && V.of('/far/x')?.key === '0:62' && V.of('/mnt/nas/x')?.key === '0:50', 'what the computer runs from is no drive, whatever its kind, nor is a view of its own disk; a view of a drive is one', ['/work/x', '/far/x', '/mnt/nas/x'].map((p) => V.of(p)));
  // kinds that src/mount-path-class.js, which answers other questions too, does not count: the gate does, and asks nothing of them either
  const kinds = (Mod) => { const seen = [], are = ['ceph', '9p', 'virtiofs', 'lustre', 'ext4', 'xfs'].filter((t) => Mod.tableOf(`${row(20, '8:1', '/', 'ext4')}\n${row(30, '0:90', '/mnt/kind', t)}`, { folders: ['/mnt/kind/home'], lstat: (p) => { if (t !== 'ext4' && t !== 'xfs') seen.push(p); return { symlink: false }; }, readlink: () => null }).drives); return `${are.join()} | ${seen.filter((p) => p.startsWith('/mnt/kind')).length}`; };
  const all4 = kinds(G), none4 = kinds(copy('fewer-kinds', [' || MORE_NET.test(m.fstype)', ''])); ok(all4 === 'ceph,9p,virtiofs,lustre | 0' && none4.startsWith(' | '), 'CephFS, which VibeSpace mounts itself, 9p, virtiofs and Lustre are drives, and the hub\'s own folder in one is not asked about. RED: none of the four is one', { all4, none4 });
  // the table changes while a drive is away (any other mount comes): it is judged anew, and where the hub's folders lead is known since the start
  const anew = (Mod) => {
    const seen = [], F = { promises: {}, lstatSync: (p) => { seen.push(p); return { isSymbolicLink: () => !!links[p] }; }, readlinkSync: (p) => { seen.push(p); return links[p]; } }; let text = TABLE;
    const g = Mod.create({ fs: F, folders: ['/srv/vibespace', '/srv/vibespace/data', '/home/me'], readTable: () => text, log: { warn() { } } }); g.refresh(); const first = seen.length;
    text = TABLE + row(25, '0:70', '/mnt/new', 'nfs4') + '\n'; g.refresh(); const at = ['/srv/vibespace/data/x', '/mnt/new/x', '/home/me/z'].map((p) => (g.driveOf(p) || {}).at || null);
    const as = () => ['/srv/vibespace/data/x', '/mnt/nas/fast/x', '/etc/x'].map((p) => g.standsAt(p).mount).join(), was = as(); text = TABLE.replace('21 1 0:50', '91 1 0:50'); const now = as(), blind = Mod.create({ fs: F, readTable: () => { throw new Error('no such table'); }, log: { warn() { } } }), none = blind.standsAt('/etc/x'), own = ['/etc/x', '/mnt/nas/fast/x', '/srv/vibespace/data/x'].map((p) => g.standsAt(p).own === true).join(); text = ''; g.refresh();
    return { first, more: seen.length - first, at, was, now, none, own };
  };
  const once = anew(G), each = anew(copy('looked-up-anew', ['if (!looked.has(k)) looked.set(k, look());', 'looked.set(k, look());']));
  ok(once.first > 0 && once.more === 0 && J(once.at) === J(['/mnt/nas', '/mnt/new', null]) && each.more > 0 && J(each.at) === J(once.at), 'a table that changed is judged anew and asks no disk about the hub\'s own folders on its thread. RED (looked up anew): it does, and a drive that is away holds the hub', { once, each });
  ok(once.was === '21,22,20' && once.now === '91,22,20' && once.none === null && once.own === 'true,true,false', 'which mount a path lies on is told by the kernel\'s number for it, through the hub\'s own links too: one laid there anew has another; this computer\'s own disks are told apart; without a table nobody can say', once);
}

/** a stand-in for fs whose calls are in the leg's hand: `calls` = those begun, each with its `done(err, value)`; the gate stands in front of it */
function scene(Mod = G, opts = {}) {
  const calls = [], open = (by, name) => (...args) => { const cb = by === 'cb' ? args.pop() : null; let done; const p = new Promise((res, rej) => { done = (e, v) => (cb ? cb(e || null, v) : e ? rej(e) : res(v)); }); calls.push({ by, name, args, done }); return cb ? undefined : p; };
  const F = { promises: {} }; for (const n of ['stat', 'readFile', 'writeFile', 'open']) { F[n] = open('cb', n); F[n + 'Sync'] = () => { throw new Error('no such call here'); }; F.promises[n] = open('p', n); }
  for (const n of ['read', 'write', 'close']) { F[n] = open('cb', n); F[n + 'Sync'] = () => { }; } F.lstatSync = () => ({ isSymbolicLink: () => false });
  const said = [], gate = Mod.create({ fs: F, readTable: () => TABLE, log: { warn: (l) => said.push(l) }, ...opts }).install(); return { F, calls, gate, said, begun: (at) => calls.filter((c) => String(c.args[0]).startsWith(at)).map((c) => path.basename(String(c.args[0]))) };
}
const ask = (s, at, n, name = 'readFile') => { const ends = []; for (let i = 0; i < n; i++) s.F.promises[name](`${at}/${i}`).then((v) => ends.push(['v', i, v]), (e) => ends.push(['e', i, e.code])); return ends; };

console.log('② THE PLACES');
{
  const play = async (Mod) => { const s = scene(Mod); ask(s, '/mnt/nas', 50); ask(s, '/mnt/cloud', 10); ask(s, '/etc', 30); await turn(); const first = { nas: s.begun('/mnt/nas').length, cloud: s.begun('/mnt/cloud').length, own: s.begun('/etc').length, facts: s.gate.facts() }; return { s, first }; };
  const { s, first } = await play(G);
  ok(first.nas === 14 && first.cloud === 6 && first.own === 30 && first.facts.standing === 20 && first.facts.waiting === 40, 'fourteen stand at the one drive, six at the other, twenty at both; the rest waits in memory, and the own disk goes past it', first);
  for (let i = 0; i < 3; i++) s.calls.filter((c) => String(c.args[0]).startsWith('/mnt/cloud') && !c.over)[0]?.done(null, 'x', (s.calls.filter((c) => String(c.args[0]).startsWith('/mnt/cloud') && !c.over)[0].over = true)); await turn();
  ok(J(s.begun('/mnt/cloud')) === J(['0', '1', '2', '3', '4', '5', '6', '7', '8']) && s.begun('/mnt/nas').length === 14, 'the drive that is well goes on, in the order it was asked, while the other hangs', s.begun('/mnt/cloud'));
  s.calls.filter((c) => String(c.args[0]).startsWith('/mnt/nas')).slice(0, 14).forEach((c) => c.done(null, 'back')); await turn(); ok(J(s.begun('/mnt/nas').slice(14)) === J([...Array(13)].map((_, i) => String(14 + i))) && s.begun('/mnt/cloud').length === 10, 'the hanging one answers: the next of its line go, in their order, and between two of them the last one of the other drive', s.begun('/mnt/nas').length);
  const red = await play(copy('one-cap', ['d.in < one && (out < all || (d.in < kept && out < most))', 'out < all'])); ok(red.first.nas === 20 && red.first.cloud === 0, 'RED CONTROL: one cap over all alone: the hanging drive takes every place, and the one that is well none', red.first);
}

{
  const over = (c) => { c.over = true; c.done(null, 'x'); }, OURS = () => TABLE + row(25, '0:70', '/mnt/ours', 'nfs4') + '\n';
  // two drives hang, and a third one is well: two of its calls always go, and the hub's own look at a drive goes past the line
  const three = async (Mod) => {
    const s = scene(Mod, { readTable: OURS }), mine = (c) => String(c.args[0]).startsWith('/mnt/ours') && !c.over; ask(s, '/mnt/nas', 30); ask(s, '/mnt/cloud', 30); await turn(); ask(s, '/mnt/ours', 5); s.gate.past(() => s.F.promises.stat('/mnt/ours/look')); await turn();
    const first = s.begun('/mnt/ours').join(); for (let i = 0; i < 6; i++) { const c = s.calls.find(mine); if (c) over(c); await turn(); } return `${first} | ${s.begun('/mnt/ours').length}`;
  };
  const kept = await three(G), starved = await three(copy('no-place-of-its-own', ['(out < all || (d.in < kept && out < most))', 'out < all'])); ok(kept === '0,1,look | 6', 'two drives hang and hold all twenty places: the one that is well still has two, and all that is asked of it comes', kept); ok(starved === 'look | 1', 'RED CONTROL: without them two storages that are away stop the drive with VibeSpace\'s data too', starved);
  // in turn: one place is free beside a drive that hangs, and two that are well want it
  const turns = async (Mod) => { const s = scene(Mod, { readTable: OURS, all: 15, kept: 0 }), well = (c) => !String(c.args[0]).startsWith('/mnt/nas') && !c.over; ask(s, '/mnt/cloud', 1); ask(s, '/mnt/nas', 14); await turn(); ask(s, '/mnt/cloud', 9); ask(s, '/mnt/ours', 3); for (let i = 0; i < 6; i++) { over(s.calls.find(well)); await turn(); } return [s.begun('/mnt/cloud').length, s.begun('/mnt/ours').length].join(); };
  const fair = await turns(G), unfair = await turns(copy('always-the-first', ['drives.delete(d.key); drives.set(d.key, d); ', ''])); ok(fair === '4,3', 'the lines are served in turn: a drive with much to do keeps no place from the next one', fair); ok(unfair === '7,0', 'RED CONTROL: always from the first: the other one gets nothing until its line is empty', unfair);
  // the removal of a large folder asks for all of it at once: a drive that answers has no bound
  const large = async (Mod) => { const s = scene(Mod, { lineMost: 5 }), ends = ask(s, '/mnt/nas', 90); for (let i = 0; i < 12; i++) { await turn(); s.calls.filter((c) => !c.over).forEach(over); } await turn(); return [ends.filter((e) => e[0] === 'v').length, ends.filter((e) => e[0] === 'e').length].join(); };
  const whole = await large(G), half = await large(copy('a-bound-for-all', [' && silent(d)) { no(', ') { no('])); ok(whole === '90,0', 'ninety at once at a drive that answers, five may wait: every one of them comes', whole); ok(half === '19,71', 'RED CONTROL: the bound for any drive: a removal ends half way, and says that the drive does not answer', half);
  // a drive that hangs is taken off: its calls come back, and what waited behind them would find the bare folder
  const off = async (Mod, after) => { let text = TABLE, at = 0; const s = scene(Mod, { readTable: () => text, steady: () => at }), ends = ask(s, '/mnt/nas', 16, 'writeFile'); await turn(); at = 5000; text = after; s.calls.slice(0, 14).forEach((c) => c.done(Object.assign(new Error('gone'), { code: 'ENOTCONN' }))); await turn(); return `${s.begun('/mnt/nas').length} ${ends.filter((e) => e[1] > 13).map((e) => e[2]).join()}`; };
  const NONE = TABLE.split('\n').filter((l) => !l.startsWith('21 ')).join('\n'), beneath = await off(G, NONE), anew = await off(G, TABLE.replace('21 1 0:50', '91 1 0:55')), same = await off(G, TABLE), wrote = await off(copy('begun-anyway', ['!== e.lay.was) { e.no(takenOff()); return; }', '!== e.lay.was) { }'], ['!== e.lay.was) { e.no(takenOff()); continue; }', '!== e.lay.was) { }']), NONE);
  ok(beneath === '14 ENOTCONN,ENOTCONN' && anew === '16 ' && same === '16 ', 'what waited for a drive that was taken off is refused as that drive\'s fault and never begun; one of its name laid there anew, or the same one, takes it', { beneath, anew, same }); ok(wrote === '16 ', 'RED CONTROL: begun anyway: the file is written into the folder beneath, on this computer', wrote);
  // the same, and not one of the fourteen ever comes back (a mount that was let go by its name while they stand in it)
  const never = async (Mod, after) => { let text = TABLE; const s = scene(Mod, { readTable: () => text }), ends = ask(s, '/mnt/nas', 16, 'writeFile'); await turn(); text = after; s.gate.refresh(); await turn(); return `${s.begun('/mnt/nas').length} ${ends.map((e) => e[2]).join()}`; };
  const LAID = TABLE.replace('21 1 0:50', '91 1 0:55'), went = [await never(G, LAID), await never(G, NONE)].join(' | '), stays = copy('at-their-turn-alone', ['relaid(); next();', 'next();']), waits = [await never(stays, LAID), await never(stays, NONE)].join(' | ');
  ok(went === '16  | 14 ENOTCONN,ENOTCONN' && waits === '14  | 14 ', 'the table changed and nothing of the old drive comes back: what waited behind it goes to the one that was laid there, or is refused where none is. RED (looked at in their turn alone): it waits for ever', { went, waits });
}

console.log('③ AN OPEN FILE');
{
  const names = async (Mod) => {
    const s = scene(Mod, { one: 2, all: 2 }), log = [], fds = []; for (const n of [7, 8]) { s.F.open('/mnt/nas/log', 'r', (e, v) => { fds.push(v); }); await turn(); s.calls.at(-1).done(null, n); await turn(); }
    ask(s, '/mnt/nas', 2); for (const n of ['read', 'write']) s.F[n](7, Buffer.from('/etc/bytes'), () => log.push(n)); s.F.close(7, () => log.push('close 7')); s.F.close(8, () => log.push('close 8')); await turn(); const waits = s.gate.facts().waiting;
    for (let i = 2; i < 8; i++) { s.calls[i]?.done(null, 'x'); await turn(); } return `${fds.join()} ${waits} | ${log.join()}`;
  };
  const order = await names(G), early = await names(copy('its-close-first', ['first && own !== null ? d.line.findLastIndex((x) => x.own === own) : -1', '-1']));
  ok(order === '7,8 4 | close 8,read,write,close 7', 'its reads and its writes are calls of its drive and wait with the others; a close goes first, but not before what that same file has in the line', order); ok(early === '7,8 4 | close 7,close 8,read,write', 'RED CONTROL: closed before it was written', early);
  const t = scene(G, { one: 1, all: 1 }); t.F.open('/mnt/nas/a', 'r', () => { }); await turn(); t.calls[0].done(null, 9); await turn(); t.F.close(9, () => { }); await turn(); t.calls[1].done(null); await turn(); t.F.open('/etc/passwd', 'r', () => { }); await turn(); t.calls[2].done(null, 9); await turn(); ask(t, '/mnt/nas', 1); await turn(); t.F.read(9, Buffer.alloc(1), () => { }); await turn();
  ok(t.calls[4] && t.calls[4].name === 'read', 'the same number later stands for a file of the own disk: it goes past the line', t.calls.map((c) => c.name));
}

console.log('④ NO KNOT');
{
  const run = (file, tag) => { const D = path.join(ROOT, tag); fs.mkdirSync(D, { recursive: true }); return child('drive-gate-each.cjs', [file, D], 60000); };
  const INNER = anchored(SRC, "try { onAPlace.run(true, () => f.apply(this, args)); } catch (e) { ended(its); if (now)", "try { onAPlace.run(false, () => f.apply(this, args)); } catch (e) { ended(its); if (now)", 'an inner call asks too'), SHUT = anchored(SRC, " if (Object.prototype.hasOwnProperty.call(v, 'close')) v.close = promised('close', v.close, true);", '', 'the close past the gate');
  const [g, red, past] = await Promise.all([run(path.join(REPO, REL), 'each'), run(MC.write(REL, INNER, 'inner'), 'inner'), run(MC.write(REL, SHUT, 'close-past'), 'close-past')]);
  ok(!g.broke && g.stuck.length === 0 && g.failed.length === 0 && g.did.length > 90 && g.standing === 0 && g.waiting === 0, `each function of fs under a cap of ONE comes to its end (${(g.did || []).length} of them), and no place is left taken`, { stuck: g.stuck, failed: g.failed, standing: g.standing, broke: g.broke });
  ok(!g.broke && g.missing.length === 0, 'and none that the gate wraps is left out of this list', g.missing);
  ok(!red.broke && red.stuck.length === 1, 'RED CONTROL: where an inner call asks for a place of its own, the first function that node makes of several stands for ever', { stuck: red.stuck, broke: red.broke });
  ok(g.closeWaits === 1 && !past.broke && past.closeWaits === 0, 'an open file is closed while its read has the one place: the close waits for it. RED: node gives each open file a close of its own, and that one went past the gate', { its: g.closeWaits, past: past.closeWaits, broke: past.broke });
}

console.log('⑤ A WAIT THAT ENDS IS NOT A WAIT GIVEN UP');
{
  // fourteen stand at the drive; a door answers a person after its bound («it goes on by itself»), and its read and its write are still in the line
  const door = async (Mod) => {
    const s = scene(Mod), told = []; ask(s, '/mnt/nas', 14, 'stat'); await turn();
    const work = (async () => { await s.F.promises.readFile('/mnt/nas/before'); await s.F.promises.writeFile('/mnt/nas/after', 'x'); return 'written'; })(); work.then((v) => told.push(v), (e) => told.push(e.code));
    told.push(await Promise.race([work.catch(() => 'refused'), new Promise((r) => setTimeout(r, 30, 'it goes on by itself'))])); const wait = s.gate.facts().waiting;
    s.calls.slice(0, 14).forEach((c) => c.done(null, {})); await turn(); s.calls.find((c) => c.name === 'readFile')?.done(null, 'b'); await turn(); const wr = s.calls.find((c) => c.name === 'writeFile'); wr?.done(null); await turn();
    return { wait, wrote: !!wr, told: told.join(' · ') };
  };
  const on = await door(G); ok(on.wait === 1 && on.wrote && on.told === 'it goes on by itself · written', 'the bound is over, the work is not: its read and its write land when the drive is back', on);
  const red = await door(copy('dropped', ['else d.line.push(e);', 'else { d.line.push(e); setTimeout(() => { const i = d.line.indexOf(e); if (i >= 0) { d.line.splice(i, 1); no(lineFull()); } }, 5); }'])); ok(!red.wrote, 'RED CONTROL: a line that lets go of what waited too long: what a person was told is on its way is never written', red);
  // whoever asked by a callback gets it back with what it carries, although another call's end let its own go
  const { AsyncLocalStorage } = require('async_hooks'), who = new AsyncLocalStorage(), s = scene(G, { one: 1, all: 1 }), seen = []; who.run('first', () => s.F.stat('/mnt/nas/a', () => seen.push(who.getStore()))); who.run('second', () => s.F.stat('/mnt/nas/b', () => { seen.push(who.getStore()); s.F.stat('/mnt/nas/c', () => { }); s.F.stat('/mnt/nas/d', () => { }); })); await turn(); s.calls[0].done(null, {}); await turn(); s.calls[1].done(null, {}); await turn();
  ok(J(seen) === J(['first', 'second']) && s.calls.length === 3 && s.gate.facts().waiting === 1, 'a callback comes back to whoever asked, with what it carries; and what it asks from there takes places like any', { seen, calls: s.calls.length, facts: s.gate.facts() });
}

console.log('⑥ THE LINE\'S BOUND · ⑦ WHAT IS SAID, AND THE STOP');
{
  const s = scene(G, { lineMost: 5, silentMs: 0 }), ends = ask(s, '/mnt/nas', 30); s.F.open('/etc/x', 'r', () => { }); await turn();
  ok(ends.length === 11 && ends.every(([k, , c]) => k === 'e' && c === G.LINE_CODE) && G.LINE_CODE !== 'ENOENT' && s.begun('/mnt/nas').length === 14, 'fourteen stand, five wait, eleven are refused at once, by a name that is not «no such file»', ends.slice(0, 2));
  const heard = [], t = scene(G, { sayAfterMs: 20 }); t.gate.on((f) => heard.push([f.waiting, f.since !== null])); ask(t, '/mnt/nas', 16); await turn(); const early = t.said.length; await new Promise((r) => setTimeout(r, 60)); ask(t, '/mnt/nas', 3); await new Promise((r) => setTimeout(r, 60)); const during = t.said.length;
  for (let i = 0; i < 3; i++) { t.calls.filter((c) => !c.over).forEach((c) => { c.over = true; c.done(null, 'x'); }); await turn(); }
  ok(early === 0 && during === 1 && t.said.length === 2 && heard.length === 2 && J(heard[0]) === J([2, true]) && / any more$/.test(t.said[1]) && !t.said.some((l) => /mnt|nas/.test(l)), 'what waits is told once at its begin and once at its end, how many and since when, and no line names a place', { said: t.said, heard });
  const b = scene(G, { sayAfterMs: 5, steady: () => 0 }); ask(b, '/mnt/nas', 40); await new Promise((r) => setTimeout(r, 40)); ok(b.said.length === 0 && b.gate.facts().waiting === 26, 'a drive that answers and is only busy is nobody\'s word', b.said);
  const w = scene(G, { steady: () => 0 }), ended = ask(w, '/mnt/nas', 20); await turn(); const none = w.gate.closing(); await turn(); ok(none === 0 && w.begun('/mnt/nas').length === 20 && ended.length === 0, 'the hub ends: what waits for a drive that answers goes to it at once, as it had without the line', { none, begun: w.begun('/mnt/nas').length });
  let clock = 0; const e = scene(G, { steady: () => clock }); ask(e, '/mnt/nas', 20); await turn(); clock = 5000; const left = e.gate.closing(); e.calls.slice(0, 3).forEach((c) => c.done(null, 'x')); await turn(); const begun = e.calls.length; e.F.promises.writeFile('/mnt/nas/last', 'x'); await turn();
  ok(left === 6 && begun === 14 && e.calls.length === 15 && e.calls[14].name === 'writeFile', 'the hub ends: six stood in the line of a drive that gives no answer and are not begun; what the end itself asks goes past it', { left, begun, last: e.calls[14]?.name });
}

console.log('⑧ THREADS THAT ARE REALLY TAKEN, AND THE COST');
{
  const own = path.join(ROOT, 'own.txt'); fs.writeFileSync(own, 'mine'); const dirs = [0, 1, 2, 3].map((n) => path.join(ROOT, 'pipes' + n)); for (const d of dirs) fs.mkdirSync(d);
  const mk = spawnSync('mkfifo', dirs.flatMap((d) => [0, 1, 2, 3].map((i) => path.join(d, 'pipe' + i))), { encoding: 'utf8' }); ok(mk.status === 0, 'four named pipes for each scene', mk.stderr);
  const run = (file, where = 'here') => child('drive-gate-pool.cjs', [file, dirs.pop(), own, where], 20000);
  const [g, red, aside, shared] = await Promise.all([run(path.join(REPO, REL)), run('none'), run(path.join(REPO, 'src/own-thread-fs.js'), 'in-a-thread'), run('none', 'in-a-thread')]);
  const early = (r) => ['file', 'packed', 'name'].filter((k) => r.did && r.did[k] < 880);
  ok(!g.broke && early(g).length === 3 && g.standing === 2 && g.waiting === 28, 'two of four threads stand at the drive, twenty-eight calls wait; the own disk, the packing and the names go on', g); ok(!g.broke && g.back === 30 && g.left === 0, 'the drive is back: every one of the thirty comes through, and nothing is left', g);
  ok(!red.broke && early(red).length === 0, 'RED CONTROL: without the gate all four stand there, and nothing else of the process answers', red);
  // ⑩ the same thirty, opened by a helper thread
  ok(!aside.broke && early(aside).length === 3 && aside.back === 30, '⑩ a helper thread asks its disk itself: the hub\'s file threads are free while it stands there, and all thirty come through when the drive is back', aside);
  ok(!shared.broke && early(shared).length === 0, 'RED CONTROL: its promises as node gives them take the threads of the whole hub: nothing else of it answers', shared);
  // the cost of a call that is over at once: through the gate to the own disk, and to a drive that answers
  const F = () => { const o = { promises: { stat: () => Promise.resolve(1) } }; o.stat = (p, cb) => cb(null, 1); o.statSync = () => { }; o.lstatSync = () => ({ isSymbolicLink: () => false }); return o; }, N = 20000;
  const per = async (o, at) => { for (let i = 0; i < 2000; i++) await o.promises.stat(at); const t = performance.now(); for (let i = 0; i < N; i++) await o.promises.stat(at); return ((performance.now() - t) / N) * 1000; };
  const bare = await per(F(), '/etc/x'), gated = F(); G.create({ fs: gated, readTable: () => TABLE, log: { warn() { } } }).install(); const none = F(); G.create({ fs: none, readTable: () => row(20, '8:1', '/', 'ext4'), log: { warn() { } } }).install();
  console.log(`  (a call by a promise: ${bare.toFixed(2)} µs without the gate, ${(await per(none, '/etc/x')).toFixed(2)} where no drive is mounted, ${(await per(gated, '/etc/x')).toFixed(2)} to the own disk beside one, ${(await per(gated, '/mnt/nas/x')).toFixed(2)} to a drive)`);
}

console.log('⑩ TWO ENDED THREADS MAY STAND AT A DISK THAT IS AWAY, NO THIRD IS BEGUN');
{
  // the archive's reader, its manifest a named pipe that answers nobody: each need is refused in its time, and the thread stays where it stands
  const REL2 = 'src/channel-cold-store.js', TEXT = fs.readFileSync(path.join(REPO, REL2), 'utf8'), until = async (is) => { for (let i = 0; i < 400 && !is(); i++) await new Promise((r) => setTimeout(r, 25)); return is(); };
  const play = async (Mod, tag) => {
    const dir = path.join(ROOT, `archive-${tag}`), cold = path.join(dir, 'acct', 'cold'), pipe = path.join(cold, 'manifest.json'); fs.mkdirSync(cold, { recursive: true }); const mk = spawnSync('mkfifo', [pipe]); if (mk.status !== 0) return { broke: 'no pipe' };
    const s = Mod.createColdStore({ dir, segOf: (a) => a, workerPath: path.join(REPO, 'src/channel-cold-worker.js'), deadlineMs: 300, log: { warn() { }, info() { } } }).start(), ask = () => s.ready('acct').then(() => 'answered', (e) => `${e.code} ${/still stand/.test(e.message) ? 'none started' : 'ran out'}`);
    const said = []; for (let i = 0; i < 3; i++) said.push(await ask()); const stood = s.stats().endedStand;
    const end = fs.openSync(pipe, fs.constants.O_RDWR | fs.constants.O_NONBLOCK), left = await until(() => s.stats().endedStand === 0); fs.closeSync(end); fs.unlinkSync(pipe); const then = await ask(); await s.stop(); return { said, stood, left, then };
  };
  const [two, three] = await Promise.all([play(require(path.join(REPO, REL2)), 'two'), play(mutantCopies('drive-gate-cold', REPO).load(REL2, anchored(TEXT, 'if (!worker && started && !stopped && endedStand >= ENDED_MAX) return roomOrRefused().then(() => call(op, payload, how));', '', 'a third beside them'), 'a-third'), 'three')]);
  ok(J(two.said) === J(['archive-unreadable ran out', 'archive-unreadable ran out', 'archive-unreadable none started']) && two.stood === 2, 'an archive on a drive that is away: two readers ran out and stand there, the third need starts none and is refused in the same time, by the same name', two);
  ok(two.left === true && two.then === 'answered', 'the drive answers: both leave, and the next need is answered', two);
  ok(three.stood === 3, 'RED (no bound): a third stands beside them, and one more at each need', three);
  // the pictures of a record: a conversation whose thread still stands there waits for it, every other one goes on
  const TS = 'src/transcript-service.js', shown = async (Mod) => {
    const hooks = [], there = []; let calls = 0, hangs = true; const pool = { stats: () => ({ ending: there.length }), onWorkerEnded: (f) => hooks.push(f), call: async (op, q) => { calls++; if (!hangs) return { ok: true }; there.push(q); throw Object.assign(new Error('no answer'), { status: 503, safeFsTimeout: true }); } };
    const svc = Mod.createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null, pictures: () => pool }), of = (n) => svc.picture({ backend: 'claude', sessionId: `c0000000-0000-4000-8000-00000000000${n}` }, { key: 'k', n: 0 }).then((r) => (r.ok ? 'shown' : r.unavailable ? 'finding' : 'none'));
    const said = [await of(1), await of(1)], sent = calls; hangs = false; said.push(await of(2)); for (const h of hooks) h({ op: 'picture', payload: there[0] }); there.shift(); said.push(await of(1)); return `${said.join()} ${sent}`;
  };
  const p = await shown(require(path.join(REPO, TS))), pRed = await shown(mutantCopies('drive-gate-pictures', REPO).load(TS, anchored(fs.readFileSync(path.join(REPO, TS), 'utf8'), 'stuckPictures.has(at) || ', '', 'sent again'), 'sent-again'));
  ok(p === 'finding,finding,shown,shown 1' && pRed === 'finding,finding,shown,shown 2', 'a picture is not sent after the one of its conversation that stands at a drive that is away: the view says that it is still being looked for; other conversations go on, and so does this one when that thread has left. RED: it is sent again and again', { p, pRed });
}

report();
