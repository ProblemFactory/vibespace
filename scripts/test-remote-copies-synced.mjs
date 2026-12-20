#!/usr/bin/env node
// test-remote-copies-synced — B-bcb8 slice 1 (lane bl-scratch, 主开发 r5680; unit C of 主开发 r1366): A PERSON'S COPY ON ANOTHER
// MACHINE IS ON THAT MACHINE'S DISK BEFORE IT TAKES ITS NAME. FAST: the files route's copy to another machine
// (src/routes/files.js crossHostTransfer: a file, a staged folder, a folder over one that stands) and a design's user.json written
// there (src/server/design-engine.js remoteUserWriteScript) — each REAL remote command run under sh through a stand-in `ssh` on a
// sandbox PATH, with stand-in sync / mv / uname that log every call. Each witness is the logged order: the bytes synced on THAT
// machine (sync_file: `sync -d -- <file>`; a tree: sync_tree, `sync -f -- <tree>`), then the name. A failed sync is a failed copy
// (the old file kept, no partial left). THE PROBE IS LINUX's ONLY: a BSD sync ignores every argument (`sync --help` there IS a sync of
// the whole machine), so where uname is not Linux no sync is asked at all, said. REDS: the release's commands in copies (moved with no
// sync), and the shipped helper without its guard (a whole-machine sync on a BSD stand-in).
// Run: node scripts/test-remote-copies-synced.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { Readable } from 'node:stream';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { builtParts } from './lib/built-command.mjs';   // B-3972 (ii-b): a far command read DECODED, through the one helper
// B-1db4's last round (主开发 r6726 2, law 9): the transfer's hub half asks the file pool by lstat (`standing`) — never a synchronous
// test on the hub's loop; this suite's requests carry a pool that answers that one question (any other op is refused loudly)
const STANDING_POOL = { call: async (op, x) => { if (op !== 'standing') throw new Error(`the suite: an unexpected pool op ${op}`); return { stands: ((x && x.paths) || []).map((q) => { try { fs.lstatSync(q); return true; } catch { return false; } }) }; } };

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
// 主开发 r14369 (a fast row under ten seconds): each leg's own time, said in ONE «NOTE legs» line at the end (the gate's TAILS keep it)
const LEGS = [], legLog = (s) => { LEGS.push([s[0], Date.now()]); console.log(s); };
const IS = require(path.join(REPO, 'src/install-slot.js')), DE = require(path.join(REPO, 'src/server/design-engine.js'));
const AS = require(path.join(REPO, 'src/app-system.js'));
const MC = mutantCopies('remote-copies-synced', REPO);
const ROOT = scratch('remote-copies-synced');
const real = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();

// the sandbox PATH: stand-ins first, the machine's own tools after
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const stub = (name, body) => { fs.writeFileSync(path.join(BIN, name), `#!/bin/sh\n${body}\n`); fs.chmodSync(path.join(BIN, name), 0o755); };
// a BSD stand-in (SYNC_BSD): every call, --help too, is a sync of the whole machine — logged as such. A failed sync's line names its
// operands and ends «: <errno words>», the shape of each real sync's line (quoted at src/install-slot.js SYNC_FILE): a path that holds
// an errno's words is a real case (the lane's fresh read, M1)
// 主开发 r6632 (1), the far write: SYNC_HANG — a sync there that never returns (a hung mount): the stand-in marks the fact at that path, then waits
stub('sync', 'if [ -n "$SYNC_HANG" ]; then : > "$SYNC_HANG"; exec sleep 3 </dev/null >/dev/null 2>&1; fi; if [ -n "$SYNC_BSD" ]; then echo "WHOLE-MACHINE sync $*" >> "$LOG"; exit 0; fi; if [ "$1" = --help ]; then echo "  -d, --data             sync only file data, no unneeded metadata"; echo "  -f, --file-system      sync the file systems that contain the files"; exit 0; fi; echo "sync $*" >> "$LOG"; if [ -n "$SYNC_FAIL_ON" ]; then case "$*" in *"$SYNC_FAIL_ON"*) echo "sync: error syncing \'$*\': Input/output error" >&2; exit 1 ;; esac; fi; if [ -n "$SYNC_NOTDONE_AS" ]; then echo "sync: error syncing \'$*\': $SYNC_NOTDONE_AS" >&2; exit 1; fi; exit 0');   // SYNC_NOTDONE_AS: a sync not done, in a named libc's words
stub('uname', `if [ -n "$UNAME" ]; then echo "$UNAME"; else exec ${real('uname')} "$@"; fi`);
stub('mv', `echo "mv $*" >> "$LOG"; exec ${real('mv')} "$@"`);
// 主开发 r5816: a stat that names ONE folder a mount point (MOUNTED: its device another than its parent's), else the machine's own;
// 主开发 r6632 (4): STAT_C_FAIL — a stat whose `-c` form fails (the `-f` form the machine's own); STAT_ZERO — a file system that states
// 0 for a file that has bytes (/proc's kind: its system writes it as it is read)
stub('stat', `if [ -n "\${STAT_FAIL-}" ]; then echo 'stat: made up' >&2; exit 1; fi; if [ -n "\${STAT_C_FAIL-}" ]; then case " $* " in *" -c "*) echo 'stat: made up' >&2; exit 1 ;; esac; fi; if [ -n "\${STAT_ZERO-}" ] && [ "$2" = -c ] && [ "$3" = %s ]; then echo 0; exit 0; fi; if [ -n "$MOUNTED" ] && [ "$1" = -L ] && [ "$2" = -c ] && [ "$3" = %d ] && [ "$5" = "$MOUNTED" ]; then echo 4242; else exec ${real('stat')} "$@"; fi`);
// …and a tar that speaks first (TAR_NOISE: 250 characters of warnings before it extracts), so the failing step's own words come LAST
stub('tar', `if [ -n "$TAR_NOISE" ]; then i=0; while [ $i -lt 5 ]; do echo "tar: a warning of the stand-in, fifty characters long" >&2; i=$((i+1)); done; fi; exec ${real('tar')} "$@"`);
// the other machine: ssh's options up to «--», then the remote command run by a POSIX shell here (its text logged)
stub('ssh', 'while [ $# -gt 0 ] && [ "$1" != -- ]; do shift; done; shift; printf \'%s\\n\' "$1" >> "$CMDS"; exec /bin/sh -c "$1"');
// B-e0df unit X: WC_FAIL — a file's size that cannot be read there; CAT_FAIL — a reader that fails on its file, in its own words
stub('wc', `if [ -n "\${WC_HANG-}" ]; then case "$(readlink /proc/$$/fd/0 2>/dev/null)" in */from/*) i=0; while [ "$i" -lt 40 ]; do sleep 0.05; i=$((i+1)); done ;; esac; fi; if [ -n "\${WC_FAIL-}" ]; then echo 'wc: made up: Input/output error' >&2; exit 1; fi; exec ${real('wc')} "$@"`);
// 主开发 r6632 (1): CAT_STUCK — a far read that never writes and never ends (a hung mount there, its link alive): the stub IS the sleep
// …CAT_ENDS_HANGS — a far read whose output is over but whose link hangs: it closes its output, marks that at the path, then waits
// (主开发 r7292 (2): until the scene's FACT «<path>.go», set once its reply is recorded — never a fixed sleep; 3 s its ceiling)
// B-7e49 (主开发 r8972, lane bl-ci): the hang holds the scene's SOURCE reader only (a path under from/, as WC_HANG reads it) — it
// reached the road's machine-identity probe too (`cat /etc/machine-id`, on each host, twice), each hung to its 3 s ceiling
// before the far write could start: 6.2 s of each held scene, none of it the scene's own premise
// r6846: CAT_HOLD=<mark> — a FILE's read (its cat, given a file) holds before its first byte until <mark> (counted 50 ms turns, a ceiling
// never the judge): the copy that lands is in flight while another of the same name fails
stub('cat', `if [ -n "\${CAT_HOLD-}" ] && [ $# -gt 0 ]; then i=0; while [ ! -e "$CAT_HOLD" ] && [ "$i" -lt 400 ]; do sleep 0.05; i=$((i+1)); done; fi; if [ -n "\${CAT_STUCK-}" ] && [ $# -gt 0 ]; then exec sleep 30; fi; if [ -n "\${CAT_ENDS_HANGS-}" ] && [ $# -gt 0 ] && case "$1" in */from/*) true ;; *) false ;; esac; then ${real('cat')} "$@"; exec >&-; : > "$CAT_ENDS_HANGS"; i=0; while [ ! -e "$CAT_ENDS_HANGS.go" ] && [ "$i" -lt 60 ]; do sleep 0.05; i=$((i+1)); done; exit 0; fi; if [ -n "\${CAT_FAIL-}" ] && [ $# -gt 0 ]; then echo 'cat: made up: Input/output error' >&2; exit 1; fi; if [ -n "\${CAT_LATE-}" ] && [ $# -gt 0 ]; then ${real('cat')} "$@"; echo 'cat: made up: a read error at its end' >&2; exit 1; fi; if [ -n "\${CAT_DROP-}" ] && [ $# -gt 0 ]; then ${real('head')} -c 3 "$1"; echo 'Connection to h-from closed by remote host.' >&2; exit 255; fi; if [ -n "\${CAT_SLOW-}" ] && [ $# -gt 0 ]; then ${real('head')} -c 3 "$1"; exec sleep 5; fi; exec ${real('cat')} "$@"`);
let seq = 0;
const scene = (env = {}) => {
  const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(d, { recursive: true });
  const log = path.join(d, 'log'), cmds = path.join(d, 'cmds'); fs.writeFileSync(log, ''); fs.writeFileSync(cmds, '');
  const e = { ...process.env, PATH: `${BIN}:${process.env.PATH}`, LOG: log, CMDS: cmds, UNAME: 'Linux', ...env };   // the scene's machine named: never the test machine's own uname
  const read = () => fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split(d).join('D'));
  return { d, e, log: read, cmds: () => fs.readFileSync(cmds, 'utf8') };
};
const sh = (script, s, shell = 'sh') => { const r = cp.spawnSync(shell, ['-c', script], { encoding: 'utf8', env: s.e }); return { rc: r.status, out: r.stdout, err: r.stderr }; };

try {
  // ① THE ONE HELPER's PROBE: Linux only — elsewhere no sync is asked at all, said
  legLog('① the helpers ask the sync only where uname says Linux (a BSD sync ignores its arguments: any call syncs the machine)');
  {
    const SF = IS.SYNC_FILE, ST = IS.SYNC_TREE;
    ok(typeof SF === 'string' && typeof ST === 'string' && /^sync_form\(\) \{ case \$\(uname -s 2>\/dev\/null\) in Linux\)/.test(SF) && /\|\| case \$\(uname -s 2>\/dev\/null\) in Linux\)/.test(ST), 'the two helpers are exported, and each reads uname before it asks the sync anything', { SF: SF.slice(0, 80), ST: ST.slice(0, 80) });
    const run = (sf, st, env) => { const s = scene(env), f = path.join(s.d, 'f.tmp'); fs.writeFileSync(f, 'x'); const r = sh(`set -eu\n${sf}\n${st}\nsync_file ${JSON.stringify(f)}; sync_tree ${JSON.stringify(s.d)}; echo done`, s); return { ...r, log: s.log() }; };
    const lin = run(SF, ST, { UNAME: 'Linux' }), bsd = run(SF, ST, { UNAME: 'Darwin', SYNC_BSD: '1' });
    ok(lin.rc === 0 && lin.log.join(' · ') === 'sync -d -- D/f.tmp · sync -f -- D', `on Linux: the file's data, then the tree's file system (${lin.log.join(' · ')})`, lin);
    ok(bsd.rc === 0 && /done/.test(bsd.out) && bsd.log.length === 0 && /no data-only sync/.test(bsd.err) && /no file-system sync/.test(bsd.err), `where uname says Darwin: NOT ONE call to sync (${bsd.log.length}), each said on stderr, the run goes on`, bsd);   // stale-pins: kept (the words of src/install-slot.js SYNC_TREE / SYNC_FILE, read from a run of the helpers there)
    const UNGUARDED = (l, v) => l.replace(`case $(uname -s 2>/dev/null) in Linux) case $(LC_ALL=C sync --help 2>&1) in`, 'case $(LC_ALL=C sync --help 2>&1) in').replace(` ;; esac ;; *) ${v}=none ;; esac;`, ' ;; esac;');
    const r0 = run(UNGUARDED(SF, 'VS_SD'), UNGUARDED(ST, 'VS_SF'), { UNAME: 'Darwin', SYNC_BSD: '1' });
    ok(UNGUARDED(SF, 'VS_SD') !== SF && UNGUARDED(ST, 'VS_SF') !== ST && r0.log.filter((l) => /^WHOLE-MACHINE/.test(l)).length === 2, `RED (the shipped helpers, the probe unguarded, in copies): their «sync --help» on a BSD sync is ${r0.log.filter((l) => /^WHOLE-MACHINE/.test(l)).length} syncs of the whole machine`, r0.log);
    ok(String(AS.SYS_SCRIPT).split('\n').includes(ST), 'ONE SPELLING: the app system\'s script holds the tree\'s helper as it is (src/install-slot.js SYNC_TREE)');
    // the lane's fresh read, M1: a sync NOT DONE is known by its errno words only — a person's folder named «… not supported» or
    // «… Invalid argument» never turns a FAILED sync (EIO) into a landing; RED: 8519f196a's helpers (the whole line matched), in copies
    const named = (sf, st) => {
      const s = scene({ SYNC_FAIL_ON: 'not supported' }), d = path.join(s.d, 'Formats not supported'), f = path.join(d, 'f.tmp'); fs.mkdirSync(d); fs.writeFileSync(f, 'x');
      const r = sh(`${sf}\n${st}\nif sync_file ${JSON.stringify(f)}; then echo file-landed; else echo file-refused; fi; if sync_tree ${JSON.stringify(d)}; then echo tree-landed; else echo tree-refused; fi`, s);
      return { ...r, log: s.log() };
    };
    const WHOLE = (l) => l.split('case ${vs_e##*: } in').join('case $vs_e in');
    const m1 = named(SF, ST), m0 = named(WHOLE(SF), WHOLE(ST));
    ok(/file-refused/.test(m1.out) && /tree-refused/.test(m1.out) && /Input\/output error/.test(m1.err) && WHOLE(SF) !== SF && /file-landed/.test(m0.out) && /tree-landed/.test(m0.out),
      `a FAILED sync (EIO) in a folder named «Formats not supported»: refused, its words said (${m1.out.trim().split('\n').join(', ')}); RED (the whole line matched, in copies): it LANDED (${m0.out.trim().split('\n').join(', ')})`, { m1, m0 });
    // 主开发 r5816: a sync not done in musl's words («Not supported», a capital) lands as glibc's («Operation not supported») does; RED:
    // the helper without that arm, in a copy — a failed copy on a small-libc machine
    const nd = (sf, words) => { const s = scene({ SYNC_NOTDONE_AS: words }), f = path.join(s.d, 'f.tmp'); fs.writeFileSync(f, 'x'); const r = sh(`${sf}\nif sync_file ${JSON.stringify(f)}; then echo landed; else echo refused; fi`, s); return r.out.trim(); };
    const NO_CAP = SF.split("|*'Not supported'*").join('');
    const ndT = (st, words) => { const s = scene({ SYNC_NOTDONE_AS: words }); const r = sh(`${st}\nif sync_tree ${JSON.stringify(s.d)}; then echo landed; else echo refused; fi`, s); return r.out.trim(); };
    const NO_CAP_T = ST.split("|*'Not supported'*").join('');
    ok(nd(SF, 'Not supported') === 'landed' && nd(SF, 'Operation not supported') === 'landed' && NO_CAP !== SF && nd(NO_CAP, 'Not supported') === 'refused'
      && ndT(ST, 'Not supported') === 'landed' && ndT(ST, 'Operation not supported') === 'landed' && NO_CAP_T !== ST && ndT(NO_CAP_T, 'Not supported') === 'refused',
      `a sync not done in musl's words («Not supported») lands, as glibc's («Operation not supported») does — the file's and the tree's; RED (without the capital's arm, in copies): the file ${nd(NO_CAP, 'Not supported')}, the tree ${ndT(NO_CAP_T, 'Not supported')}`);
    // the lane's fresh read, S7: the guard parses and holds in the shells a remote login can be (zsh is a Mac's own), where present
    for (const shell of ['bash', 'zsh']) {
      if (!real(shell)) { console.log(`  ⊘ SKIP the helpers under ${shell}: no ${shell} on this machine`); continue; }
      const s1 = scene({ UNAME: 'Darwin', SYNC_BSD: '1' }), s2 = scene(), f1 = path.join(s1.d, 'f.tmp'), f2 = path.join(s2.d, 'f.tmp'); fs.writeFileSync(f1, 'x'); fs.writeFileSync(f2, 'x');
      const a = sh(`${SF}\n${ST}\nsync_file ${JSON.stringify(f1)}; sync_tree ${JSON.stringify(s1.d)}; echo done`, s1, shell), b = sh(`${SF}\n${ST}\nsync_file ${JSON.stringify(f2)}; sync_tree ${JSON.stringify(s2.d)}; echo done`, s2, shell);
      ok(a.rc === 0 && /done/.test(a.out) && s1.log().length === 0 && b.rc === 0 && s2.log().join(' · ') === 'sync -d -- D/f.tmp · sync -f -- D', `under ${shell}: on a Mac not one call to sync (${s1.log().length}); on Linux the file's data, then the tree's file system (${s2.log().join(' · ')})`, { a, b, la: s1.log(), lb: s2.log() });
    }
  }

  // ② – ④ THE FILES ROUTE's COPY TO ANOTHER MACHINE (the real crossHostTransfer, through a handle on a copy of the module)
  const FILES_REL = 'src/routes/files.js', FILES = fs.readFileSync(path.join(REPO, FILES_REL), 'utf8');
  ok(!FILES.includes('sync_form() {') && !FILES.includes('sync_tree() {') && FILES.includes("const { SYNC_FILE, SYNC_TREE } = require('../install-slot.js');"), 'the route holds no helper of its own: it takes the ONE pair from src/install-slot.js');
  const withCht = (text) => text + '\nmodule.exports.__crossHostTransfer = crossHostTransfer;   // the suite\'s own handle (this copy only)\n';
  const load = (text, tag) => require(MC.write(FILES_REL, withCht(text), tag)).__crossHostTransfer;
  const LIVE = load(FILES, 'live');
  const transfer = async (cht, s, { src, dest, overwrite = false }) => {
    const run = (h, cmd) => new Promise((resolve, reject) => cp.execFile('sh', ['-c', cmd], { env: s.e, encoding: 'utf8' }, (e, out) => (e ? reject(e) : resolve(out))));
    const inst = {
      info: async (h, p) => ({ isDirectory: fs.statSync(p).isDirectory() }), _run: run,
      _spawn: (h, cmd) => cp.spawn('sh', ['-c', cmd], { env: s.e }),
      _win: async () => null, standsAt: require(path.join(REPO, 'src/remote-fs.js')).RemoteFs.prototype.standsAt,   // B-e0df (r6159): the route asks the machine's own probe — the real one, over this stand-in
      _host: (id) => ({ id }), hosts: { sshArgs: () => ['-o', 'BatchMode=yes', 'made-up-host'], sshEnv: () => s.e },
    };
    const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } };
    await cht({ body: { src, dest, srcHost: 'h-from', destHost: 'h-to', overwrite }, app: { locals: { safeFs: STANDING_POOL, getRemoteFs: () => inst } } }, res, { move: false });
    return res;
  };
  const left = (dir, re) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => re.test(x)) : []);
  legLog('② a file copied to another machine: its DATA synced there, then its name');
  {
    const BYTES = 'a made-up file of the person\'s\n'.repeat(512), OLD = 'the file that stood there\n';
    const one = async (cht, env = {}, stand = null) => {
      const s = scene(env), src = path.join(s.d, 'from', 'a.txt'), dest = path.join(s.d, 'to', 'b.txt'); fs.mkdirSync(path.dirname(src)); fs.writeFileSync(src, BYTES);
      if (stand !== null) { fs.mkdirSync(path.dirname(dest)); fs.writeFileSync(dest, stand); }
      const res = await transfer(cht, s, { src, dest, overwrite: stand !== null });
      return { res, log: s.log().map((l) => l.replace(/\.vs-partial-[0-9]+-[a-z0-9]+-[a-z0-9]*/g, '.vs-partial-T')), cmds: s.cmds(), now: fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : null, parts: left(path.dirname(dest), /\.vs-partial/) };   // r6846: the partial's tag (pid-time-random) read as T
    };
    const f1 = await one(LIVE), f2 = await one(LIVE, { SYNC_FAIL_ON: '.vs-partial' }), f3 = await one(LIVE, { SYNC_FAIL_ON: '.vs-partial' }, OLD), f4 = await one(LIVE, { UNAME: 'Darwin', SYNC_BSD: '1' });
    ok(f1.res.code === 200 && f1.now === BYTES && f1.log.join(' · ') === 'sync -d -- D/to/b.txt.vs-partial-T · mv -f -- D/to/b.txt.vs-partial-T D/to/b.txt', `the copy: its partial's data synced on THAT machine, then renamed (${f1.log.join(' · ')})`, f1);
    ok((builtParts(f1.cmds.split('\n')[0]) || { script: '' }).script.includes(`${IS.SYNC_FILE}; `), 'the remote command holds the ONE helper, byte for byte (B-3972 (ii-b): the builder\'s form, the helper after its names)', f1.cmds.slice(0, 120));
    ok(f2.res.code === 400 && /remote write failed: .*Input\/output error/.test(String(f2.res.body && f2.res.body.error)) && f2.now === null && f2.parts.length === 0 && !f2.log.some((l) => /^mv /.test(l)), `its sync FAILED (EIO): a failed copy, said WITH the other machine's words (${JSON.stringify(f2.res.body)}); nothing renamed, no partial left`, f2);
    ok(f3.res.code === 400 && f3.now === OLD && f3.parts.length === 0, '…over a file that stands (the copy with overwrite): it is byte for byte as it was', f3);
    ok(f4.res.code === 200 && f4.now === BYTES && !f4.log.some((l) => /sync/.test(l)), `a machine whose uname is not Linux: no sync asked at all — never the machine's — and the copy lands (${f4.log.join(' · ')})`, f4);
    const longOne = async (cht) => {
      const s = scene({ SYNC_FAIL_ON: '.vs-partial' }), src = path.join(s.d, 'from', 'a.txt'), dest = path.join(s.d, 'to', 'x'.repeat(120), 'y'.repeat(120), 'b.txt');
      fs.mkdirSync(path.dirname(src)); fs.writeFileSync(src, BYTES); const res = await transfer(cht, s, { src, dest }); return String(res.body && res.body.error);
    };
    const LAST_LINE = FILES.split("tailWords(wSaid) ? ': ' + tailWords(wSaid) : ''").join("wSaid.trim() ? ': ' + wSaid.trim().split('\\n').pop().slice(0, 200) : ''");   // 4b0ac057c's rule for this road (stale-pins: kept)
    const w1 = await longOne(LIVE), w0 = await longOne(load(LAST_LINE, 'last-line'));
    ok(/^remote write failed: .*Input\/output error$/.test(w1) && LAST_LINE !== FILES && !/Input\/output error/.test(w0),
      `ONE RULE on the file road too: a sync's line longer than 200 characters (a deep path) still ENDS the answer with its errno words («${w1.slice(-40)}»); RED (4b0ac057c's rule, the last line's first 200, in a copy): the words cut off («${w0.slice(-40)}»)`, { w1, w0 });
    const REL = anchored(FILES, ' && sync_file "$p" && { if [ -L "$t" ]', ' && { if [ -L "$t" ]', 'the release\'s remote write');   // B-3972 (ii-b): the writer's partial by its variable   // B-e0df: the paths quoted as RemoteFs quotes them (shqp)
    const f0 = await one(load(REL, 'release-file'));
    ok(f0.res.code === 200 && f0.log.join(' · ') === 'mv -f -- D/to/b.txt.vs-partial-T D/to/b.txt', `RED (the release's remote write, in a copy): renamed with NO sync on that machine (${f0.log.join(' · ')})`, f0.log);
  }
  legLog('③ a folder copied to another machine (staged): the tree\'s file system synced there, then its name');
  {
    const tree = (base) => { fs.mkdirSync(path.join(base, 'sub'), { recursive: true }); fs.writeFileSync(path.join(base, 'x.txt'), 'x\n'); fs.writeFileSync(path.join(base, 'sub', 'y.txt'), 'y\n'); };
    const fold = async (cht, env = {}) => {
      const s = scene(env), src = path.join(s.d, 'from', 'tree'), dest = path.join(s.d, 'to', 'copied'); tree(src); fs.mkdirSync(path.dirname(dest));
      const res = await transfer(cht, s, { src, dest });
      const log = s.log().map((l) => l.replace(/\.vs-partial-[a-z0-9]+/g, '.vs-partial-N'));
      return { res, log, got: fs.existsSync(path.join(dest, 'sub', 'y.txt')), stages: left(path.dirname(dest), /\.vs-partial/) };
    };
    const t1 = await fold(LIVE), t2 = await fold(LIVE, { SYNC_FAIL_ON: '.vs-partial' });
    ok(t1.res.code === 200 && t1.got && t1.stages.length === 0 && t1.log.join(' · ') === 'sync -f -- D/to/.vs-partial-N · mv -- D/to/.vs-partial-N/tree D/to/copied', `the staged tree: its file system synced on THAT machine, then moved to its name (${t1.log.join(' · ')})`, t1);
    ok(t2.res.code === 400 && /(extract|source read) failed/.test(String(t2.res.body && t2.res.body.error)) && !t2.got && t2.stages.length === 0 && !t2.log.some((l) => /^mv /.test(l)), `its sync FAILED: a failed copy, said (${JSON.stringify(t2.res.body)}); no tree at the name, no stage left`, t2);
    const t3 = await fold(LIVE, { SYNC_FAIL_ON: '.vs-partial', TAR_NOISE: '1' }), e3 = String(t3.res.body && t3.res.body.error);
    const FIRST200 = FILES.split("'extract failed: ' + (tailWords(dstErr) || dc)").join("'extract failed: ' + (dstErr.trim().slice(0, 200) || dc)");   // B-e0df follow (r6340 (4)(a)): the merge's end read as dc   // 4b0ac057c's rule for this road (stale-pins: kept)
    const t30 = await fold(load(FIRST200, 'first-200'), { SYNC_FAIL_ON: '.vs-partial', TAR_NOISE: '1' }), e30 = String(t30.res.body && t30.res.body.error);
    ok(t3.res.code === 400 && /Input\/output error$/.test(e3) && e3.length <= 'extract failed: '.length + 200 && FIRST200 !== FILES && t30.res.code === 400 && !/Input\/output error/.test(e30),
      `ONE RULE for the other machine's words (主开发 r5816): its last 200 characters — after 250 characters of tar's warnings the sync's own line still ends the answer («${e3.slice(-60)}»); RED (the first 200, in a copy): the sync's words cut off («${e30.slice(-50)}»)`, { e3, e30 });
    const REL = anchored(FILES, ' && sync_tree "$g"', '', 'the release\'s staged extract');   // B-3972 (ii-b): the stage by its variable   // B-e0df: shqp
    const t0 = await fold(load(REL, 'release-stage'));
    ok(t0.res.code === 200 && t0.log.join(' · ') === 'mv -- D/to/.vs-partial-N/tree D/to/copied', `RED (the release's staged extract, in a copy): moved with NO sync (${t0.log.join(' · ')})`, t0.log);
  }
  legLog('④ a folder copied with overwrite (B-e0df: ONE merge through a fresh stage): the stage synced before any name, the file system it landed in synced before the copy is said done');
  {
    const over = async (cht, env = {}, { name = 'tree', stand = true, mounted = false } = {}) => {
      const s = scene(env), src = path.join(s.d, 'from', 'tree'), parent = path.join(s.d, 'into-here'), dest = path.join(parent, name);
      if (mounted) s.e.MOUNTED = path.join(parent, 'tree');   // the folder the extract lands in names another device than its parent
      fs.mkdirSync(src, { recursive: true }); fs.writeFileSync(path.join(src, 'x.txt'), 'new\n');
      if (stand) { fs.mkdirSync(dest, { recursive: true }); fs.writeFileSync(path.join(dest, 'x.txt'), 'old\n'); }
      const res = await transfer(cht, s, { src, dest, overwrite: true });
      return { res, log: s.log().map((l) => l.replace(/\.vs-partial-[0-9a-zA-Z]+/g, '.vs-partial-S')), now: fs.existsSync(path.join(dest, 'x.txt')) ? fs.readFileSync(path.join(dest, 'x.txt'), 'utf8') : null };
    };
    const o1 = await over(LIVE), o2 = await over(LIVE, { SYNC_FAIL_ON: 'into-here' }), o3 = await over(LIVE, {}, { name: 'renamed', stand: false });
    ok(o1.res.code === 200 && o1.now === 'new\n' && o1.log.join(' · ') === 'sync -f -- D/into-here/tree/.vs-partial-S · mv -f -- ./x.txt D/into-here/tree/x.txt · sync -f -- D/into-here', `the same name, merged through its stage (r6076 (1): inside the standing folder): the file system it landed in synced (its parent; the folder's own only where it is a mount point, below) before the copy is said done (${o1.log.join(' · ')})`, o1);
    ok(o2.res.code === 400 && /extract failed: .*Input\/output error/.test(String(o2.res.body && o2.res.body.error)), `its sync FAILED: the copy is not said done, the other machine's words carried (${JSON.stringify(o2.res.body)})`, o2);
    ok(o3.res.code === 200 && o3.now === 'new\n' && o3.log.join(' · ') === 'sync -f -- D/into-here/.vs-partial-S · mv -- D/into-here/.vs-partial-S/tree D/into-here/renamed · sync -f -- D/into-here', `another name, nothing standing: the stage synced, THEN renamed in, the parent synced (${o3.log.join(' · ')})`, o3);
    // 主开发 r5816: the merged folder a MOUNT POINT — its own file system synced too (and only then); RED: 4b0ac057c's parent-only line
    const o4 = await over(LIVE, {}, { mounted: true }), o5 = await over(LIVE, {}, { mounted: true, name: 'renamed', stand: false });
    ok(o4.res.code === 200 && o4.log.join(' · ') === 'sync -f -- D/into-here/tree/.vs-partial-S · mv -f -- ./x.txt D/into-here/tree/x.txt · sync -f -- D/into-here · sync -f -- D/into-here/tree' && o5.res.code === 200 && o5.log.join(' · ') === 'sync -f -- D/into-here/.vs-partial-S · mv -- D/into-here/.vs-partial-S/tree D/into-here/renamed · sync -f -- D/into-here',
      `a merge into a folder that STANDS and is a MOUNT POINT: its parent's file system AND its own synced (${o4.log.join(' · ')}); a RENAMED copy lands in the fresh folder tar made, the parent's sync its own (${o5.log.join(' · ')}); not a mount point: the parent's alone (${o1.log.join(' · ')})`, { o4, o5 });
    const PARENT_ONLY = anchored(FILES, "randomBytes(6).toString('hex'), parent: 'xP', dest: 'xT', base: 'xB', shq: asVar, shqp: asVar, ownFs, shown: 'xD' })", "randomBytes(6).toString('hex'), parent: 'xP', dest: 'xT', base: 'xB', shq: asVar, shqp: asVar, ownFs: 'true', shown: 'xD' })", 'the merge\'s mount-point sync');   // B-3972 (ii-b): the road between machines   // 4b0ac057c's form: the parent alone
    const o40 = await over(load(PARENT_ONLY, 'parent-only'), {}, { mounted: true });
    ok(PARENT_ONLY !== FILES && o40.res.code === 200 && o40.log.join(' · ') === 'sync -f -- D/into-here/tree/.vs-partial-S · mv -f -- ./x.txt D/into-here/tree/x.txt · sync -f -- D/into-here', `RED (4b0ac057c's merge, the parent alone, in a copy): the mount point's own file system never synced (${o40.log.join(' · ')})`, o40.log);
    const REL = anchored(anchored(anchored(FILES, '\'{ ( cd -- "$S/$B" && exec tar -xf - ) && sync_tree "$S"; } || exit 1\',', '\'{ ( cd -- "$S/$B" && exec tar -xf - ); } || exit 1\',', 'the stage\'s sync'),
      'sync_tree "$P" && ${ownFs} || { say "VS-MERGE $n $m"; exit 6; }; ', '', 'the merge\'s sync'), 'nw=1; sync_tree "$P" || exit 1; say VS-MERGE-NEW', 'nw=1; say VS-MERGE-NEW', 'a renamed-in copy\'s sync');   // the merge with no sync: as the release synced nothing
    const RO = load(REL, 'release-over'), r1 = await over(RO), r3 = await over(RO, {}, { name: 'renamed', stand: false });
    ok(r1.res.code === 200 && !r1.log.some((l) => l.startsWith('sync')) && r3.res.code === 200 && r3.log.join(' · ') === 'mv -- D/into-here/.vs-partial-S/tree D/into-here/renamed', `RED (the merge's syncs cut, in a copy — the release synced nothing): the merge said done with NO sync; the other name renamed with none (${r3.log.join(' · ')})`, { r1: r1.log, r3: r3.log });
  }

  // ⑤ A DESIGN's user.json WRITTEN ON ANOTHER MACHINE (the real remoteUserWriteScript, run under sh in the design's folder)
  legLog('⑤ a design\'s user.json on another machine: its data synced there, then its name');
  {
    const write = (script, env = {}) => {
      const s = scene(env), dir = path.join(s.d, 'design'); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'user.json'), '{"old":true}');
      const r = sh(script(dir), s);
      return { ...r, log: s.log().map((l) => l.replace(/\.user\.json\.[A-Za-z0-9]+/g, '.user.json.T')), now: fs.readFileSync(path.join(dir, 'user.json'), 'utf8'), temps: left(dir, /^\.user\.json\./) };
    };
    const TEXT = '{"tweaks":{"a":1}}';
    // B-3972 slice 2 (主开发 r14161): the script is FIXED text — the folder and the bytes' base64 ride as the one builder's arguments
    const RCW = require(path.join(REPO, 'src/remote-command.js')), B64 = Buffer.from(TEXT, 'utf8').toString('base64');
    const live = (dir) => RCW.remoteCommand(DE.remoteUserWriteScript(), [dir, B64]);
    const u1 = write(live), u2 = write(live, { SYNC_FAIL_ON: '.user.json.' }), u3 = write(live, { UNAME: 'Darwin', SYNC_BSD: '1' });
    ok(DE.remoteUserWriteScript().startsWith(IS.SYNC_FILE + '; '), 'the remote script opens with the ONE helper, byte for byte');
    ok(/@@OK/.test(u1.out) && u1.now === TEXT && u1.log.join(' · ') === 'sync -d -- ./.user.json.T · mv -f -- ./.user.json.T user.json', `the write: its data synced on THAT machine, then renamed (${u1.log.join(' · ')})`, u1);
    ok(/@@FAIL/.test(u2.out) && u2.now === '{"old":true}' && u2.temps.length === 0 && !u2.log.some((l) => /^mv /.test(l)), 'its sync FAILED: @@FAIL (the engine\'s failed write), the user.json from before stands, no temp left', u2);
    ok(/@@OK/.test(u3.out) && u3.now === TEXT && !u3.log.some((l) => /sync/.test(l)), 'a machine whose uname is not Linux: no sync asked at all, and the write lands', u3);
    const rel = (dir) => RCW.remoteCommand(anchored(DE.remoteUserWriteScript(), ' && sync_file "$t"', '', 'the release\'s remote write'), [dir, B64]);
    const u0 = write(rel);
    ok(/@@OK/.test(u0.out) && u0.log.join(' · ') === 'mv -f -- ./.user.json.T user.json', `RED (the release's script, in a copy): renamed with NO sync (${u0.log.join(' · ')})`, u0.log);
  }
  legLog('⑥ B-e0df unit X (主开发 r6497): THE FILE ROAD READS ITS SOURCE — a file no longer there, a link to nothing, or one that may not be read there is refused by its name before anything is written; a reader that fails or never starts fails the copy in its own words: nothing takes the name, a standing file stays, a move keeps its source; a readable file still lands (on THIS machine and on another)');
  {
    const RFS = require(path.join(REPO, 'src/remote-fs.js')).RemoteFs;
    const BYTES = 'the person\'s file\n', OLD = 'the file that stood there\n', BIG = 'x'.repeat(2 * 1024 * 1024);   // BIG: over a pipe's buffer (a reader still running when the other machine refuses)
    // RED: the release's road, in a copy — no refusal before any byte, the reader's end never heard
    const RELEASE = anchored(anchored(anchored(FILES, /  if \(move && srcSize == null\)[^\n]*\n/, '', 'the race cure\'s move refusal (主开发 r6493 (2))'), /  if \(srcSaid === 'VS-SRC-GONE'\)[^\n]*\n  if \(srcSaid === 'VS-SRC-DANGLING'\)[^\n]*\n  if \(srcSaid === 'VS-SRC-DENIED'\)[^\n]*\n(?:  if \(srcSaid === 'VS-SRC-ZERO-BYTES'\)[^\n]*\n)?(?:  \/\/[^\n]*\n)*  if \(destHost && srcSize == null\)[^\n]*\n/, '', 'the refusals before any byte'),
      /    readerFailed = new Promise\(\(resolve\) => rc\.on\('close'[^\n]*\n/, '', 'the reader\'s end heard');   // stale-pins: kept — the RED restores the release's road
    const RED_CEILING_MS = 150;   // a red's stuck child ended by the suite this soon after the Cancel (above: the verdict never rests on it)
    const go = async (cht, here, o = {}) => {
      const s = scene(o.env || {}), src = o.srcPath || (o.folderGone ? path.join(s.d, 'from', 'gone-folder', 'a.txt') : path.join(s.d, 'from', 'a.txt')), dest = path.join(s.d, 'to', 'b.txt'); fs.mkdirSync(path.join(s.d, 'from')); fs.mkdirSync(path.dirname(dest));
      if (o.dangling) fs.symlinkSync(path.join(s.d, 'from', 'nothing-there'), src);
      else if (!o.gone && !o.folderGone && !o.srcPath) fs.writeFileSync(src, o.big ? BIG : BYTES);
      // r6632 (1): o.cancel — the page's Cancel 80 ms after the reader started; the facts in their order (the Cancel, the answer, the reader's
      // end); the suite's own end of a reader still running 1 s after the Cancel is a CEILING, said as a fact of its own
      // o.afterWrite (the laws unit's should, r6759): …and once the far write's channel has CLOSED (its listener registered before the road's,
      // so the road's own continuation has run by the next check)
      // o.ceilingMs (主开发 r14369, the suite under ten seconds by waits on facts): a RED scene's own ceiling, RED_CEILING_MS — in each
      // red the child is stuck by construction (CAT_STUCK sleeps 30 s, SYNC_HANG 3 s, CAT_ENDS_HANGS waits for a mark only its answer
      // sets), so its verdict (the answer only after the suite ended that child) is the same at any length; a LIVE scene keeps the full
      // second as its margin (its road's own end may wait on THIS machine's stream close, PARTIAL_CLOSE_MS, before the kill)
      // o.cancelOn: the Cancel once the far side marks itself stuck at that path (a fact awaited — or every child this scene started has
      // ended without it: then the Cancel goes, said «far-never-stuck»; never a wall clock)
      const facts = [], op = o.cancel || o.cancelOn ? { done: 0, total: 0, cancelAsked: false, cancel: null } : null;
      let ceiling = null;
      const doCancel = () => { facts.push('cancel'); if (o.afterWrite) facts.push(op.holdsCancel ? 'held' : 'not-held'); op.cancelAsked = true; try { if (op.cancel) op.cancel(); } catch { } ceiling = setTimeout(() => { for (const [name, k] of [['reader', kids.reader], ['writer', kids.writer]]) if (k && k.exitCode === null && k.signalCode === null) { facts.push(`ceiling-${name}`); k.kill('SIGKILL'); } }, o.ceilingMs || 1000); };
      if (o.standDir) fs.mkdirSync(dest);
      let planted = true;   // the plant witnessed: a file this runner cannot read (never assumed from the user id)
      if (o.unreadable) { fs.chmodSync(src, 0o000); try { fs.accessSync(src, fs.constants.R_OK); planted = false; } catch { } }
      if (o.stand) fs.writeFileSync(dest, OLD);
      const run = (h, cmd) => new Promise((resolve, reject) => cp.execFile('sh', ['-c', cmd], { env: s.e, encoding: 'utf8', ...(o.bound ? { timeout: o.bound } : {}) }, (e, out, err) => (e ? reject(new Error(String(err || e.message).trim() || 'timed out')) : resolve(out))));   // o.bound: the machine's own bound on a probe
      const kids = { reader: null, writer: null }, spawn0 = cp.spawn;
      cp.spawn = function (c, a, ...x) { const k = spawn0.call(this, c, a, ...x); if (c === 'ssh') { kids.writer = k; if (op) k.once('exit', () => facts.push('writer-end')); if (op && o.afterWrite) k.once('close', () => facts.push('writer-closed')); } return k; };   // the other machine's write, the road's own start
      // the stand-in machine answers its listing and its names as the real one does (RemoteFs's own info / standsAt: «a file» for a missing path too)
      const inst = { info: RFS.prototype.info, standsAt: RFS.prototype.standsAt, _run: run, _win: async () => null, _dev: async () => null, _host: (id) => ({ id }), hosts: { sshArgs: () => ['-o', 'BatchMode=yes', 'made-up-host'], sshEnv: () => s.e },
        _spawn: (h, cmd) => { const c = o.dead ? spawn0(path.join(s.d, 'no-such-ssh'), [], { env: s.e }) : o.signal || o.stuck ? spawn0(path.join(BIN, 'cat'), [src], { env: s.e }) : spawn0('sh', ['-c', cmd], { env: s.e }); kids.reader = c; if (o.signal) c.stdout.once('data', () => c.kill('SIGTERM'));
          if (op) c.once('exit', () => facts.push('reader-end'));
          if (o.cancel) setTimeout(doCancel, 80);
          if (o.cancelOn) { const iv = setInterval(() => { const seen = fs.existsSync(o.cancelOn) && (!o.afterWrite || facts.includes('writer-closed')), allEnded = [kids.reader, kids.writer].filter(Boolean).every((k) => k.exitCode !== null || k.signalCode !== null); if (seen || allEnded) { clearInterval(iv); facts.push(seen ? 'far-stuck' : 'far-never-stuck'); doCancel(); } }, 10); }
          return c; }, remove: async (h, p) => { fs.rmSync(p, { force: true }); } };
      // o.holdRm (the laws unit's should, r6759): THIS machine's partial's removal HELD until the far reader has ended — a destination that
      // hangs: the road must end the far reader first, never after the removal (the release of the hold: that reader's own exit, a fact)
      const rm0 = fs.promises.rm; if (o.holdRm) fs.promises.rm = function heldRm(q, ...a) { if (/\.vs-partial-/.test(String(q))) { facts.push('rm-start'); return new Promise((z) => { const go2 = () => z(rm0.call(fs.promises, q, ...a)); const k = kids.reader; if (!k || k.exitCode !== null || k.signalCode !== null) go2(); else k.once('exit', go2); }); } return rm0.call(fs.promises, q, ...a); };
      const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(x) { this.body = x; facts.push('answer'); if (o.env && o.env.CAT_ENDS_HANGS) { try { fs.writeFileSync(o.env.CAT_ENDS_HANGS + '.go', ''); } catch { } } return this; } };
      try { await cht({ body: { src, dest, srcHost: o.localSrc ? '' : 'h-from', destHost: here ? '' : 'h-to', overwrite: !!(o.stand || o.standDir) }, app: { locals: { getRemoteFs: () => inst } }, ...(op ? { _transferOp: op } : {}) }, res, { move: !!o.move }); } finally { cp.spawn = spawn0; fs.promises.rm = rm0; }
      const ended = (k) => (k ? k.killed || k.exitCode !== null || k.signalCode !== null : null);   // a fact at the answer: ended, or signalled by the road
      const kidsAt = { reader: kids.reader && kids.reader.killed, writer: kids.writer && kids.writer.killed, readerEnded: ended(kids.reader), writerEnded: ended(kids.writer) };
      const exited = (k) => new Promise((r) => (k.exitCode !== null || k.signalCode !== null ? r() : k.once('exit', r)));
      if (op) { if (kids.reader) await exited(kids.reader); if (kids.writer) await exited(kids.writer); clearTimeout(ceiling); }   // their ends awaited: the order is read whole
      if (kids.writer && kids.writer.stdin) { try { kids.writer.stdin.destroy(); } catch { } }   // a stand-in writer's own child (its sh never execs) gets its end of input: no pipe held past the scene
      for (const k of [kids.reader, kids.writer]) { try { if (k && k.exitCode === null && k.signalCode === null) k.kill('SIGKILL'); } catch { } }   // the scene's own cleanup, after the fact is read
      if (o.unreadable && fs.existsSync(src)) fs.chmodSync(src, 0o600);
      const at = (f) => (fs.existsSync(f) && fs.lstatSync(f).isFile() ? fs.readFileSync(f, 'utf8') : null);   // a file's bytes; a link, a folder: null
      return { planted, kids: kidsAt, code: res.code, error: (res.body && res.body.error) || '', body: res.body || {}, facts, src: o.srcPath ? null : at(src), dest: at(dest), parts: left(path.dirname(dest), /\.vs-partial/) };
    };
    const none = (r) => r.dest === null && !r.parts.length;
    const NOSIZE = { WC_FAIL: '1', STAT_FAIL: '1' }, FAILS = { CAT_FAIL: '1' }, BOTH = { WC_FAIL: '1', STAT_FAIL: '1', CAT_FAIL: '1' };
    for (const here of [true, false]) {
      const where = here ? 'THIS machine' : 'another machine';
      const A = await go(LIVE, here, { unreadable: true }), rA = await go(load(RELEASE, `ux-unread-${here}`), here, { unreadable: true });
      if (!A.planted) console.log(`  ⚠ SKIP ${where}: a file that may not be read there — this runner reads a 000 file (the plant did not take)`); else ok((A.code === 400 && /^the file \S+ may not be read there: nothing was copied$/.test(A.error) && none(A) && rA.code === 200 && rA.dest === ''),
        `${where}: a file that may not be read there — refused by its name («${A.error}»), nothing written; RED (the release's road, in a copy): success, an EMPTY file under the name`, { A, rA });
      const B = await go(LIVE, here, { gone: true, stand: true }), rB = await go(load(RELEASE, `ux-gone-${here}`), here, { gone: true, stand: true });
      ok(B.code === 400 && /^the file \S+ is no longer there: nothing was copied$/.test(B.error) && B.dest === OLD && !B.parts.length && rB.code === 200 && rB.dest === '',
        `${where}: a file gone since the listing, with Replace onto a standing file — refused («${B.error}»), the standing file byte for byte; RED: success, the standing file replaced by an EMPTY one`, { B, rB });
      const C = await go(LIVE, here, { unreadable: true, move: true }), rC = await go(load(RELEASE, `ux-move-${here}`), here, { unreadable: true, move: true });
      if (!C.planted) console.log(`  ⚠ SKIP ${where}: a MOVE of a file that may be removed but not read — the plant did not take`); else ok((C.code === 400 && /^the file \S+ may not be read there: nothing was moved$/.test(C.error) && C.src === BYTES && none(C) && rC.code === 200 && rC.src === null && rC.dest === ''),
        `${where}: a MOVE of a file that may be removed but not read — refused, the source stands; RED: success, an EMPTY file there and the source GONE`, { C, rC });
      const H = await go(LIVE, here, { dangling: true }), rH = await go(load(RELEASE, `ux-dangling-${here}`), here, { dangling: true });
      ok(H.code === 400 && /^the file \S+ is a link to nothing there: nothing was copied$/.test(H.error) && none(H) && rH.code === 200 && rH.dest === '',
        `${where}: a link to nothing — said as such («${H.error}»), nothing written; RED: success, an EMPTY file under the name`, { H, rH });
      // r6513 (c): a file whose whole folder is gone says «no longer there» — RED: the probe's folder test as unit X took it («may not be read»)
      const OLD_DIR = anchored(FILES, 'elif [ -d "$(dirname -- "$f")" ] && [ -x "$(dirname -- "$f")" ]; then echo VS-SRC-GONE; elif [ -d "$(dirname -- "$f")" ]; then echo VS-SRC-DENIED; else echo VS-SRC-GONE; fi', 'elif [ -x "$(dirname -- "$f")" ]; then echo VS-SRC-GONE; else echo VS-SRC-DENIED; fi', 'the folder test as taken');   // stale-pins: kept — the RED restores unit X's test
      const Gf = await go(LIVE, here, { folderGone: true }), rGf = await go(load(OLD_DIR, `ux-folder-gone-${here}`), here, { folderGone: true });
      ok(Gf.code === 400 && /^the file \S+ is no longer there: nothing was copied$/.test(Gf.error) && none(Gf) && rGf.code === 400 && /may not be read there/.test(rGf.error),
        `${where}: a file whose whole folder is gone — «${Gf.error}»; RED (the folder test as taken): «${rGf.error}»`, { Gf, rGf });
      // r6513 (e): a reader ended by a signal — its own end judges («… SIGTERM»), nothing takes the name; RED: the reader's end cut (other words)
      const Sg = await go(LIVE, here, { signal: true, env: { CAT_SLOW: '1' } }), rSg = await go(load(RELEASE, `ux-signal-${here}`), here, { signal: true, env: { CAT_SLOW: '1' } });
      ok(Sg.code === 400 && /could not be read: SIGTERM$/.test(Sg.error) && none(Sg) && rSg.code === 400 && !/SIGTERM/.test(rSg.error),
        `${where}: a reader ended by a signal — «${Sg.error}», nothing takes the name; RED: «${rSg.error}»`, { Sg, rSg });
      const D = await go(LIVE, here, { dead: true });
      ok(D.code === 400 && /^the copy's reader could not be started \(ENOENT\)$/.test(D.error) && none(D),
        `${where}: a reader that never started (its size read) fails the copy in its own words («${D.error}»), nothing takes the name`, D);
      const G = await go(LIVE, here, { env: FAILS }), rG = await go(load(RELEASE, `ux-fails-${here}`), here, { env: FAILS });
      ok(G.code === 400 && /could not be read: cat: made up: Input\/output error$/.test(G.error) && none(G) && rG.code === 400 && !/cat: made up/.test(rG.error) && none(rG),
        `${where}: a reader that fails with its size known — its own words («${G.error}»); RED: a failure in other words («${rG.error}»)`, { G, rG });
      const E = await go(LIVE, here, { env: BOTH }), rE = await go(load(RELEASE, `ux-nosize-${here}`), here, { env: BOTH });
      ok(E.code === 400 && none(E) && (here ? /could not be read: cat: made up: Input\/output error$/.test(E.error) : /^the size of \S+ could not be read \(.*wc: made up: Input\/output error\): nothing was copied$/.test(E.error)) && rE.code === 200 && rE.dest === '',
        `${where}: no size read and a reader that failed — ${here ? 'its own end judges' : 'nothing sent, the probe\'s own words said (another machine takes the name when its stream ends)'} («${E.error}»); RED: success, an EMPTY file under the name`, { E, rE });
      const F = await go(LIVE, here), Fm = await go(LIVE, here, { move: true }), Fn = here ? await go(LIVE, here, { env: NOSIZE }) : null;
      ok(F.code === 200 && F.dest === BYTES && !F.parts.length && Fm.code === 200 && Fm.dest === BYTES && Fm.src === null && (!Fn || (Fn.code === 200 && Fn.dest === BYTES)),
        `${where}: a readable file lands whole; a move of it lands and removes its source${here ? '; with no size read, a copy lands whole by its reader\'s clean end' : ''} — a witness: nothing to cut`, { F, Fm, Fn });
    }
    // r6513 (a): the size by the file system's own reply first — a wc that never returns on the source (a small system's wc reads the whole
    // file) still sends the file to ANOTHER machine; RED: the probe by wc only (stat cut, in a copy), under the machine's own probe bound
    const WC_ONLY = anchored(FILES, 'n=$(stat -L -c %s -- "$f" 2>/dev/null); num "$n" || n=$(stat -L -f %z -- "$f" 2>/dev/null); num "$n" || {', '{', 'the size by stat first');   // stale-pins: kept — the RED restores the wc-only probe
    const Wh = await go(LIVE, false, { env: { WC_HANG: '1' }, bound: 1000 }), rWh = await go(load(WC_ONLY, 'ux-wc-hang'), false, { env: { WC_HANG: '1' }, bound: RED_CEILING_MS * 2 });   // r14369: the red's wc holds 2 s, past any bound here
    ok(Wh.code === 200 && Wh.dest === BYTES && rWh.code === 400 && /^the size of \S+ could not be read/.test(rWh.error) && none(rWh),
      `another machine: a wc that never returns on the source — the size read by stat, the file lands whole; RED (the probe by wc only): «${rWh.error}»`, { Wh, rWh });
    // r6513 (b): BOTH children end with a failed transfer, by their handles — the other machine refuses (a folder stands there) while the reader
    // still runs on a big file: the reader ended; a source on THIS machine that fails on its way out: the far writer ended. RED: the kill cut
    const NO_KILL = anchored(FILES, /    for \(const c of \[readerChild, writerChild\]\)[^\n]*\n/, '', 'both children ended');   // stale-pins: kept — the RED cuts the ends
    const Kr = await go(LIVE, false, { big: true, standDir: true }), rKr = await go(load(NO_KILL, 'ux-kill-reader'), false, { big: true, standDir: true });
    const Kw = await go(LIVE, false, { localSrc: true, unreadable: true }), rKw = await go(load(NO_KILL, 'ux-kill-writer'), false, { localSrc: true, unreadable: true });
    ok(Kr.code === 400 && Kr.kids.reader === true && rKr.code === 400 && rKr.kids.reader === false,
      `the other machine refused while the reader still ran: the reader ended by its handle (${JSON.stringify(Kr.kids)}); RED (the end cut): the reader left running (${JSON.stringify(rKr.kids)})`, { Kr, rKr });
    if (!Kw.planted) console.log('  ⚠ SKIP a source on THIS machine that fails on its way out — this runner reads a 000 file (the plant did not take)');
    else ok(Kw.code === 400 && Kw.kids.writer === true && rKw.code === 400 && rKw.kids.writer === false,
      `a source on THIS machine that failed on its way out («${Kw.error}»): the far writer ended by its handle; RED (the end cut): the writer left with its input open`, { Kw, rKw });
    // r6513 (e): a reader that fails AFTER the other machine's write took the name whole — the page says failed, the file is whole there, a MOVE
    // keeps its source; RED: the reader's end cut (success, the source GONE)
    const Lt = await go(LIVE, false, { move: true, env: { CAT_LATE: '1' } }), rLt = await go(load(RELEASE, 'ux-late'), false, { move: true, env: { CAT_LATE: '1' } });
    ok(Lt.code === 400 && /could not be read: cat: made up: a read error at its end — the file now stands whole at \S+ \(its size matched\); the move kept its source$/.test(Lt.error) && Lt.dest === BYTES && Lt.src === BYTES && rLt.code === 200 && rLt.src === null,
      `a reader that failed after the other machine's write took the name whole: «${Lt.error}», the file whole there, the move's source KEPT; RED: success, the source GONE`, { Lt, rLt });
    // 主开发 r6632 (2): THE FILE ROAD SAYS WHAT STANDS — a copy too, by its code; RED: the line as the race cure took it (the reader's words alone)
    const SAID_ALONE = anchored(FILES, /      \{ let why; try \{ why = await farEnd\(\); \} catch \(ce\) \{[^\n]*\n        if \(why\) throw Object\.assign\(new Error\(`\$\{why\} — the file now stands whole[^\n]*\n/, '      { const why = await readerFailed; if (why) throw new Error(why); }\n', 'the file road saying what stands');   // stale-pins: kept — the RED restores the taken line
    const Lc = await go(LIVE, false, { env: { CAT_LATE: '1' } }), rLc = await go(load(SAID_ALONE, 'laws-late-copy'), false, { env: { CAT_LATE: '1' } }), rLm = await go(load(SAID_ALONE, 'laws-late-move'), false, { move: true, env: { CAT_LATE: '1' } });
    ok(Lc.code === 400 && /a read error at its end — the file now stands whole at \S+ \(its size matched\)$/.test(Lc.error) && Lc.body.code === 'read_failed_after_landed' && Lc.dest === BYTES && rLc.code === 400 && /a read error at its end$/.test(rLc.error) && rLm.code === 400 && /a read error at its end$/.test(rLm.error) && rLm.src === BYTES && rLm.dest === BYTES,
      `the file road says what stands (主开发 r6632 (2)) — a copy: «${Lc.error}»; RED (the line as taken): «${rLc.error}», and a move «${rLm.error}» — the file whole there and the source kept, neither said`, { Lc, rLc, rLm });
    // r6513 (e): a link that drops in the middle on the way to THIS machine, no size known — its own end judges; RED: a short file under the name
    const Dr = await go(LIVE, true, { env: { ...NOSIZE, CAT_DROP: '1' } }), rDr = await go(load(RELEASE, 'ux-drop'), true, { env: { ...NOSIZE, CAT_DROP: '1' } });
    ok(Dr.code === 400 && /could not be read: Connection to h-from closed by remote host\.$/.test(Dr.error) && none(Dr) && rDr.code === 200 && rDr.dest === BYTES.slice(0, 3),
      `THIS machine, no size: a link that dropped after 3 bytes — «${Dr.error}», nothing takes the name; RED: success, a SHORT file («${rDr.dest}») under the name`, { Dr, rDr });
    const Dn = await go(LIVE, true, { dead: true, env: NOSIZE }), rDn = await go(load(RELEASE, 'ux-dead-nosize'), true, { dead: true, env: NOSIZE });
    ok(Dn.code === 400 && /^the copy's reader could not be started \(ENOENT\)$/.test(Dn.error) && none(Dn) && rDn.code === 200 && rDn.dest === '',
      `THIS machine: a reader that never started, no size read — its own words («${Dn.error}»), nothing takes the name; RED (the release's road): success, an EMPTY file under the name (its stream ends at once, empty)`, { Dn, rDn });
    // 主开发 r6632 (1): A CANCEL NEVER WAITS ON THE FAR SIDE — a far read that is stuck (it never writes, never ends; its link alive), the page's
    // Cancel after the reader started: answered at once and the reader ended by its handle — the ORDER of the two facts judges (the suite's own
    // end of the stuck child 1 s after the Cancel is a ceiling); RED (THIS machine, the race cure's line): no answer until that ceiling
    const CANCEL_WAITS = anchored(FILES, '(reader.readableEnded || reader.destroyed) && !(op && op.cancelAsked) ? readerFailed', 'reader.readableEnded || reader.destroyed ? readerFailed', 'the Cancel never awaited');   // stale-pins: kept — the RED restores the race cure's line
    const Cx = await go(LIVE, true, { stuck: true, cancel: true, env: { CAT_STUCK: '1' } }), rCx = await go(load(CANCEL_WAITS, 'laws-cancel-stuck'), true, { stuck: true, cancel: true, ceilingMs: RED_CEILING_MS, env: { CAT_STUCK: '1' } }), Co = await go(LIVE, false, { stuck: true, cancel: true, env: { CAT_STUCK: '1' } });
    // the laws unit's should (r6759): the answer now awaits THIS machine's partial's removal AFTER the far reader is ended by its handle, so the
    // reader's end and the answer may come in either order — the law (never a wait on the far side) is judged by the ceiling: none needed
    const answeredFirst = (r) => r.facts.includes('cancel') && r.facts.indexOf('answer') > r.facts.indexOf('cancel') && r.facts.includes('reader-end') && !r.facts.some((f) => f.startsWith('ceiling'));
    ok(answeredFirst(Cx) && Cx.code === 400 && Cx.kids.reader === true && none(Cx) && answeredFirst(Co) && Co.kids.reader === true && rCx.facts.includes('ceiling-reader') && rCx.facts.indexOf('ceiling-reader') < rCx.facts.indexOf('answer'),
      `a Cancel while the far read is stuck — THIS machine: «${Cx.error}» answered before the reader's end, the reader ended by its handle (${Cx.facts.join(' → ')}); another machine the same (${Co.facts.join(' → ')}); RED (the race cure's line): ${rCx.facts.join(' → ')}`, { Cx, rCx, Co });
    // r6632 (1), the far reader's END: its output over but its link hanging (the stand-in closes its output, marks it, then waits) — THIS
    // machine's road awaits the reader's end before the name: the Cancel ends that wait too; RED (that wait as taken): no answer until the ceiling
    const END_WAITS = anchored(FILES, '{ const why = await farEnd(); if (why) throw new Error(why); }   // unit X', '{ const why = await readerFailed; if (why) throw new Error(why); }   // unit X', 'the reader\'s end raced with the Cancel');   // stale-pins: kept — the RED restores the taken wait
    const Ce = await go(LIVE, true, { stuck: true, cancelOn: path.join(ROOT, 'cat-ends-live'), env: { CAT_ENDS_HANGS: path.join(ROOT, 'cat-ends-live') } }), rCe = await go(load(END_WAITS, 'laws-cancel-end'), true, { stuck: true, cancelOn: path.join(ROOT, 'cat-ends-red'), ceilingMs: RED_CEILING_MS, env: { CAT_ENDS_HANGS: path.join(ROOT, 'cat-ends-red') } });
    ok(Ce.facts.includes('far-stuck') && answeredFirst(Ce) && Ce.code === 400 && Ce.kids.reader === true && none(Ce) && rCe.facts.includes('far-stuck') && rCe.facts.includes('ceiling-reader') && rCe.facts.indexOf('ceiling-reader') < rCe.facts.indexOf('answer'),
      `a Cancel while the far reader's output is over but its link hangs — THIS machine: «${Ce.error}» answered before the reader's end (${Ce.facts.join(' → ')}); RED (the wait as taken): ${rCe.facts.join(' → ')}`, { Ce, rCe });
    // r6632 (1), the far WRITE: every byte sent, the other machine's sync stuck (the stand-in marks it), the page's Cancel once that mark
    // stands: answered at once and the writer ended by its handle, nothing under the name; RED (the Cancel of the write cut): no answer
    // until the suite's own end of the writer (1 s)
    const WRITE_WAITS = anchored(FILES, /cancelAsked\.then\(\(\) => reject\(new Error\(`cancelled while the other machine was still landing the file[^`]*`\)\)\); /, '', 'the Cancel of the far write');   // stale-pins: kept — the RED cuts it
    const Cw = await go(LIVE, false, { cancelOn: path.join(ROOT, 'sync-hang-live'), env: { SYNC_HANG: path.join(ROOT, 'sync-hang-live') } }), rCw = await go(load(WRITE_WAITS, 'laws-cancel-write'), false, { cancelOn: path.join(ROOT, 'sync-hang-red'), ceilingMs: RED_CEILING_MS, env: { SYNC_HANG: path.join(ROOT, 'sync-hang-red') } });
    const writeFirst = (r) => r.facts.includes('far-stuck') && r.facts.indexOf('answer') > r.facts.indexOf('cancel') && r.facts.indexOf('answer') < r.facts.indexOf('writer-end') && !r.facts.some((f) => f.startsWith('ceiling'));
    ok(writeFirst(Cw) && Cw.code === 400 && /^cancelled while the other machine was still landing the file: it stands whole at \S+ or not at all \(its size is tested there before its name\)$/.test(Cw.error) && Cw.kids.writer === true && Cw.dest === null
      && rCw.facts.includes('far-stuck') && rCw.facts.includes('ceiling-writer') && rCw.facts.indexOf('ceiling-writer') < rCw.facts.indexOf('answer'),
      `a Cancel while the other machine's write is stuck (every byte sent): «${Cw.error}», answered before the writer's end (${Cw.facts.join(' → ')}); RED (the Cancel of the write cut): ${rCw.facts.join(' → ')}`, { Cw, rCw });
    // the laws unit's should (r6759), S2: THIS machine's partial's removal HELD (a destination that hangs) during a Cancel of a stuck far read:
    // the far reader is ended by its handle while the removal still waits, then the answer; RED (the laws unit's order: the removal awaited in
    // the landing's catch, before the kill): the reader runs on until the suite's own ceiling
    const RM_FIRST = anchored(FILES, '        if (made) partGone = fs.promises.rm(part, { force: true }).catch(() => { });\n', '        if (made) await fs.promises.rm(part, { force: true }).catch(() => { });\n', 'the removal awaited before the kill');   // stale-pins: kept — the RED restores the laws unit's order
    const Hr = await go(LIVE, true, { stuck: true, cancel: true, holdRm: true, env: { CAT_STUCK: '1' } }), rHr = await go(load(RM_FIRST, 'shoulds-rm-first'), true, { stuck: true, cancel: true, holdRm: true, ceilingMs: RED_CEILING_MS, env: { CAT_STUCK: '1' } });
    const at = (r, f) => r.facts.indexOf(f);
    ok(at(Hr, 'rm-start') > at(Hr, 'cancel') && at(Hr, 'reader-end') > at(Hr, 'rm-start') && at(Hr, 'answer') > at(Hr, 'reader-end') && !Hr.facts.some((f) => f.startsWith('ceiling')) && Hr.kids.reader === true && none(Hr)
      && rHr.facts.includes('rm-start') && rHr.facts.includes('ceiling-reader') && at(rHr, 'ceiling-reader') < at(rHr, 'answer'),
      `a Cancel while THIS machine's partial's removal hangs: the far reader ended by its handle first (${Hr.facts.join(' → ')}); RED (the removal awaited before the kill): ${rHr.facts.join(' → ')}`, { Hr, rHr });
    // the laws unit's should (r6759), S1: a Cancel AFTER the other machine's write TOOK THE NAME whole (the far reader's output over, its link
    // hanging): the road HOLDS it (the page waits for the road's own answer) and says what stands, as a road a Cancel stopped says it; a move
    // keeps its source; RED (the laws unit's taken line): not held — the page says «Cancelled» and the bare words are dropped
    const HELD_TAKEN = anchored(FILES, /      if \(op\) op\.holdsCancel = true;\n      \{ let why; try \{ why = await farEnd\(\); \} catch \(ce\) \{[^\n]*\n        if \(why\)/, '      { const why = await farEnd(); if (why)', 'the far landing\'s Cancel held and said');   // stale-pins: kept — the RED restores the taken line
    const Lh = await go(LIVE, false, { stuck: true, move: true, afterWrite: true, cancelOn: path.join(ROOT, 'held-live'), env: { CAT_ENDS_HANGS: path.join(ROOT, 'held-live') } });
    const rLh = await go(load(HELD_TAKEN, 'shoulds-held'), false, { stuck: true, move: true, afterWrite: true, cancelOn: path.join(ROOT, 'held-red'), env: { CAT_ENDS_HANGS: path.join(ROOT, 'held-red') } });
    ok(Lh.facts.includes('held') && Lh.code === 400 && Lh.body.cancelled === true && /^landed 1 of 1 in \S+\/to: cancelled — b\.txt stands whole \(its size matched\); the move kept its source$/.test(Lh.error) && Lh.dest === BYTES && Lh.src === BYTES
      && rLh.facts.includes('not-held') && rLh.error === 'cancelled' && rLh.src === BYTES,
      `a Cancel after the other machine's write took the name: held, «${Lh.error}», the file there and the source both whole; RED (the taken line): ${rLh.facts.filter((f) => /held/.test(f)).join('')} — «${rLh.error}»`, { Lh, rLh });
    // 主开发 r6632 (4): THE SIZE PROBE's TWO FORMS ASKED APART; A STATED 0 WITH BYTES REFUSED — RED: the probe as the race cure took it
    const PROBE_TAKEN = anchored(FILES, 'then n=$(stat -L -c %s -- "$f" 2>/dev/null); num "$n" || n=$(stat -L -f %z -- "$f" 2>/dev/null); num "$n" || { n=$(wc -c < "$f") || exit 1; n=$(echo $n); }; if [ "$n" = 0 ] && [ -f "$f" ]; then case $(head -c 1 -- "$f" | wc -c) in *1*) n=VS-SRC-ZERO-BYTES ;; esac; fi; echo "$n"; else', 'then stat -L -c %s -- "$f" 2>/dev/null || stat -L -f %z -- "$f" 2>/dev/null || wc -c < "$f"; else', 'the probe as taken');   // stale-pins: kept — the RED restores the taken probe
    for (const here of [true, false]) {
      const where = here ? 'THIS machine' : 'another machine';
      const Z = await go(LIVE, here, { env: { STAT_ZERO: '1' } }), rZ = await go(load(PROBE_TAKEN, `laws-zero-${here}`), here, { env: { STAT_ZERO: '1' } });
      ok(Z.code === 400 && /^the file \S+ states its size as 0 but has bytes \(a file its system writes as it is read\): nothing was copied$/.test(Z.error) && Z.body.code === 'size_zero_with_bytes' && none(Z) && rZ.code === 400 && (here ? /^transfer truncated/.test(rZ.error) : /^remote write failed/.test(rZ.error)) && none(rZ),
        `${where}: a file that states its size as 0 but has bytes — refused by name («${Z.error}»); RED (the probe as taken): «${rZ.error}»`, { Z, rZ });
    }
    const PF = path.join(ROOT, 'stat-f-premise.txt'); fs.writeFileSync(PF, BYTES);
    const fsForm = (cp.spawnSync(real('stat'), ['-L', '-f', '%z', '--', PF], { encoding: 'utf8' }).stdout || '').trim(), premise = fsForm !== '' && !/^\d+$/.test(fsForm);   // the RED's premise, measured: this runner's `-f` form answers text
    const Cf = await go(LIVE, false, { env: { STAT_C_FAIL: '1' } }), rCf = premise ? await go(load(PROBE_TAKEN, 'laws-stat-c-fail'), false, { env: { STAT_C_FAIL: '1' } }) : null;
    ok(Cf.code === 200 && Cf.dest === BYTES && (!premise || (rCf.code === 400 && /^the size of \S+ could not be read: nothing was copied$/.test(rCf.error) && none(rCf))),
      `another machine, a stat whose -c form fails: the size by wc (its answer read alone), the file lands whole${premise ? `; RED (the probe as taken — its -f text mixed with wc's number): «${rCf.error}»` : ''}`, { Cf, rCf });
    if (!premise) console.log(`  ⚠ SKIP the RED of a stat whose -c form fails — this runner's stat -f answers «${fsForm}» (no text to mix)`);
    // the class (r6632 (4)): RemoteFs.info asks its two forms apart too — a stat whose -c form fails: the size (by wc) and the binary sniff still
    // right; RED (info as taken): the -f text read as the size and the sniff's line shifted (a binary file said to be text)
    const RFS_REL = 'src/remote-fs.js', RFS_TEXT = fs.readFileSync(path.join(REPO, RFS_REL), 'utf8');
    const INFO_TAKEN = anchored(RFS_TEXT, 'then echo "dir"; sm "$f"; else echo "file"; sm "$f";', 'then echo "dir"; stat -c \'%s %Y\' "$f" 2>/dev/null || stat -f \'%z %m\' "$f"; else echo "file"; stat -c \'%s %Y\' "$f" 2>/dev/null || stat -f \'%z %m\' "$f";', 'info\'s two forms asked apart');   // stale-pins: kept — the RED restores the taken line
    const infoOf = (R, file) => { const s = scene({ STAT_C_FAIL: '1' }); return R.prototype.info.call({ _win: async () => null, _dev: async () => null, _host: () => ({}), _run: (h, cmd) => new Promise((resolve, reject) => cp.execFile('sh', ['-c', cmd], { env: s.e, encoding: 'utf8' }, (e, out, err) => (e ? reject(new Error(String(err || e.message))) : resolve(out)))) }, 'h-from', file); };
    const ITXT = path.join(ROOT, 'info-text.txt'), IBIN = path.join(ROOT, 'info-binary.bin'); fs.writeFileSync(ITXT, BYTES); fs.writeFileSync(IBIN, Buffer.from([1, 0, 2, 0, 3]));
    const iT = await infoOf(RFS, ITXT), iB = await infoOf(RFS, IBIN), RFS_TAKEN = premise ? require(MC.write(RFS_REL, INFO_TAKEN, 'laws-info-taken')).RemoteFs : null;
    const rIT = premise ? await infoOf(RFS_TAKEN, ITXT) : null, rIB = premise ? await infoOf(RFS_TAKEN, IBIN) : null;
    ok(iT.size === BYTES.length && iT.isBinary === false && !iT.isDirectory && iB.size === 5 && iB.isBinary === true && (!premise || (rIT.size !== BYTES.length && rIB.isBinary === false)),
      `RemoteFs.info, a stat whose -c form fails: a text file of ${iT.size} bytes (text), a binary file of ${iB.size} bytes (binary)${premise ? `; RED (info as taken): ${rIT.size} bytes, the binary file said to be ${rIB.isBinary ? 'binary' : 'TEXT'}` : ''}`, { iT, iB, rIT, rIB });
    // …and RemoteFs.stat (a file's Properties): its size by wc, the folder's du line where it belongs; RED (stat as taken): the size 0, du lost
    const STAT_TAKEN = anchored(RFS_TEXT, String.raw`okp() { case $1 in [0-9]*'|'[0-9]*'|'*) return 0 ;; esac; return 1; }; a=$(stat -c '%s|%Y|%A|%U|%G|%F' -- "$f" 2>/dev/null); okp "$a" || a=$(stat -f '%z|%m|%Sp|%Su|%Sg|%HT' -- "$f" 2>/dev/null); okp "$a" || { n=$(wc -c 2>/dev/null < "$f") && a="$(($n))|0||||" || a='0|0||||'; }; echo "$a"; `, String.raw`stat -c '%s|%Y|%A|%U|%G|%F' "$f" 2>/dev/null || stat -f '%z|%m|%Sp|%Su|%Sg|%HT' "$f"; `, 'stat\'s two forms asked apart');   // stale-pins: kept — the RED restores the taken line
    const statOf = (R, p, du) => { const s = scene({ STAT_C_FAIL: '1' }); return R.prototype.stat.call({ _win: async () => null, _dev: async () => null, _host: () => ({}), _run: (h, cmd) => new Promise((resolve, reject) => cp.execFile('sh', ['-c', cmd], { env: s.e, encoding: 'utf8' }, (e, out, err) => (e ? reject(new Error(String(err || e.message))) : resolve(out)))) }, 'h-from', p, du); };
    const SDIR = path.join(ROOT, 'stat-dir'); fs.mkdirSync(SDIR, { recursive: true }); fs.writeFileSync(path.join(SDIR, 'a.txt'), BYTES);
    const RFS_STAT_TAKEN = premise ? require(MC.write(RFS_REL, STAT_TAKEN, 'laws-stat-taken')).RemoteFs : null;
    const sF = await statOf(RFS, ITXT, false), sD = await statOf(RFS, SDIR, true), rSF = premise ? await statOf(RFS_STAT_TAKEN, ITXT, false) : null, rSD = premise ? await statOf(RFS_STAT_TAKEN, SDIR, true) : null;
    ok(sF.size === BYTES.length && sD.du > 0 && (!premise || (rSF.size !== BYTES.length && rSD.du === null)),
      `RemoteFs.stat, a stat whose -c form fails: a file's size ${sF.size}, a folder's du ${sD.du}${premise ? `; RED (stat as taken): the size ${rSF.size}, the du ${rSD.du}` : ''}`, { sF, sD, rSF, rSD });
    const PROC = '/proc/version';
    let procPlanted = false; try { procPlanted = fs.statSync(PROC).size === 0 && fs.readFileSync(PROC).length > 0; } catch { }
    if (!procPlanted) console.log('  ⚠ SKIP a file on THIS machine that states 0 with bytes — this runner has no /proc/version of that kind (the plant did not take)');
    else {
      const NO_ZERO = anchored(FILES, " if (srcSize === 0 && st.isFile() && await zeroHasBytes(safePath(src))) srcSaid = 'VS-SRC-ZERO-BYTES';", '', 'this machine\'s stated 0 asked for a byte');   // stale-pins: kept — the RED cuts the ask
      const Pz = await go(LIVE, false, { localSrc: true, srcPath: PROC }), rPz = await go(load(NO_ZERO, 'laws-proc'), false, { localSrc: true, srcPath: PROC });
      ok(Pz.code === 400 && Pz.body.code === 'size_zero_with_bytes' && none(Pz) && rPz.code === 400 && /^remote write failed/.test(rPz.error) && none(rPz),
        `a file on THIS machine that states 0 with bytes (${PROC}) sent to another machine — refused by name («${Pz.error}»); RED (the ask cut): «${rPz.error}»`, { Pz, rPz });
    }
    // 主开发 r6632 (5): EVERY REFUSAL OF THE FILE ROAD CARRIES ITS CODE — the page's words per code (src/lib/file-explorer-ops.js fsErrorText,
    // run here with the dictionaries): the English equal to the route's own `error`, zh and ja its own words; RED: the refusals as taken
    // (no code) — the page shows the English to every reader
    const OPS_TEXT = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8');
    const fnOf = (name) => { const i = OPS_TEXT.indexOf(`export function ${name}(`), j = OPS_TEXT.indexOf('\n}\n', i); return OPS_TEXT.slice(i + 'export '.length, j + 2); };
    const dictOf = async (lang) => { const f = path.join(ROOT, `dict-${lang}.mjs`); fs.copyFileSync(path.join(REPO, `src/lib/i18n-${lang}.js`), f); return (await import(f)).default; };
    const DICTS = { en: {}, zh: await dictOf('zh'), ja: await dictOf('ja') };
    const tOf = (lang) => (s, p) => { let x = Object.prototype.hasOwnProperty.call(DICTS[lang], s) ? DICTS[lang][s] : s; if (p) x = x.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)); return x; };
    const pageSays = (lang, body) => new Function('t', `${fnOf('fsErrorText')}\nreturn fsErrorText;`)(tOf(lang))(body);
    const coded = [['src_gone', await go(LIVE, false, { gone: true })], ['src_gone', await go(LIVE, true, { gone: true, move: true })], ['src_dangling', await go(LIVE, true, { dangling: true })], ['src_dangling', await go(LIVE, false, { dangling: true, move: true })],
      ['size_unknown', await go(LIVE, false, { env: NOSIZE })], ['size_unknown', await go(LIVE, false, { env: NOSIZE, move: true })], ['move_size_unknown', await go(LIVE, true, { env: NOSIZE, move: true })],
      ['size_zero_with_bytes', await go(LIVE, true, { env: { STAT_ZERO: '1' } })], ['size_zero_with_bytes', await go(LIVE, false, { env: { STAT_ZERO: '1' }, move: true })], ['read_failed_after_landed', Lc], ['read_failed_after_landed', Lt],
      ['dest_is_folder', await go(LIVE, true, { standDir: true })], ['dest_is_folder', await go(LIVE, false, { standDir: true, move: true })], ['path_not_rooted', await go(LIVE, true, { srcPath: 'not-rooted/a.txt' })]];
    const Dn5 = await go(LIVE, true, { unreadable: true }), Dm5 = await go(LIVE, false, { unreadable: true, move: true });
    if (Dn5.planted && Dm5.planted) coded.push(['src_denied', Dn5], ['src_denied', Dm5]); else console.log('  ⚠ SKIP the page\'s words for «may not be read there» — this runner reads a 000 file (the plant did not take)');
    const said = coded.map(([code, r]) => ({ code, got: r.body.code, error: r.error, en: pageSays('en', r.body), zh: pageSays('zh', r.body), ja: pageSays('ja', r.body) }));
    const NO_CODE = anchored(FILES, 'const refuse = (code, error, params = {}) => res.status(400).json({ error, code, params: { src, move: !!move, ...params } });', 'const refuse = (code, error) => res.status(400).json({ error });', 'the refusals\' codes');   // stale-pins: kept — the RED takes the codes out
    const rNc = await go(load(NO_CODE, 'laws-no-code'), false, { gone: true }), rNcZh = pageSays('zh', rNc.body);
    ok(said.every((x) => x.got === x.code && x.en === x.error && x.zh !== x.en && x.ja !== x.en && x.zh.includes(x.error.includes(' — the file now stands whole') ? 'cat: made up' : x.code === 'path_not_rooted' ? 'not-rooted' : '/') && x.ja.includes(x.code === 'path_not_rooted' ? 'not-rooted' : '/')) && rNc.code === 400 && !rNc.body.code && rNcZh === rNc.error,
      `each refusal of the file road by its code, the page's English equal to the route's own, zh and ja its own words (${said.length}: ${[...new Set(said.map((x) => x.code))].join(', ')}) — e.g. «${said[0].zh}» / «${said[0].ja}»; RED (no code, in a copy): the zh page shows «${rNcZh}»`, said.filter((x) => !(x.got === x.code && x.en === x.error && x.zh !== x.en && x.ja !== x.en)));
  }
  legLog('⑦ 主开发 r6846 (the follow of the 2.369.427 cure): ON THE OTHER MACHINE the partial is the call\'s own (`<name>.vs-partial-<tag>`, the tag made here and handed quoted) — a person\'s own `<name>.vs-partial` is never written nor removed; two copies of one name at once never take each other\'s');
  {
    const BYTES = 'the copy\'s bytes\n'.repeat(64), MINE = 'the person\'s own file, named so\n';
    const BARE = load(anchored(FILES, 'const part = `${destPath}${PARTIAL_SUFFIX}-${partTag()}`;', 'const part = destPath + PARTIAL_SUFFIX;', 'the far partial bare (2.369.427)'), 'ptag-bare');   // stale-pins: kept — the RED restores 2.369.427's bare partial
    const turn = () => new Promise((r) => setTimeout(r, 25));
    const at = (f) => (fs.existsSync(f) && fs.lstatSync(f).isFile() ? fs.readFileSync(f, 'utf8') : null);
    const fileScene = (env = {}) => { const s = scene(env), src = path.join(s.d, 'from', 'a.txt'), dest = path.join(s.d, 'to', 'b.txt'); fs.mkdirSync(path.dirname(src)); fs.mkdirSync(path.dirname(dest)); fs.writeFileSync(src, BYTES); return { s, src, dest, to: path.dirname(dest) }; };
    // (1) a person's own `b.txt.vs-partial` beside the copy there: after a landing copy, and after a failed one (its reader fails)
    const mine = async (cht, env = {}) => {
      const f = fileScene(env); fs.writeFileSync(f.dest + '.vs-partial', MINE);
      const res = await transfer(cht, f.s, { src: f.src, dest: f.dest });
      return { code: res.code, error: String((res.body && res.body.error) || ''), dest: at(f.dest), mine: at(f.dest + '.vs-partial'), parts: left(f.to, /\.vs-partial-/), quoted: ((bp) => !!bp && /cat > "\$p"/.test(bp.script) && bp.args.some((a) => /\/to\/b\.txt\.vs-partial-[0-9]+-[a-z0-9]+-[a-z0-9]*$/.test(a)))(builtParts(f.s.cmds().split('\n')[0])) };
    };
    const m1 = await mine(LIVE), m2 = await mine(LIVE, { CAT_FAIL: '1' }), r1 = await mine(BARE), r2 = await mine(BARE, { CAT_FAIL: '1' });
    ok(m1.code === 200 && m1.dest === BYTES && m1.mine === MINE && !m1.parts.length && m1.quoted && m2.code === 400 && /could not be read: cat: made up: Input\/output error$/.test(m2.error) && m2.dest === null && m2.mine === MINE && !m2.parts.length
      && r1.code === 200 && r1.mine === null && r2.code === 400 && r2.mine === null,
      `a person's own b.txt.vs-partial there: byte for byte after a landing copy (its partial the call's own, handed to the other machine as one argument) and after a failed one («${m2.error}»); RED (2.369.427's bare partial, in a copy): the landing copy TOOK it, the failed one REMOVED it`, { m1, m2, r1, r2 });
    // (2) two copies of ONE name at once: B — the one that lands — in flight, its read held before its first byte and its write there
    // started; A, the same name, a link that drops after 3 bytes: that write fails there and removes its partial; then B's read goes on
    const two = async (cht) => {
      const f = fileScene(), H = path.join(f.s.d, 'hold-b');
      try {
        const pB = transfer(cht, { ...f.s, e: { ...f.s.e, CAT_HOLD: H } }, { src: f.src, dest: f.dest });
        let i = 0; while (!left(f.to, /\.vs-partial/).length && i < 400) { await turn(); i++; }   // the fact awaited (B's partial made there), a ceiling of turns
        const made = left(f.to, /\.vs-partial/);
        const A = await transfer(cht, { ...f.s, e: { ...f.s.e, CAT_DROP: '1' } }, { src: f.src, dest: f.dest });
        const afterA = left(f.to, /\.vs-partial/);
        fs.writeFileSync(H, '');   // B's read goes on
        const B = await pB;
        return { made, afterA, a: { code: A.code, error: String((A.body && A.body.error) || '') }, code: B.code, error: String((B.body && B.body.error) || ''), dest: at(f.dest), left: left(f.to, /\.vs-partial/) };
      } finally { try { fs.writeFileSync(H, ''); } catch { } }
    };
    const t1 = await two(LIVE), t0 = await two(BARE);
    ok(t1.made.length === 1 && t1.a.code === 400 && /Connection to h-from closed by remote host\.$/.test(t1.a.error) && JSON.stringify(t1.afterA) === JSON.stringify(t1.made) && t1.code === 200 && t1.dest === BYTES && !t1.left.length
      && t0.made.length === 1 && t0.a.code === 400 && !t0.afterA.length && t0.code === 400 && t0.dest === null,
      `two copies of one name at once there: the failed one («${t1.a.error}») removed only its own partial — the other's stood through it and LANDED whole, nothing left; RED (2.369.427's bare partial, in a copy): the failed one's «rm» took the other's partial — it FAILED («${t0.error}»)`, { t1, t0 });
  }
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
{ const end = Date.now(); console.log(`  NOTE legs (ms): ${LEGS.map(([n, at], i) => `${n} ${(LEGS[i + 1] ? LEGS[i + 1][1] : end) - at}`).join(' · ')}`); }
report();
