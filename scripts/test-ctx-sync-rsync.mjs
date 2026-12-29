#!/usr/bin/env node
// test-ctx-sync-rsync — B-3972 UNIT 3, the row's last (主开发 r14604 / r14613, round 365): THE CONTEXT FOLDER NEVER BECOMES TEXT
// OF A FAR COMMAND. src/ctx-sync.js's legacy rsync pair (an ssh machine whose device link is down) put the folder (the far machine's
// own home plus .vibespace/ctx/<group id>) into a mkdir's TEXT and handed `host:<folder>/` to rsync, whose far side the far LOGIN
// SHELL starts. EVERY SCENE IS FORMED BY CONSTRUCTION, both rsyncs STAND-INS (no claim rests on this machine's rsync or its version):
//   · THE HUB's rsync stand-in: its --help names the option or not (or answers nothing: unread); a transfer sends the far command line
//     as an rsync without the option sends it (the folder ON the line) or, with -s, the folder on the far server's input, then copies
//     by the folder the far side REPORTS it received;
//   · THE FAR MACHINE, A CLOSED WORLD (主开发's standing rule, r14587 (1)): its runner plays ONLY the builder's own form, its rsync
//     transport plays ONLY `rsync --server`, the played PATH holds only sh, mkdir and its rsync stand-in (speaking, plain, or none);
//     its transport and its rsync are sh scripts of builtins (a node start each cost the suite seconds under load).
//   ⓪ the scratch root inside the safe set, or NOT FORMED by name (a red, never a passing skip)
//   ① the built mkdir and probe under sh, dash, bash, BusyBox and zsh with a spaced home, on the stand-in machine's own PATH;
//     RED: the release's text form (a far home holding a dollar-paren RAN it)
//   ② the plain road (the far rsync does not speak the option): one folder of each class of the safe set synced as today; one of each
//     refused class refused by its code word, nothing made there; RED: the copy without the safe-set check
//   ③ the secluded road (both speak it): a spaced folder synced whole, the folder never on the far command line; «*» «?» «[» refused
//     (the far rsync would read them as a pattern); RED: the copy without -s
//   ④ an unread far probe (a closed cause word, never ssh's own words) and an unread hub probe: no sync, nothing made, asked again;
//     RED: the copy that takes an unread far probe for «plain»
//   ⑤ the far speaks it, the hub does not: the plain road   ⑥ the far has NO rsync: the transfer's failure says its exit status
//     (never the command line), and the kept answer is dropped (the next sync asks again)   ⑦ a READ answer KEPT: three syncs, one
//     probe; RED: a copy that never keeps
//   ⑧ a far side that refuses the mkdir: ctx_sync_mkdir_failed and a closed cause word, nothing of ssh's text (its address, the
//     command line, the folder); RED: the copy that passes ssh's message through
//   ⑨ a transfer that failed says its KIND by a closed word (row B-907c): a full disk, a denied folder, a read-only disk, a sign-in that ssh
//     refused, else rsync's exit status; RED: the copy that reads no number of rsync's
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
const REAL_MKDIR = whereIs('mkdir'), REAL_SH = whereIs('sh'), REAL_ENV = whereIs('env');
const shq = (s) => "'" + String(s).split("'").join("'\\''") + "'";
const MKDIR_SCRIPT = `${RC.decodeArg('d', 1)}; mkdir -p -- "$d"`;
let seq = 0;
const node = `#!${process.execPath}`;
// the copy both stand-ins agree on: top-level regular files, newer-wins (rsync's --update), «.vibespace» excluded
const COPY = `const fs = require('fs'), path = require('path');
const copyNewer = (from, to) => { for (const n of fs.readdirSync(from)) { if (n === '.vibespace') continue; const a = path.join(from, n), b = path.join(to, n); const sa = fs.statSync(a); if (!sa.isFile()) continue; const sb = fs.statSync(b, { throwIfNoEntry: false }); if (!sb || sa.mtimeMs > sb.mtimeMs) fs.copyFileSync(a, b); } };`;
// ── THE FAR MACHINE (a closed world): sh, mkdir and its rsync stand-in ('speaks' | 'plain' | 'none') ──
const machineOf = (far) => {
  const d = path.join(ROOT, `m-${++seq}`), bin = path.join(d, 'bin'), home = path.join(d, 'home'), log = path.join(d, 'far.log');
  fs.mkdirSync(bin, { recursive: true }); fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(log, '');
  fs.symlinkSync(REAL_SH, path.join(bin, 'sh')); fs.symlinkSync(REAL_MKDIR, path.join(bin, 'mkdir'));
  // both far stand-ins are sh scripts of builtins only (printf, read, case, shift, test): a node start each would cost a fast suite
  // seconds under load (fc7f6ecf0's gate); the played PATH stays sh, mkdir and this rsync
  if (far !== 'none') fs.writeFileSync(path.join(bin, 'rsync'), `#!/bin/sh
# the far rsync: --help ${far === 'speaks' ? 'names --secluded-args' : 'names neither option'}; as a server, it REPORTS the folder it received:
# «WORDS <n>» and its words after «.», one a line; or with -s «INPUT» and its input's line
printf 'far-rsync %s\\n' "$*" >> ${shq(log)}
case $1 in
  --help) printf '%s\\n' 'rsync stand-in: usage: rsync [OPTION]... SRC DEST' ' -a, --archive'${far === 'speaks' ? " ' -s, --secluded-args          use the protocol to safely send the args'" : ''}; exit 0 ;;
  --server) ;;
  *) exit 1 ;;
esac
s=
for w in "$@"; do if [ "$w" = -s ]; then s=1; fi; done
if [ -n "$s" ]; then IFS= read -r line; printf 'INPUT\\n%s\\n' "$line"; exit 0; fi
while [ "$#" -gt 0 ] && [ "$1" != . ]; do shift; done
if [ "$#" -gt 0 ]; then shift; fi
printf 'WORDS %s\\n' "$#"
for w in "$@"; do printf '%s\\n' "$w"; done
`, { mode: 0o755 });
  // rsync's -e transport: joins its words as ssh does (the far LOGIN SHELL then reads that line), plays only rsync --server
  const transport = path.join(d, 'far-transport');
  fs.writeFileSync(transport, `#!/bin/sh
shift
line="$*"
printf 'transport %s\\n' "$line" >> ${shq(log)}
case $line in
  'rsync --server '*) ;;
  *) echo 'the stand-in machine plays only rsync --server' >&2; exit 1 ;;
esac
cd ${shq(home)} || exit 1
exec ${shq(REAL_ENV)} -i PATH=${shq(bin)} HOME=${shq(home)} /bin/sh -c "$line"
`, { mode: 0o755 });
  return { d, bin, home, log, transport, far: () => fs.readFileSync(log, 'utf8') };
};
// ── THE HUB's rsync stand-in ('speaks' | 'plain' | 'unread'), on the PATH the product's ONE rsync start gets (hosts.sshEnv()) ──
const hubOf = (kind) => {
  const d = path.join(ROOT, `hub-${++seq}`), log = path.join(d, 'hub.log');
  fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(log, '');
  fs.writeFileSync(path.join(d, 'rsync'), `${node}
// the hub's rsync: --help ${kind === 'speaks' ? 'names --secluded-args' : kind === 'plain' ? 'names neither option' : 'answers nothing (unread)'}; a transfer:
// the far command line as an rsync without the option sends it (the folder ON it) or, with -s, the folder on the far input; then the copy
const { spawnSync } = require('child_process'), a = process.argv.slice(2);
${COPY}
fs.appendFileSync(${JSON.stringify(log)}, 'hub-rsync ' + JSON.stringify(a) + '\\n');
if (a[0] === '--help') { ${kind === 'unread' ? 'process.exit(1);' : `process.stdout.write('rsync stand-in: usage\\n -a, --archive\\n${kind === 'speaks' ? ' -s, --secluded-args\\n' : ''}'); process.exit(0);`} }
const s = a.includes('-s'), e = a[a.indexOf('-e') + 1], src = a[a.length - 2], dst = a[a.length - 1], push = dst.startsWith('farhost:');
const farPath = (push ? dst : src).slice('farhost:'.length).replace(/\\/$/, ''), here = (push ? src : dst).replace(/\\/$/, '');
const r = spawnSync(e, ['farhost', ...(s ? ['rsync', '--server', '-s', '.'] : ['rsync', '--server', '.', farPath])], { input: s ? farPath + '\\n' : '', encoding: 'utf8' });
if (r.status !== 0) { process.stderr.write(String(r.stderr || '')); process.exit(r.status == null ? 12 : r.status); }
const out = String(r.stdout).split('\\n'), i = out.findIndex((l) => l === 'INPUT' || /^WORDS \\d+$/.test(l));
const n = i < 0 ? -1 : out[i] === 'INPUT' ? 1 : Number(out[i].slice(6)), received = n === 1 && out[i + 1] ? out[i + 1] : null;
if (received == null) { process.stderr.write('rsync stand-in: the far side received the folder as ' + n + ' words\\n'); process.exit(23); }
try { if (push) copyNewer(here, received); else copyNewer(received, here); } catch (x) { process.stderr.write('rsync stand-in: ' + x.code + '\\n'); process.exit(23); }
`, { mode: 0o755 });
  return { d, log, hub: () => fs.readFileSync(log, 'utf8') };
};
const hostsOf = (m, h) => {
  const runs = [];
  return { runs, hosts: {
    _ssh: async (host, cmd) => {
      runs.push(cmd);
      if (host.unread && cmd.includes('VS-RSYNC-')) throw new Error('ssh: connect to host 192.0.2.7 port 22: Connection timed out');   // a planted unread probe, its words naming an address
      if (host.mkdirRefused && cmd.includes('mkdir -p --')) throw new Error(`Command failed: ssh u@192.0.2.7 -- ${cmd}\nmkdir: cannot create directory: Permission denied`);   // a far side that refuses the mkdir, ssh's words holding the address and the command line
      if (!RC.isBuilt(cmd)) throw new Error('the stand-in machine plays only the builder\'s own form');
      const r = cp.spawnSync('/bin/sh', ['-c', cmd], { encoding: 'utf8', env: { PATH: m.bin, HOME: m.home }, cwd: m.home, timeout: 15000 });
      if (r.status !== 0) throw new Error(String(r.stderr || 'exit ' + r.status));
      return r.stdout;
    },
    sshCmd: () => m.transport, dest: () => 'farhost', sshEnv: () => ({ PATH: `${h.d}:${process.env.PATH || '/usr/bin:/bin'}`, HOME: process.env.HOME || '/tmp' }),
  } };
};
const groupWith = (name) => { const dir = path.join(ROOT, `g-${++seq}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), `context of ${name}\n`); return { id: `grp${seq}`, contextDir: dir }; };
const tryRun = async (Mod, hs, host, group, remoteDir) => { try { await Mod.syncGroupCtxOverRsync({ hosts: hs, host, group, remoteDir }); return null; } catch (e) { return e; } };
const probesOf = (runs) => runs.filter((c) => c.includes('VS-RSYNC-')).length;
// the hub's own answer is kept a module's life (once a hub life): a scene with ANOTHER hub rsync takes a FRESH copy of the module (unpatched)
const fresh = (tag) => require(MC.write(CS_REL, CS_SRC, tag, { same: true }));

try {
  console.log('⓪ the scratch root inside the plain road\'s safe set');
  const rootSafe = CS.SAFE_PATH.test(ROOT);
  if (!rootSafe) ok(false, `NOT FORMED: this machine's scratch root holds a character outside the safe set — the plain road's scenes cannot form (${JSON.stringify(ROOT).slice(0, 80)})`);
  else ok(true, 'the scratch root is inside the safe set: the plain road\'s scenes form');

  console.log('① the mkdir and the probe: the one builder\'s commands — a spaced home made whole under every shell, on the stand-in machine\'s own PATH');
  {
    ok(CS_SRC.includes("await hosts._ssh(host, RC.remoteCommand(`${RC.decodeArg('d', 1)}; mkdir -p -- \"$d\"`, [remoteDir])); }") && RC.scriptFault(CS.FAR_RSYNC_PROBE) === null && RC.scriptFault(MKDIR_SCRIPT) === null,
      'the product builds its mkdir (the folder its one encoded argument, `--` before it) and its probe through the one builder; both inside the builder\'s alphabet');
    const m = machineOf('speaks'), shells = [['sh'], ['dash'], ['bash'], ['busybox', 'sh'], ['zsh']].filter(([b]) => whereIs(b)), made = [];
    for (const [bin, ...pre] of shells) {
      const home = path.join(m.d, `h-${++seq} with space`), dir = path.join(home, '.vibespace', 'ctx', 'grp-a');
      fs.mkdirSync(home, { recursive: true });
      const env = { PATH: m.bin, HOME: home };
      const r = cp.spawnSync(whereIs(bin), [...pre, '-c', RC.remoteCommand(MKDIR_SCRIPT, [dir])], { encoding: 'utf8', env });
      const p = cp.spawnSync(whereIs(bin), [...pre, '-c', RC.remoteCommand(CS.FAR_RSYNC_PROBE)], { encoding: 'utf8', env });
      made.push({ shell: [bin, ...pre].join(' '), ok: r.status === 0 && fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory() === true && String(p.stdout) === 'VS-RSYNC-SECLUDED\n', out: String(p.stdout).trim() });
    }
    const markHome = path.join(ROOT, `h-${++seq}$(touch MARKED)`), relDir = path.join(markHome, '.vibespace', 'ctx', 'grp-b');
    const rr = cp.spawnSync(REAL_SH, ['-c', `mkdir -p "${relDir}"`], { encoding: 'utf8', cwd: ROOT });
    ok(made.length > 0 && made[0].shell === 'sh' && made.every((x) => x.ok) && rr.status === 0 && fs.existsSync(path.join(ROOT, 'MARKED')),
      `under ${made.map((x) => x.shell).join(', ')}: the built mkdir makes a spaced home's folder whole and the built probe answers the stand-in's word (its PATH the machine's own) — RED (the release's text form): a far home holding a dollar-paren RAN it`, made);
    // the fish and csh RULE MODELS read these two built forms in test-remote-command ④ (the models live there)
  }

  console.log('② the plain road (the far rsync does not speak the option): one folder of each safe class as today; one of each refused class refused, nothing made');
  {
    const m = machineOf('plain'), h = hubOf('speaks'), { hosts, runs } = hostsOf(m, h), host = { id: 'mplain' };
    const SAFE_CLASSES = [['a letter', 'A'], ['a digit', '9'], ['a dot', '.'], ['an underscore', '_'], ['a dash', '-'], ['a plus', '+'], ['an at sign', '@'], ['a comma', ','], ['an equals sign', '=']];
    const safe = [];
    for (const [what, c] of SAFE_CLASSES) {
      const g = groupWith('notes.md'), dir = path.join(m.home, `h${c}x`, '.vibespace', 'ctx', g.id);
      const e = rootSafe ? await tryRun(CS, hosts, host, g, dir) : new Error('not formed');
      safe.push({ what, ok: e === null && fs.existsSync(path.join(dir, 'notes.md')), e: e && e.message });
    }
    const told = rootSafe ? await CS.syncGroupCtxOverRsync({ hosts, host, group: groupWith('notes.md'), remoteDir: path.join(m.home, 'told', '.vibespace', 'ctx', 'grp-told') }) : null;
    ok(!!told && JSON.stringify(told) === '{"via":"rsync","left":[]}', 'this road names no file as left alone, so what the device link\'s last pass said goes from the group\'s row; of the versions kept beside a file it says nothing', told);
    const runsOf = h.hub().split('\n').filter((l) => l.includes('"--update"')).slice(-2), KEPT = require('../src/kept-beside.js').PATTERN;
    ok(!rootSafe || (runsOf.length === 2 && runsOf.every((l) => l.includes(JSON.stringify(['--exclude', '.vibespace', '--exclude', KEPT]).slice(1, -1)))), 'both runs leave the versions kept beside a file alone: one that a person deletes does not come back by this road', runsOf);
    const g1 = groupWith('notes.md'), d1 = path.join(m.home, 'pull', '.vibespace', 'ctx', g1.id);
    const e1 = rootSafe ? await tryRun(CS, hosts, host, g1, d1) : new Error('not formed');
    if (e1 === null) fs.writeFileSync(path.join(d1, 'far-made.md'), 'written on that machine\n');
    const e1b = rootSafe ? await tryRun(CS, hosts, host, g1, d1) : new Error('not formed');
    const REFUSED_CLASSES = [['white space', ' '], ['a quote', "'"], ['a backslash', '\\'], ['a dollar sign', '$'], ['a glob', '*'], ['a tilde', '~'], ['a bang', '!'], ['a hash', '#'], ['a caret', '^'], ['a colon', ':'], ['a percent sign', '%'], ['a letter outside ASCII', 'é'], ['a control character', '\u0001']];
    const refusedOk = [];
    for (const [what, c] of REFUSED_CLASSES) {
      const g = groupWith('notes.md'), dir = path.join(m.home, `h${c}x`, '.vibespace', 'ctx', g.id), before = runs.length;
      const e = await tryRun(CS, hosts, host, g, dir);
      refusedOk.push({ what, ok: !!e && e.code === 'ctx_sync_path_refused' && !fs.existsSync(dir) && runs.length === before && !e.message.includes(m.home) });
    }
    ok(rootSafe && safe.every((x) => x.ok) && e1 === null && e1b === null && fs.existsSync(path.join(g1.contextDir, 'far-made.md')) && refusedOk.every((x) => x.ok) && !/"-s"/.test(h.hub()) && probesOf(runs) === 1,
      `the plain road: a folder of each safe class (${SAFE_CLASSES.map((x) => x[0]).join(', ')}) pushed and pulled as today, no -s; each refused class (${REFUSED_CLASSES.map((x) => x[0]).join(', ')}) refused by its code word, nothing asked of that machine and nothing made, the path in no word; one probe for the machine`, { safe: safe.filter((x) => !x.ok), refused: refusedOk.filter((x) => !x.ok) });
    const NOCHECK = require(MC.write(CS_REL, anchored(CS_SRC, "  if (road === 'secluded' ? PATTERN_CHARS.test(dir) : !SAFE_PATH.test(dir)) throw refused(", "  if (false) throw refused(", 'the closed checks cut'), 'no-safe-check'));
    const m2 = machineOf('plain'), h2 = hubOf('speaks'), x2 = hostsOf(m2, h2), g2 = groupWith('notes.md'), un2 = path.join(m2.home, 'a b', '.vibespace', 'ctx', g2.id);
    const e2 = await tryRun(NOCHECK, x2.hosts, { id: 'mplain2' }, g2, un2);
    ok(fs.existsSync(un2) && !!e2 && /2 words/.test(e2.message), 'RED (the copy without the safe-set check): the spaced folder IS made on that machine and the far side receives it SPLIT (two words)', { e2: e2 && e2.message });
  }

  console.log('③ the secluded road (both rsyncs speak it): a spaced folder synced whole, never on the far command line; a pattern character refused');
  {
    const m = machineOf('speaks'), h = hubOf('speaks'), { hosts, runs } = hostsOf(m, h), host = { id: 'msecl' }, CS3 = fresh('hub-speaks');
    const g = groupWith('notes.md'), dir = path.join(m.home, "a b'c", '.vibespace', 'ctx', g.id);
    const e = await tryRun(CS3, hosts, host, g, dir);
    const lines = m.far().split('\n').filter((l) => l.startsWith('transport '));
    const pats = [];
    for (const c of ['*', '?', '[']) { const gg = groupWith('notes.md'), dd = path.join(m.home, `p${c}q`, '.vibespace', 'ctx', gg.id), before = runs.length; const ee = await tryRun(CS3, hosts, host, gg, dd); pats.push(!!ee && ee.code === 'ctx_sync_path_refused' && !fs.existsSync(dd) && runs.length === before); }
    ok(e === null && fs.existsSync(path.join(dir, 'notes.md')) && lines.length === 2 && !lines.some((l) => l.includes(g.id)) && /"-s"/.test(h.hub()) && pats.every(Boolean),
      'both rsyncs name the option: a folder with a space and a quote synced whole (-s), the folder on neither far command line; «*» «?» «[» refused by the code word (the far rsync would read them as a pattern), nothing made', { e: e && e.message, lines, pats });
    const NOS = require(MC.write(CS_REL, anchored(CS_SRC, "...(road === 'secluded' ? ['-s'] : []), ", '', 'the -s option cut'), 'no-secluded'));
    const m2 = machineOf('speaks'), h2 = hubOf('speaks'), x2 = hostsOf(m2, h2), g2 = groupWith('notes.md'), d2 = path.join(m2.home, 'a b', '.vibespace', 'ctx', g2.id);
    const e2 = await tryRun(NOS, x2.hosts, { id: 'msecl2' }, g2, d2);
    ok(m2.far().split('\n').some((l) => l.startsWith('transport ') && l.includes(g2.id)) && !!e2, 'RED (the copy without -s): the folder rides the far command line, read and split by the far login shell', { e2: e2 && e2.message });
  }

  console.log('④ unread probes: no sync, a closed cause word, nothing made — and asked again');
  {
    const m = machineOf('plain'), h = hubOf('speaks'), { hosts, runs } = hostsOf(m, h), host = { id: 'munread', unread: true };
    const g = groupWith('notes.md'), dir = path.join(m.home, 'u1', '.vibespace', 'ctx', g.id);
    const e1 = await tryRun(CS, hosts, host, g, dir), e2 = await tryRun(CS, hosts, host, g, dir);
    const mh = machineOf('speaks'), hh = hubOf('unread'), xh = hostsOf(mh, hh), gh = groupWith('notes.md'), dh = path.join(mh.home, 'u2', '.vibespace', 'ctx', gh.id);
    const eh = await tryRun(fresh('hub-unread'), xh.hosts, { id: 'mhubunread' }, gh, dh);
    ok(!!e1 && e1.code === 'ctx_sync_probe_unread' && /\(timed out\)/.test(e1.message) && !e1.message.includes('192.0.2.7') && !!e2 && e2.code === 'ctx_sync_probe_unread' && probesOf(runs) === 2 && !fs.existsSync(dir)
      && !!eh && eh.code === 'ctx_sync_probe_unread' && /this hub's rsync/.test(eh.message) && !fs.existsSync(dh),
      'a far probe that could not be read: no sync (ctx_sync_probe_unread), its cause a closed word «timed out» (never ssh\'s own words, which named an address), nothing made, asked again next time; the hub\'s own rsync unread (where the far one speaks it): no sync either', { e1: e1 && e1.message, eh: eh && eh.message });
    const TAKEN = require(MC.write(CS_REL, anchored(CS_SRC, "    if (!m) throw refused('ctx_sync_probe_unread', `that machine's rsync could not be asked what it speaks (${cause})`, cause);\n    far = m[1].toLowerCase();", "    far = m ? m[1].toLowerCase() : 'plain';", 'an unread probe taken for plain'), 'unread-as-plain'));
    const m2 = machineOf('plain'), h2 = hubOf('speaks'), x2 = hostsOf(m2, h2), g2 = groupWith('notes.md'), d2 = path.join(m2.home, 'u3', '.vibespace', 'ctx', g2.id);
    await tryRun(TAKEN, x2.hosts, { id: 'munread2', unread: true }, g2, d2);
    ok(fs.existsSync(d2), 'RED (the copy that takes an unread probe for «plain»): the sync RUNS on an unread probe (the folder made there)');
  }

  console.log('⑤ the far rsync speaks it, the hub\'s does not: the plain road');
  {
    const m = machineOf('speaks'), h = hubOf('plain'), { hosts } = hostsOf(m, h), host = { id: 'mfaronly' }, CS5 = fresh('hub-plain');
    const g = groupWith('notes.md'), safe = path.join(m.home, 's1', '.vibespace', 'ctx', g.id), g2 = groupWith('notes.md'), spaced = path.join(m.home, 's 2', '.vibespace', 'ctx', g2.id);
    const e1 = rootSafe ? await tryRun(CS5, hosts, host, g, safe) : new Error('not formed'), e2 = await tryRun(CS5, hosts, host, g2, spaced);
    ok(rootSafe && e1 === null && fs.existsSync(path.join(safe, 'notes.md')) && !/"-s"/.test(h.hub()) && /"--help"/.test(h.hub()) && !!e2 && e2.code === 'ctx_sync_path_refused' && !fs.existsSync(spaced),
      'the far rsync names the option, the hub\'s does not (asked once): the plain road — a safe folder synced without -s, a spaced one refused', { e1: e1 && e1.message, e2: e2 && e2.message });
  }

  console.log('⑥ the far machine has NO rsync: the transfer fails by its exit status, never its command line; the kept answer dropped');
  {
    const m = machineOf('none'), h = hubOf('speaks'), { hosts, runs } = hostsOf(m, h), host = { id: 'mnone' };
    const g = groupWith('notes.md'), dir = path.join(m.home, 'n1', '.vibespace', 'ctx', g.id);
    const e1 = rootSafe ? await tryRun(CS, hosts, host, g, dir) : new Error('not formed'), e2 = rootSafe ? await tryRun(CS, hosts, host, g, dir) : null;
    ok(rootSafe && !!e1 && !e1.message.includes(dir) && !e1.message.includes(g.contextDir) && !/--server|farhost:/.test(e1.message) && probesOf(runs) === 2 && !!e2,
      'the far answer NONE: the plain road, the folder made, the transfer fails — its words hold neither folder nor the command line; the machine\'s kept answer dropped, so the next sync asks again (two probes)', { e1: e1 && e1.message, probes: probesOf(runs) });
  }

  console.log('⑦ a READ answer is KEPT: three syncs, one probe');
  {
    const m = machineOf('plain'), h = hubOf('speaks'), { hosts, runs } = hostsOf(m, h), host = { id: 'mkept' }, g = groupWith('notes.md'), dir = path.join(m.home, 'k1', '.vibespace', 'ctx', g.id);
    for (let i = 0; i < 3; i++) await tryRun(CS, hosts, host, g, dir);
    const NEVER = require(MC.write(CS_REL, anchored(CS_SRC, ' farSecluded.set(host.id, far);', '', 'the answer never kept'), 'never-kept'));
    const m2 = machineOf('plain'), h2 = hubOf('speaks'), x2 = hostsOf(m2, h2), g2 = groupWith('notes.md'), d2 = path.join(m2.home, 'k2', '.vibespace', 'ctx', g2.id);
    for (let i = 0; i < 3; i++) await tryRun(NEVER, x2.hosts, { id: 'mkept2' }, g2, d2);
    ok(rootSafe && probesOf(runs) === 1 && fs.existsSync(path.join(dir, 'notes.md')) && probesOf(x2.runs) === 3,
      `a machine's read answer kept for the hub's life: three syncs, ${probesOf(runs)} probe — RED (a copy that never keeps): ${probesOf(x2.runs)} probes`);
  }

  console.log('⑧ a far side that refuses the mkdir: its own code word and a closed cause word, nothing of ssh\'s text');
  {
    const m = machineOf('plain'), h = hubOf('speaks'), { hosts } = hostsOf(m, h), g = groupWith('notes.md'), dir = path.join(m.home, 'mk1', '.vibespace', 'ctx', g.id);
    const e = await tryRun(CS, hosts, { id: 'mmkdir', mkdirRefused: true }, g, dir);
    const clean = (x) => !!x && !x.message.includes('192.0.2.7') && !x.message.includes(dir) && !x.message.includes(RC.encodeArg(dir)) && !x.message.includes('mkdir -p');
    ok(!!e && e.code === 'ctx_sync_mkdir_failed' && e.copyKind === 'folder denied' && /\(folder denied\)/.test(e.message) && clean(e),
      'the mkdir refused on that machine: ctx_sync_mkdir_failed with the cause words «folder denied» — neither the folder, its encoded form, the command line nor the address in its words', { e: e && { code: e.code, message: e.message } });
    const PASSED = require(MC.write(CS_REL, anchored(CS_SRC, "  catch (err) { throw refused('ctx_sync_mkdir_failed', `the folder could not be made on that machine (${kindOf(err)})`, kindOf(err)); }", "  catch (err) { throw Object.assign(new Error(String(err && err.message).slice(0, 200)), { code: err && err.code }); }", 'the mkdir failure passed through'), 'mkdir-passed'));
    const m2 = machineOf('plain'), h2 = hubOf('speaks'), x2 = hostsOf(m2, h2), g2 = groupWith('notes.md'), d2 = path.join(m2.home, 'mk2', '.vibespace', 'ctx', g2.id);
    const e2 = await tryRun(PASSED, x2.hosts, { id: 'mmkdir2', mkdirRefused: true }, g2, d2);
    ok(!!e2 && e2.message.includes('192.0.2.7'), 'RED (the copy that passes the mkdir failure through): ssh\'s own words — the address and the command line — reach the journal', { e2: e2 && e2.message.slice(0, 160) });
  }

  console.log('⑨ a transfer that failed: its kind by a closed word, read from rsync\'s own number');
  {
    // rsync's own forms (the errno at the line's end), with folders that name another kind's words; ssh's refusal of the sign-in
    const at = '"/home/u/No space left (28)/plan.md"', FAILS = [
      ['disk full', 11, `rsync: [receiver] write failed on ${at}: No space left on device (28)\nrsync error: error in file IO (code 11) at receiver.c(381) [receiver=3.2.7]`],
      ['disk full', 23, `rsync: [receiver] mkstemp ${at} failed: Disk quota exceeded (122)`],
      ['folder denied', 23, `rsync: [generator] recv_generator: mkdir ${at} failed: Permission denied (13)\nrsync error: some files/attrs were not transferred (see previous errors) (code 23) at main.c(1338) [sender=3.2.7]`],
      ['read-only', 23, `rsync: [receiver] mkstemp ${at} failed: Read-only file system (30)`],
      ['sign-in denied', 255, 'u@192.0.2.7: Permission denied (publickey,password).\nrsync: connection unexpectedly closed (0 bytes received so far) [sender]'],
      ['timed out', 255, 'ssh: connect to host 192.0.2.7 port 22: Connection timed out'],
      ['rsync exit 12', 12, 'rsync: connection unexpectedly closed (0 bytes received so far) [sender]\nrsync error: error in rsync protocol data stream (code 12) at io.c(231) [sender=3.2.7]'],
      ['rsync exit 1', 1, '']];
    const m = machineOf('plain'), kindsOf = async (Mod) => {
      const out = [];
      for (const [, status, words] of FAILS) {
        const d = path.join(ROOT, `hub-${++seq}`); fs.mkdirSync(d, { recursive: true });
        fs.writeFileSync(path.join(d, 'words'), words); fs.writeFileSync(path.join(d, 'rsync'), `#!/bin/sh\nwhile IFS= read -r l || [ -n "$l" ]; do printf '%s\\n' "$l" >&2; done < ${shq(path.join(d, 'words'))}\nexit ${status}\n`, { mode: 0o755 });
        const { hosts } = hostsOf(m, { d }), g = groupWith('notes.md'), e = await tryRun(Mod, hosts, { id: `mk${seq}` }, g, path.join(m.home, `f${seq}`));
        out.push(e ? `${e.code} (${e.copyKind})` : 'nothing');
      }
      return out;
    };
    const kinds = await kindsOf(CS), want = FAILS.map(([k]) => `ctx_sync_push_failed (${k})`);
    ok(rootSafe && kinds.join() === want.join(), 'each failure of a transfer: one code and a closed kind, a full disk told from a denied folder, a denied sign-in from both, though the folder\'s own name holds another\'s words', { kinds });
    const numbers = "/\\((28|122|30|13|1)\\)[ \\t\\r]*$/m.exec(t)", BLIND = require(MC.write(CS_REL, anchored(anchored(CS_SRC, numbers, 'null', 'no number read'), '/No space left on device|quota exceeded|has no room for the new bytes/i.test(t)', '/No space left/i.test(t)', 'the words read loosely'), 'number-blind'));
    const blind = await kindsOf(BLIND);
    ok(rootSafe && blind[2] === 'ctx_sync_push_failed (disk full)', 'RED (the copy that reads no number of rsync\'s, only words): a denied folder whose own name says «No space left» reads as a full disk', { blind });
  }
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
