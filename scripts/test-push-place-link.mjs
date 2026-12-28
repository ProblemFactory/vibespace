#!/usr/bin/env node
// test-push-place-link — A MOUNT POINT THAT IS SOMEBODY ELSE'S, A LINK THAT IS LOST IN THE MIDDLE, AND WHO ASKS (主开发 r19005, row B-b8a3, lane bl-storage; src/push-place.js,
// src/machine-mounts.js, src/lib/sidebar-mounts.js).
//   ① a first mount that fails touches only its own: a person's disk or sshfs that stands at that point still stands, on Linux and between a Mac's two tries. RED: both calls as they were. Nor do
//     a mount's own Unmount and its mounting again, where somebody else's mount came to stand there meanwhile, or another mount of this hub (two folders of one name). RED: not told so
//   ② the link is lost at the taking down, right behind it, at the writing of the pass, at the start and at the end, or its tunnel does not come: what the row says, what lies there, and the next try takes all up;
//     the same for a link that is back before anybody could see that it had gone
//   ③ «not mounted again» goes from the row once the mount stands; a start that fails with no word is not explained by an older start's
//   ④ the count of what lies there: made by the hub's own minute, with every place of this hub known to it (two machines may share one home), a record nobody can read beside it;
//     the question asks all mounts of a machine together
//   ⑤ the page asks before each of its four presses; no line, notice or row of the hub holds a pass
// The machine and its stand-in program: scripts/lib/push-machine.mjs. Run: node scripts/test-push-place-link.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, ROOT, PP, MachineMounts, tool, quiet, machine, heard, ends } from './lib/push-machine.mjs';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker(), J = JSON.stringify, MM = fs.readFileSync(path.join(REPO, 'src/machine-mounts.js'), 'utf8'), MC = mutantCopies('push-place-link', REPO), every = [];
const alive = setInterval(() => { }, 500), of = (o) => { const k = machine(o); every.push(k); return k; }, own = async (o) => { const k = of(o); await k.push(); k.id = k.rec().id; return k; };
const old = (f) => fs.utimesSync(f, 1e9, 1e9);

{
  console.log('① SOMEBODY ELSE\'S MOUNT AT THAT POINT');
  /** a mount stands where the person asks for one → what became of it, and what the failed try left there */
  const taken = async ({ mac = false, C, whose = 'a disk' } = {}) => {
    const k = of(C ? { C } : {}), mp = path.join(k.home, 'vibespace-remote', 'shared'); fs.mkdirSync(mp, { recursive: true }); fs.writeFileSync(path.join(mp, '.mounted'), whose);
    if (mac) { tool(path.join(k.home, 'tools'), 'uname', 'echo Darwin'); tool(path.join(k.home, 'tools'), 'mount_webdav', 'exit 1'); }
    const said = await k.push().catch((e) => String(e.message)), places = path.join(k.home, '.vibespace/push'), up = fs.existsSync(path.join(mp, '.mounted')); fs.rmSync(path.join(mp, '.mounted'), { force: true });
    return { said, up, left: fs.existsSync(places) ? fs.readdirSync(places) : [], passes: k.passes.size, rows: k.mm.list().length }; };
  const load = (tag, from, to) => MC.load('src/machine-mounts.js', anchored(MM, from, to, tag), tag).MachineMounts;
  const linux = await taken(), mac = await taken({ mac: true }), clean = (r) => r.left.length === 0 && r.passes === 0 && r.rows === 0 && /already mounted/.test(r.said);
  const like = [await taken({ whose: 'vsdav:' }), await taken({ whose: 'vsdav:', mac: true })]; ok(linux.up && clean(linux), 'a first mount fails over it: it still stands, and nothing of the try is left', linux);
  ok(like.every((r) => r.up && clean(r)), 'the same over one that reads like ours, on both (another hub\'s, or another folder\'s)', like);
  ok(mac.up && clean(mac) && /mount_webdav/.test(mac.said), 'the same on a Mac, between its two tries and behind them', mac);
  const red = await taken({ whose: 'vsdav:', C: load('leaves-all', "PP.LEAVE, 'sh', there, place, 'own']", "PP.LEAVE, 'sh', there, place]") }), redMac = await taken({ whose: 'vsdav:', mac: true, C: load('downs-all', "PP.DOWN, 'sh', mp, place, 'own']", "PP.DOWN, 'sh', mp, place]") });
  ok(!red.up && !redMac.up, 'RED: either call without the word «own»: the one that reads like ours is gone', { red, redMac });
  const k = await own(), at = path.join(k.rec().mountpoint, '.mounted'), place = k.rec().place; k.restarts(); await k.idle(); fs.writeFileSync(at, 'someone@there:/'); await k.sweep(); const row = k.row().remoteMounted, again = await k.again(k.id), up1 = fs.existsSync(at), end = await k.end(k.id), up2 = fs.existsSync(at); fs.rmSync(at, { force: true });
  ok(row === false && again.refused === 'push_again_failed' && /already mounted/.test(again.words) && up1 && end.ok && !end.left && up2 && !fs.existsSync(place), 'our own mount ended there with a restart and a person\'s sshfs stands at the point since: the row says that ours is gone, and neither the mounting again nor the Unmount takes it down', { row, again, end, up1, up2 });
  const o = await own({ old: true }), oAt = path.join(o.rec().mountpoint, '.mounted'), bare = !o.rec().place; await o.end(o.id); const down = !fs.existsSync(oAt); await o.push(); o.restarts(); fs.writeFileSync(oAt, 'someone@there:/'); await o.end(o.rec().id); const stays = fs.existsSync(oAt); fs.rmSync(oAt, { force: true }); ok(bare && down && stays, 'the same for a mount made without a place; its own goes as ever', { bare, down, stays });
  const twins = async (C) => { const t = await own(C ? { C } : {}), dir = path.join(t.home, 'twin', 'shared'); fs.mkdirSync(dir, { recursive: true }); t.restarts(); await t.idle(); await t.push({ folder: dir }); const [a, b] = t.mm._state.mounts, same = a.mountpoint === b.mountpoint && J([t.mm._sharesPoint(a), t.mm._sharesPoint(b)]) === '[["own"],[]]', r = await t.again(t.id), still = t.up(b), e = await t.end(t.id); return { same, again: r.refused, still, ended: e.ok, stands: t.up(b), rows: t.mm.list().length }; };
  const two = await twins(), redTwo = await twins(load('one-point', "> (rec.mountedAt || 0)) ? ['own'] : []", "> (rec.mountedAt || 0)) ? [] : []"));
  ok(two.same && two.again === 'push_again_failed' && two.still && two.ended && two.stands && two.rows === 1 && !redTwo.stands, 'another folder of the same name was mounted at that point since: it stands behind both. RED: the scripts not told that the point has two rows', { two, redTwo });
  const l = of(), real = path.join(l.home, 'vibespace-remote'), link = path.join(l.home, 'by a link'); fs.mkdirSync(real); fs.symlinkSync(real, link); await l.push({ mountpoint: path.join(link, 'here') }); ok(l.rec().mountpoint === path.join(real, 'here') && l.up(), 'a mount point behind a link is written down as that machine\'s own table will name it', l.rec());
}
{
  console.log('② THE LINK IS LOST');
  const k = await own(), rec = () => k.rec(), lies = () => fs.readFileSync(path.join(rec().place, 'pass'), 'utf8').trim(), at = async (hits) => { k.breaks = hits; const r = await k.again(k.id); k.online = true; return { said: r.refused, row: (k.row().said || {}).code }; };
  k.saves('a letter'); k.restarts(); const before = J(rec());
  const down = await at((a) => a[1] === PP.DOWN); ok(down.said === 'push_not_known' && down.row === down.said && J(rec()) === before && k.passes.get(rec().tokenId) === lies(), 'at the taking down: not known whether its program ended; the record and its pass as they were', down);
  const keep = await at((a) => a[1] === PP.KEEP); ok(keep.said === 'push_again_silent' && keep.row === keep.said && J(rec()) === before && k.passes.size === 1 && k.passes.get(rec().tokenId) === lies(), 'at the writing of the pass: that machine did not answer, never a word about its program; the fresh pass is taken back', keep);
  const knows = await at((a) => a[1] === PP.KNOWS); ok(knows.said === 'push_again_silent' && J(rec()) === before, 'at the question before it: the same', knows);
  let down2 = false; const behind = await at((a) => { const now = down2; down2 = down2 || a[1] === PP.DOWN; return now; }); ok(behind.said === 'push_again_silent' && behind.row === behind.said && J(rec()) === before, 'right behind the taking down: never «nothing was changed», nor a word about that machine\'s kind', behind);
  for (const [where, hits] of [['its home folder', (a) => a[1] === 'echo "$HOME"'], ['its program', (a) => /rclone" version/.test(a[1] || '')], ['what it knows', (a) => a[1] === PP.KNOWS], ['the pass', (a) => a[1] === PP.KEEP]]) { k.blinks = hits; const r = await k.again(k.id); ok(!k.blinks && r.refused === 'push_again_silent' && J(rec()) === before && k.passes.size === 1, `the link is back at once, at the question for ${where}: the same words, and nothing of it is changed`, r); }
  const ask = async (os) => { k.blinks = (a) => a[1] === 'echo "$HOME"'; const r = await k.mm._remoteHome('h1', null, os).catch((e) => e.code); k.blinks = null; return r; }, homes = [await ask('linux'), await ask('windows')];
  ok(J(homes) === J(['push_device_silent', '/root']), 'no word of its home folder: said; but not of a Windows machine, which has no shell to ask and needs none', homes);
  k.tunnel = false; const none = await at(() => false); k.tunnel = true; ok(none.said === 'push_again_silent' && none.row === none.said && J(rec()) === before, 'its tunnel does not come: the same', none);
  const start = await at((a) => /BEARER_TOKEN_COMMAND/.test(a[1] || '')); ok(start.said === 'push_again_silent' && k.passes.size === 1 && k.passes.get(rec().tokenId) === lies() && (await k.mm.notUploaded(k.id)).files === 1, 'at the start: the record names the pass that lies there now, and the file waits', start);
  const next = await k.again(k.id); ok(next.takenUp === 1 && k.lines('uploaded').join() === 'a letter' && !k.row().said, 'the next try takes it up, and the row is quiet', next);
  k.saves('another'); const place = rec().place; k.breaks = (a) => a[1] === PP.LEAVE; const end = await k.end(k.id); k.online = true;
  ok(end.machineSide === 'not-reached' && end.left && !end.left.sure && k.mm.list().length === 0 && k.passes.size === 0 && fs.existsSync(place), 'at the end: said that it was not reached and that nobody knows what stays; the pass opens nothing any more', end);
}
{
  console.log('③ WHAT THE ROW GOES ON SAYING');
  const k = await own(), say = (code) => k.mm._said().set(k.id, { code, params: {} }), code = () => (k.row().said || {}).code; say('push_again_failed'); await k.sweep(); const gone = code(); say('push_unconfirmed'); await k.sweep();
  ok(gone === undefined && code() === 'push_unconfirmed', 'the mount stands: «not mounted again» goes with the next minute, another word stays', gone); k.mm._said().clear();
  k.restarts(); fs.writeFileSync(path.join(k.home, 'fails'), ''); const loud = await k.again(k.id); fs.rmSync(path.join(k.home, 'fails')); fs.writeFileSync(path.join(k.home, 'mute'), ''); const mute = await k.again(k.id); fs.rmSync(path.join(k.home, 'mute'));
  ok(/no such luck/.test(loud.words) && mute.refused === 'push_again_failed' && /no output/.test(mute.words) && !/no such luck|=== /.test(mute.words), 'a start that ends with no word says so, and not what an older one said', { loud: loud.words, mute: mute.words });
  await k.again(k.id); k.mm._leaves = new Map([[k.id, { files: 0, sure: true, runs: 'yes', folder: '/x' }]]); const e = await k.end(k.id); ok(e.ok && !e.left, 'an end that found it in use, and one behind it that did not: nothing is said to stay', e);
}
{
  console.log('④ WHAT LIES THERE');
  const k = await own(), older = path.join(k.home, '.cache/rclone/vfsMeta/vsdav{00000}'); fs.mkdirSync(older, { recursive: true }); fs.writeFileSync(path.join(older, 'left.txt'), '{ "Dirty": true }'); old(path.join(older, 'left.txt'));
  await k.sweep(); await untilFact(() => k.row().left, 'the count of the hub\'s own minute'); ok(k.row().left.files === 1 && !k.row().left.places, 'the hub\'s own minute counts what an older mount left, and the row says it', k.row());
  await quiet(() => k.mm.mountPush('h2', { folder: path.join(ROOT, 'second'), mode: 'rw' })); const two = k.mm._state.mounts[1]; old(path.join(k.saves('of the other one'), 'of the other one')); const look = async () => { k.mm._leftOn.clear(); await k.mm._lookLeft('h1'); return k.row().left; };
  const shared = await look(); k.mm._state.mounts.splice(1, 1); const ended = await look(); k.mm._state.mounts.push(two);
  ok(shared.files === 1 && !shared.places && ended.places === 1, 'a second machine of this hub on the same home: its mount uploads that file by itself, so it is none of these; with no such mount it is', { shared, ended });
  fs.writeFileSync(path.join(older, 'cut.txt'), '{ "Si'); k.mm._state.mounts.splice(1, 1); await k.mm._lookLeft('h1'); const l0 = k.mm._leftOn.get('h1'); l0.at = 0; await k.mm._lookLeft('h1'); const cut = k.row().left; ok(cut.files === 1 && cut.places === 1, 'a record nobody can read there: what was counted before stays said, and the places are counted by themselves', cut);
  const q = of(); for (const f of ['shared', 'second', 'third']) await q.push({ folder: path.join(ROOT, f) }); let now = 0, most = 0; q.hold = async (a) => { if (a[1] !== PP.ASK) return; most = Math.max(most, ++now); await new Promise((r) => setTimeout(r, 50)); now--; }; const all = await q.mm.notUploaded('h1'); ok(most === 3 && all.sure && all.files === 0, 'three mounts of one machine are asked together', { most, all });
  q.hold = null; q.saves('of the third'); const third = q.mm._state.mounts[2], asks = () => q.mm.notUploaded('h1'); await q.sweep(); const stands = await asks(); q.restarts(); await q.sweep(); const other = await asks(); fs.rmSync(path.join(third.mountpoint, '.mounted')); await q.sweep(); const down = await asks();
  ok([stands, other, down].every((x) => x.files === 1 && x.sure) && stands.up && other.up && !down.up, 'the answer says whether the mount that holds files stands (another one that is down and holds none does not count)', { stands, other, down });
}
{
  console.log('⑤ THE PAGE, AND WHAT THE HUB SAYS');
  const SB = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8'), cut = (s, from, to) => { const a = s.indexOf(from), b = a < 0 ? -1 : s.indexOf(to, a); return b < 0 ? '' : s.slice(a, b); };
  /** the four presses, each with its question in front of its request */
  const presses = (s) => ({ remount: /if \(!\(await this\._waitsThere\(m, 'again'\)\)\) \{ re\.disabled = false; return; \}/.test(cut(s, 'if (pushGone && !h.notListed) {', '/remount')), unmount: /if \(m\.dir === 'push' && !\(await this\._waitsThere\(m, 'end'\)\)\) \{ un\.disabled = false; return; \}/.test(cut(s, 'un.onclick = async', "method: 'DELETE'")),
    door: /if \(!\(await this\._waitsThere\(m, 'again'\)\)\) return;/.test(cut(s, '_pushRemountDoor(m) {', '/remount')), unpair: ((u) => /waitsThereText\(await mmApi\(`[^`]*not-uploaded`\)\.catch\(\(\) => null\), 'end', tr\)/.test(u) && /message: \[[\s\S]*\bwaits\b/.test(u))(cut(s, "ibtn(MI.cross, isDial ? tr('Unpair", "method: 'DELETE'")) });
  const now = presses(SB), without = [["if (!(await this._waitsThere(m, 'again'))) { re.disabled = false; return; }", 'remount'], ["if (m.dir === 'push' && !(await this._waitsThere(m, 'end'))) { un.disabled = false; return; }", 'unmount'], ["        if (!(await this._waitsThere(m, 'again'))) return;\n", 'door'], ['waitsThereText(await mmApi(', 'unpair']].map(([t, k]) => [k, presses(anchored(SB, t, '', k))[k]]);
  ok(Object.values(now).every(Boolean) && without.every(([, v]) => v === false), 'Re-mount, its door on the row\'s line, Unmount and Unpair each ask before they go on (RED: any of the four questions left out)', { now, without });
  const body = cut(SB, 'async _waitsThere(m, why) {', '\n    },'), V = await import(path.join(REPO, 'src/lib/mount-page-verdicts.js')), ask = async (m, why, answer, yes) => { const seen = { api: 0, words: '' }; const f = new Function('mmApi', 'waitsThereText', 'tr', 'showConfirmDialog', `return { ${body} } };`)(async () => { seen.api++; if (answer instanceof Error) throw answer; return answer; }, V.waitsThereText, (s, p = {}) => s.replace(/\{(\w+)\}/g, (_, x) => p[x]), async (d) => { seen.words = d.message; return yes; });
    return { goes: await f._waitsThere({ id: 'x', folder: '/a/b', mode: 'rw', ...m }, why), ...seen }; };
  const some = { files: 2, sure: true, folder: '/there' }, no = await ask({}, 'end', some, false), yes = await ask({}, 'end', { ...some, up: true }, true), none = await ask({}, 'end', { files: 0, sure: true }, false), silent = await ask({}, 'end', new Error('no answer'), false), ro = await ask({ mode: 'ro' }, 'end', some, false), keeps = await ask({ keeps: true }, 'again', some, false);
  ok(!no.goes && yes.goes && no.words.includes('2') && yes.words.length > no.words.length && none.goes && none.api === 1 && !none.words && !silent.goes && !!silent.words && ro.goes && ro.api === 0 && keeps.goes && keeps.api === 0, 'some wait: asked, and the answer counts; none: no question; no answer: asked; nothing to ask of a read-only one, nor before a mount that takes up what waits', { no, yes, none, silent, ro, keeps });
  const k = every.at(-1), first = k.rec(), at = k.passes.get(first.tokenId), out = (await k.knock('PROPFIND', '', { pass: 'vsmt_nobody' })).status, inn = (await k.knock('PROPFIND', '', { pass: at })).status; ok(out === 401 && inn === 207, 'the door is the real one: another pass is refused, the mount\'s own is served', { out, inn });
  const passes = every.flatMap((x) => x.minted), hub = J([heard, every.map((x) => [x.casts, x.mm.list(), x.words])]); ok(passes.length > 12 && heard.length > 20 && !passes.some((p) => hub.includes(p)) && !hub.includes('vsmt_made-up'), `no pass in ${heard.length} lines of the hub, its notices, its rows, or a word handed to a machine (${passes.length} passes)`, heard.filter((l) => /vsmt_/.test(l)));
}
clearInterval(alive); await ends(); report();
