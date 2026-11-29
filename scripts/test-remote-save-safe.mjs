#!/usr/bin/env node
// test-remote-save-safe — B-bcb8's save unit (lane bl-scratch, 主开发 r5816 / r5824 / r5900): A DROPPED LINK NEVER TOUCHES A PERSON's FILE.
// A save over ssh takes the SAFE ROAD (a closed temp, counted, the mode and group put back, synced, renamed) for a new or plain file;
// every other case copies the COUNTED temp INTO the file on that machine (its inode, links, label and owner stand); only a machine
// with no temp at all writes directly, said once a machine in a hub's run. FAST: the ONE command (src/remote-shell.js buildRemoteSave)
// run under sh with stand-in sync / mv / ls / chgrp / uname on a sandbox PATH; the real RemoteFs._sshWrite through a stand-in ssh; the
// device's fs-op write (src/agentd/agentd.js FS_ACTIONS.write, read from its own text). Each leg has its RED (the release's in-place
// write, or the command with one guard cut). Run: node scripts/test-remote-save-safe.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const RS = require(path.join(REPO, 'src/remote-shell.js')), RF = require(path.join(REPO, 'src/remote-fs.js')), IS = require(path.join(REPO, 'src/install-slot.js'));
const ROOT = scratch('remote-save-safe');
const real = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const stub = (name, body) => { fs.writeFileSync(path.join(BIN, name), `#!/bin/sh\n${body}\n`); fs.chmodSync(path.join(BIN, name), 0o755); };
stub('sync', 'if [ "$1" = --help ]; then echo "  -d, --data             sync only file data, no unneeded metadata"; echo "  -f, --file-system      sync the file systems that contain the files"; exit 0; fi; echo "sync $*" >> "$LOG"; if [ -n "$SYNC_RDONLY" ] && [ ! -r "$3" ]; then echo "sync: can\'t open \'$3\': Permission denied" >&2; exit 1; fi; if [ -n "$SWAP_DURING_SYNC" ]; then case "$3" in *.vs-save-*) printf "a newer save\\n" > "$SWAP_DURING_SYNC.n" && ' + JSON.stringify(real('mv')) + ' -f -- "$SWAP_DURING_SYNC.n" "$SWAP_DURING_SYNC" ;; esac; fi; if [ -n "$SYNC_FAIL_ON" ]; then case "$*" in *"$SYNC_FAIL_ON"*) echo "sync: error syncing \'$*\': Input/output error" >&2; exit 1 ;; esac; fi; exit 0');
stub('mv', `echo "mv $*" >> "$LOG"; if [ -n "$MV_LIES" ]; then ${real('mv')} "$@"; echo "mv: cannot move: No such file or directory" >&2; exit 1; fi; [ -z "$MV_EATS" ] || { rm -f -- "$3"; echo "mv: cannot move: Device or resource busy" >&2; exit 1; }; [ -z "$MV_FAIL" ] || { echo "mv: cannot move: Device or resource busy" >&2; exit 1; }; exec ${real('mv')} "$@"`);
stub('chgrp', `[ -z "$TERM_PARENT" ] || kill -TERM "$PPID"; [ -z "$CHGRP_FAIL" ] || exit 1; exec ${real('chgrp')} "$@"`);
stub('uname', `if [ -n "$UNAME" ]; then echo "$UNAME"; else exec ${real('uname')} "$@"; fi`);
// ls: OTHER_OWNED shows another owner (4242); MARKED shows an alternate access mark («+»); BUSYBOX_LS answers --help as BusyBox's
// (its ls never shows an ACL); else the machine's own. `ls -lnid` puts the inode first (POSIX ls -i)
stub('ls', `ino() { ${real('ls')} -id -- "$1" | awk '{print $1}'; }; if [ "$1" = --help ] && [ -n "$BUSYBOX_LS" ]; then echo "BusyBox v1.36.1 (2023-01-03 00:00:00 UTC) multi-call binary." >&2; exit 1; elif [ "$1" = -lnd ] && [ -n "$DIR_MARKED" ] && [ "$3" = "$DIR_MARKED" ]; then echo "drwxr-xr-x+ 2 $(id -u) $(id -g) 4096 Jan  1 00:00 $3"; elif [ "$1" = -lnid ] && [ -n "$OTHER_OWNED" ] && [ "$3" = "$OTHER_OWNED" ]; then echo "$(ino "$3") -rw-rw-rw- 1 4242 $(id -g) 4 Jan  1 00:00 $3"; elif [ "$1" = -lnid ] && [ -n "$MARKED" ] && [ "$3" = "$MARKED" ]; then echo "$(ino "$3") -rw-r--r--+ 1 $(id -u) $(id -g) 4 Jan  1 00:00 $MARKED"; else exec ${real('ls')} "$@"; fi`);
// getfattr: XATTR names a file that holds a user xattr; else the machine's own where it has one (else nothing, as where it is absent)
stub('getfattr', `if [ -n "$XATTR" ] && [ "$4" = "$XATTR" ]; then printf '# file: %s\\nuser.xdg.origin.url\\n' "$4"; exit 0; fi; ${real('getfattr') ? `exec ${real('getfattr')} "$@"` : 'exit 1'}`);
// cat: CAT_FULL=temp — a write into a .vs-save- temp stops at 100 bytes, full; CAT_FULL=copy — the copy FROM a temp into the file
// stops at 100 bytes, full (Linux /proc names each descriptor); else the machine's own
stub('cat', `if [ -n "$CAT_FULL" ]; then o=$(readlink /proc/$$/fd/1 2>/dev/null); i=$(readlink /proc/$$/fd/0 2>/dev/null); case "$CAT_FULL:$o" in temp:*.vs-save-*) head -c 100; echo "cat: write error: No space left on device" >&2; exit 1 ;; esac; case "$CAT_FULL:$i" in copy:*.vs-save-*) head -c 100; echo "cat: write error: No space left on device" >&2; exit 1 ;; esac; fi; exec ${real('cat')} "$@"`);
stub('ssh', 'echo "ssh" >> "$LOG"; while [ $# -gt 0 ] && [ "$1" != -- ]; do shift; done; shift; exec /bin/sh -c "$1"');
// df: DF_AVAIL answers that many 1K blocks free (its file system's name holds a space, as a Mac's «map auto_home»); else the machine's own
stub('df', `if [ -n "$DF_AVAIL" ]; then echo "Filesystem 1024-blocks Used Available Capacity Mounted on"; echo "map stand-in 1000 \${DF_USED:-1000} $DF_AVAIL 100% /"; exit 0; fi; exec ${real('df')} "$@"`);
// id: ID_U answers `id -u` (a root login on paper); else the machine's own
stub('id', `if [ "$1" = -u ] && [ -n "$ID_U" ]; then echo "$ID_U"; else exec ${real('id')} "$@"; fi`);
let seq = 0;
const scene = (env = {}) => { const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(d, { recursive: true }); const log = path.join(d, '.log'); fs.writeFileSync(log, '');
  return { d, e: { ...process.env, PATH: `${BIN}:${process.env.PATH}`, LOG: log, UNAME: 'Linux', TMPDIR: path.join(d, '.tmp'), ...env }, log: () => fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split(d).join('D').replace(/\.vs-save-[0-9a-f]+/g, '.vs-save-R')) }; };
const mkTmp = (s) => fs.mkdirSync(s.e.TMPDIR, { recursive: true });
const run = (cmd, s, input, shell = 'sh') => { const r = cp.spawnSync(shell, ['-c', cmd], { encoding: 'utf8', env: s.e, input }); return { rc: r.status, out: r.stdout, err: r.stderr }; };
const temps = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.startsWith('.vs-save-')) : []);
const ino = (p) => fs.statSync(p).ino, modeOf = (p) => fs.statSync(p).mode & 0o7777;
const OLD = 'the old content of the person\'s file\n', NEW = 'the new content, typed in the editor\n'.repeat(50), N = Buffer.byteLength(NEW);
// every command this suite builds, by its text: its script and the file's arguments (a RED copy edits the script itself, then wraps it
// as buildRemoteSave does — one quoting, the file an argument)
const made = new Map();
const cmdOf = (file, rnd = 'abc123', syncFile = IS.SYNC_FILE, direct = null, bytes = N) => {
  const c = RS.buildRemoteSave({ file, bytes, rnd, syncFile, direct }), script = RS.saveScriptOf({ bytes, rnd, syncFile, direct }), args = RS.saveFileArgs(file);
  if (c !== `sh -c ${RS.shqSh(script)} sh ${args}`) throw new Error('buildRemoteSave is no longer sh -c <script> sh <args>');
  made.set(c, { script, args }); return c; };
const cut = (c, from, to) => { const m = made.get(c); if (!m) throw new Error('cut: a command this suite did not build'); if (!m.script.includes(from)) throw new Error(`RED's anchor gone: ${from.slice(0, 60)}`);
  const script = m.script.split(from).join(to), c2 = `sh -c ${RS.shqSh(script)} sh ${m.args}`; made.set(c2, { script, args: m.args }); return c2; };
const RELEASE = (p) => `mkdir -p "$(dirname '${p}')" && cat > '${p}'`;   // the release's ssh write (stale-pins: kept — the RED)
const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;
// a machine that marks every file (an SELinux label: ls shows «.»; or any xattr getfattr lists) never forms the safe road — by design,
// so the legs that need it are skipped BY NAME there; and the full-disk stand-in needs Linux's /proc descriptors
const safeHere = (() => { const f = path.join(ROOT, 'probe-mark'); fs.writeFileSync(f, 'x'); const w = (String(cp.spawnSync(real('ls'), ['-lnd', '--', f], { encoding: 'utf8' }).stdout || '').split(/\s+/)[0] || '').length === 10;
  const x = real('getfattr') ? String(cp.spawnSync(real('getfattr'), ['-m', '-', '--', f], { encoding: 'utf8' }).stdout || '').trim() : ''; fs.rmSync(f); return w && !x; })();
const procHere = fs.existsSync('/proc/self/fd/1');
const fsrOf = (s, tell = true) => Object.assign(new RF.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => s.e }), { _tellDirect: tell });   // as the write route's view for a page that shows the words
const sends = (s) => s.log().filter((l) => l === 'ssh').length;
const readAs = (p) => { try { fs.chmodSync(p, 0o600); } catch { } return fs.readFileSync(p, 'utf8'); };
const SKIP_SAFE = (what) => console.log(`  ⊘ SKIP ${what}: this machine marks every file (ls -lnd shows a mark, or getfattr lists one) — its saves go in place, by design`);
try {
  console.log('① the safe road: a closed temp, counted, its data synced, the mode and group put back, renamed');
  if (!safeHere) SKIP_SAFE('the safe road');
  else {
    const s = scene(), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(f, 0o640); const i0 = ino(f);
    const r = run(cmdOf(f), s, NEW);
    const s0 = scene(), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); const j0 = ino(f0); run(RELEASE(f0), s0, NEW);
    ok(r.rc === 0 && /VS-SAVE-SAFE/.test(r.out) && fs.readFileSync(f, 'utf8') === NEW && modeOf(f) === 0o640 && ino(f) !== i0 && !temps(s.d).length && s.log().join(' · ') === 'sync -d -- D/.vs-save-R · mv -f -- D/.vs-save-R D/notes.txt' && ino(f0) === j0 && !s0.log().length,
      `the safe road (${s.log().join(' · ')}): mode 0640 back, a NEW file in its place, no temp; RED (the release's write): in place, nothing synced`, { r, log: s.log() });
    for (const shell of ['bash', 'zsh']) {
      if (!real(shell)) { console.log(`  ⊘ SKIP the command under a ${shell} login: no ${shell} on this machine`); continue; }
      const sb = scene(), fb = path.join(sb.d, 'notes.txt'); fs.writeFileSync(fb, OLD); const rb = run(cmdOf(fb), sb, NEW, shell);
      ok(rb.rc === 0 && /VS-SAVE-SAFE/.test(rb.out) && fs.readFileSync(fb, 'utf8') === NEW, `the same command given to a ${shell} login (its POSIX sh -c runs it): saved by the safe road`, rb);
    }
  }
  console.log('② a link that drops during the save: the file as it was');
  {
    const s = scene(), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD);
    const half = NEW.slice(0, 200), r = run(cmdOf(f), s, half);
    const s0 = scene(), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); run(RELEASE(f0), s0, half);
    ok(r.rc !== 0 && /did not arrive whole/.test(r.err) && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && fs.readFileSync(f0, 'utf8') === half,
      `200 of ${N} bytes: refused by the count, the old file whole, said («${r.err.trim()}»); RED (the release's write): the file holds the half, its old content gone`, { r });
  }
  console.log('③ a hang-up half way: the temp removed by its trap, the file as it was');
  {
    // the hang-up is sent once the temp STANDS (a fact, polled with a counted ceiling), never after a fixed wait
    // the hang-up is sent once the write is UNDER WAY (a fact, polled with a counted ceiling): our temp stands / the release's file was cut
    const hang = async (cmd, s, ready) => new Promise((resolve) => { const c = cp.spawn('sh', ['-c', cmd], { env: s.e, detached: true, stdio: ['pipe', 'ignore', 'ignore'] }); c.stdin.write(NEW.slice(0, 300));
      let tries = 0; const go = () => { if (!ready() && ++tries < 500) return setTimeout(go, 10); try { process.kill(-c.pid, 'SIGHUP'); } catch { } }; go(); c.on('close', () => resolve(tries)); });
    const s = scene(), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); await hang(cmdOf(f, 'abc124'), s, () => temps(s.d).length > 0);
    const s0 = scene(), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); await hang(RELEASE(f0), s0, () => fs.readFileSync(f0, 'utf8') !== OLD);
    const sc3 = made.get(cmdOf(f, 'abc124')).script, TRAP = `trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"; exit 1' HUP INT TERM`, trapFirst = sc3.indexOf(TRAP) > 0 && sc3.indexOf(TRAP) < sc3.indexOf('mko "$t"') && sc3.includes('} && own=1 && bs=1 ||');
    ok(trapFirst && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && fs.readFileSync(f0, 'utf8') !== OLD, `a hang-up after 300 bytes: no temp left (its traps stand before the temp is made), the old file whole; RED (the release's write): the file cut to ${fs.readFileSync(f0, 'utf8').length} bytes`);
  }
  console.log('④ a rename refused (a file mounted on its own, held open): the counted temp copied INTO the file, never refused');
  {
    const s = scene({ MV_FAIL: '1' }), f = path.join(s.d, 'hosts'); fs.writeFileSync(f, OLD); const i0 = ino(f);
    const c = cmdOf(f, 'abc125'), r = run(c, s, NEW);
    const REFUSES = cut(c, 'copying=1; if ! cat <&3 > "$f"; then copying=; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi;', 'exit 1;');
    const s0 = scene({ MV_FAIL: '1' }), f0 = path.join(s0.d, 'hosts'); fs.writeFileSync(f0, OLD); const r0 = run(REFUSES.split(s.d).join(s0.d), s0, NEW);
    ok(r.rc === 0 && /VS-SAVE-LOCAL/.test(r.out) && fs.readFileSync(f, 'utf8') === NEW && ino(f) === i0 && !temps(s.d).length && r0.rc !== 0 && fs.readFileSync(f0, 'utf8') === OLD,
      'a refused rename: the bytes, counted in the temp, copied into the file there (the same inode), no temp left; RED (no local copy, in a copy): the save the release made is REFUSED', { r, r0 });
  }
  console.log('⑤ a link: saved on its target by the safe road, the link kept');
  if (!safeHere) SKIP_SAFE('a link\'s target by the safe road');
  else {
    const s = scene(), tdir = path.join(s.d, 'real'); fs.mkdirSync(tdir); const target = path.join(tdir, 'notes.txt'), link = path.join(s.d, 'notes.txt'); fs.writeFileSync(target, OLD); fs.symlinkSync(target, link);
    const c = cmdOf(link, 'abc126'), r = run(c, s, NEW);
    // RED one: no link handling at all (the resolution AND the safe road's two «not a link» guards cut, in a copy)
    const NO_RESOLVE = cut(c, 'if [ -L "$f" ]; then', 'if false; then'), NO_LINK = cut(NO_RESOLVE, ' && [ ! -L "$f" ]', '');
    const linked = () => { const s0 = scene(), t0 = path.join(s0.d, 'real'); fs.mkdirSync(t0); fs.writeFileSync(path.join(t0, 'notes.txt'), OLD); fs.symlinkSync(path.join(t0, 'notes.txt'), path.join(s0.d, 'notes.txt')); return { s0, l0: path.join(s0.d, 'notes.txt'), t0: path.join(t0, 'notes.txt') }; };
    const a = linked(), ra = run(NO_LINK.split(s.d).join(a.s0.d), a.s0, NEW);
    // RED two: the resolution cut, the guards kept: the belt holds (the local road, through the link, the link kept)
    const b = linked(), rb = run(NO_RESOLVE.split(s.d).join(b.s0.d), b.s0, NEW);
    ok(r.rc === 0 && /VS-SAVE-SAFE/.test(r.out) && fs.lstatSync(link).isSymbolicLink() && fs.readFileSync(target, 'utf8') === NEW && !temps(s.d).length && !temps(tdir).length
      && ra.rc === 0 && !fs.lstatSync(a.l0).isSymbolicLink() && fs.readFileSync(a.t0, 'utf8') === OLD
      && rb.rc === 0 && /VS-SAVE-LOCAL/.test(rb.out) && fs.lstatSync(b.l0).isSymbolicLink() && fs.readFileSync(b.t0, 'utf8') === NEW,
      'a link: its target saved by the safe road, the link kept, no temp left; RED (no link handling, in a copy): the link replaced by a plain file, its target untouched; with the resolution alone cut, the «not a link» guards send it the local road and the link stands', { r, ra, rb });
  }
  console.log('⑥ a folder the person may not write: the bytes counted in the machine\'s temp folder, then copied into the file');
  if (isRoot) console.log('  ⊘ SKIP the read-only folder: this run is root (every folder is writable to it)');
  else {
    const s = scene(); mkTmp(s); const dir = path.join(s.d, 'ro'); fs.mkdirSync(dir); const f = path.join(dir, 'notes.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(f, 0o664); const i0 = ino(f); fs.chmodSync(dir, 0o555);
    const c = cmdOf(f, 'abc127'), r = run(c, s, NEW), landed = fs.readFileSync(f, 'utf8') === NEW;
    const REFUSES = cut(c, 'copying=1; if ! cat <&3 > "$f"; then copying=; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi;', 'exit 1;');
    fs.writeFileSync(f, OLD); const r0 = run(REFUSES, s, NEW); fs.chmodSync(dir, 0o755);
    ok(r.rc === 0 && landed && /VS-SAVE-LOCAL/.test(r.out) && ino(f) === i0 && modeOf(f) === 0o664 && !temps(s.e.TMPDIR).length && r0.rc !== 0 && fs.readFileSync(f, 'utf8') === OLD,
      'a read-only folder: the bytes counted in $TMPDIR, copied into the file (its inode, owner and mode 0664 stand), no temp left; RED (no local copy): REFUSED', { r, r0 });
  }
  console.log('⑦ another user\'s file, ⑧ a second link, ⑨ an access mark, ⑨b an xattr, ⑨c a BusyBox ls, ⑫ a group not kept: copied into the file, never renamed');
  for (const [name, env, guard, to = 'true'] of [['another user\'s file', 'OTHER_OWNED', '[ "$4" = "$(id -u)" ]'], ['a second link', null, '[ "$3" = 1 ]'], ['an access mark', 'MARKED', '[ "${#2}" -eq 10 ]'], ['an xattr (getfattr lists it)', 'XATTR', '[ -z "$(getfattr -m - -- "$f" 2>/dev/null)" ]'], ['a BusyBox ls (it shows no ACL)', 'BUSYBOX_LS', '[ -z "$bb" ]'], ['a folder with an ACL mark (its default would reach the temp)', 'DIR_MARKED', '[ "${#dm}" -eq 10 ]'], ['a group not kept', 'CHGRP_FAIL', '{ [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; }'], ['an MSYS / Git Bash shell (its ls shows no Windows ACL)', 'UNAME_MSYS', 'MINGW*|MSYS*|CYGWIN*) bb=1 ;; ', '']]) {
    if (!safeHere) { SKIP_SAFE(`${name}'s RED (a rename the guard stops)`); continue; }
    const mk = () => { const s = scene(), f = path.join(s.d, 'shared.txt'); fs.writeFileSync(f, OLD); if (env === 'OTHER_OWNED' || env === 'MARKED' || env === 'XATTR') s.e[env] = f; if (env === 'CHGRP_FAIL' || env === 'BUSYBOX_LS') s.e[env] = '1'; if (env === 'DIR_MARKED') s.e[env] = s.d; if (env === 'UNAME_MSYS') s.e.UNAME = 'MINGW64_NT-10.0-19045'; if (!env) fs.linkSync(f, path.join(s.d, 'other-name.txt')); return { s, f, i0: ino(f) }; };
    const a = mk(), c = cmdOf(a.f, 'abc128'), r = run(c, a.s, NEW);
    const b = mk(), FORCED = cut(c, guard, to).split(a.s.d).join(b.s.d), r0 = run(FORCED, b.s, NEW);
    const second = !env ? fs.readFileSync(path.join(a.s.d, 'other-name.txt'), 'utf8') === NEW && fs.readFileSync(path.join(b.s.d, 'other-name.txt'), 'utf8') === OLD : true;
    ok(r.rc === 0 && /VS-SAVE-LOCAL/.test(r.out) && ino(a.f) === a.i0 && fs.readFileSync(a.f, 'utf8') === NEW && ino(b.f) !== b.i0 && second,
      `${name}: copied INTO the file (the same inode — its owner, links, mark and group stand)${!env ? ', the other name sees the new bytes' : ''}; RED (that guard cut, in a copy): a NEW file in its place${!env ? ' — the other name left on the old bytes' : ''}`, { r: r.out, r0: r0.out });
  }
  console.log('⑩ a new file takes the person\'s own mode (made under their umask, no chmod: a folder\'s default ACL applies as at the release), never the closed temp\'s');
  if (!safeHere) SKIP_SAFE('a new file by the safe road');
  else {
    const s = scene(), f = path.join(s.d, 'new', 'fresh.txt'); const c = cmdOf(f, 'abc129'), r = run(`umask 022\n${c}`, s, NEW);
    const KEEPS_CLOSED = cut(c, 'if [ "$safe" = new ]; then mko "$t"; else mkc "$t"; fi', 'mkc "$t"');
    const s0 = scene(), f0 = path.join(s0.d, 'new', 'fresh.txt'); run(`umask 022\n${KEEPS_CLOSED.split(s.d).join(s0.d)}`, s0, NEW);
    ok(r.rc === 0 && /VS-SAVE-SAFE/.test(r.out) && modeOf(f) === 0o644 && modeOf(f0) === 0o600, `a new file (its folder made): mode ${modeOf(f).toString(8)} under umask 022; RED (the closed temp's mode kept): ${modeOf(f0).toString(8)}`);
  }
  console.log('⑪ no temp possible on that machine: the release\'s direct write, said once a machine in a hub\'s run');
  if (isRoot) console.log('  ⊘ SKIP no temp possible: this run is root');
  else {
    const s = scene({ TMPDIR: '/nonexistent-folder-of-this-suite' }), dir = path.join(s.d, 'ro'); fs.mkdirSync(dir); const f = path.join(dir, 'notes.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(dir, 0o555);
    const r = run(cmdOf(f, 'abc130'), s, NEW); fs.chmodSync(dir, 0o755);
    // the route asks through a VIEW per request (src/routes/files.js remoteFsFor → inst.as(by)): the memory must be the hub's, not the view's
    const fsr = Object.assign(new RF.RemoteFs({ get: (id) => ({ id }), sshArgs: () => [], sshEnv: () => s.e }), { _tellDirect: true }), said = (o, id) => o._saveAnswer(id, /VS-SAVE-DIRECT ([a-z-]+)/.exec(r.out));
    const a1 = said(fsr.as('human:userL'), 'm1'), a2 = said(fsr.as('human:userW'), 'm1'), b1 = said(fsr.as('human:userL'), 'm2'), t1 = fsr.as('human:userL')._saveAnswer('m1', null);
    const lazy = Object.assign(Object.create(RF.RemoteFs.prototype), { _tellDirect: true }), every = [said(lazy.as('human:userL'), 'm1'), said(lazy.as('human:userL'), 'm1')];   // the first form's memory: made lazily on whatever object asked
    // a caller that shows nothing (an upload, a Ctrl+G telling, a closing window: no `_tellDirect`) spends nothing — the next page that shows it is told
    const quiet = new RF.RemoteFs({ get: (id) => ({ id }) }), q1 = said(quiet.as('human:userL'), 'm5'), q2 = said(Object.assign(quiet.as('human:userL'), { _tellDirect: true }), 'm5');
    ok(r.rc === 0 && /VS-SAVE-DIRECT no-temp/.test(r.out) && fs.readFileSync(f, 'utf8') === NEW && a1.inPlace === 'no-temp' && a2.inPlace === null && b1.inPlace === 'no-temp' && t1.inPlace === null && every.every((x) => x.inPlace === 'no-temp') && q1.inPlace === null && q2.inPlace === 'no-temp',
      `no temp anywhere: the direct write (its count checked), answered «no-temp» ONCE a machine across the requests' views (m1 then nothing; m2 its own once), and only to a caller that shows it (an untold one spends nothing); a temp's save says nothing; RED (the memory made on the asking object, the first form): said at EVERY save`, { r, a1, a2, b1, t1 });
  }
  console.log('⑬ the real road: RemoteFs._sshWrite through a stand-in ssh');
  {
    const s = scene(), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD);
    const fsr = new RF.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => s.e });
    const a = await fsr._sshWrite('h', f, Buffer.from(NEW));
    ok(a && a.success === true && a.road === 'temp' && a.inPlace === null && fs.readFileSync(f, 'utf8') === NEW && sends(s) === 1, `the real road answers its save (${JSON.stringify(a)}) in ONE send`, a);
  }
  console.log('⑭ the device road: a person\'s save through the device\'s door; every other write as at the release');
  {
    const AG = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8'), DF = require(path.join(REPO, 'src/agentd/durable-file.js'));
    const textOf = (src) => { const i = src.indexOf('  write: (m) => {'), j = src.indexOf('\n  },', i); return i > 0 && j > i ? src.slice(i + '  write: '.length, j + 4) : null; };
    const mk = (src, fsx, cpx = null) => new Function('require', 'Buffer', 'process', `return (${textOf(src)});`)((n) => (n === 'fs' ? fsx : n === './durable-file.js' ? DF : n === 'child_process' && cpx ? cpx : require(n)), Buffer, process);   // eslint-disable-line no-new-func
    const placed = (code) => ({ ...fs, fsyncSync: (fd) => { if (code) throw Object.assign(new Error(code), { code }); return fs.fsyncSync(fd); } });
    const d = path.join(ROOT, 'dev'); fs.mkdirSync(d); const f = path.join(d, 'notes.txt'), b64 = (x) => Buffer.from(x).toString('base64');
    fs.writeFileSync(f, OLD); fs.chmodSync(f, 0o640); const i0 = ino(f);
    const marked0 = !safeHere || (String(cp.spawnSync('ls', ['-lnd', '--', f], { encoding: 'utf8' }).stdout || '').split(/\s+/)[0] || '').length !== 10;   // this machine marks its files (an SELinux label, an xattr): the safe road cannot form here
    if (marked0) console.log('  ⊘ SKIP the device\'s safe road: this machine marks every file (ls -lnd shows a mark) — its saves go in place, by design');
    const w = marked0 ? { road: 'safe' } : mk(AG, fs)({ path: f, data64: b64(NEW), save: true });
    const safe = marked0 || (w && w.road === 'safe' && ino(f) !== i0 && modeOf(f) === 0o640 && fs.readFileSync(f, 'utf8') === NEW);
    fs.writeFileSync(f, OLD); const e0 = ino(f); let threw = null; try { mk(AG, placed('EIO'))({ path: f, data64: b64(NEW), save: true }); } catch (e) { threw = e.code; }
    const eio = marked0 || (threw === null && fs.readFileSync(f, 'utf8') === NEW && ino(f) === e0 && !temps(d).length);   // a failed sync never renames: written in place, as the release wrote
    const k0 = ino(f), other = mk(AG, fs)({ path: f, data64: b64('a cursor\n') }), notSave = other && other.road === undefined && ino(f) === k0;
    const LAX = AG.replace('strict: true, unchanged, what: pt.basename(file)', 'strict: false, unchanged, what: pt.basename(file)'), NOFLAG = AG.replace("    if (m.save !== true) { f.writeFileSync(m.path, data); return { ok: true }; }\n", '');
    fs.writeFileSync(f, OLD); const l0 = ino(f); let lt = null; try { mk(LAX, placed('EIO'))({ path: f, data64: b64(NEW), save: true }); } catch (e) { lt = e.code; }
    const lax = LAX !== AG && (marked0 || (lt === null && fs.readFileSync(f, 'utf8') === NEW && ino(f) !== l0));   // RED: an unsynced temp renamed over the file
    const m0 = ino(f); mk(NOFLAG, fs)({ path: f, data64: b64('a cursor\n') }); const noflag = NOFLAG !== AG && (marked0 || ino(f) !== m0);
    // a read-only file of ours: the release's EACCES, never a rename over it (RED: the «writable» guard cut, in a copy — replaced)
    const NOWOK = AG.replace('let canFile = true; try { f.accessSync(file, f.constants.W_OK); } catch { canFile = false; }', 'let canFile = true;');
    let roThrew = null, roRed = null; const ro = path.join(d, 'ro.txt'), ro2 = path.join(d, 'ro2.txt');
    if (!isRoot && !marked0) { fs.writeFileSync(ro, OLD); fs.chmodSync(ro, 0o444); try { mk(AG, fs)({ path: ro, data64: b64(NEW), save: true }); } catch (e) { roThrew = e.code; }
      fs.writeFileSync(ro2, OLD); fs.chmodSync(ro2, 0o444); try { mk(NOWOK, fs)({ path: ro2, data64: b64(NEW), save: true }); roRed = readAs(ro2); } catch (e) { roRed = e.code; } }
    const readOnly = NOWOK !== AG && (isRoot || marked0 || (roThrew === 'EACCES' && readAs(ro) === OLD && roRed === NEW));
    // the device's other guards, each with its RED (in copies): a second link, a BusyBox ls, an xattr, a marked folder, a newer save meanwhile
    const realCp = cp, cpWith = (o) => ({ spawnSync: (cmd, args, opt) => { if (o.busybox && cmd === 'ls' && args[0] === '--help') return { status: 1, stdout: '', stderr: 'BusyBox v1.36.1 (2023-01-03 00:00:00 UTC) multi-call binary.' }; if (o.xattr && cmd === 'getfattr') return { status: 0, stdout: `# file: ${args[3]}\nuser.xdg.origin.url\n`, stderr: '' }; if (o.dirMark && cmd === 'ls' && args[0] === '-lnd' && args[2] === o.dirMark) return { status: 0, stdout: `drwxr-xr-x+ 2 0 0 4096 Jan  1 00:00 ${args[2]}\n`, stderr: '' }; return realCp.spawnSync(cmd, args, opt); } });
    let gk = 0; const guard = (name, from, to, o = {}, link = false) => { const g = path.join(d, `g${++gk}.txt`); fs.writeFileSync(g, OLD); if (link) fs.linkSync(g, g + '.2'); const j0 = ino(g); const w1 = mk(AG, fs, cpWith(o))({ path: g, data64: b64(NEW), save: true });
      const CUT = anchored(AG, from, to, `the device's ${name} guard`), h = path.join(d, `g${++gk}.txt`); fs.writeFileSync(h, OLD); if (link) fs.linkSync(h, h + '.2'); const k0 = ino(h); const w2 = mk(CUT, fs, cpWith(o))({ path: h, data64: b64(NEW), save: true });
      const okk = CUT !== AG && w1.road === 'in-place' && ino(g) === j0 && fs.readFileSync(g, 'utf8') === NEW && w2.road === 'safe' && ino(h) !== k0; if (!okk) console.log(`    the device's ${name}: ${JSON.stringify({ w1, w2, cut: CUT !== AG })}`); return okk; };
    const guards = marked0 || [guard('second link', 'st.nlink === 1 && ', '', {}, true), guard('BusyBox ls', "if (plain) { const h = run('ls', ['--help']); if (!h || /BusyBox/.test(String(h.stdout || '') + String(h.stderr || ''))) plain = false; }", '', { busybox: true }),
      guard('xattr', "if (plain) { const x = run('getfattr', ['-m', '-', '--', file]); if (x && !x.error && String(x.stdout || '').trim()) plain = false; }", '', { xattr: true }), guard('marked folder', ' && word(dir).length === 10', '', { dirMark: d })].every(Boolean);
    const sw = path.join(d, 'swap.txt'); fs.writeFileSync(sw, OLD); const swapIn = (target) => ({ ...fs, fsyncSync: (fd) => { fs.fsyncSync(fd); fs.writeFileSync(target + '.n', 'a newer save\n'); fs.renameSync(target + '.n', target); } });
    let swCode = null; if (!marked0) { try { mk(AG, swapIn(sw))({ path: sw, data64: b64(NEW), save: true }); } catch (e) { swCode = e.code; } }
    const sw2 = path.join(d, 'swap2.txt'); fs.writeFileSync(sw2, OLD); if (!marked0) { try { mk(anchored(AG, 'strict: true, unchanged, what:', 'strict: true, what:', 'the device\'s unchanged check'), swapIn(sw2))({ path: sw2, data64: b64(NEW), save: true }); } catch { } }
    // no room in place: statfs says nothing free, a second link (in place) and bytes past the file's own blocks — refused, the file as it was
    const roomFs = { ...fs, statfsSync: () => ({ bavail: 0, bfree: 0, bsize: 4096 }) }, BIGD = 'x'.repeat(20000);
    const nr = path.join(d, 'nr.txt'); fs.writeFileSync(nr, OLD); fs.linkSync(nr, nr + '.2'); let nrCode = null; try { mk(AG, roomFs)({ path: nr, data64: b64(BIGD), save: true }); } catch (e) { nrCode = e.code; }
    const nr2 = path.join(d, 'nr2.txt'); fs.writeFileSync(nr2, OLD); fs.linkSync(nr2, nr2 + '.2'); try { mk(anchored(AG, 'if (data.length > free + have) throw', 'if (false) throw', 'the device\'s room check'), roomFs)({ path: nr2, data64: b64(BIGD), save: true }); } catch { }
    const noRoomDev = nrCode === 'ENOSPC' && fs.readFileSync(nr, 'utf8') === OLD && fs.readFileSync(nr2, 'utf8') === BIGD;
    const overtaken = marked0 || (swCode === 'changed' && fs.readFileSync(sw, 'utf8') === 'a newer save\n' && fs.readFileSync(sw2, 'utf8') === NEW && !temps(d).length);
    ok(!!textOf(AG) && safe && eio && notSave && lax && noflag && readOnly && guards && overtaken && noRoomDev,
      'the device: a person\'s save by its door (a new inode, mode 0640 back); a FAILED sync (EIO) never renames — written in place (the same inode), as the release wrote; a second link, a BusyBox ls, an xattr, a marked folder: in place; a newer save landed meanwhile: refused, the newer stands; no room in place: refused, the file as it was; a read-only file of ours refused as at the release (EACCES); a write that is not a save (ctx-sync, harvest, a cursor) in place as at the release; REDS (in copies): «strict» off renames an unsynced temp over the file, each guard cut renames, the unchanged check cut puts the older bytes over the newer, the room check cut writes past the room, the save word ignored renames a cursor, the «writable» guard cut renames over the read-only file', { w, threw, other, lt, roThrew, roRed });
  }
  console.log('⑮ the page: only the direct write is said, and the words have their zh / ja');
  {
    const FR = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8'), CE = fs.readFileSync(path.join(REPO, 'src/lib/code-editor.js'), 'utf8'), DW = fs.readFileSync(path.join(REPO, 'src/lib/doc-window-ui.js'), 'utf8');
    const W = 'Saved straight into the file: that machine had no place for a temporary copy, so a connection that drops during a save can leave the file incomplete';
    const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const ifElse = /if \(this\.editorView\.state\.doc\.toString\(\) === content\) \{[^\n]*\}\n\s*else \{ this\.saveIndicator\.textContent = '● '/.test(CE);
    ok(/if \(w && typeof w\.inPlace === 'string'\) return res\.json\(\{ success: true, saved: FW\.savedOf\(content\), inPlace: w\.inPlace \}\);/.test(FR) && CE.includes(`t('${W}')`) && ifElse && /else if \(direct\) this\.saveIndicator\.textContent \+= ' — ' \+ directWords;/.test(CE) && /host:this\._host\|\|undefined,\.\.\.\(closing \? \{ quiet: true \} : \{\}\)\}\)/.test(CE) && /const closing = this\._closingSave === true; this\._closingSave = false;/.test(CE) && /saveCloseDoors\(\{ save: \(\) => \{ this\._closingSave = true; return this\.save\(\); \},/.test(CE) && /if \(R\.fs && R\.fs !== shared\) R\.fs\._tellDirect = req\.body\.quiet !== true;/.test(FR)
      && /content: newContent, host: host \|\| undefined, quiet: true \}\)/.test(fs.readFileSync(path.join(REPO, 'src/lib/external-editor.js'), 'utf8')) && /content: '', quiet: true \}\)\) \}\)/.test(fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8')) && DW.includes(`t('${W}')`) && /\+ \(S\.direct \|\| ''\)/.test(DW) && zh.includes(`"${W}": "`) && ja.includes(`"${W}": "`),
      'the route carries the direct write\'s why; the code editor says it in its save status (its «typed after» branch untouched: the if / else whole; typed meanwhile, the words ride after that line), the Doc window keeps it through the chat\'s note; each told unless it asks `quiet` — a closing window, the pane editor and a new empty file do; zh and ja hold the words');
  }
  console.log('⑯ a signal after the count, a temp whose name went before the copy: the file never emptied');
  if (!safeHere) SKIP_SAFE('a signal on the safe road');
  else {
    const plain = (s) => { const f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); return f; };
    // (a) a TERM to the save's shell while the safe road's chgrp runs (the stand-in chgrp signals its parent): the save ENDS there
    const s = scene({ TERM_PARENT: '1' }), f = plain(s), c = cmdOf(f, 'abc131'), r = run(c, s, NEW);
    const GOES_ON = cut(c, `trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"; exit 1' HUP INT TERM`, `trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"' HUP INT TERM`);
    const FIRST = cut(GOES_ON, 'if ! cat <&3 > "$f"; then', 'if ! cat -- "$t" > "$f"; then');   // the unit's first text: both (stale-pins: kept — the RED)
    const s1 = scene({ TERM_PARENT: '1' }), f1 = plain(s1), r1 = run(GOES_ON.split(s.d).join(s1.d), s1, NEW);
    const s2 = scene({ TERM_PARENT: '1' }), f2 = plain(s2), r2 = run(FIRST.split(s.d).join(s2.d), s2, NEW);
    ok(r.rc !== 0 && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && !s.log().some((l) => /^mv /.test(l))
      && s1.log().some((l) => /^mv /.test(l)) && fs.readFileSync(f1, 'utf8') === NEW
      && fs.readFileSync(f2, 'utf8') === '' && /VS-SAVE-AGAIN/.test(r2.out),
      'a TERM while the safe road runs: the save ends there (no rename after it), the old file whole, no temp; RED (a trap that only removes the temp, in a copy): the save goes on after the signal (a rename tried; the held bytes still land whole); RED (that trap with the copy that opens the file before its bytes, the unit\'s first text): the file EMPTIED (only a second send could mend it)', { r, r1, r2, log: s.log(), log1: s1.log() });
    // (b) the temp's name gone before the copy (a stand-in mv takes it, then refuses): the counted bytes, held open, copied in whole
    const sb = scene({ MV_EATS: '1' }), fb = plain(sb), ib = ino(fb), cb = cmdOf(fb, 'abc132'), rb = run(cb, sb, NEW);
    const OPENS_FILE_FIRST = cut(cb, 'if ! cat <&3 > "$f"; then', 'if ! cat -- "$t" > "$f"; then');
    const sc = scene({ MV_EATS: '1' }), fc = plain(sc), rc0 = run(OPENS_FILE_FIRST.split(sb.d).join(sc.d), sc, NEW);
    ok(rb.rc === 0 && /VS-SAVE-LOCAL/.test(rb.out) && fs.readFileSync(fb, 'utf8') === NEW && ino(fb) === ib && !temps(sb.d).length
      && fs.readFileSync(fc, 'utf8') === '' && /VS-SAVE-AGAIN/.test(rc0.out),
      'the temp\'s name gone before the copy: the counted bytes, held open, copied into the file whole (the same inode), no temp left; RED (the copy that opens the file before its bytes, in a copy): the file EMPTIED (only a second send could mend it)', { rb, rc0 });
  }
  console.log('⑰ one quoting level, fish-safe: a quote, a backslash, a space, a double quote, a leading dash and ~/ in the file\'s name');
  {
    const odd = 'it\'s a \\x "file".txt', c = cmdOf('/x/' + odd), m = made.get(c);
    const fishSafe = !c.split('"\\\\"').join('').includes('\\') && m.args === `path '/x/it'"'"'s a '"\\\\"'x "file".txt'`;   // a backslash rides only as "\\"
    // RED (the unit's earlier form, rebuilt): the file quoted INSIDE the script and the script quoted again — `\'` inside single quotes
    const q1 = (x) => `'${String(x).replace(/'/g, "'\\''")}'`;
    const asFirst = (cmd, file) => { const mm = made.get(cmd), sc = mm.script.replace('case $1 in home) f=$HOME${2:+/$2} ;; *) f=$2 ;; esac;', `f=${q1(file)};`); if (sc === mm.script) throw new Error('RED\'s anchor gone: the file\'s case line'); return `sh -c ${q1(sc)}`; };
    const shells = ['sh', 'bash', 'zsh', 'fish'], tried = [];
    let all = true;
    for (const shell of shells) {
      if (!real(shell)) { console.log(`  ⊘ SKIP the odd names under a ${shell} login: no ${shell} on this machine (the text fact above stands for it)`); continue; }
      const s = scene(); fs.mkdirSync(path.join(s.d, 'sub dir')); const env = { ...s.e, HOME: s.d };
      const cases = [[path.join(s.d, 'sub dir', odd), path.join(s.d, 'sub dir', odd)], ['~/sub dir/' + odd.replace('.txt', '-2.txt'), path.join(s.d, 'sub dir', odd.replace('.txt', '-2.txt'))], ['-lead.txt', path.join(s.d, '-lead.txt')]];
      for (const [name, where] of cases) {
        const r = cp.spawnSync(shell, ['-c', cmdOf(name, 'abc140')], { encoding: 'utf8', env, input: NEW, cwd: s.d });
        const landed = fs.existsSync(where) && fs.readFileSync(where, 'utf8') === NEW;
        if (!(r.status === 0 && landed)) { all = false; console.log(`    ${shell} «${name}»: rc ${r.status} landed ${landed} ${String(r.stderr).slice(0, 200)}`); }
      }
      tried.push(shell);
      if (shell === 'fish') {   // the RED under the login that reads it: the earlier form misparses
        const s0 = scene(); fs.mkdirSync(path.join(s0.d, 'sub dir')); const w0 = path.join(s0.d, 'sub dir', odd);
        const r0 = cp.spawnSync('fish', ['-c', asFirst(cmdOf(w0, 'abc141'), w0)], { encoding: 'utf8', env: { ...s0.e, HOME: s0.d }, input: NEW, cwd: s0.d });
        ok(!(r0.status === 0 && fs.existsSync(w0) && fs.readFileSync(w0, 'utf8') === NEW), 'RED (fish, the earlier form): the name with a quote and a backslash is NOT saved under its name', r0);
      }
    }
    ok(fishSafe && all && tried.includes('sh'), `the file rides as ONE argument, quoted once, every backslash as "\\\\" outside single quotes (fish reads \\' and \\\\ inside them); saved under its own name by ${tried.join(', ')} — an absolute name with a quote / a backslash / a space / a double quote, a ~/ name, a leading dash; RED (fish, where present): the earlier form not saved under its name`, { args: m.args });
  }
  console.log('⑱ no room on that machine: a temp that cannot take the bytes, a copy into the file that runs out — the bytes go ONCE more by the direct write');
  if (!procHere) console.log('  ⊘ SKIP no room: this machine has no /proc descriptors for the full-disk stand-in');
  else {
    // (a) the temp full: the file never touched, the temp gone, the second send lands it
    const s = scene({ CAT_FULL: 'temp' }), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const c = cmdOf(f, 'abc133'), r = run(c, s, NEW);
    const NO_AGAIN = cut(c, 'if ! cat > "$t"; then p=$(cnt "$t" 2>/dev/null); rm -f -- "$t"; own=; h=0; [ ! -f "$f" ] || h=$(fkb); if [ -n "$bs" ]; then [ "$n" -le $(( ${p:-0} + ${h:-0} * 1024 )) ] || noroom; else room || noroom; fi; echo "VS-SAVE-AGAIN no-room ${p:-0}"; exit 0; fi', 'cat > "$t"');
    const s0 = scene({ CAT_FULL: 'temp' }), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); const r0 = run(NO_AGAIN.split(s.d).join(s0.d), s0, NEW);
    const sa = scene({ CAT_FULL: 'temp' }), fa = path.join(sa.d, 'notes.txt'); fs.writeFileSync(fa, OLD); const aa = await fsrOf(sa)._sshWrite('m9', fa, Buffer.from(NEW));
    ok(r.rc === 0 && /VS-SAVE-AGAIN no-room/.test(r.out) && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && r0.rc !== 0 && fs.readFileSync(f0, 'utf8') === OLD
      && aa.road === 'direct' && aa.inPlace === 'no-room' && fs.readFileSync(fa, 'utf8') === NEW && !temps(sa.d).length && sends(sa) === 2,
      `a temp that cannot take the bytes: the file untouched, the temp removed, «again»; the real road sends them once more by the direct write (${JSON.stringify(aa)}), said once; RED (no second send, in a copy): REFUSED — a save the release made`, { r, r0, aa });
    // (b) the copy into the file runs out (a rename refused sends it the copy road): the temp gone, the second send mends the file
    const t = scene({ CAT_FULL: 'copy', MV_FAIL: '1' }), g = path.join(t.d, 'notes.txt'); fs.writeFileSync(g, OLD); const cg = cmdOf(g, 'abc134'), rg = run(cg, t, NEW);
    const COPY_EXIT = cut(cg, 'if ! cat <&3 > "$f"; then copying=; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi;', 'cat <&3 > "$f" || exit 1;');
    const t0 = scene({ CAT_FULL: 'copy', MV_FAIL: '1' }), g0 = path.join(t0.d, 'notes.txt'); fs.writeFileSync(g0, OLD); const rg0 = run(COPY_EXIT.split(t.d).join(t0.d), t0, NEW);
    const tb = scene({ CAT_FULL: 'copy', MV_FAIL: '1' }), gb = path.join(tb.d, 'notes.txt'); fs.writeFileSync(gb, OLD); const ab = await fsrOf(tb)._sshWrite('m9', gb, Buffer.from(NEW));
    ok(rg.rc === 0 && /VS-SAVE-AGAIN torn/.test(rg.out) && !temps(t.d).length && rg0.rc !== 0 && fs.readFileSync(g0, 'utf8').length === 100
      && ab.road === 'direct' && ab.inPlace === 'torn' && fs.readFileSync(gb, 'utf8') === NEW && !temps(tb.d).length && sends(tb) === 2,
      `a copy into the file that runs out: the temp removed (its room back), «again»; the real road's second send mends the file (${JSON.stringify(ab)}); RED (the copy's failure an exit, the unit's last form): the file left TORN at 100 of ${N} bytes, never mended`, { rg, rg0, ab });
  }
  console.log('⑲ a write-only file of ours, a sync that must read the file (BusyBox): the temp synced before its mode goes back; the file synced only when it can be read');
  if (isRoot) console.log('  ⊘ SKIP a write-only file: this run is root (it reads every file)');
  else if (!safeHere) SKIP_SAFE('a write-only file by the safe road');
  else {
    const wo = (s) => { const f = path.join(s.d, 'drop.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(f, 0o200); return f; };
    const s = scene({ SYNC_RDONLY: '1' }), f = wo(s), c = cmdOf(f, 'abc135'), r = run(c, s, NEW); const mode = modeOf(f);
    const CHMOD_FIRST = cut(c, '[ ! -r "$t" ] || sync_file "$t" || sok=; if [ -n "$sok" ] && { [ "$safe" = new ] || { chmod "$o" "$t" && { [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; }; }; }; then', 'if { [ "$safe" = new ] || { chmod "$o" "$t" && { [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; }; }; } && sync_file "$t"; then');
    const s0 = scene({ SYNC_RDONLY: '1' }), f0 = wo(s0), r0 = run(CHMOD_FIRST.split(s.d).join(s0.d), s0, NEW);
    const s1 = scene({ SYNC_RDONLY: '1', MV_FAIL: '1' }), f1 = wo(s1), c1 = cmdOf(f1, 'abc136'), r1 = run(c1, s1, NEW);
    const SYNC_ANY = cut(c1, 'if [ -f "$f" ] && [ -r "$f" ]; then sync_file "$f" || true; fi; echo VS-SAVE-LOCAL', 'if [ -f "$f" ]; then sync_file "$f" || exit 1; fi; echo VS-SAVE-LOCAL');
    const s2 = scene({ SYNC_RDONLY: '1', MV_FAIL: '1' }), f2 = wo(s2), r2 = run(SYNC_ANY.split(s1.d).join(s2.d), s2, NEW);
    const j0 = ino(f0);
    ok(r.rc === 0 && /VS-SAVE-SAFE/.test(r.out) && mode === 0o200 && readAs(f) === NEW && r0.rc === 0 && /VS-SAVE-LOCAL/.test(r0.out) && /Permission denied/.test(r0.err) && readAs(f0) === NEW && ino(f0) === j0
      && r1.rc === 0 && /VS-SAVE-LOCAL/.test(r1.out) && readAs(f1) === NEW && r2.rc !== 0 && readAs(f2) === NEW,
      'a write-only file (0200): saved by the safe road, its mode 0200 back; copied in where a rename is refused, its unreadable sync skipped; REDS (in copies): the chmod before the sync — the safe road lost (its sync cannot read the temp: copied in place instead); the file synced unreadable — «not saved» though its new bytes landed', { r, r0, r1, r2 });
  }
  console.log('⑳ a channel closed under the save (no signal reaches a session without a terminal: its output pipes are gone): the EXIT trap still removes the temp');
  {
    const closed = (cmd, s, input) => new Promise((resolve) => { const ch = cp.spawn('sh', ['-c', cmd], { env: s.e, stdio: ['pipe', 'pipe', 'pipe'] }); ch.stdout.destroy(); ch.stderr.destroy(); ch.on('close', (code, sig) => resolve({ code, sig })); ch.stdin.end(input); });
    const s = scene(), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const c = cmdOf(f, 'abc137'), r = await closed(c, s, NEW.slice(0, 200));
    const NO_PIPE = cut(c, "trap '' PIPE\n", '');
    const s0 = scene(), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); const r0 = await closed(NO_PIPE.split(s.d).join(s0.d), s0, NEW.slice(0, 200));
    ok(fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && r.code === 1 && fs.readFileSync(f0, 'utf8') === OLD && temps(s0.d).length === 1 && (r0.sig === 'SIGPIPE' || r0.code === 128 + os.constants.signals.SIGPIPE),
      `200 bytes, then the channel closed: refused, the old file whole, NO temp left (rc ${r.code}); RED (SIGPIPE not ignored, in a copy): its words to the closed channel kill it by SIGPIPE (${r0.sig || 'its shell says ' + r0.code}) before its EXIT trap — a temp left in the person's folder`, { r, r0 });
  }
  console.log('㉑ a read-only file of ours: refused as at the release, never a rename over it');
  if (isRoot) console.log('  ⊘ SKIP a read-only file: this run is root (it writes every file)');
  else if (!safeHere) SKIP_SAFE('a read-only file\'s RED (a rename the guard stops)');
  else {
    const ro = (s) => { const f = path.join(s.d, 'keep.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(f, 0o444); return f; };
    const s = scene(), f = ro(s); let e = null; try { await fsrOf(s)._sshWrite('m8', f, Buffer.from(NEW)); } catch (x) { e = x; }
    const c = cmdOf(f, 'abc138'), NO_WOK = cut(c, ' && [ -w "$f" ]', '');
    const s0 = scene(), f0 = ro(s0), r0 = run(NO_WOK.split(s.d).join(s0.d), s0, NEW);
    const s1 = scene(), f1 = ro(s1), r1 = run(RELEASE(f1), s1, NEW);
    ok(e && /Permission denied/.test(String(e.message)) && readAs(f) === OLD && r1.rc !== 0 && readAs(f1) === OLD && r0.rc === 0 && /VS-SAVE-SAFE/.test(r0.out) && readAs(f0) === NEW,
      `a read-only file (0444): refused with that machine's words («${String(e && e.message).trim().slice(0, 90)}»), the old file whole — as the release's write refused it; RED (the «writable» guard cut, in a copy): renamed over, its new bytes in`, { e: e && e.message, r0, r1 });
  }
  console.log('㉒ the file changed on that machine while the save was on its way (a newer save landed): refused, the newer one stands');
  if (!safeHere) SKIP_SAFE('a changed file on the safe road');
  else {
    const s = scene(), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); s.e.SWAP_DURING_SYNC = f; const c = cmdOf(f, 'abc139'), r = run(c, s, NEW);
    const NO_CHECK = cut(c, '[ -n "$still" ] || { echo "the file changed on that machine while this save was on its way: not saved, save again" >&2; exit 1; }; ', '');
    const s0 = scene(), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); s0.e.SWAP_DURING_SYNC = f0; const r0 = run(NO_CHECK.split(s.d).join(s0.d), s0, NEW);
    ok(r.rc !== 0 && /changed on that machine/.test(r.err) && fs.readFileSync(f, 'utf8') === 'a newer save\n' && !temps(s.d).length && r0.rc === 0 && fs.readFileSync(f0, 'utf8') === NEW,
      'a newer save landed while this one synced its temp: this one refused, said («save again»), the newer bytes stand, no temp; RED (no re-check, in a copy): the older bytes renamed over the newer', { r, r0 });
  }
  console.log('㉓ the bounds: one 30 s for a save and its sends; the device\'s door inside it; the device line\'s room counts the save\'s own words');
  {
    const RFS = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), AGS = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8'), CLS = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
    ok(/const deadline = Date\.now\(\) \+ SSH_WRITE_MS;/.test(RFS) && /const leftMs = Math\.max\(0, deadline - Date\.now\(\)\);/.test(RFS) && /\}, SSH_WRITE_MS\);/.test(RFS) && /const left = leftMs < SSH_WRITE_MS \? setTimeout\(\(\) => \{ ended = true; try \{ child\.kill\('SIGTERM'\); \} catch \{ \} \}, leftMs\) : null;/.test(RFS) && /clearTimeout\(bound\); clearTimeout\(left\);/.test(RFS)
      && /: saveTmp \? 14000 : 12000;/.test(AGS) && /tmpName: saveTmp/.test(AGS) && /runFs\('rm', \{ path: path\.join\(path\.dirname\(p\), saveTmp\) \}, 5000\)\.catch/.test(AGS) && !/fs\.realpathSync\(p\)\); \} catch \{ \} for \(const d of dirs\)/.test(AGS)
      && RF.secondSendFits({ n: 1000, moved: 1000, tookMs: 100, leftMs: 29000 }) && !RF.secondSendFits({ n: 4000, moved: 1000, tookMs: 5000, leftMs: 20000 }) && !RF.secondSendFits({ n: 10, moved: 10, tookMs: 1, leftMs: 500 }) && RF.secondSendFits({ n: 10, moved: 0, tookMs: 0, leftMs: 29000 })
      && /const extra = save \? \{ save: true \} : \{\};/.test(CLS) && /data64: '', by, \.\.\.extra, id: 2 \*\* 31/.test(CLS) && /data64: b\.toString\('base64'\), by, \.\.\.extra \}\)/.test(CLS),
      'ONE 30 s bound for a save over ssh, its two sends included (r2222 (4): the hub answers within its own 30 s); the device\'s door 14 s, so two in its queue answer inside the hub\'s 30 s wait, its temp named by the daemon and removed after a worker the pool ends — through the pool, never sync fs on the daemon\'s loop; a second send only where the bound\'s rest carries it at the first send\'s pace; the room a device line leaves the bytes counts «save»');
  }
  console.log('㉔ no room even for the release\'s own write: refused, the file as it was — never a second send that would tear it; measured where it can be');
  if (!procHere) console.log('  ⊘ SKIP no room: this machine has no /proc descriptors for the full-disk stand-in');
  else {
    const BIG = 'a line the person typed, long enough to outgrow its block\n'.repeat(400), NB = Buffer.byteLength(BIG);
    // (a) the temp beside the file took 100 bytes and no more; df says plenty (a QUOTA it cannot see): the measure refuses
    const s = scene({ CAT_FULL: 'temp', DF_AVAIL: '100000' }), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const c = cmdOf(f, 'abc142', IS.SYNC_FILE, null, NB), r = run(c, s, BIG);
    const BY_DF = cut(c, '[ "$n" -le $(( ${p:-0} + ${h:-0} * 1024 )) ] || noroom;', 'room || noroom;');
    const s0 = scene({ CAT_FULL: 'temp', DF_AVAIL: '100000' }), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); const r0 = run(BY_DF.split(s.d).join(s0.d), s0, BIG);
    ok(r.rc !== 0 && /could not hold the new bytes/.test(r.err) && !/AGAIN/.test(r.out) && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && /VS-SAVE-AGAIN no-room/.test(r0.out),
      `the temp took 100 of ${NB} bytes, df says room: the release's own write could not fit either (100 + the file's own block < ${NB}) — refused, the file as it was; RED (df's word instead of the measure, in a copy): a second send asked that would tear the file at the quota`, { r, r0 });
    // (b) the copy road (a rename refused) where the copy would not fit: the temp beside it removed proves the direct write fits — again, untouched
    const t = scene({ MV_FAIL: '1', DF_AVAIL: '0', CAT_FULL: 'copy' }), g = path.join(t.d, 'notes.txt'); fs.writeFileSync(g, OLD); const cg = cmdOf(g, 'abc143', IS.SYNC_FILE, null, NB), rg = run(cg, t, BIG);
    const NO_CHECK_B = cut(cg, 'if ! room; then exec 3<&-; rm -f -- "$t"; own=; [ -n "$bs" ] || noroom; [ -z "$nf" ] || rm -f -- "$f"; echo "VS-SAVE-AGAIN no-room $n"; exit 0; fi', ':');
    const t0 = scene({ MV_FAIL: '1', DF_AVAIL: '0', CAT_FULL: 'copy' }), g0 = path.join(t0.d, 'notes.txt'); fs.writeFileSync(g0, OLD); const rg0 = run(NO_CHECK_B.split(t.d).join(t0.d), t0, BIG);
    ok(rg.rc === 0 && /VS-SAVE-AGAIN no-room/.test(rg.out) && fs.readFileSync(g, 'utf8') === OLD && !temps(t.d).length && fs.readFileSync(g0, 'utf8').length === 100 && /VS-SAVE-AGAIN torn/.test(rg0.out),
      'the copy would not fit beside its temp: the temp removed, «again» — the file untouched, the direct write sure to fit; RED (that check cut, in a copy): the copy run, the file TORN at 100 bytes', { rg, rg0 });
    // (f) a new file the copy road made empty, then no room: removed again — never an empty file said «as it was»
    const u2 = scene({ MV_FAIL: '1', DF_AVAIL: '0' }), nfile = path.join(u2.d, 'fresh.txt'), ru2 = run(cmdOf(nfile, 'abc149', IS.SYNC_FILE, null, NB), u2, BIG);
    ok(ru2.rc === 0 && /VS-SAVE-AGAIN no-room/.test(ru2.out) && !fs.existsSync(nfile) && !temps(u2.d).length,
      'a new file whose copy would not fit: the empty file the copy road made removed again with the temp, «again» (the direct write makes it whole)', ru2);
    // (c)-(e) the direct road with NO temp possible (a folder it may not write, no temp folder): df decides
    if (isRoot) console.log('  ⊘ SKIP the no-temp direct road: this run is root (every folder is writable to it)');
    else {
      const noTemp = (env) => { const q = scene({ TMPDIR: '/nonexistent-folder-of-this-suite', ...env }), dir = path.join(q.d, 'ro'); fs.mkdirSync(dir); const h = path.join(dir, 'notes.txt'); fs.writeFileSync(h, OLD); fs.chmodSync(dir, 0o555); return { q, dir, h }; };
      const go = (o, cmd) => { const r1 = run(cmd ? cmd(o.h) : cmdOf(o.h, 'abc144', IS.SYNC_FILE, null, NB), o.q, BIG); fs.chmodSync(o.dir, 0o755); return { r1, body: fs.readFileSync(o.h, 'utf8') }; };
      const full = go(noTemp({ DF_AVAIL: '0' }));
      const neg = go(noTemp({ DF_AVAIL: '-50' }));
      const NO_SIGN = (h) => cut(cmdOf(h, 'abc144', IS.SYNC_FILE, null, NB), 'case "${a#-}:$h" in', 'case "$a:$h" in');
      const negRed = go(noTemp({ DF_AVAIL: '-50' }), NO_SIGN);
      const root = go(noTemp({ DF_AVAIL: '0', DF_USED: '100', ID_U: '0' }));
      const NO_RESERVE = (h) => cut(cmdOf(h, 'abc144', IS.SYNC_FILE, null, NB), 'if [ "$(id -u)" = 0 ] && [ -n "${2-}" ]; then a=$(( $1 - $2 )); fi; ', '');
      const rootRed = go(noTemp({ DF_AVAIL: '0', DF_USED: '100', ID_U: '0' }), NO_RESERVE);
      ok(full.r1.rc !== 0 && /could not hold/.test(full.r1.err) && full.body === OLD && neg.r1.rc !== 0 && neg.body === OLD && negRed.body === BIG
        && root.r1.rc === 0 && /VS-SAVE-DIRECT no-temp/.test(root.r1.out) && root.body === BIG && rootRed.r1.rc !== 0 && rootRed.body === OLD,
        'no temp anywhere: no room (df 0) — refused, the file as it was; a NEGATIVE «Available» (a BSD disk past its minfree) refused too; a root login writes into its reserve (1024-blocks less Used): saved, as the release; REDS (in copies): the sign not read — fails open, the bytes written past the room; the reserve not given — root\'s save REFUSED', { full, neg, negRed, root, rootRed });
    }
  }
  console.log('㉕ a sync that fails never turns a save the release made into «not saved»: the copy road says saved; the safe road copies in place, never renames');
  {
    const s = scene({ MV_FAIL: '1' }), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); s.e.SYNC_FAIL_ON = f; const c = cmdOf(f, 'abc146'), r = run(c, s, NEW);
    const REFUSES = cut(c, 'if [ -f "$f" ] && [ -r "$f" ]; then sync_file "$f" || true; fi; echo VS-SAVE-LOCAL', 'if [ -f "$f" ] && [ -r "$f" ]; then sync_file "$f" || exit 1; fi; echo VS-SAVE-LOCAL');
    const s0 = scene({ MV_FAIL: '1' }), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); s0.e.SYNC_FAIL_ON = f0; const r0 = run(REFUSES.split(s.d).join(s0.d), s0, NEW);
    ok(r.rc === 0 && /VS-SAVE-LOCAL/.test(r.out) && readAs(f) === NEW && r0.rc !== 0 && readAs(f0) === NEW,
      'the copy road: the bytes landed, the file\'s sync failed (EIO): saved, as the release said it; RED (the sync a refusal, in a copy): «not saved» over a file that holds the new bytes', { r, r0 });
    if (!safeHere) SKIP_SAFE('a failed sync on the safe road');
    else {
      const t = scene({ SYNC_FAIL_ON: '.vs-save-' }), g = path.join(t.d, 'notes.txt'); fs.writeFileSync(g, OLD); const i0 = ino(g), cg = cmdOf(g, 'abc147'), rg = run(cg, t, NEW);
      const REFUSES2 = cut(cg, '[ ! -r "$t" ] || sync_file "$t" || sok=;', '[ ! -r "$t" ] || sync_file "$t" || exit 1;');
      const t0 = scene({ SYNC_FAIL_ON: '.vs-save-' }), g0 = path.join(t0.d, 'notes.txt'); fs.writeFileSync(g0, OLD); const rg0 = run(REFUSES2.split(t.d).join(t0.d), t0, NEW);
      ok(rg.rc === 0 && /VS-SAVE-LOCAL/.test(rg.out) && readAs(g) === NEW && ino(g) === i0 && !temps(t.d).length && rg0.rc !== 0 && readAs(g0) === OLD,
        'the safe road: the temp\'s sync failed — never renamed (an unsynced temp over the file), copied in place (the same inode), saved; RED (the failed sync a refusal, in a copy): a save the release made REFUSED', { rg, rg0 });
    }
  }
  console.log('㉖ a rename said failed that did happen (an NFS retransmit): SAFE, never a copy of the file onto itself');
  if (!safeHere) SKIP_SAFE('a rename that lies');
  else {
    const s = scene({ MV_LIES: '1' }), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const c = cmdOf(f, 'abc148'), r = run(c, s, NEW);
    const NO_LOOK = cut(c, '[ "$(ino "$f")" != "$ti" ] || { own=; echo VS-SAVE-SAFE; exit 0; }; ', '');
    const s0 = scene({ MV_LIES: '1' }), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); const r0 = run(NO_LOOK.split(s.d).join(s0.d), s0, NEW);
    ok(r.rc === 0 && /VS-SAVE-SAFE/.test(r.out) && readAs(f) === NEW && !temps(s.d).length && r0.rc === 0 && readAs(f0) === '',
      'mv renamed and said it failed: the file\'s inode is the counted temp\'s — SAFE, the new bytes in; RED (that look cut, in a copy): the copy road copies the file onto itself — EMPTIED', { r, r0 });
  }
} finally { try { fs.chmodSync(path.join(ROOT, 'dev'), 0o755); } catch { } fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
