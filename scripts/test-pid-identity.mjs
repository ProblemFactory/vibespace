#!/usr/bin/env node
// test-pid-identity — A PID IS NEVER AN IDENTITY (B-1cc6, lane pid-identity-census). src/proc-identity.js's table over a
// fixture /proc tree (same / recycled / gone / zombie / rebooted / no starttime / no /proc), the report-once rule, a
// MUTANT that signals on a bare pid (must turn this table red), and one REAL leg: a live scratch `sleep` whose stored
// record carries a wrong starttime is never signalled (pid-recycled + the journal line), the right one is.
// The census itself is test-architecture §85 (scripts/pid-identity-census.mjs). Fast, in-process, ~1 s.
// 主开发 r5980 / r5993 (B-346d find E): + THE KILL LAW IN A SUITE — a recycled pid's stand-in never signalled; the census of the
// law's class: none in a suite that starts the real driver, a ratchet that only falls outside it.
// B-5ee1 (lane pid-identity-close): + the sh twin vs_same_proc on a REAL scratch sleep (true / wrong / gone), the keeper's
// SHIPPED TWIN parity pin, the REAL keeper's stop over a stub child (true birth / wrong birth / legacy meta + rerecord),
// the serve record's birth through stop({killRecorded}), and mutant copies (compare nothing / signal an unprovable record).
import './scratch.mjs';
import { DRIVER as DOOR_NAMES } from './scratch.mjs';   // 主开发 r10069: the driver's door names, under a binding of this suite's own — it runs no driver, so it is no driver-door file (scripts/chrome-store-census.mjs DOOR_FILE)
import { SOCKET_BASE_PREFIX } from './scratch-run.mjs';   // the run socket folder's ONE prefix (never a /tmp literal here: test-ci-gate-tiers §6)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// 主开发 r9478 (a), B-1279 (test-start-scrub-debt): every PLANTED start below is built at run time from these pieces, so this
// file's own text holds no start (lane bl-ci's own suite's form); each planted text's value is the same at run time
const PL_SPAWN = 'sp' + 'awn';
const PL_DOOR_LAUNCH = 'doorLaunch' + 'Chrome';
const PL_EXEC_FILE = 'exec' + 'File';   // B-1279 (主开发 r9624): a planted start leaves the temp-folder count too
const PL_EXEC_FILE_SYNC = 'execFile' + 'Sync';   // B-1279 (主开发 r9624): a planted start leaves the temp-folder count too
let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pid-identity-'));
const root = path.join(tmp, 'proc');
const stat = (pid, comm, state, start) => {
  fs.mkdirSync(path.join(root, String(pid)), { recursive: true });
  const rest = [state, '1', pid, pid, '0', '-1', '4194560', '0', '0', '0', '0', '0', '0', '0', '0', '20', '0', '1', '0', String(start), '1000', '10'];
  fs.writeFileSync(path.join(root, String(pid), 'stat'), `${pid} (${comm}) ${rest.join(' ')}\n`);
};
fs.mkdirSync(path.join(root, 'sys/kernel/random'), { recursive: true });
fs.writeFileSync(path.join(root, 'sys/kernel/random/boot_id'), 'boot-A\n');
stat(4242, 'sl) eep', 'S', 1000); // a comm holding ") " — field 22 is counted from the LAST ')'
stat(4343, 'zomb', 'Z', 2000);
stat(4545, 'going', 'X', 3000); stat(4848, 'going', 'x', 3000);   // 主开发 r19368: ended and collected, its entry on the way out
// B-0bd4 U1 cure (主开发 r6991, the skeptic's should): a stat the kernel REFUSES to give (here a folder in its place: EISDIR, as a
// full file table answers EMFILE) and a stat line not understood — the judge says unknown, never gone
fs.mkdirSync(path.join(root, '4646', 'stat'), { recursive: true });
fs.mkdirSync(path.join(root, '4747'), { recursive: true }); fs.writeFileSync(path.join(root, '4747', 'stat'), 'x\n');
const noproc = path.join(tmp, 'noproc'); fs.mkdirSync(noproc);

function table(PI, label) {
  const o = { procRoot: root };
  const v = (rec, opts = o) => PI.judge(rec, opts).verdict;
  const rows = [
    ['identityOf a live pid', JSON.stringify(PI.identityOf(4242, o)), JSON.stringify({ pid: 4242, starttime: 1000, bootId: 'boot-A' })],
    ['identityOf a gone pid', PI.identityOf(9999, o), null],
    ['same', v({ pid: 4242, starttime: 1000, bootId: 'boot-A' }), 'same'],
    ['same, a record with no bootId', v({ pid: 4242, starttime: 1000 }), 'same'],
    ['recycled (another starttime)', v({ pid: 4242, starttime: 999, bootId: 'boot-A' }), 'pid-recycled'],
    ['gone', v({ pid: 9999, starttime: 1000, bootId: 'boot-A' }), 'gone'],
    ['rebooted (another bootId)', v({ pid: 4242, starttime: 1000, bootId: 'boot-B' }), 'gone'],
    ['zombie', v({ pid: 4343, starttime: 2000 }), 'zombie'],
    ['ended and collected, its entry on the way out (X, and x of an older kernel): no process that runs', [v({ pid: 4545, starttime: 3000 }), v({ pid: 4848, starttime: 3000 }), PI.aliveIdentity({ pid: 4545, starttime: 3000 }, o)].join(), 'zombie,zombie,false'],
    ['a refused read of its stat (B-0bd4 U1 cure: unknown, never gone)', v({ pid: 4646, starttime: 1000, bootId: 'boot-A' }), 'unknown'],
    ['a stat line not understood (unknown, never gone)', v({ pid: 4747, starttime: 1000, bootId: 'boot-A' }), 'unknown'],
    ['no starttime (an older build)', v({ pid: 4242 }), 'unknown-identity'],
    ['no /proc, no ps', v({ pid: 4242, lstart: 'Tue Oct 7 01:00:00 2026' }, { procRoot: noproc, ps: () => ({ ran: false }) }), 'unknown'],
    ['no /proc, ps says same', v({ pid: 4242, lstart: 'Tue Oct  7 01:00:00 2026' }, { procRoot: noproc, ps: () => ({ ran: true, state: 'S', lstart: 'Tue Oct 7 01:00:00 2026' }) }), 'same'],
    ['no /proc, ps says another start (a text read the same way: C, UTC)', v({ pid: 4242, lstart: 'Tue Oct 7 01:00:00 2026', lform: 'u' }, { procRoot: noproc, ps: () => ({ ran: true, state: 'S', lstart: 'Wed Oct 8 02:00:00 2026' }) }), 'pid-recycled'],
    ['no /proc, another text whose reader is unknown (B-0bd4 U1, L-mac)', v({ pid: 4242, lstart: 'Tue Oct 7 01:00:00 2026' }, { procRoot: noproc, ps: () => ({ ran: true, state: 'S', lstart: 'Wed Oct 8 02:00:00 2026' }) }), 'unknown'],
    ['no /proc, ps finds none', v({ pid: 4242, lstart: 'Tue Oct 7 01:00:00 2026' }, { procRoot: noproc, ps: () => ({ ran: true, lstart: null }) }), 'gone'],
    ['no /proc, a starttime-only record', v({ pid: 4242, starttime: 1000 }, { procRoot: noproc, ps: () => ({ ran: true, lstart: 'x' }) }), 'unknown'],
    ['aliveIdentity same / zombie / unknown', [PI.aliveIdentity({ pid: 4242, starttime: 1000 }, o), PI.aliveIdentity({ pid: 4343, starttime: 2000 }, o), PI.aliveIdentity({ pid: 4242 }, o)].join(), 'true,false,'],
    ['sameProcess(pid, identity)', [PI.sameProcess(4242, { starttime: 1000 }, o), PI.sameProcess(4242, { starttime: 1 }, o)].join(), 'true,false'],
  ];
  const sent = [], said = [];
  const sig = (rec, extra = {}) => PI.signalIdentity(rec, 'SIGTERM', { ...o, kill: (p, s) => sent.push(`${p}:${s}`), say: (l) => said.push(l), what: 'fixture', ...extra });
  PI._resetReported();
  rows.push(['signal same (group first)', JSON.stringify(sig({ pid: 4242, starttime: 1000 }, { group: true })), JSON.stringify({ ok: true, target: -4242 })]);
  rows.push(['signal recycled', JSON.stringify(sig({ pid: 4242, starttime: 999 })), JSON.stringify({ ok: false, why: 'pid-recycled' })]);
  sig({ pid: 4242, starttime: 999 });
  rows.push(['signal no-starttime record', JSON.stringify(sig({ pid: 4242 })), JSON.stringify({ ok: false, why: 'unknown-identity' })]);
  rows.push(['signal zombie', JSON.stringify(sig({ pid: 4343, starttime: 2000 })), JSON.stringify({ ok: false, why: 'gone' })]);
  rows.push(['signal one on its way out', JSON.stringify(sig({ pid: 4545, starttime: 3000 })), JSON.stringify({ ok: false, why: 'gone' })]);
  rows.push(['signals sent', sent.join(), '-4242:SIGTERM']);
  rows.push(['refusals said ONCE each (recycled ×2 → 1 line)', said.length, 2]);
  rows.push(['the unknown-identity line', /cannot prove is ours — restart it to re-record — not signalled$/.test(said[1] || ''), true]);
  const bad = rows.filter(([, got, want]) => got !== want);
  return { rows, bad, label };
}

const PI = require(path.join(REPO, 'src/proc-identity.js'));
const t = table(PI, 'proc-identity');
for (const [n, got, want] of t.rows) ok(got === want, `${n} → ${got}${got === want ? '' : ' (want ' + want + ')'}`);

// MUTANT: a copy that signals whatever the verdict (a bare pid) must turn the table red
const src = fs.readFileSync(path.join(REPO, 'src/proc-identity.js'), 'utf8');
const mut = editAnchor(src, "if (verdict !== 'same') {", "if (false) {", "src/proc-identity.js");
fs.writeFileSync(path.join(tmp, 'proc-identity-mutant.js'), mut);
const m = table(require(path.join(tmp, 'proc-identity-mutant.js')), 'mutant');
ok(mut !== src && gateOf(m.bad.some(([n]) => n === 'signal recycled')) && verdictOf(m.bad.some(([n]) => n === 'signals sent')), `CONTROL: a copy that kills on a bare pid is RED (${m.bad.map(([n]) => n).join(', ')})`);
// RED: the release's procfs read in the judge (statRest swallows every error as «no such process»): a refused read is «gone» — the
// record a door clears on it (the helper server's), a second serve started over one that may still run
const relJudge = editAnchor(src, `    const r = statOf(rec.pid, opts);
    if (r === null) return { verdict: 'gone', cur: null };
    const cur = r && r[1] !== '' && r[1] != null ? Number(r[1]) : NaN;
    if (!Number.isFinite(cur)) return { verdict: 'unknown', cur: null };
    if (cur !== Number(rec.starttime)) return { verdict: 'pid-recycled', cur };
    return { verdict: r[0] === 'Z' ? 'zombie' : 'same', cur };`, [
  '    const r = statRest(rec.pid, opts);',   // stale-pins: kept — the release's own lines, put back by the control
  '    const cur = r ? Number(r[19]) : null;',   // stale-pins: kept
  "    if (cur == null || !Number.isFinite(cur)) return { verdict: 'gone', cur: null };",   // stale-pins: kept
  "    if (cur !== Number(rec.starttime)) return { verdict: 'pid-recycled', cur };",
  "    return { verdict: r[0] === 'Z' ? 'zombie' : 'same', cur };"].join('\n'), 'src/proc-identity.js');
fs.writeFileSync(path.join(tmp, 'proc-identity-release-judge.js'), relJudge);
const rj = table(require(path.join(tmp, 'proc-identity-release-judge.js')), 'release-judge');
ok(verdictOf(rj.bad.some(([n, got]) => n.startsWith('a refused read of its stat') && got === 'gone')), `CONTROL: the release's judge reads a refused stat as «gone» — RED (${rj.bad.map(([n, g]) => n + ' → ' + g).join('; ')})`);

// 主开发 r19368: A PROCESS THAT HAS ENDED IS READ AS ENDED, by every reader of a stat line. The kernel shows two states of one: Z, and X for as long as its entry is on the way out (a quarter of a
// second at a load of 50). Order at will: the same fixture table, no clock and no process. Each reader of the product is run from its own text; the census of them all is test-architecture §85 STATES
{
  const o = { procRoot: root }, at = (f) => String(f).replace('/proc', root), far = { ...fs, readFileSync: (f, ...a) => fs.readFileSync(at(f), ...a), existsSync: (f) => fs.existsSync(at(f)) }, textOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  fs.mkdirSync(path.join(root, '4242/task/4242'), { recursive: true }); fs.writeFileSync(path.join(root, '4242/task/4242/children'), '4343 4545 4848 4949 '); stat(4949, 'lives', 'S', 4000);
  const DEAD = [4343, 4545, 4848], io = { read: (f) => far.readFileSync(f, 'utf8'), procfs: true }, starts = { 4343: 2000, 4545: 3000, 4848: 3000, 4949: 4000 };
  const reads = (P) => ({ state: DEAD.map((p) => P.stateOf(p, o)).join(''), pair: DEAD.map((p) => P.statOf(p, o)[0]).join(''), group: DEAD.map((p) => P.membersOf({ pgid: p }, o).length).join(''), lives: P.membersOf({ pgid: 4949 }, o).length,
    tree: P.childTreeOf(4242, { ...o, exclude: [], maxMs: 5000 }).rows.map((r) => r[0]).join(), listed: P.clearPoll([...DEAD, 4949], { known: new Map(), readStat: (p) => P.statRest(p, o) }).ids.map((i) => i.pid).join(), birth: [...DEAD, 4949].map((p) => P.tokenVerdict(p, 'l' + starts[p], '', io)).join() });
  const WANT = { state: 'ZZZ', pair: 'ZZZ', group: '000', lives: 1, tree: '4949', listed: '4949', birth: 'zombie,zombie,zombie,same' }, now = reads(PI);
  ok(JSON.stringify(now) === JSON.stringify(WANT), `r19368: one that has ended, whichever of the two states the kernel shows: no member of its group, no child of a tree, nobody to be ended, its birth «zombie»; the one beside it that lives is each of these (${JSON.stringify(now)})`);
  const old = path.join(tmp, 'proc-identity-z-alone.js');
  fs.writeFileSync(old, editAnchor(editAnchor(editAnchor(src, "(state === 'X' || state === 'x' ? 'Z' : state)", '(state)', 'src/proc-identity.js'), "if (/[ZXx]/.test(r[0]) || ", "if (r[0] === 'Z' || ", 'src/proc-identity.js'), "if (/[ZXx]/.test(st[st.lastIndexOf(')') + 2])) return 'zombie'", "if (st[st.lastIndexOf(')') + 2] === 'Z') return 'zombie'", 'src/proc-identity.js'));   // stale-pins: kept — the release's own compares, put back by the control
  const was = reads(require(old)), wasTable = table(require(old), 'z-alone');
  ok(was.state === 'ZXx' && was.group === '011' && was.tree === '4545,4848,4949' && was.birth === 'zombie,same,same,same' && wasTable.bad.some(([n]) => n === 'signal one on its way out'), `RED CONTROL (Z alone, as it was): X runs — it is counted in its group and its tree, its birth is «same», and it is signalled (${JSON.stringify(was)})`);
  // the shell's own test, and the job wrapper's two readers, from their texts
  const sh = (text, pid) => { const r = spawnSync('sh', ['-c', text.split('/proc/$1/stat').join(`${root}/$1/stat`) + '\nvs_same_proc "$1" "$2" ""; echo "$? $VS_SAME_WHY"', 'x', String(pid), 'l' + starts[pid]], { encoding: 'utf8' }); return String(r.stdout || '').trim(); };
  const SH = PI.procIdentityShellFns(), shWas = editAnchor(SH, 'in Z|X|x) VS', 'in Z) VS', 'src/proc-identity.js'), shNow = [...DEAD, 4949].map((p) => sh(SH, p)).join('|');
  ok(shNow === '1 zombie|1 zombie|1 zombie|0 same' && sh(shWas, 4545) === '0 same', `…the shell's test the same, and its RED (Z alone): «same» (${shNow})`);
  const JW = textOf('data/bin/job-wrapper.js'), line = (head) => { const i = JW.indexOf(head), j = JW.indexOf('\n', i); if (i < 0) throw new Error(`the job wrapper's «${head}» is not where this leg reads it`); return JW.slice(i, j); }, SENDER = JW.slice(JW.indexOf('function senderStartOf(pid) {'), JW.indexOf('\n}\n', JW.indexOf('function senderStartOf(pid) {')) + 2);
  const W = new Function('fs', `${line('function endedIsZ(state)')}\n${line('const statOf = (pid) =>')}\n${line('function statRow(pid) {')}\n${SENDER}\nreturn { statOf, statRow, senderStartOf };`)(far);
  const wrap = { of: [...DEAD, 4949].map((p) => W.statOf(p)[0]).join(''), row: [...DEAD, 4949].map((p) => W.statRow(p)[0]).join(''), sender: [...DEAD, 4949].map((p) => W.senderStartOf(p)).join() };
  ok(wrap.of === 'ZZZS' && wrap.row === 'ZZZS' && wrap.sender === '-1,-1,-1,4000', `…the job wrapper's two readers, and whether the one that asked for a stop still stands (${JSON.stringify(wrap)})`);
  const BF = textOf('src/browser-facts.js'), alive = (text) => new Function('fs', 'process', `${text.slice(text.indexOf('function pidAlive(pid) {'), text.indexOf('\n}\n', text.indexOf('function pidAlive(pid) {')) + 2)}\nreturn pidAlive;`)(far, { kill: () => true });
  const bf = [...DEAD, 4949].map((p) => alive(BF)(p)).join();
  ok(bf === 'false,false,false,true' && alive(editAnchor(BF, "!/^[ZXx]/.test(stat.slice(stat.lastIndexOf(')') + 2))", "stat.slice(stat.lastIndexOf(')') + 2).split(' ')[0] !== 'Z'", 'src/browser-facts.js'))(4545) === true, `…and a browser's: one on its way out did not «survive SIGKILL»; RED (Z alone): it did (${bf})`);   // stale-pins: kept (the release's compare, put back by its RED)
}

// 主开发 r19368, its second part: ASKED BY ITS NUMBER ALONE. Signal 0 is answered for one that has ended until somebody collects it, and nobody may ever (a container's first process is often a program that
// collects nobody): «still running», for good. A REAL one: its parent became such a program (`exec sleep`) before it was ended, so it stays for as long as the scene stands, on any machine and at any load.
// Each place is asked from its own text, for that one and for one that lives, and once more with its one question cut
{
  const o = { procRoot: root }, at = (f) => String(f).replace('/proc', root), far = { ...fs, readFileSync: (f, ...a) => fs.readFileSync(at(f), ...a) }, textOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  fs.mkdirSync(path.join(root, '5050'), { recursive: true }); fs.writeFileSync(path.join(root, '5050/stat'), fs.readFileSync(path.join(root, '4343/stat'), 'utf8').replace('4343', '5050').replace(' 20 0 1 0 ', ' 20 0 3 0 '));   // its first thread ended, two others go on
  stat(5151, 'a) S 1 (b', 'Z', 5000); stat(5252, 'x\ny', 'Z', 5000); stat(5353, 'x) X 1\nz', 'S', 5000);   // names that hold a stat line's own marks, or a line's end; the last one lives
  /** a function (or a one-line const) of a file's text, from its head to its end */
  const piece = (text, head, what) => { const i = text.indexOf(head), e = text.indexOf('\n', i), one = text.slice(i, e), n = (c) => one.split(c).length; if (i < 0) throw new Error(`${what}: «${head}» is not where this leg reads it`); return n('{') === n('}') ? one : text.slice(i, text.indexOf('\n}\n', i) + 2); };
  const ASK = [4343, 4545, 4848, 5050, 4949, 9999, 4747, 5151, 5252, 5353], RIGHT = 'true,true,true,false,false,false,false,true,true,false', own = (f) => new Function('fs', `${piece(textOf(f), 'function hasEnded(pid) {', f)}\nreturn hasEnded;`)(far), three = [(p) => PI.hasEnded(p, o), own('data/bin/vibespace-remote-keeper'), own('data/bin/vibespace-opencode-op')].map((f) => ASK.map(f).join());
  ok(three.every((x) => x === RIGHT), `has it ended, though its number answers: Z, X and x have; one whose first thread alone ended has not, nor one that lives, nor one that is not there or not understood, whatever its name holds (the module's and the two shipped copies': ${three.join(' | ')})`);
  const shOf = (text, args, env = {}) => { const r = spawnSync('sh', ['-c', text, 'x', ...args.map(String)], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env }, timeout: 20000 }); return String(r.stdout || '').trim(); };
  const FNS = PI.procIdentityShellFns(), askSh = (fns, [c, ...a], p) => { const r = spawnSync(c, [...a, '-c', `set -eu\n${fns.split('"/proc/$1/stat"').join(`"${root}/$1/stat"`)}\nif vs_ended "$1"; then echo true; else echo false; fi`, 'x', String(p)], { encoding: 'utf8' }); return r.stderr ? `«${r.stderr.trim().slice(0, 80)}»` : r.stdout.trim(); };
  const SHELLS = [['sh'], ['dash'], ['bash'], ['zsh', '-f'], ['busybox', 'sh']].filter(([c, ...a]) => spawnSync(c, [...a, '-c', 'true']).status === 0), said = SHELLS.map((s) => ASK.map((p) => askSh(FNS, s, p)).join()), line1 = askSh(editAnchor(FNS, 'while IFS= read -r vs_l; do vs_e=$vs_l; done', 'read -r vs_e', 'src/proc-identity.js'), ['sh'], 5353);
  ok(said.length > 0 && said.every((x) => x === RIGHT) && line1 === 'true' && PI.startTokShellFn().endsWith(FNS.slice(FNS.lastIndexOf('\nvs_ended() {'))), `…and in sh the same, with nothing said beside it, in each shell this machine has (${SHELLS.map((s, i) => `${s[0]}: ${said[i]}`).join(' | ')}); RED (the file's first line alone): one that lives and is called «x) X 1», a line's end behind it, has ended`);

  const parent = spawn('sh', ['-c', 'sleep 300 & echo $!; exec sleep 300'], { stdio: ['ignore', 'pipe', 'ignore'] }), E = await import('./lib/ends-by-identity.mjs'); let child = null;
  try {
    const gone = Number(await new Promise((r) => { let b = ''; parent.stdout.on('data', (d) => { b += d; if (b.includes('\n')) r(b.trim()); }); parent.on('exit', () => r('')); })), lives = parent.pid; child = gone > 1 ? PI.identityOf(gone) : null;
    const until = async (f) => { for (let i = 0; i < 1500 && !f(); i++) await new Promise((r) => setTimeout(r, 10)); return !!f(); }, commIs = (p, c) => { try { return fs.readFileSync(`/proc/${p}/comm`, 'utf8').trim() === c; } catch { return false; } };
    const formed = gone > 1 && await until(() => commIs(lives, 'sleep') && commIs(gone, 'sleep')) && E.endId(child = PI.identityOf(gone), 'SIGKILL').ok && await until(() => PI.stateOf(gone) === 'Z');
    ok(formed && (() => { try { process.kill(gone, 0); return true; } catch { return false; } })(), 'THE SCENE: a real process that has ended and that nobody collects: its state is Z, and signal 0 is answered for it');
    const N = "!require('../proc-identity.js').hasEnded(pid)", run = (text, ret, x = {}) => new Function('PI', 'PIB', 'fs', 'process', 'require', ...Object.keys(x), `${text}\nreturn ${ret};`)(PI, PI, fs, process, () => PI, ...Object.values(x));
    const alone = (f, heads, ret, cut, to = 'true') => { const t = heads.map((h) => piece(textOf(f), h, f)).join('\n'); return [f, run(t, ret), run(editAnchor(t, cut, to, f), ret)]; };
    const AG = 'src/agentd/agentd.js', AT = textOf(AG), kid = AT.slice(AT.indexOf('  _childAlive(m, seen) {'), AT.indexOf('\n  },', AT.indexOf('  _childAlive(m, seen) {')) + 4), HELD = 'if (!m.startTime && PI.hasEnded(m.childPid)) return false;', kidOf = (t) => { const S = new Function('PI', 'process', 'path', 'pidCmdline', `return { _answered: new WeakSet(), _birthVerdict: () => 'same', ${t} };`)(PI, process, path, (p) => { try { return fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').replace(/\0/g, ' '); } catch { return ''; } }); return (p) => S._childAlive({ childPid: p, cmd: ['sleep'] }); };
    const lock = (t) => new Function('PI', 'process', 'pid', `let alive = false;\n${t}\nreturn alive;`), LOCK = piece(AT, 'try { process.kill(pid, 0); alive = !PI', AG), BR = 'data/bin/vibespace-browser', same = piece(textOf(BR), 'const sameDaemon = (d) =>', BR), daemon = (t) => { const f = run(t, 'sameDaemon'); return (p) => f({ pid: p, starttime: PI.starttimeOf(p) }) === true; };
    const DISP = 'src/desktop-display.js', home = path.join(tmp, 'locks'), holds = async (P, p) => { const d = `p-${p}`; fs.mkdirSync(path.join(home, d), { recursive: true }); try { fs.symlinkSync(`made-up-host-${p}`, path.join(home, d, 'SingletonLock')); } catch { /* asked before */ } return (await P.profileLockFact({ home, dir: d, hostname: 'made-up-host' })).live; };
    const { mutantCopies } = await import('./mutant-copy.mjs'), DD = require(path.join(REPO, DISP)), DR = mutantCopies('pid-ended', REPO).load(DISP, editAnchor(textOf(DISP), " && !require('./proc-identity.js').endedRow(tail)", '', DISP), 'the holder by its line being there');
    // a class's method, or a function inside a create(): from its head to its own end, two spaces in
    const meth = (f, head) => { const t = textOf(f), i = t.indexOf(head); if (i < 0) throw new Error(`${f}: «${head}» is not where this leg reads it`); return t.slice(i, t.indexOf('\n  }\n', i) + 4); }, MCX = mutantCopies('pid-ended-more', REPO), BK = 'src/server/browser-keeper.js', XL = 'src/x-display-leftovers.js', JB = 'src/jobs.js', BF2 = { ...require(path.join(REPO, 'src/browser-facts.js')), lockHolderFacts: () => ({}) };
    const copies = (edit) => { const t = `${piece(textOf(BK), 'const standsAtAll = (x) =>', BK)}\n${edit(meth(BK, '  function cloneHolderAlive(p) {'))}`; return (p) => run(t, 'cloneHolderAlive', { reg: { browsers: { x: { browser: { pid: p, starttime: PI.starttimeOf(p) } } } }, F: BF2, os, B: {} })({ id: 'x', dir: tmp }); };
    const server = (X) => async (p) => (await X.serverState({ pid: p, start: PI.starttimeOf(p) })) === 'alive', wrapperOf = (t) => { const S = new Function('PI', 'bootId', `return { ${t} };`)(PI, () => PI.bootToken()); return (p) => S._wrapperUnproven({ pid: p, bootId: PI.bootToken(), starttime: 0 }) !== ''; };
    const VN = 'src/vnc.js', vlive = piece(textOf(VN), 'const live = (o) => !!(o && o.pid > 1', VN), ours = (t) => { const f = run(t, 'live', { procStart: (p) => PI.starttimeOf(p) }); return (p) => f({ pid: p, start: PI.starttimeOf(p) }); };
    const BOOT = 'src/server/boot-restore.js', DOORS = [
      [BK + ' (a profile that is copied waits for its browser)', copies((t) => t), copies((t) => editAnchor(t, 'standsAtAll(b)', 'F.sameProcess(b.pid, b.starttime)', BK))], [XL, server(require(path.join(REPO, XL))), server(MCX.load(XL, editAnchor(textOf(XL), "if (/[ZXx]/.test(f[0]) && !(f[0] === 'Z' && Number(f[17]) > 1)) return null;", '', XL), 'the start alone'))],
      [VN, ours(vlive), ours(editAnchor(vlive, " && !require('./proc-identity.js').hasEnded(o.pid)", '', VN))], [JB + ' (a wrapper whose start was not noted)', wrapperOf(meth(JB, '  _wrapperUnproven(stamp) {')), wrapperOf(editAnchor(meth(JB, '  _wrapperUnproven(stamp) {'), ' && !PI.hasEnded(stamp.pid)', '', JB))],
      alone('src/session-store.js', ['function isPidAlive(pid) {'], 'isPidAlive', '!PI.hasEnded(pid)'), alone('src/peer-messaging.js', ['function pidAlive(pid) {'], 'pidAlive', '!PI.hasEnded(pid)'), alone('src/opencode-serve.js', ['function pidAlive(pid) {'], 'pidAlive', '!PI.hasEnded(pid)'),
      alone(DISP, ['function numberStands(pid) {', 'function pidAlive(pid) {'], 'pidAlive', "!require('./proc-identity.js').hasEnded(pid)"), alone('src/server/window-targets-engine.js', ['const pidAlive = (pid) =>'], 'pidAlive', N), alone('src/server/conversation-deliver.js', ['const pidAlive = (pid) =>'], 'pidAlive', N.replace('(pid)', '(n)')),
      alone('data/bin/vibespace-remote-keeper', ['function hasEnded(pid) {', 'function pidAlive(pid) {'], 'pidAlive', '!hasEnded(pid)'), alone('data/bin/vibespace-opencode-op', ['function hasEnded(pid) {', 'function pidAlive(pid) {'], 'pidAlive', '!hasEnded(pid)'),
      alone(BOOT, ['async function pathGone(p) {', 'async function procGone(pid) {'], '(async (p) => !(await procGone(p)))', ' || PIB.hasEnded(pid)', ''), [DISP + ' (a browser\'s folder)', (p) => holds(DD, p), (p) => holds(DR, p)],
      [AG + ' (a program with no recorded start)', kidOf(kid), kidOf(editAnchor(kid, HELD, '', AG))], [AG + ' (its own lock)', (p) => lock(LOCK)(PI, process, p), (p) => lock(editAnchor(LOCK, '!PI.hasEnded(pid)', 'true', AG))(PI, process, p)],
      [BR, daemon(same), daemon(editAnchor(same, '!/[ZXx]/.test(f[0]) && ', '', BR))], ['src/peer-messaging.js (by number and start)', ...[(t) => t, (t) => editAnchor(t, ' && !PI.endedRow(r)', '', 'src/peer-messaging.js')].map((f) => { const L = run(f(`${piece(textOf('src/peer-messaging.js'), 'const starttime = (pid) =>', 'the probe')}\nconst P = { starttime };`), 'P', { pidAlive: () => true, isSocket: () => true }); return (p) => L.starttime(p) !== null; })],
    ];
    for (const [f, now, was] of DOORS) { const got = [await now(gone), await now(lives), await was(gone)].join(); ok(got === 'false,true,true', `${f}: the one that has ended does not run, the one that lives does; RED (its question cut): it runs for good (${got})`); }

    // AN ENDED LEADER THAT NOBODY COLLECTED STILL PROVES ITS SESSION: it runs no more, but its number is still its own, so what stands in its session is ended with it, marker or none
    const DS = 'src/desktop-serve.js', ends = async (edit) => { const seen = [], body = `${meth(DS, '  function partIsOurs(rec, part, handles) {')}\n${piece(textOf(DS), 'const endedLeaderStands = (rec, part) =>', DS)}\n${edit(meth(DS, '  async function killSessionVerified(rec, part, handles = null,'))}`;
      const kill = new Function('display', 'evidenceCensus', 'stillThose', 'handleLive', 'signalVerified', 'log', `${body}\nreturn killSessionVerified;`)({ ...DD, sessionMembers: () => [gone, lives] }, async () => new Map(), () => [], () => false, async (rec, what, targets, leader) => { seen.push(targets.map((p) => (p === gone ? 'the leader' : 'its member')).join('+'), leader === gone); return true; }, { warn() { } });
      await kill({ id: 'da-x', pids: { app: gone }, starts: { app: DD.procStart(gone) } }, 'app'); return seen.join(); };
    const whole = await ends((t) => t), bare = await ends((t) => editAnchor(t, ' || endedLeaderStands(rec, part)', '', DS));
    ok(whole === 'the leader+its member,true' && bare === ',false', `${DS}: the leader of a desktop's session has ended and nobody collected it: its group and its members are ended with it; RED (its life alone asked): a member that carries no marker runs on (${whole} · ${bare})`);
    // …and at the hub's next start: a record that is over, whose leader ended uncollected, with somebody still in its session; and with nobody
    const LOOP = (() => { const t = textOf(DS), i = t.indexOf('      for (const part of PARTS) {\n        const pid = rec.pids[part];'); if (i < 0) throw new Error(`${DS}: the start's loop over the parts is not where this leg reads it`); return t.slice(i, t.indexOf('\n      }\n', i) + 8); })();
    const starts = async (members, edit = (t) => t) => { const got = []; await new Function('display', 'partIsOurs', 'killSessionVerified', 'PARTS', 'rec', 'log', 'survived', 'LOG_DIR', `${piece(textOf(DS), 'const endedLeaderStands = (rec, part) =>', DS)}\nreturn (async () => {\n${edit(LOOP)}\n})();`)({ ...DD, sessionMembers: () => members }, () => false, async (rec, part) => { got.push(part); return true; }, ['app'], { id: 'da-x', state: 'ended', pids: { app: gone }, starts: { app: DD.procStart(gone) } }, { warn() { } }, new Set(), ''); return got.length; };
    const st = [await starts([gone, lives]), await starts([gone]), await starts([gone, lives], (t) => editAnchor(t, /partIsOurs\(rec, part, null\) \|\| \(.*\)\)\)\) continue;/, 'partIsOurs(rec, part, null))) continue;', DS))].join();
    ok(st === '1,0,0', `${DS}, the hub's next start: such a session is ended where somebody still stands in it, and nothing is done where nobody does; RED (its leader's life alone asked): left running for good (${st})`);

    // the texts another machine's shell runs
    const HM = path.join(tmp, 'ended-home'), sess = path.join(HM, '.claude/sessions'), recs = path.join(HM, '.vibespace/agentd/state/sessions'); for (const d of [sess, recs]) fs.mkdirSync(d, { recursive: true });
    for (const p of [gone, lives]) { fs.writeFileSync(path.join(sess, `${p}.json`), JSON.stringify({ pid: p })); fs.writeFileSync(path.join(recs, `b-${p}.json`), JSON.stringify({ childPid: p, startTime: PI.startToken(p) })); fs.writeFileSync(path.join(recs, `n-${p}.json`), JSON.stringify({ childPid: p, rid: `rid-${p}` })); }
    const HS = textOf('src/hosts.js'), loop = (head) => { const i = HS.indexOf(head); if (i < 0) throw new Error(`src/hosts.js: «${head}» is not where this leg reads it`); return new Function(`return \`${HS.slice(i, HS.indexOf('      done\n', i))}      done\``)(); }, TOK = PI.startTokShellFn(), env = { HOME: HM }, who = (s) => [gone, lives].map((p) => new RegExp(`\\b${p}\\b`).test(s)).join();
    const locks = loop('      find "$HOME"/.claude/sessions -maxdepth 1'), chats = loop('      find "$HOME/.vibespace/$(vs_own_agent)/state/sessions"'), WS = require(path.join(REPO, 'src/writer-sweep.js')), DH = require(path.join(REPO, 'src/spawn/dial-hold.js')), H = path.join(tmp, 'ended-hold');
    const sweep = (p, f = (t) => t) => shOf(f(`RID=rid-${p}\n${WS.sweepSharedLegs()}`), [], env), lifeOf = (f = (t) => t) => [gone, lives].map((p) => shOf(`${f(WS.sweepSharedFns())}\nvs_rec_lives "$1" "$2" && echo yes || echo no`, [path.join(recs, `n-${p}.json`), p], env)).join(), end = PI.sshTerminateScript(), stopHead = end.slice(0, end.indexOf('node "$HOME/.vibespace/bin/')), stop = (p, t = stopHead) => shOf(t, [`n-${p}`, `n-${p}`], env);
    const NOT = (v) => ` && ! vs_ended "$${v}"`, cutSh = (t, v, rel) => editAnchor(t, NOT(v), '', rel);
    const TEXTS = [
      ['the list of an ssh machine\'s locks', who(shOf(`vs_real() { :; }\n${TOK}\n${locks}`, [], env)), who(shOf(`vs_real() { :; }\n${TOK}\n${cutSh(locks, 'pid', 'src/hosts.js')}`, [], env)), 'false,true', 'true,true'],
      ['…and of its chats', who(shOf(`vs_own_agent() { echo agentd; }\n${TOK}\n${chats}`, [], env)), who(shOf(`vs_own_agent() { echo agentd; }\n${TOK}\n${cutSh(chats, 'vs_cp', 'src/hosts.js')}`, [], env)), 'false,true', 'true,true'],
      ['the look before a resume (a record with no start)', [sweep(gone), sweep(lives) === `UNPROVEN:${lives}`].join(), String(sweep(gone, (t) => cutSh(t, 'cpid', 'src/writer-sweep.js')) === `UNPROVEN:${gone}`), ',true', 'true'],
      ['…and does a record still name a run', lifeOf(), lifeOf((t) => cutSh(t, '2', 'src/writer-sweep.js')), 'no,yes', 'yes,yes'],
      ['a stop over ssh (a record with no start)', [stop(gone), stop(lives) === `UNPROVEN:${lives}`].join(), String(stop(gone, cutSh(stopHead, 'P', 'src/proc-identity.js')) === `UNPROVEN:${gone}`), ',true', 'true'],
      ...(() => { fs.mkdirSync(H, { recursive: true }); const st = (p, f = (t) => t) => { const M = path.join(H, `m-${p}`); fs.mkdirSync(M, { recursive: true }); fs.writeFileSync(path.join(M, 'p'), `${p}\n\n\n\n\n`); return shOf(`${f(DH._texts.FIND.slice(0, DH._texts.FIND.indexOf('\nvs_hold_rm() {')))}\nH=$1; vs_hold_at "$2"; vs_hold_state; echo "$ST"`, [H, `m-${p}`], env); }; return [['a terminal\'s program on its machine (no start noted)', [st(gone), st(lives)].join(), st(gone, (t) => cutSh(t, 'P', 'src/spawn/dial-hold.js')), 'dead,nobirth', 'nobirth']]; })(),
    ];
    for (const [what, now, was, want, red] of TEXTS) ok(now === want && was === red, `${what}: one that has ended is not said to run; RED (its question cut): it is (${now} · ${was})`);
  } finally { try { if (child) E.endId(child, 'SIGKILL'); } catch { } try { parent.kill('SIGKILL'); } catch { } }
}

// REAL: a live scratch sleep, its record stored with a WRONG starttime ⇒ no signal, one line; the right one ⇒ signalled
const child = spawn('sleep', ['30'], { stdio: 'ignore' });
const exited = new Promise((r) => child.on('exit', (code, s) => r(s)));
await new Promise((r) => setTimeout(r, 50));
const real = PI.identityOf(child.pid);
ok(gateOf(real) && real.starttime > 0 && real.bootId.length > 8, `identityOf a real sleep (pid ${child.pid}) → starttime ${real && real.starttime}, bootId ${real && real.bootId.slice(0, 8)}…`);
const said = [];
const wrong = PI.signalIdentity({ ...real, starttime: real.starttime - 1 }, 'SIGTERM', { say: (l) => said.push(l), what: 'scratch sleep' });
const older = PI.signalIdentity({ pid: real.pid }, 'SIGTERM', { say: (l) => said.push(l), what: 'scratch sleep' });
let alive = true; try { process.kill(child.pid, 0); } catch { alive = false; }
ok(wrong.why === 'pid-recycled' && older.why === 'unknown-identity' && verdictOf(alive), `a recycled-pid record and an older (no starttime) record: NOT signalled, the sleep lives (${wrong.why}, ${older.why}, alive=${alive})`);
console.log('    ' + said.join('\n    '));
ok(said.length === 2 && verdictOf(/pid-recycled, not signalled/.test(said[0])), 'the journal hears both refusals once');
const right = PI.signalIdentity(real, 'SIGTERM');
ok(gateOf(right.ok) && (await exited) === 'SIGTERM', `the true record is signalled and the sleep ends by SIGTERM (${JSON.stringify(right)})`);
ok(PI.signalIdentity(real, 'SIGTERM').ok === false, 'the same record after the exit: gone, nothing sent');

// ── B-5ee1: THE SH TWIN on a REAL scratch sleep (true token ⇒ 0, wrong ⇒ 1 pid-recycled, gone ⇒ 1 gone, none ⇒ unknown-identity)
const sleeper = () => { const c = spawn('sleep', ['30'], { stdio: 'ignore' }); return { c, gone: new Promise((r) => c.on('exit', (code, sg) => r(sg))) }; };
const S1 = sleeper();
await new Promise((r) => setTimeout(r, 50));
const tok = PI.startToken(S1.c.pid);
const shSame = (sh, pid, t, b) => { const r = spawnSync(sh, ['-c', PI.procIdentityShellFns() + '\nvs_same_proc "$1" "$2" "$3"; echo "$? $VS_SAME_WHY"', 'x', String(pid), t, b || ''], { encoding: 'utf8' }); return String(r.stdout || '').trim(); };
const shells = ['sh', 'dash', 'bash'].filter((sh) => spawnSync(sh, ['-c', 'true']).status === 0);
// 主开发 r6173 (lane bl-jobs; a box-zone red ONCE — all four «gone pid» reads answered pid-recycled at a load near 40, placed by
// reading): the release's gone pid was the FIXED 4194000, under this machine's pid_max (4194304) — the counter reaches it, and a live
// process there with another start is rightly «pid-recycled» (the product's right answer). THE PREMISE IS WITNESSED now: the gone
// pid is a just-ended child's (spawnSync reaps it before it returns), read ABSENT before the read and after it; a pid present at
// either is a premise not met, asked again with another child, at most four tries, the tries said. A scene still not formed after
// its last try is the suite's red BY ITS OWN NAME (主开发 r6219), never a leg left out, never a pass
const pidAbsent = (p) => !fs.existsSync(`/proc/${p}`);
const goneScene = (read) => { let z = null; for (let k = 1; k <= 4; k++) { const pid = spawnSync('true').pid; const before = pidAbsent(pid); const got = read(pid); z = { pid, got, met: before && pidAbsent(pid), tries: k }; if (z.met) break; } return z; };
const unformed = (z, name) => `THE SCENE «${name}» DID NOT FORM in ${z.tries} tries (each just-ended child's pid present before or after its read — the counter reached it): the suite's own red, its last reading (${z.pid} → ${z.got})`;
for (const sh of shells) {
  const g = goneScene((pid) => shSame(sh, pid, tok));
  const got = [shSame(sh, S1.c.pid, tok), shSame(sh, S1.c.pid, tok, PI.bootToken()), shSame(sh, S1.c.pid, 'l1'), g.got, shSame(sh, S1.c.pid, ''), shSame(sh, S1.c.pid, tok, 'another-boot')];
  if (!g.met) ok(false, unformed(g, `a gone pid under ${sh}`));
  else ok(got.join('|') === '0 same|0 same|1 pid-recycled|1 gone|1 unknown-identity|1 gone', `sh twin under ${sh}: true token 0 · +bootId 0 · wrong token pid-recycled · gone pid · no token unknown-identity · another boot gone (${got.join(' | ')}; the gone pid a just-ended child's, absent before and after, try ${g.tries} of 4)`);
}
{ const gj = goneScene((pid) => PI.tokenVerdict(pid, tok));
  if (!gj.met) ok(false, unformed(gj, 'a gone pid, the JS twin'));
  else ok(PI.tokenVerdict(S1.c.pid, tok) === 'same' && PI.tokenVerdict(S1.c.pid, 'l1') === 'pid-recycled' && gj.got === 'gone' && PI.tokenVerdict(S1.c.pid, '') === 'unknown-identity', `the JS twin tokenVerdict gives the same four answers on the same sleep (the gone pid a just-ended child's, absent before and after, try ${gj.tries} of 4)`); }
// THE RED's ROAD (r6173), FORMED AT WILL (no load): a LIVE stranger (another sleep, another start) in the gone pid's place reads
// «pid-recycled» under every shell and the JS twin — the gate's reading — and the witness says «present», so no leg above judges it
{ const S2 = sleeper(); await new Promise((r) => setTimeout(r, 30));
  const t2 = PI.startToken(S2.c.pid), present = !pidAbsent(S2.c.pid);
  const reads = [...shells.map((sh) => shSame(sh, S2.c.pid, tok)), PI.tokenVerdict(S2.c.pid, tok)];
  try { S2.c.kill('SIGKILL'); } catch { } await S2.gone;
  ok(gateOf(present) && gateOf(t2) && t2 !== tok && gateOf(reads.slice(0, -1).every((r) => r === '1 pid-recycled')) && reads[reads.length - 1] === 'pid-recycled', `FORMED AT WILL: a live stranger in the gone pid's place reads pid-recycled under ${shells.join(', ')} and the JS twin (the gate's reading: ${reads.join(' | ')}) — its witness says present, a premise not met`); }
// CONTROL (主开发 r6219): a scene not formed at its last try is red by its own name, never a pass
ok(verdictOf(/^THE SCENE «x» DID NOT FORM in 4 tries .*: the suite's own red, its last reading \(7 → 1 pid-recycled\)$/.test(unformed({ tries: 4, pid: 7, got: '1 pid-recycled' }, 'x'))), 'CONTROL (主开发 r6219): a gone-pid scene not formed at its last try is judged RED by its own name — the scene, the tries, the last reading');
ok(PI.judge(PI.identityFromToken(S1.c.pid, tok, PI.bootToken())).verdict === 'same' && PI.judge(PI.identityFromToken(S1.c.pid, 'l1')).verdict === 'pid-recycled' && PI.judge(PI.identityFromToken(S1.c.pid, '')).verdict === 'unknown-identity', 'identityFromToken: a recorded token reads through judge() (same / pid-recycled / birth-less = unknown-identity)');

// ── THE KEEPER'S SHIPPED TWIN: byte-identical to the marked section of src/proc-identity.js (a drifted copy ⇒ red)
const KEEPER = path.join(REPO, 'data/bin/vibespace-remote-keeper');
const twinOf = (t) => { const b = t.indexOf('// ── SHIPPED TWIN BEGIN'), e = t.indexOf('// ── SHIPPED TWIN END ──'); return b >= 0 && e > b ? t.slice(b, e) : null; };
const twinSame = (a, b) => twinOf(a) != null && twinOf(a) === twinOf(b);
const keeperSrc = fs.readFileSync(KEEPER, 'utf8');
ok(gateOf(twinSame(src, keeperSrc)) && verdictOf(/function tokenVerdict\(pid, token, bootId, io\)/.test(twinOf(keeperSrc))), `the keeper carries the SHIPPED TWIN byte-for-byte (${(twinOf(src) || '').length} chars: startToken, bootToken, tokenVerdict)`);
ok(!twinSame(src, keeperSrc.replace("if (cur !== String(token)) return 'pid-recycled';", "if (cur != String(token)) return 'pid-recycled';")), 'CONTROL: a keeper copy whose twin drifted by one character is RED');
// B-0bd4 U2 (H): the OpenCode op on a paired machine carries the same twin (it records and judges a serve's birth; it ships alone too)
const opSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-opencode-op'), 'utf8');
ok(twinSame(src, opSrc) && /startTokenOf\(child\.pid\)/.test(opSrc) && /tokenVerdict\(pid, String\(rec\.start\), String\(rec\.bootId \|\| ''\)\)/.test(opSrc), 'the OpenCode op carries the SHIPPED TWIN byte-for-byte, records its serve\'s birth at the spawn and judges it before its one signal');
ok(!twinSame(src, opSrc.replace("if (cur !== String(token)) return 'pid-recycled';", "if (cur != String(token)) return 'pid-recycled';")), 'CONTROL: an op copy whose twin drifted by one character is RED');

// ── MOVED to the heavy scripts/test-pid-identity-procs.mjs (B-0bd4 U1 follow, 主开发 r7364 — the tier rule's named-debt bound): THE REAL
//    KEEPER's stop over stub children, THE LEGACY WINDOW CLOSING BY ITSELF and THE TWO SH KILLS over a local sh — real processes, 10.8 s of
//    this suite's 13.1 s; their in-process neighbours (the SHIPPED TWIN pin above, the sweep's parse and words below) stay here
const isAlive = (pid) => { try { process.kill(pid, 0); } catch { return false; } const st = (() => { try { return fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); } catch { return ''; } })(); return st ? st[st.lastIndexOf(')') + 2] !== 'Z' : true; };

// ── THE SERVE RECORD's birth through stop({killRecorded}) — the cmdline+uid verdict faked to 'ours', the birth decides
{
  const { createServeLocator } = require(path.join(REPO, 'src/opencode-serve.js'));
  const serveCase = async (startOf, Loc = createServeLocator) => {
    const dataDir = fs.mkdtempSync(path.join(tmp, 'oc-')); const S = sleeper(); await new Promise((r) => setTimeout(r, 50));
    const sent = [], warned = [];
    fs.writeFileSync(path.join(dataDir, 'opencode-serve.json'), JSON.stringify({ port: 47123, pid: S.c.pid, ...startOf(S.c.pid), command: 'opencode' }));
    const loc = Loc({ dataDir, command: 'opencode', autostart: false, log: { warn: (l) => warned.push(String(l)), error: () => { }, info: () => { } },
      readCmdline: () => ['opencode', 'serve', '--port', '47123'], readUid: () => (process.getuid ? process.getuid() : null), killPid: (p, sg) => sent.push([p, sg]) });
    loc.stop({ killRecorded: true });
    try { S.c.kill('SIGKILL'); } catch { }
    return { sent, warned, pid: S.c.pid, rec: fs.existsSync(path.join(dataDir, 'opencode-serve.json')) };
  };
  const a = await serveCase((pid) => ({ start: PI.startToken(pid), bootId: PI.bootToken() }));
  const b = await serveCase(() => ({ start: 'l1', bootId: PI.bootToken() }));
  const c = await serveCase(() => ({}));
  ok(a.sent.length === 1 && a.sent[0][0] === a.pid && a.sent[0][1] === 'SIGTERM', 'serve record, the TRUE birth: stop({killRecorded}) signals it (through signalIdentity)');
  ok(b.sent.length === 0, `serve record, a WRONG birth: never signalled, whatever its cmdline says (${JSON.stringify(b.warned.slice(-1))})`);
  // B-0bd4 U1: a serve record with NO birth is NEVER signalled at any door — the stop answers «NOT stopped» by name and keeps the record
  ok(c.sent.length === 0 && gateOf(c.rec) && gateOf(c.warned.some((l) => /pid \d+ \(serve stop\): its record holds no birth — not signalled/.test(l))) && verdictOf(c.warned.some((l) => /was NOT stopped: its record holds no birth, or its start could not be read — if it still runs, end it on that machine/.test(l))),
    `serve record with no birth: never signalled, «not stopped» said, its record kept (${JSON.stringify(c.warned.slice(-1))})`);
  // RED: the release's birth-less rung planted back (the cmdline+uid verdict decides, a bare signal) — it SIGNALS
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const ocSrc = fs.readFileSync(path.join(REPO, 'src/opencode-serve.js'), 'utf8');
  const ocRel = editAnchor(ocSrc, "    return { ok: false, why: 'unknown-identity' };\n  }", "    try { (killPid || ((p, s) => process.kill(p, s)))(pid, sig); return { ok: true, target: pid }; } catch (e) { return { ok: false, why: 'gone' }; }\n  }", 'src/opencode-serve.js');
  const OC = mutantCopies('pid-identity-oc', REPO).load('src/opencode-serve.js', ocRel, 'the release birth-less rung');
  const cRel = await serveCase(() => ({}), OC.createServeLocator);
  ok(cRel.sent.length === 1, `CONTROL: the release's birth-less rung signals that serve (${cRel.sent.length} signal) — RED`);
}
// ── 主开发 r13927 S0 (b) / r13928: A VALUE A REQUEST NAMES NEVER BECOMES TEXT OF A COMMAND — the ssh Terminate's ids. The command
//    src/ws-handler.js builds (the builder's ARGV_SCRIPT running «sh -s -- <the keeper's id> <the conversation's own>», each stripped) is run AS
//    BUILT by a real sh, as the far login shell would, the Terminate's fixed text on its stdin, over a scratch home. (1) each client id holds
//    a dollar-paren, a backquote or a double quote that would make a WITNESS file: none may appear, its token file goes. (2) r13928: a
//    conversation attached to a SURVIVING keeper (its keeper's id differs): BOTH token files go, a third file stands. (3) r13928: the keeper's
//    call reads the null device — a stand-in node that DRAINS its input leaves the rest of the text read: the wait's step and the removal
//    reached. REDS (copies): the release's raw id in the rm (each witness appears); the one-name form (the conversation's own file stays);
//    the keeper's call on a line of its own, its input the text (the drain eats the rest: nothing after it runs)
{
  const RCs0 = require(path.join(REPO, 'src/remote-command.js'));
  const wsSrcS0 = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const STRIP = "const sshSidSafe = String(session.keeperSid || data.sessionId).replace(/[^\\w-]/g, '');", OWN = "convSafe = String(data.sessionId).replace(/[^\\w-]/g, '');";
  const stripOf = (id) => String(id).replace(/[^\w-]/g, '');
  const stand = fs.mkdtempSync(path.join(tmp, 's0-bin-')), drain = fs.mkdtempSync(path.join(tmp, 's0-drain-'));
  fs.writeFileSync(path.join(stand, 'sleep'), '#!/bin/sh\n: > "$HOME/slept"\nexit 0\n'); fs.writeFileSync(path.join(stand, 'node'), '#!/bin/sh\nexit 0\n');
  fs.writeFileSync(path.join(drain, 'sleep'), '#!/bin/sh\n: > "$HOME/slept"\nexit 0\n'); fs.writeFileSync(path.join(drain, 'node'), '#!/bin/sh\ncat > /dev/null\nexit 0\n');
  for (const d of [stand, drain]) for (const p of ['sleep', 'node']) fs.chmodSync(path.join(d, p), 0o755);
  const IDS = [['a dollar-paren', 'sid$(touch $HOME/W1)x', 'W1'], ['a backquote', 'sid' + '`' + 'touch $HOME/W2' + '`' + 'x', 'W2'], ['a double quote', 'sid";touch "$HOME/W3";"x', 'W3']];
  const runTerm = (cmd, stdin, home, bin = stand) => spawnSync('sh', ['-c', cmd], { input: stdin, encoding: 'utf8', timeout: 20000, env: { ...process.env, HOME: home, PATH: `${bin}:${process.env.PATH}` } });
  const tokDir = (home) => path.join(home, '.vibespace', 'bin');
  const scene = (...ids) => { const home = fs.mkdtempSync(path.join(tmp, 's0-home-')); fs.mkdirSync(tokDir(home), { recursive: true }); for (const id of ids) fs.writeFileSync(path.join(tokDir(home), `.tok-${stripOf(id)}`), 't'); fs.writeFileSync(path.join(tokDir(home), '.tok-another'), 'kept'); return home; };
  const built = (keeper, own) => RCs0.remoteCommand(RCs0.ARGV_SCRIPT, ['sh', '-s', '--', stripOf(keeper), stripOf(own)]);
  const builtNoEnd = (keeper, own) => RCs0.remoteCommand(RCs0.ARGV_SCRIPT, ['sh', '-s', stripOf(keeper), stripOf(own)]);   // stale-pins: kept — the RED: no end-of-options word
  const TEXT = PI.sshTerminateScript() + '\n';
  const has = (home, id) => fs.existsSync(path.join(tokDir(home), `.tok-${stripOf(id)}`));
  const tip = IDS.map(([what, id, w]) => { const home = scene(id); const r = runTerm(built(id, id), TEXT, home); return { what, w, witness: fs.existsSync(path.join(home, w)), tokGone: !has(home, id), other: has(home, 'another'), status: r.status }; });
  const relText = (id) => `set -- ${stripOf(id)} ${stripOf(id)}\n` + PI.sshTerminateScript().replace('rm -f "$HOME/.vibespace/bin/.tok-$1" "$HOME/.vibespace/bin/.tok-$2"', `rm -f "$HOME/.vibespace/bin/.tok-${id}"`);   // stale-pins: kept — the RED: the release's raw id
  const rel = IDS.map(([what, id, w]) => { const home = scene(id); runTerm(relText(id), '', home); return { what, w, witness: fs.existsSync(path.join(home, w)) }; });
  const two = (() => { const home = scene('keeper-1', 'conv-2'); runTerm(built('keeper-1', 'conv-2'), TEXT, home); return { keeper: has(home, 'keeper-1'), own: has(home, 'conv-2'), other: has(home, 'another') }; })();
  const oneName = (() => { const home = scene('keeper-1', 'conv-2'); runTerm(built('keeper-1', 'conv-2'), PI.sshTerminateScript().replace(' "$HOME/.vibespace/bin/.tok-$2"', '') + '\n', home); return { keeper: has(home, 'keeper-1'), own: has(home, 'conv-2') }; })();   // stale-pins: kept — the RED: one name
  const drained = (text) => { const home = scene('sid-d'); runTerm(built('sid-d', 'sid-d'), text, home, drain); return { slept: fs.existsSync(path.join(home, 'slept')), tokGone: !has(home, 'sid-d') }; };
  const dr = drained(TEXT), drr = drained(PI.sshTerminateScript().replace('stop "$1" </dev/null 2>/dev/null; ', 'stop "$1" 2>/dev/null\n#' + 'x'.repeat(70000) + '\n') + '\n');   // the red's call on a line of its own, its input the text, padded past a block-reading shell's first read (dash reads blocks, bash byte by byte)   // stale-pins: kept — the RED: the call on its own line, its input the text
  ok(wsSrcS0.includes(STRIP) && wsSrcS0.includes(OWN) && wsSrcS0.includes("RCT.remoteCommand(RCT.ARGV_SCRIPT, ['sh', '-s', '--', sshSidSafe, convSafe])") && !wsSrcS0.includes('.tok-${data.sessionId}') && wsSrcS0.includes("dm.runCmd('sh', ['-c', 'rm -f \"$HOME/.vibespace/bin/.tok-$1\"', 'sh', sidSafe]")
    && tip.every((x) => !x.witness && x.tokGone && x.other && x.status === 0) && rel.every((x) => x.witness),
    `r13927 S0 (b): the ssh Terminate run AS BUILT under a real sh, its fixed text on stdin, the ids arguments — ${tip.map((x) => `${x.what}: witness ${x.witness ? 'MADE' : 'none'}, its token file ${x.tokGone ? 'gone' : 'STANDS'}`).join(' · ')}; the dial road's rm hands the id as sh's argument — RED (the release's raw id in the rm, a copy): ${rel.map((x) => `${x.what}: witness ${x.witness ? 'made' : 'NONE'}`).join(' · ')}`, JSON.stringify({ tip, rel }));
  ok(!two.keeper && !two.own && two.other && !oneName.keeper && oneName.own,
    `r13928: a conversation attached to a surviving keeper (its ids differ) — the keeper's token file ${two.keeper ? 'STANDS' : 'gone'}, the conversation's own ${two.own ? 'STANDS' : 'gone'}, a third file ${two.other ? 'stands' : 'REMOVED'} — RED (the one-name form, a copy): the conversation's own file ${oneName.own ? 'stays' : 'GONE'}`, JSON.stringify({ two, oneName }));
  // r13955 (1): AN ID THAT STARTS WITH A DASH keeps it through the strip — «-e» (the far sh's own errexit) as the keeper's id: with the
  // end-of-options word both token files go and a third stands; RED (the word cut, a copy): the far sh read «-e» as its option, the first
  // argument was the conversation's own, and the keeper's token file STAYS
  const dashed = (cmdOf) => { const home = scene('-e', 'conv-2'); const r = runTerm(cmdOf('-e', 'conv-2'), TEXT, home); return { keeper: has(home, '-e'), own: has(home, 'conv-2'), other: has(home, 'another'), status: r.status }; };
  const dsh = dashed(built), dshr = dashed(builtNoEnd);
  ok(!dsh.keeper && !dsh.own && dsh.other && dshr.keeper,
    `r13955 (1): a keeper's id that starts with a dash («-e») — its token file ${dsh.keeper ? 'STANDS' : 'gone'}, the conversation's own ${dsh.own ? 'STANDS' : 'gone'}, a third file ${dsh.other ? 'stands' : 'REMOVED'} — RED (no end-of-options word, a copy): the keeper's token file ${dshr.keeper ? 'stays (the far sh took «-e» as its own option)' : 'GONE'}`, JSON.stringify({ dsh, dshr }));
  ok(dr.slept && dr.tokGone && !(drr.slept && drr.tokGone),
    `r13928 (1): a keeper stand-in that drains its input — the wait's step ${dr.slept ? 'reached' : 'NOT reached'}, the token file ${dr.tokGone ? 'gone' : 'STANDS'} (the call reads the null device) — RED (the call on its own line, its input the text, a copy): the wait ${drr.slept ? 'REACHED' : 'not reached'}, the token file ${drr.tokGone ? 'GONE' : 'stays'}`, JSON.stringify({ dr, drr }));
}
// ── r7403 (2) THE FAST TWIN OF test-pid-identity-procs' SETUP: that heavy suite runs rarely, so the premises its real-process legs stand
//    on are read HERE at every gate — the ssh kill template found by its own reading, the sweep's printed words, the keeper's fields
{
  const wsSrcT = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  // 主开发 r13927 S0 (b): the Terminate's FIXED text lives in src/proc-identity.js (sshTerminateScript), read by the far sh on its stdin
  // with the stripped id as its argument — the reader sets «$1» as the built command does
  const tmT = wsSrcT.includes("RCT.remoteCommand(RCT.ARGV_SCRIPT, ['sh', '-s', '--', sshSidSafe, convSafe])") && wsSrcT.includes("termChild.stdin.end(PI.sshTerminateScript() + '\\n');");
  const sshKillT = tmT ? `set -- sid-x sid-x\n${PI.sshTerminateScript()}` : '';
  ok(!!tmT && PI.sshTerminateScript().startsWith('vs_same_proc() {') && /vs_same_proc "\$P" "\$T"/.test(sshKillT) && sshKillT.includes('kill -0 "$P" 2>/dev/null && ! vs_ended "$P" && echo "UNPROVEN:$P"'), 'FAST TWIN (r7403): the ssh kill template test-pid-identity-procs runs is found by its own reading, embeds the sh twin, compares before its signals and says UNPROVEN for a birthless record');
  const legsT = require(path.join(REPO, 'src/writer-sweep.js')).sweepSharedLegs();
  ok(/SWEPT:/.test(legsT) && /REFUSED:/.test(legsT) && legsT.includes('kill -0 "$cpid" 2>/dev/null && ! vs_ended "$cpid" && echo "UNPROVEN:$cpid"') && /\$RID/.test(legsT), 'FAST TWIN (r7403): the writer sweep\'s shared legs the heavy suite runs over a local sh print SWEPT / REFUSED / UNPROVEN and read $RID (the plant\'s line is the one its legacy control replaces)');
  // B-0bd4 U2: the words the heavy suite's restated keeper legs read (a birth-less record never signalled, the may-run mark, its way out)
  const twinWords = ['childStart', 'keeperStart', 'bootId', 'VIBESPACE_KEEPER_DIR', "mode === 'stop'", "' (the ' + role + ' this meta recorded): its record holds no birth — not signalled'",
    "' — nothing is re-recorded, nothing of it is signalled'", "console.log('not stopped')", "type: '_remote_mayrun', pid: m.childPid, why", "') may still run (' + why + ') — not stopped, nothing written as ended'",
    "'daemon dead, claude pid ' + m.childPid + ' may live (its birth is not proven) — a takeover for its output only'", "    const cv = childVerdict(m);\n    if (cv === 'may') {", "if (!(m.keeperStart ? proven(m, 'keeper') : isKeeperPid(m.keeperPid))) return false;"];
  const twinGone = twinWords.filter((w) => !keeperSrc.includes(w));
  ok(twinGone.length === 0, `FAST TWIN (r7403): the keeper records childStart / keeperStart / bootId, reads VIBESPACE_KEEPER_DIR, has its stop, and says the ${twinWords.length - 5} words and lines the heavy suite's keeper legs read (a birth-less record, the may-run mark, the liveness of an older daemon)${twinGone.length ? ' — GONE: ' + twinGone.join(' | ') : ''}`);
  // 主开发 r7806 (box row 2252): the takeover daemon opens the record's FIFO (<sid>.in) BEFORE it writes its record, so the heavy suite's
  // planted fifo record has its FIFO beside it. Read here: the keeper's order, and the plant. RED: the plant as it stood at 42e4195e7
  // (no FIFO) is read as missing — the premise whose absence left the takeover daemon at «takeover: fifo gone» on every host
  const procsSrcT = fs.readFileSync(path.join(REPO, 'scripts/test-pid-identity-procs.mjs'), 'utf8');
  const tkT = keeperSrc.slice(keeperSrc.indexOf('  if (takeover) {\n    const m = readMeta();'));
  const fifoFirst = tkT.indexOf('inFd = writingEnd(P.in)') > 0 && tkT.indexOf('inFd = writingEnd(P.in)') < tkT.indexOf('writeMeta({ ...m, keeperPid: process.pid');
  const PLANT = "spawnSync('mkfifo', ['-m', '600', path.join(dir, sid + '.in')]";
  const plantsFifo = (src) => { const b = src.indexOf('const fifoOrphan = async'); const e = src.indexOf('return { dir, sid, S, fifo', b); return b > 0 && e > b && src.slice(b, e).includes(PLANT); };
  ok(fifoFirst && plantsFifo(procsSrcT), 'FAST TWIN (r7806): the takeover daemon opens the record\'s FIFO before its record, and test-pid-identity-procs plants that FIFO beside its fifo record');
  ok(!plantsFifo(procsSrcT.split(PLANT).join("void (['-m', '600', path.join(dir, sid + '.in')]")), 'RED: the plant without its FIFO (as it stood at 42e4195e7) is read as missing');
  // 主开发 r7811 (b): at a stop's end the END is written FIRST, then the socket and the pipe go (the daemon's own end's order): a stop
  // that dies between them leaves the end written, never a pipe gone from a record that says nothing ended. RED: the order as it stood
  const UNL = "      try { fs.unlinkSync(P.sock); } catch { }\n      try { fs.unlinkSync(P.in); } catch { }\n";
  const stopBlockOf = (src) => { const b = src.indexOf("} else if (mode === 'stop') {"); return b >= 0 ? src.slice(b) : ''; };
  const endFirst = (src) => { const blk = stopBlockOf(src), e = blk.indexOf('exited: 130, exitedAt'), u = blk.indexOf(UNL); return e > 0 && u > 0 && e < u; };
  const asItStood = (() => { const b = keeperSrc.indexOf("} else if (mode === 'stop') {"), blk = stopBlockOf(keeperSrc), x = blk.indexOf('      if (m.exited === undefined) {'), cut = blk.replace(UNL, ''); return b < 0 || x < 0 ? '' : keeperSrc.slice(0, b) + cut.slice(0, x) + UNL + cut.slice(x); })();
  ok(endFirst(keeperSrc), 'FAST TWIN (r7811 (b)): the keeper\'s stop writes the end (130, its sentinel) BEFORE it removes the socket and the pipe');
  ok(asItStood !== '' && !endFirst(asItStood), 'RED: the stop\'s order as it stood (the pipe removed first) is read as wrong');
}
// ── the writer sweep's parse and refusal words (in-process; the two sh kills that print them are in test-pid-identity-procs)
{
  const WS = require(path.join(REPO, 'src/writer-sweep.js'));
  const pr = WS.parseRefused(`SWEPT:1\nREFUSED:22:pid-recycled\nUNPROVEN:33\nREFUSED:44:unknown\n`);
  ok(pr.refused[0].pid === '22' && pr.unproven[0] === '33' && pr.refused[1].why === 'unknown', 'parseRefused reads REFUSED:<pid>:<why> and UNPROVEN:<pid>');
  // r6722 (i): THE RESUME IS REFUSED, answerable where it appears — an unproven writer, or a birth not read now; a recycled pid is not ours
  const b1 = WS.sweepBlock({ swept: [], refused: [], unproven: ['33'] }, 'box-a'), b2 = WS.sweepBlock({ swept: [], refused: [{ pid: '44', why: 'unknown' }], unproven: [] }, 'box-a');
  const b3 = WS.sweepBlock({ swept: ['1'], refused: [{ pid: '22', why: 'pid-recycled' }], unproven: [] }, 'box-a');
  ok(b1 && b1.code === 'resume-writer-unproven' && b1.message === "Not resumed: pid 33 on box-a may still be writing this conversation — on box-a, «ps -p 33 -o args» shows what it is, and if it is this conversation's agent CLI, «kill 33» ends it. Then press Resume again. If it is another program, leave it: Resume is admitted once that pid is gone." && b1.i18n.key === WS.SWEEP_BLOCK_KEY && b2 && b2.i18n.params.pid === '44' && b3 === null,
    `the sweep's refusal names the machine, the pid and what a person runs there to see it and end it (r7640 (1)); a recycled pid or a swept writer refuses nothing (${b1 && b1.message})`);
}
ok(gateOf(PI.legacyOnce('door-x', 77, () => { })) && PI.legacyOnce('door-x', 77, () => { }) === null, 'legacyOnce: ONE line per (door, pid)');
const ww = PI.withheldWords('Alpha', 4321, '2026-10-08 19:00 UTC');
ok(ww.text === "Alpha's process was not stopped: pid 4321 now belongs to another process (recorded 2026-10-08 19:00 UTC) — nothing of VibeSpace's is running" && ww.i18n.key === PI.WITHHELD_KEY, 'the withheld-signal words (en; zh/ja keyed by the English)');
try { S1.c.kill('SIGKILL'); } catch { }

// ── THE KILL LAW IN A SUITE (主开发 r5980; B-346d's reading, find E): scripts/lib/ends-by-identity.mjs ──
// A suite signals a process only by its pid AND its start time, read again at the signal. (1) The stand-in of a RECYCLED pid: a
// live scratch sleep whose recorded start is not its own is never signalled (it lives on, the same process). (2) THE CENSUS of
// the law's class (a signal to a number read from a file, a listing, a port or a record): none in a suite that starts the real
// driver; outside that ring a ratchet that only falls (主开发 r5993) — its rule and table in scripts/lib/ends-by-identity.mjs and
// scripts/fixtures/kill-law-debt.json.
console.log('— the kill law in a suite: by pid AND start time, read again at the signal (scripts/lib/ends-by-identity.mjs)');
{
  const E = await import('./lib/ends-by-identity.mjs');
  const S9 = sleeper();
  for (let i = 0; i < 40 && !E.idOf(S9.c.pid); i++) await new Promise((r) => setTimeout(r, 25));
  const id9 = E.idOf(S9.c.pid);
  const forged = id9 ? { ...id9, starttime: Number(id9.starttime) + 1 } : null; // the same pid, another birth: a recycled pid's record
  const r9 = forged ? E.endId(forged, 'SIGKILL') : null;
  await new Promise((r) => setTimeout(r, 100));
  const still = id9 ? E.idOf(S9.c.pid) : null;
  // the witness that the plant was read: the forged record was judged against the LIVE process (pid-recycled), not a gone one
  ok(!!id9 && !!r9 && r9.ok === false && r9.why === 'pid-recycled' && !!still && String(still.starttime) === String(id9.starttime) && S9.c.exitCode === null && S9.c.signalCode === null,
    `a recorded pid whose start time is not the process's (the stand-in of a recycled pid) is NEVER signalled: «${r9 ? r9.why : 'no record'}» — the sleep (pid ${S9.c.pid}) lives on, its start unchanged`);
  const t9 = E.endId(id9, 'SIGKILL');
  const sig9 = await Promise.race([S9.gone, new Promise((r) => setTimeout(() => r('timeout'), 3000))]);
  ok(gateOf(t9.ok) && sig9 === 'SIGKILL', `CONTROL: its TRUE identity is signalled — the sleep ends by SIGKILL (${sig9})`);
  const h9 = E.endChild(S9.c, 'SIGKILL');
  ok(h9.ok === false && h9.why === 'gone', 'a held ChildProcess whose exit is in: endChild signals nothing (its pid is not ours any more)');
  ok(E.endId({ pid: S9.c.pid }, 'SIGKILL').ok === false && E.endId(null, 'SIGKILL').ok === false, 'a record with no start time (or none at all) is never signalled');

  // THE CENSUS (its rule lives in scripts/lib/ends-by-identity.mjs, out of this suite's own text): the ring holds no site of the
  // law's class; outside it, each suite's count is held in scripts/fixtures/kill-law-debt.json and may only fall (主开发 r5993)
  const DEBT = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'kill-law-debt.json'), 'utf8'));
  const files = fs.readdirSync(path.join(REPO, 'scripts')).filter((n) => /^test-.*\.mjs$/.test(n) && n !== 'test-pid-identity.mjs').map((n) => [`scripts/${n}`, fs.readFileSync(path.join(REPO, 'scripts', n), 'utf8')]);
  const C = E.killLawCensus(files, DEBT);
  const NINE = ['stderr-pipe-real', 'mediation-chrome', 'live', 'human-ui', 'live-fit', 'passkey-chrome', 'profiles-ui', 'resources'].map((n) => `scripts/test-browser-${n}.mjs`).concat(['scripts/test-tailnet-reach-chrome.mjs']);
  const held = Object.values(DEBT).reduce((x, y) => x + y, 0), now9 = Object.values(C.counts).reduce((x, y) => x + y, 0);
  ok(C.ring.length >= 27 && verdictOf(NINE.every((f) => C.ring.includes(f))), `the census reads the ring — every suite that starts the real driver (${C.ring.length}), the nine of r5980 among them`);
  ok(C.ringSites.length === 0, `THE RING: no suite that starts the real driver signals a number (a pid read from a file, a listing, a port or a record) (${C.ringSites.length ? C.ringSites.join(' · ') : 'none'})`);
  ok(C.over.length === 0, `THE RATCHET, outside the ring: no suite signals more numbers than its row holds — a new site is red unless it goes through an identity end (${C.over.length ? C.over.join(' · ') : 'none new'})`);
  ok(C.under.length === 0, `…and the ratchet only falls: a suite cured below its row lowers it (${C.under.length ? C.under.join(' · ') : 'none below'}) — held ${held} site(s) in ${Object.keys(DEBT).length} suite(s), read ${now9}`);
  const P = E.PLANTED;
  ok(E.killLawCensus([['scripts/test-planted-real.mjs', P.ringBare]]).ringSites.length === 1, 'CONTROL: a planted ring suite that signals a recorded pid by the number alone is named — RED');
  ok(E.killLawCensus([['scripts/test-planted-real.mjs', P.ringCured]]).ringSites.length === 0, 'the same ring suite through endId (and an existence probe, signal 0) passes');
  ok(E.killLawCensus([['scripts/test-planted-new.mjs', P.outsideNew]], {}).over.length === 1 && E.killLawCensus([['scripts/test-planted-new.mjs', P.outsideNew]], { 'scripts/test-planted-new.mjs': 1 }).over.length === 0, 'CONTROL: outside the ring, a NEW number signal (a pid read from a file) is red; held by its row it is not');
  ok(E.killLawCensus([['scripts/test-planted-new.mjs', P.outsideHandle]], {}).over.length === 0 && verdictOf(E.signalSites(P.outsideHandle).every((x) => x.cls === 'handle')), 'a signal through the suite\'s own spawn handle (its pid off the handle, or child.kill) is not the NUMBER class (a kill of the handle\'s pid has its own HANDLE ratchet since r12299, below)');
  // 主开发 r16016: A PROCESS THAT SIGNALS ITSELF is no site (its own number is never another's), by exactly those words and no others
  const clsOf = (t) => E.signalSites(t).map((x) => x.cls).join(','), notSelf = Object.entries(P.selfNot).map(([k, t]) => [k, clsOf(t), E.killLawCensus([['scripts/test-planted-new.mjs', t]], {}).over.length]);
  ok(clsOf(P.selfPid) === 'self,self,self' && E.killLawCensus([['scripts/test-planted-new.mjs', P.selfPid]], {}).over.length === 0, `a process that signals itself, its first argument exactly process.pid, is no site («${clsOf(P.selfPid)}»)`);
  ok(notSelf.length === 7 && notSelf.every(([, c, over]) => c === 'number' && over === 1) && clsOf(P.selfGroup) === 'group', `CONTROL: what only looks like it is still counted, each red in a new suite: ${notSelf.map(([k, c]) => `${k} (${c})`).join(' · ')}; and its own GROUP stays a group (${clsOf(P.selfGroup)})`);
  ok(E.killLawCensus([['scripts/test-planted-new.mjs', '']], { 'scripts/test-planted-new.mjs': 2 }).under.length === 1, 'CONTROL: a suite cured below its row is red until the row is lowered (the ratchet only falls)');
  // r7706 / r7707 — THE BOX's LAW ON ENVIRONMENTS (a suite opens the environment of nothing it did not make): every file that walks the
  // process table and opens environments is a row of scripts/fixtures/environ-walk-debt.json that may only FALL; a new walker is red
  // by name; a leak scan is kept by name with its reason; the two shared rooted ends are narrowed (test-hub-boot ⑫c) and not rows
  {
    const EDEBT = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'environ-walk-debt.json'), 'utf8'));
    // r7906: EVERY scripts folder (not only scripts/ and scripts/lib/), and .js / .cjs beside .mjs — dot folders and node_modules out
    const walkScripts = (rel) => fs.readdirSync(path.join(REPO, rel), { withFileTypes: true }).flatMap((d) => d.isDirectory() ? (d.name.startsWith('.') || d.name === 'node_modules' ? [] : walkScripts(`${rel}/${d.name}`)) : /\.(?:mjs|js|cjs)$/.test(d.name) ? [`${rel}/${d.name}`] : []);
    const all = walkScripts('scripts').map((rel) => [rel, fs.readFileSync(path.join(REPO, rel), 'utf8')]);
    const EC = E.environWalkCensus(all, EDEBT);
    const rows = Object.keys(EDEBT), onBox = rows.filter((f) => /^yes\b/.test(String(EDEBT[f].box || '')));
    ok(EC.over.length === 0 && EC.stale.length === 0, `THE ENVIRONMENT RATCHET: no file walks the process table opening more environments than its row holds, none new (${EC.over.length ? EC.over.join(' · ') : 'none new'})`, EC.over.concat(EC.stale));
    ok(EC.under.length === 0, `…and it only falls: a walker cured below its row lowers it (${EC.under.length ? EC.under.join(' · ') : 'none below'}) — ${rows.length} rows, ${onBox.length} of them run on the hub box (a handed door's suite)`, EC.under);
    ok(rows.every((f) => typeof EDEBT[f].box === 'string' && EDEBT[f].box.length > 0) && rows.filter((f) => EDEBT[f].kept).every((f) => String(EDEBT[f].kept).length > 20), 'every row says whether its file runs on the hub box; every KEPT row (a leak scan) says why', rows.filter((f) => !EDEBT[f].box));
    ok(E.ENVIRON_ENDERS.every((f) => !(f in EDEBT)), 'the two shared rooted ends (scratch.mjs, hub-boot.mjs) are no rows: they are narrowed (test-hub-boot ⑫c reads it)');
    const P2 = E.ENVIRON_PLANTED;
    ok(E.environWalkCensus([['scripts/test-planted-walk.mjs', P2.walker]], {}).over.length === 1, 'CONTROL: a planted NEW walker of the process table that opens environments is named — RED');
    ok(E.environWalkCensus([['scripts/test-planted-own.mjs', P2.ownChild]], {}).over.length === 0, 'a suite that reads only the environment of a child it spawned walks nothing — no row asked');
    ok(E.environWalkCensus([['scripts/test-planted-walk.mjs', '']], { 'scripts/test-planted-walk.mjs': { n: 1, box: 'no' } }).under.length === 1, 'CONTROL: a walker cured below its row is red until the row is lowered (the ratchet only falls)');
    // r7906: the shapes the census once missed, each planted — an awaited listing, a trailing-slash template literal, and a walker in
    // a folder other than scripts/ and scripts/lib/ (the list above reads every one: its files are counted here)
    ok(E.environWalkCensus([['scripts/test-planted-await.mjs', P2.awaited]], {}).over.length === 1 && E.environWalkCensus([['scripts/test-planted-slash.mjs', P2.slashed]], {}).over.length === 1, 'CONTROL (r7906): an AWAITED listing of the process table, and a trailing-slash literal in a template, are each named — RED');
    const deep = all.filter(([f]) => /^scripts\/(?!lib\/)[^/]+\/./.test(f)), cjs = all.filter(([f]) => /\.c?js$/.test(f));
    ok(deep.length > 0 && cjs.length > 0 && E.environWalkCensus([['scripts/fixtures/planted-walk.cjs', P2.walker]], {}).over.length === 1, `r7906: the census reads every scripts folder and every .js / .cjs file (${all.length} files: ${deep.length} in folders other than scripts/ and scripts/lib/, ${cjs.length} .js / .cjs) — a walker planted in one is named`, { files: all.length, deep: deep.length, cjs: cjs.length });
    // B-1279 (主开发 r8052): THE CEILING — the table only falls, and a row that left cannot come back (scripts/lib/ends-by-identity.mjs)
    const CE = E.environCeiling(EDEBT), CEIL = E.ENVIRON_CEILING;
    ok(!CE.above.length && !CE.unheld.length && !CE.back.length && !CE.lost.length, `THE CEILING (B-1279): every row at or under its count when B-1279 began, no row the ceiling never held, no row that left come back, every ceiling file a row or left (${Object.keys(CEIL).length} in the ceiling, ${E.ENVIRON_LEFT.length} left, ${rows.length} rows)`, CE);
    // the controls judge a table of their OWN, with an empty left list of their own: the first ceiling file (ci-remote) LEFT in (20)
    const C1 = Object.keys(CEIL)[0], atCeil = Object.fromEntries(Object.keys(CEIL).map((f) => [f, { n: CEIL[f], box: 'no' }]));
    ok(E.environCeiling({ ...atCeil, [C1]: { n: CEIL[C1] + 1, box: 'no' } }, { left: [] }).above.length === 1, 'CONTROL: a row raised above its ceiling — RED');
    ok(E.environCeiling({ ...atCeil, 'scripts/test-planted-new-row.mjs': { n: 1, box: 'no' } }, { left: [] }).unheld.length === 1, 'CONTROL: a row the ceiling never held — RED');
    ok(E.environCeiling(atCeil, { left: [C1] }).back.length === 1, 'CONTROL: a row that LEFT written back into the table — RED (it cannot come back)');
    const without = Object.fromEntries(Object.entries(atCeil).filter(([f]) => f !== C1));
    ok(E.environCeiling(without, { left: [] }).lost.length === 1 && E.environCeiling(without, { left: [C1] }).lost.length === 0, 'CONTROL: a row dropped from the table without going to ENVIRON_LEFT — RED; the same row in ENVIRON_LEFT — green');
    // round wf_192948de-8d7 (line 1's should): THE CEILING PINNED against an edit — its 40 rows and 75 sites are the count when B-1279 began
    // (the ten lines, 主开发 r8012) and are never raised; ENVIRON_LEFT only grows (a name dropped from it, its row written back, is red)
    const pinOf = (ceil, left) => Object.keys(ceil).length === 40 && Object.values(ceil).reduce((x, y) => x + y, 0) === 75 && left.length >= 37 && new Set(left).size === left.length && left.every((f) => f in ceil);
    ok(pinOf(CEIL, E.ENVIRON_LEFT) && !pinOf({ ...CEIL, [C1]: CEIL[C1] + 1 }, E.ENVIRON_LEFT) && !pinOf(CEIL, E.ENVIRON_LEFT.slice(1)), `THE CEILING PINNED (B-1279, round wf_192948de-8d7): 40 rows and 75 sites as when B-1279 began; ENVIRON_LEFT only grows (${E.ENVIRON_LEFT.length}, at least 37), each name a ceiling row, none twice; RED (a ceiling raised by one, a name dropped from the left list) — each counted`);
  }
  // 主开发 r6091 M1: THE LAW'S CLASS WHATEVER ITS SHAPE — one argument (SIGTERM by default), a pid read inline through nested calls, a tool
  // started to end processes; each in a ring suite is RED
  for (const [form, text] of [['one argument', P.ringOneArg], ['a pid read inline from its file', P.ringInline], ['a started pkill', P.ringTool]]) {
    ok(E.killLawCensus([['scripts/test-planted-real.mjs', text]]).ringSites.length === 1, `CONTROL: a ring suite that signals by ${form} is named — RED`);
  }
}

// ── B-0bd4 U0 (主开发 r6725): THE WINDOWS BIRTH READER — a Windows machine has no /proc and no ps: the release recorded NO birth there,
// and the agent's own kill (B-1cc6) never signals a birthless record — a Windows device's conversation was never stopped by that
// road. ONE road at the spawn AND at the signal: Get-Process StartTime as a FILETIME (UTC, 100 ns), token 'w' + its digits. Read
// through the seams (opts.run for spawnSync, opts.winBirth, opts.platform): no powershell runs here. Then the answer a kill gives
// the hub, and the words the person reads.
// 主开发 r12296 (row B-a2fc, the design check wf_3221992a-eb6) — THE GROUP's END (scripts/lib/ends-by-identity.mjs holdGroup / endGroup) and
// THE GROUP CLASS of the kill-law census: a negative first argument is a group, never «handle», with a ratchet of its own
// (scripts/fixtures/group-kill-debt.json, only falls); and (r12299) the plain HANDLE pid, a class of its own with its own ratchet
// (scripts/fixtures/handle-kill-debt.json). The stand-in table's legs are JUDGMENTS: every signal they would send is
// captured, none is sent. The two real legs: a detached leader held by its handle; its two children known only through the snapshot.
console.log('— r12296: the group end (holdGroup / endGroup) and the GROUP class of the kill-law census');
{
  const E = await import('./lib/ends-by-identity.mjs');
  const GDEBT = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'group-kill-debt.json'), 'utf8'));
  const gfiles = fs.readdirSync(path.join(REPO, 'scripts')).filter((n) => /^test-.*\.mjs$/.test(n) && n !== 'test-pid-identity.mjs').map((n) => [`scripts/${n}`, fs.readFileSync(path.join(REPO, 'scripts', n), 'utf8')]);
  const G = E.groupLawCensus(gfiles, GDEBT);
  const gHeld = Object.values(GDEBT).reduce((x, y) => x + y, 0), gNow = Object.values(G.counts).reduce((x, y) => x + y, 0);
  ok(G.over.length === 0, `THE GROUP RATCHET: no suite signals a process group by its number more often than its row holds — a new one is red unless it goes through endGroup (or endChild with group) (${G.over.length ? G.over.join(' · ') : 'none new'})`);
  ok(G.under.length === 0, `…and it only falls (${G.under.length ? G.under.join(' · ') : 'none below'}) — held ${gHeld} site(s) in ${Object.keys(GDEBT).length} suite(s), read ${gNow}`);
  const GP = E.PLANTED, cls = (t) => E.signalSites(t).map((x) => x.cls).join(',');
  ok(cls(GP.groupHandle) === 'group' && cls(GP.groupBracket) === 'group', `CONTROL: a handle's group signalled by its number, and the bracket spelling, are GROUP sites, never «handle» (${cls(GP.groupHandle)} · ${cls(GP.groupBracket)})`);
  ok(cls(GP.groupCured) === '' && cls(GP.groupBuiltFirst) === 'number', `the three passes (signalGroup, endGroup, endChild with group) are no site; a negative number built in a variable first reads as a NUMBER site, counted in the kill law's own ratchet («${cls(GP.groupCured)}» · ${cls(GP.groupBuiltFirst)})`);
  ok(E.groupLawCensus([['scripts/test-planted-new.mjs', GP.groupHandle]], {}).over.length === 1 && E.groupLawCensus([['scripts/test-planted-new.mjs', '']], { 'scripts/test-planted-new.mjs': 1 }).under.length === 1, 'CONTROL: a new group site is red; a suite cured below its row is red until the row is lowered');
  // 主开发 r12299: THE PLAIN HANDLE pid is NO PASS any more (a kill aimed at a handle's pid is a lack; after the reap it is a bare number):
  // a class of its own, its ratchet at the measured opening counts (scripts/fixtures/handle-kill-debt.json), a new suite at nought
  const HDEBT = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'handle-kill-debt.json'), 'utf8'));
  const H = E.handleLawCensus(gfiles, HDEBT);
  const hHeld = Object.values(HDEBT).reduce((x, y) => x + y, 0), hNow = Object.values(H.counts).reduce((x, y) => x + y, 0);
  ok(H.over.length === 0, `THE HANDLE RATCHET: no suite signals its own spawn handle's pid by the number more often than its row holds — a new one is red unless it goes through the handle's own kill or endChild (${H.over.length ? H.over.join(' · ') : 'none new'})`);
  ok(H.under.length === 0, `…and it only falls (${H.under.length ? H.under.join(' · ') : 'none below'}) — held ${hHeld} site(s) in ${Object.keys(HDEBT).length} suite(s), read ${hNow}`);
  ok(cls(GP.outsideHandle) === 'handle' && cls(GP.handleCured) === '' && E.handleLawCensus([['scripts/test-planted-new.mjs', GP.outsideHandle]], {}).over.length === 1 && E.handleLawCensus([['scripts/test-planted-new.mjs', '']], { 'scripts/test-planted-new.mjs': 1 }).under.length === 1,
    `CONTROL: a kill of a spawn handle's pid is a HANDLE site and a new one is red (${cls(GP.outsideHandle)}); the handle's own kill and endChild are no site («${cls(GP.handleCured)}»); a suite cured below its row is red until the row is lowered`);

  // THE STAND-IN TABLE (judgments: every signal captured, none sent)
  const standIn = (self) => { const d = fs.mkdtempSync(path.join(tmp, 'grp-proc-')); fs.mkdirSync(path.join(d, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(d, 'sys', 'kernel', 'random', 'boot_id'), 'stand-in-boot\n'); fs.symlinkSync(String(self), path.join(d, 'self')); return d; };
  const PR = standIn(process.pid), PRF = standIn(1), sent = [], cap = (p, sg) => { sent.push([p, sg]); }, said = [], say = (m) => { said.push(m); };
  const row = (root, pid, { ppid = 1, pgrp = pid, sid = pid, start = 1000 } = {}) => { fs.mkdirSync(path.join(root, String(pid)), { recursive: true }); fs.writeFileSync(path.join(root, String(pid), 'stat'), `${pid} (stand-in) S ${ppid} ${pgrp} ${sid} 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 ${start} 0 0\n`); };
  const fake = (pid) => ({ pid, exitCode: null, signalCode: null, prependListener(ev, fn) { if (ev === 'exit') this.onExit = fn; }, reap() { this.exitCode = 0; if (this.onExit) this.onExit(); } });
  const O = { procRoot: PR, say };
  row(PR, 7700010); row(PR, 7700020, { pgrp: 7700001, sid: 7700001 }); row(PRF, 7700030);
  const reaped = fake(7700010); reaped.exitCode = 0;
  const said0 = said.length;
  ok(E.holdGroup(reaped, O) === null && E.holdGroup(fake(7700020), O) === null && E.holdGroup(fake(1), O) === null && E.holdGroup(fake(undefined), O) === null && E.holdGroup(fake(7700030), { procRoot: PRF, say }) === null && said.length - said0 === 5,
    `C1 / C2 NO RECORD, each said by name: a reaped handle, a child that leads no session of its own (not spawned detached), a number not above 1 or none, and another namespace's process file system (${said.slice(said0).map((l) => l.replace(/^holdGroup: no record — /, '')).join(' · ')})`);
  const n0 = sent.length;
  const r0 = E.endGroup(null, 'SIGKILL', { say, kill: cap }), rf = E.endGroup({ L: 7700010, child: fake(7700010), procRoot: PR, kept: null }, 'SIGKILL', { say, kill: cap });
  ok(r0.why === 'no-record' && rf.why === 'no-record' && sent.length === n0, 'C5: endGroup of no record, or of a record holdGroup did not give (a group number built by hand), signals nothing and does not throw');
  row(PR, 7700100); const L1 = fake(7700100), g1 = E.holdGroup(L1, O);
  const r1 = E.endGroup(g1, 'SIGKILL', { say, kill: cap });
  ok(gateOf(g1) && r1.by === 'the handle' && JSON.stringify(sent.slice(n0)) === JSON.stringify([[-7700100, 'SIGKILL']]), `C3 LEADER HELD: while the handle is unreaped the group is signalled by its number — the proof is the handle (${JSON.stringify(sent.slice(n0))})`);
  const n1 = sent.length;
  const r1p = E.endGroup(g1, 'SIGTERM', { say, kill: cap, graceMs: 60 });
  ok(r1p.by === 'the handle' && JSON.stringify(sent.slice(n1)) === JSON.stringify([[-7700100, 'SIGTERM'], [-7700100, 'SIGKILL']]), `C6: a polite end is followed by SIGKILL for what still stands after its grace (a namespace's init may ignore the polite one) (${JSON.stringify(sent.slice(n1))})`);
  row(PR, 7700200); row(PR, 7700201, { ppid: 7700200, pgrp: 7700200, sid: 7700200, start: 1001 }); row(PR, 7700202, { ppid: 7700200, pgrp: 7700202, sid: 7700200, start: 1002 });   // 7700202 made a group of its own inside the session
  const L2 = fake(7700200), g2 = E.holdGroup(L2, O);
  fs.rmSync(path.join(PR, '7700200'), { recursive: true, force: true }); L2.reap();   // the leader gone; holdGroup's own first exit listener keeps the session's members
  row(PR, 7700201, { ppid: 1, pgrp: 7700200, sid: 7700200, start: 1001 }); row(PR, 7700203, { ppid: 1, pgrp: 7700200, sid: 7700200, start: 1003 });   // reparented, the same start; a newcomer born after the reap
  const n2 = sent.length, r2 = E.endGroup(g2, 'SIGKILL', { say, kill: cap }), s2 = sent.slice(n2).map(([p]) => p).sort((a, b) => a - b);
  ok(gateOf(g2) && gateOf(g2.kept) && r2.by === 'the snapshot' && JSON.stringify(s2) === JSON.stringify([7700201, 7700202]) && JSON.stringify(r2.left) === JSON.stringify([7700203]) && verdictOf(said.some((l) => /left 7700203 alone/.test(l))),
    `C4 LEADER REAPED: only the two members its snapshot kept are signalled, each by its own number and identity (one in a group of its own); the session's newcomer is left and said (${JSON.stringify(s2)}, left ${JSON.stringify(r2.left)})`);
  row(PR, 7700202, { ppid: 1, pgrp: 7700202, sid: 7700200, start: 5555 });   // the kept member's number now carries another start
  const n3 = sent.length; E.endGroup(g2, 'SIGKILL', { say, kill: cap });
  ok(!sent.slice(n3).some(([p]) => p === 7700202) && verdictOf(sent.slice(n3).some(([p]) => p === 7700201)), 'C4: a kept member whose number now carries another start is never signalled (its identity read again at the signal); the one still the same is');
  row(PR, 7700300); const L3 = fake(7700300), g3 = E.holdGroup(L3, O); L3.exitCode = 0;   // reaped, its exit listener never ran
  const n4 = sent.length, r4 = E.endGroup(g3, 'SIGKILL', { say, kill: cap });
  ok(r4.why === 'no-snapshot' && sent.length === n4, 'C4: a leader reaped with no snapshot kept ends NOTHING, said');
  row(PR, 7700400); const L4 = fake(7700400), g4 = E.holdGroup(L4, O);
  fs.rmSync(path.join(PR, 'self')); fs.symlinkSync('1', path.join(PR, 'self')); L4.reap();
  const n5 = sent.length, r5 = E.endGroup(g4, 'SIGKILL', { say, kill: cap });
  fs.rmSync(path.join(PR, 'self')); fs.symlinkSync(String(process.pid), path.join(PR, 'self'));
  ok(r5.why === 'foreign-view' && sent.length === n5, 'C2: another namespace\'s process file system at the end refuses, nothing signalled');

  // 主开发 r12366 (1): C3 — the leader's OWN line is read right before the group signal and again before the polite road's SIGKILL:
  // the same start, its group still its own number; else nothing is signalled, said (the runtime may have reaped it already)
  row(PR, 7700900); const g9 = E.holdGroup(fake(7700900), O);
  fs.rmSync(path.join(PR, '7700900'), { recursive: true, force: true });   // reaped by the runtime, its exit event still pending
  row(PR, 7701000); const g10 = E.holdGroup(fake(7701000), O); row(PR, 7701000, { start: 7777 });   // the number handed out again
  row(PR, 7701100); const g11 = E.holdGroup(fake(7701100), O); row(PR, 7701100, { pgrp: 7701101 });   // its group no longer its own number
  const n9 = sent.length, said9 = said.length;
  const r9 = E.endGroup(g9, 'SIGKILL', { say, kill: cap }), r10 = E.endGroup(g10, 'SIGKILL', { say, kill: cap }), r11 = E.endGroup(g11, 'SIGKILL', { say, kill: cap });
  const w9 = said.slice(said9).join(' | ');
  ok(gateOf(g9) && gateOf(g10) && gateOf(g11) && [r9, r10, r11].every((r) => r.why === 'leader-moved') && sent.length === n9 && /own line is gone/.test(w9) && /another start \(7777, held 1000\)/.test(w9) && /group is now 7701101/.test(w9),
    `C3 THE LEADER's LINE (r12366 (1)): a leader whose line is gone while its handle reads unreaped, whose number now carries another start, or whose group is no longer its own number — NOTHING signalled, each said (${w9.slice(0, 300)})`);
  row(PR, 7701200); row(PR, 7701201, { ppid: 7701200, pgrp: 7701200, sid: 7701200, start: 1001 }); const g12 = E.holdGroup(fake(7701200), O);
  const n12 = sent.length, said12 = said.length;
  const r12 = E.endGroup(g12, 'SIGTERM', { say, kill: (p, sg) => { sent.push([p, sg]); if (sg === 'SIGTERM') row(PR, 7701200, { start: 8888 }); }, graceMs: 60 });
  ok(JSON.stringify(sent.slice(n12)) === JSON.stringify([[-7701200, 'SIGTERM']]) && r12.why === 'leader-moved' && /another start \(8888/.test(said.slice(said12).join(' ')),
    `C3: the polite road reads the leader's line AGAIN before its SIGKILL — a number that moved in the grace gets no second signal, said (${JSON.stringify(sent.slice(n12))})`);
  // r12366 (5): the polite road STOPS when the group empties in its grace — no SIGKILL
  row(PR, 7700800); row(PR, 7700801, { ppid: 7700800, pgrp: 7700800, sid: 7700800, start: 1001 }); const g8 = E.holdGroup(fake(7700800), O);
  const n8 = sent.length;
  const r8 = E.endGroup(g8, 'SIGTERM', { say, kill: (p, sg) => { sent.push([p, sg]); if (sg === 'SIGTERM') for (const q of ['7700800', '7700801']) fs.rmSync(path.join(PR, q), { recursive: true, force: true }); }, graceMs: 2000 });
  ok(gateOf(g8) && r8.by === 'the handle' && JSON.stringify(sent.slice(n8)) === JSON.stringify([[-7700800, 'SIGTERM']]),
    `C6: the polite road STOPS when the group empties in its grace — no SIGKILL follows (${JSON.stringify(sent.slice(n8))})`);
  // r12366 (2): the record's number, start, handle and root are NOT WRITABLE after holdGroup (a strict module: a write throws); kept is
  row(PR, 7701300); const g13 = E.holdGroup(fake(7701300), O);
  const tryWrite = (k, v) => { try { g13[k] = v; return 'written'; } catch (e) { return e instanceof TypeError ? 'refused' : 'other'; } };
  const writes = ['L', 'start', 'child', 'procRoot'].map((k) => `${k}:${tryWrite(k, k === 'child' ? fake(1) : k === 'procRoot' ? PRF : 1)}`);
  g13.kept = { ids: [], cut: false };
  ok(gateOf(g13) && writes.every((w) => w.endsWith(':refused')) && g13.L === 7701300 && g13.start === '1000' && g13.procRoot === PR && g13.kept.ids.length === 0,
    `C1 / C5 (r12366 (2)): the record's number, start, handle and root cannot be written after holdGroup; only kept is (${writes.join(' · ')})`);
  // r12366 (3) / r12371: ENDING NAMES ONLY — nought refused as a probe, 9 is SIGKILL's equal, every other name or number refused by name
  row(PR, 7701400); const g14 = E.holdGroup(fake(7701400), O);
  const n14 = sent.length, said14 = said.length;
  const refusals = [0, '0', 15, 'SIGBOGUS'].map((sg) => E.endGroup(g14, sg, { say, kill: cap }).why);
  ok(JSON.stringify(refusals) === JSON.stringify(['probe', 'probe', 'not-an-end', 'not-an-end']) && sent.length === n14 && said.slice(said14).filter((l) => /nothing signalled/.test(l)).length === 4,
    `C6 (r12366 (3)): a signal of 0 (or '0') is refused as a probe, a number other than 9 and an unknown name are refused by name — nothing signalled, each said (${refusals.join(' · ')})`);
  const saidStop = said.length, stops = ['SIGSTOP', 'SIGTSTP', 'SIGCONT', 'SIGUSR1'].map((sg) => E.endGroup(g14, sg, { say, kill: cap }).why);
  ok(stops.every((w) => w === 'not-an-end') && sent.length === n14 && said.slice(saidStop).filter((l) => /is not a name that ends a group .* — nothing signalled/.test(l)).length === 4 && JSON.stringify(E.ENDING_SIGNALS) === JSON.stringify(['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT', 'SIGKILL']),
    `C6 (r12371): a STOP name, and every name that does not end, is REFUSED by name in one sentence — nothing signalled, never a kill after a grace; the closed list is SIGTERM, SIGINT, SIGHUP, SIGQUIT, SIGKILL (${stops.join(' · ')})`);
  const r14 = E.endGroup(g14, 9, { say, kill: cap });
  ok(r14.by === 'the handle' && JSON.stringify(sent.slice(n14)) === JSON.stringify([[-7701400, 'SIGKILL']]),
    `C6: the number 9 is SIGKILL's equal — one SIGKILL, no polite road (${JSON.stringify(sent.slice(n14))})`);
  // r12366 (5): the snapshot REFUSED at the reap (another namespace's view then), on its own: the view is this process's again at the end
  row(PR, 7700700); const L7 = fake(7700700), g7 = E.holdGroup(L7, O);
  fs.rmSync(path.join(PR, 'self')); fs.symlinkSync('1', path.join(PR, 'self')); L7.reap();
  fs.rmSync(path.join(PR, 'self')); fs.symlinkSync(String(process.pid), path.join(PR, 'self'));
  const n7 = sent.length, said7 = said.length, r7 = E.endGroup(g7, 'SIGKILL', { say, kill: cap });
  ok(gateOf(g7) && gateOf(g7.kept) && typeof g7.kept.refused === 'string' && r7.why === 'no-snapshot' && sent.length === n7 && /refused at the reap/.test(said.slice(said7).join(' ')),
    'C4: a snapshot REFUSED at the leader\'s reap ends nothing, said — though the view is this process\'s own again at the end');
  // r12366 (5): the walker's default never matches a row whose session reads nought (a kernel thread's row; test-marked-walk's stand-ins)
  row(PR, 7700500, { ppid: 2, pgrp: 0, sid: 0 }); row(PR, 7700600); row(PR, 7700601, { ppid: 7700600, pgrp: 7700600, sid: 0, start: 1001 });
  const mDefault = E.PI.membersOf({}, { procRoot: PR }).map((m) => m.pid), mGroup = E.PI.membersOf({ pgid: 7700600 }, { procRoot: PR }).map((m) => m.pid).sort((a, b) => a - b), mNought = E.PI.membersOf({ sid: 0 }, { procRoot: PR }).map((m) => m.pid);
  ok(mDefault.length === 0 && mNought.length === 0 && JSON.stringify(mGroup) === JSON.stringify([7700600, 7700601]),
    `membersOf (r12366 (5)): its default, and a session of nought, match NO row (a row whose session reads 0 among them); a group read still finds its two (${JSON.stringify({ mDefault, mNought, mGroup })})`);
  // 主开发 r12450: THE ONE-SIGNAL ROAD — signalGroup: one named signal of the closed list through the record, the same checks,
  // NO grace and NO follow-up kill (a test whose one polite signal is its own subject)
  row(PR, 7701500); row(PR, 7701501, { ppid: 7701500, pgrp: 7701500, sid: 7701500, start: 1001 }); const g15 = E.holdGroup(fake(7701500), O);
  const n15 = sent.length;
  const s15 = E.signalGroup(g15, 'SIGTERM', { say, kill: cap });
  ok(gateOf(g15) && s15.by === 'the handle' && JSON.stringify(sent.slice(n15)) === JSON.stringify([[-7701500, 'SIGTERM']]),
    `C8 (r12450): ONE named signal to the group by its record — the group does not empty, and NO SIGKILL follows (${JSON.stringify(sent.slice(n15))})`);
  const n15b = sent.length;
  const refused15 = [0, 'SIGSTOP', 15].map((sg) => E.signalGroup(g15, sg, { say, kill: cap }).why), r15k = E.signalGroup(g15, 9, { say, kill: cap });
  ok(JSON.stringify(refused15) === JSON.stringify(['probe', 'not-an-end', 'not-an-end']) && r15k.by === 'the handle' && JSON.stringify(sent.slice(n15b)) === JSON.stringify([[-7701500, 'SIGKILL']]),
    `C8: the same closed list as endGroup — 0 a probe, a stop and a number other than 9 refused by name, 9 one SIGKILL (${refused15.join(' · ')})`);
  row(PR, 7701500, { start: 6666 }); const n15c = sent.length, said15c = said.length;
  const m15 = E.signalGroup(g15, 'SIGTERM', { say, kill: cap }), r15n = E.signalGroup(null, 'SIGTERM', { say, kill: cap });
  ok(m15.why === 'leader-moved' && r15n.why === 'no-record' && sent.length === n15c && /another start \(6666, held 1000\)/.test(said.slice(said15c).join(' ')),
    'C8: the leader\'s own line read first (the one check endGroup reads) — a number that now carries another start gets NOTHING, said; no record, nothing');
  row(PR, 7701600); row(PR, 7701601, { ppid: 7701600, pgrp: 7701600, sid: 7701600, start: 1001 }); row(PR, 7701602, { ppid: 7701600, pgrp: 7701602, sid: 7701600, start: 1002 });
  const L16 = fake(7701600), g16 = E.holdGroup(L16, O);
  fs.rmSync(path.join(PR, '7701600'), { recursive: true, force: true }); L16.reap();
  const n16 = sent.length, s16 = E.signalGroup(g16, 'SIGTERM', { say, kill: cap }), got16 = sent.slice(n16).map(([q, sg]) => `${q}:${sg}`).sort();
  ok(gateOf(g16) && s16.by === 'the snapshot' && JSON.stringify(got16) === JSON.stringify(['7701601:SIGTERM', '7701602:SIGTERM']) && JSON.stringify([...s16.signalled].sort((a, b) => a - b)) === JSON.stringify([7701601, 7701602]),
    `C8: its leader reaped, each member its snapshot kept gets the ONE signal, by identity, and nothing follows (${got16.join(' · ')})`);
  // r12476 (1): the snapshot road's ANSWER says truly which: ok only when a signal was sent
  for (const q of ['7701601', '7701602']) fs.rmSync(path.join(PR, q), { recursive: true, force: true });   // every kept member gone since
  const n17 = sent.length, s17 = E.signalGroup(g16, 'SIGTERM', { say, kill: cap });
  row(PR, 7701700); const L18 = fake(7701700), g18 = E.holdGroup(L18, O); fs.rmSync(path.join(PR, '7701700'), { recursive: true, force: true }); L18.reap();   // a leader alone: its snapshot keeps none
  const s18 = E.signalGroup(g18, 'SIGTERM', { say, kill: cap });
  ok(s17.ok === false && s17.why === 'kept-gone' && s18.ok === false && s18.why === 'kept-none' && sent.length === n17 && s17.signalled.length === 0,
    `C8 (r12476 (1)): on the snapshot road NOTHING sent is never ok — every kept member gone answers «${s17.why}», a snapshot that kept none «${s18.why}»`);

  // 主开发 r15612 (row B-a2fc): AN END THAT WAS NOT SENT IS A RED OF THE SUITE (scripts/lib/held-ends.mjs). Each helper above says in its
  // ANSWER what it did not signal; heldEnds reads that answer once for every suite. Stand-ins and numbers no process can hold: nothing
  // here is signalled. The control is the same module with its ONE line of saying cut: the same ends then leave no word
  {
    const { heldEnds } = await import('./lib/held-ends.mjs'), src = fs.readFileSync(path.join(REPO, 'scripts', 'lib', 'held-ends.mjs'), 'utf8');
    const SAY = 'red(`END NOT SENT: ${signal} to ${whom} — ${r.why}`, r); return r;', LIB = "from './ends-by-identity.mjs'";
    const mute = path.join(tmp, 'held-ends-mute.mjs');
    fs.writeFileSync(mute, editAnchor(editAnchor(src, SAY, 'return r;', 'scripts/lib/held-ends.mjs'), LIB, `from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts', 'lib', 'ends-by-identity.mjs')).href)}`, 'scripts/lib/held-ends.mjs'));
    row(PR, 7701800); const gm = E.holdGroup(fake(7701800), O); row(PR, 7701800, { start: 9999 });   // a record whose leader's line has moved
    const kid = (o = {}) => ({ pid: noProcessPid(1), exitCode: null, signalCode: null, asked: [], kill(sg) { this.asked.push(sg); return this.takes !== false; }, ...o });
    const run = (make) => {
      const reds = [], h = make((name, r) => { reds.push([name, r && r.why]); }), k1 = kid(), k2 = kid({ takes: false }), k3 = kid({ exitCode: 0 });
      const unsent = [h.endHeld(null, 'a hub never held'), h.endHeld(gm, 'a hub whose number moved'), h.endOwn(null, 'a child never started'), h.endOwn(k2, 'a child that took no signal', 'SIGTERM'), h.endKnown({ pid: noProcessPid(2) }, 'a process with no start')];
      const n = reds.length, over = [h.endOwn(k1, 'a child of this run'), h.endOwn(k3, 'a child whose exit is in'), h.endKnown({ pid: noProcessPid(3), starttime: 1 }, 'a process that is gone')];
      return { reds, n, late: reds.length - n, unsent: unsent.filter((r) => r.ok).length, asked: [k1.asked, k2.asked, k3.asked], over: over.map((r) => r.why || 'sent') };
    };
    const real = run(heldEnds), ctl = run((await import(pathToFileURL(mute).href)).heldEnds);
    const want = [['a hub never held', 'SIGKILL', 'no-record'], ['a hub whose number moved', 'SIGKILL', 'leader-moved'], ['a child never started', 'SIGKILL', 'no handle'], ['a child that took no signal', 'SIGTERM', 'gone'], ['a process with no start', 'SIGKILL', 'unknown-identity']];
    ok(real.n === want.length && real.unsent === 0 && verdictOf(want.every(([what, sg, why], i) => real.reds[i][0].startsWith(`END NOT SENT: ${sg} to `) && real.reds[i][0].includes(what) && real.reds[i][0].endsWith(` — ${why}`) && real.reds[i][1] === why)),
      `r15612: an end that was not sent is a red of the suite, with the signal, whom it was for and why (${real.reds.map(([n]) => n.replace('END NOT SENT: ', '')).join(' · ')})`);
    ok(real.late === 0 && JSON.stringify(real.asked) === JSON.stringify([['SIGKILL'], ['SIGTERM'], []]) && JSON.stringify(real.over) === JSON.stringify(['sent', 'gone', 'gone']),
      `…and an end that was sent, a child whose exit is in and a process that is gone are no red; the one whose exit is in gets no signal (${JSON.stringify(real.over)})`);
    ok(ctl.reds.length === 0 && ctl.unsent === 0, `CONTROL: the module with its one line of saying cut leaves the same ${want.length} unsent ends without a word (${ctl.reds.length} said) — RED`);
    let refused = ''; try { heldEnds(); } catch (e) { refused = e.message; }
    ok(refused.startsWith("heldEnds(red): the suite's own check is a undefined"), 'a suite that hands no check is refused at once: an unsent end would have nowhere to be said');
  }

  // THE TWO REAL LEGS (C8): a detached leader held by its handle; its two children known only through the snapshot; «gone» counts a zombie.
  // 主开发 r12298 (3): every session read is ONE bounded scan (membersOf): a read that was CUT (a crowded machine) proves nothing — the
  // leg says CUT by name and never takes it as a leak, nor as gone; a scene that did not form is said NOT FORMED, never a red
  const look = (L) => { const m = E.PI.membersOf({ sid: L }); return { n: m.length, cut: !!(m.scan && m.scan.cut) }; };
  const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 25)); } return fn(); };
  const realLeader = () => { const c = spawn('sh', ['-c', 'sleep 30 & sleep 30 & wait'], { detached: true, stdio: 'ignore' }); return { c, g: E.holdGroup(c), gone: new Promise((r) => c.on('exit', () => r(true))) }; };
  const A = realLeader();
  try {
    if (!(await until(() => look(A.c.pid).n >= 3, 3000))) console.log(`  - SKIP — NOT FORMED: REAL leg A: the shell and its two sleeps were not all seen in its session within 3 s (${JSON.stringify(look(A.c.pid))}): nothing judged`);
    else {
      const rA = E.endGroup(A.g, 'SIGKILL');
      await Promise.race([A.gone, new Promise((r) => setTimeout(r, 3000))]);
      const goneA = await until(() => { const l = look(A.c.pid); return l.n === 0 && !l.cut; }, 3000), lastA = look(A.c.pid);
      if (!goneA && lastA.cut) console.log(`  · REAL leg A: CUT — the session's read was a cut scan (a crowded machine): it proves nothing either way (${JSON.stringify(lastA)})`);
      else ok(gateOf(A.g) && rA.by === 'the handle' && verdictOf(goneA), `REAL: a detached leader held by its handle and its two children end together by the group's number while the handle is unreaped (${rA.by}); its session is empty after it`);
    }
  } finally { if (A.g) E.endGroup(A.g, 'SIGKILL', { say }); else { try { A.c.kill('SIGKILL'); } catch { /* gone */ } } }   // r12366 (5): no record — the handle
  const B = realLeader();
  try {
    if (!(await until(() => look(B.c.pid).n >= 3, 3000))) console.log(`  - SKIP — NOT FORMED: REAL leg B: the shell and its two sleeps were not all seen in its session within 3 s (${JSON.stringify(look(B.c.pid))}): nothing judged`);
    else {
      B.c.kill('SIGKILL');
      await Promise.race([B.gone, new Promise((r) => setTimeout(r, 3000))]);
      const kept = B.g && B.g.kept ? B.g.kept : null;
      const rB = E.endGroup(B.g, 'SIGKILL');
      if (kept && kept.cut) {   // the snapshot itself was cut: it proves nothing of the rest — the leg judges only that what it kept was ended
        console.log(`  · REAL leg B: CUT — the snapshot at the leader's reap was a cut scan (a crowded machine): it kept ${kept.ids.length} and proves nothing of the rest; no count is judged`);
        ok(rB.by === 'the snapshot' && rB.ended.length === kept.ids.length, `REAL (the snapshot CUT): endGroup ended what the snapshot kept, each by identity (${rB.ended.length} of ${kept.ids.length})`);
      } else {
        const goneB = await until(() => { const l = look(B.c.pid); return l.n === 0 && !l.cut; }, 3000), lastB = look(B.c.pid);
        if (!goneB && lastB.cut) console.log(`  · REAL leg B: CUT — the session's last read was a cut scan: it proves nothing either way (${JSON.stringify(lastB)}); ended ${rB.ended.length} of ${kept ? kept.ids.length : 0}`);
        else ok(gateOf(B.g) && gateOf(kept) && kept.ids.length === 2 && rB.by === 'the snapshot' && rB.ended.length === 2 && verdictOf(goneB), `REAL: the leader ended first by its own handle — its two orphans, known only through the snapshot kept at its reap, are ended each by its identity (${rB.ended.length} of ${kept ? kept.ids.length : 0}) and gone (a zombie counted gone)`);
      }
    }
  } finally { if (B.g) E.endGroup(B.g, 'SIGKILL', { say }); else { try { B.c.kill('SIGKILL'); } catch { /* gone */ } } }
  // REAL (r12450): a detached leader and its two sleeps get ONE SIGTERM through the record; a TERM ends each, so the session empties
  const C = realLeader();
  try {
    if (!(await until(() => look(C.c.pid).n >= 3, 3000))) console.log(`  - SKIP — NOT FORMED: REAL leg C: the shell and its two sleeps were not all seen in its session within 3 s (${JSON.stringify(look(C.c.pid))}): nothing judged`);
    else {
      const sentC = [], rC = E.signalGroup(C.g, 'SIGTERM', { kill: (q, sg) => { sentC.push([q, sg]); process.kill(q, sg); } });   // r12476 (4): its seam records every signal it sends
      const goneC = await until(() => { const l = look(C.c.pid); return l.n === 0 && !l.cut; }, 3000), lastC = look(C.c.pid);
      if (!goneC && lastC.cut) console.log(`  · REAL leg C: CUT — the session's read was a cut scan (a crowded machine): it proves nothing either way (${JSON.stringify(lastC)})`);
      else ok(gateOf(C.g) && rC.by === 'the handle' && JSON.stringify(sentC) === JSON.stringify([[-C.c.pid, 'SIGTERM']]) && verdictOf(goneC), `REAL (r12450, r12476 (4)): signalGroup sent EXACTLY ONE signal, SIGTERM to the group, and nothing else (${JSON.stringify(sentC)}); a TERM ends the detached leader and its two sleeps, and its session is empty after it`);
    }
  } finally { if (C.g) E.endGroup(C.g, 'SIGKILL', { say }); else { try { C.c.kill('SIGKILL'); } catch { /* gone */ } } }
  // REAL (r15612): a leader this process knows by its number and start alone (as a fixture's record names it) and what it leads: endLed
  // ends the leader, then each member by its own identity; asked again once they are gone it lists nothing and signals nothing
  const D = realLeader();
  try {
    if (!(await until(() => look(D.c.pid).n >= 3, 3000))) console.log(`  - SKIP — NOT FORMED: REAL leg D: the shell and its two sleeps were not all seen in its session within 3 s (${JSON.stringify(look(D.c.pid))}): nothing judged`);
    else {
      const idD = E.idOf(D.c.pid), redsD = [], { endLed } = (await import('./lib/held-ends.mjs')).heldEnds((name) => redsD.push(name));
      const rD = endLed(idD, 'a leader known by its record', 'sid');
      await Promise.race([D.gone, new Promise((r) => setTimeout(r, 3000))]);
      const goneD = await until(() => { const l = look(D.c.pid); return l.n === 0 && !l.cut; }, 3000), lastD = look(D.c.pid), againD = endLed(idD, 'the same leader', 'sid');
      if (!goneD && lastD.cut) console.log(`  · REAL leg D: CUT — the session's read was a cut scan (a crowded machine): it proves nothing either way (${JSON.stringify(lastD)})`);
      else ok(rD.ok === true && rD.target === D.c.pid && redsD.length === 0 && againD.why === 'gone' && verdictOf(goneD), `REAL (r15612): a leader known by its number and start ends with the two it leads, each by its own identity; its session is empty after it; asked again: ${againD.why}, no red`);
    }
  } finally { if (D.g) E.endGroup(D.g, 'SIGKILL', { say }); else { try { D.c.kill('SIGKILL'); } catch { /* gone */ } } }
  // REAL (主开发 r16009): a stand-in writes its OWN birth, number and start, and that line is what ends it;
  // endRest says by name what still ran, ends it and reads it again; a birth with no start is never signalled, and is a red
  {
    const HL = await import('./lib/held-ends.mjs'), fB = path.join(tmp, 'births'), redsB = [], okD = (c, n, d) => ok(c, c ? n : `${n} — ${JSON.stringify(d)}`), h = HL.heldEnds((name) => redsB.push(name));
    const kids = [], start = (...a) => { const c = spawn(...a); kids.push(c); return c; }, over = (c) => c.exitCode !== null || c.signalCode !== null;
    try {
      const shB = start('sh', ['-c', `${HL.shBirth('"$1"')}; echo "$2"; exec sleep 30`, 'sh', fB, 'its words'], { stdio: ['ignore', 'pipe', 'ignore'] });
      const kidC = start('sleep', ['30'], { stdio: 'ignore' }), bareB = start('sleep', ['30'], { stdio: 'ignore' });
      let words = ''; shB.stdout.on('data', (d) => { words += d; });
      await until(() => HL.birthsIn(fB).length === 1 && words.includes('\n'), 8000);
      const born = HL.birthsIn(fB), of = (c) => born.find((b) => b.pid === c.pid) || null, kernel = (c) => { const i = E.idOf(c.pid); return i ? String(i.starttime) : ''; };
      okD(born.length === 1 && !!of(shB) && String(of(shB).starttime) === kernel(shB) && words === 'its words\n', 'REAL (r16009): a shell stand-in writes its own number and the start the kernel holds of it; its arguments and words are untouched by it', { born, kernel: kernel(shB), words });
      const held = [[of(shB), 'the shell stand-in'], [kidC, 'a child by its handle'], [null, 'a child never started']];
      const rest = await h.endRest(held), out = await until(() => [shB, kidC].every(over), 3000), again = await h.endRest(held);
      okD(rest.ok === true && rest.held === 2 && rest.stood.length === 2 && rest.stood[0].startsWith('the shell stand-in, pid ') && rest.left.length === 0 && verdictOf(out) && again.ok === true && again.stood.length === 0 && redsB.length === 0, 'REAL (r16009): endRest ends what still ran — one by the birth it wrote, one by its handle — says each by name, and reads both gone; asked again, nothing ran', { rest, again, redsB });
      fs.writeFileSync(fB, `${bareB.pid} -\n${bareB.pid} 1`);   // the second line has no end: it is not whole yet
      const fO = path.join(tmp, 'births-odd'), P = noProcessPid(4);   // r16241: the odd lines, no process under any of them
      fs.writeFileSync(fO, `1 5\n0 5\n-7 5\nnot a birth\n\n${P} 0\n${P} 12 34\n${P}\n${P} 12`);
      const odd = HL.birthsIn(fO).map((b) => [b.pid === P, b.starttime]);
      okD(JSON.stringify(odd) === JSON.stringify([[true, null], [true, 12], [true, null]]), 'birthsIn over odd lines (r16241): the numbers one, nought and below, words and an empty line are no birth; a start of nought, or none, is no start (never signalled); of three words the first two are read; a line with no end is not read', { odd });
      const bare = HL.birthsIn(fB), r1 = h.endKnown(bare[0], 'a stand-in born with no start'), r2 = await h.endRest([[bare[0], 'a stand-in born with no start']], { ms: 300 });
      okD(bare.length === 1 && bare[0].starttime === null && r1.ok === false && redsB.length === 1 && redsB[0].startsWith('END NOT SENT: SIGKILL to a stand-in born with no start') && r2.ok === false && r2.left.length === 1 && r2.left[0].includes('born with no start: not signalled') && !over(bareB) && kernel(bareB) !== '', 'REAL (r16009): a birth with no start is never signalled (the process lives on), and both its end and the scene\'s close are red by name; a line without its end is not read', { bare, r1, r2, redsB });
    } finally { for (const c of kids) E.endChild(c); }
  }
  // REAL (主开发 r16241): THE TWO ROADS OUT OF A SUITE, each a small program of its own. An end not sent while it leaves sets the exit code (its count
  // is printed by then); a stop from outside runs the same end (armEnds). RED: the module with that line cut; an exit listener alone
  {
    const HLF = path.join(REPO, 'scripts', 'lib', 'held-ends.mjs'), HL = await import('./lib/held-ends.mjs'), hrefOf = (f) => pathToFileURL(f).href, unsentR = [], { endKnown } = HL.heldEnds((name) => unsentR.push(name));
    const cutF = path.join(tmp, 'held-ends-code-cut.mjs'), leaveF = path.join(tmp, 'leaves.mjs'), stopF = path.join(tmp, 'stopped.mjs');
    fs.writeFileSync(cutF, editAnchor(editAnchor(fs.readFileSync(HLF, 'utf8'), 'if (leaving && !process.exitCode) process.exitCode = 1; ', '', 'scripts/lib/held-ends.mjs'), "from './ends-by-identity.mjs'", `from ${JSON.stringify(hrefOf(path.join(REPO, 'scripts', 'lib', 'ends-by-identity.mjs')))}`, 'scripts/lib/held-ends.mjs'));
    fs.writeFileSync(leaveF, "const { heldEnds } = await import(process.argv[2]);\nconst { endKnown } = heldEnds((n) => console.log('RED ' + n));\nprocess.on('exit', () => endKnown({ pid: Number(process.argv[3]) }, 'a process with no start'));\nconsole.log('ALL PASS (1)');\nprocess.exit(0);\n");
    fs.writeFileSync(stopF, "import { spawn } from 'node:child_process';\nconst { heldEnds, armEnds, shBirth } = await import(process.argv[2]);\nconst { endOwn } = heldEnds((n) => console.log('RED ' + n));\nconst c = spawn('sh', ['-c', shBirth('\"$1\"') + '; exec sleep 60', 'sh', process.argv[3]], { stdio: 'ignore' }), end = () => endOwn(c, 'its sleep');\nif (process.argv[4] === 'armed') armEnds(end); else process.on('exit', end);\nconsole.log('UP');\nsetInterval(() => { }, 1000);\n");
    const kids = [], run = (...args) => { const c = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] }), r = { c, out: '' }; kids.push(c); c.stdout.on('data', (d) => { r.out += d; }); r.done = new Promise((res) => { c.on('close', (code, signal) => res({ code, signal, out: r.out })); c.on('error', (e) => res({ error: e.message })); }); return r; };
    const stopped = async (how) => {
      const f = path.join(tmp, `stopped-${how}.births`), r = run(stopF, hrefOf(HLF), f, how);
      const up = await until(() => HL.birthsIn(f).length === 1 && r.out.includes('UP'), 8000), [b] = HL.birthsIn(f);
      r.c.kill('SIGTERM'); const end = await r.done, overNow = () => E.PI.judge(b).verdict !== 'same';
      return { up, code: end.code, signal: end.signal, over: !!b && (how === 'armed' ? await until(overNow, 3000) : overNow()), b };
    };
    let left = null;
    try {
      const [whole, cut, armed, bareS] = await Promise.all([run(leaveF, hrefOf(HLF), String(noProcessPid(5))).done, run(leaveF, hrefOf(cutF), String(noProcessPid(5))).done, stopped('armed'), stopped('listener')]);
      left = bareS.b;
      const said = (r) => /^ALL PASS \(1\)\nRED END NOT SENT: SIGKILL to a process with no start/.test(r.out || '');
      ok(said(whole) && whole.code === 1 && said(cut) && cut.code === 0, `REAL (r16241): an end not sent on the exit road, after the count and a process.exit(0), is said AND the run ends with code ${whole.code} — RED (that line cut): the same words, code ${cut.code}`);
      ok(armed.up && armed.code === 130 && armed.over && bareS.up && bareS.signal === 'SIGTERM' && !bareS.over, `REAL (r16241): a suite stopped from outside (SIGTERM) runs its end: code ${armed.code}, its sleep over — RED (an exit listener alone, which a signal never runs): ended by ${bareS.signal}, its sleep lives on`);
    } finally { for (const c of kids) E.endChild(c); if (left) endKnown(left, 'the sleep the red left'); }
    ok(unsentR.length === 0, 'the sleep the red left is ended by the birth it wrote');
  }
  // REAL (主开发 r16406): A STAND-IN'S OWN LOG IS READ LINE BY LINE. One that cannot be read is a birth with no number: nobody is signalled for it and the
  // row that closes the suite is red by it. RED: a copy that passes it over says that nothing runs on
  {
    const HLF = path.join(REPO, 'scripts', 'lib', 'held-ends.mjs'), HL = await import('./lib/held-ends.mjs'), dropF = path.join(tmp, 'held-ends-drop.mjs'), odd = path.join(tmp, 'log-odd'), torn = path.join(tmp, 'log-torn'), P = noProcessPid(6);
    const line = (o) => JSON.stringify({ ns: 'x', ...o });
    fs.writeFileSync(dropF, editAnchor(editAnchor(fs.readFileSync(HLF, 'utf8'), 'return { pid: null, starttime: null, line: l.slice(0, 160) };\n  });', 'return null;\n  }).filter(Boolean);', 'scripts/lib/held-ends.mjs'), "from './ends-by-identity.mjs'", `from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts', 'lib', 'ends-by-identity.mjs')).href)}`, 'scripts/lib/held-ends.mjs'));
    fs.writeFileSync(odd, `${line({ pid: P, start: '12' })}\n${line({ pid: P, starttime: 13 })}\n\n7\nnull\n${line({ pid: P })}\n${line({ start: '14' })}\n${line({ pid: P, start: '15' })}`);   // the last one has no line end: it is not whole yet
    fs.writeFileSync(torn, `${line({ pid: P, start: '12' })}\n{"ns":"x","pid":${P},"sta\n`);
    const got = HL.loggedBirths(odd).map((b) => [b.pid === P, b.starttime, b.line || null]);
    ok(JSON.stringify(got) === JSON.stringify([[true, '12', null], [true, 13, null], [false, null, '7'], [false, null, 'null'], [true, null, null], [false, null, '{"ns":"x","start":"14"}']]) && HL.loggedBirths(path.join(tmp, 'no-such-log')).length === 0, `loggedBirths over odd lines (r16406): a number and a start, in either spelling; a line that is no object, or names no number, is a birth with none and carries its text; no start is no start; a line with no end is not read; no such file, none`);
    const close = async (M) => { const reds = [], h = M.heldEnds((n) => reds.push(n)), rows = M.loggedBirths(torn).map((b) => [b, 'a browser of the stand-in']), rest = await h.endRest(rows, { ms: 50 }); for (const [b, what] of rows) h.endKnown(b, what); return { ok: rest.ok, held: rest.held, left: rest.left, reds }; };
    const ours = await close(HL), drops = await close(await import(pathToFileURL(dropF).href)), named = (s) => /^(END NOT SENT: SIGKILL to )?a browser of the stand-in,? \(?a line of its log that cannot be read: «\{"ns":"x","pid":/.test(s || '');
    ok(ours.ok === false && ours.held === 2 && ours.left.length === 1 && named(ours.left[0]) && ours.reds.length === 1 && named(ours.reds[0]) && drops.ok === true && drops.held === 1 && drops.reds.length === 0, `a line cut short (r16406): the suite's close and its end are red by that line, and the one before it is still read — RED (a copy that passes it over): «nothing runs on», ${drops.held} held`);
  }
  // REAL (主开发 r16427): A RECORD OF THE PRODUCT'S (a keeper's own, a wrapper's side file) names what it runs by number, start and boot. One that cannot be read is
  // a birth with no number, as a log's line is. RED: a copy that reads it as «nobody» says that nothing runs on
  {
    const HLF = path.join(REPO, 'scripts', 'lib', 'held-ends.mjs'), HL = await import('./lib/held-ends.mjs'), quietF = path.join(tmp, 'held-ends-quiet.mjs'), P = noProcessPid(7), Q = noProcessPid(8);
    fs.writeFileSync(quietF, editAnchor(editAnchor(fs.readFileSync(HLF, 'utf8'), "return e.code === 'ENOENT' ? [] : [[{ pid: null", 'return true ? [] : [[{ pid: null', 'scripts/lib/held-ends.mjs'), "from './ends-by-identity.mjs'", `from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts', 'lib', 'ends-by-identity.mjs')).href)}`, 'scripts/lib/held-ends.mjs'));
    const both = { keeper: 'a keeper', child: 'its agent' }, rec = (name, text) => { const f = path.join(tmp, `rec-${name}.json`); fs.writeFileSync(f, text); return f; };
    const got = [{ keeperPid: P, keeperStart: 'l12', childPid: Q, childStart: 'l13', bootId: 'b' }, { childPid: Q, childStart: 'l14', childBoot: 'c' }, { childPid: Q, childStart: '' }].flatMap((o, i) => HL.recordedBirths(rec(i, JSON.stringify(o)), both)).map(([id, what]) => [id.pid, id.starttime, id.bootId, what]);
    const nobody = [path.join(tmp, 'no-such-record.json'), rec('empty', '{"keeperPid":null,"childPid":0}'), rec('null', 'null')].map((f) => HL.recordedBirths(f, both).length);
    ok(JSON.stringify(got) === JSON.stringify([[P, 12, 'b', 'a keeper'], [Q, 13, 'b', 'its agent'], [Q, 14, 'c', 'its agent'], [Q, null, '', 'its agent']]) && nobody.every((n) => n === 0), `recordedBirths (r16427): a keeper's record names the two of it, a wrapper's side file the one, each with its start and its boot; a number with no start is a birth with none; no record, or none named in it: nobody — ${JSON.stringify({ got, nobody })}`);
    const torn = rec('torn', '{"childPid":12,"chi'), close = async (M) => M.heldEnds(() => { }).endRest(M.recordedBirths(torn, both), { ms: 50 }), ours = await close(HL), quiet = await close(await import(pathToFileURL(quietF).href));
    ok(ours.ok === false && ours.held === 1 && ours.left.length === 1 && gateOf(/^what a record names, a record that cannot be read: «rec-torn\.json: /.test(ours.left[0])) && quiet.ok === true && quiet.held === 0, `a record cut short (r16427): the suite's close is red by its name, nobody is signalled — RED (a copy that reads it as «nobody»): «nothing runs on» — ${JSON.stringify({ ours, quiet })}`);
  }
  // REAL (主开发 r16406): THE STAND-IN BROWSER TWELVE SUITES SHARE ends what its state names by number AND start. A state with no start may name another's process.
  // RED: the stand-in as it was, «no start» read as «the same»
  {
    const FA = await import('./fixtures/fake-agent-browser.mjs'), kids = [], redsF = [], { endKnown } = (await import('./lib/held-ends.mjs')).heldEnds((name) => redsF.push(name)), made = [];
    const make = (tag, was) => {
      const st = path.join(tmp, `ab-${tag}`), f = FA.writeFakeAgentBrowser(path.join(tmp, `ab-${tag}-bin`), st); made.push(st);
      if (was) fs.writeFileSync(f.bin, editAnchor(fs.readFileSync(f.bin, 'utf8'), 'const still = (s) => s.start != null && startOf', 'const still = (s) => s.start == null || startOf', 'scripts/fixtures/fake-agent-browser.mjs'));
      return { st, f };
    };
    /** one call of the stand-in over a state that names a sleep of this suite → does the sleep live, was it told to end */
    const ask = async ({ st, f }, words, { start = false, v = '0.38.1' } = {}) => {
      const c = spawn('sleep', ['30'], { stdio: 'ignore' }); kids.push(c); const id = E.idOf(c.pid), n0 = f.restarts().length, c0 = f.closes().length;
      fs.writeFileSync(path.join(st, 'x.json'), JSON.stringify({ pid: c.pid, version: '0.38.1', ...(start ? { start: String(id.starttime) } : {}) }));
      const r = spawnSync(process.execPath, [f.bin, ...words], { encoding: 'utf8', env: { PATH: process.env.PATH || '/usr/bin:/bin', FAKE_AB_STATE: st, AGENT_BROWSER_NAMESPACE: 'x', FAKE_AB_VERSION: v } });
      const ends = f.restarts().length - n0 + f.closes().slice(c0).reduce((n, x) => n + x.closed, 0), over = () => E.PI.judge(id).verdict !== 'same';
      return { code: r.status, ends, lives: ends ? !(await until(over, 3000)) : !over(), said: String(r.stderr).includes(` ends nobody: pid ${c.pid} stands in its state with no start`) };
    };
    try {
      const now = make('now', false), was = make('was', true), say2 = (x) => JSON.stringify(x);
      const [a, b, c] = [await ask(now, ['close', '--all']), await ask(now, ['get', 'cdp-url'], { v: '0.39.9' }), await ask(now, ['close', '--all'], { start: true })];
      ok(a.code === 0 && a.ends === 0 && a.lives && a.said && b.code === 0 && b.ends === 0 && b.lives && b.said && c.code === 0 && c.ends === 1 && !c.lives && !c.said, `REAL (r16406): the shared stand-in browser, asked to close and asked by another version, signals nobody where its state names no start, and says so; with the start it ends that process — ${say2([a, b, c])}`);
      const [ra, rb] = [await ask(was, ['close', '--all']), await ask(was, ['get', 'cdp-url'], { v: '0.39.9' })];
      ok(ra.ends === 1 && !ra.lives && rb.ends === 1 && !rb.lives, `RED (r16406; «no start» read as «the same», as it was): both calls end a process by its number alone — ${say2([ra, rb])}`);
    } finally { for (const c of kids) E.endChild(c); for (const st of made) for (const id of FA.startedIn(st)) endKnown(id, 'the browser the red started again'); }
    ok(redsF.length === 0, 'the browser the red started again is ended by the birth its log carries');
    // a suite that writes a stand-in, points it at a second folder too and arms nothing itself, stopped by a hang-up. RED: the stand-in's file with its
    // arming cut, and with its walk of the one folder alone
    const FAF = path.join(REPO, 'scripts', 'fixtures', 'fake-agent-browser.mjs'), hupF = path.join(tmp, 'hung-up.mjs'), runs = [], places = [];
    const copyOf = (name, from, to) => { const f = path.join(tmp, name); fs.writeFileSync(f, editAnchor(editAnchor(fs.readFileSync(FAF, 'utf8'), from, to, 'scripts/fixtures/fake-agent-browser.mjs'), "from '../lib/held-ends.mjs'", `from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts', 'lib', 'held-ends.mjs')).href)}`, 'scripts/fixtures/fake-agent-browser.mjs')); return f; };
    const bareF = copyOf('fake-unarmed.mjs', 'armEnds(() => {\n  const stood = [];', '(() => {\n  const stood = [];'), oneF = copyOf('fake-one-folder.mjs', 'return [own, ...new Set(', 'return [own]; void [...new Set(');
    fs.writeFileSync(hupF, "import fs from 'node:fs';\nimport { spawnSync } from 'node:child_process';\nconst { writeFakeAgentBrowser } = await import(process.argv[2]);\nconst own = process.argv[3], f = writeFakeAgentBrowser(own + '-bin', own);\nfs.mkdirSync(own + '-2');\nfor (const st of [own, own + '-2']) spawnSync(process.execPath, [f.bin, 'open', 'about:blank'], { env: { PATH: process.env.PATH, FAKE_AB_STATE: st } });\nconsole.log('UP');\nsetTimeout(() => { }, 60000);\n");
    /** → how it ended, and which of its two browsers (its own folder's, the second one's) is over; `want` of them are waited for */
    const hungUp = async (file, own, want) => {
      const c = spawn(process.execPath, [hupF, pathToFileURL(file).href, own], { stdio: ['ignore', 'pipe', 'pipe'] }), at = [own, `${own}-2`]; let out = '', err = ''; runs.push(c); places.push(...at); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; process.stderr.write(d); });
      const gone = new Promise((r) => c.on('close', (code, signal) => r({ code, signal }))), up = await until(() => out.includes('UP') || c.exitCode !== null, 30000), ids = at.map((d) => FA.startedIn(d)[0]);
      c.kill('SIGHUP'); const end = await gone, over = (id) => !!id && E.PI.judge(id).verdict !== 'same';
      await until(() => ids.filter(over).length >= want, 3000);
      return { by: end.code ?? end.signal, up, born: ids.filter(Boolean).length, over: ids.map(over), named: ids.filter((id) => id && err.includes(`a browser of the stand-in, pid ${id.pid}`)).length };
    };
    try {
      const [armed, bare, one] = await Promise.all([hungUp(FAF, path.join(tmp, 'ab-hup'), 2), hungUp(bareF, path.join(tmp, 'ab-hup-bare'), 0), hungUp(oneF, path.join(tmp, 'ab-hup-one'), 1)]), is = (r, by, over) => JSON.stringify(r) === JSON.stringify({ by, up: true, born: 2, over, named: over.filter(Boolean).length });
      ok(is(armed, 130, [true, true]) && is(bare, 'SIGHUP', [false, false]) && is(one, 130, [true, false]), `REAL (r16406): a hang-up ends what the shared stand-in started, in its own folder and in the one a caller pointed it at, and each is named where it is ended (r16430) — RED (the arming cut): both live on; RED (its own folder walked alone): the other lives on — ${JSON.stringify({ armed, bare, one })}`);
    } finally { for (const c of runs) E.endChild(c); for (const d of places) for (const id of FA.startedIn(d)) endKnown(id, 'a browser the hang-up left'); }
    ok(redsF.length === 0, 'the browsers the red copies left are ended by the births their logs carry');
  }
  // REAL (主开发 r16474): an agent a suite stops goes by the record it wrote under its root; a record whose number came back, or none, ends nobody
  {
    const HE = await import('./lib/held-ends.mjs'), redsA = [], okA = (c, n, d) => ok(c, c ? n : `${n} — ${JSON.stringify(d)}`), h = HE.heldEnds((name) => redsA.push(name));
    const kids = [spawn('sleep', ['30'], { stdio: 'ignore' }), spawn('sleep', ['30'], { stdio: 'ignore' })], [mine, other] = kids, over = (c) => c.exitCode !== null || c.signalCode !== null;
    const rootOf = (name, rec) => { const r = path.join(tmp, name); fs.mkdirSync(path.join(r, 'state'), { recursive: true }); fs.writeFileSync(path.join(r, 'state', 'agentd.lock'), String(other.pid)); if (rec) fs.writeFileSync(path.join(r, 'state', 'agentd.birth'), JSON.stringify(rec)); return r; };
    try {
      const token = (c) => PI.startToken(c.pid), boot = PI.bootToken();
      const r1 = h.stopAgent(rootOf('agent-one', { pid: mine.pid, start: token(mine), boot })), gone = await until(() => over(mine), 3000), rest = await h.endRest(h.agents);
      okA(r1.ok === true && verdictOf(gone) && mine.signalCode === 'SIGTERM' && h.agents.length === 1 && h.agents[0][0].pid === mine.pid && h.agents[0][1] === 'the agent under agent-one' && rest.ok === true && rest.held === 1 && redsA.length === 0, 'REAL (r16474): stopAgent ends the agent its root\'s birth record names, softly, and keeps what it read for the suite\'s close', { r1, rest, redsA, sig: mine.signalCode });
      const r2 = h.stopAgent(rootOf('agent-two', { pid: other.pid, start: 'l1', boot })), after = redsA.length, r3 = h.stopAgent(rootOf('agent-three', null));
      okA(r2.ok === false && r2.why === 'pid-recycled' && after === 0 && r3.ok === false && redsA.length === 1 && redsA[0].startsWith('END NOT SENT: SIGTERM to the agent under agent-three') && h.agents.length === 2 && !over(other) && E.idOf(other.pid) !== null, 'REAL (r16474): a record whose number another process carries now needs no end; no record is a red by name; the process their lock file names lives on', { r2, r3, redsA });
    } finally { for (const c of kids) E.endChild(c); }
  }
  // r12366 (5): a REAL leg with NO record: a shell that leads no session of its own (not spawned detached) gets no record, said; it is
  // ended by its own handle and is gone
  {
    const saidN = said.length;
    const c = spawn('sh', ['-c', 'exec sleep 30'], { stdio: 'ignore' });
    const goneN = new Promise((r) => c.on('exit', () => r(true)));
    const gN = E.holdGroup(c, { say });
    try { c.kill('SIGKILL'); } catch { /* gone */ }
    const goneNow = await Promise.race([goneN, new Promise((r) => setTimeout(() => r(false), 3000))]);
    ok(gN === null && /leads no session of its own/.test(said.slice(saidN).join(' ')) && goneNow === true,
      `REAL: a shell with NO record (it leads no session of its own) is refused by name, then ended by its own handle and gone (${goneNow ? 'gone' : 'still there after 3 s'})`);
  }
}
console.log('— B-0bd4 U0: the Windows birth reader (one road, at a spawn and at a signal) and the kill answer the hub reads');
{
  const W = { platform: 'win32' };
  const NOPID = 99999999;   // above any pid_max: no process here holds it (a mistaken real read finds nothing)
  const FT = '134088123456789012', FT2 = '134088123456789099';
  const fed = (stdout, status = 0, error = null) => { const seen = []; return { seen, run: (cmd, args, o) => { seen.push({ cmd, args, o }); return { status, stdout, error }; } }; };
  // (1) the command: one powershell, Get-Process -Id N, its StartTime as a UTC FILETIME, bounded and hidden — never the CIM road
  const f1 = fed(FT + '\r\n');
  const r1 = PI.winBirthOf(NOPID, { run: f1.run });
  const a1 = f1.seen[0] || { args: [] }, cmd1 = String(a1.args[a1.args.length - 1] || '');
  ok(r1.ran === true && r1.filetime === FT && r1.gone === false && f1.seen.length === 1 && a1.cmd === 'powershell.exe' && gateOf(a1.args.includes('-NoProfile')) && gateOf(a1.args.includes('-NonInteractive'))
    && gateOf(cmd1.includes(`Get-Process -Id ${NOPID} `)) && gateOf(cmd1.includes('$p.StartTime.ToFileTimeUtc()')) && !/Cim|Win32_Process|wmic/i.test(cmd1) && a1.o.timeout === PI.WIN_BIRTH_MS && a1.o.windowsHide === true,
    `ONE powershell read: Get-Process -Id <pid> StartTime as a UTC FILETIME (never the CIM road, two ticks lower), bounded ${PI.WIN_BIRTH_MS} ms → ${JSON.stringify(r1)}`);
  // (2) its answers: 'gone' → gone; a failed run, a timeout, any other words → NOT READ (never «gone»: it may be ours and live)
  const asGone = PI.winBirthOf(NOPID, { run: fed('gone\r\n').run });
  const notRead = [['exit 1', fed('', 1)], ['a timeout', fed('', null, Object.assign(new Error('spawnSync powershell.exe ETIMEDOUT'), { code: 'ETIMEDOUT' }))],
    ['no powershell', fed('', null, Object.assign(new Error('spawnSync powershell.exe ENOENT'), { code: 'ENOENT' }))], ['words', fed('Get-Process : Access is denied\r\n')], ['nothing', fed('')]]
    .map(([n, f]) => [n, PI.winBirthOf(NOPID, { run: f.run }), f.seen.length]);
  ok(gateOf(asGone.ran) && gateOf(asGone.gone) && asGone.filetime === null, `'gone' → gone (${JSON.stringify(asGone)})`);
  ok(verdictOf(notRead.every(([, r, runs]) => r.ran === false && r.gone === false && r.filetime === null && runs === 1)), `a failed run, a timeout, no powershell, words, nothing → NOT READ, never gone — ONE run each, no second road (${notRead.map(([n, r]) => n + ':' + (r.ran ? 'ran' : 'unread')).join(', ')})`);
  // (3) birthToken — the writer's and the signal's one road: win32 → 'w'+FILETIME in ONE read; gone / unread → '' (no guess); elsewhere startToken's
  let reads = 0;
  const birthOf = (map) => (pid) => { reads++; const v = map[pid]; return v === undefined ? { ran: true, filetime: null, gone: true } : v === null ? { ran: false, filetime: null, gone: false } : { ran: true, filetime: v, gone: false }; };
  reads = 0; const tokW = PI.birthToken(NOPID, { ...W, winBirth: birthOf({ [NOPID]: FT }) });
  ok(tokW === 'w' + FT && reads === 1, `win32: the birth is 'w' + its FILETIME, ONE read (${tokW}, ${reads} read)`);
  ok(PI.birthToken(NOPID, { ...W, winBirth: birthOf({}) }) === '' && PI.birthToken(NOPID, { ...W, winBirth: birthOf({ [NOPID]: null }) }) === '', 'win32: gone or not read → no birth (\'\'): the writer records none, never a guess');
  ok(PI.birthToken(process.pid) === PI.startToken(process.pid) && verdictOf(/^l\d+$/.test(PI.birthToken(process.pid))), `elsewhere it is startToken's, unchanged (this process: ${PI.birthToken(process.pid)})`);
  // (4) identityFromToken: a 'w' token → a FILETIME identity; a malformed one stays birthless (never signalled)
  const idW = PI.identityFromToken(NOPID, 'w' + FT), idBad = PI.identityFromToken(NOPID, 'w12ab');
  ok(idW.filetime === FT && idW.starttime === null && !idBad.filetime && idBad.starttime === null && !idBad.lstart, `'w'+FILETIME → {filetime}; 'w12ab' → birthless (${JSON.stringify(idW)} / ${JSON.stringify(idBad)})`);
  // (5) judge / signalIdentity on a Windows birth: ONE read by the same road — same → signalled; another birth → pid-recycled; gone; not read → unknown
  const sentW = [], saidW = [];
  PI._resetReported();
  const sigW = (map) => { reads = 0; const r = PI.signalIdentity(idW, 'SIGTERM', { winBirth: birthOf(map), kill: (p, sg) => sentW.push(`${p}:${sg}`), say: (l) => saidW.push(l), what: 'a Windows child' }); return `${r.ok ? 'sent' : r.why}/${reads}`; };
  const vW = [sigW({ [NOPID]: FT }), sigW({ [NOPID]: FT2 }), sigW({}), sigW({ [NOPID]: null })];
  ok(vW.join() === 'sent/1,pid-recycled/1,gone/1,unknown/1' && sentW.join() === `${NOPID}:SIGTERM`, `same → signalled · another birth → pid-recycled · gone · not read → unknown, each ONE read (${vW.join(' · ')}; sent ${sentW.join()})`);
  ok(saidW.length === 2 && gateOf(saidW[0].includes(`start ${FT2} ≠ recorded ${FT}`)) && verdictOf(/not signalled$/.test(saidW[1])), `the journal names the two births of a recycled pid, and the unread one (${saidW.length} lines)`);
  // (6) the kill's ANSWER → what the person who pressed is told (the hub's dial Terminate reads it): a refused birthless record is
  // NEVER «stopped»; an unread birth, no answer, a lost link may run on; an older agent answers nothing (as before)
  const ANS = [[{ ok: true }, 'stopped'], [{ ok: null }, 'stopped'], [undefined, 'stopped'], [{ ok: false, why: 'gone' }, 'stopped'], [{ ok: false, why: 'recycled', pid: 7 }, 'stopped'], [{ ok: false, why: 'no-session' }, 'stopped'],
    [{ ok: false, why: 'unprovable', pid: 7 }, 'no-birth'], [{ ok: false, why: 'unread', pid: 7 }, 'unconfirmed'], [{ ok: false, why: 'error' }, 'unconfirmed'], [{ ok: null, why: 'no-answer' }, 'unconfirmed'], [{ ok: null, why: 'link-lost' }, 'unconfirmed']];
  const gotA = ANS.map(([r]) => PI.killAnswerOutcome(r));
  ok(verdictOf(gotA.every((g, i) => g === ANS[i][1])), `every kill answer → its outcome (${ANS.map(([r], i) => `${r ? (r.why || r.ok) : 'none'}→${gotA[i]}`).join(', ')})`);
  const nb = PI.noBirthWords('fix the parser', 'build-box');
  const dictOf = async (f) => (await import(pathToFileURL(path.join(REPO, 'src/lib', f)).href)).default || {};
  const zh = (await dictOf('i18n-zh.js'))[nb.i18n.key], ja = (await dictOf('i18n-ja.js'))[nb.i18n.key];
  ok(nb.text === 'No stop was sent to «fix the parser» on build-box: its start was never recorded — if it still runs there, end it on that machine.' && nb.i18n.params.machine === 'build-box' && typeof zh === 'string' && gateOf(zh.includes('{name}')) && gateOf(zh.includes('{machine}')) && typeof ja === 'string' && gateOf(ja.includes('{name}')) && verdictOf(ja.includes('{machine}')),
    `the words: what was not done, why, the one thing to do — and its zh / ja rows (${nb.text} | ${zh} | ${ja})`);
  // (7) THE HUB'S DOOR reads that outcome: no-birth → the named words; anything not stopped → the unconfirmed words
  const WSH = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const dialOf = (w) => w.slice(w.indexOf("hosts.deviceBounded(session.host, 8000, { by: actBy }).then(async (dm) => {"), w.indexOf("}).catch((e) => { console.warn('[dial] terminate teardown unreachable:'"));
  const doorPin = (w) => { const dial = dialOf(w); return dial.includes('outcome = PI.killAnswerOutcome(session._killAnswered || await dm.killPipeSession(sidSafe));') && /if \(outcome === 'no-birth'\) \{[^\n]*notifyKillNoBirth\(session\.name \|\| sidSafe, h\.name, \{ host: session\.host, conv: data\.sessionId \}\); \}\n\s*else if \(outcome !== 'stopped'\) notifyKillUnconfirmed\(h\.name, \{ host: session\.host, outcome \}\);/.test(dial)
    && /const notifyKillNoBirth = \(name, hostName, ids = \{\}\) => \{[^\n]*\n\s*const w = PI\.noBirthWords\(name, hostName\);/.test(w); };
  ok(verdictOf(doorPin(WSH)), 'the dial Terminate reads the answer: no-birth → «no stop was sent … if it still runs there, end it on that machine» by name; not stopped → the unconfirmed words');
  // r6796 (1): EVERY refusal is said — neither notice is kept (a kept key silences the second Terminate of that conversation for the hub's life)
  const noticeBody = (name) => { const i = WSH.indexOf(`const ${name} = (`); return i < 0 ? '' : WSH.slice(i, WSH.indexOf('\n  };', i)); };
  const noBirthSaid = (b) => /serverNotice\?\.\(`kill-no-birth:[^\n]*, keep: false \}\)/.test(b), unconfSaid = (b) => /\{ level: 'warn', keep: false[ ,]/.test(b);   // B-ae8c step two: the journal's twin rides after keep: false
  ok(gateOf(noBirthSaid(noticeBody('notifyKillNoBirth'))) && verdictOf(unconfSaid(noticeBody('notifyKillUnconfirmed'))), 'the no-birth and the unconfirmed notices are said at EVERY Terminate (keep: false — never a key kept for the hub\'s life)');
  ok(!noBirthSaid(noticeBody('notifyKillNoBirth').replace(', keep: false })', ' })')) && !unconfSaid(noticeBody('notifyKillUnconfirmed').replace("{ level: 'warn', keep: false", "{ level: 'warn'")), 'CONTROL: either notice without keep: false (the release\'s kept key) fails the pin above');

  // RED CONTROLS (the release's roads): (a) its reader — no Windows branch: a LIVE Windows process gets no birth (startToken: no
  // /proc entry, no ps there) and every record is birthless; (b) its hub — any answer at all read as «stopped» (killed = true)
  const relSrc = editAnchor(src, 'function birthToken(pid, opts) {\n  if (!isWin(opts)) return startToken(pid);', 'function birthToken(pid, opts) {\n  return startToken(pid);', 'src/proc-identity.js');
  fs.writeFileSync(path.join(tmp, 'proc-identity-release-road.js'), relSrc);
  const REL = require(path.join(tmp, 'proc-identity-release-road.js'));
  reads = 0; const relTok = REL.birthToken(NOPID, { ...W, winBirth: birthOf({ [NOPID]: FT }) });
  ok(relSrc !== src && relTok === '' && reads === 0, `CONTROL (the release's road): a reader with no Windows branch records NO birth for a live Windows process ('${relTok}', ${reads} read) — every kill refused, said nowhere`);
  // the release's hub door, planted back (any answer read as stopped: `killed = true`), fails the door pin
  const relDoor = editAnchor(WSH, "                try { outcome = PI.killAnswerOutcome(session._killAnswered || await dm.killPipeSession(sidSafe)); }", "                let killed = false;\n                try { await dm.killPipeSession(sidSafe); killed = true; }", 'src/ws-handler.js');   // stale-pins: kept
  ok(relDoor !== WSH && !doorPin(relDoor), 'CONTROL (the release\'s hub): a Terminate that reads any answer as stopped fails the door pin');
  // r6796 (4) THE MISSING REDS: (a) ONE road compared with ITSELF, no tolerance — a read two ticks LOWER (the CIM road's measured
  // disagreement) is ANOTHER process; a judge with a ±2-tick window is RED
  const FTm2 = (BigInt(FT) - 2n).toString();
  const tol = (P) => { reads = 0; const r = P.signalIdentity(idW, 'SIGTERM', { winBirth: birthOf({ [NOPID]: FTm2 }), kill: () => { }, say: () => { }, what: 'tolerance' }); return r.ok ? 'sent' : r.why; };
  const tolSrc = editAnchor(src, 'return b.filetime === String(rec.filetime) ?', 'return (BigInt(b.filetime) - BigInt(rec.filetime)) ** 2n <= 4n ?', 'src/proc-identity.js');
  fs.writeFileSync(path.join(tmp, 'proc-identity-tolerance.js'), tolSrc);
  const TOL = require(path.join(tmp, 'proc-identity-tolerance.js'));
  ok(tol(PI) === 'pid-recycled', `a birth read two ticks lower than the recorded one is ANOTHER process — never signalled (${tol(PI)})`);
  ok(tolSrc !== src && tol(TOL) === 'sent', `CONTROL: a judge with a ±2-tick window signals it (${tol(TOL)}) — RED`);
  // (b) a SECOND road after a failed read (the CIM road as a fallback) is RED: one run per read, counted
  const twoSrc = editAnchor(src, "  if (r.error || r.status !== 0) return { ran: false, filetime: null, gone: false };", "  if (r.error || r.status !== 0) { ((opts && opts.run) || spawnSync)('powershell.exe', ['-Command', 'Get-CimInstance Win32_Process'], {}); return { ran: false, filetime: null, gone: false }; }", 'src/proc-identity.js');
  fs.writeFileSync(path.join(tmp, 'proc-identity-two-roads.js'), twoSrc);
  const TWO = require(path.join(tmp, 'proc-identity-two-roads.js'));
  const f2 = fed('', 1); TWO.winBirthOf(NOPID, { run: f2.run });
  ok(twoSrc !== src && f2.seen.length === 2, `CONTROL: a copy that tries a second road after a failed read runs ${f2.seen.length} programs — the one-run leg above is RED for it`);
  // (c) only a PLAIN integer reaches a run
  const odd = ['12; calc', '0x10', '1e3', -5, 1.5, '', null, '0', 1];
  const oddRuns = odd.map((x) => { const f = fed(FT + '\r\n'); const r = PI.winBirthOf(x, { run: f.run }), tok = PI.birthToken(x, { platform: 'win32', run: f.run }); return [x, f.seen.length, r.filetime, tok]; });
  ok(verdictOf(oddRuns.every(([, runs, ft, tok]) => runs === 0 && ft === null && tok === '')), `a pid that is not a plain integer never reaches a run (${oddRuns.map(([x, n]) => JSON.stringify(x) + ':' + n).join(', ')})`);
  // r6796 (3): the program by the system root's own path; the bare name only with no root named
  const PSP = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  const fR = fed(FT + '\r\n'); PI.winBirthOf(NOPID, { run: fR.run, env: { SystemRoot: 'C:\\Windows' } });
  ok(PI.powershellPath({ SystemRoot: 'C:\\Windows' }) === PSP && PI.powershellPath({ SYSTEMROOT: 'C:\\Windows' }) === PSP && PI.powershellPath({}) === 'powershell.exe' && fR.seen.length === 1 && fR.seen[0].cmd === PSP,
    `the read starts ${PSP} (built from SystemRoot), never a bare name found first in the agent's folder; no root named → the bare name`);
  // r6859 (1): a system root that is NOT an absolute path (a bare word, a relative one, separators only) is not trusted — no program is
  // started, the birth reads «not read»; a trailing separator on a true root is dropped
  const fT = fed(FT + '\r\n'); const rT = PI.winBirthOf(NOPID, { run: fT.run, env: { SystemRoot: 'C:\\Windows\\' } });
  const untrusted = ['Windows', '..\\Windows', '\\\\', '/', '.'].map((root) => { const f = fed(FT + '\r\n'); const r = PI.winBirthOf(NOPID, { run: f.run, env: { SystemRoot: root } }); return [root, f.seen.length, r.ran, r.gone]; });
  ok(fT.seen.length === 1 && fT.seen[0].cmd === PSP && rT.filetime === FT && verdictOf(untrusted.every(([, n, ran, gone]) => n === 0 && ran === false && gone === false)),
    `a trailing separator is dropped (${fT.seen[0] && fT.seen[0].cmd}); a root that is not absolute starts NOTHING and reads «not read» (${untrusted.map(([r, n]) => JSON.stringify(r) + ':' + n).join(', ')})`);
  // r6859 (2): a pid that is not PLAIN (a leading zero, a decimal point, an exponent, a space) reads «NOT READ», never «gone» — a damaged
  // record is exactly where the answer must be the careful one (the judge then answers unknown, never gone)
  const damaged = ['012', '1.5', '1e3', ' 12', '12 '].map((x) => { const f = fed(FT + '\r\n'); const r = PI.winBirthOf(x, { run: f.run }); return [x, f.seen.length, r.ran, r.gone]; });
  const jDam = PI.judge({ pid: '012', filetime: FT }, { winBirth: undefined, run: fed(FT).run }).verdict;
  ok(gateOf(damaged.every(([, n, ran, gone]) => n === 0 && ran === false && gone === false)) && jDam === 'unknown', `a damaged pid: no run, NOT READ — never gone (${damaged.map(([x]) => JSON.stringify(x)).join(', ')}; judge: ${jDam})`);
  const damSrc = editAnchor(src, "  if (!plainPid(pid)) return { ran: false, filetime: null, gone: false };", "  if (!plainPid(pid)) return { ran: true, filetime: null, gone: true };", 'src/proc-identity.js');   // stale-pins: kept
  fs.writeFileSync(path.join(tmp, 'proc-identity-damaged-gone.js'), damSrc);
  const DAM = require(path.join(tmp, 'proc-identity-damaged-gone.js'));
  const jDamRel = DAM.judge({ pid: '012', filetime: FT }, { run: fed(FT).run }).verdict;
  ok(damSrc !== src && jDamRel === 'gone', `CONTROL: the follow's «gone» for a damaged pid makes the judge answer «${jDamRel}» (the kill would say stopped of a process nobody looked at) — RED`);
}

// ── B-0bd4 U1 (主开发 r6722 / r6725 / r6740): ONE WAY TO READ A BIRTH, AN UNREAD ONE NEVER «GONE», A RECORD WITH NO BIRTH NEVER SIGNALLED
console.log('— B-0bd4 U1: the birth read (C locale + UTC on ps; unread told from gone), the agent ended by its own birth record');
{
  const errOf = (code) => Object.assign(new Error(code), { code });
  const STAT = (t) => `4242 (sleep) S 1 4242 4242 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 ${t} 1000 10\n`;
  const readSeq = (...outs) => { let n = 0; const f = () => { const o = outs[Math.min(n, outs.length - 1)]; n++; if (o instanceof Error) throw o; return o; }; f.count = () => n; return f; };
  // (1) procfs: ENOENT is gone (one read); a refused read is tried again — three reads — then UNREAD, never gone; a read that comes back gives the birth
  const g1 = readSeq(errOf('ENOENT')), u1 = readSeq(errOf('EMFILE')), b1 = readSeq(errOf('EMFILE'), STAT(777));
  const rg = PI.startTokenOf(4242, { read: g1, procfs: true }), ru = PI.startTokenOf(4242, { read: u1, procfs: true }), rb = PI.startTokenOf(4242, { read: b1, procfs: true });
  ok(rg.token === '' && !rg.unread && g1.count() === 1 && ru.token === '' && gateOf(ru.unread) && u1.count() === 3 && rb.token === 'l777' && b1.count() === 2,
    `procfs: ENOENT → gone (1 read) · EMFILE ×3 → UNREAD (3 reads) · EMFILE then the line → its birth (${JSON.stringify([rg, ru, rb])})`);
  // RED: the release's rule (any error read as gone) answers the refused read «gone»
  const goneSrc = editAnchor(src, "    if (code === 'ENOENT' || code === 'ESRCH') break;", '    break;', 'src/proc-identity.js');
  fs.writeFileSync(path.join(tmp, 'proc-identity-any-error-gone.js'), goneSrc);
  const AEG = require(path.join(tmp, 'proc-identity-any-error-gone.js'));
  const ra = AEG.startTokenOf(4242, { read: readSeq(errOf('EMFILE')), procfs: true });
  ok(goneSrc !== src && ra.token === '' && !ra.unread, `CONTROL: a copy that reads every failed read as gone answers a refused read «gone» (${JSON.stringify(ra)}) — RED`);
  // (2) L-mac: ps in the C locale and UTC — token 'u', its spaces folded; ps found none = gone; ps could not run = unread (EAGAIN tried once more)
  const psSeen = [];
  const psOut = (stdout, status = 0, error = null) => (cmd, args, o) => { psSeen.push({ args, env: o.env }); return { stdout, status, error }; };
  const ru2 = PI.startTokenOf(4242, { read: readSeq(errOf('ENOENT')), procfs: false, ps: psOut('Mon Nov 30 23:04:51 2026    \n') });
  const e0 = psSeen[0] || { env: {} };
  const rgone = PI.startTokenOf(4242, { read: readSeq(errOf('ENOENT')), procfs: false, ps: psOut('', 1) });
  psSeen.length = 0; const rta = PI.startTokenOf(4242, { read: readSeq(errOf('ENOENT')), procfs: false, ps: psOut('', null, errOf('ETIMEDOUT')) }); const nTimeout = psSeen.length;
  psSeen.length = 0; const rea = PI.startTokenOf(4242, { read: readSeq(errOf('ENOENT')), procfs: false, ps: psOut('', null, errOf('EAGAIN')) }); const nAgain = psSeen.length;
  ok(ru2.token === 'uMon Nov 30 23:04:51 2026' && JSON.stringify(Object.keys(e0.env).sort()) === JSON.stringify(['LANG', 'LC_ALL', 'PATH', 'TZ']) && e0.env.LC_ALL === 'C' && e0.env.LANG === 'C' && e0.env.TZ === 'UTC0'
    && rgone.token === '' && !rgone.unread && gateOf(rta.unread) && nTimeout === 1 && gateOf(rea.unread) && nAgain === 2,
    `ps: read in the C locale and UTC (PATH, LC_ALL, LANG, TZ only) → 'u' + its words; none found → gone; a timeout → unread (1 run); a fork refused → unread (2 runs) (${ru2.token})`);
  // (3) a 'u' text compared with a 'u' text: another process when it differs; an older 'p' text cannot be compared — unknown, never recycled
  const noproc2 = path.join(tmp, 'noproc-u1'); fs.mkdirSync(noproc2, { recursive: true });
  const T1 = 'Mon Nov 30 23:04:51 2026', T2 = 'Mon Nov 30 23:04:52 2026';
  const jv = (tok, now) => PI.judge(PI.identityFromToken(4242, tok, ''), { procRoot: noproc2, ps: () => ({ ran: true, state: 'S', lstart: now }) }).verdict;
  const J = [jv('u' + T1, T1), jv('u' + T1, T2), jv('p' + T1, T1), jv('p' + T1, T2), jv('p月 11/30 15:04:51 2026', T1)];
  ok(J.join() === 'same,pid-recycled,same,unknown,unknown', `judge: u=u same · u≠u another process · an older p text equal → same, unequal (another locale or zone) → UNKNOWN, never recycled (${J.join(', ')})`);
  const lfSrc = editAnchor(src, "return { verdict: rec.lform === 'u' ? 'pid-recycled' : 'unknown', cur: p.lstart };", "return { verdict: 'pid-recycled', cur: p.lstart };", 'src/proc-identity.js');   // stale-pins: kept
  fs.writeFileSync(path.join(tmp, 'proc-identity-text-recycled.js'), lfSrc);
  const LF = require(path.join(tmp, 'proc-identity-text-recycled.js'));
  const lfv = LF.judge(LF.identityFromToken(4242, 'p' + T1, ''), { procRoot: noproc2, ps: () => ({ ran: true, state: 'S', lstart: T2 }) }).verdict;
  ok(lfSrc !== src && lfv === 'pid-recycled', `CONTROL: a judge that calls any differing text another process answers «${lfv}» for an older text — RED`);
  // r6855 THE UPDATE ITSELF: an earlier release's 'p' birth is compared with a listing read ITS way (this reader's own locale and zone)
  const L15 = 'Mon Nov 30 15:04:51 2026', L16 = 'Mon Nov 30 15:04:52 2026';   // the same instants in the reader's own zone
  const cMap = new Map([[11, { stat: 'S', lstart: T1 }], [12, { stat: 'S', lstart: T2 }], [13, { stat: 'S', lstart: T1 }], [15, { stat: 'S', lstart: T1 }]]);
  const oMap = new Map([[11, { stat: 'S', lstart: L15 }], [12, { stat: 'S', lstart: L16 }], [13, { stat: 'S', lstart: L15 }], [15, { stat: 'S', lstart: L15 }]]);
  const TV = await PI.tokenVerdicts([{ pid: 11, token: 'u' + T1 }, { pid: 12, token: 'u' + T1 }, { pid: 13, token: 'p' + L15 }, { pid: 14, token: 'u' + T1 }, { pid: 15, token: 'p' + L16 }], { procfs: false, listing: async (o) => (o && o.own ? oMap : cMap) });
  ok(TV.join() === 'same,pid-recycled,same,gone,unknown', `the listings: u same · u another · an earlier release's p, equal read its way → SAME (still ours after the update) · not listed gone · a p that differs → unknown, never another (${TV.join(', ')})`);
  // …and one record at a time (tokenVerdict): the C/UTC read says 'u', the release's way reads the p birth again
  const psBoth = (cmd, args, o) => ({ status: 0, error: null, stdout: (o && o.env && o.env.TZ === 'UTC0' && o.env.LANG === 'C' ? T1 : L15) + '\n' });
  const tvP = (tok) => PI.tokenVerdict(99999998, tok, '', { read: readSeq(errOf('ENOENT')), procfs: false, ps: psBoth });
  const TP = [tvP('p' + L15), tvP('p' + 'Mon Nov 30  15:04:51 2026'), tvP('p' + L16), tvP('u' + T1), tvP('u' + T2)];
  ok(TP.join() === 'same,same,unknown,same,pid-recycled', `tokenVerdict: a release-form p birth equal read its way → same (spaces folded); differing → unknown; u compared with u (${TP.join(', ')})`);
  const nopSrc = editAnchor(src, "  if (String(token)[0] === 'p' && cur[0] === 'u') {\n    const old = startTokenOf(pid, io, true).token, same = !!old && old === 'p' + String(token).slice(1).trim().replace(/\\s+/g, ' ');\n    if (!same && old && io && io.seen) io.seen.differs = true;   // r7364: READ and DIFFERING (not unread) — told to a caller that asks; the verdict stays unknown\n    return same ? 'same' : 'unknown';\n  }\n", '', 'src/proc-identity.js');   // r7364: the branch is a block now (it tells a caller that asks when the start differs)
  fs.writeFileSync(path.join(tmp, 'proc-identity-no-release-p.js'), nopSrc);
  const NOP = require(path.join(tmp, 'proc-identity-no-release-p.js'));
  const tvNop = NOP.tokenVerdict(99999998, 'p' + L15, '', { read: readSeq(errOf('ENOENT')), procfs: false, ps: psBoth });
  ok(nopSrc !== src && tvNop === 'unknown', `CONTROL (r6855): a reader that cannot read an earlier release's p birth its way answers «${tvNop}» — the process that release started is orphaned by the update — RED`);
  // (4) r6740: a device agent is ended by ITS OWN birth record, never its pid file's number — no record, or one with no birth: nothing sent
  const E = await import('./lib/ends-by-identity.mjs');
  const A1 = sleeper(), A2 = sleeper(); await new Promise((r) => setTimeout(r, 50));
  const st1 = fs.mkdtempSync(path.join(tmp, 'agent-a-')), st2 = fs.mkdtempSync(path.join(tmp, 'agent-b-')), st3 = fs.mkdtempSync(path.join(tmp, 'agent-c-'));
  fs.writeFileSync(path.join(st1, 'agentd.pid'), String(A1.c.pid)); fs.writeFileSync(path.join(st1, 'agentd.birth'), JSON.stringify({ pid: A1.c.pid, start: PI.startToken(A1.c.pid), boot: PI.bootToken() }));
  fs.writeFileSync(path.join(st2, 'agentd.pid'), String(A2.c.pid)); fs.writeFileSync(path.join(st2, 'agentd.birth'), JSON.stringify({ pid: A2.c.pid, start: '', boot: PI.bootToken(), birth: 'unread' }));
  fs.writeFileSync(path.join(st3, 'agentd.pid'), String(A2.c.pid));
  const e1 = E.endAgent(st1, 'SIGKILL'), e2 = E.endAgent(st2, 'SIGKILL'), e3 = E.endAgent(st3, 'SIGKILL');
  const sig1 = await Promise.race([A1.gone, new Promise((r) => setTimeout(() => r('timeout'), 3000))]);
  ok(gateOf(e1.ok) && sig1 === 'SIGKILL' && !e2.ok && e2.why === 'no-birth' && !e3.ok && e3.why === 'no-birth-record' && verdictOf(isAlive(A2.c.pid)),
    `endAgent: its birth record proves it → ended (${sig1}); a record with no birth, or none at all → nothing sent (${e2.why}, ${e3.why}), the other lives`);
  E.endChild(A2.c, 'SIGKILL');
  // (5) THE DOORS, read off their own text: the Terminate asks the agent FIRST (before the dial bridge closes) and an answered refusal
  // tears nothing down; the interrupt's second step is never sent without a birth, said once; each spawn ladder refuses the resume by name
  const W1 = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'), CC = fs.readFileSync(path.join(REPO, 'src/adapters/claude-code.js'), 'utf8');
  const body = W1.slice(W1.indexOf('const endSessionBody = async (data'), W1.indexOf('const remoteStop = () =>'));
  const iAsk = body.indexOf('return (await dm.killPipeSession(sidSafe)) || null;'), iRef = body.indexOf("if (ans && ans.ok === false && (ans.why === 'unprovable' || ans.why === 'unread' || ans.why === 'unrecorded')) {"), iRet = body.indexOf("          try { reply({ ...refusal, sessionId: requestedKillId }); } catch { }\n          return;"),   // B-fb3d: a held terminal's end that could not even be recorded is a refusal too; one answer, told by its reason
     iBridge = body.indexOf('dialBridge?.close(data.sessionId)'), iTear = body.indexOf('if (session.pty && !holderOwn) session.pty.kill();');   // B-318f: every road's pty kill but a local dtach one's (its holder ended first, by identity)
  ok(iAsk > 0 && iRef > iAsk && iRet > iRef && iBridge > iRet && iTear > iBridge, 'the Terminate asks the agent first; an answered refusal replies «not stopped» and returns before the bridge closes or anything is torn down');
  // U1 cure (the round's should): a press is TWO frames (2.369.16) — they share ONE ask of the agent, and only its asker says a refusal
  const onePress = (b) => b.includes('const { asker, asking } = killPressAsk(pre, press, () => (async () => {') && b.includes('try { ans = await asking; } finally { if (pre._killAsk === asking) pre._killAsk = null; }')   // r7364: the asks by press (killPressAsk; its own leg in test-agentd-adopt-pins)
    && /if \(!asker\) \{[^}]*\}\n\s*else if \(ans\.why === 'unprovable'\) notifyKillNoBirth\(nm, where, ids\);/.test(b);   // B-ae8c (r12084): the notice's code by the ids
  const twoAsks = body.replace('const { asker, asking } = killPressAsk(pre, press, () => (async () => {', 'const asker = true; const { asking } = killPressAsk(pre, press, () => (async () => {').replace(/if \(!asker\) \{[^}]*\}\n\s*else if/, 'if');   // stale-pins: kept — the U1 tip's road: an ask and a notice per frame
  ok(onePress(body) && !onePress(twoAsks), 'the two frames of one press share ONE ask of the agent and say a refusal ONCE (its asker); CONTROL: an ask and a notice per frame fails the pin');
  const intr = CC.slice(CC.indexOf('  postInterrupt(session, sessionId, opts = {})'), CC.indexOf('  formatPermissionResponse('));
  ok(gateOf(intr.includes("if (session._childIdentity) PI.signalIdentity(")) && gateOf(intr.includes('else if (!session._secondStepSaid) {')) && !/process\.kill\(/.test(intr) && verdictOf(intr.includes('opts.say(w)')), 'the interrupt: a birth signals by proof; no birth → no SIGINT at all, the withheld step said once');
  const ccRel = CC.replace('else if (!session._secondStepSaid) {', "else if (require('../cli-identity').isCliProcess(session._childPid, 'claude')) { try { " + 'process.kill' + "(session._childPid, 'SIGINT'); } catch { }");
  ok(ccRel !== CC && verdictOf(/process\.kill\(/.test(ccRel.slice(ccRel.indexOf('  postInterrupt('), ccRel.indexOf('  formatPermissionResponse(')))), 'CONTROL: the release\'s cmdline rung planted back is a signal in the interrupt — the pin above is RED for it');
  // THE SAID-ONCE FLAG, DRIVEN (U1 cure, the round's should): the adapter's REAL postInterrupt on a birthless record still streaming at
  // its 2 s look (the timer run at once): a stop no person pressed (the fallback stop: no `say`) says nothing and leaves the flag; the
  // person's Stop then says its sentence ONCE; a second Stop says nothing. RED: the U1 tip's flag set before the say is looked for
  const interrupts = async (ccPath) => {
    const { ClaudeCodeAdapter } = require(ccPath);
    const bdir = path.join(tmp, 'interrupt-' + path.basename(ccPath, '.js')); fs.mkdirSync(bdir, { recursive: true });
    fs.writeFileSync(path.join(bdir, 'sid-i.json'), JSON.stringify({ streaming: true }));
    const ad = Object.create(ClaudeCodeAdapter.prototype); ad.config = { buffersDir: bdir };
    const sess = { _childPid: 4242, _turnLive: true, name: 'Alpha' }, said = [];
    const realST = globalThis.setTimeout, warn = console.warn;
    globalThis.setTimeout = (fn) => { fn(); return { unref() { } }; }; console.warn = () => { };
    try {
      ad.postInterrupt(sess, 'sid-i', {});                                  // the fallback stop: no say
      ad.postInterrupt(sess, 'sid-i', { say: (w) => said.push(w) });        // the person's Stop
      ad.postInterrupt(sess, 'sid-i', { say: (w) => said.push(w) });        // and again
    } finally { globalThis.setTimeout = realST; console.warn = warn; }
    return said.length;
  };
  const nSaid = await interrupts(path.join(REPO, 'src/adapters/claude-code.js'));
  const relFlag = editAnchor(CC, "        if (typeof opts.say === 'function') { session._secondStepSaid = true; try { opts.say(w); } catch { } }", "        session._secondStepSaid = true;\n        try { if (typeof opts.say === 'function') opts.say(w); } catch { }", 'src/adapters/claude-code.js');   // stale-pins: kept — the U1 tip's order, put back by the control
  const { mutantCopies: MC2 } = await import('./mutant-copy.mjs');
  const relPath = MC2('pid-identity-cc', REPO).write('src/adapters/claude-code.js', relFlag, 'the flag before the say');
  const nRel = await interrupts(relPath);
  ok(nSaid === 1 && relFlag !== CC && nRel === 0, `the withheld second step: a fallback stop (no say) says nothing and leaves the flag; the person's Stop then says it ONCE (${nSaid}); RED: the U1 tip's flag set by the fallback stop — the person's Stop is never told (${nRel})`);
  const lad = ['dial', 'ssh', 'local'].map((n) => [n, fs.readFileSync(path.join(REPO, `src/spawn/${n}.js`), 'utf8')]);
  ok(verdictOf(lad.every(([n, t]) => t.includes('sweepBlock(r, ') && /if \(sweepRefused\) \{[^\n]*ws\.send\(JSON\.stringify\(\{ type: 'error', reqId: data\.reqId, sessionId: (c\.)?id, \.\.\.sweepRefused, swept: session\._resumeSwept \|\| undefined \}\)\); return( null| true)?; \}/.test(t))) && verdictOf((lad[1][1].match(/await sweepFirst\(\)\) return;/g) || []).length === 2) && verdictOf((lad[1][1].match(/await sweepFirst\(/g) || []).length === 2), 'each spawn ladder (dial, ssh, local) refuses a resume beside an unproven writer by name, and starts nothing; the ssh one at both its callers, a chat\'s and a terminal\'s');
  // THE FAST TWIN OF test-writer-sweep's SECTION 7, which only the slow tier runs: every sweep of a create stands under a word that a fork is not swept for (2.284.4), within the fifteen lines above it
  const SITES = (over = {}) => { const lines = ['src/ws-handler.js', 'src/ws-create.js', 'src/spawn/local.js', 'src/spawn/ssh.js', 'src/spawn/dial.js'].map((f) => over[f] || fs.readFileSync(path.join(REPO, f), 'utf8')).join('\n').split('\n'), at = lines.map((l, i) => (/await sweepWriters\(/.test(l) ? i : -1)).filter((i) => i >= 0); return { sites: at.length, gated: at.filter((i) => /!data\.fork/.test(lines.slice(Math.max(0, i - 15), i).join('\n'))).length }; };
  const HEAD = "    if (!(data.resume && data.resumeId && !data.fork && /^[\\w-]+$/.test(data.resumeId))) return false;", now7 = SITES(), red7 = SITES({ 'src/spawn/ssh.js': editAnchor(lad[1][1], HEAD, '', 'src/spawn/ssh.js') });
  ok(verdictOf(now7.sites >= 3) && verdictOf(now7.gated === now7.sites) && verdictOf(red7.sites === now7.sites && red7.gated === now7.sites - 1), `every sweep of a create is under a word that a fork is not swept for (${now7.gated} of ${now7.sites}). RED (the ssh sweep's own word taken out): ${red7.gated} of ${red7.sites}`);
}

// ── B-a2b0 (主开发 r7811 / r7820), r7403 (2): THE FAST TWIN OF test-remote-keeper's AGE-SWEEP SETUP. That heavy suite runs rarely; the
//    premises its legs and the law stand on are read HERE at every gate: a pipe's and a bound socket's times can be set back (the legs'
//    eighth day); this host lists a socket by the path it was bound by (/proc/net/unix) and an open file by its path (/proc/self/fd)
//    (the stray rule's holder reads); and the keeper's sweep holds the law's gates. RED: the release's sweep holds none.
//    主开发 r8190 (the follow): the run's own sid is handed to the sweep and skipped in both loops, a stray is only a name of the
//    keeper's own shapes, a record with no end is judged by another boot, and the AGE is read before the child's liveness. RED: the
//    lined tip's sweep (0110b5599) planted back holds none of these four.
{
  const net = await import('node:net');
  const d = fs.mkdtempSync(path.join(tmp, 'age-twin-'));
  const fifo = path.join(d, 'x.in'), sock = path.join(d, 'x.sock'), file = path.join(d, 'x.out');
  const mk = spawnSync('mkfifo', ['-m', '600', fifo]).status === 0;
  const srv = net.createServer(); await new Promise((r) => srv.listen(sock, r));
  const fd = fs.openSync(file, 'a');
  const back = (Date.now() - 8 * 864e5) / 1000;
  const setBack = (f) => { try { fs.utimesSync(f, back, back); return fs.lstatSync(f).mtimeMs < Date.now() - 7 * 864e5; } catch { return false; } };
  ok(mk && setBack(fifo) && setBack(sock), 'FAST TWIN (B-a2b0): a pipe\'s and a bound socket\'s times are set back eight days on this host (the heavy legs\' plant)');
  const hasProc = fs.existsSync('/proc/self/fd');
  const unixListed = (() => { try { return fs.readFileSync('/proc/net/unix', 'utf8').split('\n').some((l) => l.trim().split(/\s+/).slice(7).join(' ') === sock); } catch { return false; } })();
  const fdListed = (() => { try { return fs.readdirSync('/proc/self/fd').some((x) => { try { return fs.readlinkSync('/proc/self/fd/' + x) === fs.realpathSync(file); } catch { return false; } }); } catch { return false; } })();
  ok(!hasProc || (unixListed && fdListed), `FAST TWIN (B-a2b0): this host lists a socket by the path it was bound by and an open file by its path — the holder reads the stray rule stands on (${hasProc ? `unix ${unixListed}, fd ${fdListed}` : 'no /proc here: the keeper removes nothing stray'})`);
  fs.closeSync(fd); await new Promise((r) => srv.close(() => r()));
  const sweepOf = (src) => { const b = src.indexOf('function sweepOld('); const e = b < 0 ? -1 : src.indexOf('\n}\n', b); return b < 0 || e < 0 ? '' : src.slice(b, e); };
  const GATES = ["if (m.exited === undefined && !otherBoot(m)) continue;", "if (childMayRun(m)) continue;", "if (!held || held.has(f)) continue;"];
  const lawOf = (src) => GATES.every((g) => sweepOf(src).includes(g));
  ok(lawOf(keeperSrc), 'FAST TWIN (B-a2b0): the keeper\'s sweep takes a record\'s files only once it says it ENDED (or names another boot) and its child may not run, and a stray file only when the holders were read and none holds it');
  // r8190: the follow's four, each read in the sweep's own text (the age line before the child's read; the run hands its own sid)
  const AGE = "|| 0, mtimeOf(s + '.json') || 0) > cutoff) continue;";
  const followOf = (src) => { const w = sweepOf(src), a = w.indexOf(AGE), c = w.indexOf('if (childMayRun(m)) continue;');
    return { own: w.startsWith('function sweepOld(own) {') && w.includes('if (!m || s === own) continue;') && /\n  sweepOld\(sid\);\n/.test(src), shape: w.includes('if (!x || x[1] === own) continue;'), boot: w.includes('!otherBoot(m)') && /function otherBoot\(m\) \{[^\n]*b !== m\.bootId/.test(src), ageFirst: a >= 0 && c > a }; };
  const F = followOf(keeperSrc);
  ok(F.own && F.shape && F.boot && F.ageFirst, `FAST TWIN (r8190): the run's own conversation is skipped (its sid handed), a stray is only a name of the keeper's own shapes, another boot proves a record ended, and the age is read before the child's liveness (${JSON.stringify(F)})`);
  const { anchored } = await import('./scratch.mjs');
  const TIP = [   // the lined tip's sweep (0110b5599), planted back whole: its record loop, its stray loop's first gate, its call
    ["function sweepOld(own) {", "function sweepOld() {"],   // stale-pins: kept (the tip's text planted back)
    ["      if (!m || s === own) continue;", "      if (!m || m.exited === undefined || childMayRun(m)) continue;"],   // stale-pins: kept (the tip's text planted back)
    ["      if (m.exited === undefined && !otherBoot(m)) continue;", "      //"],
    ["      if (childMayRun(m)) continue;", "      //"],
    ["      if (!x || x[1] === own) continue;", "      if (gone.has(f) || (x && recs.has(x[1]))) continue;"],   // stale-pins: kept (the tip's text planted back)
    ["\n  sweepOld(sid);\n", "\n  sweepOld();\n"],
  ];
  const tipSrc = TIP.reduce((t, [a, b], i) => anchored(t, a, b, `the lined tip's sweep, plant ${i + 1}`), keeperSrc);   // stale-pins: kept (the tip's sweep planted back)
  const FT = followOf(tipSrc);
  ok(!FT.own && !FT.shape && !FT.boot && !FT.ageFirst, `RED (r8190): the lined tip's sweep holds none of the four (${JSON.stringify(FT)})`);
  // 主开发 r8261: THE NEAR-TWINS MADE ONE — the stop's verdict and the sweep's read the ONE pure childLife, whose first line takes
  // the boot's proof before any liveness or birth read. RED: the two as they stood (U2's childVerdict with its own first line, the
  // sweep's childMayRun with its own reads)
  const fnOf = (src, name) => { const b = src.indexOf('function ' + name + '('); const e = b < 0 ? -1 : src.indexOf('\n}\n', b); return b < 0 ? '' : src.slice(b, e < 0 ? b + 2000 : e); };
  const oneLife = (src) => { const L = fnOf(src, 'childLife'), V = fnOf(src, 'childVerdict'), R = src.slice(src.indexOf('function childMayRun('), src.indexOf('function childMayRun(') + 200);
    return { life: /^function childLife\(m\) \{\n  const pid = m && m\.childPid;\n  if \(!\(Number\(pid\) > 1\) \|\| otherBoot\(m\) \|\| !pidAlive\(pid\)\)/.test(L), verdict: /const \{ life, why \} = childLife\(m\)/.test(V) && !V.includes('tokenVerdict('), sweep: /function childMayRun\(m\) \{ return !!m && childLife\(m\)\.life !== 'not'; \}/.test(R) }; };
  const O = oneLife(keeperSrc);
  ok(O.life && O.verdict && O.sweep, `FAST TWIN (r8261): the stop's verdict and the sweep's read the ONE childLife, the boot's proof its first read (${JSON.stringify(O)})`);
  const TWINS = [   // the two as they stood at the train's tip ce9f1a795, planted back
    ["  const { life, why } = childLife(m), pid = m && m.childPid;\n  if (life === 'same') return 'ours';", "  const pid = m && m.childPid;\n  if (!pid || !pidAlive(pid)) return 'not';\n  const v = tokenVerdict(pid, m.childStart, m.bootId);\n  if (v === 'same') return 'ours';\n  const life = 'not', why = v;"],   // stale-pins: kept (U2's verdict planted back)
    ["function childMayRun(m) { return !!m && childLife(m).life !== 'not'; }", "function childMayRun(m) {\n  if (!m || !m.childPid || otherBoot(m) || !pidAlive(m.childPid)) return false;\n  return true;\n}"],   // stale-pins: kept (the sweep's own reads planted back)
  ];
  const OT = oneLife(TWINS.reduce((t, [x, y], i) => anchored(t, x, y, `the near-twins as they stood, plant ${i + 1}`), keeperSrc));
  ok(!OT.verdict && !OT.sweep, `RED (r8261): the near-twins as they stood read the child each its own way (${JSON.stringify(OT)})`);
  const RELEASE = "function sweepOld() { // best-effort hygiene: dead sessions' files, 7d+\n  try {\n    const cutoff = Date.now() - 7 * 864e5;\n    for (const f of fs.readdirSync(RUN_DIR)) {\n      const fp = path.join(RUN_DIR, f);\n      try { if (fs.statSync(fp).mtimeMs < cutoff) fs.unlinkSync(fp); } catch { }\n    }\n  } catch { }\n}\n";   // stale-pins: kept (the red plants the release's sweep back)
  ok(!lawOf(RELEASE), 'RED: the release\'s sweep (every file older than seven days, by its time alone) holds none of the gates');
}

// ── 主开发 r7941 (small): the OpenCode op's settle clears a record whose start reads GONE (another boot, or no such process) or a ZOMBIE,
//    as it clears a recycled pid — never signalled; only an UNREAD start (or none) is «not stopped». RED: the release's line (only
//    pid-recycled cleared: a reboot's reused pid refused every ask, in the words «could not be read now»)
{
  const opSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-opencode-op'), 'utf8');
  const CLEAR = "if (bv === 'pid-recycled' || bv === 'gone' || bv === 'zombie') { deleteRecord(); return 'clear'; }";
  const clears = (src) => { const i = src.indexOf(CLEAR), k = src.indexOf("if (bv !== 'same') {"), sig = src.indexOf("try { process.kill(pid, 'SIGTERM'); } catch { }", k); return i > 0 && i < k && k < sig; };
  ok(clears(opSrc), 'the op\'s settle: a start read as gone or as a zombie is cleared (never signalled) before the «not stopped» refusal and before any signal');
  ok(!clears(opSrc.replace(CLEAR, "if (bv === 'pid-recycled') { deleteRecord(); return 'clear'; }")), 'RED: the release\'s settle (only a recycled pid cleared) fails the read');   // stale-pins: kept (a red plants the release's text back)
}

// B-1279 (主开发 r8061 / r8213 / r8222 / r8285): THE RUN's OWN RECORDS (scripts/lib/keeper-record-ends.mjs) — EACH LAW on a STAND-IN
// process table (the helper's table seam, its law 11), IN-PROCESS: no process of this suite is started or signalled here, every
// number is at or above 2^22 (no kernel hands one out), the act of a signal is the leg's own stand-in. Each law with its red; the
// readers pinned to their writers both ways. The same laws over REAL processes are the heavy test-pid-identity-procs' (r8285 (a)).
{
  const K = await import('./lib/keeper-record-ends.mjs');
  const { scratch, anchored } = await import('./scratch.mjs');
  const KR = scratch('keeper-tab'), NEVER = 2 ** 22, R = K.KEEPER_RECORD, DR = K.DESKTOP_RECORD, VR = K.VNC_RECORD, MR = K.META_RECORD;
  const DATA = path.join(KR, 'data'), SOCK = path.join(KR, 'sock');
  for (const d of [DATA, path.join(KR, 'nomap'), path.join(KR, 'unread'), path.join(KR, 'ln-store'), path.join(KR, 'desk', DR.logDir, 'da-0000000a01'), path.join(KR, 'vnc'), path.join(KR, 'meta', MR.dir), path.join(KR, 'meta-real', MR.dir), path.join(KR, 'ln-meta'), path.join(KR, 'deep', 'b'), path.join(KR, 'real'), ...['a', 'b', 'c', 'd', 'g'].map((x) => path.join(SOCK, x))]) fs.mkdirSync(d, { recursive: true });
  fs.symlinkSync(SOCK, path.join(KR, 'lnk'));
  // THE TABLE: pid → { start, state, ppid, kids, dies (the signal it ends on), next (the start its number is handed to at the soft signal) }
  const T = new Map(), RUN0 = 5000, SELF = NEVER + 999;
  const put = (pid, start, more = {}) => { T.set(pid, { start: String(start), state: 'S', ppid: 1, kids: [], dies: 'SIGTERM', ...more }); return { pid, starttime: String(start) }; };
  const tab = { idOf: (pid) => (T.has(Number(pid)) ? { pid: Number(pid), starttime: T.get(Number(pid)).start } : null), kin: (pid) => { const r = T.get(Number(pid)); return r ? { ppid: r.ppid, id: { pid: Number(pid), starttime: r.start } } : null; }, state: (pid) => (T.has(Number(pid)) ? T.get(Number(pid)).state : null), ppid: (pid) => (T.get(Number(pid)) || {}).ppid || 0, children: (pid) => (T.get(Number(pid)) || {}).kids || [], runStart: () => RUN0, bootId: () => 'boot-this', self: () => SELF };
  const acts = [];
  const signal = (id, sig) => {   // the leg's own act: it reaches the row only while the row is still that identity
    acts.push(`${sig}:${id.pid}`); const r = T.get(id.pid);
    if (!r || r.start !== String(id.starttime)) return { ok: false };
    if (r.next && sig === 'SIGTERM') { r.start = String(r.next); return { ok: true }; }   // the number handed to another process right after
    if (sig === r.dies || sig === 'SIGKILL') r.state = 'Z';
    return { ok: true };
  };
  const said = [], q = { say: (m) => said.push(m), proc: tab, graceMs: 60, signal };
  const held = () => K.createHeld(q);
  const rec = (pid, starttime, socketDir, more = {}) => ({ [R.pid]: pid, [R.start]: starttime, [R.socket]: socketDir, ...more });
  const reg = (browsers, dir = DATA) => fs.writeFileSync(path.join(dir, R.file), JSON.stringify({ profiles: [], [R.key]: browsers }));
  const whyOf = (h, pid) => h.left.filter((x) => x.pid === pid).map((x) => x.why).join(' | ');
  const n = (k) => NEVER + k;
  const lnkRoot = scratch('keeper-tab-lnk');
  try {
    // ── LAW 2: THE ROOT, looked at — this run's own name, and no folder from <tmp> down to it a link (EVERY segment, r8285 (b))
    fs.symlinkSync(path.join(KR, 'real'), path.join(KR, 'mid'));
    fs.mkdirSync(path.join(KR, 'real', 'b'), { recursive: true });
    const refusedBy = (roots) => { try { K.runRoots(roots); return null; } catch (e) { return e && e.code; } };
    try { fs.rmSync(lnkRoot, { recursive: true, force: true }); } catch { }
    fs.symlinkSync(KR, lnkRoot);
    ok(refusedBy(os.tmpdir()) === 'not-own-root' && refusedBy([KR, os.homedir()]) === 'not-own-root' && refusedBy(lnkRoot) === 'not-own-root' && refusedBy(path.join(KR, 'mid', 'b')) === 'not-own-root' && refusedBy(path.join(KR, 'deep', 'b')) === null && K.ownScratchRoot(KR) && !K.ownScratchRoot(path.join(os.tmpdir(), 'vs-keeper-tab-1')),
      'law 2 (r8285 (b)): a root not this run\'s own is REFUSED by name — a mixed list, the root itself a link, and a link at a MIDDLE folder of the way down from <tmp>; a real folder below the root is taken');
    const SRC = fs.readFileSync(path.join(REPO, 'scripts', 'lib', 'keeper-record-ends.mjs'), 'utf8');
    const EBI = pathToFileURL(path.join(REPO, 'scripts', 'lib', 'ends-by-identity.mjs')).href, FG = path.join(REPO, 'src', 'fixture-guard.js');
    const plant = (name, ...pairs) => {   // each edit through anchored(): an anchor gone or doubled FAILS BY NAME (ANCHOR GONE «the planted … copy»)
      let t = SRC;
      for (let i = 0; i < pairs.length; i += 2) t = anchored(t, pairs[i], pairs[i + 1], `the planted ${name} copy`);
      const f = path.join(KR, `planted-${name}.mjs`);
      fs.writeFileSync(f, t.split("from './ends-by-identity.mjs'").join(`from ${JSON.stringify(EBI)}`).split("from '../scratch-run.mjs'").join(`from ${JSON.stringify(path.join(REPO, 'scripts', 'scratch-run.mjs'))}`).split("require('../../src/fixture-guard.js')").join(`require(${JSON.stringify(FG)})`));
      return f;
    };
    const pRoot = plant('root', "    for (const seg of path.relative(p, r).split(path.sep)) {   // EVERY segment from <tmp> down to the root (r8285 (b))", "    for (const seg of [path.relative(p, r).split(path.sep)[0]]) {   // PLANTED: the first folder only");
    const pMeta = plant('meta', "    const seen = throughNoLink(held, mdir, rs, o, 'the meta folder');\n    if (seen !== true) continue;", "    const seen = true;   // PLANTED: the meta folder read through whatever it is",
      "      if (throughNoLink(held, path.join(mdir, f), rs, o, 'the meta file') !== true) continue;\n", "");
    const pKeep = plant('keeper', "          if (bornIn(o.proc, keeper)) {", "          if (true) {");   // PLANTED: any parent of the wrapper
    const pNo = plant('nostart', 'st = rec[R.start];\n      if (!(Number.isInteger(n) && n > 1)) continue;   // no daemon recorded', 'st = rec[R.start] == null ? (o.proc.idOf(Number(rec[R.pid])) || {}).starttime : rec[R.start];   // PLANTED: a missing start filled from the process seen now\n      if (!(Number.isInteger(n) && n > 1)) continue;   // no daemon recorded');
    const pUn = plant('unread', "  if (!j.ok) { held.leave(`${file} in ${dir} was not read (${j.code}): nothing it names is ended`); return null; }", '  if (!j.ok) return {};   // PLANTED: an unread store taken for empty');
    if (ok(!!pRoot && !!pMeta && !!pKeep && !!pNo && !!pUn, 'the planted copies: each guard\'s line found exactly once in the helper')) {
      const KP = await import(pathToFileURL(pRoot).href);
      let planted = null; try { KP.runRoots(path.join(KR, 'mid', 'b')); planted = 'taken'; } catch (e) { planted = e && e.code; }
      ok(planted === 'taken', 'RED (planted copy, the first folder only): the root reached through a link at a middle folder is TAKEN — the every-segment look is what refuses it');
    }

    // ── LAWS 3 + 4: THE BROWSER KEEPER's records — the tie in the record, identity at every signal, every refusal said
    const ended = put(n(1), 100100), handed = put(n(2), 100200, { next: 9 }), nostart = put(n(3), 100300), outside = put(n(4), 100400);
    const paired = put(n(7), 100700), deaf = put(n(8), 100800, { dies: 'SIGKILL' }), late = put(n(9), 100900, { dies: 'none' });
    const br = put(n(10), 101000), brKid = put(n(11), 101100);   // a recorded browser and its own child (the crash handler's shape)
    T.get(br.pid).kids = [brKid.pid]; T.get(brKid.pid).ppid = br.pid;
    const bnost = put(n(12), 101200);
    reg({
      ended: rec(ended.pid, ended.starttime, path.join(SOCK, 'a'), { [R.browser]: { pid: br.pid, starttime: br.starttime } }),
      handedAt: rec(handed.pid, '99', path.join(SOCK, 'b')),                       // its start not the record's
      nostart: rec(nostart.pid, null, path.join(SOCK, 'c')),                       // no start
      outside: rec(outside.pid, outside.starttime, os.tmpdir()),                   // its socket folder outside the root
      linked: rec(outside.pid, outside.starttime, path.join(KR, 'lnk', 'd')),      // under the root only through a link
      madeup: rec(n(1001), '123456', path.join(SOCK, 'd')),                        // a number nobody holds
      paired: rec(paired.pid, paired.starttime, path.join(SOCK, 'g'), { [R.host]: 'dev-a' }),
      deaf: rec(deaf.pid, deaf.starttime, path.join(SOCK, 'a')),                   // ends only on the hard signal
      bnost: rec(bnost.pid, bnost.starttime, path.join(SOCK, 'a'), { [R.browser]: { pid: n(13), starttime: null } }),   // its browser has no start
    });
    const h1 = held(); K.holdBrowserRecords(h1, KR, [DATA], q);
    const r1 = K.endHeld(h1, q), v1 = K.verdict(h1);
    ok(h1.ids.has(ended.pid) && h1.ids.has(br.pid) && h1.ids.has(brKid.pid) && h1.ids.has(deaf.pid) && !h1.ids.has(handed.pid) && !h1.ids.has(nostart.pid) && !h1.ids.has(outside.pid) && !h1.ids.has(paired.pid) && !h1.ids.has(n(1001)) && !h1.ids.has(n(13)),
      'laws 3 + 4: the browser keeper\'s records — a daemon tied by its socket folder under the root, the browser it recorded and that browser\'s own child are HELD; another start, no start, a folder outside or through a link, another machine, a number nobody holds, a browser with no start: NOT held');
    ok(/no longer the recorded process/.test(whyOf(h1, handed.pid)) && /no start: never signalled/.test(whyOf(h1, nostart.pid)) && (whyOf(h1, outside.pid).match(/is not under/g) || []).length === 2 && /another machine's \(dev-a\): not judged/.test(whyOf(h1, paired.pid)) && /no longer the recorded process/.test(whyOf(h1, n(1001))) && /its browser has no start: never signalled/.test(whyOf(h1, n(13))),
      'law 3 (r8285 (c)): EVERY refusal of the browser reader is said through the same «left» line — the browser with no start among them');
    ok(acts.includes(`SIGTERM:${ended.pid}`) && !acts.includes(`SIGKILL:${ended.pid}`) && acts.includes(`SIGKILL:${deaf.pid}`) && r1.hard.some((x) => x.pid === deaf.pid) && v1.standing.length === 0 && v1.left === 2 && /^the run named \d+; standing after its end: 0; named and LEFT by the end \(its socket folder outside the run's roots\): 2 — gone since: 0; STILL STANDING: 2 — \d+, \d+$/.test(v1.line),
      `law 3: the soft signal first, the hard one only to what is still the process held after the grace; the verdict line reads «${v1.line}» (r9727: the two daemons this world records outside the root, LEFT and still standing, are counted)`);
    // its identity no longer the one held at the hard signal's moment (the seam reads that moment): never given it, said
    reg({ late: rec(late.pid, late.starttime, path.join(SOCK, 'a')) });
    const hl = held(); K.holdBrowserRecords(hl, KR, [DATA], q);
    const rl = K.endHeld(hl, { ...q, same: (id, phase) => (phase === 'hard' ? false : K.sameProcess(id, tab)) });
    ok(hl.ids.has(late.pid) && !rl.hard.some((x) => x.pid === late.pid) && !acts.includes(`SIGKILL:${late.pid}`) && hl.left.some((x) => x.pid === late.pid && /no longer the process held at that moment/.test(x.why)), 'law 3: a process no longer the one held at the HARD signal\'s moment is NOT given it — left and said');
    // the verdict's red: a process still standing is counted, and the line names it
    const imm = put(n(14), 101400, { dies: 'never' });
    const himm = held(); himm.add(imm, 'a stand-in that does not end', 'the leg');
    const vimm = K.verdict(himm);
    ok(vimm.standing.length === 1 && /standing after its end: 1 — \d+ \(a stand-in that does not end\)$/.test(vimm.line), `law 7 CONTROL: a process the end could not end STANDS, and the verdict line names it — «${vimm.line}»`);
    // stores: not read, no map — said, never taken for empty; the planted copies RED
    const r2 = K.endKeeperRecords(KR, [path.join(KR, 'unread')], q);
    fs.writeFileSync(path.join(KR, 'nomap', R.file), JSON.stringify({ profiles: [] }));
    const r2b = K.endKeeperRecords(KR, [path.join(KR, 'nomap')], q);
    const r3 = K.endKeeperRecords(KR, [os.tmpdir()], q);
    ok(r2.left.some((x) => /was not read/.test(x.why)) && r2b.left.some((x) => /has no browsers map \(not taken for empty\)/.test(x.why)) && r3.left.some((x) => /refused by name/.test(x.why)), 'law 3: a store NOT READ, a store with NO map, a data folder not under the root — each said, nothing of it ended');
    // a store FILE reached through a link (r8285 (b)): refused and said, its record never held
    const lnTarget = path.join(KR, 'real', R.file); const lnd = put(n(15), 101500);
    fs.writeFileSync(lnTarget, JSON.stringify({ profiles: [], [R.key]: { x: rec(lnd.pid, lnd.starttime, path.join(SOCK, 'a')) } }));
    fs.symlinkSync(lnTarget, path.join(KR, 'ln-store', R.file));
    const hls = held(); K.holdBrowserRecords(hls, KR, [path.join(KR, 'ln-store')], q);
    ok(!hls.ids.has(lnd.pid) && hls.left.some((x) => /the browser store .* is a link or reached through one/.test(x.why)), 'law 2 (r8285 (b)): a browser store FILE that is a link is refused by name and said — its record never held');
    if (pNo && pUn) {
      const KN = await import(pathToFileURL(pNo).href), KU = await import(pathToFileURL(pUn).href);
      const ns2 = put(n(16), 101600);
      reg({ nostart2: rec(ns2.pid, null, path.join(SOCK, 'c')) });
      const hn = KN.createHeld(q); KN.holdBrowserRecords(hn, KR, [DATA], q);
      ok(hn.ids.has(ns2.pid), 'RED (planted copy, the no-start guard filled from the process seen now): the same no-start record IS held — the guard, not a message, is what keeps it');
      const ru = KU.endKeeperRecords(KR, [path.join(KR, 'unread')], q);
      ok(!ru.left.some((x) => /was not read/.test(x.why)), 'RED (planted copy, an unread store taken for empty): the store goes UNSAID — the real reader\'s «not read» is its guard');
    }

    // ── LAW 6 + THE RAW DOORS (r8285 (e)): children read while the parent lives; this process never held
    const par = put(n(20), 102000), kid = put(n(21), 102100), gone = put(n(22), 102200, { state: 'Z' });
    T.get(par.pid).kids = [kid.pid]; T.get(gone.pid).kids = [kid.pid]; T.get(kid.pid).ppid = par.pid;
    const hc = held();
    const nPar = hc.addTree(par, 'a parent', 'the leg'), nGone = hc.addTree(gone, 'a parent gone', 'the leg');
    ok(nPar === 1 && hc.ids.has(kid.pid) && nGone === 0 && !hc.add({ pid: SELF, starttime: '1' }, 'this process', 'the leg') && !hc.add({ pid: n(23), starttime: null }, 'no start', 'the leg') && hc.addTree({ pid: SELF, starttime: '1' }, 'this process', 'the leg') === 0,
      'law 6 + r8285 (e): a parent\'s own children are held while it lives; a parent gone holds nothing; the raw doors never take this process (nor its tree) nor an identity with no start');
    // 主开发 r16278: THE LISTING NAMES A NUMBER, AND THE READING ANSWERS WHO HOLDS IT NOW — a child reaped in between, its number handed to a
    // process of another parent; the parent itself over in between; a child of such a one
    const walk = (H) => {
      const top = put(n(24), 102400), mine = put(n(25), 102500, { ppid: n(24) }), under = put(n(26), 102600, { ppid: n(25) }), other = put(n(27), 102700, { ppid: 77 }), otherKid = put(n(28), 102800, { ppid: n(27) });
      T.get(top.pid).kids = [mine.pid, other.pid]; T.get(mine.pid).kids = [under.pid]; T.get(other.pid).kids = [otherKid.pid];
      const h = H.createHeld(q), took = h.addTree(top, 'a parent', 'the leg');
      const quick = put(n(29), 102900), last = put(n(30), 103000, { ppid: n(29) }); T.get(quick.pid).kids = [last.pid];
      const over = { ...tab, kin: (pid) => { const r = tab.kin(pid); if (Number(pid) === last.pid) T.get(quick.pid).start = '9'; return r; } };   // the parent's number names another process once its child was read
      const ho = H.createHeld({ ...q, proc: over }), tookOver = ho.addTree(quick, 'a parent', 'the leg');
      for (let i = 24; i <= 30; i++) T.delete(n(i));   // these rows are this leg's own
      return { took, held: [...h.ids.keys()].sort(), group: [...h.ids.values()].some((x) => x.group), tookOver, mine: [mine.pid, under.pid].sort() };
    };
    const w1 = walk(K);
    ok(w1.took === 2 && JSON.stringify(w1.held) === JSON.stringify(w1.mine), 'law 10 (r16278): a listed number that a process of another parent holds by now is not held, nor anything under it; the parent\'s own child and grandchild are', w1);
    ok(w1.tookOver === 0, '… and nothing is held of a parent whose own number changed hands before the reading was judged', w1);
    ok(w1.group === false, '… and no entry of a tree is held as a process GROUP: its end reaches that one process', w1);
    { const KTREE = await import(pathToFileURL(plant('tree-by-number', 'const k = proc.kin(c); if (!k || k.ppid !== x.pid || !sameIn(proc, x)) continue;', 'const k = proc.kin(c); if (!k) continue;   // PLANTED: the listed number is taken for the child')).href), w2 = walk(KTREE);
      ok(w2.held.length === 4 && w2.tookOver === 1, 'RED (planted copy, today\'s walk before r16278: the listed number is taken for the child): the other parent\'s process and its child are held', w2); }

    // ── THE THREE NEW READERS: the desktop keeper's, the VNC keeper's, a conversation's meta (K7) and THE SESSION's KEEPER (K7b, r8285 (d))
    const dx = put(n(30), 103000), vx = put(n(31), 103100), wr = put(n(32), 103200), ch = put(n(33), 103300), keep = put(n(34), 103400), oldKeep = put(n(35), 1), wr2 = put(n(36), 103600);
    T.get(wr.pid).ppid = keep.pid; T.get(wr2.pid).ppid = oldKeep.pid;
    fs.writeFileSync(path.join(KR, 'desk', DR.file), JSON.stringify({ [DR.key]: {
      'da-0000000a01': { [DR.pids]: { x: dx.pid, app: null }, [DR.starts]: { x: dx.starttime, app: null }, [DR.host]: DR.local },
      'da-0000000a02': { [DR.pids]: { x: dx.pid }, [DR.starts]: { x: dx.starttime }, [DR.host]: DR.local },   // its own app folder absent
      'da-0000000a03': { [DR.pids]: { x: dx.pid }, [DR.starts]: { x: dx.starttime }, [DR.host]: 'dev-a' },    // another machine's
      'da-0000000a04': { [DR.pids]: { x: dx.pid }, [DR.starts]: { x: null }, [DR.host]: DR.local },           // no start
    } }));
    fs.mkdirSync(path.join(KR, 'desk', DR.logDir, 'da-0000000a04'), { recursive: true });
    fs.writeFileSync(path.join(KR, 'vnc', VR.file), JSON.stringify({ [VR.display]: ':4999', [VR.port]: 45999, [VR.pid]: vx.pid, [VR.start]: vx.starttime }));
    const meta = (dir, name, m) => fs.writeFileSync(path.join(KR, dir, MR.dir, name), JSON.stringify(m));
    meta('meta', 'cw-0000000a01.json', { [MR.pid]: wr.pid, [MR.start]: 'l' + wr.starttime, [MR.child]: ch.pid, [MR.childStart]: 'l' + ch.starttime, [MR.boot]: 'boot-this' });
    meta('meta', 'cw-0000000a02.json', { [MR.pid]: wr2.pid, [MR.start]: 'l' + wr2.starttime });                                   // its parent older than the run
    meta('meta', 'cw-0000000a03.json', { [MR.pid]: n(37), [MR.start]: 'p12345' });                                               // an older form of start
    meta('meta', 'cw-0000000a04.json', { [MR.pid]: n(38), [MR.start]: '', pidBirth: 'unread' });                                  // unread
    meta('meta', 'cw-0000000a05.json', { [MR.pid]: wr.pid, [MR.start]: 'l' + wr.starttime, [MR.boot]: 'boot-other' });           // another boot
    const hd = held();
    K.holdDesktopRecords(hd, KR, [path.join(KR, 'desk')], q);
    K.holdVncRecord(hd, KR, [path.join(KR, 'vnc')], { display: ':4999', port: '45999', ...q });
    K.holdVncRecord(hd, KR, [path.join(KR, 'vnc')], { display: ':4998', port: '45998', ...q });
    K.holdSessionMetas(hd, KR, [path.join(KR, 'meta')], q);
    const kindOf = (pid) => (hd.ids.get(pid) || {}).kind;
    ok(kindOf(dx.pid) === 'desktop x' && kindOf(vx.pid) === 'Xvnc' && kindOf(wr.pid) === 'session wrapper' && kindOf(ch.pid) === 'session child' && kindOf(keep.pid) === 'session keeper' && !hd.ids.has(oldKeep.pid) && !hd.ids.has(n(37)) && !hd.ids.has(n(38)),   // stale-pins: kept — the kinds the reader itself answers, no words of a dictionary
      'r8222 (1) + r8285 (d): the desktop keeper\'s record, the VNC keeper\'s (its display and port the run\'s own) and a conversation\'s meta are HELD — and THE SESSION\'s KEEPER as a kind of its own: the parent read from the wrapper\'s own stat while it stands, born since the run');
    const L = hd.left.map((x) => x.why).join(' | ');
    ok(/own app folder .* is gone/.test(L) && /another machine's \(dev-a\)/.test(L) && /its x has no start/.test(L) && /not this run's own \(:4998, 45998\)/.test(L) && /older than this run/.test(L) && /cw-0000000a03\.json: its wrapper's start "p12345" is of an older form or unread/.test(L) && /cw-0000000a04\.json: its wrapper's start "" is of an older form or unread/.test(L) && /cw-0000000a05\.json: written on another boot/.test(L),
      'r8285 (c): EVERY refusal of the three readers is said — no app folder of its own, another machine, a part with no start, another display, a parent older than the run, a start of an older form, an unread start, another boot');
    if (pKeep) {
      const KK = await import(pathToFileURL(pKeep).href);
      const hk = KK.createHeld(q); KK.holdSessionMetas(hk, KR, [path.join(KR, 'meta')], q);
      ok(hk.ids.has(oldKeep.pid), 'RED (planted copy, any parent of the wrapper): the parent OLDER than the run IS held — the born-since-run judgment is what leaves it');
    }
    // the meta folder and a meta file reached through a link: refused and said (r8285 (b)) — the planted copy RED
    const lw = put(n(40), 104000);
    meta('meta-real', 'cw-0000000a09.json', { [MR.pid]: lw.pid, [MR.start]: 'l' + lw.starttime });
    fs.symlinkSync(path.join(KR, 'meta-real', MR.dir), path.join(KR, 'ln-meta', MR.dir));
    fs.symlinkSync(path.join(KR, 'meta-real', MR.dir, 'cw-0000000a09.json'), path.join(KR, 'meta', MR.dir, 'cw-0000000a10.json'));
    const hm = held(); K.holdSessionMetas(hm, KR, [path.join(KR, 'ln-meta'), path.join(KR, 'meta')], q);
    ok(!hm.ids.has(lw.pid) && hm.left.some((x) => /the meta folder .* is a link or reached through one/.test(x.why)) && hm.left.some((x) => /the meta file .*cw-0000000a10\.json is a link or reached through one/.test(x.why)),
      'law 2 (r8285 (b)): a meta FOLDER that is a link, and a meta FILE that is a link, are refused by name and said — the conversation they name is never held');
    if (pMeta) {
      const KM = await import(pathToFileURL(pMeta).href);
      const hpm = KM.createHeld(q); KM.holdSessionMetas(hpm, KR, [path.join(KR, 'ln-meta')], q);
      ok(hpm.ids.has(lw.pid), 'RED (planted copy, the meta folder read through whatever it is): the conversation behind the link IS held — the look at the folder is what refuses it');
    }
    // a meta folder that cannot be listed for another reason than «not there»: said
    const hu = held(); K.holdSessionMetas(hu, KR, [path.join(KR, 'meta')], { ...q, readdir: () => { throw Object.assign(new Error('denied'), { code: 'EACCES' }); } });
    ok(hu.left.some((x) => /session-meta in .* could not be listed \(EACCES\)/.test(x.why)), 'r8285 (c): a meta folder that cannot be listed (not «not there») is said');

    // ── LAW 8: THE DRIVER ASKED, on the leg's stand-in answer (never a process here)
    const da = put(n(50), 105000), dOld = put(n(51), 10);
    const answer = (d) => () => ({ stdout: JSON.stringify({ success: true, data: d }), status: 0 });
    const ha = held();
    const ida = K.askDriverDaemon(ha, { bin: '/stand-in', roots: KR, what: 'session s-a', ...q, run: answer({ active: true, pid: da.pid, socketDir: path.join(SOCK, 'a') }) });
    const idd = K.askDriverDaemon(ha, { bin: '/stand-in', roots: KR, what: 'session s-deaf', ...q, run: () => ({ error: Object.assign(new Error('timed out'), { code: 'ETIMEDOUT' }) }) });
    const idn = K.askDriverDaemon(ha, { bin: '/stand-in', roots: KR, what: 'session s-none', ...q, run: answer({ active: false }) });
    const ido = K.askDriverDaemon(ha, { bin: '/stand-in', roots: KR, what: 'session s-old', ...q, run: answer({ active: true, pid: dOld.pid, socketDir: path.join(SOCK, 'a') }) });
    const idx = K.askDriverDaemon(ha, { bin: '/stand-in', roots: KR, what: 'session s-out', ...q, run: answer({ active: true, pid: da.pid, socketDir: os.tmpdir() }) });
    ok(!!ida && ida.pid === da.pid && ha.ids.has(da.pid) && idd === null && idn === null && ido === null && idx === null && ha.left.some((x) => /session s-deaf: the driver did not answer \(ETIMEDOUT\)/.test(x.why)) && ha.left.some((x) => /session s-old: the pid the driver named was not born since this run/.test(x.why)) && ha.left.some((x) => /session s-out: its daemon's socket folder .* is not under/.test(x.why)),
      'law 8: the driver ASKED — its answer naming a daemon (socket folder under the root, born since the run) is held; a driver that does not answer, a daemon older than the run, a socket folder outside: left and said; no daemon: nothing');
    // ── LAW 8b (主开发 r9693, the held ends' follow): A HUB's DEVICE AGENT by its OWN birth record, the root by the agent's own rule (pinned to
    // src/agentd/lock-holder.js rootOfEnviron), held ONLY under the run's own roots; either root name planted to a folder outside the run:
    // nothing read or held, said. RED: the copy without the root law reads that other agent's birth and holds it
    {
      const LH = require(path.join(REPO, 'src/agentd/lock-holder.js'));
      const envText = (e) => Object.entries(e).map(([k, v]) => `${k}=${v}`).join('\0');
      const ENVS = [{ HOME: '/h1' }, { HOME: '/h1', VIBESPACE_AGENTD_ROOT: '/a' }, { HOME: '/h1', VIBESPACE_DEVICE_ROOT: '/d', VIBESPACE_AGENTD_ROOT: '/a' }, { PATH: '/bin' }];
      const pinned = ENVS.every((e) => K.agentRootOf(e) === LH.rootOfEnviron(envText(e)));
      const OUT = scratch('keeper-tab-agent-out'), HOMEA = path.join(KR, 'agent-home'), OUTROOT = path.join(OUT, 'agentd');
      const birth = (root, id) => { fs.mkdirSync(path.join(root, 'state'), { recursive: true }); fs.writeFileSync(path.join(root, 'state', 'agentd.birth'), JSON.stringify({ pid: id.pid, start: 'l' + id.starttime, boot: 'boot-this' })); };
      const ours = put(n(60), 106000), other = put(n(61), 106100);
      birth(path.join(HOMEA, '.vibespace', 'agentd'), ours); birth(OUTROOT, other);
      const hg = held(), ig = K.holdAgentBirth(hg, { env: { HOME: HOMEA }, roots: KR, ...q });
      const hdv = held(), idv = K.holdAgentBirth(hdv, { env: { HOME: HOMEA, VIBESPACE_DEVICE_ROOT: OUTROOT }, roots: KR, ...q });
      const hag = held(), iag = K.holdAgentBirth(hag, { env: { HOME: HOMEA, VIBESPACE_AGENTD_ROOT: OUTROOT }, roots: KR, ...q });
      const outside = (h) => h.left.some((x) => /is not under .* by its own path — another agent's: nothing of it is read or held/.test(x.why));
      ok(pinned && !!ig && ig.pid === ours.pid && hg.ids.has(ours.pid) && idv === null && hdv.ids.size === 0 && outside(hdv) && iag === null && hag.ids.size === 0 && outside(hag),
        'law 8b (r9693): a hub\'s device agent by its own birth record, the root by the agent\'s own rule (pinned to lock-holder\'s rootOfEnviron), held under the run\'s own root; either root name planted to a folder outside the run: nothing read or held, said', { pinned, ig, hg: [...hg.ids.keys()], hdv: hdv.left.map((x) => x.why), hag: hag.left.map((x) => x.why) });
      // the held end as lined read the birth record wherever the root was: the copy cuts BOTH the root law and the record's own walk from the
      // root (each alone refuses a record outside the run: the second law catches the first's cut — row 5275a4cfa-20261207055414-both read so)
      const KA = await import(pathToFileURL(plant('agent-root', "  if (!rs.some((r) => tiedUnder(root, r, { lstat: o.lstat }))) { held.leave(", "  if (false) { held.leave(", "  if (throughNoLink(held, bf, rs, o, `${what}'s birth record`) !== true) return null;", "  if (!fs.existsSync(bf)) return null;   // PLANTED: read wherever its root was")).href);
      const hr = KA.createHeld(q), ir = KA.holdAgentBirth(hr, { env: { HOME: HOMEA, VIBESPACE_DEVICE_ROOT: OUTROOT }, roots: KR, ...q });
      ok(!!ir && hr.ids.has(other.pid), 'law 8b RED (the held end as lined at 4d58f2e0b, no root law): a root name planted to a folder outside the run — ANOTHER agent\'s birth is read and that agent HELD (the end would signal it)', { ir, held: [...hr.ids.keys()] });
      try { fs.rmSync(OUT, { recursive: true, force: true }); } catch { }
    }
    // ── THE FENCE's FAMILIES (主开发 r8537), one line of the helper each, judged in-process
    // F4: the seven session names a program is never handed
    const sess = K.withoutSession({ PATH: '/bin', HOME: '/h', DISPLAY: ':0', WAYLAND_DISPLAY: 'w', XDG_SESSION_TYPE: 'x11', DBUS_SESSION_BUS_ADDRESS: 'unix:x', XAUTHORITY: '/a', TMPDIR: '/t', XDG_RUNTIME_DIR: '/r' });
    ok(JSON.stringify(Object.keys(sess).sort()) === JSON.stringify(['HOME', 'PATH']) && K.SESSION_NAMES.length === 7, 'r8537 F4: withoutSession drops the seven session names (bus, displays, runtime and temp folders) and keeps the rest');
    // F3: an awaited product stop with the suite's own bound, said when it runs out or fails
    const saidStop = [], sq = { say: (m) => saidStop.push(m) };
    const bLate = await K.boundedStop(new Promise(() => { }), 'the stand-in stop', { ...sq, ms: 40 });
    const bFail = await K.boundedStop(Promise.reject(new Error('refused')), 'the failing stop', sq);
    const bOk = await K.boundedStop(Promise.resolve('stopped'), 'the answering stop', sq);
    ok(bLate.late === true && bFail.ok === false && bOk.ok === true && bOk.value === 'stopped' && saidStop.some((m) => /the stand-in stop did not answer within 0 s/.test(m)) && saidStop.some((m) => /the failing stop failed \(refused\)/.test(m)) && saidStop.length === 2,
      'r8537 F3: boundedStop — a stop that never answers is cut at the suite\'s own bound and SAID, a failing one is said, an answering one returns its value');
    // F2: THE ONE READ-ONLY READER, over a stand-in /proc of this run's own folder
    const FP = path.join(KR, 'fakeproc'), fproc = (pid, comm, cmd, { state = 'S', kids = [] } = {}) => {
      fs.mkdirSync(path.join(FP, String(pid), 'task', String(pid)), { recursive: true });
      const argv = cmd.split(' '); fs.writeFileSync(path.join(FP, String(pid), 'cmdline'), argv.join('\0'));   // the word list written with NULs, as /proc keeps an argv
      fs.writeFileSync(path.join(FP, String(pid), 'stat'), `${pid} (${comm}) ${state} 1 1 1 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
      fs.writeFileSync(path.join(FP, String(pid), 'task', String(pid), 'children'), kids.join(' '));
    };
    const DIR_A = path.join(KR, 'a-profile');
    fproc(n(60), 'chrome', `/usr/bin/chrome --user-data-dir=${DIR_A} about:blank`, { kids: [n(62)] });
    fproc(n(61), 'chrome', `/usr/bin/chrome --type=renderer --user-data-dir=${DIR_A}`);
    fproc(n(62), 'chrome', `/usr/bin/chrome --type=gpu-process`);
    fproc(n(63), 'chrome', `/usr/bin/chrome --user-data-dir=/elsewhere/profile about:blank`);
    fproc(n(64), 'chrome', `/usr/bin/chrome --user-data-dir=${DIR_A} about:blank`, { state: 'Z' });
    const tRd = Date.now(), rd = K.ownProcesses({ roots: KR, needle: ` --user-data-dir=${DIR_A} `, without: ' --type=', procRoot: FP });
    const rdUnder = K.ownProcesses({ roots: KR, under: [n(60)], procRoot: FP });
    const rdUnderMain = K.ownProcesses({ roots: KR, under: [n(60)], without: ' --type=', procRoot: FP });
    fproc(n(60), 'chrome', `/usr/bin/chrome --user-data-dir=${DIR_A} about:blank`, { state: 'Z', kids: [n(62)] });   // it ends between the two questions
    const again = K.ownProcesses({ roots: KR, needle: ` --user-data-dir=${DIR_A} `, without: ' --type=', procRoot: FP }), pacedMs = Date.now() - tRd;
    let refusedOut = null; try { K.ownProcesses({ roots: KR, needle: ' --user-data-dir=/elsewhere/profile ', procRoot: FP }); } catch (e) { refusedOut = e && e.code; }
    ok(rd.length === 1 && rd[0].pid === n(60) && rd[0].comm === 'chrome' && Object.keys(rd[0]).join() === 'pid,comm' && JSON.stringify(rdUnder.map((x) => x.pid)) === JSON.stringify([n(60), n(62)]) && JSON.stringify(rdUnderMain.map((x) => x.pid)) === JSON.stringify([n(60)]) && again.length === 0 && pacedMs >= 190 && refusedOut === 'not-own-root',
      'r8537 F2: THE ONE READ-ONLY READER — the run\'s own path in a command line (a helper and a zombie left out), lineage from the run\'s own pid (a helper left out there too when `without` is asked), rows of {pid, comm} with NO start (nothing it returns can feed a signal), the same question inside 200 ms answered AFRESH after the fifth of a second (the Chrome that ended in between is gone from it), and a needle naming no path under the run\'s roots REFUSED by name');
    const pRd = plant('reader', "  if (needle != null && !rs.some((r) => String(needle).includes(r + '/') || String(needle).trim().endsWith(r))) throw notOwn(", "  if (false) throw notOwn(");
    const KRd = await import(pathToFileURL(pRd).href);
    let plantedOut = null; try { plantedOut = KRd.ownProcesses({ roots: KR, needle: ' --user-data-dir=/elsewhere/profile ', procRoot: FP }).length; } catch (e) { plantedOut = e && e.code; }
    ok(plantedOut === 1, 'RED (planted copy, the root rule taken out): the stranger\'s Chrome on another folder IS read — the root rule is what keeps the reader to the run\'s own');
    // the verdict's count: a run that named nothing while a real driver ran is red, not said
    const vNone = K.verdict(held());
    const hClean = held(), clean = put(n(70), 108000); hClean.add(clean, 'a stand-in that ends', 'the leg'); K.endHeld(hClean, q); const vClean = K.verdict(hClean);   // named, ended, nothing left
    const j1 = K.verdictJudged(vNone, { ranDriver: true }), j2 = K.verdictJudged(vNone, { ranDriver: false }), j3 = K.verdictJudged(vimm), j4 = K.verdictJudged(vClean), j5 = K.verdictJudged(v1);
    ok(j1.judged && !j1.pass && /named NOTHING while a real driver ran/.test(j1.text) && !j2.judged && j3.judged && !j3.pass && j4.judged && j4.pass && j5.judged && !j5.pass && /r9727: a daemon it named and LEFT still stands/.test(j5.text),
      'r8537 / r9727: verdictJudged — nothing named while a real driver ran is RED; nothing named with no driver is said; a standing process is red; a daemon named and LEFT that still stands is red; nought standing and nought left passes');
    // 主开发 r11195 (row 2976: test-browser-daemon at the train's tip, red — the product's Stop now ends what the run started, so nothing
    // stood to name): «named nothing» is GREEN only on POSITIVE EVIDENCE OF A CLEAN END — the records read, holding a daemon with its start,
    // every one judged no longer its recorded process, and the driver's own answer READ for each, naming no daemon. Else it stays red
    const gA = put(n(82), 108300), gB = put(n(83), 108400);
    const twoGone = () => reg({ ga: rec(gA.pid, '77', path.join(SOCK, 'b'), { ns: 'vs-e' }), gb: rec(gB.pid, '78', path.join(SOCK, 'd'), { ns: 'vs-f' }) });   // each start not its pid's: gone
    const answersNone = () => ({ status: 0, stdout: JSON.stringify({ success: true, data: { active: false } }) + '\n' });
    const deafDriver = () => ({ status: null, error: Object.assign(new Error('timed out'), { code: 'ETIMEDOUT' }), stdout: '' });
    const asked = [];
    const endOf = (h, run, Km = K) => { Km.holdBrowserRecords(h, KR, [DATA], q); Km.askGoneRecords(h, { bin: '/stand-in/agent-browser', env: {}, roots: KR, ...q, run: (b, args, x) => { asked.push(x.env.AGENT_BROWSER_SESSION); return run(); } }); return Km.verdictJudged(Km.verdict(h), { ranDriver: true, evidence: h.ev }); };
    twoGone();
    const hC = held(), jC = endOf(hC, answersNone);
    ok(jC.judged && jC.pass && /the product ended what the run started: 2 recorded daemon\(s\) read, each no longer its recorded process, and the driver's own answer for each of their sessions names no daemon \(2 answered\)/.test(jC.text) && hC.ev.read === 1 && hC.ev.gone.length === 2 && JSON.stringify(asked.slice(-2).sort()) === JSON.stringify(['vs-e', 'vs-f']),
      'r11195: «named nothing» GREEN on positive evidence — the store read, two recorded daemons each no longer its recorded process, the driver asked in each record\'s own namespace and its answer read: names none — said with its counts', { text: jC.text, ev: hC.ev });
    const jNoEv = K.verdictJudged(K.verdict(held()), { ranDriver: true }), jEmpty = K.verdictJudged(K.verdict(held()), { ranDriver: true, evidence: held().ev });
    reg({ ga: rec(gA.pid, '77', path.join(SOCK, 'b'), { ns: 'vs-e' }), nostart: rec(n(84), null, path.join(SOCK, 'g'), { ns: 'vs-g' }) });   // one daemon recorded with no start: never judged
    const hU = held(), jU = endOf(hU, answersNone);
    twoGone();
    const hD = held(), jD = endOf(hD, deafDriver);
    ok(jNoEv.judged && !jNoEv.pass && /named NOTHING while a real driver ran$/.test(jNoEv.text) && !jEmpty.pass && /\(no record of the run was read\)/.test(jEmpty.text) && !jU.pass && /\(1 record\(s\) could not be judged\)/.test(jU.text) && !jD.pass && /\(the driver did not answer for 2 recorded session\(s\)\)/.test(jD.text),
      'r11195: «named nothing» stays RED with no evidence handed (every other suite as it was), with no record read, with a record that could not be judged, and with the driver\'s answer not read — each said by name', { jNoEv: jNoEv.text, jEmpty: jEmpty.text, jU: jU.text, jD: jD.text });
    // ITS REDS, by a copy each: the law with one of its three pieces taken out reads the same scene GREEN
    const pRead = plant('clean-read', "  if (!(x.read > 0)) return { clean: false, why: 'no record of the run was read' };\n", '');
    const pJudged = plant('clean-judged', "  if (x.unjudged > 0) return { clean: false, why: `${x.unjudged} record(s) could not be judged` };\n", '');
    const pAnswer = plant('clean-answer', "  if (x.unanswered > 0) return { clean: false, why: `the driver did not answer for ${x.unanswered} recorded session(s)` };\n", '');
    const KRead = await import(pathToFileURL(pRead).href), KJudged = await import(pathToFileURL(pJudged).href), KAnswer = await import(pathToFileURL(pAnswer).href);
    const unread = { read: 0, unjudged: 0, gone: [{ profileId: 'bp-x', pid: n(85), socketDir: path.join(SOCK, 'c'), ns: 'vs-h' }], answeredNone: 1, answeredSome: 0, unanswered: 0 };   // what a reader that read no store would hand
    reg({ ga: rec(gA.pid, '77', path.join(SOCK, 'b'), { ns: 'vs-e' }), nostart: rec(n(84), null, path.join(SOCK, 'g'), { ns: 'vs-g' }) });
    const jRU = endOf(KJudged.createHeld(q), answersNone, KJudged);
    twoGone();
    const jRD = endOf(KAnswer.createHeld(q), deafDriver, KAnswer);
    ok(K.verdictJudged(K.verdict(held()), { ranDriver: true, evidence: unread }).pass === false && KRead.verdictJudged(KRead.verdict(KRead.createHeld(q)), { ranDriver: true, evidence: unread }).pass === true,
      'RED (a copy without «the records were read»): evidence from no store read passes — the leg above would be red');
    ok(jRU.pass === true, 'RED (a copy without «every record judged»): a record that could not be judged passes — the leg above would be red', jRU.text);
    ok(jRD.pass === true, 'RED (a copy without «the driver\'s answer received»): a driver that did not answer passes — the leg above would be red', jRD.text);
    // r8647 / r8655: THE ONE SINGLE-IDENTITY ENVIRONMENT READ — only the named parts of ONE process's environment, its start read
    // before and after the read; over the stand-in /proc of the run's own folder and the stand-in table
    const EP = n(70), eid = put(EP, 7070), eo = { proc: tab, procRoot: FP };
    fs.mkdirSync(path.join(FP, String(EP)), { recursive: true });
    fs.writeFileSync(path.join(FP, String(EP), 'environ'), ['HOME=/stand-in/home', 'PATH=/stand-in/bin', 'AGENT_BROWSER_IDLE_TIMEOUT_MS=900000', 'AGENT_BROWSER_SESSION=vs-stand-in', 'OTHER_WORD=not-for-the-leg'].join('\0') + '\0');
    const e1 = K.ownEnvOf(eid, { ...eo, what: 'the stand-in measure', values: ['AGENT_BROWSER_IDLE_TIMEOUT_MS', 'DISPLAY'], has: ['HOME', 'PATH', 'XAUTHORITY'], prefix: 'AGENT_BROWSER_' });
    const e1s = JSON.stringify(e1), eNoStart = K.ownEnvOf({ pid: EP }, { ...eo, what: 'no start' }), eOther = K.ownEnvOf({ pid: EP, starttime: '1' }, { ...eo, what: 'another start' });
    const eTurn = K.ownEnvOf(eid, { ...eo, what: 'its number handed on during the read', read: (f) => { const t = fs.readFileSync(f, 'utf8'); T.get(EP).start = '7071'; return t; } });
    T.get(EP).start = '7070';
    let eUnnamed = null; try { K.ownEnvOf(eid, eo); } catch (e) { eUnnamed = e && e.code; }
    ok(e1.ok && e1.values.AGENT_BROWSER_IDLE_TIMEOUT_MS === '900000' && e1.values.DISPLAY === null && e1.has.HOME === true && e1.has.PATH === true && e1.has.XAUTHORITY === false && JSON.stringify(e1.prefixed) === '["AGENT_BROWSER_IDLE_TIMEOUT_MS","AGENT_BROWSER_SESSION"]' && Object.keys(e1).sort().join() === 'has,ok,prefixed,values' && !e1s.includes('not-for-the-leg') && !e1s.includes('/stand-in/') && !e1s.includes('vs-stand-in') && !eNoStart.ok && !eOther.ok && !eTurn.ok && /after the read/.test(eTurn.why || '') && eUnnamed === 'unnamed-measure',
      'r8647: ownEnvOf — ONE process of the run\'s own by its pid and start, only the named parts of its environment (a key\'s value, whether a key stands, the NAMES under a prefix), nothing else of it; no start, another start, or a start that changes during the read answers nothing; a measure with no name refused');
    const pEnv = plant('env-whole', "  if (prefix) out.prefixed = kv.filter((x) => x.startsWith(prefix)).map((x) => x.split('=')[0]).sort();", "  if (prefix) out.prefixed = kv.slice();   // PLANTED: the whole environment");
    const KEnv = await import(pathToFileURL(pEnv).href);
    ok(JSON.stringify(KEnv.ownEnvOf(eid, { ...eo, what: 'the planted measure', prefix: 'AGENT_BROWSER_' })).includes('not-for-the-leg'), 'RED (planted copy, the prefix rule taken out): the whole environment leaves the reader — the rule is what keeps it to the named parts');
    // r8537 / r8647 / r8655: THE CENSUS of B-1279's thirteen box suites, read off each suite's own text — three numbers
    const BOX = ['scripts/test-browser-ephemeral-life.mjs', 'scripts/test-browser-ephemeral-wired.mjs', 'scripts/test-browser-bind-stall.mjs', 'scripts/test-browser-share.mjs', 'scripts/test-browser-dialog-chrome.mjs', 'scripts/test-tailnet-reach-chrome.mjs', 'scripts/test-browser-live-fit.mjs', 'scripts/test-browser-paired-scope.mjs', 'scripts/test-browser-x-picture.mjs', 'scripts/test-browser-human-ui.mjs', 'scripts/test-browser-live.mjs', 'scripts/test-browser-mediation-chrome.mjs', 'scripts/test-browser-live-input.mjs',
      'scripts/test-browser-long-home.mjs',   // row B-ae3c (主开发 r9521 (a)): the box row of a keeper on a long home — its keepers census the run's own table
      'scripts/test-browser-failed-launch.mjs',   // row B-d62d (主开发 r9685): the box row of a start that fails — its first leg, the fact
      'scripts/test-browser-replaced-drivers-chrome.mjs',   // 主开发 r15887: the box row of a replaced driver's end — the keeper's census over the run's own table
      'scripts/test-hub-mark-box.mjs'];   // row B-456e U1 (主开发 r9829 (3)): the box row of the proof's facts — the attach road's working folder and second road (主开发 r11138), a daemon's launch config and its browser's
    // THE RULED single-identity reads, by the name each call gives (主开发 r8647: live 4b and mediation's leg 4; r8655: live 9 the third)
    const SINGLE = Object.freeze({
      'scripts/test-browser-live.mjs': ['⑨: the display the keeper handed its own attach Chrome', '④b: the idle the launch handed to the one daemon the driver names'],
      'scripts/test-browser-mediation-chrome.mjs': ['leg 4: the key names of the keeper\'s recorded daemon', 'leg 4: the key names of that daemon\'s own relaunched Chrome'],
      // r8939 (4): the launch environment of the daemon the run holds, read at its verb (the product's listing of every driver retired)
      'scripts/test-browser-ephemeral-life.mjs': ['the launch env of the held daemon, read at its verb'],
      'scripts/test-browser-ephemeral-wired.mjs': ['the launch env of the held daemon, read at its verb'],
      // 主开发 r9837 (row B-456e U1, its fence read of the box row): the launch config of the daemon the run started, and of that daemon's own children
      'scripts/test-hub-mark-box.mjs': ['the hub mark\'s daemon witness (r9829 (3))', 'the hub mark\'s Chrome witness (r9829 (3))'],
    });
    const WALK = /readdir(?:Sync)?\(\s*['"`]\/proc\/?['"`]|\bprocIds\(|\bdaemonRows\(/g, ENVR = /\/environ\b|\bprocEnvOf\(/g, CALL = /\bownEnvOf\(/g, NAMED = /\bownEnvOf\([^;]*?\bwhat: '((?:[^'\\]|\\.)*)'/g, READER = /\bownProcesses\(/g;
    const codeOf = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    const census = (texts) => {
      const out = { walks: [], env: [], unnamed: [], strange: [], named: 0, reader: 0 };
      for (const [f, t] of Object.entries(texts)) {
        const c = codeOf(t), w = (c.match(WALK) || []).length, e = (c.match(ENVR) || []).length, calls = (c.match(CALL) || []).length, names = [...c.matchAll(NAMED)].map((m) => m[1].replace(/\\'/g, "'"));
        if (w) out.walks.push(`${f}: ${w}`);
        if (e) out.env.push(`${f}: ${e}`);
        if (calls !== names.length) out.unnamed.push(`${f}: ${calls} call(s), ${names.length} named`);
        const want = SINGLE[f] || [];
        if (JSON.stringify([...names].sort()) !== JSON.stringify([...want].sort())) out.strange.push(`${f}: ${JSON.stringify(names)} against the ruled ${JSON.stringify(want)}`);
        out.named += names.length; out.reader += (c.match(READER) || []).length;
      }
      return out;
    };
    const texts = Object.fromEntries(BOX.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')])), CS = census(texts);
    // r8939: THE BOX ROWS — the box suites above and the three driver-handed walker rows; the scrub, the home and the loopback read them all
    const ROWS = [...BOX, 'scripts/test-browser-environment-measure.mjs', 'scripts/test-browser-passkey-chrome.mjs', 'scripts/test-browser-profiles.mjs'];
    const rowTexts = Object.fromEntries(ROWS.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]));
    console.log(`  · THE CENSUS (B-1279) of the ${BOX.length} box suites: signals chosen by a walk ${CS.walks.length ? CS.walks.join(', ') : 0} (no walk of the process table at all); environment reads outside the one reader ${CS.env.length ? CS.env.join(', ') : 0}; single-identity reads by name ${CS.named}; read-only counts through the one reader ${CS.reader}`);
    ok(!CS.walks.length && !CS.env.length && !CS.unnamed.length && !CS.strange.length && CS.named === Object.values(SINGLE).flat().length,
      `THE CENSUS (B-1279, 主开发 r8537 / r8647 / r8655) of the ${BOX.length} box suites: no walk of the process table (so no signal is chosen by one), no environment read outside the helper (ownEnvOf), the single-identity reads exactly the three ruled measures by name (${CS.named} reads: live ⑨ and ④b, mediation's leg 4 twice), ${CS.reader} read-only count(s) through the one reader (ownProcesses)`);
    const LV = 'scripts/test-browser-live.mjs', plantText = (extra) => ({ ...texts, [LV]: texts[LV] + '\n' + extra + '\n' });
    ok(census(plantText('for (const d of fs.' + "readdirSync('/pr" + "oc')) { }")).walks.length === 1, 'RED (a planted walk of the process table in a box suite) — counted');
    ok(census(plantText('fs.readFileSync(`/proc/${pid}/env' + 'iron`, ' + "'utf8');")).env.length === 1, 'RED (a planted environment read outside the helper) — counted');
    ok(census(plantText("ownEnvOf(id, { what: 'a measure no ruling named', values: ['X'] });")).strange.length === 1 && census(plantText('ownEnvOf(id, { values: [1] });')).unnamed.length === 1, 'RED (a fourth single-identity read no ruling named, and one with no name) — each counted');
    // r8679 / r8685: THE END ASKS ONLY WHERE A DAEMON's OWN SOCKET STANDS. A stand-in driver that leaves a daemon behind for ANY command
    // — its session ask included, which still answers «none» — over stand-in sockets (files: the seam) in the run's own folder. A leg
    // stopped one session's daemon (its socket stays), and bore another that no record names. The end leaves nought; a planted copy of
    // TODAY's end (one ask per named session, no socket read) leaves what its own ask bore and the unrecorded one: RED
    const scene = (base) => {
      const SR = path.join(KR, `sockroot-${base}`), daemons = new Map(); let next = base;
      const sockOf = (e) => path.join(e.AGENT_BROWSER_SOCKET_DIR, 'namespaces', e.AGENT_BROWSER_NAMESPACE, 'run', `${e.AGENT_BROWSER_SESSION}.sock`);
      const live = (id) => !!id && !!T.get(id.pid) && T.get(id.pid).state !== 'Z';
      const driver = (b, args, x) => {   // ANY command: when no daemon of the session lives, it BEARS one (and that ask answers «none»)
        const sp = sockOf(x.env), d = daemons.get(sp);
        if (!live(d)) { fs.mkdirSync(path.dirname(sp), { recursive: true }); fs.writeFileSync(sp, ''); daemons.set(sp, put(next++, RUN0 + 50)); return { stdout: JSON.stringify({ success: true, data: { active: false } }), status: 0 }; }
        return { stdout: JSON.stringify({ success: true, data: { active: true, pid: d.pid, socketDir: x.env.AGENT_BROWSER_SOCKET_DIR } }), status: 0 };
      };
      const E1 = { AGENT_BROWSER_SOCKET_DIR: SR, AGENT_BROWSER_NAMESPACE: 'vs-bp-0000a0a1', AGENT_BROWSER_SESSION: 'vs-bk-0000a0a1' }, E2 = { ...E1, AGENT_BROWSER_SESSION: 'vs-bk-0000a0a2' };
      driver(null, ['open'], { env: E1 }); T.get(daemons.get(sockOf(E1)).pid).state = 'Z';   // a leg's daemon, stopped by the leg: its socket stays
      driver(null, ['open'], { env: E2 });                                                 // a leg's daemon no record names, still running
      return { driver, E1, standing: () => [...daemons.values()].filter(live).map((x) => x.pid) };
    };
    const sNew = scene(n(1000)), hNew = held(), soc = K.holdSocketDaemons(hNew, { bin: '/stand-in', roots: KR, ...q, run: sNew.driver, isSocket: (e) => e.isFile() });
    K.endHeld(hNew, q);
    const vNew = K.verdict(hNew), leftNew = sNew.standing();
    const sOld = scene(n(1100)), hOld = held();
    K.askDriverDaemon(hOld, { bin: '/stand-in', roots: KR, what: 'the lease of today\'s end', ...q, run: sOld.driver, env: sOld.E1 });   // TODAY's end: the named lease asked, then the end
    K.endHeld(hOld, q);
    const leftOld = sOld.standing();
    ok(leftNew.length === 0 && vNew.standing.length === 0 && vNew.named >= 2 && soc.sockets === 2 && soc.again >= 1 && soc.fresh.length === 2 && soc.fresh.every((y) => /^vs-bp-0000a0a1\/vs-bk-0000a0a[12]$/.test(y.session)),
      `r8679: the end asks only where a daemon's own socket stands — the unrecorded daemon named by its socket, the daemon its own ask bore asked again and held: it leaves nought (${JSON.stringify(soc)}, the run named ${vNew.named})`);
    ok(leftOld.length === 2, `RED (today's end: one ask per named session, no socket read): what its own ask bore and the unrecorded daemon stand after it (${leftOld.length})`);
    // r8722: THE ONE SCRUB (driverEnv) — the session's five names never; TMPDIR and XDG_RUNTIME_DIR only when they are the run's own
    const ownT = path.join(KR, 'own-tmp'), ownX = path.join(KR, 'own-x'); for (const d of [ownT, ownX]) fs.mkdirSync(d, { recursive: true });
    const dIn = { PATH: '/stand-in/bin', HOME: '/stand-in/home', DISPLAY: ':9', WAYLAND_DISPLAY: 'stand-in-w', XDG_SESSION_TYPE: 'stand-in', DBUS_SESSION_BUS_ADDRESS: 'stand-in-bus', XAUTHORITY: '/stand-in/xa', TMPDIR: '/stand-in/tmp', XDG_RUNTIME_DIR: '/stand-in/run' };
    const dNone = K.driverEnv(dIn), dOwn = K.driverEnv({ ...dIn, TMPDIR: ownT, XDG_RUNTIME_DIR: ownX }, { roots: KR }), dSet = K.driverEnv(dIn, { roots: KR, tmp: ownT, xdg: ownX });
    ok(K.SESSION_NAMES.every((k) => !(k in dNone)) && dNone.PATH === '/stand-in/bin' && dNone.HOME === '/stand-in/home' && dOwn.TMPDIR === ownT && dOwn.XDG_RUNTIME_DIR === ownX && ['DISPLAY', 'WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY'].every((k) => !(k in dOwn)) && dSet.TMPDIR === ownT && dSet.XDG_RUNTIME_DIR === ownX && dIn.DISPLAY === ':9',
      'r8722: driverEnv — the session\'s five names never; a TMPDIR or runtime folder outside the run\'s roots dropped, the run\'s own kept; the run\'s own folders set when handed; the env given untouched');
    // r8722: THE SCRUB IS TOTAL — every start of the driver in the thirteen box suites (its binary, the shipped CLI, a hub, an in-process
    // runtime or facts object) takes an environment built through driverEnv: the call's own env, or a name whose EVERY definition in the
    // file is one or spreads one; the helper's own asks scrub inside. A start with no scrub is RED by its line
    const START = /\b(execFileSync|execFile|spawnSync|spawn|fork|createBrowserRuntime|createBrowserFacts|launchChrome|doorLaunchChrome)\(/g;
    const DRIVER_ARG = /^\s*(REAL_AB|realBin|ab|REAL9|REALg|REAL10|rb|abBin|AB_BIN|AB9|bin|'agent-browser')\b/;
    const callText = (s, i) => {
      let k = s.indexOf('(', i), depth = 0; const st = [];
      while (k < s.length) {
        const c = s[k], top = st[st.length - 1];
        if (top === "'" || top === '"') { if (c === '\\') { k += 2; continue; } if (c === top) st.pop(); k++; continue; }
        if (top === '`') { if (c === '\\') { k += 2; continue; } if (c === '`') { st.pop(); k++; continue; } if (s.startsWith('${', k)) { st.push('{'); k += 2; continue; } k++; continue; }
        if (c === "'" || c === '"' || c === '`') { st.push(c); k++; continue; }
        if (c === '/' && s.startsWith('//', k)) { const nl = s.indexOf('\n', k); k = nl < 0 ? s.length : nl; continue; }
        if (c === '{' && top === '{') st.push('{'); else if (c === '}' && top === '{') st.pop();
        if (c === '(') depth++; else if (c === ')') { depth--; if (depth === 0) return s.slice(i, k + 1); }
        k++;
      }
      return s.slice(i);
    };
    // r8939 (2): A BROWSER START counts too — the door's launchChrome (where the file defines no launchChrome of its own), doorLaunchChrome,
    // and a spawn of the Chrome program itself; a facts or runtime object handed its own execFileImpl starts nothing (a leg's stand-in)
    const isBrowser = (name, t, s = '') => name === 'doorLaunchChrome' || (name === 'launchChrome' ? !/(?:async\s+)?function\s+launchChrome\b|const\s+launchChrome\s*=/.test(s) : /^\s*(CHROME|INNER_CHROME|HUMAN)\b/.test(t.slice(t.indexOf('(') + 1)));
    const isStart = (name, t, s = '') => { if (name === 'launchChrome' || name === 'doorLaunchChrome') return isBrowser(name, t, s); if (name === 'createBrowserRuntime' || name === 'createBrowserFacts') return !/\bexecFileImpl\s*:/.test(t); const args = t.slice(t.indexOf('(') + 1); if (DRIVER_ARG.test(args)) return true; const head = args.slice(0, 400); return head.includes('vibespace-browser') || head.includes("'server.js'") || isBrowser(name, t, s); };
    const envOf = (t) => {
      const m = /\benv\s*:\s*/.exec(t);
      if (!m) return /[{,]\s*env\s*[,}]/.test(t) ? 'env' : null;
      let k = m.index + m[0].length, depth = 0, out = '';
      for (; k < t.length; k++) { const c = t[k]; if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) { if (!depth) break; depth--; } else if (c === ',' && !depth) break; out += c; }
      return out.trim();
    };
    const declsOf = (s, nm) => [...s.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${nm}\\s*=\\s*`, 'g')), ...s.matchAll(new RegExp(`,\\s*${nm}\\s*=\\s*(?![=>])`, 'g'))];
    const scrubbedName = (s, nm, seen = new Set()) => {
      if (seen.has(nm)) return false; seen.add(nm);
      const ds = declsOf(s, nm); if (!ds.length) return false;
      return ds.every((m) => { const init = s.slice(m.index + m[0].length, m.index + m[0].length + 600).split('\n')[0]; if (init.includes('driverEnv(')) return true; const sp = /^\{\s*\.\.\.(\w+)/.exec(init); return !!sp && scrubbedName(s, sp[1], new Set(seen)); });
    };
    const okEnv = (s, e) => { if (!e) return false; if (e.includes('driverEnv(')) return true; const ar = /^\(\)\s*=>\s*(\w+)$/.exec(e); if (ar) e = ar[1]; if (/^\w+$/.test(e)) return scrubbedName(s, e); const sp = /^\{\s*\.\.\.(\w+)/.exec(e); return !!sp && scrubbedName(s, sp[1]); };
    const unscrubbed = (txts) => {
      const out = [];
      for (const [f, s] of Object.entries(txts)) for (const m of s.matchAll(START)) {
        const ls = s.lastIndexOf('\n', m.index) + 1, ln = s.slice(ls, m.index).trimStart();
        if (ln.startsWith('//') || ln.startsWith('*')) continue;
        const t = callText(s, m.index); if (!isStart(m[1], t, s)) continue;
        if (!okEnv(s, envOf(t))) out.push(`${f}:${s.slice(0, m.index).split('\n').length} ${t.slice(0, 90)}`);
      }
      return out;
    };
    const starts = Object.entries(rowTexts).reduce((n, [, s]) => n + [...s.matchAll(START)].filter((m) => isStart(m[1], callText(s, m.index), s)).length, 0), raw = unscrubbed(rowTexts);
    console.log(`  · THE SCRUB (r8722 / r8939): ${starts} start(s) of the driver or a browser in the ${ROWS.length} box-row suites; without the one scrub: ${raw.length}`);
    ok(raw.length === 0 && starts > 0, `THE SCRUB IS TOTAL (B-1279, 主开发 r8722 / r8939 (2)): every start of the driver or of a browser in the ${ROWS.length} box-row suites (its binary, the CLI, a hub, an in-process runtime, a Chrome) takes an environment built through driverEnv (${starts} starts)`, raw);
    const CLI = 'data/bin/' + 'vibespace-browser';
    ok(unscrubbed(plantText(PL_EXEC_FILE_SYNC + "(REAL_AB, ['--version'], { env: process.env });")).length === 1 && unscrubbed(plantText(`${PL_EXEC_FILE}(process.execPath, [path.join(INST, '${CLI}')], { env: { ...process.env } });`)).length === 1 && unscrubbed(plantText(PL_EXEC_FILE_SYNC + "(REAL_AB, ['--version'], { encoding: 'utf8' });")).length === 1 && unscrubbed(plantText(PL_EXEC_FILE_SYNC + "(REAL_AB, ['--version'], { env: driverEnv(process.env) });")).length === 0,
      'RED (a planted start of the driver with the process\'s own environment, a CLI handed a copy of it, a probe handed none) — each counted; one through driverEnv is not');
    // r8939 (1): THE LOOPBACK — every scratch hub a box-row suite starts (a start of server.js) names HOST: '127.0.0.1' in its own
    // environment: the server's default is every interface, and the box suites' hubs run with sign-in off. 7 hub starts named none at 9848e7656
    const hubOpen = (txts) => {
      const out = [];
      for (const [f, s] of Object.entries(txts)) for (const m of s.matchAll(START)) {
        const ls = s.lastIndexOf('\n', m.index) + 1, ln = s.slice(ls, m.index).trimStart();
        if (ln.startsWith('//') || ln.startsWith('*')) continue;
        const t = callText(s, m.index); if (!t.slice(0, 400).includes("'server.js'")) continue;
        if (!/\bHOST\s*:\s*'127\.0\.0\.1'/.test(envOf(t) || '')) out.push(`${f}:${s.slice(0, m.index).split('\n').length} ${t.slice(0, 90)}`);
      }
      return out;
    };
    const hubs = Object.values(rowTexts).reduce((n, s) => n + [...s.matchAll(START)].filter((m) => callText(s, m.index).slice(0, 400).includes("'server.js'")).length, 0), openHubs = hubOpen(rowTexts);
    ok(openHubs.length === 0 && hubs >= 7, `THE LOOPBACK (B-1279, 主开发 r8939 (1)): every scratch hub the ${ROWS.length} box-row suites start (${hubs}) names HOST 127.0.0.1 — never every interface with sign-in off`, openHubs);
    const LV2 = 'scripts/test-browser-live.mjs';
    ok(hubOpen({ [LV2]: PL_SPAWN + "('node', ['server.js'], { cwd: wt, env: { ...baseEnv, PORT: String(PORT) } });" }).length === 1 && hubOpen({ [LV2]: PL_SPAWN + "('node', ['server.js'], { cwd: wt, env: { ...baseEnv, PORT: String(PORT), HOST: '0.0.0.0' } });" }).length === 1 && hubOpen({ [LV2]: PL_SPAWN + "('node', ['server.js'], { cwd: wt, env: { ...baseEnv, PORT: String(PORT), HOST: '127.0.0.1' } });" }).length === 0,
      'RED (a planted hub start naming no host, one naming every interface) — each counted; one on the loopback is not');
    ok(unscrubbed(plantText(PL_SPAWN + "(CHROME, ['about:blank'], { stdio: 'ignore' });")).length === 1 && unscrubbed(plantText(PL_DOOR_LAUNCH + "(bin, ['about:blank'], { env: { ...withoutSession(process.env), NO_AT_BRIDGE: '1' } });")).length === 1 && unscrubbed(plantText(PL_DOOR_LAUNCH + "(bin, ['about:blank'], { env: driverEnv(process.env, { roots: [ROOT], home: path.join(ROOT, 'h') }) });")).length === 0,
      'RED (a planted Chrome started with the whole environment, a viewer handed the session-less copy beside the one scrub) — each counted; one through driverEnv is not');
    // r8939 (2)/(3): ONE HOME — every browser start and every probe of the driver (--version, --help) names its HOME: the env's own HOME, or
    // driverEnv's home (a folder under the run's own roots, refused by name elsewhere); the end's asks get theirs inside the helper (the leg below)
    const homeNamed = (s, e, seen = new Set()) => {
      if (!e) return false;
      if (/\bHOME\s*:|\bhome\s*:/.test(e)) return true;
      const ar = /^\(\)\s*=>\s*(\w+)$/.exec(e); if (ar) e = ar[1];
      const names = /^\w+$/.test(e) ? [e] : [...e.matchAll(/\.\.\.\(?\s*(\w+)/g)].map((x) => x[1]);
      return names.some((nm) => {
        if (seen.has(nm)) return false; seen.add(nm);
        if (new RegExp(`Object\\.assign\\(\\s*${nm}\\s*,\\s*\\{[^;]*\\bHOME\\b`).test(s) || new RegExp(`\\b${nm}\\.HOME\\s*=`).test(s)) return true;
        return declsOf(s, nm).some((d) => homeNamed(s, s.slice(d.index + d[0].length, d.index + d[0].length + 600).split('\n')[0], seen));
      });
    };
    const isProbe = (t) => { const a = t.slice(t.indexOf('(') + 1); return DRIVER_ARG.test(a) && /^\s*(?:\w+|'agent-browser')\s*,\s*\[\s*'--(?:version|help)'/.test(a); };
    const homeless = (txts) => {
      const out = [];
      for (const [f, s] of Object.entries(txts)) for (const m of s.matchAll(START)) {
        const ls = s.lastIndexOf('\n', m.index) + 1, ln = s.slice(ls, m.index).trimStart();
        if (ln.startsWith('//') || ln.startsWith('*')) continue;
        const t = callText(s, m.index); if (!(isBrowser(m[1], t, s) || isProbe(t))) continue;
        if (!homeNamed(s, envOf(t))) out.push(`${f}:${s.slice(0, m.index).split('\n').length} ${t.slice(0, 90)}`);
      }
      return out;
    };
    const homes = homeless(rowTexts);
    ok(homes.length === 0, `ONE HOME (B-1279, 主开发 r8939 (2)/(3)): every browser start and every probe of the driver in the ${ROWS.length} box-row suites names its HOME (the env's own, or driverEnv's home under the run's roots)`, homes);
    ok(homeless(plantText(PL_EXEC_FILE_SYNC + "(REAL_AB, ['--version'], { env: driverEnv(process.env) });")).length === 1 && homeless(plantText(PL_SPAWN + "(CHROME, ['about:blank'], { env: driverEnv(process.env) });")).length === 1 && homeless(plantText(PL_EXEC_FILE_SYNC + "(REAL_AB, ['--version'], { env: driverEnv(process.env, { roots: [ROOT], home: path.join(ROOT, 'p') }) });")).length === 0,
      'RED (a planted probe and a planted Chrome on the process\'s own home) — each counted; one handed a home under the run is not');
    // r8939 (2)/(3): driverEnv's home and runnerNames — the home under the roots made and set, one outside them REFUSED by name; the runner's own names dropped
    const dIn2 = { PATH: '/stand-in/bin', HOME: '/stand-in/home', VIBESPACE_API: 'http://stand-in', AGENT_BROWSER_CONFIG: '/stand-in/c.json', DISPLAY: ':9' };
    const ph = path.join(KR, 'probe-home'), dH = K.driverEnv(dIn2, { roots: KR, home: ph, runnerNames: false });
    let outHome = null; try { K.driverEnv(dIn2, { roots: KR, home: '/stand-in/elsewhere' }); } catch (e) { outHome = e && e.code; }
    ok(dH.HOME === ph && fs.existsSync(ph) && !('VIBESPACE_API' in dH) && !('AGENT_BROWSER_CONFIG' in dH) && !('DISPLAY' in dH) && dH.PATH === '/stand-in/bin' && outHome === 'not-own-home' && K.driverEnv(dIn2).VIBESPACE_API === 'http://stand-in' && dIn2.HOME === '/stand-in/home',
      'r8939: driverEnv — home under the roots made and set, one outside them REFUSED by name (not-own-home); runnerNames:false drops the runner\'s VIBESPACE_* and AGENT_BROWSER_* names; by default they stay; the env handed untouched');
    // r8939 (3): THE END's ASK — the driver is asked with a HOME under the run's own roots (never the caller's, when it is not one), none
    // of the runner's VIBESPACE_* names, and of its AGENT_BROWSER_* names only the three the ask sets itself. Read through the run seam
    const askEnvOf = (Km, env) => { let seen = null; Km.askDriverDaemon(held(), { bin: '/stand-in', roots: KR, what: 'r8939 the ask', ...q, env, run: (b, a, x) => { seen = x.env; return { status: 0, stdout: JSON.stringify({ data: { active: false } }) }; } }); return seen; };
    const ASK_IN = { HOME: '/stand-in/the-runner-home', PATH: '/stand-in/bin', VIBESPACE_API: 'http://stand-in', AGENT_BROWSER_CONFIG: '/stand-in/c.json', AGENT_BROWSER_SOCKET_DIR: path.join(SOCK, 'a'), AGENT_BROWSER_NAMESPACE: 'ns-a', AGENT_BROWSER_SESSION: 's-a' };
    const askOk = (e) => !!e && K.tiedUnder(String(e.HOME), KR) && !('VIBESPACE_API' in e) && !('AGENT_BROWSER_CONFIG' in e) && e.AGENT_BROWSER_SOCKET_DIR === path.join(SOCK, 'a') && e.AGENT_BROWSER_NAMESPACE === 'ns-a' && e.AGENT_BROWSER_SESSION === 's-a' && e.PATH === '/stand-in/bin' && e.AGENT_BROWSER_JSON === '1';
    const ownHome = path.join(KR, 'own-home'); fs.mkdirSync(ownHome, { recursive: true });   // a caller's own home under the run (it exists, as a real one does)
    const askHere = askEnvOf(K, ASK_IN), askOwn = askEnvOf(K, { ...ASK_IN, HOME: ownHome });
    const pAsk = plant('ask-env', "  const askEnv = { ...driverEnv(base, { roots: rs, home: homeOwn ? null : path.join(rs[0], 'driver-ask-home'), ask: true }), AGENT_BROWSER_JSON: '1' };", "  const askEnv = { ...driverEnv(env, { roots: rs }), AGENT_BROWSER_JSON: '1' };");
    const askPlanted = askEnvOf(await import(pathToFileURL(pAsk).href), ASK_IN);
    ok(askOk(askHere) && askHere.HOME === path.join(KR, 'driver-ask-home') && askOk(askOwn) && askOwn.HOME === ownHome && !askOk(askPlanted),
      'r8939 (3): the end\'s ask runs with a HOME under the run\'s roots (the caller\'s when it is one), none of the runner\'s VIBESPACE_* names, of its AGENT_BROWSER_* names only the ask\'s own three; RED (a planted copy with the ask as it was: the runner\'s home and names)', { askHere, askOwn, askPlanted });
    ok(census(plantText('const rows = await Ff.daemon' + 'Rows();')).walks.length === 1 && census(plantText('const e = Ff.procEnv' + 'Of(pid, [\'HOME\']);')).env.length === 1,
      'RED (r8939 (4): a planted call of the product\'s listing of every driver, and of its environment reader on any pid) — each counted');
    // r8939 (4): EVERY IN-PROCESS KEEPER is handed the run's own table (daemonTable): its census reads the product's listing of every
    // driver's environment on the box otherwise. 16 of the 18 keepers in the box-row suites were handed none at 9848e7656
    const KEEPER_CALL = /\b(\w+)\.create\(/g;
    const tableless = (txts) => {
      const out = [];
      for (const [f, s] of Object.entries(txts)) for (const m of s.matchAll(KEEPER_CALL)) {
        const ls = s.lastIndexOf('\n', m.index) + 1, ln = s.slice(ls, m.index).trimStart();
        if (ln.startsWith('//') || ln.startsWith('*')) continue;
        const t = callText(s, m.index); if (!/\bliveKeys\s*:/.test(t)) continue;   // a browser keeper: the one maker that takes liveKeys
        if (!/\bdaemonTable\s*:/.test(t)) out.push(`${f}:${s.slice(0, m.index).split('\n').length} ${t.slice(0, 90)}`);
      }
      return out;
    };
    const keepersN = Object.values(rowTexts).reduce((x, s) => x + [...s.matchAll(KEEPER_CALL)].filter((m) => /\bliveKeys\s*:/.test(callText(s, m.index))).length, 0), noTable = tableless(rowTexts);
    ok(noTable.length === 0 && keepersN >= 18, `THE RUN's OWN TABLE (B-1279, 主开发 r8939 (4)): every in-process keeper of the ${ROWS.length} box-row suites (${keepersN}) is handed the run's own daemonTable`, noTable);
    ok(tableless(plantText("const k = K.create({ dataDir: D, liveKeys: () => live, install: false });")).length === 1 && tableless(plantText("const k = K.create({ daemonTable: heldTable(held), dataDir: D, liveKeys: () => live });")).length === 0,
      'RED (a planted keeper handed no table) — counted; one handed the run\'s own table is not');
    // r8939 (4): heldTable over the stand-in /proc of the run's own folder: a row for each held process still that identity, the named
    // environment entries of a held driver's own process only; a stranger's command line and environment never opened
    const tD = put(n(90), 9090), tC = put(n(91), 9091, { ppid: n(90) }), tS = put(n(92), 9092), tG = put(n(93), 9093);
    const fake = (id, argv, env) => { const d = path.join(FP, String(id.pid)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'cmdline'), argv.join('\0') + '\0'); if (env) fs.writeFileSync(path.join(d, 'environ'), env.join('\0') + '\0'); };
    fs.writeFileSync(path.join(FP, 'uptime'), '100000.00 1.00\n');
    fake(tD, ['/stand-in/agent-browser-linux-x64'], ['AGENT_BROWSER_SESSION=vs-held', 'AGENT_BROWSER_CONFIG=/stand-in/held.json', 'HOME=/stand-in/h']);
    fake(tC, ['/stand-in/chrome', '--user-data-dir=/stand-in/u']);
    fake(tS, ['/stand-in/agent-browser-linux-x64'], ['AGENT_BROWSER_SESSION=vs-stranger']);
    fake(tG, ['/stand-in/agent-browser-linux-x64'], ['AGENT_BROWSER_SESSION=vs-gone']);
    const hT = held(); hT.add(tD, 'driver daemon', 'the leg'); hT.add(tC, 'browser', 'the leg'); hT.add(tG, 'driver daemon', 'the leg'); T.get(tG.pid).start = '1';   // its number handed on
    const readsT = [], rowsT = await K.heldTable(hT, { proc: tab, procRoot: FP, read: (f) => { readsT.push(f); return fs.readFileSync(f, 'utf8'); } })();
    const rD = rowsT.find((r) => r.pid === tD.pid), rC = rowsT.find((r) => r.pid === tC.pid);
    const DENV = (/const DAEMON_ENV = (\[[^\]]*\]);/.exec(fs.readFileSync(path.join(REPO, 'src', 'browser-facts.js'), 'utf8')) || [])[1];
    ok(rowsT.length === 2 && !!rD && !!rC && rD.env && rD.env.AGENT_BROWSER_SESSION === 'vs-held' && rD.env.AGENT_BROWSER_CONFIG === '/stand-in/held.json' && !('HOME' in rD.env) && !rC.env && rC.ppid === n(90) && rD.starttime === 9090
      && !readsT.some((f) => f.includes(path.sep + String(tS.pid) + path.sep) || f.includes(path.sep + String(tG.pid) + path.sep + 'environ')) && DENV && JSON.stringify(JSON.parse(DENV.replace(/'/g, '"'))) === JSON.stringify(K.DAEMON_ENV_NAMES),
      'r8939 (4): heldTable — a row for each held process still that identity (its argv, parent, start); the keeper census\'s named entries of a held driver\'s own environment only; a stranger never opened, a number handed on never read; its names the product\'s DAEMON_ENV, both ways', { rowsT, readsT });
    // r8939 (7): THE END SAYS WHAT STOOD — every box-row suite that starts the driver or a browser ends what it holds by identity and judges
    // its end's verdict (a held set, the held end, the judged verdict line); environment-measure and passkey-chrome had none at 9848e7656.
    // Named apart, with its reason: test-browser-profiles, whose real driver is asked launch-free questions only (its ⑨ asserts that
    // nothing launched) and which starts no browser
    const ENDLESS = Object.freeze({ 'scripts/test-browser-profiles.mjs': 'launch-free asks only: its ⑨ asserts no daemon launched, and it starts no browser' });
    const unjudged = (txts) => Object.entries(txts).filter(([f, s]) => {
      if (ENDLESS[f]) return false;
      const c = codeOf(s);
      const startsAny = [...c.matchAll(START)].some((m) => isStart(m[1], callText(c, m.index), c));
      return startsAny && !(/\bcreateHeld\(/.test(c) && /\bendHeld\(/.test(c) && /\bverdictJudged\(|\bok\(\s*[\w.]*\bstanding\.length === 0/.test(c));
    }).map(([f]) => f);
    const noEnds = unjudged(rowTexts);
    ok(noEnds.length === 0 && Object.keys(ENDLESS).every((f) => ROWS.includes(f)), `THE END SAYS WHAT STOOD (B-1279, 主开发 r8939 (7)): every box-row suite that starts the driver or a browser ends by its held set and judges its verdict (${ROWS.length - Object.keys(ENDLESS).length} suites; named apart: ${Object.entries(ENDLESS).map(([f, w]) => `${f.split('/').pop()} — ${w}`).join('; ')})`, noEnds);
    ok(unjudged({ ...rowTexts, [LV]: rowTexts[LV].split('verdictJudged(').join('verdictSaid(') }).length === 1 && unjudged({ ...rowTexts, [LV]: rowTexts[LV].split('endHeld(').join('endNothing(') }).length === 1,
      'RED (a box-row suite whose verdict is only said, one that never ends what it holds) — each counted');
    // r8964 (A): THE RUNNER's OWN NAMES — every environment that reaches a hub, a browser, the driver or a probe in the sixteen box-row
    // suites is built with the runner's VIBESPACE_* names dropped: driverEnv's runnerNames:false, or the runner's environment filtered of
    // them where it is taken (the filter before the call). A name is followed through EVERY one of its definitions in its file. 44 starts
    // (live-fit, live, mediation-chrome) kept them at 3336de0d7
    const RAW_ENV = /process\.env(?!\s*\.\s*\w|\s*\[)/;
    const stripFiltered = (t) => { let out = t; for (const m of t.matchAll(/Object\.entries\(\s*process\.env\s*\)\.filter\(/g)) { const at = m.index + m[0].length - 'filter('.length, seg = callText(t, at); if (seg.includes("startsWith('VIBESPACE_')")) out = out.replace(t.slice(m.index, at + seg.length), 'FILTERED_ENV'); } return out; };
    const runnerFree = (s, e, seen = new Set()) => {
      if (!e) return true;
      if (/\brunnerNames\s*:\s*false/.test(e)) return true;
      const t = stripFiltered(e);
      if (RAW_ENV.test(t)) return false;
      const names = new Set([...[...t.matchAll(/\.\.\.\(?\s*([A-Za-z_]\w*)\b(?!\s*[.(])/g)].map((x) => x[1]), ...[...t.matchAll(/driverEnv\(\s*([A-Za-z_]\w*)\s*[,)]/g)].map((x) => x[1])]);
      const bare = /^\s*([A-Za-z_]\w*)\s*$/.exec(t); if (bare) names.add(bare[1]);
      const ar = /^\s*\(\)\s*=>\s*(\w+)\s*$/.exec(t); if (ar) names.add(ar[1]);
      for (const nm of names) {
        if (seen.has(nm) || nm === 'process') continue; seen.add(nm);
        for (const d of declsOf(s, nm)) if (!runnerFree(s, s.slice(d.index + d[0].length, d.index + d[0].length + 900).split('\n')[0], seen)) return false;
      }
      return true;
    };
    const runnerKept = (txts) => {
      const out = [];
      for (const [f, s] of Object.entries(txts)) for (const m of s.matchAll(START)) {
        const ls = s.lastIndexOf('\n', m.index) + 1, ln = s.slice(ls, m.index).trimStart();
        if (ln.startsWith('//') || ln.startsWith('*')) continue;
        const t = callText(s, m.index); if (!isStart(m[1], t, s)) continue;
        if (!runnerFree(s, envOf(t))) out.push(`${f}:${s.slice(0, m.index).split('\n').length} ${t.slice(0, 90)}`);
      }
      return out;
    };
    const kept = runnerKept(rowTexts);
    ok(kept.length === 0, `THE RUNNER's OWN NAMES (B-1279, 主开发 r8964 (A)): every environment that reaches a hub, a browser, the driver or a probe in the ${ROWS.length} box-row suites is built with the runner's VIBESPACE_* names dropped (runnerNames:false, or the filter where the runner's environment is taken)`, kept);
    ok(runnerKept(plantText(PL_EXEC_FILE_SYNC + "(REAL_AB, ['--version'], { env: driverEnv(process.env, { roots: [ROOT], home: path.join(ROOT, 'p') }) });")).length === 1
      && runnerKept(plantText("const pEnvK = driverEnv({ ...process.env, PATH: '/stand-in/bin' }, { roots: [ROOT] }); " + PL_SPAWN + "(CHROME, ['about:blank'], { env: { ...pEnvK, HOME: H } });")).length === 1
      && runnerKept(plantText(PL_EXEC_FILE_SYNC + "(REAL_AB, ['--version'], { env: driverEnv(process.env, { roots: [ROOT], home: path.join(ROOT, 'p'), runnerNames: false }) });")).length === 0
      && runnerKept(plantText("const pEnvF = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('VIBESPACE_'))), { roots: [ROOT] }); " + PL_SPAWN + "(CHROME, ['about:blank'], { env: { ...pEnvF, HOME: H } });")).length === 0,
      'RED (a planted probe on the runner\'s whole environment, a planted Chrome on a copy spread from it) — each counted; one with runnerNames:false, one filtered where taken, are not');
    // 主开发 r9004 (2) / r9008 (2): THE DRIVER's SOCKET ROOT — a lease's daemon asked through the helper's ask is handed the folder ABOVE
    // namespaces: a keeper record's socketDir is the session's run folder itself (the driver's own answer), and the driver adds
    // namespaces/<ns>/run under the folder it is handed, so the record's folder handed raw makes the ask look one level too deep
    // (active:false: it named no daemon). 4 such asks at be7423b44 (dialog-chrome's hold, human-ui, live-input, share)
    const RAW_ROOT = /AGENT_BROWSER_SOCKET_DIR\s*:\s*(?:[A-Za-z_$][\w$]*\.)*socketDir\b/;
    const rawRoots = (txts) => { const out = []; for (const [f, s] of Object.entries(txts)) for (const m of s.matchAll(/\baskDriverDaemon\(/g)) { const t = callText(s, m.index); if (RAW_ROOT.test(t)) out.push(`${f}:${s.slice(0, m.index).split('\n').length}`); } return out; };
    const rawR = rawRoots(rowTexts);
    ok(rawR.length === 0, `THE DRIVER's SOCKET ROOT (B-1279, 主开发 r9008 (2)): no lease ask through the helper in the ${ROWS.length} box-row suites hands the driver a keeper record's socket folder raw — each hands driverSocketRoot(…) (4 did at be7423b44)`, rawR);
    ok(rawRoots(plantText("askDriverDaemon(held, { bin: REAL_AB, env: { ...kenv, AGENT_BROWSER_SOCKET_DIR: rec.socketDir, AGENT_BROWSER_NAMESPACE: rec.ns } });")).length === 1
      && rawRoots(plantText("askDriverDaemon(held, { bin: REAL_AB, env: { ...kenv, AGENT_BROWSER_SOCKET_DIR: driverSocketRoot(rec.socketDir, rec.ns), AGENT_BROWSER_NAMESPACE: rec.ns } });")).length === 0,
      'RED (a planted ask handed the record\'s socket folder raw) — counted; one handed driverSocketRoot(…) is not');
    ok(K.driverSocketRoot('/r/x/agent-browser/namespaces/vs-bp-1/run', 'vs-bp-1') === '/r/x/agent-browser' && K.driverSocketRoot('/r/x/agent-browser/namespaces/vs-bp-1/run/', 'vs-bp-1') === '/r/x/agent-browser'
      && K.driverSocketRoot('/r/x/agent-browser', 'vs-bp-1') === '/r/x/agent-browser' && K.driverSocketRoot('/r/x/agent-browser/namespaces/vs-bp-2/run', 'vs-bp-1') === '/r/x/agent-browser/namespaces/vs-bp-2/run'
      && K.driverSocketRoot(null, 'vs-bp-1') === null && K.driverSocketRoot('/r/namespaces/vs-bp-1/run', '') === '/r/namespaces/vs-bp-1/run',
      'r9008 (2): driverSocketRoot — a record\'s run folder gives the folder above namespaces; a root, another namespace\'s run folder, and a folder with no namespace named, are handed as they are');
    // r8964 (C): driverEnv's home — given with no roots REFUSED; a relative one set resolved; one whose existing part is reached through a
    // link (KR/lnk is one) REFUSED before anything is made
    let noRootsHome = null; try { K.driverEnv({}, { home: path.join(KR, 'h-no-roots') }); } catch (e) { noRootsHome = e && e.code; }
    const relHome = path.relative(process.cwd(), path.join(KR, 'rel-home')), dRel = K.driverEnv({}, { roots: KR, home: relHome });
    let viaLink = null; try { K.driverEnv({}, { roots: KR, home: path.join(KR, 'lnk', 'via-link-home') }); } catch (e) { viaLink = e && e.code; }
    ok(noRootsHome === 'not-own-home' && !fs.existsSync(path.join(KR, 'h-no-roots')) && dRel.HOME === path.join(KR, 'rel-home') && viaLink === 'not-own-home' && !fs.existsSync(path.join(SOCK, 'via-link-home')),
      'r8964 (C): driverEnv\'s home — given with no roots REFUSED (nothing made); a relative one set resolved; one whose existing part is reached through a link REFUSED before anything is made', { noRootsHome, dRelHome: dRel.HOME, viaLink });
    // r8988: holdSocketDaemons onlyNew — a socket whose daemon the held set already holds, still that process, is not asked again (a suite
    // asks after every command); a daemon replaced on the same socket (another start) is asked and held. Over a stand-in socket under KR
    {
      const rdN = path.join(KR, 'sock-only-new', 'namespaces', 'vs-bp-0000a0c1', 'run'); fs.mkdirSync(rdN, { recursive: true }); fs.writeFileSync(path.join(rdN, 'vs-bk-0000a0c1.sock'), '');
      const dN = put(n(89), 8901); let asksN = 0;
      const askN = (b, a, x) => { if (x.env.AGENT_BROWSER_SESSION !== 'vs-bk-0000a0c1') return { status: 0, stdout: JSON.stringify({ data: { active: false } }) }; asksN++; return { status: 0, stdout: JSON.stringify({ data: { active: true, pid: dN.pid, socketDir: path.join(KR, 'sock-only-new') } }) }; };
      const hN = held(), oN = { bin: '/stand-in', roots: KR, ...q, run: askN, isSocket: () => true, onlyNew: true };
      K.holdSocketDaemons(hN, oN); const a1 = asksN, held1 = hN.ids.has(dN.pid);
      const r2 = K.holdSocketDaemons(hN, oN), a2 = asksN - a1;
      T.get(dN.pid).start = '8902';   // the daemon replaced: the same number, another start, on the same socket
      K.holdSocketDaemons(hN, oN); const a3 = asksN - a1 - a2;
      const askAll = asksN; K.holdSocketDaemons(held(), { ...oN, onlyNew: false }); K.holdSocketDaemons(hN, { ...oN, onlyNew: false }); const aAll = asksN - askAll;
      ok(held1 && a1 >= 1 && a2 === 0 && r2.skipped >= 1 && a3 >= 1 && hN.ids.get(dN.pid).starttime === '8902' && aAll >= 2,
        'r8988: holdSocketDaemons onlyNew — a socket whose daemon is held and still that process is not asked again; one replaced by another start on the same socket is asked and held; without onlyNew each call asks', { a1, a2, a3, aAll, skipped: r2.skipped });
    }
    // round wf_192948de-8d7 (line 3's should): A ROOT OF THE SAME NAME AND PID AN EARLIER RUN LEFT — its records name processes born before this
    // run. The daemon and its browser are LEFT and said, never held: nothing born before the run is judged, whatever folder names it
    const BB = path.join(KR, 'born-before'); fs.mkdirSync(BB, { recursive: true });
    const oldD = put(n(97), 10), oldB = put(n(98), 11);
    reg({ 'bp-0000a0b7': rec(oldD.pid, oldD.starttime, path.join(SOCK, 'a'), { [R.browser]: { pid: oldB.pid, starttime: oldB.starttime } }) }, BB);
    const hBB = held(); K.holdBrowserRecords(hBB, KR, [BB], q);
    const KBB = await import(pathToFileURL(plant('born', "      if (!bornIn(o.proc, id)) { held.leave(`its recorded process was born before this run", "      if (false) { held.leave(`its recorded process was born before this run")).href), hBBp = held(); KBB.holdBrowserRecords(hBBp, KR, [BB], q);
    ok(!hBB.ids.has(oldD.pid) && !hBB.ids.has(oldB.pid) && /born before this run/.test(whyOf(hBB, oldD.pid)) && hBBp.ids.has(oldD.pid),
      'round wf_192948de-8d7: a record naming a process born before this run (a root of the same name and pid an earlier run left) is LEFT and said, never held; RED (a planted copy without the check holds it)');
    // r8789: THE ROAD NAMED AT START — no words throws (red before any browser starts). r9727 (主开发, row 2783): THE VERDICT COUNTS WHAT
    // STANDS, WHOEVER WAS MEANT TO END IT — each daemon the end named and LEFT (its socket outside the run's roots) is looked at again at the
    // verdict's read (its number and its start): STILL STANDING ⇒ counted and red, also where the named road ran; GONE ⇒ said as ended, not
    // counted (r8789's road stays the end's law of who signals)
    let noRoad = null; try { K.nameRoad(held(), '  '); } catch (e) { noRoad = e && e.code; }
    const OUT = 'its socket folder "/stand-in/shared/bp-0000a0a9" is not under the root by its own path';
    const lStand = put(n(95), 107000), lGone = { pid: n(96), starttime: '107100' };   // lGone: no row of its number (gone)
    const hR = held(), RD = K.nameRoad(hR, 'the stand-in road'); hR.leave(OUT, { pid: lStand.pid, starttime: lStand.starttime });
    const vBefore = K.verdict(hR); RD.ran(); const vAfter = K.verdict(hR);
    const hG = held(); hG.leave(OUT, lGone); const vGone = K.verdict(hG);
    const jB = K.verdictJudged(vBefore), jA = K.verdictJudged(vAfter);
    ok(noRoad === 'no-road' && RD.runs === 1 && vBefore.left === 1 && vAfter.left === 1 && jB.pass === false && jA.pass === false && /STILL STANDING: 1 — \d+$/.test(vAfter.line) && /the product road named at start: the stand-in road \(run 1 time/.test(vAfter.line) && vGone.left === 0 && vGone.leftGone === 1 && /gone since: 1; STILL STANDING: 0$/.test(vGone.line),
      'r8789 / r9727: nameRoad — a road with no words throws; a daemon the end named and LEFT that STILL STANDS is counted and the verdict red, whether the named road ran or not; one GONE is said as ended and not counted', { b: vBefore.line, a: vAfter.line, g: vGone.line, jB, jA });
    // its two REDs: the lib as lined (no left count: «standing after its end: 0», a plain green over a daemon that stands) and a copy that counts
    // every left daemon, gone or not
    const KN = await import(pathToFileURL(plant('left-none', "  if (v.named > 0 || v.left > 0 || sh > 0) return { judged: true, pass: v.standing.length === 0 && !(v.left > 0) && sh === 0,", "  if (v.named > 0 || sh > 0) return { judged: true, pass: v.standing.length === 0 && sh === 0,", "  const leftWords = leftNow.length ? ", "  const leftWords = false ? ")).href);
    const hN = KN.createHeld(q); hN.leave(OUT, { pid: lStand.pid, starttime: lStand.starttime }); const vN = KN.verdict(hN), jN = KN.verdictJudged(vN);
    const KE = await import(pathToFileURL(plant('left-every', "  const leftStanding = leftNow.filter((x) => x.stands), leftGone", "  const leftStanding = leftNow.filter(() => true), leftGone")).href);
    const hEvery = KE.createHeld(q); hEvery.leave(OUT, lGone); const vE = KE.verdict(hEvery);
    ok(jN.pass === true && !/LEFT/.test(vN.line) && vE.left === 1, 'r9727 REDs: the lib as lined lets a daemon it left STAND under «standing after its end: 0», a plain green; a copy that counts every left daemon counts the GONE one too', { n: vN.line, jN, e: vE.line });
    // 主开发 r9806 (2) / r9809 (3) (B-1279): THE MACHINE's SHARED SHORT SOCKET FOLDER, JUDGED BY THE RUN's OWN PROFILE IDS. A start handed no
    // place of its own falls back to it — the product's own two roads, driven here against a STAND-IN for the machine's base: socket-dir's
    // decision with a home too long for the keeper's names (the driver road's short folder), and the attach road's per-config folder. The
    // run's entries there (its profile's folder, its namespace) are each a CROSS; the owner's beside them (a browser the owner starts while a
    // row runs) is never the run's; a start handed its own short runtime folder makes nothing there. Read by names; nothing removed or
    // signalled; the machine's own folder is read only for the REAL process table (a stand-in table reads the folder its leg hands in)
    const SDR = require(path.join(REPO, 'src/socket-dir.js')), BPR = require(path.join(REPO, 'src/browser-profiles.js'));
    const ATT = require(path.join(REPO, 'src/browser-attach.js')), ATLc = require(path.join(REPO, 'src/server/browser-attach-launch.js'));
    const UIDs = process.getuid(), SBs = scratch('ks') /* a SHORT base (18 signs at the most: an attach folder carries the VibeSpace's id, row B-3f56) */, SHD = path.join(SBs, `vs-ab-${UIDs}`), LONGH = path.join(KR, 'h'.repeat(60));
    fs.mkdirSync(SBs, { recursive: true, mode: 0o700 });
    const fell = SDR.decideSocketRoot({ names: BPR.KEEPER_SOCKET_NAMES, env: { HOME: LONGH }, base: SBs, uid: UIDs });   // the driver road: no place of its own
    const OWNA = 'bp-0000a0c1', OWNN = 'bp-0000a0c4', THEIRS = 'bp-0000a0c2', HUBA = 'haaaaaaaaaa';
    const attd = ATLc.ensureSocketDir(ATT.attachSocketDir({ base: SBs, uid: UIDs, profileId: OWNA, hub: HUBA }));   // the attach road: the run's config, by the name a start gives it (row B-3f56: the VibeSpace's own id behind the profile's)
    fs.mkdirSync(path.join(SHD, 'namespaces', `vs-${OWNN}`), { recursive: true, mode: 0o700 });   // the driver road's namespace of the run's profile
    fs.mkdirSync(path.join(SHD, THEIRS), { mode: 0o700 }); fs.mkdirSync(path.join(SHD, `${THEIRS}-hbbbbbbbbbb`), { mode: 0o700 });   // the OWNER's browser, started while the row runs, by the older name and by today's
    const shq = { ...q, shared: { dir: SHD, runBase: null } };
    const hSh = K.createHeld(shq); hSh.ownName(OWNA); hSh.ownName(OWNN); const vSh = K.verdict(hSh), jSh = K.verdictJudged(vSh);
    const hOk = K.createHeld(shq); hOk.ownName('bp-0000a0c3'); const vOk = K.verdict(hOk), jOk = K.verdictJudged(vOk);   // a run whose starts each had a place of its own
    const keptS = SDR.decideSocketRoot({ names: BPR.KEEPER_SOCKET_NAMES, env: { HOME: LONGH, XDG_RUNTIME_DIR: '/x' }, base: path.join(KR, 's2'), uid: UIDs });   // its own short runtime folder
    ok(fell.use === SHD && attd.ok === true && vSh.shared === 2 && jSh.pass === false && /MADE UNDER THE MACHINE's SHARED SHORT SOCKET FOLDER .*: 2 — bp-0000a0c1-haaaaaaaaaa, namespaces\/vs-bp-0000a0c4$/.test(vSh.line) && !vSh.line.includes(THEIRS)
      && vOk.shared === 0 && jOk.pass === true && !/shared short socket folder|SHARED SHORT SOCKET FOLDER/.test(vOk.line)   // nothing of the run's there: the line as it was
      && keptS.needed === false && !fs.existsSync(path.join(KR, 's2'))
      && K.createHeld(q).shared === null && K.createHeld({ say: () => {} }).shared !== null
      && K.sharedSocketDir(UIDs) === BPR.socketDirDecision({ names: BPR.KEEPER_SOCKET_NAMES, home: '/', uid: UIDs }).dir && K.sharedSocketDir(UIDs) === ATT.attachSocketDir({ uid: UIDs, profileId: OWNA }).parent,
      "主开发 r9806 / r9809 (B-1279): the machine's shared short socket folder, judged by the run's OWN profile ids — a start with no place of its own falls back to it (the driver road's short folder, the attach road's config folder): each entry of the run there is a CROSS, named; the owner's beside it never counted; a start handed its own short runtime folder makes nothing there; the folder's spelling is the product's (both roads)",
      { fell, attd, sh: vSh.line, ok: vOk.line, kept: keptS.needed });
    // its two REDs: a copy whose verdict never counts the shared folder (a plain green over the run's entry), and a copy that takes every
    // entry there for the run's (the owner's own browser read as the run's — judged by time or presence alone)
    const KSN = await import(pathToFileURL(plant('shared-none', "  if (v.named > 0 || v.left > 0 || sh > 0) return { judged: true, pass: v.standing.length === 0 && !(v.left > 0) && sh === 0,", "  if (v.named > 0 || v.left > 0) return { judged: true, pass: v.standing.length === 0 && !(v.left > 0),")).href);
    const hSN = KSN.createHeld(shq); hSN.ownName(OWNA); const jSN = KSN.verdictJudged(KSN.verdict(hSN));
    const KSA = await import(pathToFileURL(plant('shared-any', "mine = (n) => ids.has(n) || (n.startsWith('vs-') && ids.has(n.slice(3))) || ids.has(n.replace(/-h[a-z2-7]{10}$/, ''));", "mine = () => true;")).href);
    const hSA = KSA.createHeld(shq); const vSA = KSA.verdict(hSA);
    const KSO = await import(pathToFileURL(plant('shared-old-name', " || ids.has(n.replace(/-h[a-z2-7]{10}$/, ''));", ";")).href);   // row B-3f56: a copy that knows the attach road's folder by the older name alone
    const hSO = KSO.createHeld(shq); hSO.ownName(OWNA); hSO.ownName(OWNN); const vSO = KSO.verdict(hSO);
    ok(vSO.shared === 1 && !vSO.line.includes(HUBA), "row B-3f56 RED: a copy that knows the attach road's folder by the profile's id alone misses the run's own there, for a start names it with the VibeSpace's id behind it", { so: vSO.line });
    ok(jSN.pass === true && vSA.shared >= 2 && vSA.line.includes(THEIRS),
      "r9806 / r9809 REDs: a copy whose verdict never counts the shared folder passes over the run's entry (a plain green); a copy that takes every entry there for the run's counts the owner's own browser", { jSN, sa: vSA.line });
    // 主开发 r9818 (4) (B-1279): THE RUN's OWN SOCKET FOLDER — a socket of the run still standing under it at the end is a CROSS (named), and
    // the folder is removed ONLY by the run that made it, at its exit, and only when no socket stands under it (else LEFT and said)
    const RB = path.join(KR, 'rb'); fs.mkdirSync(RB, { recursive: true, mode: 0o700 });
    const lsn = (await import('node:net')).createServer(); await new Promise((r) => lsn.listen(path.join(RB, 'x.sock'), r));
    const hRB = K.createHeld({ ...q, shared: { dir: SHD, runBase: RB } }); const vRB = K.verdict(hRB), jRB = K.verdictJudged(vRB);
    await new Promise((r) => lsn.close(r));
    const hRB0 = K.createHeld({ ...q, shared: { dir: SHD, runBase: RB } }); const vRB0 = K.verdict(hRB0);
    const child = (listen) => spawnSync(process.execPath, ['--input-type=module', '-e', `import * as K from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts/lib/keeper-record-ends.mjs')).href)}; import net from 'node:net'; const d = K.runSocketBase(); console.log(d); ${listen ? "net.createServer().listen(d + '/held.sock', () => process.exit(0));" : 'process.exit(0);'}`], { encoding: 'utf8', timeout: 20000 });
    const c0 = child(false), d0 = String(c0.stdout || '').trim(), c1 = child(true), d1 = String(c1.stdout || '').trim();
    const left1 = !!d1 && fs.existsSync(d1);
    if (left1) fs.rmSync(d1, { recursive: true, force: true });   // the leg's own child's folder, left by the rule — removed by the leg that made it
    ok(vRB.runBaseSockets === 1 && jRB.pass === false && /A SOCKET FILE STANDS UNDER THE RUN's OWN SOCKET FOLDER .*: 1 — x\.sock$/.test(vRB.line) && vRB0.runBaseSockets === 0
      && /^\/tmp\/vs-sk-[A-Za-z0-9]{6}$/.test(d0) && !fs.existsSync(d0) && /^\/tmp\/vs-sk-[A-Za-z0-9]{6}$/.test(d1) && d0 !== d1 && left1 && /is LEFT — 1 socket file\(s\) of the run still stand under it/.test(String(c1.stderr || '')),
      "主开发 r9818 (4) (B-1279): the run's OWN socket folder — a socket still standing there at the end is a cross, named; the run that made the folder removes it at its exit when nothing stands under it, and LEAVES it, said, when a socket does; each run's folder a fresh random name",
      { rb: vRB.line, d0, d1, err1: String(c1.stderr || '').slice(0, 300) });
    // 主开发 r9983 (b): THE RUN's OWN SOCKET FOLDER IS A ROOT OF THE END — a daemon whose record puts its socket under it is HELD (ended by
    // identity), never left; RED: the same record read with no run folder (runBase: null) is LEFT, its socket «not under» the roots
    const RBO = fs.mkdtempSync(SOCKET_BASE_PREFIX), DRB = path.join(KR, 'rb-data'), SRB = path.join(RBO, 'namespaces', 'vs-bp-0000a0d1', 'run');
    fs.mkdirSync(DRB, { recursive: true }); fs.mkdirSync(SRB, { recursive: true, mode: 0o700 });
    const dRB = put(n(86), 108300);
    reg({ 'bp-0000a0d1': rec(dRB.pid, dRB.starttime, SRB) }, DRB);
    const hRBin = held(); K.holdBrowserRecords(hRBin, KR, [DRB], { ...q, runBase: RBO });
    const hRBout = held(); K.holdBrowserRecords(hRBout, KR, [DRB], { ...q, runBase: null });
    // gate fdfadf1d3: A ROOT LIST HANDED BACK (holdSocketDaemons hands runRoots' answer to askDriverDaemon, which reads it again) keeps the
    // run's own socket folder, judged by its own look; RED: a copy that judges every handed root as a scratch folder refuses it by name
    const rr1 = K.runRoots(KR, { ...q, runBase: RBO }); let rr2 = null; try { rr2 = K.runRoots(rr1, { ...q, runBase: RBO }); } catch (e) { rr2 = (e && e.code) || String(e); }
    const KHB = await import(pathToFileURL(plant('handback', "  const rs = all.filter((r) => r !== rbR);\n", "  const rs = all;\n")).href);
    let rrH = null; try { rrH = KHB.runRoots(rr1, { ...q, runBase: RBO }); } catch (e) { rrH = (e && e.code) || String(e); }
    fs.rmSync(RBO, { recursive: true, force: true });
    // 主开发 r10087: THE END SAYS WHAT IT FOUND — a record's socket folder under the run's root by its TEXT but not there is «gone … nothing
    // stands there to judge», and so is one under one of THIS run's own scratch folders by its name (a root the suite no longer hands); the
    // verdict still looks at each daemon again (standing ⇒ counted); «not under» only for a folder outside every root. RED: a copy whose
    // walk calls a missing part outside says «not under» for both
    const GONE_IN = path.join(KR, 'gone-sock', 'run'), GONE_SCR = path.join(path.dirname(KR), path.basename(KR).replace('keeper-tab', 'gone-scr'), 'run');
    const DGO = path.join(KR, 'go-data'); fs.mkdirSync(DGO, { recursive: true });
    const dGA = put(n(120), 112000), dGB = put(n(121), 112100);   // stand-in numbers no other leg takes
    reg({ 'bp-0000a0e1': rec(dGA.pid, dGA.starttime, GONE_IN), 'bp-0000a0e2': rec(dGB.pid, dGB.starttime, GONE_SCR) }, DGO);
    const hGO = held(); K.holdBrowserRecords(hGO, KR, [DGO], { ...q, runBase: null }); const vGO = K.verdict(hGO);
    const KGN = await import(pathToFileURL(plant('gone-outside', "return e && e.code === 'ENOENT' ? 'gone' : 'outside';", "return 'outside';")).href);
    const hGN = KGN.createHeld(q); KGN.holdBrowserRecords(hGN, KR, [DGO], { ...q, runBase: null });
    const goneW = /is gone — under the run's own folders by its text: nothing stands there to judge/;
    ok(!fs.existsSync(path.dirname(GONE_SCR)) && goneW.test(whyOf(hGO, dGA.pid)) && goneW.test(whyOf(hGO, dGB.pid)) && !/not under/.test(whyOf(hGO, dGA.pid) + whyOf(hGO, dGB.pid))
      && vGO.left === 2 && K.placeOf(os.tmpdir(), [KR], q) === 'outside' && /is not under/.test(whyOf(hGN, dGA.pid)) && /is not under/.test(whyOf(hGN, dGB.pid)),
      "主开发 r10087: the end says what it found — a socket folder under the run's root by its text, or under one of the run's own scratch folders by its name, that is not there is «gone: nothing stands there to judge» (its standing daemon still counted by the verdict), «not under» only outside every root; RED: a copy whose walk calls a missing part outside says «not under»",
      { a: whyOf(hGO, dGA.pid), b: whyOf(hGO, dGB.pid), left: vGO.left, red: whyOf(hGN, dGA.pid) });
    ok(hRBin.ids.has(dRB.pid) && !hRBout.ids.has(dRB.pid) && /is not under/.test(whyOf(hRBout, dRB.pid)),
      "主开发 r9983 (b): the run's OWN socket folder is a root of the end — a daemon whose record puts its socket there is held and ended by identity; RED: without it (runBase: null) the same record is LEFT",
      { in: [...hRBin.ids.keys()], out: whyOf(hRBout, dRB.pid) });
    ok(rr1.includes(RBO) && Array.isArray(rr2) && JSON.stringify(rr2) === JSON.stringify(rr1) && rrH === 'not-own-root',
      "gate fdfadf1d3 (r9983 (b)): a root list handed back keeps the run's own socket folder — judged by its own look, never as a scratch folder; RED: a copy that judges every handed root as a scratch folder refuses it (not-own-root)",
      { rr1, rr2, rrH });
    // 主开发 r9983 (c): THE FOLDER IS NEVER MADE DURING THE PROCESS's EXIT (a listener added inside the 'exit' emit is never called): a first
    // ask inside the exit gets nothing and nothing is left; RED: a copy without that guard makes it there and it is never removed
    const KREu = pathToFileURL(path.join(REPO, 'scripts/lib/keeper-record-ends.mjs')).href;
    const atExit = (url) => spawnSync(process.execPath, ['--input-type=module', '-e', `import * as K from ${JSON.stringify(url)}; process.on('exit', () => { console.log(JSON.stringify(K.runSocketBase())); });`], { encoding: 'utf8', timeout: 20000 });
    const xg0 = atExit(KREu), xg0d = String(xg0.stdout || '').trim();
    const KNX = pathToFileURL(plant('exit-make', "  if (runExiting || process._exiting === true) return null;   // r9983 (c)\n", "")).href;
    const xg1 = atExit(KNX); let xg1d = null; try { xg1d = JSON.parse(String(xg1.stdout || '').trim()); } catch { xg1d = null; }
    const xg1left = typeof xg1d === 'string' && xg1d.startsWith(SOCKET_BASE_PREFIX) && fs.existsSync(xg1d);
    if (typeof xg1d === 'string' && xg1d.startsWith(SOCKET_BASE_PREFIX)) fs.rmSync(xg1d, { recursive: true, force: true });   // the red child's folder, left by the red — removed by the leg that made it
    ok(xg0.status === 0 && xg0d === 'null' && xg1left,
      "主开发 r9983 (c): the run's own socket folder is never made during the process's exit — a first ask inside the exit gets nothing, nothing left; RED: a copy without the guard makes it there and it is never removed",
      { xg0d, xg1d, xg1left, err: String(xg0.stderr || xg1.stderr || '').slice(0, 300) });
    // 主开发 r10069 (1): A SUITE HANDED THE REAL DRIVER NEVER STARTS WITHOUT THE RUN's OWN SOCKET FOLDER — a copy whose folder's make fails:
    // with the driver named, socketPlaces and driverEnv REFUSE BY NAME (no-run-socket-folder) before anything starts, the end's own question
    // (ask) is not refused; with none named, the road it had (nothing handed). RED: the same copy without the refusal hands nothing with
    // the driver named — a start beside the machine's shared folder
    const NOMK = JSON.stringify(path.join(KR, 'no-such-folder', 'vs-sk-'));
    const KUM = await import(pathToFileURL(plant('unmakeable', '    const d = fs.mkdtempSync(SOCKET_BASE_PREFIX);', `    const d = fs.mkdtempSync(${NOMK});`)).href);
    const KUN = await import(pathToFileURL(plant('unmakeable-unrefused', '    const d = fs.mkdtempSync(SOCKET_BASE_PREFIX);', `    const d = fs.mkdtempSync(${NOMK});`, '  throw Object.assign(new Error(`keeper-record-ends: REFUSED (主开发 r10069)', '  return d; throw Object.assign(new Error(`keeper-record-ends: REFUSED (主开发 r10069)')).href);
    const refusedBy10069 = (fn) => { try { fn(); return null; } catch (e) { return (e && e.code) || String(e); } };
    const savedDrv = process.env[K.DRIVER_HANDED_ENV];
    process.env[K.DRIVER_HANDED_ENV] = '/stand-in/agent-browser';
    const uP = refusedBy10069(() => KUM.socketPlaces()), uE = refusedBy10069(() => KUM.driverEnv({}, { roots: [KR] })), uA = refusedBy10069(() => KUM.driverEnv({}, { roots: [KR], ask: true })), uRed = KUN.socketPlaces();
    delete process.env[K.DRIVER_HANDED_ENV];
    const nP = KUM.socketPlaces(), nE = KUM.driverEnv({}, { roots: [KR] });
    if (savedDrv === undefined) delete process.env[K.DRIVER_HANDED_ENV]; else process.env[K.DRIVER_HANDED_ENV] = savedDrv;
    ok(K.DRIVER_HANDED_ENV === DOOR_NAMES.env && uP === 'no-run-socket-folder' && uE === 'no-run-socket-folder' && uA === null && JSON.stringify(nP) === '{}' && !(K.SOCKET_BASE_ENV in nE) && JSON.stringify(uRed) === '{}',
      "主开发 r10069 (1): a suite handed the real driver (scratch.mjs's driver door) whose run folder cannot be made is REFUSED BY NAME at the keeper's places and the one scrub (no-run-socket-folder), nothing started; the end's own question is not refused; with no driver named the road it had; RED: a copy without the refusal hands nothing with the driver named",
      { uP, uE, uA, nP, nE: K.SOCKET_BASE_ENV in nE, uRed });
    // 主开发 r9818 (5) / r9983 (f): THE SOCKET BASE's DEBT ROWS IN THE TREE (scripts/fixtures/socket-base-debt.json) — every hub start outside
    // the one scrub and the shared starter, one row a file, read against the scrub debt table's hub column: a start with NO row, or above its
    // row, is red; a row above the scrub's count stands, printed, until lowered; the ratchet [rows, starts] only falls and ends at the rows
    const SBD = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/socket-base-debt.json'), 'utf8'));
    const SSD = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/start-scrub-debt.json'), 'utf8'));
    const hubCol = (ssd) => Object.fromEntries(Object.values(ssd.rows || {}).flatMap((blk) => Object.entries(blk)).filter(([, r]) => (r && r.hub) > 0).map(([f, r]) => [f, r.hub]));
    const sbdReds = (rows, col) => Object.entries(col).filter(([f, n]) => !(f in rows) || n > rows[f]).map(([f, n]) => `${f}: ${n} hub start(s) outside the scrub and the starter, its row ${f in rows ? rows[f] : 'NONE'}`);
    const sbdStanding = (rows, col) => Object.entries(rows).filter(([f, n]) => (col[f] || 0) < n).map(([f, n]) => `${f}: ${col[f] || 0} now, its row ${n} — lower it`);
    const sbdTot = (rows) => [Object.keys(rows).length, Object.values(rows).reduce((a, b) => a + b, 0)];
    const sbdFalls = (rat) => rat.every((e, i) => i === 0 || e.every((v, j) => v <= rat[i - 1][j]));
    const colS = hubCol(SSD), ratS = SBD.ratchet || [];
    const standS = sbdStanding(SBD.rows, colS); if (standS.length) console.log(`  · the socket base's debt rows standing above their counts (printed, lowered by their lane): ${standS.join('; ')}`);
    ok(sbdReds(SBD.rows, colS).length === 0 && JSON.stringify(ratS[ratS.length - 1]) === JSON.stringify(sbdTot(SBD.rows)) && sbdFalls(ratS) && Object.keys(SSD.rows || {}).length > 0 && JSON.stringify(hubCol({ rows: { 'a-lane': { 'stand-in/hub-file': { hub: 2, chrome: 1 }, 'stand-in/no-hub-file': { hub: 0, chrome: 1 } } } })) === '{"stand-in/hub-file":2}',   // 主开发 r12020 A3: the column may be EMPTY (the hub debt reached nought, record 3966); the reader is shown not blind on a planted hub row and a planted hub-less row
      `主开发 r9983 (f): the socket base's debt rows — ${sbdTot(SBD.rows)[1]} hub start(s) outside the scrub and the starter in ${sbdTot(SBD.rows)[0]} files, each a row of scripts/fixtures/socket-base-debt.json, none above its row; the ratchet only falls`,
      sbdReds(SBD.rows, colS));
    const fS = 'stand-in/hub-file', colR = { ...colS, [fS]: 2 }, rowsR = { ...SBD.rows, [fS]: 2 }, noRowS = { ...rowsR }; delete noRowS[fS];   // 主开发 r12020 A3: the reds on a PLANTED file, never the column's first live row (it may have none)
    ok(sbdReds(rowsR, colR).length === 0 && sbdReds(noRowS, colR).length === 1 && sbdReds({ ...rowsR, [fS]: colR[fS] - 1 }, colR).length === 1 && !sbdFalls([...ratS, ratS[ratS.length - 1].map((v) => v + 1)]),
      "r9983 (f) REDs: a hub start outside the scrub with no row is red; one above its row is red; a ratchet entry that rises is red");
    // r8789: THE CENSUS of the roads — every box suite names its road (words) BEFORE its first start of the driver, and marks it run
    const ROAD_CALL = /\bnameRoad\(\s*\w+\s*,\s*(?:'([^']+)'|"([^"]+)")/;
    const roadless = (txts) => Object.entries(txts).filter(([, s]) => { const m = ROAD_CALL.exec(s); if (!m || !/\bROAD\.ran\(\)/.test(s)) return true; const first = [...s.matchAll(START)].find((x) => isStart(x[1], callText(s, x.index), s)); return !!first && first.index < m.index; }).map(([f]) => f);
    const noRoads = roadless(texts);   // (a browser start is a start: the road is named before it too)
    ok(noRoads.length === 0, `THE ROAD NAMED AT START (B-1279, 主开发 r8789): every one of the ${BOX.length} box suites names the product road that ends its browsers before its first start of the driver, and marks it run`, noRoads);
    ok(roadless({ ...texts, [LV]: texts[LV].split('nameRoad(').join('nameRoadNot(') }).length === 1 && roadless({ ...texts, [LV]: texts[LV].split('ROAD.ran()').join('ROAD.never()') }).length === 1,
      'RED (a box suite that names no road, and one that never marks its road run) — each counted');
    const HS = fs.readFileSync(path.join(REPO, 'scripts', 'lib', 'keeper-record-ends.mjs'), 'utf8'), armAt = HS.indexOf('export function armSignalEnd'), armBody = armAt >= 0 ? HS.slice(armAt, HS.indexOf('\n}\n', armAt)) : '';
    ok(armBody.includes("for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP'])") && armBody.includes('signalRoad()') && armBody.includes('process.exit(exitCode)') && armBody.includes('if (ran) return; ran = true;'),
      'r8537: armSignalEnd — the three signals run the SAME end once, under the shared signal road, print its verdict and exit (read in its own body: a signal is no leg in-process)');
    // THE PINS, both ways: every name a reader reads is its own writer's — a field the writer drops or renames is red
    const KW = fs.readFileSync(path.join(REPO, 'src', 'server', 'browser-keeper.js'), 'utf8');
    const pinOf = (w) => {
      const lit = (w.match(/const rec = \{ profileId, ns, ([^}]*)\}/) || [])[1] || '';
      const keys = new Set([...lit.matchAll(/(\w+):/g)].map((m) => m[1]));
      return { file: w.includes(`const STORE_FILE = '${R.file}';`), key: w.includes(`reg.${R.key}[`), browser: w.includes(`rec.${R.browser} = b ? { pid: b.pid, starttime: b.starttime`), missing: [R.pid, R.start, R.socket].filter((f) => !keys.has(f) || !w.includes(`rec.${f} = `)).concat(keys.has(R.host) ? [] : [R.host]) };
    };
    const pin = pinOf(KW), planted = pinOf(KW.replace(/\bstarttime\b/g, 'startTime'));
    ok(pin.file && pin.key && pin.browser && pin.missing.length === 0, `the browser keeper's reader's names are its writer's — ${R.file}, reg.${R.key}[…], rec.${R.pid} / rec.${R.start} / rec.${R.socket} created and assigned, rec.${R.host} in the record it creates, rec.${R.browser} = { pid, starttime }`, pin);
    ok(planted.missing.includes(R.start) && !planted.browser, 'CONTROL: the browser keeper\'s writer with its start field renamed — RED (the reader would go silently blind)', planted);
    const DS = fs.readFileSync(path.join(REPO, 'src', 'desktop-serve.js'), 'utf8'), DA = fs.readFileSync(path.join(REPO, 'src', 'desktop-apps.js'), 'utf8');
    const dPin = (ds, da) => ds.includes(`const STORE_FILE = '${DR.file}';`) && ds.includes(`const LOG_DIR = '${DR.logDir}';`) && ds.includes(`!!j.${DR.key} &&`) && ds.includes(`rec.${DR.pids}[part] = child.pid; rec.${DR.starts}[part] = display.procStart(child.pid);`) && da.includes(`${DR.pids}: { x: null, app: null, server: null, wm: null }, ${DR.starts}: { x: null, app: null, server: null, wm: null }`) && da.includes(`${DR.host}: typeof hostId === 'string' && hostId ? hostId : '${DR.local}'`);
    ok(dPin(DS, DA) && !dPin(DS.replace(/rec\.starts\[part\]/g, 'rec.births[part]'), DA), 'the desktop keeper\'s reader\'s names are its writer\'s (src/desktop-serve.js: its store, its per-app folder, its apps map, each part\'s pid and start assigned; src/desktop-apps.js: pids / starts / hostId in the record it creates) — CONTROL: its starts renamed in the writer is RED');
    const VN = fs.readFileSync(path.join(REPO, 'src', 'vnc.js'), 'utf8');
    const vPin = (v) => v.includes(`const STATE_FILE = '${VR.file}';`) && v.includes(`JSON.stringify({ ${VR.display}: rec.display, ${VR.port}: rec.port, ${VR.pid}: rec.pid, ${VR.start}: rec.start`);
    ok(vPin(VN) && !vPin(VN.replace('start: rec.start', 'born: rec.start')), 'the VNC keeper\'s reader\'s names are its writer\'s (src/vnc.js: its state file and the display, port, pid and start it writes) — CONTROL: its start renamed in the writer is RED');
    const PW = fs.readFileSync(path.join(REPO, 'data', 'bin', 'pty-wrapper.js'), 'utf8'), CW = fs.readFileSync(path.join(REPO, 'data', 'bin', 'chat-wrapper.js'), 'utf8'), SV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    const mPin = (w) => [`{ ${MR.pid}: process.pid`, `meta.${MR.start} = `, `meta.${MR.child} = `, `meta.${MR.childStart} = `, `meta.${MR.boot} = `].every((x) => w.includes(x));
    ok(mPin(PW) && mPin(CW) && SV.includes(`'${MR.dir}');`) && !mPin(CW.replace(/meta\.childStart = /g, 'meta.childBirth = ')), 'a conversation\'s meta reader\'s names are its writers\' (data/bin/pty-wrapper.js and chat-wrapper.js: the wrapper\'s pid and start token, its child\'s, its boot; server.js: the meta folder) — CONTROL: the child\'s start renamed in a writer is RED');
  } finally {
    try { fs.rmSync(lnkRoot, { force: true }); } catch { }
  }
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
