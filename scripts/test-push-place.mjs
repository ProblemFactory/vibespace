#!/usr/bin/env node
// test-push-place — A FOLDER MOUNTED ON A MACHINE KEEPS WHAT WAITS THERE (主开发 r18809 B, row B-b8a3, lane bl-storage; src/push-place.js, src/machine-mounts.js).
// Files saved into such a folder wait on that machine until they are uploaded, in a cache folder named after the mount's settings. «Re-mount on the machine» gave it a new
// pass and a new port: another folder, and what waited in the old one was never uploaded, with no word.
//   ① a new mount has its place there, closed to others; the program is told a fixed command and never the pass, and no word handed to that machine holds it
//   ② mounted again after a restart there: the same record, port and folder, a fresh pass, and what waited is uploaded; the old pass is taken back.
//     RED: a program that knows no such command, started as before: a new record, and the file is left (it is counted, and the row says where)
//   ③ the question: how many files wait. A machine that does not answer, and a system's own mount, are «not known», never none; a read-only one is none
//   ④ the end: the place goes when its program has ended and nothing waits in it, and stays otherwise, without the pass; the answer says what stayed, and where
//   ⑤ not mounted again, said, and the record with all that waits stays: its port taken there, its folder still used, a start that fails; with nothing waiting another port will do;
//     an Unmount meanwhile has the last word; with files there it comes back on its own address alone
//   ⑥ the page's sentences, in three languages
// An Unmount, a late failure and a removal while it is mounted again, and the scripts under every shell: test-push-place-acts. The machine and its stand-in program: scripts/lib/push-machine.mjs.
// Run: node scripts/test-push-place.mjs
import './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { REPO, PP, MW, machine, ends } from './lib/push-machine.mjs';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker(), J = JSON.stringify, mode = (p) => (fs.statSync(p).mode & 0o777).toString(8);

const m = machine();
{
  console.log('① A NEW MOUNT');
  const r = await m.push(), rec = m.rec(), at = rec.place, argv = m.lines('argv').at(-1), pass = m.passes.get(rec.tokenId);
  ok(r.method === 'rclone-webdav' && at === path.join(m.home, '.vibespace', 'push', rec.id) && mode(at) === '700' && mode(path.join(at, 'pass')) === '600' && argv.includes(`--cache-dir ${at}/cache`), 'its place on that machine: a folder and a pass for its owner alone, and the program\'s cache in it', { rec, argv });
  ok(m.lines('passes').join() === pass && !m.words.some((w) => w.includes(pass)) && m.words.some((w) => w.includes('BEARER_TOKEN_COMMAND="cat $1/pass"')) && !m.words.some((w) => w.includes('BEARER_TOKEN="')), 'the program reads the pass by a fixed command; no word handed to that machine holds it', m.lines('passes'));
  ok(!!m.mm.list()[0].keeps && !J(m.mm.list()).includes(at), 'the page is told that it keeps its place, and not where');
  const s = machine({ dir: 'a home ' }); await s.push(); ok(!s.rec().place && s.up() && s.lines('passes').join() === s.passes.get(s.rec().tokenId) && !s.mm.list()[0].keeps, 'under a home whose path holds a space the program could not read such a command: mounted as before, with no place', s.rec());

  console.log('② MOUNTED AGAIN');
  const folder = m.saves('a letter.txt'), before = { ...rec }; m.restarts(); const waits = await m.mm.notUploaded(rec.id), again = await m.again(rec.id), now = m.rec();
  ok(waits.files === 1 && waits.sure && waits.folder === `${at}/cache/vfs`, 'after a restart of that machine one file waits there', waits);
  ok(again.id === before.id && again.takenUp === 1 && m.lines('uploaded').join() === 'a letter.txt' && m.lines('folders').at(-1) === folder, 'mounted again: the program opens the same folder and uploads what waited; the answer says how many', { again, folders: m.lines('folders') });
  ok(m.mm._state.mounts.length === 1 && now.tunnelPort === before.tunnelPort && now.place === at && now.tokenId !== before.tokenId && !m.passes.has(before.tokenId) && m.lines('passes').at(-1) === m.passes.get(now.tokenId) && m.passes.size === 1, 'the same record, port and place, with a fresh pass; the old one is taken back', { before, now });
  const o = machine({ old: true }); await o.push(); const oRec = { ...o.rec() }; o.saves('left.txt'); o.restarts(); const oWaits = await o.mm.notUploaded(oRec.id), r2 = await o.again(oRec.id);
  ok(!oRec.place && oWaits.files === 1 && oWaits.sure && oWaits.folder === path.join(o.home, '.cache/rclone/vfs') && r2.id !== oRec.id && o.lines('uploaded').length === 0 && new Set(o.lines('folders')).size === 2, 'RED (a program with no such command, started as before): a new record, another folder, and the file is left; asked before, it is counted', { oWaits, r2, folders: o.lines('folders') });
  fs.utimesSync(path.join(o.lines('folders')[0], 'left.txt'), 1e9, 1e9); o.saves('just now.txt'); await o.mm._lookLeft('h1'); const row = o.mm.list()[0]; ok(row.left && row.left.files === 1 && row.left.folder === path.join(o.home, '.cache/rclone/vfs') && row.left.up === true && !row.keeps, 'the row counts and names what older mounts left, one that was saved just now is none of them; a mount of that kind is up, and what waits for it may be among them', row);
}
{
  console.log('③ THE QUESTION');
  const rec = m.rec(), one = () => m.mm.notUploaded(rec.id); m.saves('b.txt'); m.saves('c.txt'); const two = await one(), host = await m.mm.notUploaded('h1'); m.online = false; const off = await one(), offHost = await m.mm.notUploaded('h1'); m.online = true;
  ok(two.files === 2 && two.sure && host.files === 2 && host.sure, 'two files wait: said of the mount, and of the machine', { two, host });
  ok(!off.sure && !offHost.sure, 'the machine is not there: not known, never none', { off, offHost });
  const was = { mode: rec.mode, method: rec.method }, as = async (o) => { Object.assign(rec, o); const a = await one(); Object.assign(rec, was); return a; }, win = await as({ method: 'net-use' }), mac = await as({ method: 'mount_webdav' }), ro = await as({ mode: 'ro' });
  ok(!win.sure && !mac.sure && ro.sure && ro.files === 0, 'a system\'s own mount keeps its files itself and cannot be asked: not known; through a read-only one nothing is saved', { win, mac, ro });
}
{
  console.log('④ THE END');
  const rec = { ...m.rec() }, r = await m.end(rec.id), left = { place: fs.existsSync(rec.place), pass: fs.existsSync(path.join(rec.place, 'pass')), records: fs.readdirSync(m.lines('folders').at(-1)).length };
  ok(r.ok && r.left && r.left.files === 2 && r.left.sure && r.left.folder === `${rec.place}/cache/vfs` && left.place && !left.pass && left.records === 3 && m.mm._state.mounts.length === 0 && m.passes.size === 0, 'two files wait: they stay where they are, the pass goes, and the answer names the folder', { r, left });
  for (const f of fs.readdirSync(m.lines('folders').at(-1))) fs.utimesSync(path.join(m.lines('folders').at(-1), f), 1e9, 1e9);
  await m.push(); const b = { ...m.rec() }; m.saves('its own.txt'); fs.utimesSync(path.join(m.lines('folders').at(-1), 'its own.txt'), 1e9, 1e9); await m.mm._lookLeft('h1'); const row = m.mm.list()[0]; fs.rmSync(path.join(m.lines('folders').at(-1), 'its own.txt'));
  ok(J(row.left) === J({ files: 0, folder: path.join(m.home, '.cache/rclone/vfs'), places: 2, placesAt: path.join(m.home, '.vibespace/push') }), 'the next mount\'s row names what stayed in the place of the one that ended, and not what waits in its own', row);
  const e = await m.end(b.id); ok(e.ok && !e.left && !fs.existsSync(b.place), 'nothing waits: its place goes with it', e);
  await m.push(); const c = { ...m.rec() }; fs.writeFileSync(`${c.mountpoint}.busy`, ''); const u = await m.end(c.id), stays = fs.existsSync(path.join(c.place, 'cache')); fs.rmSync(`${c.mountpoint}.busy`); fs.rmSync(path.join(c.mountpoint, '.mounted'), { force: true });
  ok(u.left && u.left.files === 0 && u.left.runs === 'yes' && stays && !fs.existsSync(path.join(c.place, 'pass')), 'its program goes on there (the folder is still used): nothing is removed under it', { u, stays });
}
{
  console.log('⑤ NOT MOUNTED AGAIN, AND SAID');
  const n = machine(); await n.push(); const rec = { ...n.rec() }, but = (r) => ({ ...r, upAt: 0, held: undefined }), same = () => J(but(n.rec())) === J(but(rec)) && n.passes.has(rec.tokenId) && n.passes.size === 1, starts = () => n.lines('argv').length;
  fs.writeFileSync(`${rec.mountpoint}.busy`, ''); let s0 = starts(); const used = await n.again(rec.id); fs.rmSync(`${rec.mountpoint}.busy`);
  ok(used.refused === 'push_still_used' && used.params.mountpoint === rec.mountpoint && same() && starts() === s0, 'the folder is still used there: no second program beside the first', used);
  n.says = (args) => (args[1] === PP.DOWN ? 'runs ?\nwaits 0\n' : null); const mute = await n.again(rec.id); n.says = null; ok(mute.refused === 'push_not_known' && same() && starts() === s0, 'nor where that machine does not say whether the first has ended', mute);
  await n.again(rec.id); Object.assign(rec, n.rec()); s0 = starts(); n.saves('waits.txt'); n.restarts(); n.taken.add(rec.tunnelPort); const port = await n.again(rec.id), row = n.mm.list()[0];
  ok(port.refused === 'push_port_taken' && port.params.port === String(rec.tunnelPort) && same() && starts() === s0 && row.said && row.said.code === 'push_port_taken' && (await n.mm.notUploaded(rec.id)).files === 1, 'its port is another program\'s there now, and a file waits under it: not mounted on another one, the row says why', { port, row });
  n.taken.clear(); fs.writeFileSync(path.join(n.home, 'fails'), ''); const fails = await n.again(rec.id); fs.rmSync(path.join(n.home, 'fails'));
  const held = n.rec(), lies = fs.readFileSync(path.join(held.place, 'pass'), 'utf8').trim(); ok(fails.refused === 'push_again_failed' && /no such luck/.test(fails.words) && J({ ...but(held), tokenId: '' }) === J({ ...but(rec), tokenId: '' }) && n.passes.size === 1 && n.passes.get(held.tokenId) === lies && (await n.mm.notUploaded(rec.id)).files === 1, 'the start fails: said with its reason, the record and the file stay, and the record names the pass that lies there', fails);
  const back = await n.again(rec.id); ok(back.takenUp === 1 && n.lines('uploaded').join() === 'waits.txt' && !n.mm.list()[0].said, 'and the next try takes it up', back);
  n.restarts(); n.taken.add(rec.tunnelPort); const other = await n.again(rec.id); ok(other.id === rec.id && n.rec().tunnelPort !== rec.tunnelPort && n.rec().davUrl.includes(String(n.rec().tunnelPort)), 'with nothing waiting another port will do', other);
  n.taken.clear(); n.restarts(); let gone = null; n.during = (args) => { if (args[1] === PP.KEEP && !gone) gone = n.end(rec.id); }; const late = await n.again(rec.id); n.during = null; await gone;
  ok(late.refused === 'unknown_mount' && n.mm._state.mounts.length === 0 && n.passes.size === 0 && !fs.existsSync(path.join(rec.mountpoint, '.mounted')) && !fs.existsSync(path.join(rec.place, 'pass')), 'unmounted by a person meanwhile: nothing stays mounted there, and no pass', late);
  const p = machine({ transport: 'ssh' }); p.pub = 'https://one.example'; p.tunnel = false; await p.push(); const pub = { ...p.rec() }; p.saves('one.txt'); p.restarts(); p.tunnel = true; const own = await p.again(pub.id);
  ok(!pub.tunnelPort && pub.davUrl === 'https://one.example/dav' && own.takenUp === 1 && !p.rec().tunnelPort && p.rec().davUrl === pub.davUrl, 'mounted from this hub\'s own address, with a file there: on that address again, also where a tunnel would do by now', { pub, own });
  p.saves('two.txt'); p.pub = 'https://two.example'; const s1 = p.lines('argv').length, other2 = await p.again(pub.id); ok(other2.refused === 'push_address_changed' && other2.params.address === 'https://one.example' && /does not reach this VibeSpace at https:\/\/one\.example now/.test(other2.words) && p.up() && p.lines('argv').length === s1, 'this hub has another address now, and that machine does not reach it at the old one: said, and the old mount still stands', other2);
  fs.writeFileSync(path.join(p.home, 'leads'), 'HTTP/1.1 207 Multi-Status\r\n'); const leads = await p.again(pub.id), lies2 = p.lines('asked-with').at(-1); ok(leads.takenUp === 1 && p.rec().davUrl === pub.davUrl && /^header = "Authorization: Bearer vsmt_made-up-\d+-\d+"$/.test(lies2) && !p.lines('curls').some((l) => l.includes('vsmt_')), 'where the mount\'s own address leads here as well, it is mounted from it again; asked with the pass that lies there, on no command line', { leads, curls: p.lines('curls') });
  const t = machine({ transport: 'ssh' }); await t.push(); const tun = { ...t.rec() }; t.saves('three.txt'); t.restarts(); t.tunnel = false; t.pub = 'https://one.example'; const none = await t.again(tun.id); t.tunnel = true; const then = await t.again(tun.id);
  ok(tun.tunnelPort && none.refused === 'push_again_silent' && t.rec().davUrl === tun.davUrl && then.takenUp === 1, 'its tunnel does not come: not mounted on another address, and taken up with the next try', { none, then });
}
{
  console.log('⑥ THE PAGE');
  const V = await import(path.join(REPO, 'src/lib/mount-page-verdicts.js')), D = { en: {} }; for (const l of ['zh', 'ja']) D[l] = (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default;
  const asked = new Set(), t = (l) => (k, p = {}) => { asked.add(k); return MW.fill(D[l][k] || k, p); }, some = { files: 3, sure: true, folder: '/there' }, none = { files: 0, sure: true }, q = (r, why) => ['en', 'zh', 'ja'].map((l) => V.waitsThereText(r, why, t(l)));
  ok(['end', 'again'].every((why) => q(none, why).every((x) => x === '') && [some, null, { files: 0, sure: false }].every((r) => new Set(q(r, why)).size === 3 && q(r, why).every(Boolean))) && q(some, 'again').every((x) => x.includes('3') && x.includes('/there')) && q(null, 'end')[0] !== q(some, 'end')[0], 'nothing waits: no question; some, or nobody knows: asked, each with its own sentence', q(some, 'end'));
  const left = ['en', 'zh', 'ja'].map((l) => V.leftThereText({ left: some }, t(l))), up = ['en', 'zh', 'ja'].map((l) => V.remountToastText({ takenUp: 2 }, { t: t(l), saidText: () => '' })); ok(left.every((x) => x.includes('/there')) && new Set(left).size === 3 && V.leftThereText({}, t('en')) === '' && up.every((x) => x.includes('2')) && new Set(up).size === 3, 'what stayed there, and what is uploaded now', { left, up });
  const words = (f) => ['en', 'zh', 'ja'].map((l) => f(t(l))), three = (x) => new Set(x).size === 3 && x.every(Boolean), dir = { folder: '/there' }, unsure = words((T) => V.leftThereText({ left: { files: 0, sure: false, runs: 'no', ...dir } }, T)), busy = words((T) => V.leftThereText({ left: { files: 0, sure: true, runs: 'yes', ...dir } }, T)), gone = words((T) => V.driveFateText('files-left', undefined, T, { ...some, runs: 'no' }));
  const line = words((T) => V.leftLineText({ files: 2, ...dir }, T)), open = words((T) => V.leftLineText({ files: 2, up: true, ...dir }, T)), places = words((T) => V.leftLineText({ files: 0, places: 4, placesAt: '/places' }, T));
  ok([unsure, busy, gone, line, open, places].every(three) && unsure.every((x) => x.includes('/there')) && gone.every((x) => x.includes('3')) && line[0] !== open[0] && places.every((x) => x.includes('4') && x.includes('/places')) && V.leftLineText(null, t('en')) === '', 'not known, still used there, a removed machine, and the row\'s own line', { unsure, busy, open, places });
  const half = words((T) => V.waitsThereText({ files: 3, sure: false, folder: '/there' }, 'end', T)), live = words((T) => V.waitsThereText({ ...some, up: true }, 'end', T)), idle = words((T) => V.waitsThereText({ files: 0, sure: false, up: true }, 'end', T)), kept = words((T) => V.keptLineText({ kept: 2, folder: '/mine' }, T)); ok([half, live, kept].every(three) && half.every((x, i) => x.includes('3') && x.length > q(some, 'end')[i].length) && live[0] !== q(some, 'end')[0] && live.every((x) => x.includes('3') && x.includes('/there')) && J(idle) === J(q(null, 'end')) && kept.every((x) => x.includes('2') && x.includes('/mine') && x.includes('kept here')) && V.keptLineText({}, t('en')) === '' && V.keptLineText({ kept: 2, folder: '/mine' }, (k) => k) === MW.WORDS.push_kept_here, 'some of a machine\'s mounts did not say it, a mount that stands uploads them now, and what was kept here', { half, live, kept });
  const codes = ['push_still_used', 'push_not_known', 'push_again_running', 'unmount_running', 'push_port_taken', 'push_point_taken', 'push_point_taken_again', 'push_address_changed', 'push_again_silent', 'push_again_failed', 'push_again_goes_on', 'push_kept_here']; ok([...asked, ...codes.map((c) => MW.WORDS[c])].every((k) => k && D.zh[k] && D.ja[k]), 'every sentence in Chinese and Japanese', codes.filter((c) => !D.zh[MW.WORDS[c]]));
}
await ends(); report();
