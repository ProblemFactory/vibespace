#!/usr/bin/env node
// test-push-place-acts — WHAT MEETS A FOLDER THAT IS BEING MOUNTED AGAIN ON A MACHINE, and the scripts that machine runs (主开发 r18809 B, row B-b8a3, lane bl-storage; src/push-place.js,
// src/machine-mounts.js). The place itself, what is taken up, the question and the end: test-push-place.
//   ① while it is mounted again: an Unmount waits for that act and has the last word, also after the press was answered; one end at a time, and no other mount's record
//     goes with it; a late failure is told; a machine removed meanwhile keeps no pass; no second program beside one that a failed try left (a Mac's)
//   ② the scripts under every shell this machine holds, over names with spaces and quotes; a record that cannot be read or says nothing; a folder that is no place
// The machine and its stand-in program: scripts/lib/push-machine.mjs. Run: node scripts/test-push-place-acts.mjs
import './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { ROOT, PP, MW, MachineMounts, BIN, tool, quiet, machine, ends } from './lib/push-machine.mjs';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker(), J = JSON.stringify;

{
  console.log('① WHILE IT IS MOUNTED AGAIN');
  const alive = setInterval(() => { }, 500), C = MachineMounts, was = [C.PRESS_DEADLINE_MS, C.AGAIN_WAIT_MS, C.ACTS_WAIT_MS], own = async () => { const k = machine(); await k.push(); return k; };
  /** this machine stands still at that script → { there: it does, go } */
  const stops = (k, script) => { let go, there; const gate = new Promise((r) => { go = r; }), at = new Promise((r) => { there = r; }); k.hold = async (args) => { if (args[1] === script) { there(); await gate; } }; return { at, go }; };
  /** …at the writing of the pass, past the answer to the press */
  const goesOn = async (k) => { const s = stops(k, PP.KEEP); C.PRESS_DEADLINE_MS = 40; const press = k.again(k.rec().id); await s.at; const said = await press; C.PRESS_DEADLINE_MS = was[0]; return { said, go: s.go }; };
  const a = await own(), aRec = { ...a.rec() }; a.saves('a.txt'); a.restarts(); const on = await goesOn(a); await a.mm._healthSweep(); const swept = a.mm._pushDown.has(aRec.id); let ended = false; const first = a.end(aRec.id), second = a.end(aRec.id); first.then(() => { ended = true; });
  const meanwhile = await a.again(aRec.id), before = ended; on.go(); const e1 = await first, e2 = await second;
  ok(on.said.refused === 'push_again_goes_on' && meanwhile.refused === 'unmount_running' && !swept && !before, 'the press was answered, the act goes on: the sweep leaves that mount alone, an Unmount waits for it, and nothing is mounted again under one', { said: on.said, meanwhile, swept, before });
  ok(e1.ok && e1 === e2 && a.mm._state.mounts.length === 0 && a.passes.size === 0 && !a.up(aRec) && !fs.existsSync(aRec.place) && a.lines('uploaded').join() === 'a.txt', 'then the mount ends: nothing stays there and no pass; a second press joined the first', { e1, uploaded: a.lines('uploaded') });
  const b = await own(), bId = b.rec().id, onB = await goesOn(b); C.AGAIN_WAIT_MS = 40; const no = await b.end(bId).catch((x) => x.code); C.AGAIN_WAIT_MS = was[1]; onB.go(); await untilFact(() => !b.mm._againOf(b.rec()), 'its end'); ok(no === 'push_again_running' && b.rec().id === bId && b.up() && b.passes.size === 1, 'one that does not end in time: said, and it is mounted again', no);
  fs.writeFileSync(path.join(b.home, 'fails'), ''); b.saves('b.txt'); const onF = await goesOn(b); onF.go(); await untilFact(() => b.mm.list()[0].said, 'its words on the row'); const row = b.mm.list()[0], told = b.casts.filter((x) => x.type === 'server-notice'); fs.rmSync(path.join(b.home, 'fails'));
  ok(row.said.code === 'push_again_failed' && /no such luck/.test(row.said.params.detail) && told.length === 1 && told[0].text.includes('no such luck') && told[0].i18n.key === MW.WORDS.push_again_failed && b.rec().id === bId && b.passes.size === 1, 'it fails after the press was answered: the row says why, and a notice', { row, told });
  fs.writeFileSync(path.join(b.home, 'fails'), ''); const bRec = { ...b.rec() }, onG = await goesOn(b); C.ACTS_WAIT_MS = 40; const sides = await quiet(() => b.mm.onMachineUnpaired('h1', {})); C.ACTS_WAIT_MS = was[2]; const act = [...b.mm._pressActs.values()][0]; onG.go(); await act.catch(() => { });
  ok(b.mm._state.mounts.length === 0 && b.passes.size === 0 && !b.has(`.vibespace/push/${bRec.id}/pass`) && !b.up(bRec) && sides.length === 1 && sides[0].side === 'files-left' && sides[0].left.files === 1, 'its machine is removed meanwhile: no pass is left, here or there, and the answer says which files stay', { sides, live: [...b.passes] });
  const c = await own(); await c.push({ folder: path.join(ROOT, 'second') }); await c.push({ folder: path.join(ROOT, 'third') }); const [x, y, z] = c.mm._state.mounts.map((r) => r.id); await Promise.all([c.end(x), c.end(x), c.end(y)]); ok(J(c.mm._state.mounts.map((r) => r.id)) === J([z]) && c.passes.size === 1, 'three mounts, two of them end at once: the third keeps its record', c.mm._state.mounts.map((r) => r.id));
  const mac = machine(), mp = path.join(mac.home, 'vibespace-remote', 'shared'); tool(path.join(mac.home, 'tools'), 'uname', 'echo Darwin'); tool(path.join(mac.home, 'tools'), 'mount_webdav', 'echo tried >> "$HOME/webdav"; exit 1'); fs.writeFileSync(path.join(mac.home, 'leaves'), ''); fs.mkdirSync(path.dirname(mp), { recursive: true }); fs.writeFileSync(`${mp}.busy`, '');
  const err = () => mac.push().catch((q) => String(q.message)), stuck = await err(), tries = mac.lines('webdav').length; fs.rmSync(`${mp}.busy`); fs.rmSync(path.join(mp, '.mounted'), { force: true }); const free = await err();
  ok(/not tried/.test(stuck) && tries === 0 && mac.lines('webdav').length === 1 && !/not tried/.test(free) && mac.passes.size === 0 && !fs.existsSync(path.join(mp, '.mounted')), 'a Mac: a try that fails and leaves its program there is ended before the next one, and where it does not end there is no next one', { stuck, free, tries });
  clearInterval(alive);
}
{
  console.log('② THE SCRIPTS, UNDER EVERY SHELL HERE');
  const shells = [['sh'], ['dash'], ['bash'], ['busybox', 'sh'], ['zsh', '--emulate', 'sh']].filter(([c, ...a]) => { const r = spawnSync(c, [...a, '-c', 'echo up'], { encoding: 'utf8' }); return r.status === 0 && r.stdout === 'up\n'; }), bad = [];
  const run = ([c, ...a], script, args, home = ROOT) => { const r = spawnSync(c, [...a, '-c', script, 'sh', ...args], { encoding: 'utf8', env: { HOME: home, PATH: `${BIN}:${process.env.PATH}` } }); return { code: r.status, stdout: r.stdout, stderr: r.stderr }; };
  const live = PP.placeOf(path.join(ROOT, 'live'), 'mm-0123abcd'), prog = spawn(process.execPath, ['-e', 'setInterval(() => { }, 1000)', '--', '--cache-dir', `${live}/cache`], { stdio: 'ignore' });   // a program that runs there
  shells.forEach((sh, i) => {
    const home = path.join(ROOT, `shell-${i}`), at = PP.placeOf(home, 'mm-0123abcd'), meta = path.join(at, 'cache/vfsMeta/vsdav{abcde}'); fs.mkdirSync(path.join(meta, 'a folder'), { recursive: true }); fs.writeFileSync(path.join(at, 'pass'), 'made up\n');
    const rec = (f, dirty) => fs.writeFileSync(path.join(meta, f), `{\n\t"Size": 1,\n\t"Dirty": ${dirty}\n}\n`), files = () => PP.read(run(sh, PP.ASK, [at])); const empty = files(); rec("it's \"one\".txt", true); rec('a folder/two words', true); rec('done.txt', false); const some = files();
    const kept = PP.read(run(sh, PP.LEAVE, [path.join(home, 'mp'), at])), keptOk = fs.existsSync(meta) && !fs.existsSync(path.join(at, 'pass')); rec("it's \"one\".txt", false); rec('a folder/two words', false); const left = PP.read(run(sh, PP.LEAVE, [path.join(home, 'mp'), at])), goneOk = !fs.existsSync(at);
    const mine = path.join(home, 'my own'); fs.mkdirSync(mine); const no = run(sh, PP.LEAVE, ['/none', mine]), noOk = no.code === 4 && fs.existsSync(mine), old = path.join(home, '.cache/rclone/vfsMeta'); fs.mkdirSync(path.join(old, 'vsdav{11111}'), { recursive: true }); fs.mkdirSync(path.join(old, 'mine{22222}'));
    for (const d of ['vsdav{11111}/x', 'mine{22222}/y']) fs.writeFileSync(path.join(old, d), '{ "Dirty": true }'); const o = PP.read(run(sh, PP.OLD, ['all'], home)), fresh = PP.read(run(sh, PP.OLD, ['10'], home));
    for (const id of ['mm-0123abcd', 'mm-89abcdef']) { const d = path.join(home, '.vibespace/push', id, 'cache/vfsMeta/v'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'z'), '{ "Dirty": true }'); fs.utimesSync(path.join(d, 'z'), 1e9, 1e9); }
    const ended = PP.read(run(sh, PP.OLD, ['10', 'mm-0123abcd'], home)), half = path.join(home, '.vibespace/push/mm-0123abcd'); fs.writeFileSync(path.join(half, 'cache/vfsMeta/v/z'), '{ "Si'); const cut = PP.read(run(sh, PP.ASK, [half])), away = PP.read(run(sh, PP.ASK, [`${half}0`]));
    const runs = (at) => run(sh, `${PP.RUNS}; runs "$1"`, [at], home).stdout.trim(), bare = (at) => run(sh, `ps() { return 127; }; ${PP.RUNS}; runs "$1"`, [at], home).stdout.trim(), seen = [runs(live), bare(live), runs(half), bare(half)].join();
    const r = { ended: ended.places === 1 && ended.at === path.join(home, '.vibespace/push'), cut: !cut.sure && !away.sure, seen: seen === 'yes,yes,no,no', empty: empty.sure && empty.files === 0, some: some.sure && some.files === 2, kept: kept.sure && kept.files === 2 && !kept.gone && keptOk, left: left.gone && left.runs === 'no' && goneOk, noOk, old: o.sure && o.files === 1 && o.folder === path.join(home, '.cache/rclone/vfs'), fresh: fresh.sure && fresh.files === 0 }; if (!Object.values(r).every(Boolean)) bad.push([sh.join(' '), r, { empty, some, kept, left, no, o, fresh }]);
  });
  ok(shells.length >= 2 && bad.length === 0, `${shells.map((s) => s[0]).join(', ')}: none, two and one are counted right; a place goes only with nothing waiting in it, a folder that is no place never; of the program's own cache only what is ours is counted, of the places those of mounts that ended; a record cut short and a place that is not there are not known; a program is seen with ps and without`, bad);
  prog.kill(); const at = PP.placeOf(path.join(ROOT, 'closed'), 'mm-0123abcd'), meta = path.join(at, 'cache/vfsMeta/v'); fs.mkdirSync(meta, { recursive: true }); fs.writeFileSync(path.join(meta, 'r'), '{ "Dirty": false }'); fs.chmodSync(meta, 0); const shut = run(['sh'], PP.ASK, [at]), root = process.getuid?.() === 0; fs.chmodSync(meta, 0o700);
  ok(root ? PP.read(shut).sure : !PP.read(shut).sure && PP.read(shut).files === 0, root ? 'a folder closed to others is open to this user: nothing to see here' : 'a record that cannot be read: not known, never none', shut);
  ok([null, { code: 1, stdout: 'waits 0\n' }, { code: 0, stdout: 'waits ?\n' }, { code: 0, stdout: '' }].every((r) => !PP.read(r).sure) && PP.placeOf('/home/u', '../x') === null && ['', '/a home', '/a"b', "/a'b"].every((h) => PP.placeOf(h, 'mm-0123abcd') === null) && PP.above('/h/p/a/vfs', '/h/p/b/vfs') === '/h/p', 'no answer is not «none»; no place for a name that is no record\'s, nor where the program would cut the command in two');
}
await ends(); report();
