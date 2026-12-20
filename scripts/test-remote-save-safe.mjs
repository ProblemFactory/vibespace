#!/usr/bin/env node
// test-remote-save-safe — B-bcb8's save unit (lane bl-scratch, 主开发 r5816 / r5824 / r5900): A DROPPED LINK NEVER TOUCHES A PERSON's FILE.
// A save over ssh takes the SAFE ROAD (a closed temp, counted, the mode and group put back, synced, renamed) for a new or plain file;
// every other case copies the COUNTED temp INTO the file on that machine (its inode, links, label and owner stand); only a machine
// with no temp at all writes directly, said once a machine in a hub's run. FAST: the ONE command (B-3972 unit 2: the one builder's — src/remote-shell.js saveScriptOf / saveArgsOf through src/remote-command.js)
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
import { mutantCopies } from './mutant-copy.mjs';
import { endChild } from './lib/ends-by-identity.mjs';   // r6238 (A): the hang-up goes by the handle's own identity (the kill law)

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const RS = require(path.join(REPO, 'src/remote-shell.js')), RF = require(path.join(REPO, 'src/remote-fs.js')), IS = require(path.join(REPO, 'src/install-slot.js'));
const RC = require(path.join(REPO, 'src/remote-command.js')), REL = require(path.join(REPO, 'scripts/fixtures/remote-save-release.cjs'));   // B-3972 unit 2: the one builder; the release's save, frozen (the oracle of ㊱)
const ROOT = scratch('remote-save-safe');
const MC = mutantCopies('remote-save-safe', REPO);
const real = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const stub = (name, body) => { fs.writeFileSync(path.join(BIN, name), `#!/bin/sh\n${body}\n`); fs.chmodSync(path.join(BIN, name), 0o755); };
stub('sync', 'if [ "$1" = --help ]; then echo "  -d, --data             sync only file data, no unneeded metadata"; echo "  -f, --file-system      sync the file systems that contain the files"; exit 0; fi; echo "sync $*" >> "$LOG"; if [ -n "$SYNC_RDONLY" ] && [ ! -r "$3" ]; then echo "sync: can\'t open \'$3\': Permission denied" >&2; exit 1; fi; if [ -n "$SWAP_DURING_SYNC" ]; then case "$3" in *.vs-save-*) printf "a newer save\\n" > "$SWAP_DURING_SYNC.n" && ' + JSON.stringify(real('mv')) + ' -f -- "$SWAP_DURING_SYNC.n" "$SWAP_DURING_SYNC" ;; esac; fi; if [ -n "$SYNC_FAIL_ON" ]; then case "$*" in *"$SYNC_FAIL_ON"*) echo "sync: error syncing \'$*\': Input/output error" >&2; exit 1 ;; esac; fi; exit 0');
stub('mv', `echo "mv $*" >> "$LOG"; if [ -n "$MV_LIES" ]; then ${real('mv')} "$@"; echo "mv: cannot move: No such file or directory" >&2; exit 1; fi; [ -z "$MV_EATS" ] || { rm -f -- "$3"; echo "mv: cannot move: Device or resource busy" >&2; exit 1; }; [ -z "$MV_FAIL" ] || { echo "mv: cannot move: Device or resource busy" >&2; exit 1; }; exec ${real('mv')} "$@"`);
stub('chgrp', `[ -z "$ORDER_LOG" ] || echo "chgrp" >> "$LOG"; [ -z "$TERM_PARENT" ] || kill -TERM "$PPID"; [ -z "$CHGRP_FAIL" ] || exit 1; if [ -n "$SWAP_AT_CHGRP" ]; then printf "a newer save\\n" > "$SWAP_AT_CHGRP.n" && ${real('mv')} -f -- "$SWAP_AT_CHGRP.n" "$SWAP_AT_CHGRP"; fi; exec ${real('chgrp')} "$@"`);
stub('chmod', `[ -z "$ORDER_LOG" ] || echo "chmod" >> "$LOG"; exec ${real('chmod')} "$@"`);
stub('uname', `if [ -n "$UNAME" ]; then echo "$UNAME"; else exec ${real('uname')} "$@"; fi`);
// ls: OTHER_OWNED shows another owner (4242); MARKED shows an alternate access mark («+»); BUSYBOX_LS answers --help as BusyBox's
// (its ls never shows an ACL); else the machine's own. `ls -lnid` puts the inode first (POSIX ls -i)
stub('ls', `ino() { ${real('ls')} -id -- "$1" | awk '{print $1}'; }; if [ "$1" = --help ] && [ -n "$BUSYBOX_LS" ]; then echo "BusyBox v1.36.1 (2023-01-03 00:00:00 UTC) multi-call binary." >&2; exit 1; elif [ "$1" = -lnd ] && [ -n "$DIR_MARKED" ] && [ "$3" = "$DIR_MARKED" ]; then echo "drwxr-xr-x+ 2 $(id -u) $(id -g) 4096 Jan  1 00:00 $3"; elif [ "$1" = -lnid ] && [ -n "$OTHER_OWNED" ] && [ "$3" = "$OTHER_OWNED" ]; then echo "$(ino "$3") -rw-rw-rw- 1 4242 $(id -g) 4 Jan  1 00:00 $3"; elif [ "$1" = -lnid ] && [ -n "$MARKED" ] && [ "$3" = "$MARKED" ]; then echo "$(ino "$3") -rw-r--r--+ 1 $(id -u) $(id -g) 4 Jan  1 00:00 $MARKED"; else exec ${real('ls')} "$@"; fi`);
// getfattr: XATTR names a file that holds a user xattr; GF_FAIL a getfattr that fails; else the machine's own where it has one (else a working one that finds no mark: exit 0, nothing)
stub('getfattr', `if [ -n "$XATTR" ] && [ "$4" = "$XATTR" ]; then printf '# file: %s\\nuser.xdg.origin.url\\n' "$4"; exit 0; fi; if [ -n "$GF_FAIL" ]; then exit 1; fi; ${real('getfattr') ? `exec ${real('getfattr')} "$@"` : 'exit 0'}`);   // GF_FAIL: a getfattr that fails saying nothing (a file system without xattrs); where the machine has none: a working one that finds no mark
// cat: CAT_FULL=temp — a write into a .vs-save- temp stops at 100 bytes, full; CAT_FULL=copy — the copy FROM a temp into the file
// stops at 100 bytes, full (Linux /proc names each descriptor); CAT_FULL=same — the copy refills exactly SAME_N bytes, its time put
// back to 2000 (a coarse clock), then a quota; CAT_DIRECT_FAIL — the hub's DIRECT write (no temp at either end) stops at 100 bytes; else
// the machine's own; CAT_DIRECT_SLOW=<turns> — the hub's DIRECT write writes 100 bytes, then waits for a FACT (the channel closed:
// $LOG.cut; or the leg's go: $GO_MARK), at most that many 50 ms turns (a counted ceiling, never the judge), then the rest
stub('cat', `if [ -n "$TERM_COPY" ]; then i=$(readlink /proc/$$/fd/0 2>/dev/null); case "$i" in *.vs-save-*) kill -TERM "$PPID" ;; esac; fi; if [ -n "$CAT_FULL" ]; then o=$(readlink /proc/$$/fd/1 2>/dev/null); i=$(readlink /proc/$$/fd/0 2>/dev/null); case "$CAT_FULL:$o" in temp:*.vs-save-*) head -c 100; echo "cat: write error: No space left on device" >&2; exit 1 ;; esac; case "$CAT_FULL:$i" in copy:*.vs-save-*) head -c 100; echo "cat: write error: No space left on device" >&2; exit 1 ;; same:*.vs-save-*) head -c "$SAME_N"; touch -d '2000-01-01 00:00:00' "$o"; echo "cat: write error: Disk quota exceeded" >&2; exit 1 ;; esac; fi; if [ -n "$CAT_DIRECT_FAIL" ]; then o=$(readlink /proc/$$/fd/1 2>/dev/null); i=$(readlink /proc/$$/fd/0 2>/dev/null); case "$o$i" in *.vs-save-*) ;; *) if [ -f "$o" ]; then head -c 100; echo "cat: write error: Disk quota exceeded" >&2; exit 1; fi ;; esac; fi; if [ -n "$CAT_DIRECT_DIE" ]; then o=$(readlink /proc/$$/fd/1 2>/dev/null); i=$(readlink /proc/$$/fd/0 2>/dev/null); case "$o$i" in *.vs-save-*) ;; *) if [ -f "$o" ]; then head -c 100; kill -KILL "$PPID"; exit 1; fi ;; esac; fi; if [ -n "$CAT_DIRECT_SLOW" ]; then o=$(readlink /proc/$$/fd/1 2>/dev/null); i=$(readlink /proc/$$/fd/0 2>/dev/null); case "$o$i" in *.vs-save-*) ;; *) if [ -f "$o" ]; then head -c 100; echo "slow ppid=$PPID" >> "$LOG.d"; k=0; while [ ! -e "$LOG.cut" ] && [ ! -e "$GO_MARK" ] && [ "$k" -lt "$CAT_DIRECT_SLOW" ]; do sleep 0.05; k=$((k + 1)); done; if [ -e "$LOG.cut" ]; then echo "the channel closed: cut" >> "$LOG.d"; exit 1; fi; echo "go after $k turns" >> "$LOG.d"; fi ;; esac; fi; exec ${real('cat')} "$@"`);
stub('ssh', 'echo "ssh" >> "$LOG"; n=$(grep -c . "$LOG"); while [ $# -gt 0 ] && [ "$1" != -- ]; do shift; done; shift; if [ -n "$SSH_ALL_255" ]; then exit 255; fi; if [ -n "$SSH_TERM_CUTS" ]; then c=; trap \'echo "term c=$c" >> "$LOG.d"; : > "$LOG.cut"; [ -z "$c" ] || kill -KILL "$c" 2>/dev/null; exit 143\' TERM; exec 3<&0; /bin/sh -c "$1" <&3 3<&- & c=$!; wait "$c"; exit $?; fi; if [ -n "$SSH_NOWORD" ]; then exit 0; fi; if [ -n "$SSH_SECOND_255" ] && [ "$n" -ge 2 ]; then /bin/sh -c "$1"; exit 255; fi; exec /bin/sh -c "$1"');   // SSH_SECOND_255: the second send runs, then ssh ends 255 (a link that dropped); SSH_ALL_255: ssh refuses before any session (255, nothing ran); SSH_NOWORD: a session that ends 0 and runs nothing (a forced command); SSH_TERM_CUTS: the hub's TERM closes «the channel»: a mark ($LOG.cut) the direct write's stand-in reads — it ends there, its bytes cut (no signal to any group)
// df: DF_AVAIL answers that many 1K blocks free (its file system's name holds a space, as a Mac's «map auto_home»); else the machine's own
stub('df', `if [ -n "$DF_NOBLOCKS" ]; then echo "Filesystem 1024-blocks Used Available Capacity Mounted on"; echo "fuse 0 0 0 0% /"; exit 0; fi; if [ -n "$DF_BASE" ]; then k=0; for x in "$TMPDIR"/.vs-save-*; do [ -f "$x" ] && k=$(( k + ($(${real('wc')} -c < "$x") + 1023) / 1024 )); done; echo "Filesystem 1024-blocks Used Available Capacity Mounted on"; echo "map stand-in 100000 100 $((DF_BASE - k)) 50% /"; exit 0; fi; if [ -n "$DF_AVAIL" ]; then echo "Filesystem 1024-blocks Used Available Capacity Mounted on"; echo "map stand-in 1000 \${DF_USED:-1000} $DF_AVAIL 100% /"; exit 0; fi; exec ${real('df')} "$@"`);
// du: DU_ZERO answers 0 blocks for any file (a compressed or deduplicating file system: bytes but no blocks); else the machine's own
stub('du', `if [ -n "$DU_ZERO" ]; then echo "0 $3"; exit 0; fi; exec ${real('du')} "$@"`);
// expr: EXPR_GONE answers as a machine that has no expr (its shell's «not found», 127); else the machine's own (r14473 (1))
stub('expr', `if [ -n "$EXPR_GONE" ]; then echo "expr: not found" >&2; exit 127; fi; exec ${real('expr')} "$@"`);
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
// every command this suite builds, by its text: the save's FIXED script and its five values (B-3972 unit 2: the one builder's command —
// src/remote-shell.js saveScriptOf / saveArgsOf through src/remote-command.js). A RED copy edits the script itself, then builds it in the
// builder's own shape (formOf: one quoting, every value an encoded argument; a copy may hold what the builder refuses, a «!», as it
// runs only under this suite's sh). A scene's folder rides verbatim in its encoded argument (a red moves its command to its own scene by
// its text), so the scratch root must stay in the builder's kept alphabet — said by name, never a red that silently ran in another scene
if (!/^[A-Za-z0-9._/-]+$/.test(ROOT)) throw new Error(`the scratch root ${JSON.stringify(ROOT)} holds a character the builder encodes: a red could not move its command to its own scene`);
const made = new Map();
const formOf = (script, args) => `sh -c ${RC.quoteScript(script)} sh${args.map((a) => ` '${RC.encodeArg(a)}'`).join('')}`;
const cmdOf = (file, rnd = 'abc123', syncFile = IS.SYNC_FILE, direct = null, bytes = N) => {
  const script = RS.saveScriptOf({ syncFile }), args = RS.saveArgsOf({ file, bytes, rnd, direct }), c = RC.remoteCommand(script, args);
  if (c !== formOf(script, args) || !RC.isBuilt(c)) throw new Error('the save is no longer the one builder\'s sh -c <script> sh <encoded values>');
  made.set(c, { script, args }); return c; };
const cut = (c, from, to) => { const m = made.get(c); if (!m) throw new Error('cut: a command this suite did not build'); if (!m.script.includes(from)) throw new Error(`RED's anchor gone: ${from.slice(0, 60)}`);
  const script = m.script.split(from).join(to), c2 = formOf(script, m.args); made.set(c2, { script, args: m.args }); return c2; };
const RELEASE = (p) => `mkdir -p "$(dirname '${p}')" && cat > '${p}'`;   // the release's ssh write (stale-pins: kept — the RED)
const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;
// a machine that marks every file (an SELinux label: ls shows «.»; or any xattr getfattr lists) never forms the safe road — by design,
// so the legs that need it are skipped BY NAME there; and the full-disk stand-in needs Linux's /proc descriptors
const safeHere = (() => { const f = path.join(ROOT, 'probe-mark'); fs.writeFileSync(f, 'x'); const w = (String(cp.spawnSync(real('ls'), ['-lnd', '--', f], { encoding: 'utf8' }).stdout || '').split(/\s+/)[0] || '').length === 10;
  const gr = real('getfattr') ? cp.spawnSync(real('getfattr'), ['-m', '-', '--', f], { encoding: 'utf8' }) : null, x = gr ? (gr.status === 0 ? String(gr.stdout || '').trim() : 'its getfattr fails') : ''; fs.rmSync(f); return w && !x; })();   // a getfattr that fails is no answer (the script's own rule on Linux)
const procHere = fs.existsSync('/proc/self/fd/1');
const fsrOf = (s, tell = true) => Object.assign(new RF.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => s.e }), { _tellDirect: tell });   // as the write route's view for a page that shows the words
const sends = (s) => s.log().filter((l) => l === 'ssh').length;
const readAs = (p) => { try { fs.chmodSync(p, 0o600); } catch { } return fs.readFileSync(p, 'utf8'); };
const SKIP_SAFE = (what) => console.log(`  ⊘ SKIP ${what}: this machine marks every file (ls -lnd shows a mark, or getfattr lists one) or its getfattr fails — its saves go in place, by design`);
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
      let tries = 0; const go = () => { if (!ready() && ++tries < 500) return setTimeout(go, 10); endChild(c, 'SIGHUP', { group: true }); }; go();   // its own group (detached), signalled only while the child is still ours
      // 主开发 r8973 (a): the child's own «close» is NOT the remover's end. The command is `sh -c <script> sh <file>`: a shell under a
      // shell. Where the outer one stays as the script's parent (it has no trap), it dies at the hang-up at once, and Node says «close»
      // then (stdin is not waited for, the other two are ignored), while the script's shell is still waiting for its cat to end before its HUP trap removes the temp. At a
      // loaded moment the folder was read in that gap (run 2d866ab1c-20261205101107-both, UTC: «tries 5, left .vs-save-abc124»).
      // The leg reads the folder once the save's WHOLE process group has ended (its own group: every shell of it, its trap's rm
      // done), asked by the zero probe and polled with a counted ceiling, never a clock guess
      const groupGone = () => { try { process.kill(-c.pid, 0); return false; } catch (e) { return !!e && e.code === 'ESRCH'; } };
      c.on('close', () => { let waits = 0; const after = () => { if (!groupGone() && ++waits < 500) return setTimeout(after, 10); resolve({ tries, waits, gone: groupGone() }); }; after(); }); });
    const s = scene(), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const { tries, waits, gone } = await hang(cmdOf(f, 'abc124'), s, () => temps(s.d).some((x) => { try { return fs.statSync(path.join(s.d, x)).size > 0; } catch { return false; } }));   // the temp holds bytes: cat runs only after the temp is marked ours (r6035 S5: a signal before that mark leaves it, said)
    const s0 = scene(), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); await hang(RELEASE(f0), s0, () => fs.readFileSync(f0, 'utf8') !== OLD);
    const sc3 = made.get(cmdOf(f, 'abc124')).script, TRAP = `trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"; exit 1' HUP INT TERM`, trapFirst = sc3.indexOf(TRAP) > 0 && sc3.indexOf(TRAP) < sc3.indexOf('mko "$t"') && sc3.includes('} && own=1 && bs=1 ||');
    ok(trapFirst && tries < 500 && gone && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && fs.readFileSync(f0, 'utf8') !== OLD, `a hang-up after 300 bytes: no temp left (its traps stand before the temp is made), the old file whole; RED (the release's write): the file cut to ${fs.readFileSync(f0, 'utf8').length} bytes`, { tries, waits, gone, left: temps(s.d) });
  }
  console.log('④ a rename refused (a file mounted on its own, held open): the counted temp copied INTO the file, never refused');
  {
    const s = scene({ MV_FAIL: '1' }), f = path.join(s.d, 'hosts'); fs.writeFileSync(f, OLD); const i0 = ino(f);
    const c = cmdOf(f, 'abc125'), r = run(c, s, NEW);
    const REFUSES = cut(c, 'copying=1; if { opened=1; cat <&3; } > "$f"; then :; else copying=; if [ -z "$opened" ]; then [ -z "$nf" ] || rm -f -- "$f"; echo "the file could not be opened for the copy: it is as it was" >&2; exit 1; fi; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi;', 'exit 1;');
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
    const NO_RESOLVE = cut(c, 'if [ -L "$f" ]; then', 'if false; then'), NO_LINK = cut(NO_RESOLVE, ' && vs_nt [ -L "$f" ]', '');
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
    const REFUSES = cut(c, 'copying=1; if { opened=1; cat <&3; } > "$f"; then :; else copying=; if [ -z "$opened" ]; then [ -z "$nf" ] || rm -f -- "$f"; echo "the file could not be opened for the copy: it is as it was" >&2; exit 1; fi; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi;', 'exit 1;');
    fs.writeFileSync(f, OLD); const r0 = run(REFUSES, s, NEW); fs.chmodSync(dir, 0o755);
    ok(r.rc === 0 && landed && /VS-SAVE-LOCAL/.test(r.out) && ino(f) === i0 && modeOf(f) === 0o664 && !temps(s.e.TMPDIR).length && r0.rc !== 0 && fs.readFileSync(f, 'utf8') === OLD,
      'a read-only folder: the bytes counted in $TMPDIR, copied into the file (its inode, owner and mode 0664 stand), no temp left; RED (no local copy): REFUSED', { r, r0 });
  }
  console.log('⑦ another user\'s file, ⑧ a second link, ⑨ an access mark, ⑨b an xattr, ⑨c a BusyBox ls, ⑫ a group not kept: copied into the file, never renamed');
  for (const [name, env, guard, to = 'true'] of [['another user\'s file', 'OTHER_OWNED', '[ "$4" = "$(id -u)" ]'], ['a second link', null, '[ "$3" = 1 ]'], ['an access mark', 'MARKED', '[ "${#2}" -eq 10 ]'], ['an xattr (getfattr lists it)', 'XATTR', '{ if [ -n "$gf" ]; then gx=$(getfattr -m - -- "$f" 2>/dev/null) && [ -z "$gx" ]; else [ -z "$(getfattr -m - -- "$f" 2>/dev/null)" ]; fi; }'], ['a getfattr that fails saying nothing (Linux: no answer — the fresh read of the cure, M-6)', 'GF_FAIL', '{ if [ -n "$gf" ]; then gx=$(getfattr -m - -- "$f" 2>/dev/null) && [ -z "$gx" ]; else [ -z "$(getfattr -m - -- "$f" 2>/dev/null)" ]; fi; }', '[ -z "$(getfattr -m - -- "$f" 2>/dev/null)" ]'], ['a BusyBox ls (it shows no ACL)', 'BUSYBOX_LS', '[ -z "$bb" ]'], ['a folder with an ACL mark (its default would reach the temp)', 'DIR_MARKED', '[ "${#dm}" -eq 10 ]'], ['a group not kept', 'CHGRP_FAIL', '{ [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; }'], ['an MSYS / Git Bash shell (its ls shows no Windows ACL)', 'UNAME_MSYS', 'MINGW*|MSYS*|CYGWIN*) bb=1 ;; ', '']]) {
    if (!safeHere) { SKIP_SAFE(`${name}'s RED (a rename the guard stops)`); continue; }
    if (env === 'GF_FAIL' && process.platform !== 'linux') { console.log(`  ⊘ SKIP ${name}: this machine is not Linux (elsewhere getfattr's output alone is read, as before)`); continue; }
    const mk = () => { const s = scene(), f = path.join(s.d, 'shared.txt'); fs.writeFileSync(f, OLD); if (env === 'OTHER_OWNED' || env === 'MARKED' || env === 'XATTR') s.e[env] = f; if (env === 'CHGRP_FAIL' || env === 'BUSYBOX_LS' || env === 'GF_FAIL') s.e[env] = '1'; if (env === 'DIR_MARKED') s.e[env] = s.d; if (env === 'UNAME_MSYS') s.e.UNAME = 'MINGW64_NT-10.0-19045'; if (!env) fs.linkSync(f, path.join(s.d, 'other-name.txt')); return { s, f, i0: ino(f) }; };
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
    // the device's machine HAS getfattr and finds no mark (the test machine may have none: r6035 M1 would then keep every save in place)
    const GF_PRESENT = { spawnSync: (cmd, args, opt) => (cmd === 'getfattr' ? { status: 0, stdout: '', stderr: '' } : cp.spawnSync(cmd, args, opt)) };
    const mk = (src, fsx, cpx = null) => new Function('require', 'Buffer', 'process', `return (${textOf(src)});`)((n) => (n === 'fs' ? fsx : n === './durable-file.js' ? DF : n === 'child_process' ? (cpx || GF_PRESENT) : require(n)), Buffer, process);   // eslint-disable-line no-new-func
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
    const realCp = cp, cpWith = (o) => ({ spawnSync: (cmd, args, opt) => { if (o.busybox && cmd === 'ls' && args[0] === '--help') return { status: 1, stdout: '', stderr: 'BusyBox v1.36.1 (2023-01-03 00:00:00 UTC) multi-call binary.' }; if (o.noGetfattr && cmd === 'getfattr') return { error: Object.assign(new Error('spawnSync getfattr ENOENT'), { code: 'ENOENT' }), status: null, stdout: null, stderr: null }; if (o.xattr && cmd === 'getfattr') return { status: 0, stdout: `# file: ${args[3]}\nuser.xdg.origin.url\n`, stderr: '' }; if (o.dirMark && cmd === 'ls' && args[0] === '-lnd' && args[2] === o.dirMark) return { status: 0, stdout: `drwxr-xr-x+ 2 0 0 4096 Jan  1 00:00 ${args[2]}\n`, stderr: '' }; return GF_PRESENT.spawnSync(cmd, args, opt); } });
    let gk = 0; const guard = (name, from, to, o = {}, link = false) => { const g = path.join(d, `g${++gk}.txt`); fs.writeFileSync(g, OLD); if (link) fs.linkSync(g, g + '.2'); const j0 = ino(g); const w1 = mk(AG, fs, cpWith(o))({ path: g, data64: b64(NEW), save: true });
      const CUT = anchored(AG, from, to, `the device's ${name} guard`), h = path.join(d, `g${++gk}.txt`); fs.writeFileSync(h, OLD); if (link) fs.linkSync(h, h + '.2'); const k0 = ino(h); const w2 = mk(CUT, fs, cpWith(o))({ path: h, data64: b64(NEW), save: true });
      const okk = CUT !== AG && w1.road === 'in-place' && ino(g) === j0 && fs.readFileSync(g, 'utf8') === NEW && w2.road === 'safe' && ino(h) !== k0; if (!okk) console.log(`    the device's ${name}: ${JSON.stringify({ w1, w2, cut: CUT !== AG })}`); return okk; };
    const guards = marked0 || [guard('second link', 'st.nlink === 1 && ', '', {}, true), guard('BusyBox ls', "if (plain) { const h = run('ls', ['--help']); if (!h || /BusyBox/.test(String(h.stdout || '') + String(h.stderr || ''))) plain = false; }", '', { busybox: true }),
      guard('xattr', "if (plain) { const x = run('getfattr', ['-m', '-', '--', file]), seen = !!x && !x.error && (x.status === 0 || !!String(x.stdout || '').trim()); if (seen ? !!String(x.stdout || '').trim() : process.platform === 'linux') plain = false; }", '', { xattr: true }), guard('marked folder', ' && word(dir).length === 10', '', { dirMark: d })].every(Boolean);
    const sw = path.join(d, 'swap.txt'); fs.writeFileSync(sw, OLD); const swapIn = (target) => ({ ...fs, fsyncSync: (fd) => { fs.fsyncSync(fd); fs.writeFileSync(target + '.n', 'a newer save\n'); fs.renameSync(target + '.n', target); } });
    let swCode = null; if (!marked0) { try { mk(AG, swapIn(sw))({ path: sw, data64: b64(NEW), save: true }); } catch (e) { swCode = e.code; } }
    const sw2 = path.join(d, 'swap2.txt'); fs.writeFileSync(sw2, OLD); if (!marked0) { try { mk(anchored(AG, 'strict: true, unchanged, what:', 'strict: true, what:', 'the device\'s unchanged check'), swapIn(sw2))({ path: sw2, data64: b64(NEW), save: true }); } catch { } }
    // no room in place: statfs says nothing free, a second link (in place) and bytes past the file's own blocks — refused, the file as it was
    const roomFs = { ...fs, statfsSync: () => ({ bavail: 0, bfree: 0, bsize: 4096, blocks: 1000 }) }, BIGD = 'x'.repeat(20000);
    const nr = path.join(d, 'nr.txt'); fs.writeFileSync(nr, OLD); fs.linkSync(nr, nr + '.2'); let nrCode = null; try { mk(AG, roomFs)({ path: nr, data64: b64(BIGD), save: true }); } catch (e) { nrCode = e.code; }
    const nr2 = path.join(d, 'nr2.txt'); fs.writeFileSync(nr2, OLD); fs.linkSync(nr2, nr2 + '.2'); try { mk(anchored(AG, 'if (measured && data.length > free + have) throw', 'if (false) throw', 'the device\'s room check'), roomFs)({ path: nr2, data64: b64(BIGD), save: true }); } catch { }
    const noRoomDev = nrCode === 'ENOSPC' && fs.readFileSync(nr, 'utf8') === OLD && fs.readFileSync(nr2, 'utf8') === BIGD;
    // r6035: the device's judgments read through stand-in processes / file systems, each with its RED (in copies)
    const mkP = (src, fsx, cpx, proc, dfx = DF) => new Function('require', 'Buffer', 'process', `return (${textOf(src)});`)((n) => (n === 'fs' ? fsx : n === './durable-file.js' ? dfx : n === 'child_process' ? (cpx || GF_PRESENT) : require(n)), Buffer, proc);   // eslint-disable-line no-new-func
    // M1: a Linux device with NO getfattr — its marks cannot be read: in place, the same inode; RED: the tip's line renames
    let noReader = true;
    if (process.platform !== 'linux') console.log('  ⊘ SKIP the device without getfattr: this machine is not Linux');
    else if (!marked0) {
      const TIP_READER = anchored(AG, "if (plain) { const x = run('getfattr', ['-m', '-', '--', file]), seen = !!x && !x.error && (x.status === 0 || !!String(x.stdout || '').trim()); if (seen ? !!String(x.stdout || '').trim() : process.platform === 'linux') plain = false; }", "if (plain) { const x = run('getfattr', ['-m', '-', '--', file]); if (x && !x.error && String(x.stdout || '').trim()) plain = false; }", 'the device\'s mark reader');   // stale-pins: kept (7412b2a52's line, the RED)
      const nr1 = path.join(d, 'nr-reader.txt'); fs.writeFileSync(nr1, OLD); const n1i = ino(nr1), wn = mkP(AG, fs, cpWith({ noGetfattr: true }), process)({ path: nr1, data64: b64(NEW), save: true });
      const nr2r = path.join(d, 'nr-reader2.txt'); fs.writeFileSync(nr2r, OLD); const n2i = ino(nr2r), wr = mkP(TIP_READER, fs, cpWith({ noGetfattr: true }), process)({ path: nr2r, data64: b64(NEW), save: true });
      noReader = wn.road === 'in-place' && ino(nr1) === n1i && fs.readFileSync(nr1, 'utf8') === NEW && wr.road === 'safe' && ino(nr2r) !== n2i;
    }
    // the Windows guard through a stand-in process: a NEW file there never takes the door (its rename would take the folder's ACL)
    const winProc = Object.defineProperty(Object.create(process), 'platform', { value: 'win32' });
    const NO_WIN = anchored(AG, "if (process.platform !== 'win32' && canDir && !(st && st.isSymbolicLink())) {", "if (canDir && !(st && st.isSymbolicLink())) {", 'the device\'s Windows guard');
    const wf1 = path.join(d, 'win-new.txt'), wf2 = path.join(d, 'win-new2.txt'), ww = mkP(AG, fs, null, winProc)({ path: wf1, data64: b64(NEW), save: true }), wwr = mkP(NO_WIN, fs, null, winProc)({ path: wf2, data64: b64(NEW), save: true });
    // a NEW file on Linux takes the door (its unchanged check: still absent — the tip refused every new file «changed»)
    const nf1 = path.join(d, 'brand-new.txt'), wnew = marked0 ? { road: 'safe' } : mkP(AG, fs, null, process)({ path: nf1, data64: b64(NEW), save: true });
    const winGuard = ww.road === 'in-place' && fs.readFileSync(wf1, 'utf8') === NEW && wwr.road === 'safe' && wnew.road === 'safe' && (marked0 || fs.readFileSync(nf1, 'utf8') === NEW);
    // set-uid never re-armed on a plain file (the mask 0o777); RED: the mask with its high bits
    const su = path.join(d, 'su.bin'); fs.writeFileSync(su, OLD); fs.chmodSync(su, 0o4755); const suMode0 = modeOf(su); let suMode = null, suRed = null;
    if (!marked0 && suMode0 === 0o4755) { mkP(AG, fs, null, process)({ path: su, data64: b64(NEW), save: true }); suMode = modeOf(su);
      const SU_RED = anchored(AG, 'chmod: st ? (st.mode & 0o777) : null', 'chmod: st ? (st.mode & 0o7777) : null', 'the device\'s mode mask'); const su2 = path.join(d, 'su2.bin'); fs.writeFileSync(su2, OLD); fs.chmodSync(su2, 0o4755); mkP(SU_RED, fs, null, process)({ path: su2, data64: b64(NEW), save: true }); suRed = modeOf(su2); }
    if (suMode0 !== 0o4755) console.log('  ⊘ SKIP set-uid on the device: this file system will not keep a set-uid bit');
    const setuidDev = marked0 || suMode0 !== 0o4755 || (suMode === 0o755 && suRed === 0o4755);
    // (b) a file system that states NO blocks (a FUSE mount with no statfs): cannot measure — written in place as the release wrote; RED: trusted as «no room»
    const noBlocksFs = { ...fs, statfsSync: () => ({ bavail: 0, bfree: 0, bsize: 4096, blocks: 0 }) }, BIGC = 'x'.repeat(20000);
    const cm = path.join(d, 'cm.txt'); fs.writeFileSync(cm, OLD); fs.linkSync(cm, cm + '.2'); let cmErr = null; try { mkP(AG, noBlocksFs, null, process)({ path: cm, data64: b64(BIGC), save: true }); } catch (e) { cmErr = e.code; }
    const CM_RED = anchored(AG, 'if (measured && data.length > free + have) throw', 'if (data.length > free + have) throw', 'the device\'s cannot-measure');   // stale-pins: kept (the RED: the zero trusted)
    const cm2 = path.join(d, 'cm2.txt'); fs.writeFileSync(cm2, OLD); fs.linkSync(cm2, cm2 + '.2'); let cmRed = null; try { mkP(CM_RED, noBlocksFs, null, process)({ path: cm2, data64: b64(BIGC), save: true }); } catch (e) { cmRed = e.code; }
    const cannotMeasure = cmErr === null && fs.readFileSync(cm, 'utf8') === BIGC && cmRed === 'ENOSPC' && fs.readFileSync(cm2, 'utf8') === OLD;
    // (c) the temp takes its GROUP before its MODE (the door's order); RED: the door with the old order, in a copy
    const order = [], ordFs = (log) => ({ ...fs, chownSync: (...a) => { log.push('chown'); return fs.chownSync(...a); }, chmodSync: (...a) => { log.push('chmod'); return fs.chmodSync(...a); } });
    const DFSRC = fs.readFileSync(path.join(REPO, 'src/agentd/durable-file.js'), 'utf8');
    const DF_RED = require(MC.write('src/agentd/durable-file.js', anchored(DFSRC, 'if (gid != null) fs.chownSync(temp, -1, gid); if (chmod != null) fs.chmodSync(temp, chmod);', 'if (chmod != null) fs.chmodSync(temp, chmod); if (gid != null) fs.chownSync(temp, -1, gid);', 'the door\'s order'), 'door-order'));   // stale-pins: kept (the RED: the old order)
    const order2 = []; const gf = path.join(d, 'gf.txt'), gf2 = path.join(d, 'gf2.txt'); fs.writeFileSync(gf, OLD); fs.chmodSync(gf, 0o640); fs.writeFileSync(gf2, OLD); fs.chmodSync(gf2, 0o640);
    if (!marked0) { mkP(AG, ordFs(order), null, process)({ path: gf, data64: b64(NEW), save: true }); mkP(AG, ordFs(order2), null, process, DF_RED)({ path: gf2, data64: b64(NEW), save: true }); }
    const groupFirst = marked0 || (order.join(',') === 'chown,chmod' && order2.join(',') === 'chmod,chown');
    const overtaken = marked0 || (swCode === 'changed' && fs.readFileSync(sw, 'utf8') === 'a newer save\n' && fs.readFileSync(sw2, 'utf8') === NEW && !temps(d).length);
    ok(!!textOf(AG) && safe && eio && notSave && lax && noflag && readOnly && guards && overtaken && noRoomDev && noReader && winGuard && setuidDev && cannotMeasure && groupFirst,
      'the device: a person\'s save by its door (a new inode, mode 0640 back); a FAILED sync (EIO) never renames — written in place (the same inode), as the release wrote; a second link, a BusyBox ls, an xattr, a marked folder: in place; a newer save landed meanwhile: refused, the newer stands; no room in place: refused, the file as it was; a Linux without getfattr: in place (r6035 M1); a Windows process: never the door; set-uid never re-armed; a file system that states no blocks: written as the release wrote; the group before the mode; a read-only file of ours refused as at the release (EACCES); a write that is not a save (ctx-sync, harvest, a cursor) in place as at the release; REDS (in copies): «strict» off renames an unsynced temp over the file, each guard cut renames, the unchanged check cut puts the older bytes over the newer, the room check cut writes past the room, the save word ignored renames a cursor, the «writable» guard cut renames over the read-only file', { w, threw, other, lt, roThrew, roRed });
  }
  console.log('⑮ the page: only the direct write is said, and the words have their zh / ja');
  {
    const FR = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8'), CE = fs.readFileSync(path.join(REPO, 'src/lib/code-editor.js'), 'utf8'), DW = fs.readFileSync(path.join(REPO, 'src/lib/doc-window-ui.js'), 'utf8');
    const W = 'Saved straight into the file: that machine had no place for a temporary copy, so a connection that drops during a save can leave the file incomplete';
    const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const ifElse = /if \(this\.editorView\.state\.doc\.toString\(\) === content\) \{[^\n]*\}\n\s*else \{ this\.saveIndicator\.textContent = '● '/.test(CE);
    ok(/if \(w && typeof w\.inPlace === 'string'\) return res\.json\(\{ success: true, saved: FW\.savedOf\(content\), inPlace: w\.inPlace \}\);/.test(FR) && CE.includes(`t('${W}')`) && ifElse && /else if \(direct\) this\.saveIndicator\.textContent \+= ' — ' \+ directWords;/.test(CE) && /host:this\._host\|\|undefined,\.\.\.\(closing \? \{ quiet: true \} : \{\}\)\}\)/.test(CE) && /const closing = this\._closingSave === true; this\._closingSave = false;/.test(CE) && /saveCloseDoors\(\{ save: \(\) => \{ this\._closingSave = true; return this\.save\(\); \},/.test(CE) && /if \(R\.fs && R\.fs !== shared\) R\.fs\._tellDirect = req\.body\.quiet !== true;/.test(FR)
      && /content: newContent, host: host \|\| undefined, quiet: true \}\)/.test(fs.readFileSync(path.join(REPO, 'src/lib/external-editor.js'), 'utf8')) && /content: '', quiet: true \}\)\) \}\)/.test(fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8')) && DW.includes(`t('${W}')`) && DW.includes("t('Unsaved')) + (S.direct || '') : state === 'saved' ? S.note : ''") && DW.includes("} catch (e) { S.direct = ''; if (e && e.name === 'AbortError')") && zh.includes(`"${W}": "`) && ja.includes(`"${W}": "`),
      'the route carries the direct write\'s why; the code editor says it in its save status (its «typed after» branch untouched: the if / else whole; typed meanwhile, the words ride after that line), the Doc window keeps it through the chat\'s note; each told unless it asks `quiet` — a closing window, the pane editor and a new empty file do; zh and ja hold the words');
  }
  console.log('⑯ a signal after the count, a temp whose name went before the copy: the file never emptied');
  if (!safeHere) SKIP_SAFE('a signal on the safe road');
  else {
    const plain = (s) => { const f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); return f; };
    // (a) a TERM to the save's shell while the safe road's chgrp runs (the stand-in chgrp signals its parent): the save ENDS there
    const s = scene({ TERM_PARENT: '1' }), f = plain(s), c = cmdOf(f, 'abc131'), r = run(c, s, NEW);
    const GOES_ON = cut(c, `trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"; exit 1' HUP INT TERM`, `trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"' HUP INT TERM`);
    const FIRST = cut(GOES_ON, 'if { opened=1; cat <&3; } > "$f"; then :; else', 'if { opened=1; cat -- "$t"; } > "$f"; then :; else');   // the unit's first text: both (stale-pins: kept — the RED)
    const s1 = scene({ TERM_PARENT: '1' }), f1 = plain(s1), r1 = run(GOES_ON.split(s.d).join(s1.d), s1, NEW);
    const s2 = scene({ TERM_PARENT: '1' }), f2 = plain(s2), r2 = run(FIRST.split(s.d).join(s2.d), s2, NEW);
    ok(r.rc !== 0 && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && !s.log().some((l) => /^mv /.test(l))
      && r1.rc === 0 && /VS-SAVE-LOCAL/.test(r1.out) && fs.readFileSync(f1, 'utf8') === NEW
      && fs.readFileSync(f2, 'utf8') === '' && /VS-SAVE-AGAIN/.test(r2.out),
      'a TERM while the safe road runs: the save ends there (no rename after it), the old file whole, no temp; RED (a trap that only removes the temp, in a copy): the save goes on after the signal (on to the copy road; the held bytes still land whole); RED (that trap with the copy that opens the file before its bytes, the unit\'s first text): the file EMPTIED (only a second send could mend it)', { r, r1, r2, log: s.log(), log1: s1.log() });
    // (b) the temp's name gone before the copy (a stand-in mv takes it, then refuses): the counted bytes, held open, copied in whole
    const sb = scene({ MV_EATS: '1' }), fb = plain(sb), ib = ino(fb), cb = cmdOf(fb, 'abc132'), rb = run(cb, sb, NEW);
    const OPENS_FILE_FIRST = cut(cb, 'if { opened=1; cat <&3; } > "$f"; then :; else', 'if { opened=1; cat -- "$t"; } > "$f"; then :; else');
    const sc = scene({ MV_EATS: '1' }), fc = plain(sc), rc0 = run(OPENS_FILE_FIRST.split(sb.d).join(sc.d), sc, NEW);
    ok(rb.rc === 0 && /VS-SAVE-LOCAL/.test(rb.out) && fs.readFileSync(fb, 'utf8') === NEW && ino(fb) === ib && !temps(sb.d).length
      && fs.readFileSync(fc, 'utf8') === '' && /VS-SAVE-AGAIN/.test(rc0.out),
      'the temp\'s name gone before the copy: the counted bytes, held open, copied into the file whole (the same inode), no temp left; RED (the copy that opens the file before its bytes, in a copy): the file EMPTIED (only a second send could mend it)', { rb, rc0 });
  }
  console.log('⑰ one quoting level, fish-safe: a quote, a backslash, a space, a double quote, a leading dash and ~/ in the file\'s name');
  {
    const odd = 'it\'s a \\x "file".txt', c = cmdOf('/x/' + odd), m = made.get(c);
    const fishSafe = RC.isBuilt(c) && c.endsWith(` 'path' '${RC.encodeArg('/x/' + odd)}' '${N}' 'abc123' ''`) && !c.includes(odd);   // B-3972 unit 2: the name ONE ENCODED argument — its quote, space, backslash and double quote ride as \\0ooo
    // RED (the unit's earlier form, rebuilt): the file quoted INSIDE the script and the script quoted again — `\'` inside single quotes
    const q1 = (x) => `'${String(x).replace(/'/g, "'\\''")}'`;
    const asFirst = (cmd, file) => { const mm = made.get(cmd), sc = mm.script.replace('case $m in home) f=$HOME${fp:+/$fp} ;; *) f=$fp ;; esac;', `f=${q1(file)};`); if (sc === mm.script) throw new Error('RED\'s anchor gone: the file\'s case line'); return formOf(sc, mm.args); };   // its other values still the builder's arguments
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
    ok(fishSafe && all && tried.includes('sh'), `the file rides as ONE encoded argument of the one builder (its quote, space, backslash and double quote as \\0ooo: no login shell reads them); saved under its own name by ${tried.join(', ')} — an absolute name with a quote / a backslash / a space / a double quote, a ~/ name, a leading dash; RED (fish, where present): the earlier form not saved under its name`, { args: m.args });
  }
  console.log('⑱ no room on that machine: a temp that cannot take the bytes, a copy into the file that runs out — the bytes go ONCE more by the direct write');
  if (!procHere) console.log('  ⊘ SKIP no room: this machine has no /proc descriptors for the full-disk stand-in');
  else {
    // (a) the temp full: the file never touched, the temp gone, the second send lands it
    const s = scene({ CAT_FULL: 'temp' }), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const c = cmdOf(f, 'abc133'), r = run(c, s, NEW);
    const NO_AGAIN = cut(c, 'if cat > "$t"; then :; else p=$(cnt "$t" 2>/dev/null); rm -f -- "$t"; own=; h=0; vs_nt [ -f "$f" ] || h=$(fkb); if [ -n "$bs" ]; then if [ -s "$f" ] && [ "${h:-0}" = 0 ]; then :; else [ "$n" -le $(( ${p:-0} + ${h:-0} * 1024 )) ] || noroom; fi; else room || noroom; fi; echo "VS-SAVE-AGAIN no-room ${p:-0}"; exit 0; fi', 'cat > "$t"');
    const s0 = scene({ CAT_FULL: 'temp' }), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); const r0 = run(NO_AGAIN.split(s.d).join(s0.d), s0, NEW);
    const sa = scene({ CAT_FULL: 'temp' }), fa = path.join(sa.d, 'notes.txt'); fs.writeFileSync(fa, OLD); const aa = await fsrOf(sa)._sshWrite('m9', fa, Buffer.from(NEW));
    ok(r.rc === 0 && /VS-SAVE-AGAIN no-room/.test(r.out) && fs.readFileSync(f, 'utf8') === OLD && !temps(s.d).length && r0.rc !== 0 && fs.readFileSync(f0, 'utf8') === OLD
      && aa.road === 'direct' && aa.inPlace === 'no-room' && fs.readFileSync(fa, 'utf8') === NEW && !temps(sa.d).length && sends(sa) === 2,
      `a temp that cannot take the bytes: the file untouched, the temp removed, «again»; the real road sends them once more by the direct write (${JSON.stringify(aa)}), said once; RED (no second send, in a copy): REFUSED — a save the release made`, { r, r0, aa });
    // (b) the copy into the file runs out (a rename refused sends it the copy road): the temp gone, the second send mends the file
    const t = scene({ CAT_FULL: 'copy', MV_FAIL: '1' }), g = path.join(t.d, 'notes.txt'); fs.writeFileSync(g, OLD); const cg = cmdOf(g, 'abc134'), rg = run(cg, t, NEW);
    const COPY_EXIT = cut(cg, 'if { opened=1; cat <&3; } > "$f"; then :; else copying=; if [ -z "$opened" ]; then [ -z "$nf" ] || rm -f -- "$f"; echo "the file could not be opened for the copy: it is as it was" >&2; exit 1; fi; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi;', 'cat <&3 > "$f" || exit 1;');
    const t0 = scene({ CAT_FULL: 'copy', MV_FAIL: '1' }), g0 = path.join(t0.d, 'notes.txt'); fs.writeFileSync(g0, OLD); const rg0 = run(COPY_EXIT.split(t.d).join(t0.d), t0, NEW);
    const tb = scene({ CAT_FULL: 'copy', MV_FAIL: '1' }), gb = path.join(tb.d, 'notes.txt'); fs.writeFileSync(gb, OLD); const ab = await fsrOf(tb)._sshWrite('m9', gb, Buffer.from(NEW));
    ok(rg.rc === 0 && /VS-SAVE-AGAIN torn/.test(rg.out) && !temps(t.d).length && rg0.rc !== 0 && fs.readFileSync(g0, 'utf8').length === 100
      && ab.road === 'direct' && ab.inPlace === 'torn' && fs.readFileSync(gb, 'utf8') === NEW && !temps(tb.d).length && sends(tb) === 2,
      `a copy into the file that runs out: the temp removed (its room back), «again»; the real road's second send mends the file (${JSON.stringify(ab)}); RED (the copy's failure an exit, the unit's last form): the file left TORN at 100 of ${N} bytes, never mended`, { rg, rg0, ab });
    // (c) the lane's fresh reads of the cure (M-2 / M-3): a second send whose direct write BEGAN and failed (a quota there) says the file
    // may be incomplete — after «no room» and after «torn» — its error's own words kept, never UNKNOWN; RED (the direct write's word
    // ignored, in a copy of remote-fs.js): «not saved» over a cut file, no word of it
    const CUT_IGNORED = require(MC.write('src/remote-fs.js', anchored(fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), "cutSaid = cutSaid || ls.some((l) => l.trim() === 'VS-SAVE-CUT');", 'cutSaid = false;', 'the direct write\'s word ignored'), 'cut-ignored'));
    const tryOf = async (Mod, env) => { const q = scene(env), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); const fsr = Object.assign(new Mod.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => q.e }), { _tellDirect: true }); try { await fsr._sshWrite('m9', h, Buffer.from(NEW)); return { saved: true }; } catch (e) { return { msg: String(e.message), inc: !!e.saveIncomplete, unknown: !!e.writeUnknown, len: fs.readFileSync(h).length }; } };
    const nr = await tryOf(RF, { CAT_FULL: 'temp', CAT_DIRECT_FAIL: '1' }), tn = await tryOf(RF, { CAT_FULL: 'copy', MV_FAIL: '1', CAT_DIRECT_FAIL: '1' }), nr0 = await tryOf(CUT_IGNORED, { CAT_FULL: 'temp', CAT_DIRECT_FAIL: '1' });
    ok(nr.inc && /may be incomplete \(its direct write began and did not end\)/.test(nr.msg) && /Disk quota exceeded/.test(nr.msg) && !nr.unknown && nr.len === 100
      && tn.inc && /may be incomplete \(its copy into the file ran out of room/.test(tn.msg) && !/VS-SAVE-CUT/.test(nr.msg + tn.msg) && tn.len === 100
      && nr0.msg && nr0.unknown && !/may be incomplete \(its direct write began/.test(nr0.msg) && nr0.len === 100,
      `«no room», then a direct write that began and failed: «${String(nr.msg).slice(0, 110)}…» (the file holds 100 bytes); after «torn» the same; RED (the direct write's word ignored, in a copy): a KNOWN failure answered UNKNOWN («may have been saved») over a cut file`, { nr, tn, nr0 });
    // (d) the lane's fourth read: a send whose OWN LAST WORD arrived reached its end — here the second send writes the whole file, says
    // «VS-SAVE-DIRECT», then ssh ends 255 (a link that drops after the end): LANDED, said as saved; RED (the last-word rule cut, in a copy
    // of remote-fs.js): a refusal («cannot be reached», not saved) over a file that holds the whole new bytes
    const LAST_WORD_CUT = require(MC.write('src/remote-fs.js', anchored(fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), 'if (LAST.test(outText)) return resolveRaw(outText); ', '', 'the last-word rule cut'), 'last-word-cut'));
    const dropOf = async (Mod) => { const q = scene({ CAT_FULL: 'temp', SSH_SECOND_255: '1' }), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); const fsr = Object.assign(new Mod.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => q.e }), { _tellDirect: true }); let r; try { r = { saved: await fsr._sshWrite('m9', h, Buffer.from(NEW)) }; } catch (e) { r = { msg: String(e.message), unknown: !!e.writeUnknown }; } return { ...r, body: fs.readFileSync(h, 'utf8'), sends: sends(q) }; };
    const dl = await dropOf(RF), dl0 = await dropOf(LAST_WORD_CUT);
    ok(dl.saved && dl.saved.road === 'direct' && dl.saved.inPlace === 'no-room' && dl.body === NEW && dl.sends === 2
      && !dl0.saved && dl0.msg && dl0.body === NEW && dl0.sends === 2,
      `«no room», then a second send that wrote the whole file and said so, its link dropping after: SAVED (${JSON.stringify(dl.saved)}); RED (the last-word rule cut, in a copy): «${String(dl0.msg).slice(0, 70)}» — never «saved», over the whole new bytes`, { dl, dl0 });
    // (e) the lane's fifth read: the script's START word. A direct write that said VS-SAVE-OPEN and then died inside the write (the link
    // gone: its shell killed, ssh's 255) is UNKNOWN — «it may have been saved, or the file there may be incomplete» — never «cannot be
    // reached» (which reads as untouched); a 255 with no word at all (refused before any session) stays the refusal, the file as it was;
    // an exit 0 with no last word (a forced command) is UNKNOWN, never «saved». REDs (in copies of remote-fs.js): the start-word rule
    // cut — «cannot be reached» over a cut file; the last-word rule of an exit 0 cut — «saved» over an untouched file
    const OPEN_CUT = require(MC.write('src/remote-fs.js', anchored(fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), "openSaid && !cutSaid ? { writeUnknown: true, saveIncomplete: true } : {}", '{}', 'the start-word rule cut'), 'open-cut'));
    const NOWORD_OK = require(MC.write('src/remote-fs.js', anchored(fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), "const resolve = (out) => (LAST.test(String(out || '')) ?", 'const resolve = (out) => (true ?', 'an exit 0 without its last word read as saved'), 'noword-ok'));
    const FWm = require(path.join(REPO, 'src/server/file-writes.js'));   // the route's own answer of a refused write (answerOf)
    const ansOf = async (Mod, env) => { const q = scene(env), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); const fsr = Object.assign(new Mod.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => q.e }), { _tellDirect: true }); let r; try { r = { saved: await fsr._sshWrite('m9', h, Buffer.from(NEW)) }; } catch (e) { r = { msg: String(e.message), a: FWm.answerOf(e, 'm9') }; } return { ...r, body: fs.readFileSync(h, 'utf8') }; };
    const DIE = { CAT_FULL: 'temp', CAT_DIRECT_DIE: '1', SSH_SECOND_255: '1' };
    const od = await ansOf(RF, DIE), od0 = await ansOf(OPEN_CUT, DIE), nf = await ansOf(RF, { SSH_ALL_255: '1' }), nw = await ansOf(RF, { SSH_NOWORD: '1' }), nw0 = await ansOf(NOWORD_OK, { SSH_NOWORD: '1' });
    ok(od.a && od.a.status === 503 && od.a.body.params.incomplete === true && od.body.length === 100 && od0.a === null && /cannot be reached|reach/.test(String(od0.msg)) && od0.body.length === 100
      && nf.a === null && nf.msg && nf.body === OLD && nw.a && nw.a.status === 503 && !nw.a.body.params.incomplete && nw.body === OLD && nw0.saved && nw0.body === OLD,
      `a direct write that said its start word and died inside the write: UNKNOWN, «may be incomplete» (${od.a && od.a.body.error}); refused before any session: «${String(nf.msg).slice(0, 50)}», the file as it was; an exit 0 with no last word: UNKNOWN; REDs (each rule cut, in a copy): «${String(od0.msg).slice(0, 50)}» over a cut file, and «saved» over an untouched one`, { od, od0, nf, nw, nw0 });
    // (f) 主开发 r6174 — NO ROAD OF THE CURE CUTS A FILE THE RELEASE WOULD HAVE SAVED WHOLE:
    // (1) KNOWN BEFORE THE BYTES ARE TAKEN: df says the temp beside cannot fit and the release's write can (the file's own blocks): the
    //     direct write IN THE FIRST SEND — one send, the file whole; RED (the pre-measure cut, in a copy of the command): the temp road,
    //     «again» — a second send on what is left of the bound
    const PRE = 'if [ -n "$bs" ]; then mz=; if room && [ -n "$mz" ] && [ $(( (n + 1023) / 1024 )) -gt "$a" ]; then rm -f -- "$t"; own=; t=; bs=; D=no-room; fi; fi';
    const pm = scene({ DF_AVAIL: '1', CAT_FULL: 'temp' }), fpm = path.join(pm.d, 'notes.txt'); fs.writeFileSync(fpm, OLD);
    const hk = Number(String(cp.spawnSync(real('du'), ['-k', '--', fpm], { encoding: 'utf8' }).stdout || '0').split(/\s/)[0]) || 0;
    if (!hk || isRoot) console.log(`  ⊘ SKIP ⑱f(1): ${isRoot ? 'root keeps a reserve the stand-in df does not show' : 'this file system gives a small file no block (du 0)'}`);
    else {
      const apm = await fsrOf(pm)._sshWrite('m9', fpm, Buffer.from(NEW));
      const pm0 = scene({ DF_AVAIL: '1', CAT_FULL: 'temp' }), fpm0 = path.join(pm0.d, 'notes.txt'); fs.writeFileSync(fpm0, OLD); const rpm0 = run(cut(cmdOf(fpm0, 'abc177'), PRE, ':'), pm0, NEW);
      ok(apm.road === 'direct' && apm.inPlace === 'no-room' && sends(pm) === 1 && fs.readFileSync(fpm, 'utf8') === NEW && !temps(pm.d).length && /VS-SAVE-AGAIN no-room/.test(rpm0.out) && fs.readFileSync(fpm0, 'utf8') === OLD,
        `df: 1 block free, the file holds ${hk}: the direct write in the FIRST send (${JSON.stringify(apm)}, one send), the file whole; RED (the pre-measure cut, in a copy): the temp road, «again» — a second send owed`, { apm, rpm0 });
    }
    // (2) A SECOND SEND STILL NEEDED (the temp filled part way) IS THE RELEASE's WRITE WITH A WHOLE BOUND OF ITS OWN: the first send used
    //     all but 0.7 s of the bound (planted after it, in a copy), the direct write is held past that rest (by a fact, not a clock); the save lands whole; RED (the
    //     tip's line — the second send on the rest of the bound, in a copy): the bound ends it — the new bytes never land whole (cut at 100, or untouched)
    const RFT = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8');
    // planted AFTER the first send (its own bound whole): the rest of the bound shortened by what «the first send used»
    const SHORTED = anchored(anchored(RFT, 'const deadline = Date.now() + SSH_WRITE_MS;', 'let deadline = Date.now() + SSH_WRITE_MS;', 'the deadline made settable (planted)'), '    if (again) {', '    if (again) { if (globalThis.__vsRestMs != null) deadline = Date.now() + globalThis.__vsRestMs;', 'the first send used all but the rest (planted)');
    const WHOLE = require(MC.write('src/remote-fs.js', SHORTED, 'whole-bound')), REST = require(MC.write('src/remote-fs.js', anchored(SHORTED, 'once(again[1], SSH_WRITE_MS)', 'once(again[1], torn ? 5000 : 0)', 'the tip\'s second send on the rest'), 'rest-of-bound'));
    const GO = path.join(ROOT, `go-${process.pid}`); fs.rmSync(GO, { force: true });
    const slowOf = async (Mod) => { const q = scene({ CAT_FULL: 'temp', CAT_DIRECT_SLOW: '400', SSH_TERM_CUTS: '1', GO_MARK: GO }), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); const fsr = Object.assign(new Mod.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => q.e }), { _tellDirect: true }); const t0 = Date.now(); let r; try { r = { saved: await fsr._sshWrite('m9', h, Buffer.from(NEW)) }; } catch (e) { r = { msg: String(e.message), unknown: !!e.writeUnknown }; } const d = fs.existsSync(q.e.LOG + '.d') ? fs.readFileSync(q.e.LOG + '.d', 'utf8').trim().split('\n') : []; return { ...r, len: fs.readFileSync(h).length, sends: sends(q), ms: Date.now() - t0, marks: d }; };
    globalThis.__vsRestMs = 700;
    let wb, rb;
    // the WHOLE road's slow write is let go only once the RED has ended (a fact: its answer in): the whole bound carried it past the rest
    try { const red = slowOf(REST); const live = slowOf(WHOLE); rb = await red; fs.writeFileSync(GO, 'go'); wb = await live; } finally { delete globalThis.__vsRestMs; }
    ok(wb.saved && wb.saved.road === 'direct' && wb.len === N && wb.sends === 2 && !rb.saved && rb.len !== N && rb.sends === 2,
      `the first send «used» all but 0.7 s of the bound, the direct write held past it (let go only after the RED ended): LANDED whole (${JSON.stringify(wb.saved)}); RED (the tip's second send on the rest of the bound, in a copy): ended by the bound — the file left at ${rb.len} of ${N} bytes («${String(rb.msg).slice(0, 60)}»)`, { wb, rb });
    // (3) r6174 (a): an open the direct write is REFUSED (a read-only file, here on the first send's direct road) is the machine's own
    //     refusal, the file as it was — never «no reply … may be incomplete»; RED (the open's own word ignored — read as opened, in a copy)
    if (isRoot) console.log('  ⊘ SKIP ⑱f(3): root opens a read-only file');
    else if (!hk) console.log('  ⊘ SKIP ⑱f(3): this file system gives a small file no block (du 0)');
    else {
      const OPEN_FORCED = require(MC.write('src/remote-fs.js', anchored(RFT, "openSaid = openSaid || ls.some((l) => l.trim() === 'VS-SAVE-OPEN');", 'openSaid = true;', 'the open\'s own word ignored'), 'open-forced'));
      const roOf = async (Mod) => { const q = scene({ DF_AVAIL: '1', CAT_FULL: 'temp' }), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); fs.chmodSync(h, 0o444); const fsr = Object.assign(new Mod.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => q.e }), { _tellDirect: true }); let r; try { r = { saved: await fsr._sshWrite('m9', h, Buffer.from(NEW)) }; } catch (e) { r = { msg: String(e.message), a: FWm.answerOf(e, 'm9') }; } return { ...r, body: fs.readFileSync(h, 'utf8') }; };
      const ro = await roOf(RF), ro0 = await roOf(OPEN_FORCED);
      ok(!ro.saved && ro.a === null && /Permission denied|denied/i.test(ro.msg) && ro.body === OLD && ro0.a && ro0.a.body.params.incomplete === true && ro0.body === OLD,
        `a read-only file on the direct road: the machine's own refusal («${String(ro.msg).slice(0, 70)}»), the file as it was; RED (the open's word ignored, in a copy): «no reply … may be incomplete» over an untouched file`, { ro, ro0 });
    }
  }
  console.log('⑲ a write-only file of ours, a sync that must read the file (BusyBox): the temp synced before its mode goes back; the file synced only when it can be read');
  if (isRoot) console.log('  ⊘ SKIP a write-only file: this run is root (it reads every file)');
  else if (!safeHere) SKIP_SAFE('a write-only file by the safe road');
  else {
    const wo = (s) => { const f = path.join(s.d, 'drop.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(f, 0o200); return f; };
    const s = scene({ SYNC_RDONLY: '1' }), f = wo(s), c = cmdOf(f, 'abc135'), r = run(c, s, NEW); const mode = modeOf(f);
    const CHMOD_FIRST = cut(c, 'vs_nt [ -r "$t" ] || sync_file "$t" || sok=; if [ -n "$sok" ] && { [ "$safe" = new ] || { { [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; } && chmod "$o" "$t"; }; }; then', 'if { [ "$safe" = new ] || { { [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; } && chmod "$o" "$t"; }; } && sync_file "$t"; then');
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
    const NO_PIPE = cut(c, "trap '' PIPE; ", '');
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
    ok(/const deadline = Date\.now\(\) \+ SSH_WRITE_MS;/.test(RFS) && /const leftMs = Math\.max\(atLeastMs, deadline - Date\.now\(\)\);/.test(RFS) && /\}, SSH_WRITE_MS\);/.test(RFS) && /const left = leftMs < SSH_WRITE_MS \? setTimeout\(\(\) => \{ ended = true; try \{ child\.kill\('SIGTERM'\); \} catch \{ \} \}, leftMs\) : null;/.test(RFS) && /clearTimeout\(bound\); clearTimeout\(left\);/.test(RFS)
      && /: saveTmp \? 14000 : 12000;/.test(AGS) && /tmpName: saveTmp/.test(AGS) && /runFs\('rm', \{ path: path\.join\(path\.dirname\(p\), saveTmp\) \}, 5000\)\.catch/.test(AGS) && !/fs\.realpathSync\(p\)\); \} catch \{ \} for \(const d of dirs\)/.test(AGS)
      && RF.secondSendFits === undefined && !/secondSendFits/.test(RFS) && !/deadline - Date\.now\(\) < 1000/.test(RFS) && /once\(again\[1\], SSH_WRITE_MS\)/.test(RFS) && /saveIncomplete: true/.test(RFS) && /if \(e\.writeUnknown\) \{ if \(torn\) e\.saveIncomplete = true; return e; \}/.test(RFS) && RFS.includes('const reject = (e) => { if (LAST.test(outText)) return resolveRaw(outText);') && RFS.includes("openSaid && !cutSaid ? { writeUnknown: true, saveIncomplete: true } : {}")
      && /const extra = save \? \{ save: true \} : \{\};/.test(CLS) && /data64: '', by, \.\.\.extra, id: 2 \*\* 31/.test(CLS) && /data64: b\.toString\('base64'\), by, \.\.\.extra \}\)/.test(CLS),
      'each send the release\'s one whole 30 s bound — a second send still needed IS the release\'s write with a whole bound of its own, never the rest (r6174; the page\'s 45 s the last guard); a second send that fails by its own error after «torn», or whose direct write began and failed, says the file may be incomplete; one the bound cuts stays UNKNOWN (A1 / A3), with «or the file there may be incomplete» only where the file was cut (the torn copy, or its direct write OPENED — r6174 (b)); a send whose own last word arrived reached its end, whatever ssh says after (the lane\'s fresh reads of the cure); the device\'s door 14 s, so two in its queue answer inside the hub\'s 30 s wait, its temp named by the daemon and removed after a worker the pool ends — through the pool, never sync fs on the daemon\'s loop; no estimate decides a refusal (r6035 M2): after «no room» the second send is tried with a whole bound of its own, after «torn» always; where the room is measured first, the direct write is made in the FIRST send (r6174); the room a device line leaves the bytes counts «save»');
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
    const NO_CHECK_B = cut(cg, 'if vs_no room; then exec 3<&-; rm -f -- "$t"; own=; [ -n "$bs" ] || room || noroom; [ -z "$nf" ] || rm -f -- "$f"; echo "VS-SAVE-AGAIN no-room $n"; exit 0; fi', ':');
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
      const NO_SIGN = (h) => cut(cut(cmdOf(h, 'abc144', IS.SYNC_FILE, null, NB), 'case "${a#-}:$h" in', 'case "$a:$h" in'), 'dg="${a#-}:$h"', 'dg="$a:$h"');   // the digits loop strips the sign too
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
      const REFUSES2 = cut(cg, 'vs_nt [ -r "$t" ] || sync_file "$t" || sok=;', 'vs_nt [ -r "$t" ] || sync_file "$t" || exit 1;');
      const t0 = scene({ SYNC_FAIL_ON: '.vs-save-' }), g0 = path.join(t0.d, 'notes.txt'); fs.writeFileSync(g0, OLD); const rg0 = run(REFUSES2.split(t.d).join(t0.d), t0, NEW);
      ok(rg.rc === 0 && /VS-SAVE-LOCAL/.test(rg.out) && readAs(g) === NEW && ino(g) === i0 && !temps(t.d).length && rg0.rc !== 0 && readAs(g0) === OLD,
        'the safe road: the temp\'s sync failed — never renamed (an unsynced temp over the file), copied in place (the same inode), saved; RED (the failed sync a refusal, in a copy): a save the release made REFUSED', { rg, rg0 });
    }
  }
  console.log('㉖ a rename said failed that did happen (an NFS retransmit): SAFE, never a copy of the file onto itself');
  if (!safeHere) SKIP_SAFE('a rename that lies');
  else {
    const s = scene({ MV_LIES: '1' }), f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const c = cmdOf(f, 'abc148'), r = run(c, s, NEW);
    const NO_LOOK = cut(c, 'vs_nt [ "$(ino "$f")" = "$ti" ] || { own=; echo VS-SAVE-SAFE; exit 0; }; ', '');
    const s0 = scene({ MV_LIES: '1' }), f0 = path.join(s0.d, 'notes.txt'); fs.writeFileSync(f0, OLD); const r0 = run(NO_LOOK.split(s.d).join(s0.d), s0, NEW);
    ok(r.rc === 0 && /VS-SAVE-SAFE/.test(r.out) && readAs(f) === NEW && !temps(s.d).length && r0.rc === 0 && readAs(f0) === '',
      'mv renamed and said it failed: the file\'s inode is the counted temp\'s — SAFE, the new bytes in; RED (that look cut, in a copy): the copy road copies the file onto itself — EMPTIED', { r, r0 });
  }
  console.log('㉗ r6035 M2: after «no room» the second send IS the release\'s own write, tried in what is left of the bound — no estimate refuses it');
  if (!procHere) console.log('  ⊘ SKIP the second send through the real road: this machine has no /proc descriptors for the full-disk stand-in');
  else {
    const BIG2 = 'n'.repeat(200000), OLD2 = 'o'.repeat(200000);
    const s = scene({ CAT_FULL: 'temp' }), f = path.join(s.d, 'big.txt'); fs.writeFileSync(f, OLD2);
    const t0 = Date.now(), a = await fsrOf(s)._sshWrite('m7', f, Buffer.from(BIG2)), took = Date.now() - t0;
    // no RED here (the cure's fresh read: an arithmetic «RED» on the removed rule could never fail) — the rule is gone by name (㉓'s pins)
    ok(a.road === 'direct' && a.inPlace === 'no-room' && fs.readFileSync(f, 'utf8') === BIG2 && sends(s) === 2,
      `the temp took 100 of 200000 bytes: the release's own write sent once more and LANDED, in two sends (${JSON.stringify(a)}, ${took} ms) — 7412b2a52's pace rule refused this save (gone by name: ㉓)`, { a, took });
  }
  console.log('㉘ r6035 (a): a $TMPDIR temp on the file\'s own file system — the room measured AFTER it is gone');
  if (isRoot) console.log('  ⊘ SKIP a temp folder on the file\'s file system: this run is root');
  else {
    const NB = 20000, BYTES = 'z'.repeat(NB);
    const make = () => { const q = scene({ DF_BASE: '18' }); mkTmp(q); const dir = path.join(q.d, 'ro'); fs.mkdirSync(dir); const h = path.join(dir, 'notes.txt'); fs.writeFileSync(h, 'o'.repeat(4000)); fs.chmodSync(dir, 0o555); return { q, dir, h }; };
    const A = make(), ra = run(cmdOf(A.h, 'abc150', IS.SYNC_FILE, null, NB), A.q, BYTES); fs.chmodSync(A.dir, 0o755);
    const B = make(), rb = run(cut(cmdOf(B.h, 'abc150', IS.SYNC_FILE, null, NB), '[ -n "$bs" ] || room || noroom;', '[ -n "$bs" ] || noroom;'), B.q, BYTES); fs.chmodSync(B.dir, 0o755);
    ok(ra.rc === 0 && /VS-SAVE-AGAIN no-room/.test(ra.out) && fs.readFileSync(A.h, 'utf8') === 'o'.repeat(4000) && rb.rc !== 0 && /could not hold/.test(rb.err),
      'the copy would not fit beside the temp in $TMPDIR (the same file system): measured again once the temp is gone — it fits, «again», untouched; RED (no second measure, in a copy): REFUSED — the temp\'s own bytes said «no room»', { ra, rb });
  }
  console.log('㉙ r6035 (b): a file system that states NO blocks (a FUSE mount with no statfs) — cannot measure: written as the release wrote');
  if (isRoot) console.log('  ⊘ SKIP the no-temp direct road: this run is root');
  else {
    const NB = 20000, BYTES = 'z'.repeat(NB);
    const make = () => { const q = scene({ TMPDIR: '/nonexistent-folder-of-this-suite', DF_NOBLOCKS: '1' }), dir = path.join(q.d, 'ro'); fs.mkdirSync(dir); const h = path.join(dir, 'notes.txt'); fs.writeFileSync(h, OLD); fs.chmodSync(dir, 0o555); return { q, dir, h }; };
    const A = make(), ra = run(cmdOf(A.h, 'abc154', IS.SYNC_FILE, null, NB), A.q, BYTES); fs.chmodSync(A.dir, 0o755);
    const B = make(), rb = run(cut(cmdOf(B.h, 'abc154', IS.SYNC_FILE, null, NB), 'vs_nt [ "${1-}" = 0 ] || return 0; ', ''), B.q, BYTES); fs.chmodSync(B.dir, 0o755);
    ok(ra.rc === 0 && /VS-SAVE-DIRECT no-temp/.test(ra.out) && fs.readFileSync(A.h, 'utf8') === BYTES && rb.rc !== 0 && fs.readFileSync(B.h, 'utf8') === OLD,
      'df states 0 blocks: «cannot measure» — the direct write made as the release made it; RED (the zero trusted, in a copy): REFUSED «no room»', { ra, rb });
  }
  console.log('㉚ r6035 (c): the temp takes its GROUP before its MODE');
  if (!safeHere) SKIP_SAFE('the group before the mode on the safe road');
  else {
    const one = (cmdFn) => { const q = scene({ ORDER_LOG: '1' }), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); fs.chmodSync(h, 0o640); const r = run(cmdFn(h), q, NEW); return { r, order: q.log().filter((l) => l === 'chgrp' || l === 'chmod').join(',') }; };
    const A = one((h) => cmdOf(h, 'abc155')), B = one((h) => cut(cmdOf(h, 'abc155'), '{ [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; } && chmod "$o" "$t";', 'chmod "$o" "$t" && { [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; };'));
    ok(A.r.rc === 0 && A.order === 'chgrp,chmod' && B.order === 'chmod,chgrp', `the safe road: ${A.order}; RED (the old order, in a copy): ${B.order} — for an instant the person's bytes at the file's mode under another group`, { A, B });
  }
  console.log('㉛ r6035 (d): on a machine that is not Linux, the sync note never becomes the first line of a refusal');
  if (!safeHere) SKIP_SAFE('㉛ a refusal after the sync note, and with it ㉛b ㉛c ㉛d');
  else {
    const RFSRC = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8');
    const RF_RED = require(MC.write('src/remote-fs.js', anchored(RFSRC, 'clearTimeout(left); err = own(); if (code === 0', 'clearTimeout(left); if (code === 0', 'the hub\'s note filter'), 'note-filter'));
    const refuse = async (RFmod) => { const q = scene({ UNAME: 'Darwin' }), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); q.e.SWAP_AT_CHGRP = h; const fsr = Object.assign(new RFmod.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => q.e }), { _tellDirect: true }); try { await fsr._sshWrite('m6', h, Buffer.from(NEW)); return 'saved'; } catch (e) { return String(e.message); } };
    const live = await refuse(RF), red = await refuse(RF_RED);
    ok(/^the file changed on that machine/.test(live) && /^this machine has no data-only sync/.test(red), `a refusal on a Mac reads «${live.slice(0, 70)}…»; RED (the note not set aside, in a copy): it leads with «${red.slice(0, 50)}…»`, { live, red });
    // ㉛b (the fresh read of the cure, M-1): an open of the file that FAILS is told by that fact alone — the copy never ran. Planted by
    // the shell's own noclobber in a copy of the command (POSIX 2.7.2: with -C a `>` onto an existing regular file shall fail; `>>` is
    // not refused — the open the release's own refusal makes first still passes): «as it was», the file whole, no temp; a NEW file's
    // empty one (made by `true >>`) removed
    const OPENS = 'opened=; copying=1;';
    const ob = scene({ MV_FAIL: '1' }), fb = path.join(ob.d, 'notes.txt'); fs.writeFileSync(fb, OLD); const cb = cmdOf(fb, 'abc171');
    const rb = run(cut(cb, OPENS, 'set -C; ' + OPENS), ob, NEW);
    const on = scene({ MV_FAIL: '1' }), fn = path.join(on.d, 'new.txt'); const cn = cmdOf(fn, 'abc172'), rn = run(cut(cn, OPENS, 'set -C; ' + OPENS), on, NEW);
    const GUESS_FROM_B = 'opened=; copying=1; if { opened=1; cat <&3; } > "$f"; then :; else copying=; if [ -z "$opened" ]; then [ -z "$nf" ] || rm -f -- "$f";', GUESS_TO_B = 's0=$(cnt "$f" 2>/dev/null); set -C; copying=1; if ! cat <&3 > "$f"; then copying=; touch -r "$t" "$f"; if [ "$(cnt "$f" 2>/dev/null)" = "$s0" ] && [ -z "$(find "$f" -newer "$t" 2>/dev/null)" ]; then';
    const on0 = scene({ MV_FAIL: '1' }), fn0 = path.join(on0.d, 'new.txt'); const rn0 = run(cut(cmdOf(fn0, 'abc174'), GUESS_FROM_B, GUESS_TO_B), on0, NEW);
    ok(rb.rc === 1 && /could not be opened for the copy: it is as it was/.test(rb.err) && fs.readFileSync(fb, 'utf8') === OLD && !temps(ob.d).length
      && rn.rc === 1 && !fs.existsSync(fn) && !temps(on.d).length && rn0.rc === 1 && fs.existsSync(fn0) && fs.statSync(fn0).size === 0,
      'an open the shell refuses (noclobber, planted): «as it was», the file whole, no temp left; a new file: its empty one removed; RED (the cure tip\'s guess, noclobber planted the same, in a copy): the new file\'s EMPTY one left behind', { rb, rn, rn0 });
    // ㉛c (M-1's harm): a copy that refilled EXACTLY the old size and left the old time (a coarse clock, a quota) began — it is TORN, and
    // the real road's second send mends it; RED (the cure tip's guess by size and time, in a copy): «as it was», the only whole copy
    // removed, the file holding the first bytes of the new — neither the old nor the new
    if (!procHere) console.log('  ⊘ SKIP ㉛c a refill of the old size: the stand-in needs /proc descriptors');
    else {
      const L = Buffer.byteLength(OLD), GUESS_FROM = 'opened=; copying=1; if { opened=1; cat <&3; } > "$f"; then :; else copying=; if [ -z "$opened" ]; then [ -z "$nf" ] || rm -f -- "$f";';
      const GUESS_TO = 's0=$(cnt "$f" 2>/dev/null); copying=1; if ! cat <&3 > "$f"; then copying=; if [ "$(cnt "$f" 2>/dev/null)" = "$s0" ] && [ -z "$(find "$f" -newer "$t" 2>/dev/null)" ]; then';
      const sa = scene({ CAT_FULL: 'same', SAME_N: String(L), MV_FAIL: '1' }), ga = path.join(sa.d, 'notes.txt'); fs.writeFileSync(ga, OLD); const aa = await fsrOf(sa)._sshWrite('m9', ga, Buffer.from(NEW));
      const sc0 = scene({ CAT_FULL: 'same', SAME_N: String(L), MV_FAIL: '1' }), g0 = path.join(sc0.d, 'notes.txt'); fs.writeFileSync(g0, OLD); const c0 = cmdOf(g0, 'abc173'), r0 = run(cut(c0, GUESS_FROM, GUESS_TO), sc0, NEW);
      ok(aa.road === 'direct' && aa.inPlace === 'torn' && fs.readFileSync(ga, 'utf8') === NEW && !temps(sa.d).length && sends(sa) === 2
        && r0.rc === 1 && /it is as it was/.test(r0.err) && fs.readFileSync(g0, 'utf8') === NEW.slice(0, L) && !temps(sc0.d).length,
        `a copy that refilled the old ${L} bytes with the old time: torn, mended by the second send (${JSON.stringify(aa)}); RED (the guess by size and time, in a copy): «as it was» over a file holding the new bytes' first ${L}, the temp removed`, { aa, r0 });
    }
    // ㉛d (the lane's second read of the cure): the ssh road on a LINUX machine WITHOUT getfattr never takes the safe road — user xattrs
    // cannot be seen there (GNU ls shows none): written in place, the same inode. Planted: the probe asks a name no PATH holds. RED (the
    // script's `else bb=1` cut, in a copy): renamed — a new inode, the marks such a file holds would be dropped
    if (process.platform !== 'linux') console.log('  ⊘ SKIP ㉛d: this machine is not Linux');
    else {
      const NOGF = (c) => cut(c, 'command -v getfattr >/dev/null 2>&1', 'command -v vs-no-such-getfattr >/dev/null 2>&1');
      const qd = scene(), hd = path.join(qd.d, 'notes.txt'); fs.writeFileSync(hd, OLD); const id0 = ino(hd), rd = run(NOGF(cmdOf(hd, 'abc175')), qd, NEW);
      const qe = scene(), pe = path.join(qe.d, 'notes.txt'); fs.writeFileSync(pe, OLD); const ie0 = ino(pe), re = run(cut(NOGF(cmdOf(pe, 'abc176')), 'else bb=1; fi ;;', 'fi ;;'), qe, NEW);
      ok(rd.rc === 0 && fs.readFileSync(hd, 'utf8') === NEW && ino(hd) === id0 && re.rc === 0 && fs.readFileSync(pe, 'utf8') === NEW && ino(pe) !== ie0,
        'a Linux machine without getfattr: the save written in place (the same inode); RED (`else bb=1` cut, in a copy): renamed over the file (a new inode)', { rd, re });
    }
  }
  console.log('㉜ r6035 (f): the hub SENDS the device its save word; the Windows road sends none');
  {
    const capOf = async (RFmod) => { const cap = [], fsr = new RFmod.RemoteFs({ get: (id) => ({ id }) }); fsr._win = async () => null; fsr._dev = async () => ({ fsWrite: async (p, b, o) => { cap.push(o); } }); fsr._devAbs = async () => '/x/notes.txt'; await fsr.write('m1', '/x/notes.txt', Buffer.from('x')); return cap[0] || {}; };
    const capW = []; const fw = new RF.RemoteFs({ get: (id) => ({ id }) }); fw._win = async () => ({ fsWrite: async (p, b, o) => { capW.push(o); } }); await fw.write('m1', '/x/w.txt', Buffer.from('x'));
    const RFSRC = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), RF_NOWORD = require(MC.write('src/remote-fs.js', anchored(RFSRC, 'await dm.fsWrite(abs, contentBuffer, { by: this._actBy, save: true });', 'await dm.fsWrite(abs, contentBuffer, { by: this._actBy });', 'the hub\'s save word'), 'no-word'));
    const live = await capOf(RF), red = await capOf(RF_NOWORD);
    ok(live.save === true && capW[0] && capW[0].save === undefined && red.save === undefined, 'a person\'s save on a device carries «save: true»; the Windows road carries none; RED (the word cut, in a copy): every device save back to the release\'s in-place write', { live, w: capW[0], red });
  }
  console.log('㉝ r6035 (f): a file or a link PLANTED at the temp\'s name — never written through (the exclusive create)');
  {
    const s = scene(); mkTmp(s); const f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); const planted = path.join(s.d, '.vs-save-abc157'); fs.writeFileSync(planted, 'planted\n'); const r = run(cmdOf(f, 'abc157'), s, NEW);
    const s2 = scene(); mkTmp(s2); const f2 = path.join(s2.d, 'notes.txt'); fs.writeFileSync(f2, OLD); const away = path.join(s2.d, 'away'); fs.mkdirSync(away); fs.symlinkSync(path.join(away, 'target'), path.join(s2.d, '.vs-save-abc158')); const r2 = run(cmdOf(f2, 'abc158'), s2, NEW);
    const s3 = scene(); mkTmp(s3); const f3 = path.join(s3.d, 'notes.txt'); fs.writeFileSync(f3, OLD); const away3 = path.join(s3.d, 'away'); fs.mkdirSync(away3); fs.symlinkSync(path.join(away3, 'target'), path.join(s3.d, '.vs-save-abc158'));
    run(cut(cmdOf(f3, 'abc158'), 'mkc() { ( umask 077; set -C; : > "$1" ) 2>/dev/null; }', 'mkc() { ( umask 077; : > "$1" ) 2>/dev/null; }'), s3, NEW);
    ok(r.rc === 0 && fs.readFileSync(f, 'utf8') === NEW && fs.readFileSync(planted, 'utf8') === 'planted\n' && r2.rc === 0 && fs.readFileSync(f2, 'utf8') === NEW && !fs.existsSync(path.join(away, 'target')) && fs.existsSync(path.join(away3, 'target')),
      'a planted file at the temp\'s name untouched, a planted link never followed (the save took the machine\'s temp folder); RED (no exclusive create, in a copy): the link followed — a file made where it pointed', { r, r2 });
  }
  console.log('㉞ r6035 (f): a signal DURING the copy keeps the counted temp (the only whole copy)');
  if (!procHere) console.log('  ⊘ SKIP a signal during the copy: no /proc descriptors for the stand-in');
  else {
    const one = (cmdFn) => { const q = scene({ MV_FAIL: '1', TERM_COPY: '1' }), h = path.join(q.d, 'notes.txt'); fs.writeFileSync(h, OLD); const r = run(cmdFn(h), q, NEW); return { r, kept: temps(q.d).length, body: fs.readFileSync(h, 'utf8') }; };
    const A = one((h) => cmdOf(h, 'abc159')), B = one((h) => cut(cmdOf(h, 'abc159'), `trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"; exit 1' HUP INT TERM`, `trap '[ -z "$own" ] || rm -f -- "$t"; exit 1' HUP INT TERM`));
    ok(A.r.rc !== 0 && A.kept === 1 && A.body === NEW && B.kept === 0, `a TERM while the counted temp is copied in: the copy ends first (a trap runs after the foreground command — the file holds the whole new bytes), then the save ends, the temp KEPT (${A.kept}); RED (the trap without its «copying» guard, in a copy): the only whole copy removed (${B.kept})`, { A, B });
  }
  console.log('㉟ r6035 (f): set-uid is never re-armed on a plain file (ssh)');
  if (!safeHere) SKIP_SAFE('set-uid on the safe road');
  else {
    const one = (cmdFn) => { const q = scene(), h = path.join(q.d, 'tool'); fs.writeFileSync(h, OLD); fs.chmodSync(h, 0o4755); const m0 = modeOf(h); const r = run(cmdFn(h), q, NEW); return { r, m0, m: modeOf(h) }; };
    const A = one((h) => cmdOf(h, 'abc160'));
    if (A.m0 !== 0o4755) console.log('  ⊘ SKIP set-uid: this file system will not keep a set-uid bit');
    else { const B = one((h) => cut(cmdOf(h, 'abc160'), 'case $c in [rwxst]) o=$((o+w)) ;; esac', 'case $c in [rwx]) o=$((o+w)) ;; [st]) o=$((o+w+2048)) ;; esac'));
      ok(A.r.rc === 0 && /VS-SAVE-SAFE/.test(A.r.out) && A.m === 0o755 && B.m === 0o4755, `a set-uid tool of ours saved by the safe road: ${A.m.toString(8)} (the bit not re-armed); RED (a mode word read with its s, in a copy): ${B.m.toString(8)}`, { A, B }); }
  }
  console.log('㊱ B-3972 unit 2 (主开发 r14388 (1)): the release\'s sixteen «!», rewritten in five forms, PROVED EQUAL — every form branch by branch, the text byte by byte, every scene under both commands');
  {
    // (a) THE FIVE FORMS, EVERY BRANCH: each old form beside its new one in one script, under every POSIX shell here; a line a case,
    // its two answers (the status, and whether what follows in the list ran — or, for a command, how often it ran)
    const FORMS = [
      'vs_no() { if "$@"; then return 1; fi; return 0; }; vs_nt() { "$@"; case $? in 0) return 1 ;; 1) return 0 ;; esac; return 2; }; r() { k=$((k+1)); return "$1"; }',
      'mkdir -p "$W/d"; : > "$W/e"; echo x > "$W/s"; ln -s "$W/none" "$W/dl"; ln -s "$W/s" "$W/l"',
      'for x in -e -f -L -r -s; do for p in "$W/e" "$W/s" "$W/d" "$W/dl" "$W/l" "$W/none" "" "-f" "!"; do o=$( { [ ! $x "$p" ] || printf y; }; printf ":%s" "$?" ); n=$( { vs_nt [ $x "$p" ] || printf y; }; printf ":%s" "$?" ); echo "A|$x|$p|$o|$n"; o=$( { [ ! $x "$p" ] && printf y; }; printf ":%s" "$?" ); n=$( { vs_nt [ $x "$p" ] && printf y; }; printf ":%s" "$?" ); echo "A|$x&|$p|$o|$n"; done; done',
      'for a in 1 2 0 "" "!" "(" ")" "-n" "=" "-f"; do for b in 1 0 "" "=" "!"; do o=$( { [ "$a" != "$b" ] || printf y; }; printf ":%s" "$?" ); n=$( { vs_nt [ "$a" = "$b" ] || printf y; }; printf ":%s" "$?" ); echo "B|$a|$b|$o|$n"; done; done',
      'for v in 1 5 x "" "1 2"; do o=$( [ ! "$v" -gt 1 ]; printf "s%s" "$?"; { [ ! "$v" -gt 1 ] || printf y; } ); n=$( vs_nt [ "$v" -gt 1 ]; printf "s%s" "$?"; { vs_nt [ "$v" -gt 1 ] || printf y; } ); echo "X|$v|$o|$n"; done 2>/dev/null',
      'for st in 0 1 2 3 127; do k=0; if ! r "$st"; then o="T$k"; else o="F$k"; fi; k=0; if vs_no r "$st"; then n="T$k"; else n="F$k"; fi; echo "C|$st|$o|$n"; done',
      'for st in 0 1 4; do for t in "$W/out" "$W/no/out"; do L=D; [ "$t" = "$W/out" ] || L=R; o=$(if ! { k=0; r "$st"; } > "$t"; then printf "T$k"; fi; printf ":%s" "$?"); n=$(if { k=0; r "$st"; } > "$t"; then :; else printf "T$k"; fi; printf ":%s" "$?"); echo "$L|$st|$t|$o|$n"; done; done 2>/dev/null',
      'for t in "$W/out" "$W/no/out"; do o=$(if ! cat < /dev/null > "$t"; then printf T; fi; printf ":%s" "$?"); n=$(if cat < /dev/null > "$t"; then :; else printf T; fi; printf ":%s" "$?"); echo "S|$t|$o|$n"; done 2>/dev/null',
      'oe() { case "${a#-}:$h" in *[!0-9:]*|:*|*:) return 0 ;; esac; return 1; }; ne() { case "${a#-}:$h" in :*|*:) return 0 ;; esac; dg="${a#-}:$h"; while [ -n "$dg" ]; do case $dg in [0-9:]*) dg=${dg#?} ;; *) return 0 ;; esac; done; return 1; }',
      'for a in 0 123 -50 "" 1.5 12a - --5 " 5" "1 2" "4:4" "+3" "0x1"; do for h in 0 4 "" x "7:"; do oe; o=$?; ne; n=$?; echo "E|$a|$h|$o|$n"; done; done; a=$(printf \'1\\n2\'); for h in 0 4; do oe; o=$?; ne; n=$?; echo "E|newline|$h|$o|$n"; done',
    ].join('\n');
    const formsRun = [];
    for (const [bin, ...pre] of [['sh'], ['dash'], ['bash', '--posix'], ['busybox', 'sh'], ['zsh', '--emulate', 'sh'], ['mksh'], ['ksh']]) {
      if (!real(bin)) continue;
      const W = path.join(ROOT, `forms-${bin}`); fs.mkdirSync(W, { recursive: true });
      const r = cp.spawnSync(bin, [...pre, '-c', FORMS], { encoding: 'utf8', env: { ...process.env, W } });
      const rows = String(r.stdout || '').split('\n').filter(Boolean).map((l) => l.split('|')), unequal = rows.filter((x) => x[0] !== 'R' && x[x.length - 2] !== x[x.length - 1]);
      // R: a compound whose REDIRECTION the shell refuses — the new form takes the else branch everywhere (POSIX: the redirection's failure is
      // the compound's, and «!» turns it); the release's form answers the same EXCEPT under bash, which returns 1 there without its «!»
      const R = rows.filter((x) => x[0] === 'R'), rNew = R.length === 3 && R.every((x) => /^T/.test(x[x.length - 1])), rOld = R.filter((x) => x[x.length - 2] !== x[x.length - 1]).length;
      formsRun.push({ shell: [bin, ...pre].join(' '), n: rows.length, unequal: unequal.slice(0, 5).map((x) => x.join('|')), rNew, rOld, both: [...'ABCDEX'].every((L) => new Set(rows.filter((x) => x[0] === L).map((x) => x[x.length - 2])).size >= 2) });
    }
    ok(formsRun.length > 0 && formsRun[0].shell === 'sh' && formsRun.every((x) => x.n === 225 && !x.unequal.length && x.both && x.rNew && (x.rOld === 0 || /^bash\b/.test(x.shell))),
      `(a) the five forms, every branch, under ${formsRun.map((x) => x.shell).join(', ')}: 225 cases each, the old form and the new answer alike — A «[ ! X ]» → «vs_nt [ X ]» (a || list and an && list; X: a test that FAILS, its status 2 kept), B «[ a != b ]» → «vs_nt [ a = b ]», C «if ! cmd» → «if vs_no cmd» (the command run once, every status), D «if ! { … } > f; then X» → «if { … } > f; then :; else X» — and a SIMPLE command whose redirection is refused, alike everywhere; ONE NAMED DIFFERENCE: a COMPOUND whose redirection is refused — the new form takes its else branch under every shell (POSIX), the release's form too except under bash, which returns 1 there and drops its «!» (${formsRun.filter((x) => x.rOld).map((x) => x.shell).join(', ') || 'no bash here'}) — the scene below shows what that made of a save, E the digits case → its two edge cases and a loop of the shell's own trims (no outside program)`, formsRun);
    // (b) THE TEXT: the release's script, its sixteen «!» rewritten by THE TABLE (each old form found as often as the table says)
    // and its three values moved from the text to arguments, IS today's script byte for byte (its lines joined by «; »)
    const T16 = [   // [form, the release's text, today's, how often, where (the rows of the unit's line, in the release's order)]
      ['B', '[ "${1-}" != 0 ]', 'vs_nt [ "${1-}" = 0 ]', 1, 'row 1 · room(): a file system that states no blocks'],
      ['A', '[ ! -f "$f" ]', 'vs_nt [ -f "$f" ]', 2, 'rows 2 and 11 · room() and the temp\'s fill: the file\'s own blocks counted only where it is a file'],
      ['A', '[ ! -s "$f" ]', 'vs_nt [ -s "$f" ]', 1, 'row 3 · room(): a file of bytes but no blocks'],
      ['B', '[ "${h:-0}" != 0 ]', 'vs_nt [ "${h:-0}" = 0 ]', 1, 'row 4 · room(): the same'],
      ['E', 'case "${a#-}:$h" in *[!0-9:]*|:*|*:) return 0 ;; esac', 'case "${a#-}:$h" in :*|*:) return 0 ;; esac; dg="${a#-}:$h"; while [ -n "$dg" ]; do case $dg in [0-9:]*) dg=${dg#?} ;; *) return 0 ;; esac; done', 1, 'row 5 · room(): a free count or a size that is no number'],
      ['A', '[ ! -e "$f" ]', 'vs_nt [ -e "$f" ]', 1, 'row 6 · the safe test: a new file'],
      ['A', '[ ! -L "$f" ]', 'vs_nt [ -L "$f" ]', 2, 'rows 7 and 8 · the safe test: never a link'],
      ['D', 'if ! { opened=1; echo VS-SAVE-OPEN >&2; cat; } > "$f"; then ', 'if { opened=1; echo VS-SAVE-OPEN >&2; cat; } > "$f"; then :; else ', 1, 'row 9 · the direct write'],
      ['D', 'if ! cat > "$t"; then ', 'if cat > "$t"; then :; else ', 1, 'row 10 · the temp\'s fill'],
      ['A', '[ ! -r "$t" ]', 'vs_nt [ -r "$t" ]', 1, 'row 12 · the safe road\'s sync of its temp'],
      ['B', '[ "$(ino "$f")" != "$i0" ]', 'vs_nt [ "$(ino "$f")" = "$i0" ]', 1, 'row 13 · the file still the one the save saw'],
      ['B', '[ "$(ino "$f")" != "$ti" ]', 'vs_nt [ "$(ino "$f")" = "$ti" ]', 1, 'row 14 · a rename said failed that did happen'],
      ['C', 'if ! room; then ', 'if vs_no room; then ', 1, 'row 15 · the copy\'s room'],
      ['D', 'if ! { opened=1; cat <&3; } > "$f"; then ', 'if { opened=1; cat <&3; } > "$f"; then :; else ', 1, 'row 16 · the copy into the file'],
    ];
    const relText = REL.saveScriptOf({ bytes: N, rnd: 'abc123', syncFile: IS.SYNC_FILE, direct: null }), newText = RS.saveScriptOf({ syncFile: IS.SYNC_FILE });
    const rewrite = (text, rows) => { let x = text; const counts = rows.map(([, from, to, k]) => { const got = x.split(from).length - 1; x = x.split(from).join(to); return got === k; }); return { x, counts }; };
    const VALUES = [['', 'case $1 in home) f=$HOME${2:+/$2} ;; *) f=$2 ;; esac;', `vs_no() { if "$@"; then return 1; fi; return 0; }\nvs_nt() { "$@"; case $? in 0) return 1 ;; 1) return 0 ;; esac; return 2; }\n${['m', 'fp', 'n', 'R', 'D'].map((v, i) => RC.decodeArg(v, i + 1)).join('; ')}\ncase $m in home) f=$HOME\${fp:+/$fp} ;; *) f=$fp ;; esac;`, 1],
      ['', `n=${N}; D=; d=$(dirname`, 'd=$(dirname', 1], ['', '.vs-save-abc123"', '.vs-save-$R"', 2]];
    // r14473 (5): THE ORACLE PINNED — a digest of its four functions' text, byte for byte: the oracle and today's text never move together unseen
    const ORACLE_SHA256 = '7f6993d58944842a4a2283b90705d4b224c12f315782bec5ed88d28826b5ae0b', oracleSha = (t) => require('crypto').createHash('sha256').update(t.slice(t.indexOf('const shqSh = '), t.indexOf('module.exports'))).digest('hex');
    const oracleText = fs.readFileSync(path.join(REPO, 'scripts/fixtures/remote-save-release.cjs'), 'utf8');
    ok(oracleSha(oracleText) === ORACLE_SHA256 && oracleSha(oracleText.replace('umask 077', 'umask 022')) !== ORACLE_SHA256, '(b) the oracle is the release\'s text as frozen: its four functions\' digest pinned here (sha-256 7f6993d58944…); RED (one byte of it moved, in a copy): another digest');
    const proved = (text) => { const a = rewrite(relText, T16), b = rewrite(a.x, VALUES); return a.counts.every(Boolean) && b.counts.every(Boolean) && b.x.split('\n').join('; ') === text; };
    ok(T16.reduce((a, x) => a + x[3], 0) === 16 && (relText.match(/!/g) || []).length === 16 && !newText.includes('!') && newText.split('$?').length === 2 && newText.includes('vs_nt() { "$@"; case $? in') && RC.scriptFault(newText) === null && proved(newText) && !proved(newText.split('vs_nt [ -r "$t" ]').join('[ -r "$t" ]')),
      '(b) the text: the release\'s script with its sixteen «!» rewritten by the table (each old form found as often as it says) and its values moved to arguments IS today\'s, byte for byte — no «!», no «$?» read in a rewritten branch (its one read is vs_nt\'s own), inside the builder\'s alphabet; RED (one rewrite turned back, in a copy): not equal', { counts: rewrite(relText, T16).counts });
    // (c) EVERY SCENE UNDER BOTH COMMANDS: the release's (the oracle, frozen) and today's built one, each in a fresh scene made alike —
    // the same words, the same file (bytes, mode, inode kept or new, links), the same temps left, the same steps (the stand-ins' log)
    const BIG2 = 'b'.repeat(200 * 1024), HALF = NEW.slice(0, 200);
    const plainF = (s) => { const f = path.join(s.d, 'notes.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(f, 0o640); return { f }; };
    const newF = (s) => ({ f: path.join(s.d, 'fresh.txt') });
    const linkF = (s) => { const f = path.join(s.d, 'shared.txt'); fs.writeFileSync(f, OLD); fs.linkSync(f, path.join(s.d, 'other-name.txt')); return { f }; };
    const noTempF = (s) => { s.e.TMPDIR = path.join(s.d, 'no-such-temp-folder'); const dir = path.join(s.d, 'ro'); fs.mkdirSync(dir); const f = path.join(dir, 'notes.txt'); fs.writeFileSync(f, OLD); fs.chmodSync(dir, 0o555); return { f, after: () => fs.chmodSync(dir, 0o755) }; };
    const SCENES = [   // [its name, its road, the rows it walks, env, setup, the bytes sent, { bytes, direct }, the word its road says, what it needs to say it]
      ['a plain file', 'safe', '1-6 8 10 12 13', {}, plainF, NEW, {}, /VS-SAVE-SAFE/, ['safe']],
      ['a plain file, CUT (200 bytes of all)', 'safe', '1-6 8 10', {}, plainF, HALF, {}, /did not arrive whole/, []],
      ['a new file', 'safe', '1-3 5-7 10 12', {}, newF, NEW, {}, /VS-SAVE-SAFE/, ['safe']],
      ['a temp that fills up', 'safe', '1-6 8 10 11', { CAT_FULL: 'temp' }, plainF, NEW, {}, /VS-SAVE-AGAIN no-room/, ['proc']],
      ['a new file whose temp fills up', 'safe', '1-3 5-7 10 11', { CAT_FULL: 'temp' }, newF, NEW, {}, /could not hold the new bytes/, ['proc']],
      ['a rename said failed that happened', 'safe', '1-6 8 10 12-14', { MV_LIES: '1' }, plainF, NEW, {}, /VS-SAVE-SAFE/, ['safe']],
      ['the file replaced during the sync', 'safe', '1-6 8 10 12 13', {}, (s) => { const o = plainF(s); s.e.SWAP_DURING_SYNC = o.f; return o; }, NEW, {}, /changed on that machine/, ['safe']],
      ['a second link', 'copy', '1-6 8 10 15 16', {}, linkF, NEW, {}, /VS-SAVE-LOCAL/, []],
      ['a second link, CUT', 'copy', '1-6 8 10', {}, linkF, HALF, {}, /did not arrive whole/, []],
      ['a copy that runs out', 'copy', '1-6 8 10 12-16', { MV_FAIL: '1', CAT_FULL: 'copy' }, plainF, NEW, {}, /VS-SAVE-AGAIN torn/, ['proc']],
      ['no room for the copy', 'copy', '1-6 8 10 12-15', { MV_FAIL: '1', DF_AVAIL: '0' }, plainF, BIG2, { bytes: BIG2.length }, /VS-SAVE-AGAIN no-room/, []],
      ['no room for the copy, NO expr on that machine', 'copy', '1-6 8 10 12-15', { MV_FAIL: '1', DF_AVAIL: '0', EXPR_GONE: '1' }, plainF, BIG2, { bytes: BIG2.length }, /VS-SAVE-AGAIN no-room/, []],
      ['a file of bytes but no blocks', 'copy', '1-4 6 8 10 12-16', { MV_FAIL: '1', DF_AVAIL: '0', DU_ZERO: '1' }, plainF, BIG2, { bytes: BIG2.length }, /VS-SAVE-LOCAL/, []],
      ['a file system of no blocks', 'copy', '1 6 8 10 12-16', { MV_FAIL: '1', DF_NOBLOCKS: '1' }, plainF, NEW, {}, /VS-SAVE-LOCAL/, []],
      ['a free count that is no number', 'copy', '1-6 8 10 12-16', { MV_FAIL: '1', DF_AVAIL: '1.5' }, plainF, NEW, {}, /VS-SAVE-LOCAL/, []],
      ['no temp possible', 'direct', '1-5 9', {}, noTempF, NEW, {}, /VS-SAVE-DIRECT no-temp/, ['user']],
      ['no temp possible, CUT', 'direct', '1-5 9', {}, noTempF, HALF, {}, /stopped short/, ['user']],
      ['a direct write that fails', 'direct', '1-5 9', { CAT_DIRECT_FAIL: '1' }, noTempF, NEW, {}, /VS-SAVE-CUT/, ['user', 'proc']],
      ['the second send (after «no room»)', 'direct', '9', {}, plainF, NEW, { direct: 'no-room' }, /VS-SAVE-DIRECT no-room/, []],
    ];
    const can = (needs) => needs.every((x) => (x === 'safe' ? safeHere : x === 'proc' ? procHere : !isRoot));
    const digestOf = (s, r, f, i0) => {
      const norm = (x) => String(x || '').split(s.d).join('D').replace(/\.vs-save-[0-9a-f]+/g, '.vs-save-R').replace(/^([^:\n]*): (?:line )?\d+: /gm, '$1: N: ');   // a shell's own message names its line: one line today, many at the release
      let file = 'absent', mode = null, same = null, links = null;
      if (fs.existsSync(f)) { const st = fs.lstatSync(f); try { file = fs.readFileSync(f, 'utf8'); } catch { file = 'unreadable'; } mode = st.mode & 0o7777; same = i0 === null ? 'new' : st.ino === i0; links = st.nlink; }
      return JSON.stringify({ rc: r.rc, out: norm(r.out), err: norm(r.err), file, mode, same, links, left: [path.dirname(f), s.e.TMPDIR].map((x) => temps(x).length), log: s.log() });
    };
    const play = (sc, form, mutate = null) => {
      const [, , , env, setup, input, o] = sc, s = scene({ ...env }), st = setup(s), f = st.f, i0 = fs.existsSync(f) ? ino(f) : null, bytes = o.bytes ?? N, direct = o.direct ?? null;
      const c = form === 'release' ? REL.buildRemoteSave({ file: f, bytes, rnd: 'abc180', syncFile: IS.SYNC_FILE, direct }) : (mutate || ((x) => x))(cmdOf(f, 'abc180', IS.SYNC_FILE, direct, bytes));
      const r = run(c, s, input); if (st.after) st.after();
      return { r, s, d: digestOf(s, r, f, i0) };
    };
    const rel = new Map(), table = [];
    for (const sc of SCENES) {
      const a = play(sc, 'release'), b = play(sc, 'built'); rel.set(sc[0], a.d);
      const said = can(sc[8]) ? sc[7].test(b.r.out + b.r.err) : null;
      table.push({ scene: sc[0], road: sc[1], rows: sc[2], equal: a.d === b.d, said, ...(a.d === b.d ? {} : { release: a.d.slice(0, 400), built: b.d.slice(0, 400) }) });
    }
    console.log(`  the scenes (the road, the rows of the line's table walked, its word said where this machine forms that road): ${table.map((x) => `${x.scene} [${x.road}: ${x.rows}] ${x.equal ? '=' : '≠'}${x.said === null ? ' (its word not asked here)' : ''}`).join(' · ')}`);
    ok(table.every((x) => x.equal && x.said !== false) && ['safe', 'copy', 'direct'].every((road) => table.some((x) => x.road === road && /CUT/.test(x.scene))),
      `(c) ${table.length} scenes, each under the release's command and today's built one: the same words, the same file, the same temps left, the same steps — the safe road, the copy road and the direct road, each with a cut`, table.filter((x) => !x.equal || x.said === false));
    // THE NAMED DIFFERENCE, ITS SCENE (the gate at c42ef3322): bash as the far machine's sh, the direct road into a file the machine
    // refuses to open (read-only, its old bytes as many as the new): the release's form took NEITHER branch there — its refusal skipped,
    // its count read the OLD file: «VS-SAVE-DIRECT» — a FALSE «saved»; today's: the machine's own refusal, «not saved», the file as it was
    if (!real('bash') || isRoot) console.log(`  ⊘ SKIP the scene under bash as the far sh: ${isRoot ? 'this run is root (it opens a read-only file)' : 'no bash on this machine'}`);
    else {
      const BSH = path.join(ROOT, 'bash-as-sh'); fs.mkdirSync(BSH, { recursive: true }); fs.writeFileSync(path.join(BSH, 'sh'), `#!/bin/sh\nexec ${real('bash')} --posix "$@"\n`); fs.chmodSync(path.join(BSH, 'sh'), 0o755);
      const OLDN = 'o'.repeat(N + 10);
      const roOf = (underBash) => { const q = scene({ TMPDIR: '/nonexistent-folder-of-this-suite' }), dir = path.join(q.d, 'ro'); fs.mkdirSync(dir); const f = path.join(dir, 'notes.txt'); fs.writeFileSync(f, OLDN); fs.chmodSync(f, 0o444); fs.chmodSync(dir, 0o555); if (underBash) q.e.PATH = `${BSH}:${q.e.PATH}`; return { q, dir, f }; };
      const playRo = (underBash, form) => { const o = roOf(underBash), c = form === 'release' ? REL.buildRemoteSave({ file: o.f, bytes: N, rnd: 'abc181', syncFile: IS.SYNC_FILE, direct: null }) : cmdOf(o.f, 'abc181', IS.SYNC_FILE, null, N); const r = run(c, o.q, NEW, underBash ? path.join(BSH, 'sh') : 'sh'); fs.chmodSync(o.dir, 0o755); fs.chmodSync(o.f, 0o644); return { r, body: fs.readFileSync(o.f, 'utf8') }; };
      const relB = playRo(true, 'release'), newB = playRo(true, 'built'), relD = playRo(false, 'release'), newD = playRo(false, 'built');
      const refused = (x) => x.r.rc !== 0 && !/VS-SAVE-/.test(x.r.out) && x.body === OLDN;
      ok(refused(newB) && refused(newD) && refused(relD) && relB.r.rc === 0 && /VS-SAVE-DIRECT no-temp/.test(relB.r.out) && relB.body === OLDN,
        'THE NAMED DIFFERENCE, its scene: bash as the far sh, a direct write into a file the machine refuses to open (its old bytes as many as the new): today\'s command — the machine\'s own refusal, «not saved», the file as it was (as under sh, and as the release under sh); the RELEASE\'s under bash — «VS-SAVE-DIRECT» with the file untouched: a FALSE «saved» (its «!» dropped by bash, its refusal skipped)', { relB, newB, relD, newD });
    }
    // THE TABLE's OWN REDS: a deliberately WRONG rewrite of each form (its branch turned, in a copy) answers otherwise on the scene that walks it
    const REDS = [   // [form, the scene, today's text, the wrong one, what the wrong one does there, what it needs]
      ['A', 'a plain file', 'vs_nt [ -r "$t" ] || sync_file', '[ -r "$t" ] || sync_file', (p) => !p.s.log().some((l) => l === 'sync -d -- D/.vs-save-R'), 'the temp never synced', ['safe']],
      ['B', 'a plain file', 'vs_nt [ "$(ino "$f")" = "$i0" ] || still=1', '[ "$(ino "$f")" = "$i0" ] || still=1', (p) => /changed on that machine/.test(p.r.err), 'a file that did not change refused as changed', ['safe']],
      ['C', 'a second link', 'if vs_no room; then', 'if room; then', (p) => /VS-SAVE-AGAIN no-room/.test(p.r.out), '«no room» said where there was room', []],
      ['D', 'a second link', '} > "$f"; then :; else copying=;', '} > "$f"; then :; fi; if :; then copying=;', (p) => /VS-SAVE-AGAIN torn/.test(p.r.out), 'a whole copy said torn', []],
      ['E (the unit\'s first text)', 'no room for the copy, NO expr on that machine', 'dg="${a#-}:$h"; while [ -n "$dg" ]; do case $dg in [0-9:]*) dg=${dg#?} ;; *) return 0 ;; esac; done', 'expr "X${a#-}:$h" : \'X[0-9:]*$\' >/dev/null || return 0', (p) => /VS-SAVE-LOCAL/.test(p.r.out), 'its expr missing there: room said, a copy that cannot fit begun (r14473 (1))', []],
      ['E', 'no room for the copy', '[0-9:]*) dg=${dg#?} ;; *) return 0 ;;', '[0-9:]*) return 0 ;; *) dg=${dg#?} ;;', (p) => /VS-SAVE-LOCAL/.test(p.r.out), 'a copy that cannot fit begun', []],
    ];
    for (const [form, name, from, to, wrong, what, needs] of REDS) {
      if (!can(needs)) { SKIP_SAFE(`the table's red for form ${form} (${what})`); continue; }
      const p = play(SCENES.find((x) => x[0] === name), 'built', (c) => cut(c, from, to));
      ok(p.d !== rel.get(name) && wrong(p), `RED of the table, form ${form} (a wrong rewrite, its branch turned, in a copy) on «${name}»: ${what} — never the release's answer`, { r: p.r, log: p.s.log() });
    }
  }
  console.log('㊲ B-3972 unit 2 (主开发 r14388 (2)): a path the one builder refuses (a NUL, past its bound) — refused BY NAME before any byte, no ssh started; the page says it in en / zh / ja');
  {
    const W1 = 'not saved: the path holds a NUL character, which cannot be sent to that machine — nothing was sent, the file there is as it was', W2 = 'not saved: the path is too long to send to that machine — nothing was sent, the file there is as it was';
    const FW = require(path.join(REPO, 'src/server/file-writes.js')), FX = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8');
    const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const keyed = (d, w) => { const i = d.indexOf(`  "${w}": "`); return i >= 0 && d[i + w.length + 7] !== '"'; };
    const tryWrite = async (o, p) => { try { await o._sshWrite('m9', p, Buffer.from(NEW)); return null; } catch (e) { return e; } };
    const named = (e, why) => !!e && e.code === 'save_path_refused' && !!e.params && e.params.why === why && /^not saved: its path cannot be sent to that machine — /.test(e.message) && FW.answerOf(e, 'm9') === null && JSON.stringify(RF.fsErrorBody(e)) === JSON.stringify({ error: e.message, code: 'save_path_refused', params: { why } });
    const s = scene(), fsr = fsrOf(s), nul = await tryWrite(fsr, path.join(s.d, 'a\u0000b.txt')), long = await tryWrite(fsr, path.join(s.d, 'l'.repeat(70000)));
    // RED: the release's road (its save command from the oracle, no refusal by name, in a copy of src/remote-fs.js): the NUL is node's
    // own error, unnamed; the long path IS SENT (an ssh started with it)
    // the release had no bound of both sends either (r14473 (6)): both red copies start from the text without it
    const RFSRC = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8');
    const PRE = "    try { RC.remoteCommand(saveScriptOf({ syncFile: SYNC_FILE }), saveArgsOf({ file: filePath, bytes: bytes.length, rnd: '0'.repeat(12), direct: SECOND_SEND_LONGEST })); }\n    catch (e) { throw BUILDER_REFUSED.has(e && e.code) ? savePathRefused(e) : e; }\n";
    const NOPRE = anchored(RFSRC, PRE, '', 'the bound of both sends cut'), at = NOPRE.indexOf('      let child;\n      try { child = '), end = at < 0 ? -1 : NOPRE.indexOf('\n', NOPRE.indexOf('// any other throw: as at the release', at));
    if (at < 0 || end < 0) throw new Error('RED\'s anchor gone: the save\'s spawn and its refusal (src/remote-fs.js)');
    const RELEASE_SPAWN = `      const child = ${['spawn(', "'ssh'"].join('')}, [...this.hosts.sshArgs(h, { multiplex: true }), '--', require(${JSON.stringify(path.join(REPO, 'scripts/fixtures/remote-save-release.cjs'))}).buildRemoteSave({ file: filePath, bytes: bytes.length, rnd: require('crypto').randomBytes(6).toString('hex'), syncFile: SYNC_FILE, direct })], { env: this.hosts.sshEnv() });`;
    const RF_REL = require(MC.write('src/remote-fs.js', NOPRE.slice(0, at) + RELEASE_SPAWN + NOPRE.slice(end), 'release-save'));
    const s0 = scene(), rel0 = Object.assign(new RF_REL.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => s0.e }), { _tellDirect: true });
    const nul0 = await tryWrite(rel0, path.join(s0.d, 'a\u0000b.txt')), sentNul = sends(s0), long0 = await tryWrite(rel0, path.join(s0.d, 'l'.repeat(70000))), sentLong = sends(s0) - sentNul;
    // r14473 (6): THE BOUND OF BOTH SENDS — a path whose FIRST send fits by 3 bytes while its second («no-room», the send that mends a torn
    // file) would not: refused up front, by name, no ssh; RED (that check cut, in a copy): the first send IS sent
    const lenOf = (file, direct = null) => RC.remoteCommand(RS.saveScriptOf({ syncFile: IS.SYNC_FILE }), RS.saveArgsOf({ file, bytes: N, rnd: '0'.repeat(12), direct })).length;
    const nearOf = (dir) => { const base = path.join(dir, 'fit-'); return base + 'x'.repeat(RC.MAX_COMMAND - 3 - lenOf(base)); };
    const near = nearOf(s.d), nearFits = lenOf(near) === RC.MAX_COMMAND - 3 && (() => { try { lenOf(near, 'no-room'); return false; } catch (e) { return !!e && e.code === 'remote_command_too_long'; } })(), nearE = await tryWrite(fsr, near);
    const RF_NOPRE = require(MC.write('src/remote-fs.js', NOPRE, 'no-second-bound'));
    const s1 = scene(), pre0 = Object.assign(new RF_NOPRE.RemoteFs({ get: (id) => ({ id, name: id }), sshArgs: () => ['-o', 'BatchMode=yes', 'made-up'], sshEnv: () => s1.e }), { _tellDirect: true });
    await tryWrite(pre0, nearOf(s1.d)); const sentNear = sends(s1);
    ok(named(nul, 'nul') && named(long, 'too-long') && nearFits && named(nearE, 'too-long') && sends(s) === 0 && sentNear === 1
      && FX.includes(`if (d && d.code === 'save_path_refused') return p.why === 'nul' ? t('${W1}') : t('${W2}');`) && [zh, ja].every((d) => keyed(d, W1) && keyed(d, W2))
      && !(nul0 && nul0.code === 'save_path_refused') && !(long0 && long0.code === 'save_path_refused') && sentLong === 1,
      'a NUL in the path, and a path past the builder\'s bound: each refused by name (save_path_refused, its why), FAILED (never «may have been saved»), the code and why carried to the page, no ssh started, no byte sent; a path whose first send fits by 3 bytes but whose second («no-room») would not: refused the same, up front; the page words each in the reader\'s language (zh, ja); RED (the release\'s road, in a copy): the NUL is node\'s own unnamed error, the long path is SENT; RED (the bound of both sends cut, in a copy): the near path\'s first send IS sent',
      { nul: nul && { code: nul.code, params: nul.params, message: nul.message }, long: long && { code: long.code, params: long.params, message: String(long.message).slice(0, 300) }, sends: sends(s), near: nearE && { code: nearE.code, params: nearE.params }, sentNear, nul0: String(nul0 && nul0.message).slice(0, 200), long0: String(long0 && long0.message).slice(0, 200), sentLong });
  }
} finally { try { fs.chmodSync(path.join(ROOT, 'dev'), 0o755); } catch { } fs.rmSync(ROOT, { recursive: true, force: true }); }
// ⑮ r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): THE DEVICE's READS, each read from the
// agent's own text (src/agentd/agentd.js) and run over a stand-in fs that answers SHORT, then 0: read-range sends the bytes READ
// (never zeros counted and hashed as the file's); readAtMost and readHeadOf read to the length asked at their start or throw
// («not read» — their callers count it). REDS: the release's lines (a padded buffer; a short file taken as the whole)
console.log('⑮ r7308 the device\'s reads: a short read is sent short or refused, never padded');
{
  const AG = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  const cut = (src, head, end = '\n  },') => { const i = src.indexOf(head), j = src.indexOf(end, i); return i >= 0 && j > i ? src.slice(i + head.length - (head.endsWith('{') ? 1 : 0), j + end.length - 1) : null; };
  // r7700: the agent reads through its ONE counted reader (attach-roads.js readAt, the module-level readCounted): handed in as such
  const readCounted = require(path.join(REPO, 'src/agentd/attach-roads.js')).readAt;
  const actOf = (src) => { const i = src.indexOf("  'read-range': (m) => {"), j = src.indexOf('\n  },', i); return new Function('require', 'Buffer', 'readCounted', `return (${src.slice(i + "  'read-range': ".length, j + 4)});`); };   // eslint-disable-line no-new-func
  const fnOf = (src, name) => { const i = src.indexOf(`function ${name}(`), j = src.indexOf('\n}\n', i); return new Function('fs', 'Buffer', 'readCounted', `return (${src.slice(i, j + 2)});`); };   // eslint-disable-line no-new-func
  // a stand-in fs over a 20-byte file: its reads answer 5 bytes, then 0 (a file that shrank under the read, a mount that answers short)
  const shortFs = () => { let k = 0; return { ...fs, openSync: () => 99, closeSync: () => { }, fstatSync: () => ({ size: 20 }), readSync: (fd, b, off, len) => { const c = k++ === 0 ? Math.min(5, len) : 0; for (let i = 0; i < c; i++) b[off + i] = 0x61 + i; return c; } }; };
  const act = (src) => actOf(src)((n) => (n === 'fs' ? shortFs() : require(n)), Buffer, readCounted)({ path: '/made/up', start: 0, len: 20 });
  const a = act(AG);
  ok(a.size === 20 && a.data.length === 5 && !a.data.includes(0), `⑮ read-range over a short read sends the 5 bytes READ, not 20 with zeros (${a.data.length} bytes)`, a.data.length);
  const NOW_RR = "      const got = readCounted(f, fd, start, len);   // r7700: the agent's one counted reader\n      return { size, data: got || Buffer.alloc(0) };\n";
  const OLD_RR = "      const buf = Buffer.alloc(len);\n      if (len) f.readSync(fd, buf, 0, len, start);\n      return { size, data: buf };\n";   // stale-pins: kept — the release's read, planted back as the RED CONTROL
  const ar = act(anchored(AG, NOW_RR, OLD_RR, 'r7308 the release read-range'));
  ok(ar.data.length === 20 && ar.data.includes(0), `⑮ RED CONTROL: the release's read-range sends 20 bytes, zeros counted as the file's (${ar.data.length})`, ar.data.length);
  const atMost = (src) => { try { return { v: fnOf(src, 'readAtMost')(shortFs(), Buffer, readCounted)('/made/up', 100) }; } catch (e) { return { threw: e && e.code }; } };
  const head = (src) => { try { return { v: fnOf(src, 'readHeadOf')(shortFs(), Buffer, readCounted)('/made/up', 100) }; } catch (e) { return { threw: e && e.code }; } };
  const m1 = atMost(AG), h1 = head(AG);
  ok(m1.threw === 'ESHORTREAD' && h1.threw === 'ESHORTREAD', `⑮ readAtMost and readHeadOf over a short read: «not read» (${m1.threw}, ${h1.threw}) — never a 5-byte file taken for the 20`, { m1, h1 });
  const OLD_AM = "  try { const b = Buffer.alloc(max + 1); const n = fs.readSync(fd, b, 0, max + 1, 0); return n > max ? null : raw ? b.subarray(0, n) : b.subarray(0, n).toString('utf-8'); }\n  finally { fs.closeSync(fd); }\n";   // stale-pins: kept
  const i0 = AG.indexOf('function readAtMost('), i1 = AG.indexOf('  try {\n', i0), i2 = AG.indexOf('  } finally { fs.closeSync(fd); }\n', i1) + '  } finally { fs.closeSync(fd); }\n'.length;
  const relAM = AG.slice(0, i1) + OLD_AM + AG.slice(i2);
  const mr = atMost(relAM);
  ok(mr.v === 'abcde', `⑮ RED CONTROL: the release's readAtMost takes the 5 bytes read for the whole file («${mr.v}»)`, mr);
}

report();
