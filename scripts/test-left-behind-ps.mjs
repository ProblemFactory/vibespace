#!/usr/bin/env node
// test-left-behind-ps — B-69a7 part (c) (lane bl-loop-a; 主开发 r5768 / r5773 / r5783): WHAT A STOPPED TURN LEFT RUNNING, READ ON
// macOS AND WINDOWS (src/left-behind.js — its block «MACOS AND WINDOWS»), over the shapes the hosted twin MEASURED on macos-15 and
// windows-2022 (run 46140196223: scripts/fixtures/left-behind/hosted-b69a7c.json — no machine name, user name, path or
// environment text). FAST, in-process: a stand-in /bin/ps and powershell answer the reader as the machines did; the END on this
// machine's own /bin/ps over real children (procps prints the same lstart).
//   ① the macOS listing (psTable)   ② THE MARK off ps -E — the tail past the plain line, the exact token (RED: the whole line read)
//   ③ the read (leftBehind, darwin): left / kept / jobs / held / others / unreadable / the turn's window / the record's proof /
//      a cut read; ps asked with its own few env names, another user's environment never asked
//   ④ THE MUST (r5773): an environment is read for ONE token and NEVER KEPT — nothing of it in the answer, a log or a stream
//      (RED: a log line of it in a copy)   ⑤ the press's re-check (stillLeft, darwin)
//   ⑥ the END by pid (endPs): a recycled start is never signalled (RED: the start's check cut), the same start ends
//   ⑦ endListed on macOS ends by endPs (proc-identity's endTree there would not)   ⑧ the device op's shape
//   ⑨ WINDOWS, the chain only: kept by parents LISTED and CREATED BEFORE their child (RED: a recycled parent pid, created later,
//      tied in a copy), the rest «could not be read», no door; its bound from the measured cold read
// Every wait is a count of looks; no clock is read.
// Run: node scripts/test-left-behind-ps.mjs
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const LB = require(path.join(REPO, 'src/left-behind.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/left-behind.js'), 'utf8');
const MUT = mutantCopies('left-behind-ps', REPO);
const PK = 'process.' + 'kill(';   // r6260 (2): the product's signal lines quoted for a red control are no signals of this suite — built by pieces, the kill law's census reads none
const ROOT = scratch('left-behind-ps');
fs.mkdirSync(ROOT, { recursive: true });
const FX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/left-behind/hosted-b69a7c.json'), 'utf8'));
const of = (list, what) => list.filter((x) => x.what === what);
const MARK = 'CLAUDE_WEBUI_SESSION_ID=lbps-conversation-1', OTHER = 'CLAUDE_WEBUI_SESSION_ID=lbps-another-2';
const PLANT = 'lbps-planted-environment-value-7f3a';   // in every stand-in environment: it must never come out
const ME = typeof process.getuid === 'function' ? process.getuid() : 501;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fact, looks = 150) { for (let n = 0; n < looks; n++) { if (fact()) return true; await sleep(20); } return !!fact(); }
// 主开发 r6260 (1): A STAND-IN PROCESS NUMBER NO REAL PROCESS CAN HAVE. The product never names the presser's own process or its
// parent (endListed's guard; the read's `parent`; the op's keep holds this process), so a stand-in row that IS this suite's own pid
// or its parent is skipped there: on a fresh hosted runner the suite's parent had a number of the fixed 3000–3029 and the follow's
// leg (2) ended 29 of 30. Every stand-in number is handed out HERE, above Linux's PID_MAX_LIMIT (2^22: /proc/sys/kernel/pid_max
// can never be set higher; macOS stops at 99998); the measured rows move by the same offset, their shapes kept (① parses the
// measured numbers as measured: a parse, no guard). The premise is witnessed (every number handed out, read against pid_max now,
// this process and its parent) and is red by its own name when it is not met.
const ABOVE = 2 ** 22, HANDED = new Set();
const SP = (n) => { const p = ABOVE + Number(n); HANDED.add(p); return p; };
const PID_MAX = (() => { try { const v = Number(fs.readFileSync('/proc/sys/kernel/pid_max', 'utf8')); return Number.isInteger(v) && v > 0 ? v : null; } catch { return null; } })();
const clashes = (list) => list.filter((x) => x === process.pid || x === process.ppid || (PID_MAX !== null && x <= PID_MAX));

// ── a stand-in macOS: its processes answer the reader's /bin/ps calls in the shapes measured; every call recorded ──
const env = (...words) => ['HOME=/stand/in/home', `VS_STAND_IN=${PLANT}`, ...words];
function macWorld(procs, { listing = 'ok' } = {}) {
  const asks = [], outs = [];
  const by = new Map(procs.map((p) => [p.pid, p]));
  const run = async (file, args, opts = {}) => {
    asks.push({ file, args: [...args], env: opts.env });
    if (file !== '/bin/ps') return { ok: false, out: '', why: 'failed' };
    if (args.includes('-A')) {
      if (listing !== 'ok') return { ok: false, out: '', why: listing };
      return { ok: true, out: procs.map((p) => `${String(p.pid).padStart(5)} ${String(p.ppid).padStart(5)} ${String(p.uid).padStart(5)} ${p.lstart} ${p.state} ${p.path}`).join('\n') + '\n', why: null };
    }
    const here = String(args[args.indexOf('-p') + 1] || '').split(',').map(Number).map((x) => by.get(x)).filter(Boolean);
    if (args.includes('lstart=')) {   // the C locale's words, or this process's own (a record's birth read again in its writer's locale)
      const words = (p) => (opts.env && opts.env.LC_ALL === 'C' ? p.lstart : p.lstartLocal || p.lstart);
      return { ok: true, out: here.map((p) => `${String(p.pid).padStart(5)} ${words(p)}${args.includes('state=') ? ' ' + p.state : ''}`).join('\n') + '\n', why: null };
    }
    const withE = args.includes('-E');
    const out = here.map((p) => `${String(p.pid).padStart(5)} ${[p.path, ...(p.argv || [])].join(' ')}${withE && p.env ? ' ' + p.env.join(' ') : ''}`).join('\n') + '\n';
    if (withE) outs.push(out);
    return { ok: true, out, why: null };
  };
  return { run, asks, outs, eAsked: () => asks.filter((a) => a.args.includes('-E')).flatMap((a) => String(a.args[a.args.indexOf('-p') + 1]).split(',').map(Number)) };
}
// THE MEASURED macOS SCENE (FX.mac rows: the probe, the orphan B, the children C D and the platform binary E) — the probe stands
// for the conversation's CLI here; around it the roads the rules name
const macRows = of(FX.mac, 'row');   // as measured: ① parses these numbers
const standIn = (r) => ({ ...r, pid: SP(r.pid), ppid: r.ppid > 1 ? SP(r.ppid) : r.ppid });   // the scenes: the same rows above the kernel's largest
const R = Object.fromEntries(macRows.map((r) => [r.who, standIn(r)]));
const winStandIn = (r) => ({ ...r, pid: r.pid > 4 ? SP(r.pid) : r.pid, ppid: r.ppid > 4 ? SP(r.ppid) : r.ppid });   // Windows' 0 and 4 are the system's own
const T = Date.parse(R.probe.lstart);   // the measured second the scene started (parsed in this process's zone, as the reader does)
const OLD = 'Sat Nov 28 11:00:00 2026';   // started before the turn
const proc = (r, extra) => ({ pid: r.pid, ppid: r.ppid, uid: r.uidIsMine ? ME : 0, lstart: r.lstart, state: r.state, path: `/stand/in/bin/${r.name}`, argv: ['scene.cjs'], ...extra });
function macScene(over = {}) {
  return [
    { pid: 1, ppid: 0, uid: 0, lstart: OLD, state: 'Ss', path: '/sbin/launchd', argv: [], env: null },
    { pid: R.probe.ppid, ppid: 1, uid: ME, lstart: OLD, state: 'S', path: '/bin/zsh', argv: [], env: env() },
    proc(R.probe, { env: env(MARK), ...(over.probe || {}) }),
    proc(R.B, { env: env(MARK) }), proc(R.C, { env: env(MARK) }), proc(R.D, { env: env() }), proc(R.E, { env: env(MARK) }),
    { pid: SP(2001), ppid: 1, uid: ME, lstart: R.B.lstart, state: 'S', path: '/stand/in/bin/grep', argv: [MARK], env: env() },   // an argument spells the mark
    { pid: SP(2002), ppid: 1, uid: 0, lstart: R.B.lstart, state: 'S', path: '/stand/in/bin/node', argv: [], env: env(MARK) },     // another user's
    { pid: SP(2003), ppid: 1, uid: ME, lstart: R.B.lstart, state: 'S', path: '/stand/in/bin/node', argv: [], env: null },         // its environment not shown
    { pid: SP(2004), ppid: 1, uid: ME, lstart: R.B.lstart, state: 'S', path: '/stand/in/bin/node', argv: [], env: env(MARK, 'VIBESPACE_JOB_ID=j1') },
    { pid: SP(2005), ppid: 1, uid: ME, lstart: OLD, state: 'S', path: '/stand/in/bin/agentd', argv: [], env: env() },             // a keep root
    { pid: SP(2006), ppid: SP(2005), uid: ME, lstart: R.B.lstart, state: 'S', path: '/stand/in/bin/node', argv: [], env: env(MARK) },  // held under it
    { pid: SP(2007), ppid: 1, uid: ME, lstart: OLD, state: 'S', path: '/stand/in/bin/node', argv: [], env: env(MARK) },           // older than the turn
    { pid: SP(2008), ppid: 1, uid: ME, lstart: R.B.lstart, state: 'S', path: '/stand/in/bin/node', argv: [], env: env(OTHER) },   // another conversation's
    ...(over.more || []),
  ];
}
const NOW = T + 5000, AGE = 4000;   // the turn began a second before the scene (the reader's one second of slack covers it)
const readMac = (world, extra = {}) => LB.leftBehind({ mark: MARK, ageMs: AGE, now: NOW, keep: [SP(2005)], recordPids: [R.probe.pid], platform: 'darwin', run: world.run, parent: -1, ...extra });
const pids = (l) => l.map((x) => x.pid).sort((a, b) => a - b);

console.log('① THE macOS LISTING (psTable) — the measured rows, in /bin/ps\'s own form');
{
  const lines = macRows.map((r) => `${String(r.pid).padStart(5)} ${String(r.ppid).padStart(5)} ${String(r.uidIsMine ? ME : 0).padStart(5)} ${r.lstart} ${r.state} /stand/in/my path/${r.name}`);
  const { table, bad } = LB.psTable(lines.join('\n') + '\nnot a row of ps\n');
  const b = table.get(macRows.find((r) => r.who === 'B').pid);   // the measured number (a parse: no guard reads it)
  ok(table.size === macRows.length && bad === 1 && macRows.every((r) => table.get(r.pid) && table.get(r.pid).ppid === r.ppid && table.get(r.pid).comm === r.name && table.get(r.pid).lstart === r.lstart && table.get(r.pid).start === Math.floor(Date.parse(r.lstart) / 1000)),
    `the ${macRows.length} measured rows parse (pid, ppid, lstart to the second, the program's BASE name even under a folder with a space), a line that is no row counted (${bad})`, { size: table.size, bad });
  ok(!!b && b.ppid === 1 && b.state === 'S<s' && of(FX.mac, 'orphan')[0].bPpidIsOne === true, 'the measured orphan: its parent is 1 (launchd), as the twin read it', b);
  ok(of(FX.mac, 'listing')[0].rowsParsed === of(FX.mac, 'listing')[0].rowsRead && of(FX.mac, 'man-ps')[0].E.includes('Display the environment as well'), 'the twin: every listed row of the Mac parsed with this form (422 of 422), and its own man page words -E as quoted', of(FX.mac, 'listing')[0]);
}

console.log('② THE MARK off ps -E — the tail past the plain line, the exact token; nothing else of it');
{
  const plain = ['  10 /bin/node a.js', '  11 /bin/node b.js', `  12 /bin/grep ${MARK}`, '  13 /bin/node c.js', '  14 /bin/node d.js'].join('\n');
  const withE = [`  10 /bin/node a.js HOME=/h ${MARK} X=1`, '  11 /bin/node b.js HOME=/h X=1', `  12 /bin/grep ${MARK} HOME=/h`, '  13 /bin/node c.js', `  14 /bin/node d.js ${MARK} VIBESPACE_JOB_ID=j9`].join('\n');
  const m = LB.psMarks(plain, withE, MARK);
  ok(m.get(10).mark === true && m.get(11).mark === false && m.get(12).mark === false && m.get(13) === null && m.get(14).mark === true && m.get(14).job === true && !m.has(15),
    'marked ⇒ found; unmarked ⇒ not; an ARGUMENT that spells the mark ⇒ not a mark (the tail only); no tail (not shown) ⇒ null; a job key ⇒ job; a pid on neither ⇒ absent', Object.fromEntries(m));
  const marks = of(FX.mac, 'mark');
  ok(marks.length === 4 && marks.every((x) => x.tailAfterPlain === true && x.shown === true) && marks.filter((x) => x.found).map((x) => x.who).join() === 'B,C,E' && of(FX.mac, 'mark-argv')[0].plainHoldsToken === false,
    'the twin on the Mac: every -E line began with its plain line, each environment SHOWN (our node and the platform binary alike), the mark found in B, C, E and not D, never in an argument', marks);
  const cut = MUT.load('src/left-behind.js', anchored(SRC, "for (const word of w.slice(p.length).split(' '))", "for (const word of w.split(' '))", 'the whole -E line read'), 'whole-line');
  const mc = cut.psMarks(plain, withE, MARK);
  ok(mc.get(12) && mc.get(12).mark === true, 'RED (the whole -E line read, in a copy): the argument that spells the mark is taken as one', { 12: mc.get(12) });
}

console.log('③ THE READ on macOS (leftBehind, darwin) — the measured scene and the roads around it');
{
  const w = macWorld(macScene());
  const r = await readMac(w);
  ok(pids(r.left).join() === String(R.B.pid) && pids(r.kept).join() === [R.C.pid, R.E.pid].join() && pids(r.jobs).join() === String(SP(2004)) && !r.unread,
    `left = the marked orphan only (${R.B.pid}); kept = what runs under the CLI (${R.C.pid}, ${R.E.pid} — the platform binary too); a job's mark ⇒ jobs; the unmarked, an argument spelling the mark, an older marked process and another conversation's ⇒ nothing`, { left: r.left, kept: r.kept, jobs: r.jobs, unread: r.unread });
  ok(r.scan.held === 1 && r.scan.others === 1 && r.scan.unreadable === 1 && r.scan.total === macScene().length && !r.scan.cut, 'held under a keep root 1, another user\'s 1, an environment not shown 1 (counted and said, never named)', r.scan);
  ok(!w.eAsked().includes(SP(2002)) && !w.eAsked().includes(1) && w.eAsked().includes(R.B.pid), 'ps -E asked only of THIS user\'s processes (never another user\'s, never launchd)', { asked: [...new Set(w.eAsked())].sort((a, b) => a - b) });
  ok(w.asks.every((a) => Object.keys(a.env || {}).every((k) => ['LC_ALL', 'LANG', 'TZ'].includes(k)) && a.env.LC_ALL === 'C'), 'every ps run with its own few names (the C locale, the zone) — never this process\'s whole environment', w.asks.map((a) => Object.keys(a.env || {})));
  ok(r.left.every((x) => JSON.stringify(Object.keys(x)) === JSON.stringify(['pid', 'comm', 'start', 'startedAt'])) && r.left[0].comm === 'node' && r.left[0].start === Math.floor(T / 1000) && r.left[0].startedAt === T,
    'a row is pid, the program\'s base name, its start (epoch seconds: lstart\'s own grain) and its start in ms — nothing else', r.left[0]);
  const un = await readMac(macWorld(macScene({ probe: { env: env() } })));
  ok(un.unread === 'own-unknown' && !un.left.length && !un.kept.length, 'the recorded CLI not carrying the mark ⇒ the chain is not known: «could not be read», nothing named', un);
  const recFile = (birth) => { const f = path.join(ROOT, `rec-${birth.length}-${birth.slice(-2).replace(/\W/g, '')}.json`); fs.writeFileSync(f, JSON.stringify({ childPid: R.probe.pid, childStart: birth })); return f; };
  const wrong = await readMac(macWorld(macScene()), { recordPids: [], records: [recFile('pSat Nov 28 11:30:44 2026')] });
  const right = await readMac(macWorld(macScene()), { recordPids: [], records: [recFile(`p${R.probe.lstart.replace(' 2', '  2')}`)] });
  ok(wrong.unread === 'own-unknown' && !right.unread && pids(right.left).join() === String(R.B.pid), 'a record proves the chain only of its recorded birth (\'p\' + lstart): another second ⇒ own-unknown; its own (spaces folded) ⇒ read', { wrong: wrong.unread, right: pids(right.left) });
  // B-0bd4 U1 (L-mac): a 'u' birth was read in the C locale and UTC — read again the SAME way, whatever this process's locale and zone
  const uWrong = await readMac(macWorld(macScene()), { recordPids: [], records: [recFile('uSat Nov 28 11:30:44 2026')] });
  const uRight = await readMac(macWorld(macScene()), { recordPids: [], records: [recFile(`u${R.probe.lstart}`)] });
  ok(uWrong.unread === 'own-unknown' && !uRight.unread && pids(uRight.left).join() === String(R.B.pid), 'a \'u\' birth (the C locale, UTC) proves the chain read the same way: another second ⇒ own-unknown; its own ⇒ read', { wrong: uWrong.unread, right: pids(uRight.left) });
  const cut = await readMac(macWorld(macScene(), { listing: 'timeout' }));
  const none = await readMac(macWorld(macScene(), { listing: 'failed' }));
  ok(cut.scan.cut === true && !cut.left.length && !cut.unread && none.unread === 'no-proc' && !none.left.length, 'a listing past its bound ⇒ cut (said), nothing named; no ps ⇒ «could not be read»', { cut: cut.scan, none: none.unread });
}

console.log('④ THE MUST (r5773): AN ENVIRONMENT IS READ FOR ONE TOKEN AND NEVER KEPT — nothing of it in the answer, a log or a stream');
{
  const leakOf = async (mod) => {
    const w = macWorld(macScene());
    const heard = [], keepO = { log: console.log, error: console.error, warn: console.warn, info: console.info, out: process.stdout.write, err: process.stderr.write };
    const hear = (...a) => { heard.push(a.map(String).join(' ')); };
    console.log = hear; console.error = hear; console.warn = hear; console.info = hear;
    process.stdout.write = (c, ...rest) => { heard.push(String(c)); return true; }; process.stderr.write = (c, ...rest) => { heard.push(String(c)); return true; };
    let r;
    try { r = await mod.leftBehind({ mark: MARK, ageMs: AGE, now: NOW, keep: [SP(2005)], recordPids: [R.probe.pid], platform: 'darwin', run: w.run, parent: -1 }); }
    finally { Object.assign(console, { log: keepO.log, error: keepO.error, warn: keepO.warn, info: keepO.info }); process.stdout.write = keepO.out; process.stderr.write = keepO.err; }
    const said = JSON.stringify(r) + '\n' + heard.join('\n');
    return { planted: w.outs.filter((o) => o.includes(PLANT)).length, leaked: said.includes(PLANT) || said.includes('HOME=/stand/in') || said.includes('VS_STAND_IN'), r };
  };
  const g = await leakOf(LB);
  ok(g.planted >= 1 && !g.leaked && g.r.left.length === 1, `the environments the stand-in showed (${g.planted} ps -E answers, each holding a planted value) left NOTHING in the answer, a log line or a stream — only the mark's yes / no`, { planted: g.planted, leaked: g.leaked });
  const leaky = MUT.load('src/left-behind.js', anchored(SRC, '    let isMark = false, isJob = false;\n', "    let isMark = false, isJob = false;\n    console.log('[left-behind] the environment of', pid, w.slice(p.length));   // RED: a line of an environment reaches a log\n", 'an environment logged'), 'env-logged');
  const b = await leakOf(leaky);
  const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };
  redIf(b.planted >= 1, `planted answers ${b.planted}`, b.leaked === true, 'RED (a copy that logs the environment it read): the planted value is heard — the leg sees a leak', { planted: b.planted, leaked: b.leaked });
}

console.log('⑤ THE PRESS\'s RE-CHECK on macOS (stillLeft, darwin)');
{
  const w = macWorld(macScene());
  const st = (row, extra = {}) => LB.stillLeft(row, MARK, { keep: [SP(2005)], platform: 'darwin', run: w.run, ...extra });
  const B0 = Math.floor(T / 1000);
  const same = await st({ pid: R.B.pid, start: B0 });
  ok(same && same.pid === R.B.pid && same.starttime === B0 && same.comm === 'node', 'the same pid, its same start, still marked ⇒ proven { pid, starttime, comm }', same);
  const rec = await st({ pid: R.B.pid, start: B0 - 7 }), unm = await st({ pid: R.D.pid, start: B0 }), job = await st({ pid: SP(2004), start: B0 }), held = await st({ pid: SP(2006), start: B0 }), hid = await st({ pid: SP(2003), start: B0 });
  const out = await LB.stillLeft({ pid: R.B.pid, start: B0 }, MARK, { platform: 'darwin', run: macWorld(macScene(), { listing: 'timeout' }).run });
  ok(rec === 'gone' && unm === 'gone' && job === 'held' && held === 'held' && hid === 'unread' && out === 'unread', 'another start (a recycled pid) ⇒ gone; no mark now ⇒ gone; a job\'s ⇒ held; under a keep root ⇒ held; its environment not shown ⇒ unread; no listing in time ⇒ unread', { rec, unm, job, held, hid, out });
}

console.log('⑥ THE END by pid on macOS (endPs) — over REAL children, this machine\'s own /bin/ps');
const WAIT = path.join(ROOT, 'wait.cjs');
fs.writeFileSync(WAIT, "setTimeout(() => process.exit(0), 60000);\n");
const kids = [];
const child = () => { const c = cp.spawn(process.execPath, [WAIT], { stdio: 'ignore' }); kids.push(c); c.ended = null; c.on('exit', (code, sig) => { c.ended = { code, sig }; }); return c; };
const psEnvHere = () => { const e = { LC_ALL: 'C', LANG: 'C' }; if (process.env.TZ) e.TZ = process.env.TZ; return e; };
const startOf = (pid) => { const t = LB.psTable(cp.execFileSync('/bin/ps', LB.PS_LIST, { env: psEnvHere(), encoding: 'utf8' })).table.get(pid); return t ? t.start : null; };
{
  const a = child(), b = child();
  const sa = startOf(a.pid), sb = startOf(b.pid);
  const stale = await LB.endPs([{ pid: b.pid, starttime: sb - 7, comm: 'node' }], { graceMs: 500, pollMs: 20 });
  await sleep(100);
  ok(Number.isInteger(sb) && stale.stale === 1 && !stale.ended.length && b.ended === null, 'a member whose start is not its pid\'s now (a recycled pid) is NEVER signalled — the process with that pid runs on', { stale, alive: b.ended === null });
  const r = await LB.endPs([{ pid: a.pid, starttime: sa, comm: 'node' }], { graceMs: 2000, pollMs: 20 });
  const gone = await until(() => a.ended !== null);
  ok(Number.isInteger(sa) && r.ended.join() === 'node' && !r.left.length && gone && a.ended.sig === 'SIGTERM', 'the same start ⇒ SIGTERM to that pid alone, and it is gone', { r, ended: a.ended });
  const blind = MUT.load('src/left-behind.js', anchored(SRC, 'for (const m of list) { if (!same(first, m)) { stale++; continue; }', 'for (const m of list) { if (false) { stale++; continue; }', 'the start\'s check cut'), 'start-cut');
  const rb = await blind.endPs([{ pid: b.pid, starttime: sb - 7, comm: 'node' }], { graceMs: 2000, pollMs: 20 });
  const hit = await until(() => b.ended !== null);
  ok(hit && rb.ended.join() === 'node', 'RED (the start\'s check cut, in a copy): the recycled-start member is signalled — the leg above sees it', { rb, ended: b.ended });
}

console.log('⑦ endListed ON macOS ENDS BY endPs (proc-identity\'s endTree reads /proc ticks: it would never prove an lstart)');
{
  const c = child(), d = child();
  const sc = startOf(c.pid), sd = startOf(d.pid);
  const still = async (row) => ({ pid: Number(row.pid), starttime: Number(row.start), comm: 'node' });
  const mac = await LB.endListed({ rows: [{ pid: c.pid, start: sc }], mark: MARK, still, platform: 'darwin', graceMs: 2000 });
  const goneC = await until(() => c.ended !== null);
  const lin = await LB.endListed({ rows: [{ pid: d.pid, start: sd }], mark: MARK, still, platform: 'linux', graceMs: 300 });
  await sleep(100);
  ok(goneC && mac.ended.join() === 'node' && !lin.ended.length && d.ended === null, 'on darwin the press ends the proven row by endPs; the same row on Linux\'s road is not signalled (its identity is ticks) — the dispatch decides', { mac, lin, dAlive: d.ended === null });
}

console.log('⑧ THE DEVICE OP\'s SHAPE on macOS (leftBehindOp): unchanged — rows of ROW_KEYS only');
{
  const op = await LB.leftBehindOp({ mark: MARK, ageMs: AGE }, { platform: 'darwin', run: macWorld(macScene()).run, keep: [SP(2005)], records: [] });
  ok(op.unread === 'own-unknown' && Array.isArray(op.left) && Array.isArray(op.kept) && typeof op.canEnd === 'boolean' && op.scan && typeof op.scan.total === 'number',
    'the op answers its own shape (no record handed ⇒ own-unknown, said); nothing new asked of an older hub', op);
}

console.log('⑨ WINDOWS — THE CHAIN ONLY: kept by parents LISTED and CREATED BEFORE their child; the rest «could not be read»; no door');
{
  const wr = of(FX.win, 'row').map(winStandIn), W = Object.fromEntries(wr.map((r) => [r.who, r]));
  const ms = (ft) => Number(BigInt(ft) / 10000n) - 11644473600000;
  const cli = W.probe, cliMs = ms(cli.created100ns);
  const turnAt = cliMs + 200, now = turnAt + 10000;
  const K = { pid: SP(9001), ppid: cli.pid, created100ns: String(BigInt(cli.created100ns) - 5000000n), name: 'node.exe' };   // created 0.5 s BEFORE the CLI: its parent pid was another's, now reused
  const lines = (rows) => rows.map((r) => `${r.pid} ${r.ppid} ${r.created100ns} ${r.name}`).join('\r\n') + '\r\n';
  const winRun = (rows, why = null) => { const asks = []; return { asks, run: async (file, args, opts) => { asks.push({ file, args, env: opts.env }); return why ? { ok: false, out: '', why } : { ok: true, out: lines(rows), why: null }; } }; };
  const readWin = (mod, rows, extra = {}) => mod.leftBehind({ mark: MARK, ageMs: now - turnAt, now, recordPids: [cli.pid], platform: 'win32', run: winRun(rows).run, ...extra });
  const t = LB.winTable(lines(wr));
  ok(t.size === wr.length && wr.every((r) => t.get(r.pid) && t.get(r.pid).ppid === r.ppid && t.get(r.pid).created === BigInt(r.created100ns)) && of(FX.win, 'orphan')[0].bPpidIsA === true && of(FX.win, 'orphan')[0].aListed === false,
    'the measured Windows rows parse (creation in 100-ns, kept exact as a BigInt); the twin\'s orphan KEPT its dead parent\'s pid, and that parent was not listed', { size: t.size });
  const r = await readWin(LB, [...wr, K]);
  ok(pids(r.kept).join() === [W.D.pid, W.C.pid].sort((a, b) => a - b).join() && !r.left.length && !r.jobs.length && r.unread === 'no-proc',
    `kept = what runs under the recorded CLI by listed parents created before their child (${W.C.pid}, ${W.D.pid}); the orphan (its parent ${W.B.ppid} not listed) and the child of a REUSED parent pid are named nothing; the rest «could not be read»; left is always empty (no door)`, { kept: r.kept, unread: r.unread });
  const loose = MUT.load('src/left-behind.js', anchored(SRC, "if (!up || !(up.created > 0n && up.created < r.created)) return null;", 'if (!up) return null;', 'the creation order cut'), 'order-cut');
  const rl = await readWin(loose, [...wr, K]);
  ok(pids(rl.kept).includes(K.pid), 'RED (the creation order cut, in a copy): the child of the reused parent pid is tied to the CLI — the leg above sees it', { kept: pids(rl.kept) });
  const late = await readWin(LB, wr, { ageMs: now - (cliMs - 1000) });
  ok(late.unread === 'own-unknown' && !late.kept.length, 'a recorded CLI pid created AFTER the turn began (a pid reused during it) proves nothing ⇒ own-unknown', late);
  const out = await LB.leftBehind({ mark: MARK, ageMs: 1000, now, recordPids: [cli.pid], platform: 'win32', run: winRun(wr, 'timeout').run });
  ok(out.scan.cut === true && !out.kept.length, 'a listing that runs out ⇒ cut, «could not be read» — never a hang, never a guess', out.scan);
  const wa = winRun(wr); await LB.leftBehind({ mark: MARK, ageMs: 1000, now, recordPids: [cli.pid], platform: 'win32', run: wa.run });
  const L0 = of(FX.win, 'listing')[0];
  ok(LB.WIN_LIST_MS >= 2 * L0.coldMs && wa.asks.length === 1 && wa.asks[0].file === 'powershell.exe' && !/CommandLine/.test(Buffer.from(wa.asks[0].args[wa.asks[0].args.length - 1], 'base64').toString('utf16le')) && Object.keys(wa.asks[0].env).length <= 19,
    `ONE powershell listing, no command line asked, its env by name; its bound ${LB.WIN_LIST_MS} ms ≥ twice the measured cold read (${L0.coldMs} ms)`, { asks: wa.asks.length });
  const st = await LB.stillLeft({ pid: W.C.pid, start: 1 }, MARK, { platform: 'win32' });
  const en = await LB.endListed({ rows: [{ pid: W.C.pid, start: 1 }], mark: MARK, platform: 'win32' });
  ok(st === 'unread' && !en.ended.length && en.unread === 1, 'Windows has no door: the press\'s re-check proves nothing there (unread), nothing is ended', { st, en });
  const job = of(FX.win, 'job')[0];
  ok(job.jobCreated.startsWith('True') && job.assigned.startsWith('True') && job.grandchildInJob === 'True' && job.selfInJob === 'True', 'the Job Object road, MEASURED only (a later unit of its own): the runner\'s process stood in a job, made one, assigned its own child, and a later grandchild joined it', job);
}

console.log('⑩ THE FOLLOW (r5833): the user again at the press, one listing a press, the door\'s default, the second signal, Windows\' console host, one locale for a birth, the op\'s reply');
{
  const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };
  const B0 = Math.floor(T / 1000);
  // (1) THE USER AGAIN AT THE PRESS — a marked row of another user (a reader run as root is shown its environment)
  const w1 = macWorld(macScene());
  const other = await LB.stillLeft({ pid: SP(2002), start: B0 }, MARK, { keep: [SP(2005)], platform: 'darwin', run: w1.run });
  ok(other === 'gone' && !w1.eAsked().includes(SP(2002)), '(1) a marked row that is another user\'s at the press ⇒ gone, refused BEFORE its environment is asked', { other, asked: w1.eAsked() });
  const noUid = MUT.load('src/left-behind.js', anchored(SRC, "  if (me >= 0 && r.uid !== me) return 'gone';   // r5833 (1)", "  // RED: the user not checked again at the press", 'the press\'s user check cut'), 'uid-cut');
  const w1r = macWorld(macScene());
  const otherR = await noUid.stillLeft({ pid: SP(2002), start: B0 }, MARK, { keep: [SP(2005)], platform: 'darwin', run: w1r.run });
  redIf(w1r.asks.length >= 1, `asks ${w1r.asks.length}`, !!otherR && typeof otherR === 'object', 'RED (the user\'s check cut, in a copy): another user\'s marked row is proven for ending', otherR);
  // (2) ONE LISTING A PRESS — thirty marked rows re-checked against one listing
  const row30 = (pid) => ({ pid, ppid: 1, uid: ME, lstart: R.B.lstart, state: 'S', path: '/stand/in/bin/node', argv: [], env: env(MARK) });
  const many = Array.from({ length: 30 }, (_, i) => row30(SP(3000 + i)));
  const met = clashes(many.map((x) => x.pid));   // THE PREMISE (r6260): none of the thirty is this suite's own process or its parent
  ok(met.length === 0, `(2) THE PREMISE: none of the thirty stand-in rows is this suite's own process (${process.pid}) or its parent (${process.ppid}) — numbers above the kernel's largest (pid_max ${PID_MAX ?? 'not read here'})`, { met });
  const rows = many.map((x) => ({ pid: x.pid, start: B0, comm: 'node' }));
  const stub = async (m) => ({ ended: m.map((x) => x.comm), left: [], stale: 0 });
  const w2 = macWorld(macScene({ more: many }));
  const e2 = await LB.endListed({ rows, mark: MARK, keep: [SP(2005)], platform: 'darwin', run: w2.run, end: stub });
  const lists = (w) => w.asks.filter((a) => a.args.includes('-A')).length;
  ok(lists(w2) === 1 && e2.ended.length === 30 && !e2.unread, '(2) thirty rows at one press: ONE listing read, every row re-checked against it (none left unread)', { listings: lists(w2), ended: e2.ended.length, unread: e2.unread });
  const each = MUT.load('src/left-behind.js', anchored(SRC, 'const table = await listingOf(run, timeLeft(t0, maxMs), shared);', 'const table = await listingOf(run, timeLeft(t0, maxMs), null);', 'a listing a row'), 'listing-each');
  const w2r = macWorld(macScene({ more: many }));
  await each.endListed({ rows, mark: MARK, keep: [SP(2005)], platform: 'darwin', run: w2r.run, end: stub });
  redIf(w2r.asks.length > 0, `asks ${w2r.asks.length}`, lists(w2r) === 30, `RED (a listing a row, in a copy): ${lists(w2r)} listings for thirty rows`, { listings: lists(w2r) });
  // RED CONTROL (r6260): the fixed numbers put back, this suite's own parent planted among them — the hosted runner's line formed at
  // will: the press ends 29 of 30 (the product's guard skips the presser's parent before the re-check) and the listing-a-row copy reads
  // 29 listings for thirty rows (that row never reaches the re-check); the premise's witness names the planted row
  const fixed = Array.from({ length: 30 }, (_, i) => row30(i === 0 ? process.ppid : 3000 + i)), fixedRows = fixed.map((x) => ({ pid: x.pid, start: B0, comm: 'node' }));
  const ep = await LB.endListed({ rows: fixedRows, mark: MARK, keep: [SP(2005)], platform: 'darwin', run: macWorld(macScene({ more: fixed })).run, end: stub });
  const wp = macWorld(macScene({ more: fixed }));
  await each.endListed({ rows: fixedRows, mark: MARK, keep: [SP(2005)], platform: 'darwin', run: wp.run, end: stub });
  const own = fixed.filter((x) => x.pid === process.pid || x.pid === process.ppid).length;   // ≥ 1: the planted parent (a fixed number may be this process too)
  ok(own >= 1 && clashes([process.ppid]).length === 1 && ep.ended.length === 30 - own && lists(wp) === 30 - own, `(2) RED CONTROL: the fixed numbers put back with this suite's own parent (${process.ppid}) planted among them — the premise's witness names it; the press ends ${ep.ended.length} of 30 and the listing-a-row copy reads ${lists(wp)} listings for thirty rows (the hosted runner's line, formed at will)`, { ended: ep.ended.length, listings: lists(wp), own });
  // (3) THE DOOR's DEFAULT ON A MAC over a real child (its own default end; the press's re-check stood in: this Linux ps has no -E)
  const DOOR = require(path.join(REPO, 'src/server/left-behind-door.js'));
  const DSRC = fs.readFileSync(path.join(REPO, 'src/server/left-behind-door.js'), 'utf8');
  const proveRow = async (row) => ({ pid: Number(row.pid), starttime: Number(row.start), comm: 'node' });
  const pressDoor = async (mod) => {
    const c = child();
    const sc = startOf(c.pid);
    const session = { _leftBehind: [{ at: 7, mark: MARK, rows: [{ pid: c.pid, start: sc, comm: 'node' }] }] };
    const r = await mod.endLeft(session, { by: { kind: 'human' }, at: 7, still: proveRow, graceMs: 2000, platform: 'darwin' });
    const gone = await until(() => c.ended !== null, 10);
    return { r, gone, c };
  };
  const d = await pressDoor(DOOR);
  ok(d.r.ok === true && (d.r.ended || []).join() === 'node' && d.gone, '(3) the hub\'s door on a Mac, its DEFAULT end untouched: the proven row ends by endPs (a real child, gone)', d.r);
  const oldDoor = MUT.load('src/server/left-behind-door.js', anchored(DSRC, "end = null /* endListed's own:", 'end = PI.endTree /* RED: the old default:', 'the old default put back'), 'door-old-default');
  const dr = await pressDoor(oldDoor);
  redIf(dr.c.pid > 1, `child ${dr.c.pid}`, !dr.gone && !(dr.r.ended || []).length, '(3) RED (the old default end = PI.endTree, in a copy): the door on a Mac ends nothing — its identity is ticks, never an lstart', dr.r);
  try { dr.c.kill(); } catch { /* gone */ }
  // (4) THE SECOND SIGNAL — a child that ignores the first; the start read again before the second; a failed re-read signals nothing
  const STUB = path.join(ROOT, 'stubborn.cjs');
  fs.writeFileSync(STUB, "process.on('SIGTERM', () => { }); process.stdout.write('ready\\n'); setTimeout(() => process.exit(0), 60000);\n");
  const stubborn = async () => {   // ready once its SIGTERM handler stands (a signal before it would end it: the fact waited on)
    const c = cp.spawn(process.execPath, [STUB], { stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(c); c.ended = null; c.on('exit', (code, sig) => { c.ended = { code, sig }; });
    await new Promise((res) => { let b = ''; c.stdout.on('data', (d) => { b += d; if (b.includes('ready')) res(); }); c.once('exit', res); });
    return c;
  };
  const lstartOf = (pid) => { const t = LB.psTable(cp.execFileSync('/bin/ps', LB.PS_LIST, { env: psEnvHere(), encoding: 'utf8' })).table.get(pid); return t ? t.lstart : null; };
  const reads = (pid, answers) => { let n = 0; return async () => { const a = answers[Math.min(n++, answers.length - 1)]; return a === null ? { ok: false, out: '', why: 'timeout' } : { ok: true, out: `${String(pid).padStart(5)} ${a} S\n`, why: null }; }; };
  const s1 = await stubborn();
  const k1 = await LB.endPs([{ pid: s1.pid, starttime: startOf(s1.pid), comm: 'node' }], { graceMs: 150, pollMs: 20 });
  const killed = await until(() => s1.ended !== null);
  ok(killed && s1.ended.sig === 'SIGKILL' && k1.ended.join() === 'node', '(4) a child that ignores SIGTERM: after the grace its start is read again, the SAME ⇒ SIGKILL to that pid, and it is gone', { k1, ended: s1.ended });
  const RECYCLED = 'Mon Jan  1 00:00:00 2024';
  const secondLeg = async (mod, answers) => {
    const c = await stubborn();
    const words = lstartOf(c.pid);
    const r = await mod.endPs([{ pid: c.pid, starttime: startOf(c.pid), comm: 'node' }], { graceMs: 0, pollMs: 20, hardMs: 100, run: reads(c.pid, answers.map((a) => (a === 'same' ? words : a))) });
    await sleep(50);
    const alive = c.ended === null;
    try { c.kill('SIGKILL'); } catch { /* gone */ }
    return { r, alive };
  };
  const [g4b, g4c] = await Promise.all([secondLeg(LB, ['same', RECYCLED]), secondLeg(LB, ['same', null])]);
  ok(g4b.alive && g4c.alive, '(4) the re-read before the SECOND signal names another start (a recycled pid) ⇒ no SIGKILL; it fails ⇒ no SIGKILL — the process with that pid runs on', { recycled: g4b, failed: g4c });
  const blind2 = MUT.load('src/left-behind.js', anchored(SRC, "for (const m of live) if (same(t, m)) { try { " + PK + "Number(m.pid), 'SIGKILL');", "for (const m of live) if (true) { try { " + PK + "Number(m.pid), 'SIGKILL');", 'the second signal\'s check cut'), 'second-cut');
  const [r4b, r4c] = await Promise.all([secondLeg(blind2, ['same', RECYCLED]), secondLeg(blind2, ['same', null])]);
  redIf(true, '', !r4b.alive, '(4) RED (the second signal\'s check cut, in a copy): a recycled start at the second signal is SIGKILLed', r4b);
  redIf(true, '', !r4c.alive, '(4) RED (the same copy): a failed re-read at the second signal still SIGKILLs', r4c);
  const firstLeg = async (mod) => {
    const c = child();
    const r = await mod.endPs([{ pid: c.pid, starttime: startOf(c.pid), comm: 'node' }], { graceMs: 200, pollMs: 20, run: reads(c.pid, [null]) });
    await sleep(50);
    const alive = c.ended === null;
    try { c.kill(); } catch { /* gone */ }
    return { r, alive };
  };
  const g4d = await firstLeg(LB);
  ok(g4d.alive && !g4d.r.ended.length && g4d.r.left.join() === 'node', '(4) the FIRST re-read failing signals nothing: the row is said still running (another press re-checks it)', g4d);
  const eager = MUT.load('src/left-behind.js', anchored(SRC, 'if (first === null) return { ended: [], left: list.map(nameOfM), stale: 0 };', "if (first === null) { for (const m of list) { try { " + PK + "Number(m.pid), 'SIGTERM'); } catch { /* gone */ } } return { ended: [], left: list.map(nameOfM), stale: 0 }; }", 'a failed first read that signals'), 'first-signals');
  const r4d = await firstLeg(eager);
  redIf(true, '', !r4d.alive, '(4) RED (a copy that signals when its first re-read failed): the leg sees the signal', r4d);
  // (5) WINDOWS: a console host is not named as kept; the op says it can end nothing there
  const wr = of(FX.win, 'row').map(winStandIn), Wr = Object.fromEntries(wr.map((r) => [r.who, r]));
  const ms = (ft) => Number(BigInt(ft) / 10000n) - 11644473600000;
  const cliMs = ms(Wr.probe.created100ns), turnAt = cliMs + 200, now = turnAt + 10000;
  const host = { pid: SP(9100), ppid: Wr.C.pid, created100ns: String(BigInt(Wr.C.created100ns) + 1000n), name: 'conhost.exe' };
  const lines = (rs) => rs.map((r) => `${r.pid} ${r.ppid} ${r.created100ns} ${r.name}`).join('\r\n') + '\r\n';
  const winRun = (rs) => async () => ({ ok: true, out: lines(rs), why: null });
  const wh = await LB.leftBehind({ mark: MARK, ageMs: now - turnAt, now, recordPids: [Wr.probe.pid], platform: 'win32', run: winRun([...wr, host]) });
  ok(!pids(wh.kept).includes(host.pid) && pids(wh.kept).includes(Wr.C.pid), '(5) Windows: the console host the system starts under a console program is left out of the «kept by the CLI» names', { kept: wh.kept.map((x) => x.comm) });
  const noHelp = MUT.load('src/left-behind.js', anchored(SRC, "else if (t === 'own' && !WIN_HELPERS.test(r.name)) out.kept.push(", "else if (t === 'own') out.kept.push(", 'the console host named'), 'helper-named');
  const whr = await noHelp.leftBehind({ mark: MARK, ageMs: now - turnAt, now, recordPids: [Wr.probe.pid], platform: 'win32', run: winRun([...wr, host]) });
  redIf(true, '', pids(whr.kept).includes(host.pid), '(5) RED (the helper filter cut, in a copy): conhost.exe is named as kept by the CLI', { kept: whr.kept.map((x) => x.comm) });
  const opW = await LB.leftBehindOp({ mark: MARK, ageMs: now - turnAt }, { platform: 'win32', run: winRun(wr), now });
  const canAll = MUT.load('src/left-behind.js', anchored(SRC, "canEnd: canEnd !== false && platform !== 'win32' /*", 'canEnd: canEnd !== false /* RED: Windows too —', 'a Windows door'), 'win-door');
  const opWr = await canAll.leftBehindOp({ mark: MARK, ageMs: now - turnAt }, { platform: 'win32', run: winRun(wr), now });
  ok(opW.canEnd === false, '(5) the op says it can end NOTHING on Windows (canEnd false): no page draws a door from it', { canEnd: opW.canEnd });
  redIf(true, '', opWr.canEnd === true, '(5) RED (the platform clause cut, in a copy): the op would offer a door on Windows', { canEnd: opWr.canEnd });
  // (6) A MAC WHOSE TIME WORDS ARE NOT ENGLISH: a record's birth read again in its writer's own locale
  const DE = 'Sa 28 Nov 11:30:45 2026';
  const recDe = path.join(ROOT, 'rec-de.json'); fs.writeFileSync(recDe, JSON.stringify({ childPid: R.probe.pid, childStart: `p${DE}` }));
  const deScene = () => macScene({ probe: { env: env(MARK), lstartLocal: DE } });
  const ownLocale = async (fn) => { const k = { LANG: process.env.LANG, LC_ALL: process.env.LC_ALL, LC_TIME: process.env.LC_TIME }; process.env.LANG = 'de_DE.UTF-8'; delete process.env.LC_ALL; delete process.env.LC_TIME; try { return await fn(); } finally { for (const [n, v] of Object.entries(k)) { if (v === undefined) delete process.env[n]; else process.env[n] = v; } } };
  const de = await ownLocale(() => readMac(macWorld(deScene()), { recordPids: [], records: [recDe] }));
  ok(!de.unread && pids(de.left).join() === String(R.B.pid), '(6) a record whose birth is in the person\'s own time words (German here) is proven: read again in that same locale — the read names what it should', { unread: de.unread, left: pids(de.left) });
  const cWords = MUT.load('src/left-behind.js', anchored(SRC, "birthWords(birth) !== local.get(k + pid)); }).map((x) => x.pid);", "birthWords(birth) !== r.lstart); }).map((x) => x.pid);", 'the birth against the C-locale listing'), 'c-locale-birth');
  const deR = await ownLocale(() => cWords.leftBehind({ mark: MARK, ageMs: AGE, now: NOW, keep: [SP(2005)], recordPids: [], records: [recDe], platform: 'darwin', run: macWorld(deScene()).run, parent: -1 }));
  redIf(true, '', deR.unread === 'own-unknown', '(6) RED (the birth compared with the C-locale listing, in a copy): such a Mac reads «could not be read» for good', { unread: deR.unread });
  // (7) THE OP's REPLY TO THE HUB with a named row: no planted environment text in it
  const recEn = path.join(ROOT, 'rec-en.json'); fs.writeFileSync(recEn, JSON.stringify({ childPid: R.probe.pid, childStart: `p${R.probe.lstart}` }));
  const w7 = macWorld(macScene());
  const op = await LB.leftBehindOp({ mark: MARK, ageMs: AGE }, { platform: 'darwin', run: w7.run, records: [recEn], keep: [SP(2005)], now: NOW });
  const said = JSON.stringify(op);
  ok(op.left.length === 1 && w7.outs.some((o) => o.includes(PLANT)) && !said.includes(PLANT) && !said.includes('HOME=/stand/in') && op.left.every((x) => JSON.stringify(Object.keys(x)) === JSON.stringify(LB.ROW_KEYS)),
    '(7) the op\'s REPLY with a named row (what travels to the hub) holds no word of an environment the stand-in showed — rows of ROW_KEYS only', { left: op.left, leaked: said.includes(PLANT) });
}

for (const c of kids) { try { c.kill(); } catch { /* gone */ } }
{ const met = clashes([...HANDED]); ok(HANDED.size >= 40 && met.length === 0, `THE PREMISE (r6260): every stand-in process number this suite handed out (${HANDED.size}) is above the kernel's largest (pid_max ${PID_MAX ?? 'not read here'}) — never this suite's own process (${process.pid}) or its parent (${process.ppid})`, { met: met.slice(0, 8) }); }
for (const x of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 12, label: 'B-69a7 (c) ' })) ok(x.pass, x.name + (x.pass ? '' : ' — ' + x.detail));
report();
