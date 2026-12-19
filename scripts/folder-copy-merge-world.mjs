// folder-copy-merge-world.mjs — THE ONE WORLD of test-folder-copy-merge and test-folder-copy-merge-ends (B-7e49, 主开发 r11429; lane
// bl-tests-a, 2026-12-12). Every line below is test-folder-copy-merge's own, moved word for word: the head both halves read (the
// stand-in machine on a sandbox PATH, the route's and the worker's copies, the transfer harness and its helpers). The counts are
// the checker's own, one per process: each suite's last line reads them.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('folder-copy-merge', REPO);
const ROOT = scratch('folder-copy-merge');
const real = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const stub = (name, body) => { fs.writeFileSync(path.join(BIN, name), `#!/bin/sh\n${body}\n`); fs.chmodSync(path.join(BIN, name), 0o755); };
stub('sync', 'if [ "$1" = --help ]; then echo "  -d, --data             sync only file data, no unneeded metadata"; echo "  -f, --file-system      sync the file systems that contain the files"; exit 0; fi; echo "sync $*" >> "$LOG"; if [ -n "$SYNC_FAIL_ON" ]; then case "$*" in *"$SYNC_FAIL_ON"*) echo "sync: error syncing: Input/output error" >&2; exit 1 ;; esac; fi; if [ -n "$SYNC_FAIL_END" ]; then case "$*" in *"$SYNC_FAIL_END") echo "sync: error syncing: Input/output error" >&2; exit 1 ;; esac; fi; exit 0');
stub('uname', `if [ -n "$UNAME" ]; then echo "$UNAME"; else exec ${real('uname')} "$@"; fi`);
// mv: MV_FAIL_ON makes the move of a name holding it fail, as a full or refusing disk would
stub('mv', `echo "mv $*" >> "$LOG"; if [ -n "$MV_FAIL_ON" ]; then case "$*" in *"$MV_FAIL_ON"*) echo "mv: cannot move: No space left on device" >&2; exit 1 ;; esac; fi; exec ${real('mv')} "$@"`);
// ssh: a login starts in its home and runs the command under ITS shell (SSH_LOGIN=zsh: a Mac's); SSH_RELAY=1: the channel as sshd keeps
// it — the remote command's output goes through relays the client's death cuts, so its next write meets a closed pipe (never a signal
// to the remote shell); $LOG.done is said when the remote command has ended
stub('ssh', `while [ $# -gt 0 ] && [ "$1" != -- ]; do shift; done; shift; cd "$HOME" 2>/dev/null || :
if [ -n "\${SSH_AFTER-}" ]; then i=0; while [ ! -e "$SSH_AFTER" ] && [ "$i" -lt 400 ]; do sleep 0.05; i=$((i+1)); done; fi
if [ -n "\${SSH_RELAY-}" ]; then rm -f "$LOG.o" "$LOG.e"; mkfifo "$LOG.o" "$LOG.e"; cat "$LOG.o" & o=$!; cat "$LOG.e" >&2 & e=$!; trap 'kill "$o" "$e" 2>/dev/null; exit 143' TERM
  exec 3<&0; { /bin/sh -c "$1" <&3 3<&- > "$LOG.o" 2> "$LOG.e"; r=$?; : > "$LOG.done"; exit "$r"; } > /dev/null 2>&1 & c=$!; exec 3<&-; wait "$c"; r=$?; wait "$o" "$e"; exit "$r"; fi
if [ -n "\${SSH_LINGER-}" ]; then \${SSH_LOGIN:-/bin/sh} -c "$1"; r=$?; exec 0<&-; sleep 0.5; exit "$r"; fi
exec \${SSH_LOGIN:-/bin/sh} -c "$1"`);
// tar: TAR_HOLD=<mark> makes an EXTRACT hold after its bytes landed until <mark>.go (counted 50 ms turns, a ceiling never the judge),
// saying <mark>.held — the leg's signal arrives while the merge's command waits on it (a file mark: the stand-in lesson)
// TAR_C_MODE: an ARCHIVE whose members carry that mode change (GNU tar --mode) — a copy read by a more privileged user, its folders
// unreadable to their owner on the destination
// TAR_C_FAKE: head's own words never pass (a head that ignores SIGPIPE says its own English broken pipe): the stand-in's line is the only one
stub('tar', `if [ -n "\${TAR_C_FAKE-}" ]; then case " $* " in *" -cf "*) if [ "$TAR_C_FAKE" = own ]; then printf '%s\\n' 'tar: ./tree/secret.txt: Cannot open: Permission denied' >&2; fi; [ -z "\${TAR_C_SAID-}" ] || : > "$TAR_C_SAID"; if ! head -c 4000000 /dev/zero 2>/dev/null; then if [ "$TAR_C_FAKE" = fr ]; then printf '%s\\n' 'tar: - : écriture impossible: Tube cassé' >&2; else printf '%s\\n' 'tar: -: Cannot write: Broken pipe' >&2; fi; exit 2; fi; exit 0 ;; esac; fi; if [ -n "\${TAR_C_DONE-}" ]; then case " $* " in *" -cf "*) ${real('tar')} "$@"; r=$?; : > "$TAR_C_DONE"; exit "$r" ;; esac; fi; if [ -n "\${TAR_C_EXIT-}" ]; then case " $* " in *" -cf "*) ${real('tar')} "$@"; exit "$TAR_C_EXIT" ;; esac; fi; if [ -n "\${TAR_C_MODE-}" ]; then case " $* " in *" -cf "*) exec ${real('tar')} --mode="$TAR_C_MODE" "$@" ;; esac; fi; if [ -n "\${TAR_HOLD-}" ]; then case " $* " in *" -xf "*) ${real('tar')} "$@" || exit $?; : > "$TAR_HOLD.held"; i=0; while [ ! -e "$TAR_HOLD.go" ] && [ "$i" -lt 400 ]; do sleep 0.05; i=$((i+1)); done; exit 0 ;; esac; fi; exec ${real('tar')} "$@"`);
// r6399: TAR_C_EXIT=<n> (the tar stub above) — an ARCHIVE written whole, then its tar ends <n> (as GNU tar's «file changed as we read it»
// ends 1): the source ends badly AFTER a whole archive. CAT_HOLD=<mark> — a FILE's read (its cat) holds until <mark> (counted 50 ms
// turns, a ceiling never the judge): the Cancel leg's copy is in flight when the Cancel comes. CAT_SAID=<mark> (the cat stub) + SSH_AFTER=<mark> (the
// ssh stub): the other machine's command starts only once the source's read has begun — ㊱'s writer refuses with the reader's bytes
// already on their way. SSH_LINGER=1 (the ssh stub): when the command ends the channel's input closes and the client lingers 0.5 s before it
// exits — the hub's next write meets the closed pipe (EPIPE) while the child still lives (Node destroys a child's stdin at its exit, which
// cancels a pending write with no EPIPE: without the linger the RED's EPIPE came only by timing)
// law (B) (r6341): FAKE_IDS="<host>=<id> …" — each stand-in machine's own identity (a host not named, or FAKE_IDS=none: it cannot say; no
// boot id either); STAT_SAME=1 — every device:inode the probe asks is 7:7 (two different folders with equal numbers); SSH_AFTER + TAR_C_DONE
// (the ssh and tar stubs above): the source's archive read whole before the other machine's merge starts (the REDs' order, never a race)
// r6846: CAT_FAIL=1 — a file's read (its cat, given a file) that fails after its first 3 bytes, in its own words: its partial MADE, then the copy failed
stub('cat', `if [ -n "\${CAT_SAID-}" ]; then : > "$CAT_SAID"; fi; if [ -n "\${CAT_HOLD-}" ]; then i=0; while [ ! -e "$CAT_HOLD" ] && [ "$i" -lt 400 ]; do sleep 0.05; i=$((i+1)); done; fi; if [ -n "\${FAKE_IDS-}" ]; then case "$1" in /etc/machine-id) for kv in $FAKE_IDS; do case "$kv" in "$VS_HOST="*) printf '%s\\n' "\${kv#*=}"; exit 0 ;; esac; done; exit 1 ;; /proc/sys/kernel/random/boot_id) exit 1 ;; esac; fi; if [ -n "\${CAT_FAIL-}" ] && [ $# -gt 0 ]; then ${real('head')} -c 3 "$1"; echo 'cat: made up: Input/output error' >&2; exit 1; fi; exec ${real('cat')} "$@"`);
// r6805: FIND_ORDER — a find whose listing order is PLACED (parent | child: a record before its folder's children, or after), for the
// `find … -type f -name P -exec CMD {} +` form only; any other find is the machine's own. find walks a folder in its own listing order —
// on ext4 a hash order fixed per file system — so an order a leg leans on is formed here, never left to the disk of the day
stub('find', `if [ -n "\${FIND_ORDER-}" ] && [ "$2" = -type ] && [ "$6" = -exec ]; then d=$1; pat=$5; shift 6; first=1; for a; do if [ -n "$first" ]; then set --; first=; fi; [ "$a" = '{}' ] && break; set -- "$@" "$a"; done; if [ "$FIND_ORDER" = parent ]; then o=-n; else o=-rn; fi; ${real('find')} "$d" -type f -name "$pat" | awk -F/ '{ print NF "\\t" $0 }' | sort -s $o -k1,1 | cut -f2- | tr '\\n' '\\0' | xargs -0 "$@"; exit 0; fi; exec ${real('find')} "$@"`);
stub('stat', `if [ -n "\${STAT_SAME-}" ]; then case " $* " in *" -c %d:%i "*) echo 7:7; exit 0 ;; esac; fi; exec ${real('stat')} "$@"`);
const ZSH = real('zsh'), GNU_TAR = /GNU tar/.test(cp.spawnSync(real('tar') || 'tar', ['--version'], { encoding: 'utf8' }).stdout || '');
const ROOTED = typeof process.getuid === 'function' && process.getuid() === 0;   // root writes any folder: the permission legs have no meaning there
let seq = 0;
const scene = (env = {}) => { const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(d, { recursive: true }); const log = path.join(d, 'log'); fs.writeFileSync(log, '');
  return { d, e: { ...process.env, PATH: `${BIN}:${process.env.PATH}`, LOG: log, UNAME: 'Linux', HOME: d, ...env }, log: () => fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split(d).join('D').replace(/\.vs-partial-[0-9a-zA-Z]+/g, '.vs-partial-S')) }; };
const FILES_REL = 'src/routes/files.js', FILES = fs.readFileSync(path.join(REPO, FILES_REL), 'utf8');
const load = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__crossHostTransfer = crossHostTransfer;   // the suite\'s own handle (this copy only)\n', tag)).__crossHostTransfer;
const LIVE = load(FILES, 'live');
// r6340 law (A): THIS machine's landing is the worker's merge — the real src/safe-fs-worker.js (a copy), its pool a direct call
const SFW_REL = 'src/safe-fs-worker.js', SFW = fs.readFileSync(path.join(REPO, SFW_REL), 'utf8');
const worker = (text, tag) => require(MC.write(SFW_REL, text, tag, text === SFW ? { same: true } : {})), W_LIVE = worker(SFW, 'w-live');   // the live copy: unpatched, said
const pool = (W) => ({ call: async (op, x) => W.runOp(op, x).result });
// one RED for both machines: this machine's guard lives in the worker (a worker copy, the live route), the other's in the route (a route copy)
const redOf = (local, sfwText, filesText, tag) => (local ? { cht: LIVE, W: worker(sfwText, `w-${tag}`) } : { cht: load(filesText, tag), W: W_LIVE });
const RFS = require(path.join(REPO, 'src/remote-fs.js')).RemoteFs;
const PROBE = /then echo same; else echo there; fi|^\[ -e /;   // the probe's own words (standsAt's: the release's form and the builder's, B-3972 (ii-a)): PROBE_FAIL fails it as a machine out of reach
const transfer = async (cht, s, { src, dest, overwrite = true, move = false, local = false, hosts = null, op = null, penv = {}, W = W_LIVE, P = null }) => {
  const run = (h, cmd) => (s.e.PROBE_FAIL && PROBE.test(cmd) ? Promise.reject(new Error('ssh: connect to host made-up-host port 22: Connection refused'))
    : s.e.PROBE_HOLD && PROBE.test(cmd) && !fs.existsSync(s.e.PROBE_HOLD + '.go') ? (async () => { fs.writeFileSync(s.e.PROBE_HOLD + '.held', ''); let i = 0; while (!fs.existsSync(s.e.PROBE_HOLD + '.go') && i < 1200) { await turn(); i++; } return run(h, cmd); })()   // r6470 (1): the check held (a ceiling, never the judge)
    : new Promise((resolve, reject) => cp.execFile('sh', ['-c', cmd], { env: { ...s.e, VS_HOST: h || '' }, encoding: 'utf8' }, (e, out) => (e ? reject(e) : resolve(out)))));
  // the stand-in machine's info: `~` is that machine's home, as its own shell reads it
  const inst = { info: async (h, p) => ({ isDirectory: fs.statSync(String(p).replace(/^~(?=\/|$)/, s.e.HOME)).isDirectory() }), _run: run, _spawn: (h, cmd) => { const c = cp.spawn('sh', ['-c', cmd], { env: s.e }); (s.kids = s.kids || []).push(c); return c; },
    _win: async () => null, standsAt: RFS.prototype.standsAt,   // the machine's own answer — the real probe over the stand-in
    _host: (id) => ({ id }), hosts: { sshArgs: () => ['-o', 'BatchMode=yes', 'made-up-host'], sshEnv: () => s.e }, _dev: async () => null,
    // 主开发 r13936: REAL_REMOVE — a move's far removal run AS BUILT (RemoteFs's own rm -rf through the builder, under the stand-in's sh)
    remove: s.e.REAL_REMOVE ? RFS.prototype.remove : async (h, p) => { fs.rmSync(p, { recursive: true, force: true }); } };
  const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } };
  const body = hosts ? { src, dest, overwrite, ...hosts } : local ? { src, dest, overwrite } : { src, dest, srcHost: 'h-from', destHost: 'h-to', overwrite };
  const here = local || !!hosts;   // a machine of the copy is THIS one (hosts: one named, one '')
  const keep = { ...process.env }; if (here) Object.assign(process.env, { PATH: s.e.PATH, ...penv });   // this machine's tar is the same tool
  try { await cht({ body, app: { locals: { getRemoteFs: () => inst, safeFs: P || pool(W) } }, ...(op ? { _transferOp: op } : {}) }, res, { move }); }
  finally { if (here) { for (const k of Object.keys(penv)) { if (k in keep) process.env[k] = keep[k]; else delete process.env[k]; } process.env.PATH = keep.PATH; } }
  return res;
};
// the release's overwrite command, run the same way on the same stand-ins (stale-pins: kept — the RED)
const release = (s, src, dest) => { const P = path.dirname(dest), base = path.basename(src), name = path.basename(dest);
  const cmd = `mkdir -p '${P}' && tar -xf - -C '${P}'${name === base ? '' : ` && mv '${P}/${base}' '${dest}'`}`;
  return cp.spawnSync('sh', ['-c', `tar -cf - -C '${path.dirname(src)}' '${base}' | { ${cmd}; }`], { env: s.e, encoding: 'utf8' }); };
const tree = (root, files) => { for (const [rel, body] of Object.entries(files)) { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); } };
const read = (p) => (fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, 'utf8') : null);
const stages = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.startsWith('.vs-partial')) : []);
const modeOf = (p) => (fs.existsSync(p) ? fs.statSync(p).mode & 0o7777 : -1);
const unlock = (d) => { let st = null; try { st = fs.lstatSync(d); } catch { return; } if (!st.isDirectory()) return; try { fs.chmodSync(d, 0o755); } catch { } for (const n of fs.readdirSync(d)) unlock(path.join(d, n)); };
const turn = () => new Promise((r) => setTimeout(r, 25));
// the signal leg: the copy started, its extract HELD (the mark said), then the page's Cancel (the op's own cancel), then the hold let go
const held = async (start, H) => { const pending = start(); let i = 0; while (!fs.existsSync(H + '.held') && i < 1200) { await turn(); i++; } return { pending, held: fs.existsSync(H + '.held') }; };   // 30 s: a ceiling for a loaded machine, never the judge
const sceneOf = (env = {}) => { const s = scene(env), src = path.join(s.d, 'from', 'tree'), P = path.join(s.d, 'into'); tree(src, { 'x.txt': 'new x\n', 'sub/y.txt': 'new y\n' }); fs.mkdirSync(P, { recursive: true }); return { s, src, P }; };

export { REPO, require, ok, report, MC, ROOT, GNU_TAR, ZSH, ROOTED, scene, FILES_REL, FILES, load, LIVE, SFW, worker, W_LIVE, redOf, transfer, release, tree, read, stages, modeOf, unlock, turn, held, sceneOf };
