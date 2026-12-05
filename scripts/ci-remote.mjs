#!/usr/bin/env node
// ci-remote.mjs — run (a slice of) the HEAVY tier on a second machine (lane heavy-runner-aidev, 2026-10-13; the
// owner: "你可以先扔到AIDev里跑？那边内存还有不少吧"). An integration splits its affected heavy across the hub and
// the test box: `--shard 1/2` locally (its --list fed to ci.mjs --only), `--shard 2/2` here, both logs in the report.
//
//   node /abs/path/scripts/ci-remote.mjs --host aidev --snapshot <tree> [--range <base>..<head>] [--shard k/n]
//        [--only a,b] [--lanes N] [--log <file>] [--exit <file>] [--keep] [--dirty-ok]
//   node /abs/path/scripts/ci-remote.mjs --snapshot <tree> --range <base>..<head> --shard 1/2 --list
//        ← the slice's names, comma-joined on stdout (the LOCAL half: ci.mjs --heavy --only=$(…))
//   node /abs/path/scripts/ci-remote.mjs --host aidev --batch desktop --lanes 8 --snapshot <tree> [--range <b>..<h>]
//        ← THE DESKTOP BATCH (lane ci-aidev-desktop-batch, design q-038 step ①; the owner 2026-10-14: 「你就用 aidev
//          跑吧」): the tree's SELF-HOSTED heavy suites (ci.mjs HOSTS: desktop + binary — xpra / Xvfb / x11vnc /
//          LibreOffice / a real binary; the rest is the Actions mirror's `--host=hosted` shards) on the box provisioned
//          by scripts/ci-provision-aidev.sh (system) + ci-remote-provision.sh (user); each lane with a PRIVATE HOME /
//          XDG_RUNTIME_DIR / session bus and no DISPLAY (ci.mjs laneEnv under <snap>/lanes), longest first, the serial
//          group in its own lane beside the floor suite (--serial-overlap=1), every suite line stamped with the box's
//          loadavg, a red re-run ONCE into the rerun ledger (<snap>/markers/reruns.jsonl, copied back). REFUSED (2) on
//          a box whose measured GTK row (provision's $CI_ROOT/gtk-row.json) the tree's scripts/fixtures/gtk-rows.json
//          does not carry — the pixel suites read that row, so a box the tree has no row for would judge nothing.
//
// STANDALONE ON PURPOSE: it is run by absolute path from a tree that may not contain it, against a <tree> that may
// predate it. The selection is the TREE's own ci.mjs (its SUITES, affectedSuites over its git, shardPlan's FNV split,
// previousTimings for longest-first), so the hub's half and this half cut the same list. The box runs the tree's
// ci.mjs with --only=<slice> --sha=<head>: a PARTIAL marker (never the tier's verdict) under its own marker dir.
//
// On the box (provisioned by scripts/ci-remote-provision.sh) everything lives under /var/tmp/vibespace-ci:
//   snap-<sha9>-<k>of<n>/tree   a git worktree of repo/ at the tree's HEAD (its commits shipped as a bundle) + node_modules → repo's
//                      /home /run   a private HOME and XDG_RUNTIME_DIR (0700); a private session bus. TMPDIR stays
//                      /tmp: scratch roots ARE /tmp/vs-* (endDaemonsOf refuses any other root, the reaper judges only
//                      those — measured: TMPDIR under the snap red test-agentd-dial + test-ci-heavy-launch, 2026-10-13)
//                      /markers /ci.log /rc   the run's marker, its whole log, its exit code
// The LOAD RULE is the box's own (MemAvailable ≥ 40 GB ⇒ 4 lanes, ≥ 25 ⇒ 2, else 1; --batch: ≥ 40 ⇒ 8, ≥ 25 ⇒ 4, else
// 2 — the batch's lanes are a desktop each, measured ≤ 3 GB at peak, see the run's memory line; --lanes overrides),
// printed, and the run's lowest MemAvailable is printed at its end (sampled every 10 s).
// The log STREAMS back (every line also to --log); the marker + log are copied to <tree>/data/ci-heavy/remote/.
// TEARDOWN: every process of the run carries VIBESPACE_CI_REMOTE_RUN=<id>; after the run — and when this process
// is interrupted — each one still alive (by that env or a cwd / argv under the snap) is TERMed, then KILLed, and named.
// Exit: the remote ci.mjs's code (0 green · 1 red · 3/4 no verdict) · 2 refused here · 5 the box unreachable /
// not provisioned. Gate: scripts/test-ci-remote.mjs.
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const CI_ROOT = '/var/tmp/vibespace-ci';
const HERE = path.dirname(new URL(import.meta.url).pathname);

// PURE: the box's own LOAD RULE (the hub's, scaled to what the box has free).
export function loadRule(availGb, { batch = false } = {}) { return batch ? (availGb >= 40 ? 8 : availGb >= 25 ? 4 : 2) : (availGb >= 40 ? 4 : availGb >= 25 ? 2 : 1); }
export const BATCHES = Object.freeze({ desktop: 'self' }); // --batch <name> → the ci.mjs HOSTS set it runs

export function parseArgs(argv) {
  const o = { host: null, snapshot: null, range: null, shard: null, only: null, lanes: null, log: null, exit: null, keep: false, list: false, dirtyOk: false, batch: null };
  const val = (i, a) => (a.includes('=') ? a.slice(a.indexOf('=') + 1) : argv[i + 1]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], k = a.replace(/^--/, '').split('=')[0];
    if (['keep', 'list', 'dirty-ok'].includes(k)) { o[k === 'dirty-ok' ? 'dirtyOk' : k] = true; continue; }
    if (!['host', 'snapshot', 'range', 'shard', 'only', 'lanes', 'log', 'exit', 'batch'].includes(k)) throw new Error(`unknown argument '${a}'`);
    const v = val(i, a); if (!a.includes('=')) i++;
    if (v === undefined || v === '') throw new Error(`--${k} needs a value`);
    o[k] = v;
  }
  if (o.shard !== null) {
    const m = /^(\d+)\/(\d+)$/.exec(o.shard); const i = m && Number(m[1]), n = m && Number(m[2]);
    if (!m || n < 1 || i < 1 || i > n) throw new Error(`--shard wants <k>/<n> with 1 ≤ k ≤ n (got '${o.shard}')`);
    o.shard = { i, n };
  }
  if (o.only !== null) o.only = o.only.split(',').map((x) => x.trim()).filter(Boolean);
  if (o.only && o.range) throw new Error('--only and --range do not combine (--only IS the selection)');
  if (o.batch !== null && !(o.batch in BATCHES)) throw new Error(`--batch wants ${Object.keys(BATCHES).join(' | ')} (got '${o.batch}')`);
  if (o.batch !== null && (o.only || o.shard)) throw new Error('--batch IS the selection (the self-hosted set, cut by --range when given) — it does not combine with --only or --shard');
  if (o.lanes !== null && !(Number.isInteger(Number(o.lanes)) && Number(o.lanes) >= 1)) throw new Error(`--lanes wants an integer ≥ 1 (got '${o.lanes}')`);
  if (!o.snapshot) throw new Error('--snapshot <tree> is required');
  if (!o.list && !o.host) throw new Error('--host <ssh alias> is required (or --list)');
  return o;
}

// The slice, cut by the TREE's ci.mjs. `mod` = that module (an import of <tree>/scripts/ci.mjs). Unknown --only
// names are refused loudly (ci.mjs would exit 2 on the box after a whole rsync). Order: longest-first by the
// newest timings in `timingDirs` (heavyGate's --only keeps the order it is given), unmeasured suites late-in-table first.
// A BATCH falls back to the tree's checked-in desktop times (ci.mjs batchTimings — scripts/fixtures/ci-shard-timings.json
// `desktop`) for a suite the box never ran: a new name (lane xpra-window-split: the parts of test-desktop-xpra-window) would
// otherwise start LAST, after every measured suite, and the batch's wall would be the others' plus the longest part.
export function selectSlice(mod, { tree, range = null, shard = null, only = null, timingDirs = [], changed, batch = null } = {}) {
  let all = mod.SUITES.filter((s) => s.tier === 'heavy');
  let picked = all, summary = `[ci-remote] the full heavy tier: ${all.length} suites`;
  if (batch) {
    // the tree's OWN host rule cuts the batch (a tree that predates it has none: refused — never a guessed list)
    if (typeof mod.hostFilter !== 'function') throw new Error(`--batch ${batch}: this tree's scripts/ci.mjs has no HOSTS rule (hostFilter) — it predates the desktop batch`);
    const sourceOf = (name) => { try { return fs.readFileSync(path.join(tree, 'scripts', name + '.mjs'), 'utf-8'); } catch { return ''; } };
    const n = all.length;
    all = mod.hostFilter(all, BATCHES[batch], { sourceOf });
    picked = all;
    summary = `[ci-remote] --batch ${batch}: the ${all.length} self-hosted heavy suites of ${n} (ci.mjs HOSTS: ${BATCHES[batch]}; the other ${n - all.length} are the mirror's --host=hosted shards)`;
  }
  if (only) {
    const bad = only.filter((n) => !all.some((s) => s.name === n));
    if (bad.length) throw new Error(`--only: not a heavy suite in this tree: ${bad.join(', ')}`);
    picked = only.map((n) => all.find((s) => s.name === n));
    summary = `[ci-remote] --only: ${picked.length} suites`;
  } else if (range) {
    const a = mod.affectedSuites({ range, suites: all, root: tree, changed });
    picked = a.selected; summary = (batch ? summary + '\n' : '') + a.summary;
  }
  let serial = [];
  if (shard) {
    const sourceOf = (name) => { try { return fs.readFileSync(path.join(tree, 'scripts', name + '.mjs'), 'utf-8'); } catch { return ''; } };
    const plan = mod.shardPlan(picked, shard.n, { sourceOf });
    serial = plan.serial.filter((n) => plan.shards[shard.i - 1].some((s) => s.name === n));
    summary += `\n[ci-remote] shard ${shard.i}/${shard.n}: ${plan.shards[shard.i - 1].length} of ${picked.length}` + (plan.serial.length ? ` (the serial group ${plan.serial.join(', ')} is shard 1's)` : '');
    picked = plan.shards[shard.i - 1];
  }
  const timings = {};
  for (const d of timingDirs) { const t = mod.previousTimings(d); for (const k of Object.keys(t)) if (!(k in timings)) timings[k] = t[k]; }
  const table = batch && typeof mod.batchTimings === 'function' ? mod.batchTimings(tree) : null;
  if (table) for (const k of Object.keys(table)) if (!(k in timings) && typeof table[k] === 'number') timings[k] = table[k];
  const idx = new Map(all.map((s, i) => [s.name, i]));
  const names = picked.map((s) => s.name).sort((a, b) => ((timings[b] ?? -1) - (timings[a] ?? -1)) || (idx.get(b) - idx.get(a)));
  return { names, summary, serial, total: all.length, measured: names.filter((n) => n in timings).length };
}

const git = (tree, args) => { const r = spawnSync('git', ['-C', tree, ...args], { encoding: 'utf-8' }); return r.status === 0 ? r.stdout.trim() : null; };
const sh = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const SSH = (host) => ['-o', 'BatchMode=yes', '-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=6', host];

// The remote half. TEARDOWN is its own script so a local interrupt can run it on a second connection.
/** The teardown's SESSION PASS (主开发 r8969): every process whose session id is the run's recorded leader, read from ONE stream of
 *  every stat (grep -s skips a process gone since the glob's expansion). An awk handed the file names ends on the first one it
 *  cannot open — mawk, the test machines' awk: «If it fails to open, execution terminates with exit code 2» — so on a loaded machine
 *  a process that exited in that window left the whole session unnamed, never signalled. (主开发 r9000) THE PID IS THE FILE's: a
 *  process name may hold a line break, and its stat's second line begins with the name's rest — its first field is no pid (or a
 *  number that is another process's) — so grep prints each line after its file's name, the pid is read from that name, and only a
 *  whole number is named. `proc` is the leg's seam. → shell text */
export function sessionPass(rp, { proc = '/proc' } = {}) {
  return String.raw`grep -asH '' ${proc}/[0-9]*/stat 2>/dev/null | awk -v R=${rp} '{ i = index($0, "/stat:"); if (!i) next; p = substr($0, 1, i - 1); sub(/^.*\//, "", p); s = substr($0, i + 6); sub(/^.*\) /, "", s); split(s, f, " "); if (p ~ /^[0-9]+$/ && f[4] == R) print p " session" }'`;
}

export function teardownScript(snap, id, { graceS = 3 } = {}) {
  // B-1279 (主开发 r8052 / r8061) — WHAT IT MAY END ON A TEST MACHINE, AND BY WHAT IDENTITY. The processes of THIS run only, found
  // without opening any process's environment: (1) its SESSION — the run starts as `setsid bash run.sh`, and runScript records that
  // leader's pid and start (/proc stat field 22) in $S/run.pid: a process whose session id is that pid; (2) a process whose working
  // folder lies under the snapshot $S; (3) one naming $S/ in an argv element (the argv regex is written so its own argv does not
  // match it: "x[/]"). Each only when owned by this user and started at or after the run's recorded start. Each is signalled by its
  // pid AND that start, read again right before the signal: SIGTERM, a grace, then SIGKILL only to the processes TERMed that are
  // still the same. No record (a run before this file, or one whose record never landed): the session pass is skipped and said;
  // (2) and (3) are judged as before, each by its identity at the signal. Single passes over /proc (a fork per pid was 40 s on the
  // loaded hub); the run id stays in every child's env for its other readers, never read here.
  return String.raw`S=${sh(snap)}; ID=${sh(id)}; SRE=$(printf '%s' "$S" | sed 's/[].[*^$\\]/\\&/g')
RP=; RT=; [ -r "$S/run.pid" ] && read -r RP RT < "$S/run.pid"
case "$RP:$RT" in *[!0-9:]*|:*|*:) RP=; RT=;; esac
[ -n "$RP" ] || echo "[ci-remote] teardown: no record of the run's own start in $S/run.pid — its session is not judged"
start_of() { sed 's/^.*) //' "/proc/$1/stat" 2>/dev/null | cut -d' ' -f20; }
scan() {
  [ -n "$RP" ] && ${sessionPass('"$RP"')}
  find /proc/[0-9]*/cwd -maxdepth 0 \( -lname "$S" -o -lname "$S/*" \) 2>/dev/null | sed 's|^/proc/\([0-9]*\)/.*|\1 cwd|'
  grep -lsz -e "$SRE[/]" /proc/[0-9]*/cmdline | sed 's|^/proc/\([0-9]*\)/.*|\1 argv|'
}
n=0; TERMED=; list=$(scan | awk '!seen[$1]++')
while read -r p how; do [ -n "$p" ] && [ "$p" != "$$" ] && [ -O "/proc/$p" ] || continue
  st=$(start_of "$p"); [ -n "$st" ] || continue; [ -z "$RT" ] || [ "$st" -ge "$RT" ] || continue
  echo "[ci-remote] teardown: $p $(tr '\0' ' ' < /proc/$p/cmdline 2>/dev/null | cut -c1-100) (by $how)"
  [ "$(start_of "$p")" = "$st" ] && kill -TERM "$p" 2>/dev/null && { n=$((n+1)); TERMED="$TERMED $p:$st"; }
done <<< "$list"
if [ "$n" -gt 0 ]; then sleep ${Number(graceS)}; k=0
  for e in $TERMED; do p=$(echo "$e" | cut -d: -f1); st=$(echo "$e" | cut -d: -f2)
    [ "$(start_of "$p")" = "$st" ] && kill -KILL "$p" 2>/dev/null && k=$((k+1)); done
  echo "[ci-remote] teardown: $n process(es) TERMed, $k still alive KILLed"; else echo "[ci-remote] teardown: no process of the run left"; fi
`;
}

export function runScript({ snap, id, names, head, lanes, ciRoot = CI_ROOT, lockWaitMs = 2 * 3600e3, batch = null }) {
  return `set -u; S=${sh(snap)}; CI=${sh(ciRoot)}; ID=${sh(id)}
mkdir -p "$S/home" "$S/run" "$S/markers" && chmod 700 "$S/run" || exit 5
ln -sfn "$CI/repo/node_modules" "$S/tree/node_modules"
avail=$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo)
lanes=${lanes ? Number(lanes) : batch ? `$(if [ $avail -ge 40 ]; then echo 8; elif [ $avail -ge 25 ]; then echo 4; else echo 2; fi)` : `$(if [ $avail -ge 40 ]; then echo 4; elif [ $avail -ge 25 ]; then echo 2; else echo 1; fi)`}
echo "[ci-remote] $(hostname): LOAD RULE — \${avail} GB available, load $(cut -d' ' -f1 /proc/loadavg), $(nproc) cpus ⇒ VIBESPACE_CI_LANES=$lanes${lanes ? ' (--lanes)' : ''}"
: > "$S/ci.log"; echo running > "$S/rc"
cat > "$S/run.sh" <<RUN
cd "$S/tree" || exit 5
env -i HOME="$S/home" PATH="$S/tree/data/bin:$CI/bin:/usr/local/bin:/usr/bin:/bin" LANG=C.UTF-8 TERM=dumb USER="\\$USER" LOGNAME="\\$USER" SHELL=/bin/bash \\\\
  XDG_RUNTIME_DIR="$S/run" TMPDIR=/tmp VIBESPACE_SKIP_AGENT_HOOKS=1 VIBESPACE_CI_DIR_SWEEP=off VIBESPACE_CI_LANES=$lanes VIBESPACE_CI_REMOTE_RUN="$ID" \\\\
  VIBESPACE_AB_BASE="$CI/tools/ab-0.38.1/node_modules/agent-browser/bin/agent-browser-linux-x64" GDK_BACKEND=x11 QT_QPA_PLATFORM=xcb NO_UPDATE_NOTIFIER=1 npm_config_update_notifier=false \\\\
  ${batch ? 'VIBESPACE_CI_LANE_ROOT="$S/lanes" ' : ''}dbus-run-session -- node scripts/ci.mjs --heavy --only=${names.join(',')} --sha=${head} --markers="$S/markers" --lock="$CI/heavy.lock" --lock-wait-ms=${lockWaitMs}${batch ? ' --serial-overlap=1' : ''} < /dev/null
echo \\$? > "$S/rc"
RUN
setsid bash "$S/run.sh" >> "$S/ci.log" 2>&1 < /dev/null &
RUNPID=$!; T0=$(date +%s)
echo "$RUNPID $(sed 's/^.*) //' /proc/$RUNPID/stat 2>/dev/null | cut -d' ' -f20)" > "$S/run.pid"   # B-1279: the run's session leader and its start — the teardown's record
( while kill -0 $RUNPID 2>/dev/null; do awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo; sleep 10; done ) > "$S/mem.log" 2>/dev/null &
tail -n +1 --pid=$RUNPID -F "$S/ci.log" 2>/dev/null
echo "[ci-remote] memory: MemAvailable lowest $(sort -n "$S/mem.log" | head -n 1) GB over the run (\${avail} GB at its start, $(wc -l < "$S/mem.log") samples) · wall $(( $(date +%s) - T0 ))s at $lanes lanes"
${teardownScript(snap, id)}
echo "[ci-remote] rc=$(cat "$S/rc")"
`;
}

function rsync(args) { return spawnSync('rsync', args, { encoding: 'utf-8' }); }

// PURE: a box's measured GTK row (scripts/ci-provision-aidev.sh's JSON) against the tree's rows (keyed by GTK major.minor).
export function gtkRowVerdict(boxJson, rows) {
  let box = null; try { box = JSON.parse(boxJson); } catch { }
  if (!box || !box.gtk) return { ok: false, why: 'no measured GTK row on the box — run scripts/ci-provision-aidev.sh there (its gtk-row step writes it)' };
  const key = String(box.gtk).split('.').slice(0, 2).join('.');
  const row = rows && rows[key];
  const FIELDS = ['calculator', 'calcSize2x', 'calcMin2x', 'calcButtonBound', 'pushButtonRole']; // what the suites judge by (calcMinFirst2x is a ~0.2 s transient: printed, not compared)
  const measured = JSON.stringify(Object.fromEntries(['gtk', 'atspi', ...FIELDS, 'calcMinFirst2x'].map((k) => [k, box[k]])));
  if (!row) return { ok: false, why: `the box's GTK ${box.gtk} has NO row in the tree's scripts/fixtures/gtk-rows.json — the pixel suites would have nothing to judge by; check the measured row in under "${key}": ${measured}` };
  const bad = FIELDS.filter((k) => JSON.stringify(row[k]) !== JSON.stringify(box[k]));
  if (bad.length) return { ok: false, why: `the box's measured GTK row disagrees with the tree's "${key}" row on ${bad.join(', ')} — box ${measured} vs tree ${JSON.stringify(row)}` };
  return { ok: true, why: `GTK row "${key}" — the box's measured calculator ${box.calculator} (2× window ${row.calcSize2x.join('×')}, minimum ${row.calcMin2x.join('×')}, ${row.calcButtonBound ? 'button' : 'text'}-bound) and AT-SPI "${row.pushButtonRole}" match the tree's` };
}
function readTreeRows(tree) { try { return JSON.parse(fs.readFileSync(path.join(tree, 'scripts', 'fixtures', 'gtk-rows.json'), 'utf-8')).rows; } catch { return null; } }

// the --exit file is written on EVERY outcome — a refusal (2) or an unreachable box (5) too, never an empty file a driver
// has to guess about (the batch driver read nothing when a GTK-row refusal returned before the last line)
let exitPath = null, exitWritten = false;
async function main(argv) {
  let o;
  try { o = parseArgs(argv); } catch (e) { console.error('✗ ' + e.message); return 2; }
  exitPath = o.exit ? path.resolve(o.exit) : null;
  const tree = path.resolve(o.snapshot);
  if (!fs.existsSync(path.join(tree, 'scripts', 'ci.mjs'))) { console.error(`✗ ${tree} has no scripts/ci.mjs`); return 2; }
  const head = git(tree, ['rev-parse', 'HEAD']);
  if (!head) { console.error(`✗ ${tree} is not a git tree (the range and the marker's sha are read from its git)`); return 2; }
  const mod = await import(pathToFileURL(path.join(tree, 'scripts', 'ci.mjs')).href);
  const common = git(tree, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  const timingDirs = [path.join(tree, 'data', 'ci-heavy', 'remote'), path.join(tree, 'data', 'ci-heavy'), ...(common ? [path.join(path.dirname(common), 'data', 'ci-heavy')] : [])];
  let sel;
  try { sel = selectSlice(mod, { tree, range: o.range, shard: o.shard, only: o.only, timingDirs, batch: o.batch }); } catch (e) { console.error('✗ ' + e.message); return 2; }
  if (o.list) { console.error(sel.summary); process.stdout.write(sel.names.join(',') + '\n'); return 0; }
  const dirty = git(tree, ['status', '--porcelain', '--untracked-files=no']);
  if (dirty && !o.dirtyOk) { console.error(`✗ ${tree} is DIRTY — a marker for ${head.slice(0, 9)} would not describe what ran (commit, or --dirty-ok: no marker is copied back)`); return 2; }
  const t0 = Date.now();
  const logFd = o.log ? fs.openSync(path.resolve(o.log), 'a') : null;
  const out = (s) => { process.stdout.write(s); if (logFd !== null) fs.writeSync(logFd, s); };
  out(sel.summary.split('\n').slice(-2).join('\n') + `\n[ci-remote] ${sel.names.length} suites for ${head.slice(0, 9)} on ${o.host} (${sel.measured} ordered by a measured time, longest first)\n`);
  if (!sel.names.length) { out('[ci-remote] nothing selected — nothing to run\n'); return 0; }
  const tag = o.shard ? `${o.shard.i}of${o.shard.n}` : o.batch ? `batch-${o.batch}` : (o.only ? 'only' : 'all');
  const id = `${head.slice(0, 9)}-${tag}-${crypto.randomBytes(3).toString('hex')}`;
  const snap = `${CI_ROOT}/snap-${head.slice(0, 9)}-${tag}`;
  // 1. the box: provisioned? its lock vs the tree's (a newer lock ⇒ npm ci in the box's repo first)
  const probe = spawnSync('ssh', [...SSH(o.host), `test -x ${CI_ROOT}/bin/node && test -d ${CI_ROOT}/repo/node_modules && cat ${CI_ROOT}/repo/.lock-sha`], { encoding: 'utf-8' });
  if (probe.status !== 0) { out(`✗ ${o.host}: not reachable or not provisioned (${(probe.stderr || '').trim().slice(0, 200) || 'rc ' + probe.status}) — ssh ${o.host} 'bash -s' < ${path.join(HERE, 'ci-remote-provision.sh')}\n`); return 5; }
  if (o.batch) {
    // THE GTK ROW (B-4260): the pixel suites read the tree's measured row for the box's GTK (scripts/fixtures/gtk-rows.json);
    // the box measured its own at provision ($CI_ROOT/gtk-row.json). Disagreeing ⇒ refused before a snapshot is shipped.
    const boxRow = spawnSync('ssh', [...SSH(o.host), `cat ${CI_ROOT}/gtk-row.json`], { encoding: 'utf-8' });
    const verdict = gtkRowVerdict(boxRow.status === 0 ? boxRow.stdout : '', readTreeRows(tree));
    if (!verdict.ok) { out(`✗ ${o.host}: ${verdict.why}\n`); return 2; }
    out(`[ci-remote] ${o.host}: ${verdict.why}\n`);
  }
  const lock = crypto.createHash('sha256').update(fs.readFileSync(path.join(tree, 'package-lock.json'))).digest('hex').slice(0, 16);
  if (probe.stdout.trim() !== lock) {
    out(`[ci-remote] ${o.host}: package-lock ${probe.stdout.trim()} ≠ the tree's ${lock} — npm ci in ${CI_ROOT}/repo first\n`);
    const r1 = rsync(['-a', path.join(tree, 'package.json'), path.join(tree, 'package-lock.json'), `${o.host}:${CI_ROOT}/repo/`]);
    const r2 = r1.status === 0 && spawnSync('ssh', [...SSH(o.host), `cd ${CI_ROOT}/repo && PATH=${CI_ROOT}/bin:$PATH npm ci --no-audit --no-fund > ${CI_ROOT}/logs/npm-ci.log 2>&1 && echo ${lock} > .lock-sha`], { encoding: 'utf-8' });
    if (!r2 || r2.status !== 0) { out(`✗ ${o.host}: npm ci failed (${CI_ROOT}/logs/npm-ci.log)\n`); return 5; }
  }
  // 2. the snapshot = a git WORKTREE of the box's clone at the tree's HEAD — not an rsync of files: the build's
  // censuses read `git ls-files` (measured: test-architecture §52a/id-branch-census die without a .git, 2026-10-13),
  // suites read the sha, old-object reads want history. The commits the box lacks travel as ONE bundle against every
  // ref its clone has that this tree has too (a lane = a few KB; 87 MB of files took 31 s to rsync).
  const ts = Date.now();
  const refs = spawnSync('ssh', [...SSH(o.host), `git -C ${CI_ROOT}/repo cat-file -e ${head}^{commit} 2>/dev/null && echo HAVE; git -C ${CI_ROOT}/repo for-each-ref --format='%(objectname)' refs/remotes refs/heads`], { encoding: 'utf-8' });
  let shipped = 'none (the box has the commit)';
  if (!/^HAVE$/m.test(refs.stdout || '')) {
    const not = [...new Set((refs.stdout || '').split('\n').filter((x) => /^[0-9a-f]{40}$/.test(x)))].filter((x) => git(tree, ['cat-file', '-e', x + '^{commit}']) !== null);
    const bf = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'vs-ci-remote-')), 'b.bundle');
    const mk = spawnSync('git', ['-C', tree, 'bundle', 'create', '-q', bf, 'HEAD', ...(not.length ? ['--not', ...not] : [])], { encoding: 'utf-8' });
    const fetch = mk.status === 0 && spawnSync('ssh', [...SSH(o.host), `mkdir -p ${CI_ROOT}/bundles && cat > ${CI_ROOT}/bundles/${id}.bundle && git -C ${CI_ROOT}/repo fetch -q ${CI_ROOT}/bundles/${id}.bundle HEAD && git -C ${CI_ROOT}/repo cat-file -e ${head}^{commit}; rc=$?; rm -f ${CI_ROOT}/bundles/${id}.bundle; exit $rc`], { input: fs.readFileSync(bf), encoding: 'utf-8' });
    shipped = `a bundle of ${mk.status === 0 ? fs.statSync(bf).size : '?'} B`;
    fs.rmSync(path.dirname(bf), { recursive: true, force: true });
    if (!fetch || fetch.status !== 0) { out(`✗ could not ship ${head.slice(0, 9)} to ${o.host}: ${((mk.stderr || '') + ((fetch && fetch.stderr) || '')).trim().slice(0, 300)}\n`); return 5; }
  }
  const wt = spawnSync('ssh', [...SSH(o.host), `mkdir -p ${sh(snap)} && { git -C ${CI_ROOT}/repo worktree remove --force ${sh(snap + '/tree')} 2>/dev/null; rm -rf ${sh(snap + '/tree')}; git -C ${CI_ROOT}/repo worktree prune; git -C ${CI_ROOT}/repo worktree add -q --detach ${sh(snap + '/tree')} ${head}; }`], { encoding: 'utf-8' });
  if (wt.status !== 0) { out(`✗ ${o.host}: git worktree add ${snap}/tree ${head.slice(0, 9)} failed: ${(wt.stderr || '').trim().slice(0, 300)}\n`); return 5; }
  // --dirty-ok: the tree's modified + untracked (not ignored) files on top (no marker comes back for a dirty tree)
  if (dirty) {
    const files = spawnSync('git', ['-C', tree, 'ls-files', '-z', '-m', '-o', '--exclude-standard'], { encoding: 'utf-8' }).stdout || '';
    const rd = files ? spawnSync('rsync', ['-a', '--from0', '--files-from=-', tree + '/', `${o.host}:${snap}/tree/`], { input: files, encoding: 'utf-8' }) : { status: 0 };
    if (rd.status !== 0) { out(`✗ rsync of the dirty files failed: ${(rd.stderr || '').trim().slice(0, 300)}\n`); return 5; }
  }
  out(`[ci-remote] ${o.host}:${snap}/tree = a worktree at ${head.slice(0, 9)} (shipped: ${shipped}${dirty ? ' + the dirty files' : ''}) in ${((Date.now() - ts) / 1000).toFixed(1)}s\n`);
  // 3. run, streaming; an interrupt here tears the run down on the box before this process exits
  const child = spawn('ssh', [...SSH(o.host), 'bash -s'], { stdio: ['pipe', 'pipe', 'pipe'] });
  child.stdin.end(runScript({ snap, id, names: sel.names, head, lanes: o.lanes, batch: o.batch }));
  let tail = '', stopping = false;
  const onData = (b) => { const s = b.toString(); out(s); tail = (tail + s).slice(-4096); };
  child.stdout.on('data', onData); child.stderr.on('data', onData);
  const stop = (sig) => {
    if (stopping) return; stopping = true;
    out(`\n[ci-remote] ${sig} — tearing the run down on ${o.host}\n`);
    const td = spawnSync('ssh', [...SSH(o.host), 'bash -s'], { input: teardownScript(snap, id), encoding: 'utf-8' });
    out(td.stdout || ''); child.kill('SIGTERM'); process.exit(sig === 'SIGINT' ? 130 : 143);
  };
  process.on('SIGINT', () => stop('SIGINT')); process.on('SIGTERM', () => stop('SIGTERM'));
  const sshRc = await new Promise((res) => child.on('close', (c) => res(c)));
  const m = /\[ci-remote\] rc=(\d+)\s*$/.exec(tail);
  const rc = m ? Number(m[1]) : 5;
  if (!m) out(`✗ the connection to ${o.host} ended without the run's exit code (ssh rc ${sshRc}) — the run may still be going: ${snap}/ci.log\n`);
  // 4. the results beside the tree's own markers (a partial marker for the shard + the whole log)
  const back = path.join(tree, 'data', 'ci-heavy', 'remote');
  fs.mkdirSync(back, { recursive: true });
  const stem = `${head}.${tag}.${o.host}`;
  rsync(['-a', `${o.host}:${snap}/ci.log`, path.join(back, stem + '.log')]);
  { // the verdict comes back only for a clean tree (a dirty one ran what no sha names); the evidence always does
    const tmp = fs.mkdtempSync(path.join(back, '.in-'));
    rsync(['-a', `${o.host}:${snap}/markers/`, tmp + '/']);
    if (!dirty) for (const f of fs.readdirSync(tmp)) { const x = /^[0-9a-f]{7,40}\.(green|red)$/.exec(f); if (x) fs.renameSync(path.join(tmp, f), path.join(back, `${stem}.${x[1]}`)); }
    if (fs.existsSync(path.join(tmp, 'reruns.jsonl'))) fs.renameSync(path.join(tmp, 'reruns.jsonl'), path.join(back, `${stem}.reruns.jsonl`)); // the rerun ledger
    if (fs.existsSync(path.join(tmp, 'fail-logs'))) { fs.rmSync(path.join(back, `${stem}.fail-logs`), { recursive: true, force: true }); fs.renameSync(path.join(tmp, 'fail-logs'), path.join(back, `${stem}.fail-logs`)); } // every failed run's whole output
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  if (!o.keep && m) spawnSync('ssh', [...SSH(o.host), `git -C ${CI_ROOT}/repo worktree remove --force ${sh(snap + '/tree')}; git -C ${CI_ROOT}/repo worktree prune`]);
  const secs = Math.round((Date.now() - t0) / 1000);
  out(`[ci-remote] ${o.host}${o.shard ? ` shard ${o.shard.i}/${o.shard.n}` : ''}: rc=${rc} in ${secs}s — results ${back}/${stem}.*${o.keep ? `, snapshot kept at ${o.host}:${snap}` : ''}\n`);
  if (o.exit) { fs.writeFileSync(path.resolve(o.exit), `rc=${rc} secs=${secs} host=${o.host} shard=${o.shard ? `${o.shard.i}/${o.shard.n}` : tag} head=${head.slice(0, 9)} suites=${sel.names.length}\n`); exitWritten = true; }
  return rc;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main(process.argv.slice(2)).then((c) => { if (exitPath && !exitWritten) try { fs.writeFileSync(exitPath, `rc=${c} (no run — refused or the box unreachable: see the log)\n`); } catch { } process.exit(c); }, (e) => { console.error('[ci-remote] crashed: ' + (e && e.stack || e)); process.exit(5); });
