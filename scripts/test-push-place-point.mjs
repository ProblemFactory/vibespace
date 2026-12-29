#!/usr/bin/env node
// test-push-place-point — WHOSE MOUNT STANDS AT THE POINT (主开发 r19005, r19271, r19316, row B-b8a3, lane bl-storage; src/push-place.js, src/machine-mounts.js).
//   ① a point that is taken (the real program ends WELL over a mount that stands there, and mounts nothing): asked of that machine's table before the start, and refused by name; one that came in
//     between is seen behind the start; theirs and another one of this hub's own. RED: neither end, as it was: the row is up, and what is saved there goes into the other's folder. A first mount that
//     fails touches only its own, on Linux and between a Mac's tries. RED: both calls as they were
//   ② a mount's own Unmount and its mounting again, where somebody else's came to stand there meanwhile, or another mount of this hub (two folders of one name). RED: not told so. Made again over what is
//     left of itself it goes on as ever
//   ③ a folder whose name begins another's («shared», «shared (2)»), in both orders and in both forms of the table: mounted, looked at, mounted again, unmounted. RED: the table's line found by its beginning
//   ④ a Mac's own mount, the third of its tries: it stands and is not «gone». RED: asked for a program of ours, which it has not
//   ⑤ where the source tells nothing (read-only, a Mac's nfs): another VibeSpace's living mount is left alone by the Unmount and the mounting again of an old row, our own dead one is taken down. RED: that
//     machine's list of programs not asked
// The machine and its stand-in program: scripts/lib/push-machine.mjs; the scripts under every shell: test-push-place-acts ②. The scenes run side by side. Run: node scripts/test-push-place-point.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, PP, MW, tool, machine, ends } from './lib/push-machine.mjs';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker(), J = JSON.stringify, MM = fs.readFileSync(path.join(REPO, 'src/machine-mounts.js'), 'utf8'), MC = mutantCopies('push-place-point', REPO), alive = setInterval(() => { }, 500);
const of = (o) => machine(o), own = async (o, how) => { const k = of(o); await k.push(how); k.id = k.rec().id; return k; }, load = (tag, ...edits) => MC.load('src/machine-mounts.js', edits.reduce((s, [from, to]) => anchored(s, from, to, tag), MM), tag).MachineMounts;
/** the hub with these words of its scripts as they were */
const scripts = (tag, ...edits) => { for (const [from] of edits) if (!Object.values(PP).some((x) => typeof x === 'string' && x.includes(from))) throw new Error(`${tag}: no script holds ${from}`); return load(tag, ["const PP = require('./push-place.js');", `const PP = Object.fromEntries(Object.entries(require('./push-place.js')).map(([k, v]) => [k, typeof v === 'string' ? ${J(edits)}.reduce((s, [a, b]) => s.split(a).join(b), v) : v]));`]); };
const mac = (k, webdav = 'exit 1') => { tool(path.join(k.home, 'tools'), 'uname', 'echo Darwin'); tool(path.join(k.home, 'tools'), 'mount_webdav', webdav); }, on = (k, r, what) => { const f = path.join(r.mountpoint, '.mounted'); if (what !== undefined) fs.writeFileSync(f, what); return fs.existsSync(f); };
const THEIRS = 'someone@there:/', LIKE = 'vsdav{11111}:', late = (k, yes = true) => { k.says = yes ? (a) => (a[1] === PP.TAKEN ? 'free\n' : null) : null; };   // late: it came to stand there right behind the question
const REFUSED = "if (stood) throw MW.refusal(stood[1] === 'left' ? 'push_still_used' : again ? 'push_point_taken_again' : 'push_point_taken', { mountpoint: mp });", all = (o) => Promise.all(Object.values(o)).then((v) => Object.fromEntries(Object.keys(o).map((k, i) => [k, v[i]])));

{
  console.log('① A POINT THAT IS TAKEN');
  /** a mount stands where the person asks for one → what became of it, and what the try left there (`fails`: the program ends before it made anything) */
  const taken = async ({ dav = null, C, whose = THEIRS, after = false, fails = false } = {}) => {
    const k = of(C ? { C } : {}), mp = path.join(k.home, 'vibespace-remote', 'shared'), at = { mountpoint: mp }; fs.mkdirSync(mp, { recursive: true }); on(k, at, whose); if (after) late(k); if (fails) fs.writeFileSync(path.join(k.home, 'fails'), ''); if (dav) mac(k, dav);
    const said = await k.push().then(() => 'mounted', (e) => String(e.message)), places = path.join(k.home, '.vibespace/push'), up = on(k, at) && fs.readFileSync(path.join(mp, '.mounted'), 'utf8') === whose; fs.rmSync(path.join(mp, '.mounted'), { force: true });
    return { said, up, left: fs.existsSync(places) ? fs.readdirSync(places) : [], passes: k.passes.size, rows: k.mm.list().length, starts: k.lines('argv').length }; }, clean = (r) => r.up && r.left.length === 0 && r.passes === 0 && r.rows === 0;
  /** a second folder of this hub, by the same name, mounted while the first one stands: before the start, and behind it */
  const beside = async (C) => { const k = await own(C ? { C } : {}), folder = path.join(k.home, 'twin', 'shared'); fs.mkdirSync(folder, { recursive: true }); const said = []; for (const yes of [false, true]) { late(k, yes); said.push(await k.push({ folder }).then(() => 'mounted', (e) => (MW.known(e.code) ? e.code : String(e.message)))); } late(k, false); await k.sweep(); return { said, up: k.up(), row: k.row().remoteMounted, rows: k.mm.list().length, passes: k.passes.size }; };
  const DEMANDED = '[ "$2" != rw ] && [ ! -d "$1/cache/vfs" ] && [ $i -gt 0 ]', NEITHER = load('neither-end', [REFUSED, ''], ['await rung.run(); await stands(rung.method);', 'await rung.run();']), SOON = scripts('not-told-is-mine', [DEMANDED, '[ ! -d "$1/cache/vfs" ]']), odd = { whose: LIKE, after: true, fails: true };
  const first = await Promise.all([null, 'exit 0'].flatMap((dav) => [THEIRS, LIKE, '/dev/a-disk'].map((whose) => taken({ dav, whose }))));
  ok(first.every((r) => clean(r) && r.starts === 0 && /something else is mounted at \S*\/vibespace-remote\/shared on that machine, and it was left as it is\. It may be an earlier mount of this same folder/.test(r.said)), 'a first mount at a point where something stands, a person\'s own, a disk, or one that reads like ours (another hub\'s): refused by name before any start, on Linux and on a Mac; it still stands, and nothing of the try is left', first);
  const r = await all({ s1: taken({ after: true }), s2: taken({ after: true, whose: LIKE }), m1: taken({ after: true, dav: 'exit 1' }), m2: taken({ after: true, dav: 'exit 0', whose: LIKE }), m3: taken({ after: true, dav: 'exit 0' }), soon: taken({ after: true, whose: LIKE, C: SOON }), was: taken({ C: NEITHER }) });
  ok([r.s1, r.s2].every((x) => clean(x) && x.starts === 1 && /already mounted \(stand-in\)/.test(x.said)), 'one that came to stand there right behind the question: the program ends well and mounts nothing, and that is a failed mount, with the program\'s own words', [r.s1, r.s2]);
  ok([r.m1, r.m2, r.m3].every((x) => clean(x) && x.starts === 1 && /already mounted \(stand-in\)[^]*mount_webdav/.test(x.said)) && [r.m2, r.m3].every((x) => /what stands at the mount point is not this mount/.test(x.said)), 'the same on a Mac, between its two tries and behind them, also where the second one ends well over it', [r.m1, r.m2, r.m3]);
  ok(r.was.said === 'mounted' && r.was.up && r.was.rows === 1, 'RED: neither end, as it was: «mounted», a row, and somebody else\'s mount is what stands there', r.was);
  ok(r.soon.said === 'mounted' && r.soon.up, 'RED (its folder not demanded): in the moment before the program that gives up has made one, the other\'s mount is taken for ours', r.soon);
  const h = await all({ linux: taken(odd), mac: taken({ ...odd, dav: 'exit 1' }), red: taken({ ...odd, C: load('leaves-all', ["PP.LEAVE, 'sh', there, place, 'own']", "PP.LEAVE, 'sh', there, place]"]) }), redMac: taken({ ...odd, dav: 'exit 1', C: load('downs-all', ["PP.DOWN, 'sh', mp, place, 'own']", "PP.DOWN, 'sh', mp, place]"]) }), one: beside(), noEnd: beside(NEITHER) });
  ok([h.linux, h.mac].every((x) => clean(x) && /no such luck/.test(x.said)) && !h.red.up && !h.redMac.up, 'a start that fails before it made anything, over one that reads like ours: that one stands. RED: either call without the word «own»: it is gone', h);
  ok(h.one.said[0] === 'push_point_taken' && /already mounted \(stand-in\)/.test(h.one.said[1]) && h.one.up && h.one.row !== false && h.one.rows === 1 && h.one.passes === 1 && h.noEnd.said.join() === 'mounted,mounted' && h.noEnd.rows > 1, 'over a mount of this hub\'s own, of another folder: the same at both ends, and the first one stands and goes on. RED: neither end: rows for folders that are mounted nowhere', h);
}
{
  console.log('② ITS OWN END, AND MOUNTED AGAIN');
  const dead = async () => { const d = await own(), busy = `${d.rec().mountpoint}.busy`; d.saves('a letter'); await d.dies(); await d.sweep(); const was = d.row().remoteMounted, mark = d.up(); fs.writeFileSync(busy, ''); const stuck = await d.again(d.id), starts = d.lines('argv').length; fs.rmSync(busy); const back = await d.again(d.id); await d.sweep();
    return { was, mark, stuck: stuck.refused, starts, same: back.id === d.id, takenUp: back.takenUp, uploaded: d.lines('uploaded').join(), up: d.up(), row: d.row().remoteMounted !== false && !d.row().said }; };
  const since = async () => { const k = await own(), place = k.rec().place, r = { ...k.rec() }; k.saves('waits'); k.restarts(); await k.idle(); on(k, r, THEIRS); await k.sweep(); const row = k.row().remoteMounted, again = await k.again(k.id), said = (k.row().said || {}).code, up1 = on(k, r), end = await k.end(k.id), up2 = on(k, r); fs.rmSync(path.join(r.mountpoint, '.mounted'), { force: true }); return { row, refused: again.refused, words: again.words, said, up1, up2, end: end.ok, left: end.left && end.left.files, place: fs.existsSync(place) }; };
  const noPlace = async () => { const o = await own({ old: true }), bare = !o.rec().place, r = { ...o.rec() }; await o.end(o.id); const down = !on(o, r); await o.push(); o.restarts(); on(o, r, THEIRS); await o.end(o.rec().id); const stays = on(o, r); fs.rmSync(path.join(r.mountpoint, '.mounted'), { force: true }); return { bare, down, stays }; };
  const twins = async (C, old = false) => { const t = await own({ ...(C ? { C } : {}), old }), dir = path.join(t.home, 'twin', 'shared'); fs.mkdirSync(dir, { recursive: true }); t.restarts(); await t.idle(); await t.push({ folder: dir }); const [a, b] = t.mm._state.mounts, same = a.mountpoint === b.mountpoint && J([t.mm._sharesPoint(a), t.mm._sharesPoint(b)]) === '[["own"],[]]', r = old ? {} : await t.again(t.id), still = t.up(b), e = await t.end(t.id); return { same, again: r.refused, still, ended: e.ok, stands: t.up(b), rows: t.mm.list().length }; };
  const POINT = ["> (rec.mountedAt || 0)) ? ['own'] : []", "> (rec.mountedAt || 0)) ? [] : []"], onePoint = load('one-point', POINT), BLIND = ["const PP = require('./push-place.js');", "const PP = Object.fromEntries(Object.entries(require('./push-place.js')).map(([k, v]) => [k, typeof v === 'string' ? v.replace('w=its', \"w='?'\").replace(' && ! held \"$1\"', '') : v]));"];
  const r = await all({ dead: dead(), since: since(), noPlace: noPlace(), two: twins(), twoOld: twins(null, true), redOld: twins(onePoint, true), byName: twins(onePoint), redTwo: twins(load('one-kind', POINT, BLIND)) });
  ok(r.dead.was === false && r.dead.mark && r.dead.stuck === 'push_still_used' && r.dead.starts === 1 && r.dead.same && r.dead.takenUp === 1 && r.dead.uploaded === 'a letter' && r.dead.up && r.dead.row, 'its program died and its own mount is left in the table: mounted again over that as ever, and what waited is taken up; where the old one cannot be taken down that is said and no start made, never «mounted»', r.dead);
  ok(r.since.row === false && r.since.refused === 'push_point_taken_again' && r.since.said === r.since.refused && /something else is mounted at .* now, .*Files that wait to be uploaded stay there/.test(r.since.words) && r.since.up1 && r.since.up2 && r.since.end && r.since.left === 1 && r.since.place, 'our own mount ended there with a restart and a person\'s sshfs stands at the point since: the row says that ours is gone, why it was not mounted again and that its files stay; neither that nor the Unmount takes it down', r.since);
  ok(r.noPlace.bare && r.noPlace.down && r.noPlace.stays, 'the same for a mount made without a place; its own goes as ever', r.noPlace);
  ok(r.two.same && r.twoOld.same && [r.two, r.twoOld, r.byName].every((x) => x.still && x.ended && x.stands && x.rows === 1) && r.two.again === 'push_point_taken_again' && !r.redOld.stands && !r.redTwo.stands, 'another folder of the same name was mounted at that point since: it stands behind both, whether the first one has a place or not. RED: the scripts not told that the point has two rows, for one without a place; the name in the table not read either, for one with it', r);
}
{
  console.log('③ A NAME THAT BEGINS ANOTHER\'S');
  const NAMES = ['shared', 'shared (2)'];
  /** both folders mounted, the first one first or `turned`; then the first one mounted again, and ended → what was said, what the look says of the two, what stands */
  const pair = async ({ dav = false, turned = false, C } = {}) => {
    const k = of(C ? { C } : {}), out = [], dir = (n) => path.join(k.home, 'names', n); for (const n of NAMES) fs.mkdirSync(dir(n), { recursive: true }); if (dav) mac(k);
    for (const n of turned ? [...NAMES].reverse() : NAMES) out.push(await k.push({ folder: dir(n) }).then(() => 'mounted', (e) => e.code || String(e.message))); const rows = () => NAMES.map((n) => k.mm.list().find((x) => x.folder === dir(n))), look = async () => { await k.sweep(); return rows().map((x) => (x ? x.remoteMounted !== false : 'no row')).join(); };
    out.push(await look()); const [a] = rows(), again = a ? await k.again(a.id) : {}; out.push(again.refused || 'mounted again', await look()); if (a) { const at = { mountpoint: a.mountpoint }; await k.end(a.id); out.push(on(k, at) ? 'left standing' : 'ended'); } out.push(await look()); return out.join(' · '); };
  const GOOD = 'mounted · mounted · true,true · mounted again · true,true · ended · no row,true', C = scripts('by-its-beginning', ['l=$(line "$1")', 'l=$(mount 2>/dev/null | grep -F -e " on $1 type " -e " on $1 (" | tail -n 1)']);
  const r = await all({ linux: pair(), turned: pair({ turned: true }), mac: pair({ dav: true }), macTurned: pair({ dav: true, turned: true }), red: pair({ C }), redTurned: pair({ turned: true, C }), redMac: pair({ dav: true, turned: true, C }) });
  ok([r.linux, r.turned, r.mac, r.macTurned].every((x) => x === GOOD), '«shared» and «shared (2)» on one machine, in either order, on Linux and on a Mac: each is mounted, stands by the hub\'s own look, is mounted again and ends by itself', r);
  ok(/^mounted · mounted · false,true/.test(r.red) && /push_point_taken/.test(r.redTurned) && /push_point_taken/.test(r.redMac), 'RED (the table\'s line found by how it begins): the first one\'s working row says «gone», or it is refused as taken', { red: r.red, redTurned: r.redTurned, redMac: r.redMac });
}
{
  console.log('④ A MAC\'S OWN MOUNT');
  const third = async (C) => { const k = of(C ? { C } : {}); mac(k, 'echo "http://made-up.example/dav/" > "$3/.mounted"'); fs.writeFileSync(path.join(k.home, 'fails'), ''); const r = await k.push(), rec = { ...k.rec() }; await k.sweep(); const look = k.row().remoteMounted; await k.end(rec.id); return { method: r.method, place: !!rec.place, look, ended: !on(k, rec) }; };
  const AT = 'const at = /^rclone-/.test(String(rec.method)) ? rec.place : null;', r = await all({ now: third(), red: third(load('any-method', [AT, 'const at = rec.place;'])) });
  ok(r.now.method === 'mount_webdav' && r.now.place && r.now.look !== false && r.now.ended && r.red.method === 'mount_webdav' && r.red.look === false, 'its first two tries fail and its own mount_webdav stands: the look says so a minute later, and an Unmount ends it. RED (asked for a program over its place): «gone»', r);
}
{
  console.log('⑤ WHERE THE SOURCE TELLS NOTHING');
  /** ours is mounted (`ro`, or a Mac's nfs) and gone since that machine started anew; `theirs`: another VibeSpace's program holds the point since, else our own dead one is what stands → the mounting again, and the end */
  const silent = async ({ theirs, dav = false, C } = {}) => {
    const k = of(C ? { C } : {}); if (dav) mac(k); await k.push({ mode: 'ro' }); const rec = { ...k.rec() }, vfs = fs.existsSync(path.join(rec.place, 'cache/vfs')); await k.sweep(); const up = k.row().remoteMounted !== false; if (theirs) { k.restarts(); await k.idle(); k.another(rec.mountpoint, dav ? 'nfsmount' : 'mount'); } else await k.dies();
    await k.sweep(); const gone = k.row().remoteMounted === false, source = fs.readFileSync(path.join(rec.mountpoint, '.mounted'), 'utf8'), again = await k.again(rec.id), stands = on(k, rec) && fs.readFileSync(path.join(rec.mountpoint, '.mounted'), 'utf8') === source; await k.end(rec.id); return { vfs, up, gone, again: again.refused || 'mounted again', stands, after: on(k, rec) }; };
  const C = scripts('programs-not-asked', [' && ! held "$1"', '']);
  const r = await all({ ro: silent({ theirs: true }), nfs: silent({ theirs: true, dav: true }), roDead: silent({ theirs: false }), nfsDead: silent({ theirs: false, dav: true }), red: silent({ theirs: true, C }), redNfs: silent({ theirs: true, dav: true, C }) });
  ok([r.ro, r.nfs].every((x) => !x.vfs && x.up && x.gone && x.again === 'push_point_taken_again' && x.stands && x.after), 'a read-only mount, and a Mac\'s nfs: ours is gone, another VibeSpace\'s stands there and its program runs: the old row\'s Re-mount says that the point is taken, its Unmount clears the row, and the other one stands behind both', r);
  ok([r.roDead, r.nfsDead].every((x) => x.up && x.gone && x.again === 'mounted again' && !x.after), 'our own dead one at that point, which no program holds: taken down and mounted again as ever, and its Unmount ends it', { roDead: r.roDead, nfsDead: r.nfsDead });
  ok(!r.red.after && !r.redNfs.after, 'RED (that machine\'s list of programs not asked): the other VibeSpace\'s mount is gone', { red: r.red, redNfs: r.redNfs });
  const l = of(), real = path.join(l.home, 'vibespace-remote'), link = path.join(l.home, 'by a link'); fs.mkdirSync(real); fs.symlinkSync(real, link); await l.push({ mountpoint: path.join(link, 'here') }); ok(l.rec().mountpoint === path.join(real, 'here') && l.up(), 'a mount point behind a link is written down as that machine\'s own table will name it', l.rec());
}
clearInterval(alive); await ends(); report();
