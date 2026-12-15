#!/usr/bin/env node
// test-folder-copy-reader — B-e0df's race cure (lane bl-scratch, 主开发 r6493 / r6497 / r6513): A READER STARTS ONLY ONCE ITS CONSUMER STANDS.
// ㊱ (r6340 (9): a writer that refuses before any byte never ends the hub — its folder scene re-ordered by the race cure) moved here with it.
// FAST: the files route's copy between machines (src/routes/files.js crossHostTransfer, the real function through a handle on a copy of the
// module) on stand-in machines (ssh / tar / cat / wc / stat on a sandbox PATH). ㊾ a reader that ENDS while THIS machine sets up the
// destination loses nothing (the setup held until a reader started earlier has EXITED — a fact; RED: the taken order) and a Cancel during the
// setup starts nothing; ㊿ a MOVE whose source's size could not be read is refused before any byte; THE READER LAW — every start in
// src/routes/files.js names its consumer in the same synchronous run. Split from test-folder-copy-merge (its harness, copied) at the 10 s
// fast bound: that suite read 10.2 s quiet with these legs (kit run f38002769-20261130181909-both).
// Run: node scripts/test-folder-copy-reader.mjs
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
const MC = mutantCopies('folder-copy-reader', REPO);
const ROOT = scratch('folder-copy-reader');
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
stub('tar', `if [ -n "\${TAR_C_BEGUN-}" ]; then case " $* " in *" -cf "*) : > "$TAR_C_BEGUN" ;; esac; fi; if [ -n "\${TAR_C_EXIT-}" ]; then case " $* " in *" -cf "*) ${real('tar')} "$@"; exit "$TAR_C_EXIT" ;; esac; fi; if [ -n "\${TAR_C_MODE-}" ]; then case " $* " in *" -cf "*) exec ${real('tar')} --mode="$TAR_C_MODE" "$@" ;; esac; fi; if [ -n "\${TAR_HOLD-}" ]; then case " $* " in *" -xf "*) ${real('tar')} "$@" || exit $?; : > "$TAR_HOLD.held"; i=0; while [ ! -e "$TAR_HOLD.go" ] && [ "$i" -lt 400 ]; do sleep 0.05; i=$((i+1)); done; exit 0 ;; esac; fi; exec ${real('tar')} "$@"`);
// r6399: TAR_C_EXIT=<n> (the tar stub above) — an ARCHIVE written whole, then its tar ends <n> (as GNU tar's «file changed as we read it»
// ends 1): the source ends badly AFTER a whole archive. CAT_HOLD=<mark> — a FILE's read (its cat) holds until <mark> (counted 50 ms
// turns, a ceiling never the judge): the Cancel leg's copy is in flight when the Cancel comes. CAT_SAID=<mark> (the cat stub) + SSH_AFTER=<mark> (the
// ssh stub): the other machine's command starts only once the source's read has begun — ㊱'s writer refuses with the reader's bytes
// already on their way. SSH_LINGER=1 (the ssh stub): when the command ends the channel's input closes and the client lingers 0.5 s before it
// exits — the hub's next write meets the closed pipe (EPIPE) while the child still lives (Node destroys a child's stdin at its exit, which
// cancels a pending write with no EPIPE: without the linger the RED's EPIPE came only by timing)
stub('cat', `if [ -n "\${CAT_SAID-}" ]; then : > "$CAT_SAID"; fi; if [ -n "\${CAT_HOLD-}" ]; then i=0; while [ ! -e "$CAT_HOLD" ] && [ "$i" -lt 400 ]; do sleep 0.05; i=$((i+1)); done; fi; if [ -n "\${CAT_SHORT-}" ]; then case "$1" in */from/*) [ -z "\${CAT_READ-}" ] || : > "$CAT_READ" ;; esac; exec ${real('head')} -c 3 "$@"; fi; exec ${real('cat')} "$@"`);
// WC_FAIL: the size of a file cannot be read there (主开发 r6493 (2)); CAT_SHORT above: the file read short, its reader ending cleanly
stub('wc', `if [ -n "\${WC_FAIL-}" ]; then echo 'wc: made up: Input/output error' >&2; exit 1; fi; exec ${real('wc')} "$@"`);
// STAT_FAIL: a file's size not read by its file system's reply either (主开发 r6513 (a): stat first, wc the fallback)
stub('stat', `if [ -n "\${STAT_FAIL-}" ]; then echo 'stat: made up' >&2; exit 1; fi; exec ${real('stat')} "$@"`);
const ZSH = real('zsh'), GNU_TAR = /GNU tar/.test(cp.spawnSync(real('tar') || 'tar', ['--version'], { encoding: 'utf8' }).stdout || '');
const ROOTED = typeof process.getuid === 'function' && process.getuid() === 0;   // root writes any folder: the permission legs have no meaning there
let seq = 0;
const scene = (env = {}) => { const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(d, { recursive: true }); const log = path.join(d, 'log'); fs.writeFileSync(log, '');
  return { d, e: { ...process.env, PATH: `${BIN}:${process.env.PATH}`, LOG: log, UNAME: 'Linux', HOME: d, ...env }, log: () => fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split(d).join('D').replace(/\.vs-partial-[0-9a-zA-Z]+/g, '.vs-partial-S')) }; };
const FILES_REL = 'src/routes/files.js', FILES = fs.readFileSync(path.join(REPO, FILES_REL), 'utf8');
const load = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__crossHostTransfer = crossHostTransfer;   // the suite\'s own handle (this copy only)\n', tag)).__crossHostTransfer;
const LIVE = load(FILES, 'live');
const mod = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__fms = folderMergeScript; module.exports.__ST = SYNC_TREE;   // the suite\'s own handles (this copy only)\n', tag));
// an error no listener heard (an EPIPE on a writer's stdin): caught here for the leg alone, the process's own listeners put back after
const uncaught = async (fn, tail = 2) => { const seen = [], keep = process.listeners('uncaughtException'); process.removeAllListeners('uncaughtException'); const h = (e) => seen.push(String((e && e.code) || (e && e.message) || e)); process.on('uncaughtException', h); try { await fn(); for (let i = 0; i < tail; i++) await turn(); } finally { process.removeListener('uncaughtException', h); for (const l of keep) process.on('uncaughtException', l); } return seen; };   // a late EPIPE (a write already queued) still heard here, never by the process
const BIG = Buffer.alloc(2 * 1024 * 1024, 120);   // over a pipe's buffer: a writer that refused at once meets it as EPIPE
const RFS = require(path.join(REPO, 'src/remote-fs.js')).RemoteFs;
const PROBE = /^(?:sh -c 'if \[ -e |\[ -e )/;   // the probe's own text (standsAt's, the release's): PROBE_FAIL fails it as a machine out of reach
// B-e0df round 3 (r6340 law (A)): THIS machine's landing is the worker's merge — the real src/safe-fs-worker.js (a copy), its pool a direct
// call (as test-folder-copy-merge has it)
const SFW_REL = 'src/safe-fs-worker.js', SFW = fs.readFileSync(path.join(REPO, SFW_REL), 'utf8');
const W_LIVE = require(MC.write(SFW_REL, SFW, 'w-live', { same: true })), pool = (W) => ({ call: async (op, x) => W.runOp(op, x).result });   // the live copy: unpatched, said
const transfer = async (cht, s, { src, dest, overwrite = true, move = false, local = false, hosts = null, op = null, penv = {}, W = W_LIVE, P = null }) => {
  const run = (h, cmd) => (s.e.PROBE_FAIL && PROBE.test(cmd) ? Promise.reject(new Error('ssh: connect to host made-up-host port 22: Connection refused'))
    : new Promise((resolve, reject) => cp.execFile('sh', ['-c', cmd], { env: s.e, encoding: 'utf8' }, (e, out) => (e ? reject(e) : resolve(out)))));
  const inst = { info: async (h, p) => ({ isDirectory: fs.statSync(p).isDirectory() }), _run: run, _spawn: (h, cmd) => { const c = cp.spawn('sh', ['-c', cmd], { env: s.e }); (s.kids = s.kids || []).push(c); return c; },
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
const modeOf = (p) => (fs.existsSync(p) ? fs.statSync(p).mode & 0o7777 : -1);
const unlock = (d) => { let st = null; try { st = fs.lstatSync(d); } catch { return; } if (!st.isDirectory()) return; try { fs.chmodSync(d, 0o755); } catch { } for (const n of fs.readdirSync(d)) unlock(path.join(d, n)); };
const turn = () => new Promise((r) => setTimeout(r, 25));
// the signal leg: the copy started, its extract HELD (the mark said), then the page's Cancel (the op's own cancel), then the hold let go
const held = async (start, H) => { const pending = start(); let i = 0; while (!fs.existsSync(H + '.held') && i < 1200) { await turn(); i++; } return { pending, held: fs.existsSync(H + '.held') }; };   // 30 s: a ceiling for a loaded machine, never the judge
const sceneOf = (env = {}) => { const s = scene(env), src = path.join(s.d, 'from', 'tree'), P = path.join(s.d, 'into'); tree(src, { 'x.txt': 'new x\n', 'sub/y.txt': 'new y\n' }); fs.mkdirSync(P, { recursive: true }); return { s, src, P }; };
try {
  console.log('㊱ r6340 (9): a writer that refuses before any byte (exit 3) never ends the hub — its EPIPE heard (the folder road and the file road)');
  {
    const run = async (text, tag, file) => {
      const m = path.join(ROOT, `said-${tag}`), sc = sceneOf(file ? { CAT_SAID: m, SSH_AFTER: m, SSH_LINGER: '1' } : { TAR_C_BEGUN: m, SSH_AFTER: m, SSH_LINGER: '1' }), site = path.join(sc.P, 'site');   // the file road: the writer starts after the read began (its EPIPE never by timing)
      let src = sc.src; if (file) { src = path.join(sc.s.d, 'from', 'big.bin'); fs.writeFileSync(src, BIG); fs.mkdirSync(site); } else { fs.writeFileSync(path.join(sc.src, 'big.bin'), BIG); fs.writeFileSync(site, 'a file the person keeps\n'); }
      let res = null; const seen = await uncaught(async () => { res = await transfer(load(text, tag), sc.s, { src, dest: site }); }, text === FILES ? 2 : 40);   // a RED's EPIPE may come late: heard here
      return { res, seen };
    };
    const folder = await run(FILES, 'epipe-folder', false), file = await run(FILES, 'epipe-file', true);
    const DEAF_F = anchored(FILES, "      destChild.stdin.on('error', () => { });   // B-e0df (S-2): an early refusal's EPIPE heard; its close answers\n", '', 'the folder road\'s writer heard');
    const DEAF_W = anchored(FILES, "      w.stdin.on('error', () => { });   // B-e0df (S-2): a writer that refused before any byte (exit 3) — its EPIPE heard here, its close answers\n", '', 'the file road\'s writer heard');
    const rf = await run(DEAF_F, 'epipe-folder-deaf', false), rw = await run(DEAF_W, 'epipe-file-deaf', true);
    // r6399 M1: the hub closed the source's pipe itself (the other machine refused before reading): the refusal's own sentence ALONE
    const OWN = /^a file stands at \S*\/site: a folder is not copied over it$/;
    const SAYS_CUT = anchored(FILES, "sc !== 0 && !cutsOwn ? 'source read failed: '", "sc !== 0 ? 'source read failed: '", 'the hub\'s own cut never said as the source\'s failure');
    const rc = await run(SAYS_CUT, 'epipe-folder-cut-said', false);
    ok(folder.res.code === 400 && !folder.seen.length && file.res.code === 400 && !file.seen.length && rf.seen.includes('EPIPE') && rw.seen.includes('EPIPE') && OWN.test(folder.res.body.error || '') && rc.res.code === 400 && /^source read failed: /.test(rc.res.body.error || ''),
      `both refused by name («${folder.res.body.error}»: the refusal alone), nothing unheard; RED (each listener cut, in a copy): an EPIPE no listener heard (${rf.seen.join(',')} / ${rw.seen.join(',')}) — the hub's process ends on it; RED (the cut said, the follow's line): «${rc.res.body && rc.res.body.error}»`, { folder: folder.res.body, file: file.res.body, cutSaid: rc.res.body });
  }
  // B-e0df cure (主开发 r6493): THE READER LAW — a reader starts only in the synchronous run that gives it its consumer; a move needs its
  // source's size. The REDs restore the taken order (1405ba0ca) in a copy
  const READ_RED_FOLDER = anchored(anchored(FILES, "    let srcChild = null, srcStartFailed = null, srcClosed = false, srcEnd = null;\n", "    let srcChild;\n    if (srcHost) srcChild = inst._spawn(srcHost, RC.remoteCommand(`${dec('d', 1)}; ${atHome('d')}; ${rel('d')}; ${dec('b', 2)}; cd \"$d\" && tar -cf - \"./$b\"`, [srcParent, base]));\n    else { const sp = safePath(src); srcChild = spawn('tar', ['-cf', '-', './' + path.basename(sp)], { cwd: path.dirname(sp) }); }\n    let srcStartFailed = null;\n    srcChild.on('error', (e) => { srcStartFailed = e; });\n    let srcClosed = false;\n    const srcEnd = new Promise((resolve) => srcChild.on('close', (code) => { srcClosed = true; resolve(code); }));\n", 'the folder reader declared before the setup'),
    /      \/\/ S-12: the folder named as `\.\/<name>`[^\n]*\n      if \(srcHost\) srcChild = inst\._spawn[^\n]*\n      else \{ const sp = safePath\(src\); srcChild = spawn\('tar'[^\n]*\n      srcChild\.on\('error'[^\n]*\n      srcEnd = new Promise[^\n]*\n/, '', 'the folder reader started with its consumer');   // stale-pins: kept — the RED restores the taken order
  const READ_RED_FILE = anchored(anchored(FILES, /  \/\/ 主开发 r6493 \(3\), THE READER LAW: THIS machine's checks[^\n]*\n(?:  \/\/[^\n]*\n)*  let dPath = null;\n  if \(!destHost\) \{\n[\s\S]*?\n  \}\n(?=  \/\/ a Cancel asked while the road)/, '', 'this machine\'s checks before the file reader'),
    "    } else {\n      // Staged write (#22): stream into .vs-partial", "    } else {\n      const dPath = safePath(destPath);\n      { let dst = null; try { dst = await fs.promises.lstat(dPath); } catch { dst = null; } if (dst && dst.isDirectory()) throw new Error(`a folder stands at ${destPath}: a file is not copied over it`); }\n      await fs.promises.mkdir(path.dirname(dPath), { recursive: true });\n      // Staged write (#22): stream into .vs-partial", 'the checks after the file reader');   // stale-pins: kept — the RED restores the taken order
  console.log('㊾ B-e0df cure (主开发 r6493 (3)(5)): a reader that ENDS while THIS machine sets up the destination loses nothing — it starts only in the run that gives it its consumer (a folder; a file from another machine with its progress row)');
  {
    // THE HOLD (a fact, never a timer): THIS machine's setup — its mkdir of the destination's parent — waits until every reader this copy
    // has started has EXITED and the tick after its exit has run (Node resumes an untouched output then); a reader not started yet is not
    // waited for. The readers: this machine's `tar -cf`, the stand-in machine's `tar -cf` / `cat` (its sh). 60 s: a ceiling, never the judge
    const reads = (c, a) => (c === 'tar' && Array.isArray(a) && a[0] === '-cf') || (c === 'sh' && Array.isArray(a) && /(^|&& |; )(tar -cf|cat) /.test(String(a[1] || '')));
    const run = async (cht, tag, file, from = false) => {
      const sc = sceneOf(), readers = [], held = [], spawn0 = cp.spawn, mk0 = fs.promises.mkdir, mt0 = fs.promises.mkdtemp;
      cp.spawn = function (c, a, ...o) { const k = spawn0.call(this, c, a, ...o); if (reads(c, a)) readers.push(new Promise((r) => k.once('exit', () => setImmediate(r)))); return k; };
      const hold = async () => { held.push(readers.length); let t = null; if (readers.length) await Promise.race([Promise.all(readers), new Promise((_, no) => { t = setTimeout(() => no(new Error(`㊾ ${tag}: a reader never exited within 60 s`)), 60000); })]).finally(() => clearTimeout(t)); };
      fs.promises.mkdir = async function (...x) { if (String(x[0]) === sc.P) await hold(); return mk0.apply(this, x); };   // the setup's first step
      fs.promises.mkdtemp = async function (...x) { if (String(x[0]).startsWith(sc.P + path.sep)) await hold(); return mt0.apply(this, x); };   // and its last (the stage)
      try {
        if (file) {
          const src = path.join(sc.s.d, 'from', 'small.txt'), dest = path.join(sc.P, 'small.txt'); fs.writeFileSync(src, 'a small file\n');
          const res = await transfer(cht, sc.s, { src, dest, overwrite: false, hosts: { srcHost: 'h-from', destHost: '' }, op: { done: 0, total: 0, status: 'running' } });
          return { code: res.code, error: (res.body && res.body.error) || '', landed: [read(dest)], held };
        }
        const site = path.join(sc.P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
        const res = await transfer(cht, sc.s, from ? { src: sc.src, dest: site, hosts: { srcHost: 'h-from', destHost: '' } } : { src: sc.src, dest: site, local: true });
        return { code: res.code, error: (res.body && res.body.error) || '', landed: ['x.txt', 'sub/y.txt', 'keep.txt'].map((n) => read(path.join(site, n))), held };
      } finally { cp.spawn = spawn0; fs.promises.mkdir = mk0; fs.promises.mkdtemp = mt0; }
    };
    const folder = await run(LIVE, 'reader-folder', false), file = await run(LIVE, 'reader-file', true), there = await run(LIVE, 'reader-folder-there', false, true);
    const rFolder = await run(load(READ_RED_FOLDER, 'reader-folder-red'), 'reader-folder-red', false), rFile = await run(load(READ_RED_FILE, 'reader-file-red'), 'reader-file-red', true), rThere = await run(load(READ_RED_FOLDER, 'reader-folder-there-red'), 'reader-folder-there-red', false, true);
    ok(folder.code === 200 && JSON.stringify(folder.landed) === JSON.stringify(['new x\n', 'new y\n', 'k\n']) && folder.held.length === 2 && folder.held.every((n) => n === 0)
      && file.code === 200 && file.landed[0] === 'a small file\n' && JSON.stringify(file.held) === '[0]'
      && rFolder.code === 400 && /^extract failed: /.test(rFolder.error) && rFolder.landed[0] === 'old x\n' && rFolder.landed[1] === null && rFolder.held.length === 2 && rFolder.held.every((n) => n === 1)
      && rFile.code === 400 && /^transfer truncated/.test(rFile.error) && rFile.landed[0] === null && JSON.stringify(rFile.held) === '[1]'
      && there.code === 200 && JSON.stringify(there.landed) === JSON.stringify(['new x\n', 'new y\n', 'k\n']) && there.held.every((n) => n === 0) && rThere.code === 400 && /^extract failed: /.test(rThere.error) && rThere.landed[1] === null && rThere.held.includes(1),
      `a folder and a file landed whole, no reader started when THIS machine set up the destination (readers then: ${JSON.stringify(folder.held)} / ${JSON.stringify(file.held)}); RED (the taken order, in a copy: the reader started first, the setup held until it EXITED): the folder «${rFolder.error}», the file «${rFile.error}», a folder from another machine «${rThere.error}» — nothing landed`, { folder, file, there, rFolder, rFile, rThere });
    // the page's Cancel pressed while THIS machine sets up the destination (the DELETE route's own three steps, at its mkdir): the road ends
    // cancelled with nothing started and the source kept (a move) — RED: the two checks cut, in a copy (the move runs whole, the source GONE)
    const cancelled = async (cht, tag) => {
      const sc = sceneOf(), started = [], spawn0 = cp.spawn, mk0 = fs.promises.mkdir, op = { done: 0, total: 0, status: 'running' };
      cp.spawn = function (c, a, ...o) { const k = spawn0.call(this, c, a, ...o); if (reads(c, a)) started.push(c); return k; };
      fs.promises.mkdir = async function (...x) { if (String(x[0]) === sc.P) { op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; try { if (op.cancel) op.cancel(); } catch { } } return mk0.apply(this, x); };
      try {
        const site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
        const res = await transfer(cht, sc.s, { src: sc.src, dest: site, local: true, move: true, op });
        return { code: res.code, body: res.body, started: started.length, src: read(path.join(sc.src, 'x.txt')), landed: read(path.join(site, 'x.txt')), stages: stages(site).length };
      } finally { cp.spawn = spawn0; fs.promises.mkdir = mk0; }
    };
    const NO_CANCEL = anchored(anchored(FILES, /      if \(op && op\.cancelAsked\) throw new Error\('cancelled before anything was sent'\);   \/\/ a Cancel asked during the road's first checks[^\n]*\n/, '', 'the Cancel heard at the road\'s start'),
      /      if \(op && op\.cancelAsked\) throw new Error\('cancelled before anything was sent'\);   \/\/ a Cancel asked while THIS machine set up[^\n]*\n/, '', 'the Cancel heard after the setup');   // stale-pins: kept — the RED cuts the checks
    const cx = await cancelled(LIVE, 'cancel-setup'), rcx = await cancelled(load(NO_CANCEL, 'cancel-setup-deaf'), 'cancel-setup-deaf');
    ok(cx.code === 400 && cx.body && cx.body.cancelled === true && cx.started === 0 && cx.src === 'new x\n' && cx.landed === null && !cx.stages && rcx.started === 1 && rcx.src === 'new x\n',
      `a Cancel pressed while THIS machine set up the destination: «${cx.body && cx.body.error}», no reader started, the source stands, no stage left; RED (the checks cut, in a copy): a reader started and the archive was sent though the Cancel was asked («${rcx.body && rcx.body.error}»; THIS machine's merge then heard it — on another machine the merge would have run)`, { cx, rcx });
  }
  console.log('㊿ B-e0df cure (主开发 r6493 (2)): a MOVE of a file whose size could not be read is refused before any byte — its source stands; a move removes its source only when the bytes that landed are known whole');
  {
    const REFUSE = "  if (move && srcSize == null) return refuse('move_size_unknown', `the size of ${src} could not be read${probeSaid ? ` (${probeSaid})` : ''}: without it a move cannot know the copy whole — nothing was moved`, { why: probeSaid });\n";   // r6632 (5): the refusal with its code
    // WC_FAIL: the size not read there; CAT_SHORT: the file read short and its reader ending cleanly (the release's #22: a link that died)
    const run = async (cht, tag) => {
      const m = path.join(ROOT, `read-${tag}`), sc = sceneOf({ WC_FAIL: '1', STAT_FAIL: '1', CAT_SHORT: '1', CAT_READ: m }), src = path.join(sc.s.d, 'from', 'kept.txt'), dest = path.join(sc.P, 'kept.txt'); fs.writeFileSync(src, 'a file the person keeps\n');
      const res = await transfer(cht, sc.s, { src, dest, overwrite: false, move: true, hosts: { srcHost: 'h-from', destHost: '' } });
      return { code: res.code, error: (res.body && res.body.error) || '', src: read(src), dest: read(dest), read: fs.existsSync(m) };
    };
    const live = await run(LIVE, 'size-unread'), red = await run(load(anchored(FILES, REFUSE, '', 'a move refused when no size can be read'), 'size-unread-red'), 'size-unread-red');
    const cs = sceneOf({ WC_FAIL: '1', STAT_FAIL: '1' }), csrc = path.join(cs.s.d, 'from', 'copied.txt'), cdest = path.join(cs.P, 'copied.txt'); fs.writeFileSync(csrc, 'a file copied whole\n');
    const copy = await transfer(LIVE, cs.s, { src: csrc, dest: cdest, overwrite: false, hosts: { srcHost: 'h-from', destHost: '' } });   // a COPY with no size: its reader's own end judges
    ok(live.code === 400 && /^the size of \S+ could not be read \(.*wc: made up: Input\/output error\): without it a move cannot know the copy whole — nothing was moved$/.test(live.error) && live.src === 'a file the person keeps\n' && live.dest === null && !live.read
      && red.code === 200 && red.src === null && red.dest === 'a f' && red.read && copy.code === 200 && read(cdest) === 'a file copied whole\n' && read(csrc) === 'a file copied whole\n',
      `refused («${live.error}»): nothing read, the source stands, nothing at the destination; a COPY with no size lands whole (its reader's own end judges); RED (the refusal cut, in a copy): the move answered done with «${red.dest}» at the destination and its source GONE`, { live, red });
  }
  console.log('THE READER LAW (主开发 r6493 (3)): in src/routes/files.js every start of a process whose output is read (and the file reader) gets its consumer in the same synchronous run — no await, no turn of the loop between; a new start names its consumer here');
  {
    // each start by its own text (found once); its consumer: the LAST listener of its output that must see every byte or word; `skip`: the
    // other road's block (never run after this start); `executor`: the consumer stands in an awaited Promise's executor (it runs at once);
    // `none`: an output never read; `callback`: execFile with its callback in its own call — Node reads its output from the start (a consumer
    // moved into a LATER callback — an .on(…) handler, a microtask — is not read by this census: said in the line)
    const ROAD_HERE = ["      } else {\n        const dp = safePath(destPath), dParent = path.dirname(dp);", "\n      }\n      // 主开发 r6493 (3), THE READER LAW: a process whose output is read"];   // a folder to THIS machine: its block, to its closing brace
    const ROAD_THERE = ['    if (destHost) {\n      const h = inst._host(destHost);', '\n    } else {\n'];   // a file to another machine: its block
    const FILE_READ = [{ road: 'to another machine', text: 'reader.pipe(w.stdin);' }, { road: 'to this machine', text: 'reader.pipe(w);', skip: ROAD_THERE, executor: true }];
    const SRC_READ = [{ text: "srcChild.on('close'" }, { text: 'srcChild.stdout.pipe(destChild.stdin);' }, { text: "srcChild.stderr?.on('data'" }];   // its end, its bytes, its words
    const BUFFERED = (what, start) => ({ what, start, callback: true });   // execFile with its callback in its own call: Node reads its output from the start
    const STARTS = [
      { what: 'the clipboard helper', start: "const cp = spawn('bash', ['-c', `cat \"${tmpPath}\" | xclip", none: "stdio: 'ignore'" },
      BUFFERED('a file search', "execFile('find', args, { timeout: 3000, maxBuffer: 256 * 1024 }, (err, stdout) => {"),
      BUFFERED('an archive made', "execFile(cmd, args, { cwd: parent, timeout: 10 * 60 * 1000, maxBuffer: 8 * 1024 * 1024 }, async (err, out, stderr) => {"),   // r11815: its output read too (the archiver's words)
      BUFFERED('a zip archive listed', "execFile('unzip', ['-l', '-qq', fp], opts, (err, out) => {"),
      BUFFERED('a tar archive listed', "execFile('tar', ['-tvf', fp], opts, (err, out) => {"),
      { what: 'an archive entry read', start: "const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'ignore'] });", consumers: [{ text: 'child.stdout.pipe(outStream);' }] },
      { what: 'an archive extracted', start: "const child = spawn(type === 'zip' ? 'unzip' : 'tar', args);", consumers: [{ text: "child.stderr.on('data'" }] },
      { what: 'an archive listed', start: "const lister = spawn(type === 'zip' ? 'unzip' : 'tar'", consumers: [{ text: "lister.stdout.on('data'" }] },
      BUFFERED('an archive extracted at once', "execFile(cmd, args, { timeout: 10 * 60 * 1000, maxBuffer: 8 * 1024 * 1024 }, (err, _o, stderr) => {"),
      { what: 'a folder merged on another machine', start: "destChild = spawn(" + "'ssh', [...inst.hosts.sshArgs(h), '--', RC.remoteCommand(`${dec('xB', 1)};", consumers: [{ text: "destChild.stdout?.on('data'", skip: ROAD_HERE }] },
      { what: 'a folder extracted on another machine', start: "destChild = spawn(" + "'ssh', [...inst.hosts.sshArgs(h), '--', RC.remoteCommand(`${dec('g', 1)};", consumers: [{ text: "destChild.stderr?.on('data'", skip: ROAD_HERE }] },
      { what: 'a folder extracted on THIS machine', start: "if (!destHost) destChild = spawn('tar', ['-xf', '-', '-C', stageLocal]);", consumers: [{ text: "destChild.stderr?.on('data'" }] },
      { what: 'a folder read on another machine', start: "srcChild = inst._spawn(srcHost, RC.remoteCommand(`${dec('d', 1)}; ${atHome('d')}; ${rel('d')}; ${dec('b', 2)}; cd \"$d\" && tar -cf -", consumers: SRC_READ },
      { what: 'a folder read on THIS machine', start: "srcChild = spawn('tar', ['-cf', '-', './' + path.basename(sp)]", consumers: SRC_READ },
      { what: 'a file read on another machine', start: "const rc = inst._spawn(srcHost, RC.remoteCommand(`${dec('f', 1)}; ${atHome('f')}; ${rel('f')}; cat \"$f\"`, [src]));", consumers: [{ text: "rc.stderr?.on('data'" }, { text: "rc.on('close'" }, ...FILE_READ] },
      { what: 'a file read on THIS machine', start: 'reader = fs.createReadStream(safePath(src));', consumers: FILE_READ },
      { what: 'a file written on another machine', start: "const w = spawn(" + "'ssh', [...inst.hosts.sshArgs(h), '--',", consumers: [{ text: "w.stderr?.on('data'" }] },
      { what: 'a folder zipped for a download', start: "const child = spawn('zip', ['-r', '-y', '-nw', '-', `./${base}`]", consumers: [{ text: 'child.stdout.pipe(res, { end: false });' }] },
      { what: 'a folder merged on one ssh machine', start: "child = R.fs._spawn(R.host, RC.remoteCommand(script, [", consumers: [{ text: "child.stderr.on('data'" }] },   // B-e0df round 3: the same-host merge's one start
      { what: 'a file or folder copied on one ssh machine, staged', start: "try { child = R.fs._spawn(R.host, RC.remoteCommand(stagedCopyLine(built), stagedCopyArgs(built))); }", consumers: [{ text: "child.stdout.on('data'" }, { text: "child.stderr.on('data'" }] },   // row B-420a: the far copy's one start (sameHostStagedCopy)
      BUFFERED('a folder\'s size', "execFile('du', ['-sb', fp], { timeout: 15000, maxBuffer: 1024 * 1024 }, (err, o) => {"),
    ];
    const TURN = /\bawait\b|\.then\(|\.finally\(|\bsetImmediate\(|\bsetTimeout\(|\bnextTick\(|\bqueueMicrotask\(|\byield\b/;
    const SITE = /(?<![\w$.])(?:(?:cp|child_process|childProcess)\.)?(?:spawn|execFile|exec|fork)\(|\._spawn\(|\bcreateReadStream\(/g;   // the module's starts, bare or dotted; a remote _spawn; a file reader
    const comment = (l) => /^\s*(\/\/|\*|\/\*)/.test(l);
    const codeOf = (l) => l.replace(/\s\/\/ .*$/, '');
    const bare = (t) => t.split('\n').map((l) => (comment(l) ? '' : codeOf(l))).join('\n');   // the code without its comments
    // a text's first place in the CODE at or after `from` — never in a comment line, never in a line's trailing comment
    const codeAt = (src, text, from) => { for (let i = src.indexOf(text, from); i >= 0; i = src.indexOf(text, i + 1)) { const ls = src.lastIndexOf('\n', i) + 1, le = src.indexOf('\n', i), line = src.slice(ls, le < 0 ? undefined : le); if (!comment(line) && i - ls < codeOf(line).length) return i; } return -1; };
    const census = (src) => {
      const bad = [], unnamed = [];
      const rows = STARTS.map((r) => ({ ...r, at: codeAt(src, r.start, 0), n: src.split(r.start).length - 1 }));
      for (const r of rows) if (r.n !== 1) bad.push(`${r.what}: its start found ${r.n} times`);
      let off = 0;
      for (const l of src.split('\n')) {
        if (!comment(l)) for (const m of codeOf(l).matchAll(SITE)) { const at = off + m.index; if (!rows.some((r) => r.n === 1 && at >= r.at && at < r.at + r.start.length)) unnamed.push(`line ${src.slice(0, at).split('\n').length}: ${l.trim().slice(0, 90)}`); }
        off += l.length + 1;
      }
      for (const r of rows.filter((x) => x.n === 1 && !x.callback)) {
        const from = r.at + r.start.length;
        if (r.none) { const end = src.indexOf('});', from); if (end < 0 || !src.slice(from, end).includes(r.none)) bad.push(`${r.what}: its output is read and no consumer is named`); continue; }
        for (const c of r.consumers) {
          const to = codeAt(src, c.text, from);
          if (to < 0) { bad.push(`${r.what}: its consumer «${c.text}» not found after its start`); continue; }
          let seg = src.slice(from, to);
          if (c.skip) { const a = seg.indexOf(c.skip[0]), b = a < 0 ? -1 : seg.indexOf(c.skip[1], a + c.skip[0].length); if (a < 0 || b < 0) { bad.push(`${r.what}${c.road ? ` (${c.road})` : ''}: the other road it skips not found`); continue; } seg = seg.slice(0, a) + seg.slice(b); }
          if (c.executor) seg = seg.replace(/await new Promise\(\(resolve, reject\) => \{[^\n]*$/, '');
          const hit = bare(seg).match(TURN);
          if (hit) bad.push(`${r.what}${c.road ? ` (${c.road})` : ''}: «${hit[0]}» between its start and its consumer`);
        }
      }
      return { bad, unnamed };
    };
    const live = census(FILES), rFolder = census(READ_RED_FOLDER), rFile = census(READ_RED_FILE);
    const rNew = census(anchored(FILES, '  // reader stream\n', "  const stray = spawn('true', []);   // a start no row names\n  // reader stream\n", 'a new start'));
    const named = (r, w) => r.bad.some((b) => b.startsWith(w));
    ok(!live.bad.length && !live.unnamed.length
      && named(rFolder, 'a folder read on another machine:') && named(rFolder, 'a folder read on THIS machine:')
      && named(rFile, 'a file read on another machine (to this machine):') && named(rFile, 'a file read on THIS machine (to this machine):')
      && rNew.unnamed.length === 1 && !rNew.bad.length,
      `${STARTS.length} starts, each with its consumer in the same run; RED (the taken order, in a copy): ${rFolder.bad.concat(rFile.bad).join(' · ')}; RED (a start no row names): ${rNew.unnamed.join(' · ')}`, { live, rFolder, rFile, rNew });
  }
} finally { unlock(ROOT); fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
