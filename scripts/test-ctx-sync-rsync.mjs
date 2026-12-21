#!/usr/bin/env node
// test-ctx-sync-rsync — B-3972 UNIT 3, the row's last (主开发 r14604): THE CONTEXT FOLDER NEVER BECOMES TEXT OF A FAR COMMAND.
// src/ctx-sync.js's legacy rsync pair (an ssh machine whose device link is down) put the folder (the far machine's own home plus
// .vibespace/ctx/<group id>) into a mkdir's TEXT, and handed `host:<folder>/` to rsync, whose far side is started by the far LOGIN
// SHELL: a home with a space split there. Now:
//   ① the mkdir and the probe are the one builder's commands (the folder one encoded argument, `--` before it): under sh, dash,
//     bash, zsh and BusyBox (real shells, the real built forms), a home with a space is made whole; under the fish and csh RULE
//     MODELS (said as models) each reads as ONE command with its intended words. RED: the release's text form.
//   ② a far rsync that does NOT speak the option (its own --help names neither --secluded-args nor --protect-args): a SAFE path
//     syncs as today (pushed and pulled); a path outside the safe set is REFUSED by its code word, nothing made on the far side.
//     RED: the copy without the safe-set check makes the folder there.
//   ③ a far rsync that speaks it (both rsyncs' own --help name it, read at run time): the spaced path syncs whole, its path never on
//     the far command line (-s). RED: the copy without -s puts the path on the far command line.
//   ④ an UNREAD probe: the sync does not run (its code word), nothing made, and the next sync asks again. RED: the copy that takes
//     an unread probe for «plain» runs the sync.
// THE STAND-IN MACHINE IS A CLOSED WORLD (主开发's standing rule, r14587 (1)): its runner plays ONLY the builder's own form, rsync's
// stand-in transport plays ONLY `rsync --server`, and the played command's PATH holds only the stand-ins (sh, mkdir, rsync).
// Real rsync on this machine is needed for ②'s and ③'s transfers: without it those legs are SKIPPED by name.
// Run: node scripts/test-ctx-sync-rsync.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const RC = require(path.join(REPO, 'src/remote-command.js'));
const CS_REL = 'src/ctx-sync.js', CS_SRC = fs.readFileSync(path.join(REPO, CS_REL), 'utf8');
const CS = require(path.join(REPO, CS_REL));
const ROOT = scratch('ctx-sync-rsync');
const MC = mutantCopies('ctx-sync-rsync', REPO);
const whereIs = (p) => String(cp.spawnSync('sh', ['-c', `command -v ${p}`], { encoding: 'utf8' }).stdout || '').trim();
const REAL_RSYNC = whereIs('rsync'), REAL_MKDIR = whereIs('mkdir'), REAL_SH = whereIs('sh');
const MKDIR_SCRIPT = `${RC.decodeArg('d', 1)}; mkdir -p -- "$d"`;   // the product's own (its text pinned below)
let seq = 0;
// ── THE CLOSED-WORLD MACHINE: its bin holds sh, mkdir and an rsync stand-in (speaking the option or not); its runner plays only the
// builder's form; rsync's transport plays only `rsync --server` — each records what it was handed
const machineOf = (speaks) => {
  const d = path.join(ROOT, `m-${++seq}`), bin = path.join(d, 'bin'), home = path.join(d, 'home dir'), log = path.join(d, 'far.log');
  fs.mkdirSync(bin, { recursive: true }); fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(log, '');
  fs.symlinkSync(REAL_SH, path.join(bin, 'sh')); fs.symlinkSync(REAL_MKDIR, path.join(bin, 'mkdir'));
  fs.writeFileSync(path.join(bin, 'rsync'), `#!${process.execPath}
// the far rsync: ${speaks ? 'the real one (its own --help, whatever it names)' : 'its --help names NEITHER option'}; as a server, the real one
const { spawnSync } = require('child_process'), a = process.argv.slice(2);
require('fs').appendFileSync(${JSON.stringify(log)}, 'rsync ' + a.join(' ') + '\\n');
if (a[0] === '--help' && ${speaks ? 'false' : 'true'}) { process.stdout.write('rsync stand-in: usage: rsync [OPTION]... SRC DEST\\n -a, --archive\\n'); process.exit(0); }
const r = spawnSync(${JSON.stringify(REAL_RSYNC || 'rsync')}, a, { stdio: 'inherit' }); process.exit(r.status == null ? 1 : r.status);
`, { mode: 0o755 });
  // rsync's -e transport: joins its words as ssh does (the far LOGIN SHELL then reads that line), plays only rsync --server
  const transport = path.join(d, 'far-transport');
  fs.writeFileSync(transport, `#!${process.execPath}
const { spawnSync } = require('child_process'), a = process.argv.slice(2), at = a.indexOf('rsync'), line = at < 0 ? a.join(' ') : a.slice(at).join(' ');
require('fs').appendFileSync(${JSON.stringify(log)}, 'transport ' + line + '\\n');
if (!/^rsync --server /.test(line)) { process.stderr.write('the stand-in machine plays only rsync --server\\n'); process.exit(1); }
const r = spawnSync('/bin/sh', ['-c', line], { stdio: 'inherit', env: { PATH: ${JSON.stringify(bin)}, HOME: ${JSON.stringify(home)} }, cwd: ${JSON.stringify(home)} });
process.exit(r.status == null ? 1 : r.status);
`, { mode: 0o755 });
  const runs = [];
  const hosts = {
    _ssh: async (h, cmd) => {
      runs.push(cmd);
      if (h.unread && cmd.includes('VS-RSYNC-')) throw new Error('ssh: connect to host timed out (a planted unread probe)');
      if (!RC.isBuilt(cmd)) throw new Error('the stand-in machine plays only the builder\'s own form');
      const r = cp.spawnSync('/bin/sh', ['-c', cmd], { encoding: 'utf8', env: { PATH: bin, HOME: home }, cwd: home, timeout: 15000 });
      if (r.status !== 0) throw new Error(String(r.stderr || 'exit ' + r.status));
      return r.stdout;
    },
    sshCmd: () => transport, dest: () => 'farhost', sshEnv: () => ({ PATH: process.env.PATH || '/usr/bin:/bin', HOME: process.env.HOME || '/tmp' }),
  };
  return { d, bin, home, log, hosts, runs, far: () => fs.readFileSync(log, 'utf8') };
};
const groupWith = (name) => { const dir = path.join(ROOT, `g-${++seq}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), `context of ${name}\n`); return { id: `grp${seq}`, contextDir: dir }; };
const tryRun = async (Mod, m, host, group, remoteDir) => { try { await Mod.syncGroupCtxOverRsync({ hosts: m.hosts, host, group, remoteDir }); return null; } catch (e) { return e; } };

try {
  console.log('① the mkdir and the probe: the one builder\'s commands — a home with a space made whole under every shell; the fish and csh models read ONE command');
  {
    ok(CS_SRC.includes("await hosts._ssh(host, RC.remoteCommand(`${RC.decodeArg('d', 1)}; mkdir -p -- \"$d\"`, [remoteDir]));") && RC.scriptFault(CS.FAR_RSYNC_PROBE) === null && RC.scriptFault(MKDIR_SCRIPT) === null,
      'the product builds its mkdir (the folder its one encoded argument, `--` before it) and its probe through the one builder; both inside the builder\'s alphabet');
    const shells = [['sh'], ['dash'], ['bash'], ['busybox', 'sh'], ['zsh']].filter(([b]) => whereIs(b)), made = [];
    for (const [bin, ...pre] of shells) {
      const home = path.join(ROOT, `h-${++seq} with space`), dir = path.join(home, '.vibespace', 'ctx', 'grp-a');
      fs.mkdirSync(home, { recursive: true });
      const r = cp.spawnSync(whereIs(bin), [...pre, '-c', RC.remoteCommand(MKDIR_SCRIPT, [dir])], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: home } });
      const p = cp.spawnSync(whereIs(bin), [...pre, '-c', RC.remoteCommand(CS.FAR_RSYNC_PROBE)], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: home } });
      made.push({ shell: [bin, ...pre].join(' '), ok: r.status === 0 && fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory() === true && /^VS-RSYNC-(SECLUDED|PLAIN|NONE)\n$/.test(String(p.stdout)) });
    }
    // RED: the release's text form — the folder inside the command's text, read by the login shell (a dollar-paren in a far home)
    const markHome = path.join(ROOT, `h-${++seq}$(touch MARKED)`), relDir = path.join(markHome, '.vibespace', 'ctx', 'grp-b');
    const rr = cp.spawnSync(REAL_SH, ['-c', `mkdir -p "${relDir}"`], { encoding: 'utf8', cwd: ROOT });
    const marked = fs.existsSync(path.join(ROOT, 'MARKED'));
    ok(made.length > 0 && made[0].shell === 'sh' && made.every((x) => x.ok) && rr.status === 0 && marked,
      `under ${made.map((x) => x.shell).join(', ')}: the built mkdir makes a spaced home's folder whole and the built probe answers its one word — RED (the release's text form): a far home holding a dollar-paren RAN it (the mark made)`, made);
    // the fish and csh RULE MODELS read these two built forms in test-remote-command ④ (the models live there)
  }
  if (!REAL_RSYNC) console.log('  ⊘ SKIP ②–④ the transfers: no rsync on this machine (the text facts above stand for it)');
  else {
    console.log('② a far rsync that does NOT speak the option: a safe path as today; a path outside the safe set refused, nothing made there');
    {
      const m = machineOf(false), g = groupWith('notes.md');
      const safeHome = path.join(m.d, 'plainhome'); fs.mkdirSync(safeHome, { recursive: true });
      const safeDir = path.join(safeHome, '.vibespace', 'ctx', g.id);
      if (!CS.SAFE_PATH.test(safeDir)) console.log('  ⊘ SKIP ②\'s safe path: this machine\'s scratch root holds a character outside the safe set');
      const e1 = CS.SAFE_PATH.test(safeDir) ? await tryRun(CS, m, { id: 'mplain1' }, g, safeDir) : null;
      const rootSafe = CS.SAFE_PATH.test(safeDir), pushed = !rootSafe || fs.existsSync(path.join(safeDir, 'notes.md'));
      if (rootSafe) fs.writeFileSync(path.join(safeDir, 'far-made.md'), 'written on that machine\n');
      const e1b = rootSafe ? await tryRun(CS, m, { id: 'mplain1' }, g, safeDir) : null;
      const pulled = !rootSafe || fs.existsSync(path.join(g.contextDir, 'far-made.md'));
      const unsafeDir = path.join(m.home, '.vibespace', 'ctx', g.id);   // «home dir»: a space
      const e2 = await tryRun(CS, m, { id: 'mplain1' }, g, unsafeDir);
      ok(e1 === null && e1b === null && pushed && pulled && !!e2 && e2.code === 'ctx_sync_path_refused' && !fs.existsSync(unsafeDir) && !e2.message.includes(m.home) && /VS-RSYNC-/.test(m.runs.join(' ')),
        'a far rsync whose --help names neither option: a SAFE path pushed and pulled as today; a path with a space REFUSED by its code word (ctx_sync_path_refused), nothing made on that machine, the path in no word', { e1: e1 && e1.message, e1b: e1b && e1b.message, e2: e2 && { code: e2.code, message: e2.message } });
      // RED: the copy without the safe-set check — the folder is made there, the transfer handed to the far login shell
      const NOCHECK = require(MC.write(CS_REL, anchored(CS_SRC, "  if (road !== 'secluded' && !SAFE_PATH.test(String(remoteDir))) throw refused(", "  if (false) throw refused(", 'the safe-set check cut'), 'no-safe-check'));
      const m2 = machineOf(false), g2 = groupWith('notes.md'), un2 = path.join(m2.home, '.vibespace', 'ctx', g2.id);
      await tryRun(NOCHECK, m2, { id: 'mplain2' }, g2, un2);
      ok(fs.existsSync(un2), 'RED (the copy without the safe-set check): the spaced folder IS made on that machine and the transfer handed on', { far: m2.far().slice(0, 600) });
    }
    console.log('③ a far rsync that speaks it: the spaced path synced whole, never on the far command line');
    {
      const localSpeaks = /--secluded-args|--protect-args/.test(String(cp.spawnSync(REAL_RSYNC, ['--help'], { encoding: 'utf8' }).stdout || ''));
      if (!localSpeaks) console.log('  ⊘ SKIP ③: this machine\'s own rsync --help names neither option (the sync then takes the plain road, ② above)');
      else {
        const m = machineOf(true), g = groupWith('notes.md'), dir = path.join(m.home, '.vibespace', 'ctx', g.id);
        const e = await tryRun(CS, m, { id: 'msecl1' }, g, dir);
        const lines = m.far().split('\n').filter((l) => l.startsWith('transport '));
        ok(e === null && fs.existsSync(path.join(dir, 'notes.md')) && lines.length === 2 && !lines.some((l) => l.includes(g.id)),
          'both rsyncs name the option: the folder under a home with a space synced whole (-s), the path on neither far command line', { e: e && e.message, lines });
        const NOS = require(MC.write(CS_REL, anchored(CS_SRC, "...(road === 'secluded' ? ['-s'] : []), ", '', 'the -s option cut'), 'no-secluded'));
        const m2 = machineOf(true), g2 = groupWith('notes.md'), dir2 = path.join(m2.home, '.vibespace', 'ctx', g2.id);
        await tryRun(NOS, m2, { id: 'msecl2' }, g2, dir2);
        ok(m2.far().split('\n').some((l) => l.startsWith('transport ') && l.includes(g2.id)), 'RED (the copy without -s): the path rides the far command line (its folder\'s own name on it), for the far login shell to read', { far: m2.far().slice(0, 600) });
      }
    }
    console.log('④ an unread probe: no sync, its code word, nothing made — and asked again at the next sync');
    {
      const m = machineOf(false), g = groupWith('notes.md'), dir = path.join(m.d, 'plain2', '.vibespace', 'ctx', g.id), host = { id: 'munread1', unread: true };
      const e1 = await tryRun(CS, m, host, g, dir), e2 = await tryRun(CS, m, host, g, dir);
      const probes = m.runs.filter((c) => c.includes('VS-RSYNC-')).length;
      ok(!!e1 && e1.code === 'ctx_sync_probe_unread' && !!e2 && e2.code === 'ctx_sync_probe_unread' && probes === 2 && !fs.existsSync(dir),
        'a probe that could not be read: the sync does not run (ctx_sync_probe_unread), nothing made there, and the next sync asks again (never kept as «speaks» or «does not»)', { e1: e1 && e1.message, probes });
      const TAKEN = require(MC.write(CS_REL, anchored(CS_SRC, "    if (!m) throw refused('ctx_sync_probe_unread', \"that machine's rsync could not be asked what it speaks\");\n    far = m[1].toLowerCase();", "    far = m ? m[1].toLowerCase() : 'plain';", 'an unread probe taken for plain'), 'unread-as-plain'));
      const m2 = machineOf(false), g2 = groupWith('notes.md'), dir2 = path.join(m2.d, 'plain3', '.vibespace', 'ctx', g2.id);
      await tryRun(TAKEN, m2, { id: 'munread2', unread: true }, g2, dir2);
      ok(fs.existsSync(dir2), 'RED (the copy that takes an unread probe for «plain»): the sync RUNS on an unread probe (the folder made there)');
    }
  }
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
