#!/usr/bin/env node
// test-remote-save-equal — B-3972 unit 2's PROOF BY MANY SHELL RUNS, the HEAVY twin of scripts/test-remote-save-safe.mjs (主开发 r14503:
// a proof made of many shell runs belongs in a heavy suite): its leg ㊱'s forms table and scenes, moved WHOLE, line for line. The save
// over ssh is the one builder's command (src/remote-shell.js saveScriptOf / saveArgsOf through src/remote-command.js); the release's
// sixteen «!» are rewritten in five forms, and this suite proves them EQUAL to the release's text (scripts/fixtures/remote-save-release.cjs,
// the oracle — its digest and the text proof stay in the fast suite): (a) every form, branch by branch, under every POSIX shell here,
// with ONE NAMED DIFFERENCE (bash drops the «!» of a compound whose redirection fails — the release's fault, cured); (c) nineteen
// scenes, each under the release's command and today's built one, on the safe, the copy and the direct road, each with a cut; the
// named difference's scene under bash as the far sh; the table's own reds, one wrong rewrite per form. ⓪ its stand-in rig is the fast
// suite's, byte for byte (one text in two suites). Run: node scripts/test-remote-save-equal.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch } from './scratch.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const RS = require(path.join(REPO, 'src/remote-shell.js')), IS = require(path.join(REPO, 'src/install-slot.js'));
const RC = require(path.join(REPO, 'src/remote-command.js')), REL = require(path.join(REPO, 'scripts/fixtures/remote-save-release.cjs'));
const ROOT = scratch('remote-save-equal');
// ── THE SAVE's STAND-IN RIG — ONE TEXT in two suites (B-3972 unit 2, 主开发 r14503): scripts/test-remote-save-equal.mjs holds it byte for byte and says so ──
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
const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;
// a machine that marks every file (an SELinux label: ls shows «.»; or any xattr getfattr lists) never forms the safe road — by design,
// so the legs that need it are skipped BY NAME there; and the full-disk stand-in needs Linux's /proc descriptors
const safeHere = (() => { const f = path.join(ROOT, 'probe-mark'); fs.writeFileSync(f, 'x'); const w = (String(cp.spawnSync(real('ls'), ['-lnd', '--', f], { encoding: 'utf8' }).stdout || '').split(/\s+/)[0] || '').length === 10;
  const gr = real('getfattr') ? cp.spawnSync(real('getfattr'), ['-m', '-', '--', f], { encoding: 'utf8' }) : null, x = gr ? (gr.status === 0 ? String(gr.stdout || '').trim() : 'its getfattr fails') : ''; fs.rmSync(f); return w && !x; })();   // a getfattr that fails is no answer (the script's own rule on Linux)
const procHere = fs.existsSync('/proc/self/fd/1');
const SKIP_SAFE = (what) => console.log(`  ⊘ SKIP ${what}: this machine marks every file (ls -lnd shows a mark, or getfattr lists one) or its getfattr fails — its saves go in place, by design`);
// ── END OF THE RIG ──
// the rig's two markers (⓪ slices this file and the fast suite between them)
const RIG_FROM = ['// ── THE SAVE', "'s STAND-IN RIG"].join(''), RIG_TO = ['// ── END OF', ' THE RIG ──'].join('');
try {
  console.log('⓪ the stand-in rig is the fast suite\'s, byte for byte: one text in two suites');
  {
    const rigOf = (t) => { const a = t.indexOf(RIG_FROM), b = t.indexOf(RIG_TO); return a >= 0 && b > a ? t.slice(a, b) : null; };
    const own = rigOf(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8')), fast = rigOf(fs.readFileSync(path.join(REPO, 'scripts/test-remote-save-safe.mjs'), 'utf8'));
    ok(own !== null && own.length > 1000 && own === fast, `the rig (the stand-in programs, the scenes, the one builder's command: ${own ? own.split('\n').length : 0} lines) is test-remote-save-safe's own, byte for byte`);
  }
  console.log('㊱ B-3972 unit 2 (主开发 r14388 (1), r14503): the release\'s sixteen «!», rewritten in five forms, PROVED EQUAL — every form branch by branch, every scene under both commands');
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
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
