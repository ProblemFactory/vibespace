#!/usr/bin/env node
// test-push-place-kept — WHAT WAITED ON A MACHINE COMES IN OVER A FILE THAT WAS CHANGED HERE MEANWHILE (主开发 r19005 / r19008, row B-b8a3, lane bl-storage; src/webdav.js keepHere,
// src/machine-mounts.js _comesIn). The mount program there lets its own file win over a changed one, and the time it sends is its own clock's, which is not taken up here. So this hub asks one thing: was the file HERE changed
// after that machine last said that nothing waits there? Then it stays, beside the one that comes in, under a name that its own program still opens.
//   ① mounted again after two days: the one that was here is kept once, the row and one notice say how many and where; the old pass is refused at the door, the fresh one is served
//   ② nothing is kept where nothing was lost: a file not changed since that word, the same bytes, a new file. While something waits the word is not given, however often it is asked
//   ③ however the link came back: by itself, with rounds of the hub before and behind it, after a new start of this hub, by its tunnel alone. RED: a hub that never asks, and one that takes a
//     mount that is up for one where nothing waits
//   ④ a drive with no hard links; no way to keep it: refused, and the one here is as it was; long names, names with a dot in front, names that are taken
//   ⑤ a person at work there: a save under another name and a rename, and the next save, are that person's own; a DELETE is done. But a file that was changed here and is renamed from there is still
//     that: kept at the save over its new name, and at an editor's DELETE of the one it put aside. RED: a rename that makes it that mount's own
//   ⑥ daily work over a link that holds leaves no second file (主开发 r19047): where that machine's list lets the hub ask nothing (it goes by its own tunnel and its own door then), over ssh, by a
//     person's press; where one file waits for good; where somebody there opened what was written here; in a folder that was renamed there. Beside each what must still be kept. RED: without each
// The real /dav behind the mount's own door; the machine and its program: scripts/lib/push-machine.mjs. Run: node scripts/test-push-place-kept.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, ROOT, MW, MachineMounts, quiet, machine, ends } from './lib/push-machine.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), MC = mutantCopies('push-place-kept', REPO), text = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { ok, report } = checker(), J = JSON.stringify, KEPT = / \(kept here \d{4}-\d\d-\d\d \d\d\.\d\d( \d+)?\)/;
// one notice for the files that come in together: its clock is in the leg's hand (on a loaded machine the forty milliseconds it had here went by between two of them)
MachineMounts.KEPT_TOLD_MS = 40001; const clock = globalThis.setTimeout, tells = []; globalThis.setTimeout = Object.assign((fn, ms, ...a) => (ms === 40001 ? (tells.push(fn), { unref() { } }) : clock(fn, ms, ...a)), clock);
const alive = setInterval(() => { }, 500);

/** a machine with one mount of a folder of its own here, seen up by the hub's minute. `here`/`read`: a file here, changed now and read; `names`; `comes`: that file comes in from there */
const own = async (name, o = {}) => {
  const k = machine(o), dir = path.join(ROOT, name); fs.mkdirSync(dir); if (o.link) fs.symlinkSync(dir, `${dir}-link`); await k.push({ folder: o.link ? `${dir}-link` : dir }); k.id = k.rec().id; k.dir = dir;
  const spins = () => { const until = Date.now() + 3; while (Date.now() < until); }; k.here = (f, text) => { spins(); fs.writeFileSync(path.join(dir, f), text); spins(); };   // (later than the last word of the clock, and before the next)
  k.read = (f) => fs.readFileSync(path.join(dir, f), 'utf8'); k.names = () => fs.readdirSync(dir).sort(); k.comes = async (f, body) => (await k.knock('PUT', f, { body })).status; k.kept = () => k.names().filter((n) => KEPT.test(n));
  k.owned = () => untilFact(() => k.mm._pushTunnelOwned.has(k.id), 'its tunnel'); return k;
};
{
  console.log('① MOUNTED AGAIN');
  const k = await own('work'); k.here('notes.md', 'as it was'); k.here('plan.txt', 'nobody changed it'); await k.sweep(); const was = k.passes.get(k.rec().tokenId);
  k.saves('notes.md'); k.saves('plan.txt'); k.restarts(); k.here('notes.md', 'two days of work here'); await k.again(k.id);
  const stale = await k.knock('PUT', 'notes.md', { body: 'x', pass: was }), first = await k.comes('notes.md', 'saved on the road'), plan = await k.comes('plan.txt', 'saved on the road too'), names = k.names(), at = k.kept()[0];
  ok(first === 204 && k.read('notes.md') === 'saved on the road' && names.length === 3 && /^notes \(kept here .*\)\.md$/.test(at) && k.read(at) === 'two days of work here', 'the file that waited comes in, and the one that was changed here stays beside it, by a name that still opens', names);
  ok(plan === 204 && k.read('plan.txt') === 'saved on the road too', 'one that nobody changed here meanwhile is replaced, as ever', names);
  ok(stale.status === 401 && k.passes.size === 1, 'at the mount\'s own door the old pass is refused and the fresh one served', stale);
  const again = [await k.comes('notes.md', 'saved on the road'), await k.comes('notes.md', 'and once more')]; ok(again.join() === '204,204' && k.kept().length === 1 && k.read('notes.md') === 'and once more', 'the same file sent once more, and a later one from there: not kept a second time', k.names());
  k.here('notes.md', 'and a word from here'); await k.comes('notes.md', 'and from there'); ok(k.kept().length === 2 && k.kept().some((n) => k.read(n) === 'and a word from here'), 'changed here again before all is up: kept too, by another name', k.names());
  const told = () => k.casts.filter((c) => c.type === 'server-notice'); const early = told().length; for (const f of tells.splice(0)) f(); const row = k.row();
  ok(row.kept === 2 && early === 0 && told().length === 1 && told()[0].level === 1 && told()[0].i18n.key === MW.WORDS.push_kept_here && told()[0].text.includes(k.dir) && told()[0].text.includes('2'), 'the row says how many and in which folder, and one notice for both, in the plain colour', { row, early, told: told() });
}
{
  console.log('② WHERE NOTHING WAS LOST');
  const k = await own('calm'); k.here('a.txt', 'one'); await k.sweep(); k.restarts(); k.here('same.txt', 'the very same'); await k.again(k.id);
  await k.comes('a.txt', 'two'); await k.comes('same.txt', 'the very same'); const fresh = await k.comes('new.txt', 'new'); ok(fresh === 201 && k.kept().length === 0 && k.read('new.txt') === 'new' && !('kept' in k.row()), 'a file not changed since, the same bytes, a new one: no second file', k.names());
  k.here('a.txt', 'written here'); await k.sweep(); await k.comes('a.txt', 'written there'); ok(k.kept().length === 0 && k.read('a.txt') === 'written there', 'changed here, and nothing waited there after that: the last one saved stands, as at every mount', k.names());
  const at = k.rec().upAt; k.saves('st\u00fcck.bin'); k.here('b.txt', 'changed here'); await k.sweep(); await k.sweep(); await k.comes('b.txt', 'came in'); ok(k.rec().upAt === at && k.kept().length === 1, 'up, tunnel and all, while something waits and nobody knows what: the word is not given, and what was changed here is kept', k.names());
  const m = await own('system'); await m.sweep(); m.rec().method = 'mount_webdav'; m.here('c.txt', 'here'); const st = await m.comes('c.txt', 'there'); ok(st === 204 && m.kept().length === 0, 'a system\'s own mount keeps its files where nobody can ask: as it was', m.names());
}
{
  console.log('③ HOWEVER THE LINK CAME BACK');
  const scene = async (name, o) => { const k = await own(name, o); k.here('n.txt', 'old'); await k.sweep(); k.saves('n.txt'); return k; }, comesIn = async (k) => { const st = await k.comes('n.txt', 'from there'); return { st, kept: k.kept().map(k.read) }; }, whole = (r) => r.st === 204 && J(r.kept) === J(['newer']);
  const back = async (k) => { k.here('n.txt', 'newer'); await k.sweep(); k.mm.onMachineUnlinked('h1'); k.mm.onMachineLinked('h1'); await k.owned(); await k.sweep(); return comesIn(k); };   // (it waited behind others while the mount was up: rounds before and behind the loss)
  const link = await back(await scene('link')); ok(whole(link), 'the link was away and came back by itself: kept', link);
  const seat = await scene('seat'); seat.here('n.txt', 'newer'); seat.mm.onMachineLinked('h1'); await seat.owned(); const s = await comesIn(seat); ok(whole(s), 'one that was replaced with no word that it had gone: kept', s);
  const h = await scene('hub'); await quiet(async () => { h.mm._save({ now: true, why: 'the leg' }); h.restart(); }); h.here('n.txt', 'newer'); h.mm.onMachineLinked('h1'); await h.owned(); const r = await comesIn(h); ok(whole(r) && Number(h.rec().upAt) > 0, 'a new start of this hub in between: the moment stands in the record', { r, rec: h.rec() });
  const t = await scene('tunnel'); fs.writeFileSync(path.join(t.home, 'no-tunnel'), ''); t.here('n.txt', 'newer'); await t.sweep(); fs.rmSync(path.join(t.home, 'no-tunnel')); await t.owned(); const u = await comesIn(t); ok(whole(u), 'its tunnel alone had ended: kept', u);
  const c = await own('came'); c.here('d.txt', 'old'); await c.sweep(); await c.comes('d.txt', 'one from there'); await quiet(async () => { c.mm._save({ now: true, why: 'the leg' }); c.restart(); }); const was = c.rec().upAt; c.mm.onMachineLinked('h1'); await untilFact(() => c.rec().upAt > was, 'that machine\'s word'); await c.comes('d.txt', 'two from there'); ok(c.kept().length === 0 && c.read('d.txt') === 'two from there', 'what came in from there before a new start of this hub is no change made here', c.names());
  const M = text('src/machine-mounts.js'), load = (tag, from, to) => MC.load('src/machine-mounts.js', anchored(M, from, to, tag), tag).MachineMounts, reds = {};
  for (const [tag, C] of [['never', load('never-asks', 'since: (file) => waited(file) ?? word.at,', 'since: () => Infinity,')], ['up', load('up-is-enough', 'if (a.sure && !u.some) this._wordIs(rec, u, at, a.names || []);', 'if (a.sure) this._wordIs(rec, u, at);')]]) reds[tag] = await back(await scene(`red-${tag}`, { C }));
  ok(Object.values(reds).every((x) => x.st === 204 && x.kept.length === 0), 'RED: a hub that never asks, and one to which a mount that is up says that nothing waits: the newer file is gone, with no word', reds);
}
{
  console.log('④ HOW IT IS KEPT');
  const k = await own('drive'), P = fs.promises, link = P.link, rename = P.rename; await k.sweep(); k.saves('w'); k.mm.onMachineUnlinked('h1'); k.mm.onMachineLinked('h1'); await k.owned();
  const no = (code) => Object.assign(new Error(code), { code }); k.here('x.txt', 'here'); P.link = async () => { throw no('EPERM'); }; const plain = await k.comes('x.txt', 'there'); ok(plain === 204 && k.read('x.txt') === 'there' && k.kept().map(k.read).join() === 'here', 'a drive with no hard links: kept by a rename', k.names());
  k.here('y.txt', 'here'); P.rename = async (a, b) => { if (KEPT.test(b)) throw no('EROFS'); return rename(a, b); }; const refused = await k.knock('PUT', 'y.txt', { body: 'there' }), behind = await k.knock('DELETE', 'y.txt'), again = await k.knock('DELETE', 'y.txt');
  ok(refused.status === 500 && /changed here/.test(refused.text) && /EROFS/.test(refused.text) && behind.status === 409 && again.status === 409 && k.read('y.txt') === 'here' && k.kept().length === 1 && !k.names().some((n) => n.includes('.vsdav-')), 'no way to keep it: refused, so it goes on waiting there, and the one here is as it was, also behind the DELETE that follows, and one more', { refused, behind, again, names: k.names() });
  P.rename = async (a, b) => { if (/\.vsdav-/.test(a)) throw no('EIO'); return rename(a, b); }; const n0 = k.rec().kept.n, late = await k.knock('PUT', 'y.txt', { body: 'there' }), names = k.names(); P.link = link; const late2 = await k.knock('PUT', 'y.txt', { body: 'there' }); Object.assign(P, { link, rename }); ok(late.status === 500 && late2.status === 500 && k.read('y.txt') === 'here' && names.join() === k.names().join() && k.kept().length === 1 && k.rec().kept.n === n0, 'kept by a rename, or by a link, and then the one that came in cannot take the name: the one here has it back, no second name stays and nothing is counted', { late, late2, names: k.names() });
  const long = `${'\u00e9'.repeat(114)}.md`, odd = ['.profile', 'archive.tar.gz', long, `a.${'b'.repeat(60)}`]; for (const n of odd) k.here(n, `here ${n}`); const st = []; for (const n of odd) st.push(await k.comes(n, 'there'));
  const kept = k.kept(); ok(st.every((x) => x === 204) && odd.every((n) => kept.some((f) => k.read(f) === `here ${n}`)) && kept.some((f) => /^archive\.tar \(kept.*\)\.gz$/.test(f)) && kept.some((f) => /^\.profile \(kept/.test(f)) && kept.every((f) => Buffer.byteLength(f) <= 255), 'a name with a dot in front, two endings, one too long to be made longer', kept);
  const at = (n) => path.join(k.dir, n), open = P.open; k.here('z.txt', 'same!'); P.open = async function (p, ...a) { const h = await open.call(this, p, ...a); if (String(p) === at('z.txt')) { const close = h.close.bind(h); h.close = () => { fs.writeFileSync(at('z.txt'), 'newer'); return close(); }; } return h; }; const during = await k.comes('z.txt', 'same!'); P.open = open;
  ok(during === 204 && k.read('z.txt') === 'same!' && k.kept().some((f) => /^z /.test(f) && k.read(f) === 'newer'), 'written on here while the two are compared: kept', k.kept());
  P.rename = async (a, b) => { await rename(a, b); if (/\.vsdav-/.test(a)) fs.writeFileSync(b, 'rewritten by a program here'); }; await k.comes('v.txt', 'from there'); P.rename = rename; await k.comes('v.txt', 'and again'); ok(k.read('v.txt') === 'and again' && k.kept().some((f) => /^v /.test(f) && k.read(f) === 'rewritten by a program here'), 'written on here right behind its landing: that is a change made here', k.kept());
}
{
  console.log('⑤ A PERSON AT WORK THERE');
  const k = await own('goes'), MOVE = (from, to) => k.knock('MOVE', from, { headers: { Destination: `http://x/dav/${to}` } }); for (const f of ['p.txt', 'q.txt']) k.here(f, 'old'); await k.sweep(); const w = k.saves('stuck.bin');
  await k.comes('t.tmp', 'from there'); const mv = await MOVE('t.tmp', 'q.txt'), twice = await k.comes('q.txt', 'and once more'); ok(mv.status === 204 && twice === 204 && k.kept().length === 0 && k.read('q.txt') === 'and once more' && fs.existsSync(path.join(w, 'stuck.bin')), 'saved under another name and then renamed, and saved again, while something waits: its own work, not kept', { mv, twice, names: k.names() });
  k.here('p.txt', 'changed here'); const del = await k.knock('DELETE', 'p.txt'); ok(del.status === 204 && !fs.existsSync(path.join(k.dir, 'p.txt')) && k.kept().length === 0, 'a DELETE there is a person\'s word, as at every mount', { del, names: k.names() });
  /** an editor there that puts the old text aside, saves, and takes the old one away; and a new name given to a file made here, over one that still waits */
  const editor = async (name, C) => { const e = await own(name, C ? { C } : {}), mv = (from, to) => e.knock('MOVE', from, { headers: { Destination: `http://x/dav/${encodeURIComponent(to)}` } }); for (const f of ['notes.md', 'report.md', 'mine.md']) e.here(f, 'old'); await e.sweep(); e.saves('report.md');
    await e.comes('mine.md', 'from there'); await mv('mine.md', 'mine.md~'); await e.comes('mine.md', 'and again'); await e.knock('DELETE', 'mine.md~'); const calm = e.kept().length; e.here('notes.md', 'two days here'); const st = [(await mv('notes.md', 'notes.md~')).status, await e.comes('notes.md', 'an older text'), (await e.knock('DELETE', 'notes.md~')).status];
    e.here('report-new.md', 'written here'); st.push((await mv('report-new.md', 'report.md')).status, await e.comes('report.md', 'it waited')); return { calm, st: st.join(), aside: e.names().includes('notes.md~'), kept: Object.fromEntries(e.kept().map((f) => [f.split(' ')[0], e.read(f)])), n: e.kept().length, row: e.rec().kept?.n }; };
  const now = await editor('editor'), M = text('src/machine-mounts.js'), red = await editor('editor-red', MC.load('src/machine-mounts.js', anchored(M, 'note(came, file, { from, at: ctimeMs });', 'note(came, file, ctimeMs);', 'renamed is own'), 'renamed-is-own').MachineMounts);
  ok(now.calm === 0 && now.st === '201,201,204,204,204' && !now.aside && J(now.kept) === J({ notes: 'two days here', report: 'written here' }) && now.n === 2 && now.row === 2, 'an editor\'s own old text goes with its DELETE; one that was changed here meanwhile stays, by the name it had; so does one renamed over a file that still waits', now);
  ok(red.n === 0, 'RED: a rename that makes the file that mount\'s own: both are gone, with no word', red);
}
{
  console.log('⑥ DAILY WORK');
  const M = text('src/machine-mounts.js'), copy = (tag, from, to) => MC.load('src/machine-mounts.js', anchored(M, from, to, tag), tag).MachineMounts;
  let skew = 0; const clock = Date.now, goes = (s) => { skew += s * 1000; }; Date.now = () => clock() + skew;   // this hub's clock in the leg's hand; a file changed here carries it as its time
  /** a machine whose list lets the hub ask nothing: one change here and one save there after a calm time, and what is no calm time */
  const muted = async (name, C) => {
    const k = await own(name, C ? { C } : {}), here = (f, t) => { k.here(f, t); const at = Date.now() / 1000; fs.utimesSync(path.join(k.dir, f), at, at); }, kept = async (f) => { const n = k.kept().length; await k.comes(f, 'from there'); return k.kept().length - n; }, r = {};
    for (const f of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) here(f, 'old'); await k.sweep(); const was = k.rec().upAt; k.denies = true; await k.sweep(); r.stands = k.rec().upAt === was;
    goes(3600); here('a', 'by an agent here'); goes(700); r.calm = await kept('a'); here('b', 'just now'); r.now = await kept('b');
    here('c', 'by an agent here'); goes(300); await k.knock('PUT', 'no-such-folder/x', { body: 'refused' }); goes(400); r.refused = await kept('c');
    goes(700); here('d', 'by an agent here'); goes(300); k.mm.onMachineUnlinked('h1'); k.mm.onMachineLinked('h1'); await k.owned(); goes(400); r.broke = await kept('d');
    // one upload that takes long: what was saved before it began may wait behind it
    // a queue of small ones, one behind the other: what was saved before it may still stand in it; and a machine that was not reached in a round
    goes(1200); here('f', 'by an agent here'); for (let i = 0; i < 36; i++) { goes(20); await k.comes('queued', `${i}`); } r.queue = await kept('f');
    goes(1200); here('g', 'by an agent here'); goes(300); { const { hosts } = k.mm, reach = hosts.deviceBounded; hosts.deviceBounded = async () => { throw new Error('away (stand-in)'); }; await k.sweep(); hosts.deviceBounded = reach; } goes(400); r.away = await kept('g');
    goes(1200); const long = http.request({ createConnection: () => k.doors.get(k.rec().tunnelPort)(), method: 'PUT', path: '/dav/long.bin', headers: { Authorization: `Bearer ${k.passes.get(k.rec().tokenId)}`, 'Content-Length': 8 } }), end = new Promise((res) => { long.on('response', (x) => { x.resume(); x.on('end', res); }); });
    long.write('half'); await untilFact(() => k.mm._ups.get(k.id).on === 1, 'the long upload'); here('e', 'by an agent here'); goes(700); r.behind = await kept('e'); long.end('half'); await end;
    here('b', 'once more'); const at = k.rec().upAt; await quiet(() => k.mm.notUploaded(k.id, { by: 'human:local' })); r.press = k.rec().upAt > at && !(await kept('b')); return r; };
  const mute = await muted('muted'), deaf = await muted('muted-red', copy('asks-alone', '    if (u.mute) {\n', '    if (false) {\n'));
  Date.now = clock;
  ok(J(mute) === J({ stands: true, calm: 0, now: 1, refused: 1, broke: 1, queue: 1, away: 1, behind: 1, press: true }), 'the hub may ask nothing there: after a calm time what was changed here is no news; just now, behind a refused upload, a link that broke, a long upload or a queue of them, a round in which that machine was away: kept; and a person\'s press brings the word', mute); ok(deaf.calm === 1, 'RED (by that machine\'s word alone): a second file', deaf);
  { const k = await own('ssh'); k.here('n.txt', 'old'); await k.sweep(); k.overSsh(); k.here('n.txt', 'by an agent here'); const at = k.rec().upAt; await k.sweep(); await k.comes('n.txt', 'from there'); ok(k.rec().upAt > at && k.kept().length === 0, 'no device agent there: asked over ssh, whatever the rest of the round cannot learn', k.names()); }
  { const k = await own('log', { link: true }), at = () => k.rec().upAt; for (const d of ['sub', '']) { fs.mkdirSync(path.join(k.dir, d), { recursive: true }); for (const f of ['log.txt', 'x.md']) k.here(path.join(d, f), 'old'); } await k.sweep(); fs.mkdirSync(path.join(k.saves('log.txt'), 'sub')); k.saves('sub/log.txt'); k.here('log.txt', 'cut here'); k.here('sub/log.txt', 'cut here too'); k.here('x.md', 'by an agent here'); const was = at(); await k.sweep(); await k.sweep(); const moved = at() > was; await k.comes('x.md', 'from there'); const other = k.kept().length; await k.comes('log.txt', 'its lines'); await k.knock('MOVE', 'sub', { headers: { Destination: 'http://x/dav/sub2' } }); await k.comes('sub2/log.txt', 'its lines'); const below = fs.readdirSync(path.join(k.dir, 'sub2')).filter((n) => KEPT.test(n));
    ok(moved && other === 0 && k.kept().map(k.read).join() === 'cut here' && below.map((n) => k.read(`sub2/${n}`)).join() === 'cut here too', 'two files wait for good, and are named: the word is good for every other, and they keep their own, in a folder that got a new name there and in one that is reached here by a link', { moved, names: k.names(), below }); }
  /** what somebody there opened, and saves on top of; and a folder that got a new name there */
  const opened = async (name, C) => { const k = await own(name, C ? { C } : {}), r = {}, kept = async (f) => { const n = k.kept().length; await k.comes(f, 'corrected there'); return k.kept().length - n; }, reads = (f, headers = {}) => k.knock('GET', f, { headers }); for (const f of ['read', 'unread', 'part', 'late', 'waits']) k.here(f, 'old'); await k.sweep();
    for (const f of ['read', 'unread', 'part', 'late']) k.here(f, 'by an agent here'); await reads('read'); await reads('part', { Range: 'bytes=0-3' }); await reads('late'); k.here('late', 'and once more'); r.read = await kept('read'); r.unread = await kept('unread'); r.part = await kept('part'); r.late = await kept('late');
    await k.knock('MKCOL', 'dir'); await k.comes('dir/doc', 'one'); await k.knock('MOVE', 'dir', { headers: { Destination: 'http://x/dav/dir2' } }); await k.comes('dir2/doc', 'two'); r.renamed = fs.readdirSync(path.join(k.dir, 'dir2')).length - 1;
    k.saves('w\u00fcrfel.bin'); await k.sweep(); k.here('waits', 'by an agent here'); await reads('waits'); r.waits = await kept('waits'); return r; };
  const seen = await opened('opened'), blind = await opened('opened-red', copy('no-news', 'if (c !== ctimeMs && !(c && c.from)) note(', 'if (false) note(')), stays = await opened('renamed-red', copy('left-behind', 'if (its(file) !== file) {', 'if (false) {'));
  ok(J(seen) === J({ read: 0, unread: 1, part: 1, late: 1, renamed: 0, waits: 1 }), 'opened there and saved on top: no second file; never opened, opened in part, changed here once more, or something waits there: kept. A folder that got a new name there takes along what is known of its files', seen); ok(blind.read === 1 && stays.renamed === 1, 'RED (a version read there is news; a rename leaves its files behind): a second file each', { blind, stays });
  { const k = await own('aside'); k.here('n.md', 'old'); await k.sweep(); k.here('empty', ''); await k.comes('empty', 'filled there'); const none = k.kept().length; k.here('n.md', 'by an agent here'); await k.knock('MOVE', 'n.md', { headers: { Destination: 'http://x/dav/n.md~' } }); await k.sweep(); await k.sweep(); await k.knock('DELETE', 'n.md~');
    ok(none === 0 && k.kept().map(k.read).join() === 'by an agent here' && !k.names().includes('n.md~'), 'an empty file here is not kept; one that was changed here, put aside by an editor there and taken away long after, is', k.names());
    k.here('q', 'old'); k.rec().upAt = Date.now() + 1e6; await k.comes('q', 'from there'); ok(k.kept().length === 2, 'the clock was set back since that word: it says nothing, and the file is kept', k.names());
    const o = k.mm._comesIn(k.rec().tokenId); for (let i = 0; i < 20010; i++) o.landed(`/made/up/${i}`, i + 1); const most = k.mm._ups.get(k.id).came.size; await k.end(k.id); ok(most <= 20000 && k.mm._ups.size === 0, 'what is remembered of a mount\'s files has a bound, and ends with the mount', { most, left: k.mm._ups.size }); }
  ok(/registerWebdav\(app, \{ tokens: mountTokens \}\)/.test(text('server.js')) && /new MachineMounts\(\{[^}]*?mountTokens,/s.test(text('server.js')), 'server.js hands the door and the mounts one and the same store of passes');
}
clearInterval(alive); await ends(); report();
