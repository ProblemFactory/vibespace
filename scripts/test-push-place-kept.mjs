#!/usr/bin/env node
// test-push-place-kept — WHAT WAITED ON A MACHINE COMES IN OVER A FILE THAT WAS CHANGED HERE MEANWHILE (主开发 r19005 / r19008, row B-b8a3, lane bl-storage; src/webdav.js keepHere,
// src/machine-mounts.js _comesIn). The mount program there lets its own file win over a changed one, and sends no time with it. So this hub asks one thing: was the file HERE changed
// after that machine last said that nothing waits there? Then it stays, beside the one that comes in, under a name that its own program still opens.
//   ① mounted again after two days: the one that was here is kept once, the row and one notice say how many and where; the old pass is refused at the door, the fresh one is served
//   ② nothing is kept where nothing was lost: a file not changed since that word, the same bytes, a new file. While something waits the word is not given, however often it is asked
//   ③ however the link came back: by itself, with rounds of the hub before and behind it, after a new start of this hub, by its tunnel alone. RED: a hub that never asks, and one that takes a
//     mount that is up for one where nothing waits
//   ④ a drive with no hard links; no way to keep it: refused, and the one here is as it was; long names, names with a dot in front, names that are taken
//   ⑤ a person at work there: a save under another name and a rename, and the next save, are that person's own; a DELETE is done. But a file that was changed here and is renamed from there is still
//     that: kept at the save over its new name, and at an editor's DELETE of the one it put aside. RED: a rename that makes it that mount's own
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
MachineMounts.KEPT_TOLD_MS = 40;
const alive = setInterval(() => { }, 500);

/** a machine with one mount of a folder of its own here, seen up by the hub's minute. `here`/`read`: a file here, changed now and read; `names`; `comes`: that file comes in from there */
const own = async (name, o = {}) => {
  const k = machine(o), dir = path.join(ROOT, name); fs.mkdirSync(dir); await k.push({ folder: dir }); k.id = k.rec().id; k.dir = dir;
  k.here = (f, text) => { const until = Date.now() + 3; while (Date.now() < until); fs.writeFileSync(path.join(dir, f), text); };   // (later than the last word of the clock)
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
  const told = () => k.casts.filter((c) => c.type === 'server-notice'); await untilFact(() => told().length, 'the notice'); const row = k.row();
  ok(row.kept === 2 && told().length === 1 && told()[0].i18n.key === MW.WORDS.push_kept_here && told()[0].text.includes(k.dir) && told()[0].text.includes('2'), 'the row says how many and in which folder, and one notice', { row, told: told() });
}
{
  console.log('② WHERE NOTHING WAS LOST');
  const k = await own('calm'); k.here('a.txt', 'one'); await k.sweep(); k.restarts(); k.here('same.txt', 'the very same'); await k.again(k.id);
  await k.comes('a.txt', 'two'); await k.comes('same.txt', 'the very same'); const fresh = await k.comes('new.txt', 'new'); ok(fresh === 201 && k.kept().length === 0 && k.read('new.txt') === 'new' && !('kept' in k.row()), 'a file not changed since, the same bytes, a new one: no second file', k.names());
  k.here('a.txt', 'written here'); await k.sweep(); await k.comes('a.txt', 'written there'); ok(k.kept().length === 0 && k.read('a.txt') === 'written there', 'changed here, and nothing waited there after that: the last one saved stands, as at every mount', k.names());
  const at = k.rec().upAt; k.saves('stuck.bin'); k.here('b.txt', 'changed here'); await k.sweep(); await k.sweep(); await k.comes('b.txt', 'came in'); ok(k.rec().upAt === at && k.kept().length === 1, 'up, tunnel and all, while something waits: the word is not given, and what was changed here is kept', k.names());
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
  for (const [tag, C] of [['never', load('never-asks', 'since: Number(rec.upAt) || rec.mountedAt,', 'since: Infinity,')], ['up', load('up-is-enough', 'if (!a.sure || a.files || !this._stillMounted(id)) return;\n    rec.upAt = at;', 'if (!a.sure || !this._stillMounted(id)) return;\n    rec.upAt = at;')]]) reds[tag] = await back(await scene(`red-${tag}`, { C }));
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
  const now = await editor('editor'), M = text('src/machine-mounts.js'), red = await editor('editor-red', MC.load('src/machine-mounts.js', anchored(M, 'came.set(file, { from, at: ctimeMs });', 'came.set(file, ctimeMs);', 'renamed is own'), 'renamed-is-own').MachineMounts);
  ok(now.calm === 0 && now.st === '201,201,204,204,204' && !now.aside && J(now.kept) === J({ notes: 'two days here', report: 'written here' }) && now.n === 2 && now.row === 2, 'an editor\'s own old text goes with its DELETE; one that was changed here meanwhile stays, by the name it had; so does one renamed over a file that still waits', now);
  ok(red.n === 0, 'RED: a rename that makes the file that mount\'s own: both are gone, with no word', red);
}
clearInterval(alive); await ends(); report();
