#!/usr/bin/env node
// test-folder-copy-merge — B-e0df (lane bl-scratch, 主开发 r5902 / r5906 / r6076 / r6159): A COPY UNDER A NAME LANDS UNDER THAT NAME OR NOT
// AT ALL, and «REPLACE» IS ONE MERGE ON EVERY MACHINE. FAST: the files route's folder copy (src/routes/files.js crossHostTransfer, the real
// function through a handle on a copy of the module) — to another machine through a stand-in `ssh` running its REAL command under sh from
// that machine's home on a sandbox PATH (stand-in sync / mv / uname log every call, a stand-in tar can hold after its extract), its probe the
// real RemoteFs.standsAt; and on this machine. THE STAGE (r6076 (1)): inside the standing folder, exclusive under a random name, removed on
// every road (a signal too), an older one said and never taken as content, a folder that may not be written refused by name; the first
// fresh reads' musts (a linked copy root, a read-only or unreadable folder in the copy, the made folders' modes, a file onto a folder, a
// zsh login, a closed link, a link planted mid-copy, a move that skipped, across file systems, each file synced); the probe's `~` and its
// failure (r6159). Each leg has its RED — the release's command or line run the same way, or the merge with one guard cut (a copy) — or
// says it is a witness (no guard to cut).
// Run: node scripts/test-folder-copy-merge.mjs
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
const mod = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__fms = folderMergeScript; module.exports.__ST = SYNC_TREE;   // the suite\'s own handles (this copy only)\n', tag));
// an error no listener heard (an EPIPE on a writer's stdin): caught here for the leg alone, the process's own listeners put back after
const uncaught = async (fn, tail = 2) => { const seen = [], keep = process.listeners('uncaughtException'); process.removeAllListeners('uncaughtException'); const h = (e) => seen.push(String((e && e.code) || (e && e.message) || e)); process.on('uncaughtException', h); try { await fn(); for (let i = 0; i < tail; i++) await turn(); } finally { process.removeListener('uncaughtException', h); for (const l of keep) process.on('uncaughtException', l); } return seen; };   // a late EPIPE (a write already queued) still heard here, never by the process
const BIG = Buffer.alloc(2 * 1024 * 1024, 120);   // over a pipe's buffer: a writer that refused at once meets it as EPIPE
const RFS = require(path.join(REPO, 'src/remote-fs.js')).RemoteFs;
const PROBE = /^(?:sh -c 'if \[ -e |\[ -e )/;   // the probe's own text (standsAt's, the release's): PROBE_FAIL fails it as a machine out of reach
const transfer = async (cht, s, { src, dest, overwrite = true, move = false, local = false, hosts = null, op = null, penv = {}, W = W_LIVE, P = null }) => {
  const run = (h, cmd) => (s.e.PROBE_FAIL && PROBE.test(cmd) ? Promise.reject(new Error('ssh: connect to host made-up-host port 22: Connection refused'))
    : s.e.PROBE_HOLD && PROBE.test(cmd) && !fs.existsSync(s.e.PROBE_HOLD + '.go') ? (async () => { fs.writeFileSync(s.e.PROBE_HOLD + '.held', ''); let i = 0; while (!fs.existsSync(s.e.PROBE_HOLD + '.go') && i < 1200) { await turn(); i++; } return run(h, cmd); })()   // r6470 (1): the check held (a ceiling, never the judge)
    : new Promise((resolve, reject) => cp.execFile('sh', ['-c', cmd], { env: { ...s.e, VS_HOST: h || '' }, encoding: 'utf8' }, (e, out) => (e ? reject(e) : resolve(out)))));
  // the stand-in machine's info: `~` is that machine's home, as its own shell reads it
  const inst = { info: async (h, p) => ({ isDirectory: fs.statSync(String(p).replace(/^~(?=\/|$)/, s.e.HOME)).isDirectory() }), _run: run, _spawn: (h, cmd) => { const c = cp.spawn('sh', ['-c', cmd], { env: s.e }); (s.kids = s.kids || []).push(c); return c; },
    _win: async () => null, standsAt: RFS.prototype.standsAt,   // the machine's own answer — the real probe over the stand-in
    _host: (id) => ({ id }), hosts: { sshArgs: () => ['-o', 'BatchMode=yes', 'made-up-host'], sshEnv: () => s.e }, remove: async (h, p) => { fs.rmSync(p, { recursive: true, force: true }); } };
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
const PART = /\.vs-partial(?:-[0-9]+-[a-z0-9]+-[a-z0-9]*)?$/;   // a FILE's partial: its call's own tag (主开发 r6846), or 2.369.427's bare name (the REDs' copies)
const modeOf = (p) => (fs.existsSync(p) ? fs.statSync(p).mode & 0o7777 : -1);
const unlock = (d) => { let st = null; try { st = fs.lstatSync(d); } catch { return; } if (!st.isDirectory()) return; try { fs.chmodSync(d, 0o755); } catch { } for (const n of fs.readdirSync(d)) unlock(path.join(d, n)); };
const turn = () => new Promise((r) => setTimeout(r, 25));
// B-7e49 (主开发 r8972 / r9218, lane bl-ci): AN ABSENCE ENDS ON THE ROAD's OWN TERMINAL FACT, then this quiet window — never a ceiling
// of turns waited out for an effect a red copy never makes (㊲'s red: the refusal's answer; ㊷'s bound red: the partial's close)
const FACT_QUIET_MS = 300;
// the signal leg: the copy started, its extract HELD (the mark said), then the page's Cancel (the op's own cancel), then the hold let go
const held = async (start, H) => { const pending = start(); let i = 0; while (!fs.existsSync(H + '.held') && i < 1200) { await turn(); i++; } return { pending, held: fs.existsSync(H + '.held') }; };   // 30 s: a ceiling for a loaded machine, never the judge
const sceneOf = (env = {}) => { const s = scene(env), src = path.join(s.d, 'from', 'tree'), P = path.join(s.d, 'into'); tree(src, { 'x.txt': 'new x\n', 'sub/y.txt': 'new y\n' }); fs.mkdirSync(P, { recursive: true }); return { s, src, P }; };
try {
  for (const local of [false, true]) {
    const where = local ? 'THIS machine' : 'another machine';
    console.log(`① (${where}) a copy RENAMED onto a standing folder: merged INTO it, never nested; every other file there stays`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'the person\'s own\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const r0s = sceneOf(), site0 = path.join(r0s.P, 'site'); tree(site0, { 'x.txt': 'old x\n', 'keep.txt': 'the person\'s own\n' });
      let red = null;
      if (local) { fs.cpSync(r0s.src, path.join(r0s.P, '.stage', 'tree'), { recursive: true }); try { fs.renameSync(path.join(r0s.P, '.stage', 'tree'), site0); red = 'renamed'; } catch (e) { red = e.code; } }   // the release's local road: a rename onto a folder that is not empty
      else release(r0s.s, r0s.src, site0);
      ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n' && read(path.join(site, 'keep.txt')) === 'the person\'s own\n' && !fs.existsSync(path.join(site, 'tree')) && !stages(P).length
        && (local ? red === 'ENOTEMPTY' || red === 'EEXIST' : fs.existsSync(path.join(site0, 'tree', 'x.txt')) && read(path.join(site0, 'x.txt')) === 'old x\n'),
        `merged: x.txt replaced, sub/y.txt added, keep.txt stands, no «tree» inside, no stage left (${JSON.stringify(res.body)}); RED (the release${local ? `'s local rename): REFUSED (${red})` : '\'s command): the copy NESTED inside the standing folder as site/tree'}`, { res: res.body, red });
    }
    console.log(`② (${where}) a sibling that bears the source's name: untouched`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'), sib = path.join(P, 'tree'); tree(site, { 'keep.txt': 'k\n' }); tree(sib, { 'mine.txt': 'a sibling the person keeps\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const r0 = sceneOf(), sib0 = path.join(r0.P, 'tree'); tree(path.join(r0.P, 'site'), { 'keep.txt': 'k\n' }); tree(sib0, { 'mine.txt': 'a sibling the person keeps\n' });
      if (!local) release(r0.s, r0.src, path.join(r0.P, 'site'));
      ok(res.code === 200 && read(path.join(sib, 'mine.txt')) === 'a sibling the person keeps\n' && !fs.existsSync(path.join(sib, 'x.txt')) && read(path.join(site, 'x.txt')) === 'new x\n'
        && (local || (!fs.existsSync(sib0) && fs.existsSync(path.join(r0.P, 'site', 'tree', 'mine.txt')))),
        `the sibling «tree» untouched, the copy in «site»${local ? '' : '; RED (the release\'s command): the sibling merged into and CARRIED OFF into site/tree'}`, res.body);
    }
    console.log(`③ (${where}) a merge that stops part way (a folder stands where the copy has a file): «landed N of M», a MOVE keeps its source`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); fs.mkdirSync(path.join(site, 'x.txt'), { recursive: true }); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, move: true, local });
      const err = String(res.body && res.body.error);
      let red3 = true; if (!local) { const r = sceneOf(), s0 = path.join(r.P, 'site'); fs.mkdirSync(path.join(s0, 'x.txt'), { recursive: true }); const rr = release(r.s, r.src, s0); red3 = rr.status === 0 && read(path.join(s0, 'tree', 'x.txt')) === 'new x\n'; }
      ok(red3 && res.code === 400 && /^landed \d+ of 2 in /.test(err) && /x\.txt: a folder stands there where the copy has a file/.test(err) && !/cannot open|\.vs-landed/.test(err) && fs.existsSync(path.join(src, 'x.txt')) && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(P).length,
        `refused by name and count, no shell noise («${err}»), the source KEPT (a move removes it only after every file landed), the standing folder as it was but what landed, no stage left${local ? '' : '; RED (the release\'s command): «done», the copy NESTED as site/tree'}`, res.body);
    }
    console.log(`④ (${where}) a file standing at the destination: refused by name, nothing landed`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); fs.writeFileSync(site, 'a file the person keeps\n');
      const res = await transfer(LIVE, s, { src, dest: site, local });
      let red4 = true; if (!local) { const r = sceneOf(), s0 = path.join(r.P, 'site'); fs.writeFileSync(s0, 'a file the person keeps\n'); release(r.s, r.src, s0); red4 = fs.existsSync(path.join(r.P, 'tree', 'x.txt')); }
      ok(red4 && res.code === 400 && /a file stands at .*site: a folder is not copied over it/.test(String(res.body && res.body.error)) && read(site) === 'a file the person keeps\n' && !stages(P).length && !fs.existsSync(path.join(P, 'tree')),
        `refused before anything lands («${res.body && res.body.error}»), the file intact, no stage left${local ? '' : '; RED (the release\'s command): the archive LEFT as a folder «tree» among the person\'s folders'}`, res.body);
    }
    console.log(`⑤ (${where}) a LINK at a file's name (to a folder elsewhere): replaced by the file, never written through; a link where the copy has a folder: refused`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'), away = path.join(s.d, 'away'); fs.mkdirSync(away); fs.mkdirSync(site); fs.symlinkSync(away, path.join(site, 'x.txt'));
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const t = sceneOf(), site2 = path.join(t.P, 'site'), away2 = path.join(t.s.d, 'away'); fs.mkdirSync(away2); fs.mkdirSync(site2); fs.symlinkSync(away2, path.join(site2, 'sub'));
      const res2 = await transfer(LIVE, t.s, { src: t.src, dest: site2, local });
      let red = 'n/a';
      if (!local) { const NO_UNLINK = anchored(FILES, 'if [ -L "$q" ] && [ -d "$q" ]; then rm -f -- "$q" || { : > "$K/stop"; exit 1; }; fi; ', '', 'the merge\'s removal of a link to a folder');
        const r = sceneOf(), site3 = path.join(r.P, 'site'), away3 = path.join(r.s.d, 'away'); fs.mkdirSync(away3); fs.mkdirSync(site3); fs.symlinkSync(away3, path.join(site3, 'x.txt'));
        await transfer(load(NO_UNLINK, 'no-unlink'), r.s, { src: r.src, dest: site3 }); red = fs.existsSync(path.join(away3, 'x.txt')) ? 'written through' : 'not'; }
      ok(res.code === 200 && !fs.lstatSync(path.join(site, 'x.txt')).isSymbolicLink() && read(path.join(site, 'x.txt')) === 'new x\n' && !fs.readdirSync(away).length
        && res2.code === 400 && /sub: a link stands there where the copy has a folder/.test(String(res2.body && res2.body.error)) && !fs.readdirSync(away2).length && (local || red === 'written through'),
        `the link replaced by the file, the folder it named untouched; a link where the copy has a folder refused by name, untouched${local ? '' : '; RED (the link removal cut, in a copy): the file moved INTO the linked folder (written through)'}`, { r1: res.body, r2: res2.body, red });
    }
    console.log(`⑥ (${where}) names with a space, a quote, a newline: each merged under its own name, counted`);
    {
      const s = scene(), src = path.join(s.d, 'from', 'tree'), P = path.join(s.d, 'into'), site = path.join(P, 'site'); const odd = ['a b.txt', 'it\'s.txt', 'new\nline.txt'];
      tree(src, Object.fromEntries(odd.map((n) => [n, n + '\n']))); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      ok(res.code === 200 && odd.every((n) => read(path.join(site, n)) === n + '\n') && read(path.join(site, 'keep.txt')) === 'k\n', 'each odd name merged under its own name (a witness: the names ride find -exec … {} + and the walk\'s own names — no guard to cut)', res.body);
    }
    console.log(`⑦ (${where}) r6076 (1): THE STAGE INSIDE the standing folder — a parent that may not be written does not refuse a Replace the release made`);
    if (ROOTED) console.log('    · ⑦ SKIP — run as root, a folder that may not be written refuses nothing');
    else {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); fs.chmodSync(P, 0o555);
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const BESIDE = local ? anchored(FILES, "path.join(ds ? dp : dParent, PARTIAL_SUFFIX + '-')", "path.join(dParent, PARTIAL_SUFFIX + '-')", 'this machine\'s stage inside')
        : anchored(FILES, "'  st=$T/.vs-partial-$R',", "'  st=$P/.vs-partial-$R',", 'the remote stage inside');
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); fs.chmodSync(r.P, 0o555);
      const red = await transfer(load(BESIDE, `beside-${local}`), r.s, { src: r.src, dest: site0, local });
      ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(site).length && !stages(P).length && red.code === 400 && read(path.join(site0, 'x.txt')) === 'old x\n',
        `merged with its parent read-only (the stage made inside «site», gone after); RED (the stage beside, in a copy): REFUSED («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
    }
    console.log(`⑧ (${where}) r6076 (1)(b): the page's Cancel after the archive landed in the stage (another machine: the link closes as sshd closes it, no signal reaches that shell) — the stage removed, a read-only folder in it too (M-3)`);
    {
      const RO = (src) => { tree(src, { 'ro/z.txt': 'z\n' }); if (!ROOTED) fs.chmodSync(path.join(src, 'ro'), 0o555); };
      const cancelled = async (cht, tag, W = W_LIVE) => {
        const H = path.join(ROOT, `hold-${tag}`), { s, src, P } = sceneOf(local ? {} : { TAR_HOLD: H, SSH_RELAY: '1' }), site = path.join(P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); RO(src);
        const op = { done: 0, total: 0 };
        const h = await held(() => transfer(cht, s, { src, dest: site, local, op, penv: local ? { TAR_HOLD: H } : {}, W }), H);
        const mid = stages(site).length; if (typeof op.cancel === 'function') op.cancel(); fs.writeFileSync(H + '.go', '');
        let t = null; const res = await Promise.race([h.pending, new Promise((_, no) => { t = setTimeout(() => no(new Error(`⑧ ${tag}: the hub never answered the Cancel within 60 s`)), 60000); })]).finally(() => clearTimeout(t));   // a ceiling, never the judge: a hub that never answers is said by its tag
        let i = 0; if (!local) while (!fs.existsSync(s.e.LOG + '.done') && i < 400) { await turn(); i++; }   // the other machine's command runs on to its next word
        return { res, held: h.held, mid, site, P, ended: local || fs.existsSync(s.e.LOG + '.done') };
      };
      const live = await cancelled(LIVE, `live-${local}`);
      const NO_TRAP = local ? anchored(FILES, /      if \(stageLocal\) await sfs\(req\)\.call\('removeStage', \{ stage: stageLocal \}\)\.catch\(\(\) => \{ \}\);   \/\/ r6076 \(1\)\(b\)[^\n]*\n/, '', 'this machine\'s stage removed on a failure')
        : anchored(FILES, "; trap 'rmstage; exit 1' PIPE`", '`', 'the remote stage removed when the link closed (M-8: PIPE)');
      const red = await cancelled(load(NO_TRAP, `no-trap-${local}`), `red-${local}`);
      const NO_OPEN = local && !ROOTED ? anchored(SFW, 'try { fs.chmodSync(p, (l.mode & 0o7777) | 0o700); } catch { } let xs = [];', 'let xs = [];', 'this machine\'s stage opened before its removal (M-3, the worker\'s)') : null;
      const red3 = NO_OPEN ? await cancelled(LIVE, 'red3', worker(NO_OPEN, 'no-open')) : null;
      ok(live.held && live.mid === 1 && live.ended && live.res.code === 400 && !stages(live.site).length && !stages(live.P).length && read(path.join(live.site, 'keep.txt')) === 'k\n'
        && red.held && red.ended && stages(red.site).length === 1 && (!red3 || stages(red3.site).length === 1),
        `held with its stage inside «site» (${live.mid}), cancelled: «${live.res.body && live.res.body.error}», the stage gone (its read-only folder too), keep.txt as it was; RED (${local ? 'the failure road\'s remove' : 'PIPE left out of the traps'} cut, in a copy): the stage LEFT (${stages(red.site).length})${red3 ? `; RED (the opening of read-only folders cut): LEFT (${stages(red3.site).length})` : ''}`, { res: live.res.body, red: stages(red.site) });
    }
    console.log(`⑨ (${where}) r6076 (1)(c): an earlier copy's stage in the folder is SAID and left; one inside the copy is never content — skipped, said`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n', '.vs-partial-old1/f.txt': 'an earlier copy\'s\n' }); tree(src, { '.vs-partial-x/g.txt': 'not content\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const SKIP_CUT = redOf(local, local && anchored(SFW, '      if (skip(s, n)) continue;\n', '', 'this machine\'s merge skips a stage (the worker\'s)'), !local && anchored(FILES, "-path './.vs-partial-*' -prune -o ", '', 'the remote passes prune a stage', { count: 3 }), `skip-cut-${local}`);
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); tree(r.src, { '.vs-partial-x/g.txt': 'not content\n' });
      await transfer(SKIP_CUT.cht, r.s, { src: r.src, dest: site0, local, W: SKIP_CUT.W });
      const want = [{ code: 'stage_left', name: '.vs-partial-old1', dest: site }, { code: 'stage_skipped', name: '.vs-partial-x', dest: site }];
      ok(res.code === 200 && JSON.stringify(res.body.notes) === JSON.stringify(want) && read(path.join(site, '.vs-partial-old1/f.txt')) === 'an earlier copy\'s\n' && !fs.existsSync(path.join(site, '.vs-partial-x'))
        && read(path.join(site, 'x.txt')) === 'new x\n' && JSON.stringify(stages(site)) === '[".vs-partial-old1"]' && read(path.join(site0, '.vs-partial-x/g.txt')) === 'not content\n',
        `the answer's notes ${JSON.stringify(res.body && res.body.notes)}; the earlier stage stands untouched, the copy's own not copied; RED (the skip cut, in a copy): the copy's stage CARRIED IN as content`, res.body);
    }
    console.log(`⑩ (${where}) r6076 (1)(e): a standing folder the person may not write — refused by name before anything lands`);
    if (ROOTED) console.log('    · ⑩ SKIP — run as root, a folder that may not be written refuses nothing');
    else {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' }); fs.chmodSync(site, 0o555);
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const NO_W = local ? anchored(FILES, "            try { await fs.promises.access(dp, fs.constants.W_OK | fs.constants.X_OK); } catch { throw new Error(`the folder ${destPath} may not be written here: nothing was copied`); }   // r6076 (1)(e)\n", '', 'this machine\'s write check')
        : anchored(FILES, 'if [ ! -w "$T" ] || [ ! -x "$T" ]; then said "the folder $D may not be written here: nothing was copied"; exit 5; fi; ', '', 'the remote write check');
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); fs.chmodSync(site0, 0o555);
      const red = await transfer(load(NO_W, `no-w-${local}`), r.s, { src: r.src, dest: site0, local });
      ok(res.code === 400 && /the folder .*site may not be written here: nothing was copied/.test(String(res.body && res.body.error)) && !fs.existsSync(path.join(site, 'x.txt')) && !stages(site).length && !stages(P).length
        && red.code === 400 && !/may not be written/.test(String(red.body && red.body.error)),
        `«${res.body && res.body.error}»; RED (the check cut, in a copy): refused only by a tool's own words («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
    }
    console.log(`⑪ (${where}) M1: a copy whose folder is a LINK — refused into a standing folder, never walked through on the destination`);
    {
      const s = scene(), from = path.join(s.d, 'from'), realDir = path.join(from, 'real'), src = path.join(from, 'tree'), P = path.join(s.d, 'into'), site = path.join(P, 'site');
      tree(realDir, { 'x.txt': 'new x\n' }); fs.symlinkSync(realDir, src); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const NO_M1 = local ? FILES : anchored(FILES, "    'if [ -L \"$S/$B\" ] || [ ! -d \"$S/$B\" ]; then said \"the copy of $B is a link or a file: it is not merged into the folder $D\"; exit 3; fi',\n", '', 'the remote linked root');
      const r = scene(), rFrom = path.join(r.d, 'from'), rReal = path.join(rFrom, 'real'), rSrc = path.join(rFrom, 'tree'), rSite = path.join(r.d, 'into', 'site');
      tree(rReal, { 'x.txt': 'new x\n' }); fs.symlinkSync(rReal, rSrc); tree(rSite, { 'keep.txt': 'k\n' });
      if (!local) await transfer(load(NO_M1, 'no-m1-false'), r, { src: rSrc, dest: rSite, local });   // this machine: a witness — the worker reads the copy's root by lstat (a link is never walked), no one guard to cut
      ok(res.code === 400 && /the copy of tree is a link or a file: it is not merged into the folder /.test(String(res.body && res.body.error)) && read(path.join(realDir, 'x.txt')) === 'new x\n' && !fs.existsSync(path.join(site, 'x.txt')) && !stages(site).length && !stages(P).length
        && (local || (!fs.existsSync(path.join(rReal, 'x.txt')) && read(path.join(rSite, 'x.txt')) === 'new x\n')),
        `«${res.body && res.body.error}», the folder the link names untouched; ${local ? 'this machine a witness (the worker reads the root by lstat: no one guard to cut)' : 'RED (the check cut, in a copy): walked THROUGH the link — the file MOVED out of the folder it names'}`, res.body);
    }
    console.log(`⑫ (${where}) M2 + M3: a read-only folder inside the copy lands (writable in the stage only); the folders the merge makes keep the copy's modes`);
    if (ROOTED) console.log('    · ⑫ SKIP — run as root, a read-only folder refuses nothing');
    else {
      const plant = (src) => { tree(src, { 'ro/z.txt': 'z\n', 'priv/w.txt': 'w\n' }); fs.chmodSync(path.join(src, 'ro'), 0o555); fs.chmodSync(path.join(src, 'priv'), 0o710); };
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); plant(src); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const NO_M2 = redOf(local, local && anchored(SFW, '  if (o.open) for (const st = [src]; st.length;)', '  if (false) for (const st = [src]; st.length;)', 'this machine\'s stage folders opened (the worker\'s)'), !local && anchored(FILES, /    `find \. -type d ! -perm -700 -exec sh -c '\$\{UNLOCK\}'[^\n]*\n/, '', 'the remote stage folders opened'), `no-m2-${local}`);
      const NO_M3 = redOf(local, local && anchored(SFW, '  try { walk(src, dest); } finally { for (const [q, m] of made.reverse()) { try { fs.chmodSync(q, m); } catch { } } }', '  walk(src, dest);', 'this machine\'s made folders\' modes (the worker\'s)'), !local && anchored(FILES, /    `if \[ -d "\$K\/made" \]; then d=\$\(find [^\n]*\n/, '', 'the remote made folders\' modes'), `no-m3-${local}`);
      const r2 = sceneOf(), site2 = path.join(r2.P, 'site'); plant(r2.src); tree(site2, { 'keep.txt': 'k\n' });
      const red2 = await transfer(NO_M2.cht, r2.s, { src: r2.src, dest: site2, local, W: NO_M2.W });
      const r3 = sceneOf(), site3 = path.join(r3.P, 'site'); plant(r3.src); tree(site3, { 'keep.txt': 'k\n' });
      const red3 = await transfer(NO_M3.cht, r3.s, { src: r3.src, dest: site3, local, W: NO_M3.W });
      ok(res.code === 200 && read(path.join(site, 'ro/z.txt')) === 'z\n' && read(path.join(site, 'priv/w.txt')) === 'w\n' && modeOf(path.join(site, 'ro')) === 0o555 && modeOf(path.join(site, 'priv')) === 0o710 && !stages(site).length
        && red2.code === 400 && /ro\/z\.txt/.test(String(red2.body && red2.body.error)) && red3.code === 200 && modeOf(path.join(site3, 'priv')) !== 0o710,
        `landed, ro 0${modeOf(path.join(site, 'ro')).toString(8)} and priv 0${modeOf(path.join(site, 'priv')).toString(8)} as the copy's, no stage left; RED (M2 cut, in a copy): «${red2.body && red2.body.error}»; RED (M3 cut): priv 0${modeOf(path.join(site3, 'priv')).toString(8)}`, { res: res.body, red2: red2.body });
    }
    console.log(`⑬ (${where}) M8: a FILE copied onto a standing FOLDER — refused by name, the folder untouched`);
    {
      const s = scene(), src = path.join(s.d, 'from', 'f.txt'), P = path.join(s.d, 'into'), site = path.join(P, 'site'); tree(path.dirname(src), { 'f.txt': 'a file\n' }); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const NO_M8 = local ? anchored(FILES, /      \{ let dst = null; try \{ dst = await fs\.promises\.lstat\(dPath\); \} [^\n]*\n/, '', 'this machine\'s folder at a file\'s name')
        : anchored(FILES, /if \[ -d \$\{shqp\(destPath\)\} \] && \[ ! -L \$\{shqp\(destPath\)\} \]; then printf [^\n]*?exit 3; fi\\n/, '', 'the remote folder at a file\'s name');
      const r = scene(), rSrc = path.join(r.d, 'from', 'f.txt'), rSite = path.join(r.d, 'into', 'site'); tree(path.dirname(rSrc), { 'f.txt': 'a file\n' }); tree(rSite, { 'keep.txt': 'k\n' });
      const red = await transfer(load(NO_M8, `no-m8-${local}`), r, { src: rSrc, dest: rSite, local });
      ok(res.code === 400 && /a folder stands at .*site: a file is not copied over it/.test(String(res.body && res.body.error)) && JSON.stringify(fs.readdirSync(site)) === '["keep.txt"]' && JSON.stringify(fs.readdirSync(P)) === '["site"]'
        && (local ? red.code === 400 && !/a folder stands at/.test(String(red.body && red.body.error)) : red.code === 200 && fs.readdirSync(rSite).some((n) => /^site\.vs-partial-/.test(n))),
        `«${res.body && res.body.error}»; RED (the check cut, in a copy): ${local ? `refused only by a tool's words («${red.body && red.body.error}»)` : 'the file moved INTO the folder as site/site.vs-partial-<tag>, answered as a success'}`, { res: res.body, red: red.body });
    }
    console.log(`㉑ (${where}) M-5: a MOVE whose copy held an earlier stage's name at its top keeps its source, said — never a sweep of what it did not copy`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' }); tree(src, { '.vs-partial-x/g.txt': 'not content\n' });
      const res = await transfer(LIVE, s, { src, dest: site, move: true, local });
      const SWEEP = anchored(FILES, "      if (move && notes.some((n) => n.code === 'stage_skipped')) notes.push({ code: 'source_kept', name: base, dest: destPath });\n      else if (move)", '      if (move)', 'a move that skipped keeps its source');
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); tree(r.src, { '.vs-partial-x/g.txt': 'not content\n' });
      await transfer(load(SWEEP, `sweep-${local}`), r.s, { src: r.src, dest: site0, move: true, local });
      const kept = res.body && Array.isArray(res.body.notes) && res.body.notes.find((n) => n.code === 'source_kept');
      ok(res.code === 200 && kept && kept.name === 'tree' && read(path.join(src, '.vs-partial-x/g.txt')) === 'not content\n' && read(path.join(site, 'x.txt')) === 'new x\n' && !fs.existsSync(path.join(site, '.vs-partial-x'))
        && !fs.existsSync(r.src),
        `merged, the source KEPT with what it did not copy (${JSON.stringify(kept)}); RED (the keep cut, in a copy): the move removed its source — the skipped entry LOST`, res.body);
    }
    console.log(`㉒ (${where}) M-7: a copy whose folders their owner may not read (an archive read by a more privileged user) — opened in the stage, read whole, landed, its modes kept`);
    if (ROOTED || !GNU_TAR) console.log(`    · ㉒ SKIP — ${ROOTED ? 'run as root, a folder its owner may not read is read all the same' : 'this machine\'s tar is not GNU tar (no --mode to form the archive)'}`);
    else {
      const sz = (p) => (fs.existsSync(p) ? fs.statSync(p).size : -1);
      const { s, src, P } = sceneOf({ TAR_C_MODE: 'u-r' }), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local, penv: local ? { TAR_C_MODE: 'u-r' } : {} });
      const OLD = local ? null : anchored(anchored(FILES, /    `find \. -type d ! -perm -700 -exec sh -c '\$\{UNLOCK\}'[^\n]*\n/, '', 'the remote stage folders opened'), /    'if \[ -s "\$K\/err" \]; then [^\n]*\n/, '', 'the copy read whole');
      const r = sceneOf({ TAR_C_MODE: 'u-r' }), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
      const red = await transfer(local ? LIVE : load(OLD, `unreadable-${local}`), r.s, { src: r.src, dest: site0, move: true, local, penv: local ? { TAR_C_MODE: 'u-r' } : {}, W: local ? worker(anchored(SFW, '  if (o.open) for (const st = [src]; st.length;)', '  if (false) for (const st = [src]; st.length;)', 'this machine\'s stage folders opened (the worker\'s)'), 'w-unreadable') : W_LIVE });
      ok(res.code === 200 && sz(path.join(site, 'x.txt')) === 6 && sz(path.join(site, 'sub/y.txt')) === 6 && (modeOf(path.join(site, 'sub')) & 0o400) === 0 && !stages(site).length
        && (local ? red.code === 400 && fs.existsSync(r.src) : red.code === 200 && !fs.existsSync(r.src) && sz(path.join(site0, 'sub/y.txt')) === -1),
        `landed whole (x.txt, sub/y.txt), sub's mode as the copy's (0${modeOf(path.join(site, 'sub')).toString(8)}), no stage left; RED (${local ? 'the opening cut, in a copy: refused by the read' : 'the opening and the read-whole check cut, in a copy: the merge counted NOTHING it could not read, said done, and the MOVE removed its source — sub/y.txt LOST'}) (${JSON.stringify(red.body)})`, { res: res.body, red: red.body });
    }
  }
  console.log('⑭ another machine: a file that cannot be moved in (a full disk): «landed N of M», the stage removed, what landed stays');
  {
    const { s, src, P } = sceneOf({ MV_FAIL_ON: 'y.txt' }), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, s, { src, dest: site, move: true });
    const NO_COUNT = anchored(FILES, "    'if [ -e \"$K/stop\" ] || [ \"$n\" -ne \"$m\" ]; then say \"VS-MERGE $n $m\"; exit 4; fi',\n", '', 'the merge\'s count');
    const r = sceneOf({ MV_FAIL_ON: 'y.txt' }), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
    const red = await transfer(load(NO_COUNT, 'no-count'), r.s, { src: r.src, dest: site0, move: true });
    ok(res.code === 400 && /^landed \d of 2 in .*sub\/y\.txt: could not be moved into place/.test(String(res.body && res.body.error)) && fs.existsSync(src) && !stages(site).length && !stages(P).length
      && red.code === 200 && !fs.existsSync(r.src) && !fs.existsSync(path.join(site0, 'sub', 'y.txt')),
      `«${res.body && res.body.error}», the source kept; RED (the count's check cut, in a copy): «done», and the MOVE removed its source — sub/y.txt LOST`, { res: res.body, red: red.body });
  }
  console.log('⑮ the merge synced as slice 1 syncs: the stage (inside the folder) before any name, then the parent (and a standing mount point\'s own); RED: the syncs cut');
  {
    const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, s, { src, dest: site });
    const syncs = s.log().filter((l) => l.startsWith('sync'));
    const NO_SYNC = anchored(anchored(FILES, '\'{ tar -xf - -C "$S" && sync_tree "$S"; } || exit 1\',', '\'{ tar -xf - -C "$S"; } || exit 1\',', 'the stage\'s sync'), 'sync_tree "$P" && ${ownFs} || { say "VS-MERGE $n $m"; exit 6; }; ', '', 'the merge\'s sync');
    const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); await transfer(load(NO_SYNC, 'no-sync'), r.s, { src: r.src, dest: site0 });
    ok(res.code === 200 && syncs.join(' · ') === 'sync -f -- D/into/site/.vs-partial-S · sync -f -- D/into' && !r.s.log().some((l) => l.startsWith('sync')), `synced: ${syncs.join(' · ')}; RED (both cut, in a copy): no sync at all`, s.log());
  }
  console.log('⑯ another machine, r6076 (1)(a): a LINK planted at the stage\'s own name — the stage is made exclusively: refused, nothing written through it');
  {
    const FIXED = anchored(FILES, "rnd: require('crypto').randomBytes(6).toString('hex')", "rnd: 'abcdef012345'", 'the hub\'s random stage name (fixed in this copy, to plant at it)');
    const plant = (sc) => { const site = path.join(sc.P, 'site'), away = path.join(sc.s.d, 'away'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); fs.mkdirSync(away); fs.symlinkSync(away, path.join(site, '.vs-partial-abcdef012345')); return { site, away }; };
    const a = sceneOf(), { site, away } = plant(a);
    const res = await transfer(load(FIXED, 'fixed-name'), a.s, { src: a.src, dest: site });
    const b = sceneOf(), { site: site0, away: away0 } = plant(b);
    await transfer(load(anchored(FIXED, 'mkdir -- "$st" || exit 1; S=$st; ', 'mkdir -p -- "$st" || exit 1; S=$st; ', 'the stage made exclusively'), 'fixed-name-p'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 400 && !fs.readdirSync(away).length && fs.lstatSync(path.join(site, '.vs-partial-abcdef012345')).isSymbolicLink() && read(path.join(site, 'x.txt')) === 'old x\n' && fs.existsSync(path.join(away0, 'tree')),
      `refused («${res.body && res.body.error}»), the folder the link names empty, the link standing, x.txt as it was; RED (mkdir -p, in a copy): the archive opened THROUGH the link, in the folder it names`, res.body);
  }
  console.log('⑰ another machine, r6159: a destination under `~` — the probe and every command name that machine\'s home, never a literal ./~');
  {
    const s = scene(), src = path.join(s.d, 'from', 'tree'), site = path.join(s.d, 'into', 'site'); tree(src, { 'x.txt': 'new x\n', 'sub/y.txt': 'new y\n' }); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const asked = await transfer(LIVE, s, { src, dest: '~/into/site', overwrite: false });   // no Replace: the probe's answer is the page's question
    const askedOld = await (async () => { const q = scene(), qs = path.join(q.d, 'into', 'site'); tree(path.join(q.d, 'from', 'tree'), { 'x.txt': 'new x\n' }); tree(qs, { 'keep.txt': 'k\n' });
      const OLDP = anchored(FILES, "  const exists = async (host, p) => (host ? inst.standsAt(host, p) : fs.promises.lstat(safePath(p)).then(() => true, (e) => { if (e && e.code === 'ENOENT') return false; throw e; }));",
        "  const exists = async (host, p) => host ? await inst._run(host, `[ -e ${shq(p)} ]`).then(() => true, () => false) : fs.existsSync(safePath(p));", 'the release\'s probe');   // stale-pins: kept (the RED: the release's line)
      return { r: await transfer(load(OLDP, 'old-probe-home'), q, { src: path.join(q.d, 'from', 'tree'), dest: '~/into/site', overwrite: false }), nested: fs.existsSync(path.join(qs, 'tree')) }; })();
    const res = await transfer(LIVE, s, { src, dest: '~/into/site' });
    const SHQ = anchored(FILES, '  const shq = shqName, shqp = shqPath;\n', '  const shq = shqName, shqp = shqName;\n', 'the paths quoted as RemoteFs quotes them (the one pair)');
    const r = scene(), rSrc = path.join(r.d, 'from', 'tree'), rSite = path.join(r.d, 'into', 'site'); tree(rSrc, { 'x.txt': 'new x\n' }); tree(rSite, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const red = await transfer(load(SHQ, 'shq-paths'), r, { src: rSrc, dest: '~/into/site' });
    ok(asked.code === 409 && asked.body && asked.body.error === 'exists' && askedOld.r.code === 200 && askedOld.nested
      && res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n' && read(path.join(site, 'keep.txt')) === 'k\n' && !fs.existsSync(path.join(s.d, '~')) && !stages(site).length
      && red.code === 200 && read(path.join(rSite, 'x.txt')) === 'old x\n' && read(path.join(r.d, '~', 'into', 'site', 'x.txt')) === 'new x\n',
      `without Replace the probe found that machine's ~/into/site: the page's question (409); with it, merged there, no ./~ made; RED (the release's probe, in a copy): no question — the copy NESTED as site/tree; RED (the release's quoting of the paths, in a copy): the copy LANDED in a literal ./~/into/site`, { res: res.body, red: red.body });
  }
  console.log('⑱ another machine, r6159: a probe that cannot run is SAID — never read as «nothing stands there»');
  {
    const s = scene({ PROBE_FAIL: '1' }), src = path.join(s.d, 'from', 'tree'), site = path.join(s.d, 'into', 'site'); tree(src, { 'x.txt': 'new x\n' }); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, s, { src, dest: site, overwrite: false });
    const OLD_PROBE = anchored(FILES, "  const exists = async (host, p) => (host ? inst.standsAt(host, p) : fs.promises.lstat(safePath(p)).then(() => true, (e) => { if (e && e.code === 'ENOENT') return false; throw e; }));",
      "  const exists = async (host, p) => host ? await inst._run(host, `[ -e ${shq(p)} ]`).then(() => true, () => false) : fs.existsSync(safePath(p));", 'the release\'s probe');   // stale-pins: kept (the RED: the release's line)
    const r = scene({ PROBE_FAIL: '1' }), rSrc = path.join(r.d, 'from', 'tree'), rSite = path.join(r.d, 'into', 'site'); tree(rSrc, { 'x.txt': 'new x\n' }); tree(rSite, { 'keep.txt': 'k\n' });
    const red = await transfer(load(OLD_PROBE, 'old-probe'), r, { src: rSrc, dest: rSite, overwrite: false });
    ok(res.code === 400 && /Connection refused/.test(String(res.body && res.body.error)) && JSON.stringify(fs.readdirSync(site)) === '["keep.txt"]'
      && red.code === 200 && read(path.join(rSite, 'tree', 'x.txt')) === 'new x\n',
      `said: «${res.body && res.body.error}», the folder untouched; RED (the release's probe, in a copy): a failure read as «absent» — the copy NESTED as site/tree with no question asked`, { res: res.body, red: red.body });
  }
  console.log('㉓ another machine, M-3: an extract that fails (its stage\'s sync) with a read-only folder in the copy — the stage removed whole');
  if (ROOTED) console.log('    · ㉓ SKIP — run as root, a read-only folder refuses nothing');
  else {
    const plant = (sc) => { const site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); tree(sc.src, { 'ro/z.txt': 'z\n' }); fs.chmodSync(path.join(sc.src, 'ro'), 0o555); return site; };
    const a = sceneOf({ SYNC_FAIL_ON: '.vs-partial' }), site = plant(a);
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site });
    const NO_OPEN = anchored(FILES, 'chmod -R u+rwx -- "$S" 2>/dev/null; ', '', 'the remote stage opened before its removal');
    const b = sceneOf({ SYNC_FAIL_ON: '.vs-partial' }), site0 = plant(b);
    await transfer(load(NO_OPEN, 'no-open-remote'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 400 && /Input\/output error/.test(String(res.body && res.body.error)) && !stages(site).length && JSON.stringify(fs.readdirSync(site)) === '["keep.txt"]' && stages(site0).length === 1,
      `«${res.body && res.body.error}», the stage gone with its read-only folder; RED (the opening cut, in a copy): the stage LEFT in the person's folder`, res.body);
  }
  console.log('㉔ M-4: a LINK planted at the destination while the archive opens — another machine refuses it by name (the front check again), nothing written through; this machine\'s rename never follows it');
  for (const local of [false, true]) {
    const run = async (cht, tag) => {
      const H = path.join(ROOT, `hold-m4-${tag}`), { s, src, P } = sceneOf(local ? {} : { TAR_HOLD: H }), site = path.join(P, 'site'), away = path.join(s.d, 'away'); fs.mkdirSync(away);
      const h = await held(() => transfer(cht, s, { src, dest: site, local, penv: local ? { TAR_HOLD: H } : {} }), H);
      fs.symlinkSync(away, site); fs.writeFileSync(H + '.go', '');
      return { res: await h.pending, away, held: h.held, P };
    };
    const live = await run(LIVE, `live-${local}`);
    const AGAIN = local ? null : anchored(FILES, "    'tcheck',\n    // M1:", '    // M1:', 'the front check again after the extract');
    const red = AGAIN ? await run(load(AGAIN, 'no-again'), 'red') : null;
    ok(live.held && live.res.code === 400 && !fs.readdirSync(live.away).length && !stages(live.P).length && (local ? /ENOTDIR|not a directory/i.test(String(live.res.body && live.res.body.error)) : /a link stands at .*site: a folder is not copied over it/.test(String(live.res.body && live.res.body.error)))
      && (!red || fs.readdirSync(red.away).length > 0),
      `${local ? 'THIS machine' : 'another machine'}: «${live.res.body && live.res.body.error}», the folder the link names untouched${red ? '; RED (the check again cut, in a copy): merged THROUGH the link into the folder it names' : ' (rename(2) replaces no folder through a link: a witness, no guard to cut)'}`, { res: live.res.body, red: red && red.res.body });
  }
  console.log('㉕ another machine, M-2: a login shell that is zsh (a Mac\'s) — the merge runs under sh, a glob that matches nothing never ends it');
  if (!ZSH) console.log('    · ㉕ SKIP — no zsh on this machine to stand in for a Mac\'s login');
  else {
    const a = sceneOf({ SSH_LOGIN: ZSH }), site = path.join(a.P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site });
    const BARE = anchored(FILES, '`sh -c ${shq(`${SYNC_TREE}', '`${String(`${SYNC_TREE}', 'the merge under sh');
    const b = sceneOf({ SSH_LOGIN: ZSH }), site0 = path.join(b.P, 'site'); tree(site0, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const red = await transfer(load(BARE, 'bare-login'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(site).length && red.code === 400 && read(path.join(site0, 'x.txt')) === 'old x\n',
      `merged under a zsh login; RED (the command handed to the login shell bare, in a copy): REFUSED («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
  }
  console.log('㉖ THIS machine, M-6 (r6076 (1)(d)): across file systems (every rename made to answer EXDEV, in a copy) — copied beside its name, synced, renamed over it; a link lands as a link');
  {
    const EXDEV = anchored(SFW, "        if (same) { try { fs.renameSync(sp, dp); moved = true; } catch (e) { if (e.code !== 'EXDEV') throw e; } }", "        if (same) { try { throw Object.assign(new Error('EXDEV: cross-device link not permitted'), { code: 'EXDEV' }); } catch (e) { if (e.code !== 'EXDEV') throw e; } }", 'every rename across file systems (a plant, the worker\'s)');
    const plant = (sc) => { const site = path.join(sc.P, 'site'); tree(site, { 'x.txt': 'old x\n', 'ln.txt': 'a file the person keeps\n', 'keep.txt': 'k\n' }); fs.symlinkSync('x.txt', path.join(sc.src, 'ln.txt')); return site; };
    const a = sceneOf(), site = plant(a);
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site, local: true, W: worker(EXDEV, 'w-exdev') });
    const OLD_CP = anchored(EXDEV, /          if \(sl\.isFile\(\)\) \{ const part = stagePart\(sp, dp, t\);[\s\S]*?it is not moved across disks'\), \{ code: 'ENOTSUP' \}\);\n/, '          fs.cpSync(sp, dp, { force: true, verbatimSymlinks: true });\n', 'the earlier cross-device road (cp over the name)');
    const b = sceneOf(), site0 = plant(b);
    const red = await transfer(LIVE, b.s, { src: b.src, dest: site0, local: true, W: worker(OLD_CP, 'w-exdev-cp') });
    ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n' && fs.lstatSync(path.join(site, 'ln.txt')).isSymbolicLink() && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(site).length
      && red.code === 400,
      `landed across file systems, the link as a link, nothing left beside a name; RED (cp over the name, in a copy): a link onto a standing file REFUSED («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
  }
  console.log('㉗ THIS machine: each file synced before its rename — a sync that fails stops the merge by name; a file system that does not do a sync lands, said once');
  {
    const DOOR = "try { fs.fsyncSync(fd); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a folder merged from another machine'";
    const failing = (code) => anchored(SFW, DOOR, `try { throw Object.assign(new Error('${code}: made up, fsync'), { code: '${code}' }); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a folder merged from another machine'`, `a sync that answers ${code} (a plant)`);
    const EIO = failing('EIO'), EINVAL = failing('EINVAL');
    // a ceiling, never the judge: a copy that never answers is said by its tag (an unsettled wait would end the suite with no word)
    const ceiling = (p, tag) => { let t = null; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`㉗ ${tag}: no answer within 60 s`)), 60000); })]).finally(() => clearTimeout(t)); };
    const go = async (text, tag) => { const sc = sceneOf(), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); const heard = [], w0 = console.warn; console.warn = (...x) => heard.push(x.join(' ')); try { return { res: await ceiling(transfer(LIVE, sc.s, { src: sc.src, dest: site, local: true, W: worker(text, `w-${tag}`) }), tag), site, heard }; } finally { console.warn = w0; } };
    const eio = await go(EIO, 'sync-eio'), eio0 = await go(anchored(EIO, '        if (o.syncFirst && sl.isFile()) synced(sp);\n', '', 'the sync before the rename'), 'sync-eio-cut');
    const inv = await go(EINVAL, 'sync-einval'), inv0 = await go(anchored(EINVAL, "'a folder merged from another machine', (l) => console.warn(`[safe-fs] ${l}`))) fault = se;", "'a folder merged from another machine', (l) => console.warn(`[safe-fs] ${l}`)) || true) fault = se;", 'the door: a sync not done lands'), 'sync-einval-cut');
    ok(eio.res.code === 400 && /^landed 0 of 2 in .*: (x\.txt|sub\/y\.txt): EIO: made up, fsync/.test(String(eio.res.body && eio.res.body.error)) && eio0.res.code === 200
      && inv.res.code === 200 && read(path.join(inv.site, 'x.txt')) === 'new x\n' && inv.heard.filter((l) => l.includes('a folder merged from another machine: its file system does not do a sync (EINVAL)')).length === 1 && inv0.res.code === 400,
      `EIO: «${eio.res.body && eio.res.body.error}»; RED (the sync cut, in a copy): landed unsynced; EINVAL: landed, said once («${inv.heard[0] || ''}»); RED (the door's landing cut, in a copy): refused`, { eio: [eio.res.code, eio.res.body], eio0: [eio0.res.code, eio0.res.body], inv: [inv.res.code, inv.res.body, read(path.join(inv.site, 'x.txt'))], heard: inv.heard, inv0: [inv0.res.code, inv0.res.body] });
  }
  console.log('㉘ another machine, r6340 (1): a link at a file\'s name is removed only when it names a FOLDER — a link to a file stays when its mv fails');
  {
    const plant = (sc) => { const site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n', 'target.txt': 'the person\'s target\n' }); fs.symlinkSync('target.txt', path.join(site, 'x.txt')); return site; };
    const a = sceneOf({ MV_FAIL_ON: 'x.txt' }), site = plant(a);
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site });
    const ALL = anchored(FILES, 'if [ -L "$q" ] && [ -d "$q" ]; then rm -f -- "$q"', 'if [ -L "$q" ]; then rm -f -- "$q"', 'only a link to a folder removed');   // stale-pins: kept (the RED: round 2's line)
    const b = sceneOf({ MV_FAIL_ON: 'x.txt' }), site0 = plant(b);
    await transfer(load(ALL, 'rm-every-link'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 400 && fs.lstatSync(path.join(site, 'x.txt')).isSymbolicLink() && read(path.join(site, 'target.txt')) === 'the person\'s target\n' && !fs.existsSync(path.join(site0, 'x.txt')),
      `the mv refused («${res.body && res.body.error}»): the link to a file STAYS; RED (every link removed first, in a copy): the link LOST`, res.body);
  }
  console.log('㉙ r6340 (2): the made folders\' modes put back DEEPEST FIRST — a folder closed to its owner (no enter bit) leaves its children their own modes');
  if (ROOTED || !GNU_TAR) console.log(`    · ㉙ SKIP — ${ROOTED ? 'run as root, a closed folder closes nothing' : 'no GNU tar --mode to form the archive'}`);
  else {
    const run = async (cht, tag, local, order = '') => {
      const sc = sceneOf({ TAR_C_MODE: 'u-x', ...(order ? { FIND_ORDER: order } : {}) }), site = path.join(sc.P, 'site'); tree(sc.src, { 'a/b/z.txt': 'z\n' }); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(cht, sc.s, { src: sc.src, dest: site, local, penv: local ? { TAR_C_MODE: 'u-x' } : {} });
      const a = path.join(site, 'a'), ma = modeOf(a); if (fs.existsSync(a)) fs.chmodSync(a, 0o700);
      return { res, ma, mb: modeOf(path.join(a, 'b')) };
    };
    // r6805 (the hosted proof's red): round 2's line is red only when made/a lists its record BEFORE the folder b (a closed first, a/b out of
    // reach) — a listing order the disk chooses; the hosted runner's listed b first. Both orders are PLACED now (FIND_ORDER, above)
    const live = await run(LIVE, 'deep', false, 'parent'), liveC = await run(LIVE, 'deep-child', false, 'child'), here = await run(LIVE, 'deep-here', true);
    const PRE = anchored(FILES, /    `if \[ -d "\$K\/made" \]; then d=\$\(find [^\n]*\n/, "    `[ ! -d \"$K/made\" ] || find \"$K/made\" -type f -name '.vs-mode-*' -exec sh -c '${MODES}' sh \"$T\" \"$K\" {} +`,\n", 'the modes in find\'s own order (round 2)');   // stale-pins: kept (the RED: round 2's line)
    const red = await run(load(PRE, 'pre-order'), 'pre', false, 'parent'), redC = await run(load(PRE, 'pre-order'), 'pre-child', false, 'child');
    ok(live.res.code === 200 && (live.ma & 0o100) === 0 && (live.mb & 0o100) === 0 && liveC.res.code === 200 && (liveC.ma & 0o100) === 0 && (liveC.mb & 0o100) === 0 && here.res.code === 200 && (here.mb & 0o100) === 0
      && red.res.code === 200 && (red.mb & 0o100) !== 0 && redC.res.code === 200 && (redC.mb & 0o100) === 0,
      `another machine, find's order placed: a 0${live.ma.toString(8)}, a/b 0${live.mb.toString(8)} (a record before its children) and a 0${liveC.ma.toString(8)}, a/b 0${liveC.mb.toString(8)} (after) — both closed as the copy's; this machine: a/b 0${here.mb.toString(8)} (a witness: its finally runs in reverse); RED (find's order, round 2's line): a record first — a/b kept 0${red.mb.toString(8)}, its chmod could not reach it; children first (the hosted runner's order) — 0${redC.mb.toString(8)}, the line happened to close it`, { live: live.res.body, red: red.res.body });
  }
  console.log('㉚ r6340 (3): every sentence with a name is printf\'s — a destination holding a backslash sequence is said whole (dash\'s echo reads it)');
  {
    const plant = (sc) => { const t = path.join(sc.P, 'site\\cX'); fs.writeFileSync(t, 'a file the person keeps\n'); return t; };
    const a = sceneOf(), t = plant(a), res = await transfer(LIVE, a.s, { src: a.src, dest: t });
    const ECHO = anchored(FILES, `'say() { printf "%s\\\\n" "$*"; }; said() { printf "%s\\\\n" "$*" >&2; }',`, `'say() { echo "$*"; }; said() { echo "$*" >&2; }',`, 'the words through printf');
    const b = sceneOf(), t0 = plant(b), red = await transfer(load(ECHO, 'echo-words'), b.s, { src: b.src, dest: t0 });
    ok(res.code === 400 && String(res.body && res.body.error).endsWith('site\\cX: a folder is not copied over it') && red.code === 400 && !String(red.body && red.body.error).endsWith(': a folder is not copied over it'),
      `«${res.body && res.body.error}»; RED (echo, in a copy — /bin/sh is dash here): «${red.body && red.body.error}» — the sentence CUT at \\c`, { res: res.body, red: red.body });
  }
  console.log('㉛ another machine: every file landed but its file system\'s sync failed — said so (exit 6), never «extract failed»');
  {
    const a = sceneOf({ SYNC_FAIL_END: '/into' }), site = path.join(a.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site, move: true });
    const NO6 = anchored(FILES, 'sync_tree "$P" && ${ownFs} || { say "VS-MERGE $n $m"; exit 6; }; ', 'sync_tree "$P" && ${ownFs} || exit 1; ', 'the exit 6 road');
    const b = sceneOf({ SYNC_FAIL_END: '/into' }), site0 = path.join(b.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
    const red = await transfer(load(NO6, 'no-6'), b.s, { src: b.src, dest: site0, move: true });
    ok(res.code === 400 && /^the copy landed in .*site but its file system could not be synced there: .*Input\/output error/.test(String(res.body && res.body.error)) && read(path.join(site, 'x.txt')) === 'new x\n' && fs.existsSync(a.src)
      && red.code === 400 && /^extract failed/.test(String(red.body && red.body.error)),
      `«${res.body && res.body.error}», the move kept its source; RED (exit 6 cut, in a copy): «${red.body && red.body.error}»`, { res: res.body, red: red.body });
  }
  console.log('㉜ r6340 (4)(a): the source\'s read failing AFTER the other machine merged what came — what landed and where, beside the failure; the move keeps its source');
  if (ROOTED) console.log('    · ㉜ SKIP — run as root, a file its owner may not read is read all the same');
  else {
    const run = async (cht, tag) => { const sc = sceneOf(), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); const bad = path.join(sc.src, 'sub', 'y.txt'); fs.chmodSync(bad, 0o000); const res = await transfer(cht, sc.s, { src: sc.src, dest: site, move: true }); fs.chmodSync(bad, 0o644); return { res, site, src: sc.src }; };
    const live = await run(LIVE, 'src-fail');
    const BARE = anchored(FILES, "throw new Error(there ? `${srcWords} — landed ${there[1]} of ${there[2]} in ${destPath}${kept}` : named ?", "throw new Error(false ? '' : named ?", 'what landed said beside the failure');
    const red = await run(load(BARE, 'src-fail-bare'), 'src-fail-bare');
    ok(live.res.code === 400 && /^source read failed: .* — landed 1 of 1 in .*site; the move kept its source$/.test(String(live.res.body && live.res.body.error)) && read(path.join(live.site, 'x.txt')) === 'new x\n' && fs.existsSync(live.src)
      && red.res.code === 400 && !/landed/.test(String(red.res.body && red.res.body.error)),
      `«${live.res.body && live.res.body.error}», the source kept; RED (the count cut, in a copy): «${red.res.body && red.res.body.error}» — what landed unsaid`, { live: live.res.body });
  }
  console.log('㉝ r6340 (4)(b): a Cancel during THIS machine\'s merge stops it at the next file, its count said, the move keeps its source; one that finished whole is never «cancelled»');
  {
    // law (A): this machine's merge is the worker's — a Cancel reaches it by the MARK the route writes (asked before the merge began here)
    const a = sceneOf(), site = path.join(a.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    // the Cancel arrives while the copy runs — after the archive opened in the stage, before the merge (a plant: a Cancel already asked when the
    // road began ends it before anything is sent, r6470 (1), leg ㊼)
    const MID = anchored(FILES, "        if (op && op.cancelAsked) await fs.promises.writeFile(cancelMark, '').catch(() => { });   // a Cancel asked before the merge began", "        if (op) { op.cancelAsked = true; await fs.promises.writeFile(cancelMark, '').catch(() => { }); }   // a Cancel arriving while the copy runs (a plant)", 'a Cancel arriving while the copy runs (a plant)');
    const res = await transfer(load(MID, 'cancel-mid'), a.s, { src: a.src, dest: site, move: true, local: true, op: { done: 0, total: 0 } });
    const after = anchored(FILES, "stageLocal = null; }   // counted; a Cancel stops it at the next file (r6340 (4)(b))", "stageLocal = null; if (op) op.cancelAsked = true; }   // a Cancel arriving after the merge finished whole (a plant)", 'a Cancel arriving after the merge finished whole (a plant)');
    const b = sceneOf(), site1 = path.join(b.P, 'site'); tree(site1, { 'keep.txt': 'k\n' });
    const whole = await transfer(load(after, 'cancel-after'), b.s, { src: b.src, dest: site1, move: true, local: true, op: { done: 0, total: 0 } });
    const deaf = anchored(SFW, "      if (o.cancel && fs.existsSync(o.cancel)) throw (o.plain ? plainStop : stopped)(", "      if (false) throw (o.plain ? plainStop : stopped)(", 'the worker\'s merge deaf to the Cancel mark');
    const c = sceneOf(), site0 = path.join(c.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
    const red = await transfer(load(MID, 'cancel-mid-deaf'), c.s, { src: c.src, dest: site0, move: true, local: true, op: { done: 0, total: 0 }, W: worker(deaf, 'w-cancel-deaf') });
    ok(res.code === 400 && res.body.cancelled === true && /^landed 0 of 2 in .*site: .*: cancelled$/.test(String(res.body.error)) && fs.existsSync(a.src) && read(path.join(site, 'keep.txt')) === 'k\n'
      && whole.code === 200 && !whole.body.cancelled && !fs.existsSync(b.src) && read(path.join(site1, 'sub/y.txt')) === 'new y\n'
      && red.code === 200 && !fs.existsSync(c.src),
      `mid-merge: «${res.body && res.body.error}» (cancelled), the source kept; after it finished whole: done, the source gone; RED (the worker deaf to the mark, in a copy): it went on and the move REMOVED its source though the Cancel was asked`, { res: res.body, whole: whole.body, red: red.body, redSourceLeft: fs.existsSync(c.src), sourceKept: fs.existsSync(a.src) });
  }
  console.log('㉞ r6340 (4)(c): a signal in the middle of the other machine\'s merge — its trap says the count before it ends (exit 7)');
  {
    const trapRun = async (text, tag) => {
      const M = mod(text, tag), sc = sceneOf(), H = path.join(ROOT, `trap-${tag}`), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
      const script = `${M.__ST}\n${M.__fms({ rnd: 'abcdef012345', parent: sc.P, dest: site, base: 'tree', shq: (x) => `'${String(x).replace(/'/g, `'\\''`)}'`, ownFs: 'true' })}`;
      const child = cp.spawn('sh', ['-c', script], { env: { ...sc.s.e, TAR_HOLD: H } }); let out = '';
      child.stdout.on('data', (d) => { out += d; });
      cp.spawn('sh', ['-c', `tar -cf - -C '${path.dirname(sc.src)}' tree`], { env: sc.s.e }).stdout.pipe(child.stdin);
      let i = 0; while (!fs.existsSync(H + '.held') && i < 400) { await turn(); i++; }
      child.kill('SIGTERM'); fs.writeFileSync(H + '.go', '');
      const code = await new Promise((r) => child.on('close', r));
      return { code, out, held: fs.existsSync(H + '.held'), left: stages(site).length };
    };
    const live = await trapRun(FILES, 'trap-live');
    const MUTE = anchored(FILES, "trap 'count; rmstage; exit 7' HUP INT TERM;", "trap 'rmstage; exit 1' HUP INT TERM;", 'the trap\'s count');
    const red = await trapRun(MUTE, 'trap-mute');
    // r6399 (c): the signal came during the extract, before the merge had its total — what is known is said: nothing landed (never «landed 0 of 0»)
    const ZERO = anchored(anchored(FILES, "if [ -z \"$m\" ]; then say VS-MERGE-EARLY; return; fi; ", '', 'the count before the total says what is known'), "say \"VS-MERGE ${n:-0} $m\"; }", "say \"VS-MERGE ${n:-0} ${m:-0}\"; }", 'the follow\'s count (m read as 0)');
    const red0 = await trapRun(ZERO, 'trap-zero');
    const MW = require(MC.write(FILES_REL, FILES + '\nmodule.exports.__mw = mergeWordsOf;   // the suite\'s own handle (this copy only)\n', 'mw')).__mw;
    const said = MW(7, '', live.out, '/x/site', (t) => t);
    ok(live.held && live.code === 7 && /^VS-MERGE-EARLY$/m.test(live.out) && !/VS-MERGE \d+ \d+/.test(live.out) && !live.left && said === 'the copy was stopped on that machine before its merge began: nothing landed in /x/site'
      && red.held && red.code === 1 && !/VS-MERGE/.test(red.out) && red0.code === 7 && /VS-MERGE 0 0/.test(red0.out),
      `the trap said «VS-MERGE-EARLY» and ended 7, the stage gone — the hub's words «${said}»; RED (the trap's count cut, in a copy): ended ${red.code}, no count; RED (the follow's count): «${(red0.out.match(/VS-MERGE \d+ \d*/) || [''])[0]}» — a false «landed 0 of 0»`, { live, red, red0 });
  }
  console.log('㉟ r6340 (7): THE DOOR — a source or destination neither absolute nor at the home (~) refused by name before anything is sent to any machine');
  {
    const a = sceneOf(), res = await transfer(LIVE, a.s, { src: 'from/tree', dest: path.join(a.P, 'site') }), res2 = await transfer(LIVE, a.s, { src: a.src, dest: 'into/site' });
    const OPEN = anchored(FILES, /  for \(const \[what, p\] of \[\['source', src\], \['destination', dest\]\]\) if [^\n]*\n/, '', 'the door');
    const b = sceneOf(), red = await transfer(load(OPEN, 'no-door'), b.s, { src: b.src, dest: 'into/site' });
    ok(res.code === 400 && res.body.code === 'path_not_rooted' && /the source «from\/tree» is neither absolute nor at the home/.test(res.body.error) && res2.code === 400 && res2.body.code === 'path_not_rooted' && !a.s.log().length && !(a.s.kids || []).length
      && (red.code !== 400 || red.body.code !== 'path_not_rooted') && (b.s.kids || []).length > 0,
      `«${res2.body && res2.body.error}», nothing started; RED (the door cut, in a copy): the relative path SENT to that machine`, { res: res.body, res2: res2.body });
  }
  console.log('㊲ r6340 (9): a file copy the other machine refuses closes its reader — the source machine\'s cat ends, never left blocked');
  {
    // B-7e49 (主开发 r8972 / r9218, lane bl-ci): the refusal's road ends at its ANSWER — its catch destroys the reader and signals its
    // child BEFORE it answers (nothing of the road is queued after it): the red's wait ends on that answer, then FACT_QUIET_MS quiet
    // (the reaping of a child the road did signal), never 40 turns; the green keeps its ceiling of turns (it ends at once)
    const run = async (text, tag, ceiling) => {
      const sc = sceneOf(), site = path.join(sc.P, 'site'), src = path.join(sc.s.d, 'from', 'big.bin'); fs.writeFileSync(src, BIG); fs.mkdirSync(site);
      const res = await transfer(load(text, tag), sc.s, { src, dest: site });
      const reader = (sc.s.kids || []).find((c) => c.spawnargs.join(' ').includes('cat '));
      const standing = () => !!reader && reader.exitCode === null && reader.signalCode === null;
      const t1 = Date.now(); let i = 0;
      if (ceiling === 'quiet') while (standing() && Date.now() - t1 < FACT_QUIET_MS) await turn();   // a WAIT's deadline (scripts/wall-clock-census.mjs): the quiet window
      else while (standing() && i < ceiling) { await turn(); i++; }
      const ended = !reader || reader.exitCode !== null || reader.signalCode !== null; if (!ended) reader.kill('SIGKILL');   // the suite's own child
      return { res, ended, reader: !!reader };
    };
    const live = await run(FILES, 'reader-live', 200);   // a ceiling, never the judge: it ends at once
    const KEEP = anchored(FILES, /    try \{ reader\.destroy\(\); \} catch \{\}   \/\/ B-e0df \(S-3\)[^\n]*\n(?:    \/\/[^\n]*\n)*    for \(const c of \[readerChild, writerChild\]\)[^\n]*\n/, '', 'the refused copy\'s reader closed and ended');   // stale-pins: kept — the RED keeps the reader open
    const red = await run(KEEP, 'reader-kept', 'quiet');   // still blocked after the answer and the quiet window: kept open
    ok(live.res.code === 400 && live.reader && live.ended && red.reader && !red.ended,
      `refused («${live.res.body && live.res.body.error}»), the source's cat ended; RED (the reader kept open, in a copy): the cat still BLOCKED — its wait ended on the road's ANSWER (the refusal's catch ends the reader and its child before it answers), then ${FACT_QUIET_MS} ms quiet (ended by the suite)`, live.res.body);
  }
  console.log('㊶ r6399 M2: a Cancel that stopped a merge — the page\'s summary says how many files already stand and where («landed N of M in …»); a plain Cancel stays quiet');
  {
    const OPS = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8');
    // round 3's second follow (r7340 / r7516): a Cancel is counted APART — the branch that says its count is read from the page's text
    const condOf = (text) => { const m = /else if \(out\.cancelled\) \{ cancelled\+\+; stoppedAt = clip\.paths\.indexOf\(src\); if \(([^\n]*?)\) cancelSaid\.push\(out\.error\);/.exec(text); return m ? m[1] : null; };
    const says = (cond, out) => { try { return !!new Function('out', `return (${cond});`)(out); } catch { return null; } };   // the page's own condition, read from its text
    const stopped = { ok: false, error: 'landed 3 of 9 in /x/site: cancelled', cancelled: true }, plain = { ok: false, error: 'cancelled', cancelled: true };
    const cond = condOf(OPS), WAS = condOf(anchored(OPS, "if (out.error && (out.counted || /^landed \\d+ of \\d+ in /.test(out.error))) cancelSaid.push(out.error);", "if (false) cancelSaid.push(out.error);", 'the count of a stopped merge said'));
    ok(!!cond && says(cond, stopped) === true && says(cond, plain) === false && says(cond, { ok: false, error: 'exists' }) === false && says(WAS, stopped) === false,
      `the summary takes «${stopped.error}» (a plain «cancelled» stays out); RED (the follow's page): the count dropped — the row said «Cancelled» only`, { cond, WAS });
  }
  console.log('㊷ r6399 M3: a Cancel of a FILE copy between machines says «Cancelled» at once, as at the base — only the folder road holds its own cancel');
  {
    // r6805 (the hosted proof's red, its first try): the Cancel landed BEFORE the partial's write stream had opened its file — the open is
    // HELD here (fs.open of the partial waits for the Cancel), so that order is formed at will
    const run = async (text, tag, { holdOpen = false } = {}) => {
      const H = path.join(ROOT, `cat-${tag}`), sc = sceneOf({ CAT_HOLD: H }), src = path.join(sc.s.d, 'from', 'big.bin'); fs.writeFileSync(src, BIG);
      const dest = path.join(sc.P, 'big.bin'), op = { done: 0, total: 0, status: 'running' };
      const open0 = fs.open; let release = () => { }, landed = () => { }; const opened = new Promise((z) => { release = z; }), openLanded = new Promise((z) => { landed = z; });
      // the held open's own callback is a fact the scene awaits (the partial MADE), never a count of turns
      let partFd = null, closedFact = false;
      if (holdOpen) fs.open = function heldOpen(p, ...a) { if (PART.test(String(p))) { const cb = a[a.length - 1]; a[a.length - 1] = (...r) => { if (!r[0]) partFd = r[1]; try { cb(...r); } finally { landed(); } }; opened.then(() => open0.call(fs, p, ...a)); return; } return open0.call(fs, p, ...a); };
      // B-7e49 (主开发 r8972 / r9218, lane bl-ci): the late close's road ends at the partial's own CLOSE (the stream's close — its 'close'
      // handler asks the removal at once): the close of the partial's fd is a fact the scene reads, then FACT_QUIET_MS quiet, never 40 turns
      const close0 = fs.close;
      if (holdOpen === 'past-answer') fs.close = function factClose(fd, ...a) { if (partFd !== null && fd === partFd && typeof a[a.length - 1] === 'function') { const cb = a[a.length - 1]; a[a.length - 1] = (...r) => { closedFact = true; return cb(...r); }; } return close0.call(fs, fd, ...a); };
      let res;
      // r6810: with the open held past the answer nothing of the scene keeps the loop alive (the product's bound timer is unref'd by
      // design: it never holds a process): the scene's own ref'd ticker does, until the answer
      const alive = holdOpen === 'past-answer' ? setInterval(() => { }, 25) : null;
      try {
        const pending = transfer(load(text, tag), sc.s, { src, dest, overwrite: false, hosts: { srcHost: 'h-from', destHost: '' }, op });
        let i = 0; while (!op.cancel && i < 400) { await turn(); i++; }
        op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; try { op.cancel && op.cancel(); } catch { }   // the DELETE route's own three steps
        if (holdOpen === true) { await turn(); release(); }   // the partial's open lands only AFTER the Cancel
        fs.writeFileSync(H, '');   // the held read goes on into its closed pipe
        res = await pending;
        if (holdOpen === true) await openLanded;   // the held open's landing is a FACT read before what is left (on a loaded machine it lands after the answer)
        if (holdOpen === 'past-answer') {   // r6810: the open held past the ANSWER (the bound reached): released now — its late close removes the partial
          const leftNow = () => fs.existsSync(dest) || fs.readdirSync(sc.P).some((n) => n.includes('.vs-partial'));
          release(); await openLanded;
          for (let k = 0; k < 40 && !closedFact && leftNow(); k++) await turn();   // the partial's CLOSE (the fact) or its removal seen, a ceiling of turns
          for (const t1 = Date.now(); leftNow() && Date.now() - t1 < FACT_QUIET_MS;) await turn();   // then the quiet window, where the road's removal lands
        }
      } finally { fs.open = open0; fs.close = close0; if (alive) clearInterval(alive); }
      const seen = op.status === 'cancelled' ? 'cancelled' : (res.body && res.body.cancelled) ? 'cancelled' : (res.body && res.body.error) ? 'error' : 'done';   // opSink's own verdict
      return { seen, body: res.body, closed: closedFact, left: fs.existsSync(dest) || fs.readdirSync(sc.P).some((n) => n.includes('.vs-partial')) };
    };
    const live = await run(FILES, 'file-cancel');
    const TOP = anchored(FILES, "'cancelled before anything was sent', cancelled: true }); op.holdsCancel = false; }", "'cancelled before anything was sent', cancelled: true }); }", 'the file road keeps the release\'s Cancel (the hold set down)');   // RED: the hold kept over the file road (the follow's form)
    const red = await run(TOP, 'file-cancel-top');
    const held = await run(FILES, 'file-cancel-held', { holdOpen: true });
    const TAKEN = anchored(FILES, /        \/\/ r6805 \(the hosted proof of 2\.369\.427\)[^\n]*\n(?:        \/\/[^\n]*\n)*        if \(w && !w\.closed\)[^\n]*\n/, '', 'the stream closed before the partial goes');   // stale-pins: kept — the RED restores the catch as the chain took it
    const heldRed = await run(TAKEN, 'file-cancel-held-taken', { holdOpen: true });
    // r6810: THE BOUND (PARTIAL_CLOSE_MS): an open that never answers holds no answer — read in a copy at 50 ms, the open held past the answer,
    // then released: its late close removes the partial too; RED: the late removal cut (the partial left once the open lands)
    const B50 = anchored(FILES, 'const PARTIAL_CLOSE_MS = 2000;', 'const PARTIAL_CLOSE_MS = 50;', 'the bound at 50 ms');
    const bound = await run(B50, 'file-cancel-bound', { holdOpen: 'past-answer' });
    const boundRed = await run(anchored(B50, " if (!closed) ws.once('close', () => { if (made) fs.promises.rm(part, { force: true }).catch(() => { }); });", '', 'the late removal'), 'file-cancel-bound-red', { holdOpen: 'past-answer' });
    ok(live.seen === 'cancelled' && !live.left && red.seen === 'error' && held.seen === 'cancelled' && !held.left && heldRed.left === true && bound.seen === 'cancelled' && !bound.left && boundRed.left === true && boundRed.closed === true,
      `the row says «Cancelled», nothing left — and with the partial's open HELD until after the Cancel (the hosted runner's order) nothing left either; RED (the follow's hold over the whole road, in a copy): «${red.seen}» («${red.body && red.body.error}»); RED (the catch as the chain took it, the open held): the empty partial LEFT in the person's folder; THE BOUND (50 ms in a copy, the open held past the answer): answered, and the late close removed the partial; RED (the late removal cut): left — its wait ended on the partial's own CLOSE, then ${FACT_QUIET_MS} ms quiet`, { live, red, held, heldRed, bound, boundRed });
  }
  console.log('㊷b 主开发 r6846 (the follow of the 2.369.427 cure), THIS machine: A TRANSFER WRITES ONLY INTO THE FILE IT MADE AND REMOVES ONLY THAT — a person\'s own `<name>.vs-partial` is never written nor removed; two copies of one name at once never take each other\'s partial');
  {
    const SRC = 'the copy\'s bytes\n'.repeat(64), MINE = 'the person\'s own file, named so\n', THEIRS = 'a file that stood at the call\'s own partial name\n', hosts = { srcHost: 'h-from', destHost: '' };
    // the REDs, in copies: 2.369.427's partial (ONE bare name for every call, opened as it stands, removed whether this call made it or
    // not); the exclusive open cut; the «made» gate cut
    const RELEASE_PART = (text) => anchored(anchored(anchored(text, 'const part = `${dPath}${PARTIAL_SUFFIX}-${partTag()}`;', 'const part = dPath + PARTIAL_SUFFIX;', 'this machine\'s partial bare'),   // stale-pins: kept — the RED restores 2.369.427's bare partial
      "fs.createWriteStream(part, { flags: 'wx' })", 'fs.createWriteStream(part)', 'its open as the file stands'), 'let w = null, made = false;', 'let w = null, made = true;', 'removed whether made or not');   // stale-pins: kept — the RED restores 2.369.427's bare partial
    const BARE = load(RELEASE_PART(FILES), 'ptag-bare');
    const NO_WX = load(anchored(FILES, "fs.createWriteStream(part, { flags: 'wx' })", 'fs.createWriteStream(part)', 'the exclusive open'), 'ptag-no-wx');   // stale-pins: kept — the RED restores the open as the file stands
    const NO_MADE = load(anchored(FILES, 'let w = null, made = false;', 'let w = null, made = true;', 'the made gate'), 'ptag-no-made');
    const fileScene = (env = {}) => { const sc = sceneOf(env), src = path.join(sc.s.d, 'from', 'f.txt'), dest = path.join(sc.P, 'f.txt'); fs.writeFileSync(src, SRC); return { ...sc, src, dest }; };
    const ownParts = (P) => fs.readdirSync(P).filter((n) => /\.vs-partial-/.test(n));
    // (1) a person's own `f.txt.vs-partial` beside the copy: after a landing copy, and after a failed one (its read fails after 3 bytes)
    const mine = async (cht, env = {}) => {
      const f = fileScene(env); fs.writeFileSync(f.dest + '.vs-partial', MINE);
      const res = await transfer(cht, f.s, { src: f.src, dest: f.dest, overwrite: false, hosts });
      return { code: res.code, error: (res.body && res.body.error) || '', dest: read(f.dest), mine: read(f.dest + '.vs-partial'), parts: ownParts(f.P) };
    };
    const m1 = await mine(LIVE), m2 = await mine(LIVE, { CAT_FAIL: '1' }), r1 = await mine(BARE), r2 = await mine(BARE, { CAT_FAIL: '1' });
    ok(m1.code === 200 && m1.dest === SRC && m1.mine === MINE && !m1.parts.length && m2.code === 400 && /could not be read: cat: made up: Input\/output error$/.test(m2.error) && m2.dest === null && m2.mine === MINE && !m2.parts.length
      && r1.code === 200 && r1.mine === null && r2.code === 400 && r2.mine === null,
      `a person's own f.txt.vs-partial beside the copy: byte for byte after a landing copy and after a failed one («${m2.error}»), nothing of the copy's left; RED (2.369.427's partial, in a copy): the landing copy TOOK it (written over, renamed to f.txt), the failed one REMOVED it`, { m1, m2, r1, r2 });
    // (2) two copies of ONE name at once: A cancelled with its partial's open HELD past the bound (50 ms in a copy); B — the person's
    // retry — in flight with its read held; A's open lands, its late close removes what A made; then B's read goes on and B lands
    const B50 = anchored(FILES, 'const PARTIAL_CLOSE_MS = 2000;', 'const PARTIAL_CLOSE_MS = 50;', 'the bound at 50 ms');
    const two = async (cht, tag) => {
      const f = fileScene(), H1 = path.join(ROOT, `two-a-${tag}`), H2 = path.join(ROOT, `two-b-${tag}`);
      const sA = { ...f.s, e: { ...f.s.e, CAT_HOLD: H1 } }, sB = { ...f.s, e: { ...f.s.e, CAT_HOLD: H2 } };
      const open0 = fs.open; let n = 0, aPath = null, goA = () => { }, aLanded = () => { }, bLanded = () => { };
      const aGo = new Promise((z) => { goA = z; }), aOpen = new Promise((z) => { aLanded = z; }), bOpen = new Promise((z) => { bLanded = z; });
      // the FIRST partial's open (A's) is held until the scene lets it go; the second (B's) runs at once — each one's own callback a fact
      fs.open = function heldFirst(p, ...a) { if (PART.test(String(p))) { const first = n++ === 0, cb = a[a.length - 1]; a[a.length - 1] = (...r) => { try { cb(...r); } finally { (first ? aLanded : bLanded)(); } }; if (first) { aPath = String(p); aGo.then(() => open0.call(fs, p, ...a)); return; } } return open0.call(fs, p, ...a); };
      const alive = setInterval(() => { }, 25);   // r6810: the product's bound timer is unref'd by design — the scene's own ticker keeps the loop
      const opA = { done: 0, total: 0, status: 'running' }, opB = { done: 0, total: 0, status: 'running' };
      let A = null, B = null, bMade = false, aGone = false;
      try {
        const pA = transfer(cht, sA, { src: f.src, dest: f.dest, overwrite: false, hosts, op: opA });
        let i = 0; while (!opA.cancel && i < 400) { await turn(); i++; }
        opA.cancelAsked = true; if (!opA.holdsCancel) opA.status = 'cancelled'; try { opA.cancel && opA.cancel(); } catch { }   // the DELETE route's own three steps
        fs.writeFileSync(H1, '');   // A's held read goes on into its closed pipe
        A = await pA;   // answered past the bound, its partial's open still held
        const pB = transfer(cht, sB, { src: f.src, dest: f.dest, overwrite: false, hosts, op: opB });   // the person's retry, under the same name
        bMade = await Promise.race([bOpen.then(() => true), pB.then(() => false)]);   // B's partial made (its open answered), its read held
        goA(); await aOpen;   // A's open lands now: its late close removes the file A made
        for (let k = 0; k < 40 && fs.existsSync(aPath); k++) await turn();   // the fact awaited (A's own partial gone), a ceiling of turns
        aGone = !fs.existsSync(aPath);
        fs.writeFileSync(H2, '');   // B's read goes on
        B = await pB;
      } finally { fs.open = open0; clearInterval(alive); goA(); for (const h of [H1, H2]) { try { fs.writeFileSync(h, ''); } catch { } } }
      const seen = opA.status === 'cancelled' || (A && A.body && A.body.cancelled) ? 'cancelled' : 'other';
      return { seen, bMade, aGone, code: B && B.code, error: (B && B.body && B.body.error) || '', dest: read(f.dest), left: fs.readdirSync(f.P).filter((x) => x.includes('.vs-partial')) };
    };
    const t1 = await two(load(B50, 'ptag-two'), 'live'), t0 = await two(load(RELEASE_PART(B50), 'ptag-two-bare'), 'bare');
    ok(t1.seen === 'cancelled' && t1.bMade && t1.aGone && t1.code === 200 && t1.dest === SRC && !t1.left.length && t0.seen === 'cancelled' && t0.bMade && t0.code === 400 && t0.dest === null,
      `two copies of one name at once: the cancelled one's late close removed only its own partial, the retry LANDED whole, nothing left; RED (2.369.427's partial, in a copy): that late close removed the retry's partial — the retry FAILED («${t0.error}»)`, { t1, t0 });
    // (3) THE LAW WITHOUT THE TAG's LUCK: a file placed at the call's own partial name the moment before its open is never written nor
    // removed — the copy refused (EEXIST), nothing under the name; RED: the exclusive open cut (written over, taken), the made gate cut (removed)
    const planted = async (cht) => {
      const f = fileScene(), open0 = fs.open; let at = null;
      fs.open = function plantedFirst(p, ...a) { if (!at && PART.test(String(p))) { at = String(p); fs.writeFileSync(at, THEIRS); } return open0.call(fs, p, ...a); };
      let res; try { res = await transfer(cht, f.s, { src: f.src, dest: f.dest, overwrite: false, hosts }); } finally { fs.open = open0; }
      return { code: res.code, error: (res.body && res.body.error) || '', theirs: at && read(at), dest: read(f.dest) };
    };
    const p1 = await planted(LIVE), pw = await planted(NO_WX), pm = await planted(NO_MADE);
    ok(p1.code === 400 && /^EEXIST/.test(p1.error) && p1.theirs === THEIRS && p1.dest === null && pw.theirs === null && pw.dest === SRC && pm.code === 400 && pm.theirs === null,
      `a file placed at the call's own partial name: byte for byte, the copy refused («${p1.error.slice(0, 40)}…»), nothing under the name; RED (the exclusive open cut, in a copy): written over and TAKEN under the name; RED (the made gate cut): REMOVED by a copy that never made it`, { p1, pw, pm });
  }
  console.log('㊸ r6399 (a): the source ends badly AFTER a whole archive on a rename-in road of the other machine — the folder now stands at its name, said; the move keeps its source');
  {
    const run = async (text, tag, overwrite) => {
      const sc = sceneOf({ TAR_C_EXIT: '1' }), dest = path.join(sc.P, 'fresh');
      const res = await transfer(load(text, tag), sc.s, { src: sc.src, dest, overwrite, move: true });
      return { code: res.code, error: (res.body && res.body.error) || '', stands: read(path.join(dest, 'x.txt')) === 'new x\n', kept: read(path.join(sc.src, 'x.txt')) === 'new x\n' };
    };
    const staged = await run(FILES, 'named-staged', false), merged = await run(FILES, 'named-new', true);
    const WAS = anchored(FILES, "named ? `${srcWords} — the folder now stands at ${destPath} with what was read${kept}` : ", '', 'the folder at its name said');
    const red = await run(WAS, 'named-unsaid', false);
    const SAID = /^source read failed: .+ — the folder now stands at \S*\/fresh with what was read; the move kept its source$/;
    ok(staged.code === 400 && SAID.test(staged.error) && staged.stands && staged.kept && merged.code === 400 && SAID.test(merged.error) && merged.stands && merged.kept && red.code === 400 && !/now stands/.test(red.error) && red.stands,
      `«${staged.error}» (the staged road and the merge's rename-in alike), the folder there, the source kept; RED (the follow's words, in a copy): «${red.error}» — the folder stood there unsaid`, { staged, merged, red });
  }
  console.log('㊹ r6399 (b): a LINK inside the standing folder where the copy has a folder is said as a link — on both machines (this machine\'s word: the worker\'s, law (A))');
  {
    const run = async (cht, W, tag, local) => {
      const sc = sceneOf(), site = path.join(sc.P, 'site'), there = path.join(sc.s.d, 'elsewhere'); tree(site, { 'keep.txt': 'k\n' }); fs.mkdirSync(there); fs.symlinkSync(there, path.join(site, 'sub'));
      const res = await transfer(cht, sc.s, { src: sc.src, dest: site, local, W });
      return { code: res.code, error: (res.body && res.body.error) || '', inThere: fs.readdirSync(there).length };
    };
    const W_WAS = anchored(SFW, "new Error(`a ${dl.isSymbolicLink() ? 'link' : 'file'} stands there where the copy has a folder`)", "new Error('a file stands there where the copy has a folder')", 'this machine\'s link word (the worker\'s landing)');
    const F_WAS = anchored(anchored(FILES, 'w=file; [ ! -L "$q" ] || w=link; ', '', 'the other machine\'s link word'), '"$r: a $w stands there where the copy has a folder"', '"$r: a file stands there where the copy has a folder"', 'the other machine\'s sentence');
    const res = [];
    for (const local of [false, true]) { const r = redOf(local, W_WAS, F_WAS, `link-in-was-${local}`); res.push({ local, live: await run(LIVE, W_LIVE, `link-in-${local}`, local), red: await run(r.cht, r.W, `link-in-was-${local}`, local) }); }
    ok(res.every((x) => x.live.code === 400 && /sub: a link stands there where the copy has a folder/.test(x.live.error) && !x.live.inThere && /sub: a file stands there/.test(x.red.error)),
      `«${res[0].live.error}» / «${res[1].live.error}», nothing written through the link; RED (the follow's words, in a copy): «a file stands there»`, res);
  }
  console.log('㊺ fresh read 3 (M2): a landing on THIS machine that outruns its deadline (its worker ended) — the stop said as a stop, its stage removed here, the move\'s source kept; a landing has the size deadline, and its paths are never remembered as dead');
  {
    const SF = require(path.join(REPO, 'src/safe-fs.js')), SFT = fs.readFileSync(path.join(REPO, 'src/safe-fs.js'), 'utf8');
    const dies = { call: async (op, x) => { if (op === 'landStage') throw Object.assign(new Error('Storage not responding (operation timed out).'), { status: 503, safeFsTimeout: true, deadline: true }); return W_LIVE.runOp(op, x).result; } };
    const run = async (text, tag) => { const sc = sceneOf(), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); const res = await transfer(load(text, tag), sc.s, { src: sc.src, dest: site, move: true, local: true, P: dies }); return { res: res.body, left: stages(site).length, kept: fs.existsSync(sc.src) }; };
    const live = await run(FILES, 'land-deadline');
    const DROP = anchored(FILES, "          if (le && le.deadline) throw new Error(", "          if (false) throw new Error(", 'the stage kept for the hub on a deadline');
    const red = await run(DROP, 'land-deadline-drop');
    ok(/^the merge into \S*\/site did not end within 10 minutes and was stopped: the files it had landed stay there, the rest of the copy was removed; the move kept its source$/.test(String(live.res && live.res.error)) && !live.left && live.kept
      && SF.SIZE_OPS.has('landStage') && SF.SIZE_OPS.has('removeStage') && /\n  landStage: 600000, removeStage: 120000,/.test(SFT) && FILES.includes('const LAND_MS = 600000;')
      && red.left > 0 && /Storage not responding/.test(String(red.res && red.res.error)),
      `«${live.res && live.res.error}», no stage left; the pool: landStage / removeStage size ops, 600 s / 120 s (the hub's words read the same 600 s); RED (the follow-on catch, in a copy): the stage LEFT in the person's folder (${red.left}), «Storage not responding»`, { live, red });
  }
  console.log('㊻ fresh read 3 (S5): a copy holding an earlier stage at its top with a READ-ONLY folder — the landing lands every file and says the stage skipped; the stage goes whole (never a raw EACCES after every file landed)');
  if (ROOTED) console.log('    · ㊻ SKIP — run as root, a read-only folder is written all the same');
  else {
    const run = async (W, tag) => {
      const sc = sceneOf(), ro = path.join(sc.src, '.vs-partial-old', 'ro'); tree(ro, { 'f.txt': 'f\n' }); fs.chmodSync(ro, 0o500);
      const site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, sc.s, { src: sc.src, dest: site, local: true, W }); fs.chmodSync(ro, 0o755);
      return { code: res.code, body: res.body, landed: read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n', left: stages(site).filter((n) => n !== '.vs-partial-old').length };
    };
    const live = await run(W_LIVE, 'skip-ro');
    const RM = anchored(anchored(SFW, ", refusal: landingRefusal(shown), keepSource: true });", ", refusal: landingRefusal(shown) });", 'the landing keeps its source for the stage\'s own removal'),
      "  if (!o.keepSource) { const drop = ", "  if (!o.keepSource) { fs.rmSync(src, { recursive: true, force: true }); } if (false) { const drop = ", 'the source removed whole (the round-3 form)');
    const red = await run(worker(RM, 'w-skip-ro'), 'skip-ro-rm');
    ok(live.code === 200 && live.landed && !live.left && Array.isArray(live.body.notes) && live.body.notes.some((n) => n.code === 'stage_skipped' && n.name === '.vs-partial-old')
      && red.code === 400 && /EACCES|permission denied/i.test(String(red.body && red.body.error)) && red.landed,
      `every file landed, «.vs-partial-old» said skipped, no stage left; RED (the source removed by the merge, in a copy): «${red.body && red.body.error}» after every file landed`, { live: live.body, red: red.body });
  }
  console.log('㊼ r6470 (1): a Cancel pressed while the road still checks over the link (the destination\'s probe held) — the road ends as cancelled, NOTHING started, the source stands; the page\'s «Cancelled» is true');
  {
    const run = async (text, tag) => {
      const H = path.join(ROOT, `probe-${tag}`), sc = sceneOf({ PROBE_HOLD: H }), dest = path.join(sc.P, 'fresh'), op = { done: 0, total: 0, status: 'running' };
      const pending = transfer(load(text, tag), sc.s, { src: sc.src, dest, move: true, overwrite: false, op });
      let i = 0; while (!fs.existsSync(H + '.held') && i < 1200) { await turn(); i++; }
      op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; try { op.cancel && op.cancel(); } catch { }   // the DELETE route's own three steps
      fs.writeFileSync(H + '.go', '');
      const res = await pending;
      const seen = op.status === 'cancelled' ? 'cancelled' : (res.body && res.body.cancelled) ? 'cancelled' : (res.body && res.body.error) ? 'error' : 'done';   // opSink's own verdict
      return { seen, body: res.body, kids: (sc.s.kids || []).length, src: read(path.join(sc.src, 'x.txt')) === 'new x\n', dest: fs.existsSync(dest) };
    };
    const live = await run(FILES, 'early-cancel');
    const LATE = anchored(anchored(anchored(anchored(FILES, "  if (op) op.holdsCancel = true;   // r6470 (1): held from the road's start", "  if (false) op.holdsCancel = true;   // r6470 (1): held from the road's start", 'the hold from the road\'s start'),
      "    if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was sent', cancelled: true });\n", "    if (op) op.holdsCancel = true;\n", 'the hold after the checks (the cure\'s tip)'),
      "      if (op && op.cancelAsked) throw new Error('cancelled before anything was sent');   // a Cancel asked during the road's first checks (fresh read 2, M2): nothing started, the source kept\n", '', 'a Cancel asked during the road\'s first checks refused'),
      /      if \(op && op\.cancelAsked\) throw new Error\('cancelled before anything was sent'\);   \/\/ a Cancel asked while THIS machine set up the destination[^\n]*\n/, '', 'the second check before the starts');   // RED: the hold after the checks and both checks' own refusals cut (the second guards every road before its starts) — round 3's late apply of that Cancel is gone (the refusal is in the same run as the starts: nothing to apply late)
    const red = await run(LATE, 'early-cancel-late');
    ok(live.seen === 'cancelled' && live.body && live.body.cancelled === true && !live.kids && live.src && !live.dest
      && red.seen === 'cancelled' && !red.src && red.dest,
      `«${live.body && live.body.error}»: nothing started (${live.kids} children), the source stands, nothing at the destination; RED (the hold after the checks, in a copy): the page said «Cancelled» while the MOVE ran on — the source gone, the folder at the destination`, { live, red });
  }
  console.log('㊽ r6470 (2): WHOSE FAILURE, by what the hub knows, in any language — a source that had said nothing when the hub cut its pipe ended by the cut (its broken pipe in French never said); one that had said its own failure before the cut is said, the broken pipe after it not');
  {
    const run = async (text, tag, fake) => {
      const m = path.join(ROOT, `said-${tag}`), sc = sceneOf(fake === 'own' ? { TAR_C_FAKE: fake, TAR_C_SAID: m, SSH_AFTER: m } : { TAR_C_FAKE: fake }), site = path.join(sc.P, 'site'); fs.writeFileSync(site, 'a file the person keeps\n');
      const res = await transfer(load(text, tag), sc.s, { src: sc.src, dest: site });
      return { code: res.code, error: (res.body && res.body.error) || '' };
    };
    const fr = await run(FILES, 'whose-fr', 'fr'), own = await run(FILES, 'whose-own', 'own');
    const WORDS = anchored(anchored(FILES, "        const ownWords = cut ? String(srcErr).slice(0, saidAtCut) : String(srcErr);\n", "        const ownWords = String(srcErr);\n", 'the words before the cut'),
      "        const cutsOwn = cut && !srcStartFailed && !ownWords.trim();\n", "        const cutsOwn = cut && !srcStartFailed && (!String(srcErr).trim() || /Broken pipe|EPIPE|Connection reset|Cannot write/i.test(String(srcErr)));\n", 'the cure\'s English list');   // stale-pins: kept — the RED restores the cure's English list
    const rfr = await run(WORDS, 'whose-fr-words', 'fr'), rown = await run(WORDS, 'whose-own-words', 'own');
    const REFUSAL = /^a file stands at \S*\/site: a folder is not copied over it$/;
    ok(fr.code === 400 && REFUSAL.test(fr.error) && own.code === 400 && /^source read failed: tar: \.\/tree\/secret\.txt: Cannot open: Permission denied · a file stands at \S*\/site: a folder is not copied over it$/.test(own.error)
      && /^source read failed: .*Tube cassé/.test(rfr.error) && REFUSAL.test(rown.error),
      `the cut in French: «${fr.error}» (the refusal alone); its own failure: «${own.error}»; RED (the cure's English list, in a copy): «${rfr.error}» — the French broken pipe said as the source's failure; «${rown.error}» — its own failure unsaid`, { fr, own, rfr, rown });
  }
  // law (B) (主开发 r6341): A MOVE NEVER REMOVES A SOURCE ITS OWN DESTINATION STANDS IN — the stand-in's two machines are this one under two
  // names; FAKE_IDS gives each its own identity (one folder seen from two machines: shared storage)
  let oc = 0; const ordered = (env = {}) => { const m = path.join(ROOT, `c-done-${++oc}`); return sceneOf({ ...env, SSH_AFTER: m, TAR_C_DONE: m }); };
  const intoWords = (r, verb) => !!r.body && r.code === 400 && r.body.code === 'into_itself' && new RegExp(`is the folder being ${verb}, or stands inside it: nothing was ${verb}$`).test(r.body.error || '');
  const whole = (src) => read(path.join(src, 'x.txt')) === 'new x\n' && read(path.join(src, 'sub/y.txt')) === 'new y\n' && !stages(src).length;
  const kept = (r) => !/[0-9a-f]{64}|\bID\b/.test(JSON.stringify(r.body));   // no identity, no digest, in the answer
  console.log('㊳ law (B): ONE MACHINE UNDER TWO NAMES — a move with Replace onto itself, or onto a folder inside itself, refused by name before any byte (each identity salted, compared in memory; the source among the destination\'s folders); a copy the same; THIS machine to itself under a name');
  {
    const NO_B = anchored(FILES, /  \/\/ law \(B\): [^\n]*\n(?:  \/\/ [^\n]*\n)*  if \(move \|\| dir \|\| \(overwrite && stands\)\) \{ let no = null;[^\n]*\n/, '', 'law (B) asked before any byte');
    const NO_ID = anchored(FILES, '  if ((a.id === b.id) && a.di[0] && b.di.includes(a.di[0])) return words;', '', 'the same machine (or neither can say), the source in the chain');
    const a = sceneOf(), onto = await transfer(LIVE, a.s, { src: a.src, dest: a.src, move: true });
    const b = sceneOf(), inner = path.join(b.src, 'inner'); tree(inner, { 'z.txt': 'inner z\n' }); const into = await transfer(LIVE, b.s, { src: b.src, dest: inner, move: true });
    const c = sceneOf(), copy = await transfer(LIVE, c.s, { src: c.src, dest: c.src });
    const m = sceneOf(), minner = path.join(m.src, 'inner'); tree(minner, { 'z.txt': 'inner z\n' }); const mixed = await transfer(LIVE, m.s, { src: m.src, dest: minner, move: true, hosts: { srcHost: '', destHost: 'h-to' } });
    const ra = ordered(), redOnto = await transfer(load(NO_B, 'no-law-b'), ra.s, { src: ra.src, dest: ra.src, move: true });
    const rb = ordered(), rinner = path.join(rb.src, 'inner'); tree(rinner, { 'z.txt': 'inner z\n' }); const redInto = await transfer(load(NO_ID, 'no-identity'), rb.s, { src: rb.src, dest: rinner, move: true });
    // fresh read 3 (M3): a FRESH name inside the source (no Replace, nothing stands there) — asked too; (S9) a FILE onto itself said as a file
    const f = sceneOf(), fresh = path.join(f.src, 'sub', 'tree'), fresh0 = await transfer(LIVE, f.s, { src: f.src, dest: fresh, move: true, overwrite: false });
    const GATE = anchored(FILES, "  if (move || dir || (overwrite && stands)) { let no = null;", "  if (overwrite && stands) { let no = null;", 'law (B) asked of every move (the commit\'s first gate: Replace onto a standing name only)');
    const rf = ordered(), rfresh = path.join(rf.src, 'sub', 'tree'), redFresh = await transfer(load(GATE, 'gate-standing'), rf.s, { src: rf.src, dest: rfresh, move: true, overwrite: false });
    const fl = sceneOf(), one = path.join(fl.s.d, 'from', 'note.txt'); fs.writeFileSync(one, 'a note\n'); const fileSelf = await transfer(LIVE, fl.s, { src: one, dest: one, move: true });
    ok(intoWords(fresh0, 'moved') && whole(f.src) && !fs.existsSync(fresh) && !fs.existsSync(path.join(rf.src, 'x.txt')) && redFresh.code === 200
      && fileSelf.code === 400 && fileSelf.body.code === 'into_itself' && /is the file being moved: nothing was moved$/.test(String(fileSelf.body.error)) && read(one) === 'a note\n'
      && intoWords(onto, 'moved') && whole(a.src) && !(a.s.kids || []).length && intoWords(into, 'moved') && whole(b.src) && read(path.join(inner, 'z.txt')) === 'inner z\n' && !stages(inner).length
      && intoWords(copy, 'copied') && whole(c.src) && !(c.s.kids || []).length && intoWords(mixed, 'moved') && whole(m.src) && !stages(minner).length && [onto, into, copy, mixed].every(kept)
      && !fs.existsSync(path.join(ra.src, 'x.txt')) && !fs.existsSync(path.join(rb.src, 'x.txt')) && !fs.existsSync(path.join(rinner, 'z.txt')),
      `«${onto.body && onto.body.error}» — onto itself, into a folder inside it, a copy, and from THIS machine to itself under a name: nothing read, no identity in the answer; RED (law (B) cut, in a copy): the move merged the folder into itself and REMOVED it (${redOnto.code}); RED (the identity test cut): into itself, the folder and its inner folder gone (${redInto.code})`, { onto: onto.body, into: into.body, copy: copy.body, mixed: mixed.body, redOnto: redOnto.body, redInto: redInto.body });
  }
  console.log('㊴ law (B): ONE FOLDER SEEN FROM TWO MACHINES (shared storage, each machine its own identity) — a move with Replace onto it refused by the mark: an empty folder of the stage\'s form made inside the destination, seen directly inside the source, removed by its exact name');
  {
    const NO_MARK = anchored(FILES, '  if (!destIsDir && fileOf(src).name !== fileOf(destPath).name) return null;\n', '  return null;\n', 'the shared-storage mark');   // r7147: the mark for a folder and a file alike
    const IDS = { FAKE_IDS: 'h-from=1111 h-to=2222' };
    const a = sceneOf(IDS), res = await transfer(LIVE, a.s, { src: a.src, dest: a.src, move: true });
    const r = ordered(IDS), red = await transfer(load(NO_MARK, 'no-mark'), r.s, { src: r.src, dest: r.src, move: true });
    ok(intoWords(res, 'moved') && whole(a.src) && !(a.s.kids || []).length && kept(res) && !fs.existsSync(path.join(r.src, 'x.txt')),
      `«${res.body && res.body.error}», nothing read, the mark gone; RED (the mark cut, in a copy): two identities, the move merged the shared folder into itself and REMOVED it (${red.code})`, { res: res.body, red: red.body });
  }
  console.log('㊴b 主开发 r7248: a FILE moved between machines onto ITSELF (shared storage, each machine its own identity) — the file\'s mark beside it refuses; the file whole');
  {
    const NO_FILE = anchored(FILES, '  if (!destIsDir && fileOf(src).name !== fileOf(destPath).name) return null;\n', '  if (!destIsDir) return null;\n', 'the file\'s mark');   // stale-pins: kept — the RED restores the text before r7147
    const IDS = { FAKE_IDS: 'h-from=1111 h-to=2222' };
    const a = sceneOf(IDS), f = path.join(a.src, 'x.txt'), res = await transfer(LIVE, a.s, { src: f, dest: f, move: true });
    const r = sceneOf(IDS), rf = path.join(r.src, 'x.txt'), red = await transfer(load(NO_FILE, 'no-file-mark'), r.s, { src: rf, dest: rf, move: true });
    ok(res.code === 400 && res.body.code === 'into_itself' && /is the file being moved/.test(res.body.error || '') && read(f) === 'new x\n' && !stages(a.src).length && kept(res) && read(rf) !== 'new x\n',
      `«${res.body && res.body.error}», the file whole, the mark gone; RED (no mark for a file, in a copy): ${red.code} «${red.body && (red.body.error || 'success')}» — the file ${read(rf) === null ? 'GONE' : 'changed'}`, { res: res.body, red: red.body });
  }
  console.log('㊵ law (B): two different folders with EQUAL device:inode numbers on machines of different identities — NOT refused (merged, the source removed after); one that can say and one that cannot are two machines; neither can say: refused only on that match');
  {
    const at = (env) => { const sc = sceneOf({ STAT_SAME: '1', ...env }), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'kept\n' }); return { ...sc, site }; };
    const two = at({ FAKE_IDS: 'h-from=1111 h-to=2222' }), res = await transfer(LIVE, two.s, { src: two.src, dest: two.site, move: true });
    const one = at({ FAKE_IDS: 'h-from=1111' }), res1 = await transfer(LIVE, one.s, { src: one.src, dest: one.site, move: true });
    const none = at({ FAKE_IDS: 'none' }), res0 = await transfer(LIVE, none.s, { src: none.src, dest: none.site, move: true });
    const merged = (x, r) => r.code === 200 && read(path.join(x.site, 'x.txt')) === 'new x\n' && read(path.join(x.site, 'sub/y.txt')) === 'new y\n' && read(path.join(x.site, 'keep.txt')) === 'kept\n' && !fs.existsSync(x.src) && !stages(x.site).length;
    ok(merged(two, res) && merged(one, res1) && intoWords(res0, 'moved') && whole(none.src) && read(path.join(none.site, 'keep.txt')) === 'kept\n' && !stages(none.site).length,
      `two identities and one that cannot say: merged, the source removed after; the control (neither can say, the same numbers): «${res0.body && res0.body.error}»`, { res: res.body, res1: res1.body, res0: res0.body });
  }
  console.log('⑲ the page says ONE thing before the press (B-e0df round 3: every road that asks merges — round 2\'s per-road choice retired with its pure module) — en / zh / ja; the notes worded');
  {
    // restated by the B-1db4 form's follow (主开发 r6992 (c), law 9): the road's own sentence stands ALONE now, after the ONE shared half of
    // every «Overwrite?» (src/lib/upload-ask.js standsWords), and only when the pasted item is a folder
    const MERGE_W = 'A folder is merged: files with the same name are replaced; every other file in it stays.';
    const LEFT_W = 'another copy\'s unfinished stage stands in «{dest}»: {name} — not part of this copy (a copy still running, or one that stopped)', SKIP_W = 'not copied: {name} — an earlier copy\'s unfinished stage inside the copied folder', KEPT_W = 'the move kept its source «{name}»: it holds what was not copied';
    const OPS = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8'), zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const keyed = (d, w) => d.includes(`${JSON.stringify(w)}: "`);
    ok(OPS.includes(`message: standsWords([dest.split('/').pop()]) + (folder ? (/^(zh|ja)/.test(resolveLang()) ? '' : ' ') + t('${MERGE_W}') : '')`) && !OPS.includes('overwriteSays') && !fs.existsSync(path.join(REPO, 'src/lib/paste-question.js')) && OPS.includes('fsNoteText(noted[0])') && [MERGE_W, LEFT_W, SKIP_W, KEPT_W].every((w) => keyed(zh, w) && keyed(ja, w)),   // stale-pins: kept — an absence check: the retired module, its words
      'one «Overwrite?» on every road that asks — the shared half (standsWords), the merge sentence alone after it for a folder (the replace words and the choice module retired: test-same-host-merge ⑨); the toast words a note; zh and ja hold all four');
  }
} finally { unlock(ROOT); fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
