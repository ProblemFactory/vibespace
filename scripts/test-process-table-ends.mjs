#!/usr/bin/env node
// A SIGNAL SENT FROM THE SYSTEM PANEL NAMES A PROCESS, NEVER A NUMBER ALONE (row B-55ac, 主开发 r16039 / r16058, lane bl-tests-a).
//
// The panel lists every process of a machine and offers six signals on each row. The press comes seconds after the listing; the
// release sent the number alone, and whatever held that number by then got the signal: no start asked, and no kind either.
// The scene: TWO living processes of ONE command, A and B. The row was drawn for A; the number the press carries is B's now (the
// machine cannot be made to hand one out again, so the press carries B's number with A's start: the same question for the hub).
//   § 1  this machine       all six signals: B untouched (living, not paused, not resumed), the refusal by its name; the right pair
//   § 2  a paired machine   the same six, through the script the hub sends (the device's road, and the ssh one)
//   § 3  that script itself every shell here, a machine with no process folder, one where nothing can be read
//   § 4  the lists          each row carries its process's start; a number handed out again between two reads never joins one
//                           process's words to another's start; an older agent's rows carry none, and no script fills the gap
//   § 5  who may press      a person on this page alone: a credential of any kind is refused by name, at all three routes
//   § 6  the page           hands the start back, offers nothing on a row without one, and says why
// Every stand-in is this suite's own child, ended by its handle; what still runs at the end is said by name.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { endOwn } = heldEnds((name, answer) => ok(false, name, answer));
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!fs.existsSync('/proc/self/stat')) { console.log('  · SKIP the whole suite: no /proc here (its stand-ins are read by it)'); report(); }

const ROOT = scratchDir('process-table-ends');
const PI = require('../src/proc-identity.js');
const SI = require('../src/sysinfo.js');
const WIRING = 'src/server/sysinfo-wiring.js';
const W = require(`../${WIRING}`);
const SIGNALS = ['TERM', 'KILL', 'INT', 'HUP', 'STOP', 'CONT'];

// ── the stand-ins: one plain program, so nothing but number and start tells two of them apart ──
const held = [];
const over = (c) => c.exitCode !== null || c.signalCode !== null;
const stateOf = (c) => { try { const s = fs.readFileSync(`/proc/${c.pid}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2)[0]; } catch { return ''; } };
const until = async (f, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end && !f();) await sleep(20); return !!f(); };
async function stand(what) {
  const c = spawn('sleep', ['600'], { cwd: ROOT, stdio: 'ignore' });
  held.push([c, what]);
  await until(() => { try { return fs.readFileSync(`/proc/${c.pid}/cmdline`, 'utf8').startsWith('sleep\0'); } catch { return over(c); } }, 15000);
  c.start = PI.startToken(c.pid);
  await sleep(40);   // the next one is born at another tick (a tick is 10 ms)
  return c;
}
const paused = (c) => stateOf(c) === 'T';
/** a stand-in held paused by this suite's own hand: the wrong «Resume» must not wake it */
const pause = async (c) => { c.kill('SIGSTOP'); return until(() => paused(c)); };
/** what a signal does to a plain program: it ends by it, or is paused, or runs again */
const took = (c, sig) => (sig === 'STOP' ? until(() => paused(c)) : sig === 'CONT' ? until(() => !over(c) && !paused(c)) : until(() => over(c) && c.signalCode === `SIG${sig}`));
/** …and what «untouched» is: a moment later it lives in the state it had */
const untouched = async (c, was) => { await sleep(400); return !over(c) && paused(c) === was; };

// ── the paired machine: a device that runs `sh -c <script>`, and an ssh one; both are this machine's own shells ──
const runHere = (argv, script, env = {}) => String(spawnSync(argv[0], [...argv.slice(1), '-c', script], { encoding: 'utf8', timeout: 20000, maxBuffer: 64 * 1024 * 1024, env: { PATH: process.env.PATH, ...env } }).stdout || '');
/** …with this suite's own loop free meanwhile: a stand-in that ends is taken off the machine's table by its parent, this suite. The verdict by
 *  `ps` alone (a Mac) reads a start and no state, so one still waiting for that is «alive» to it */
const runFree = (argv, script) => new Promise((r) => execFile(argv[0], [...argv.slice(1), '-c', script], { encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH } }, (e, out) => r(String(out || ''))));
const sent = [];
let agent = null;   // what the paired device's own agent answers to a listing (null: it cannot be reached — the ssh road is taken)
const link = { async runCmd(cmd, args) { sent.push(['device', args[1]]); return { stdout: runHere([cmd], args[1]) }; }, async procList() { return agent(); } };
const hosts = {
  get: (id) => (id === 'far' ? { id: 'far', name: 'far-one', transport: 'ssh' } : null),
  deviceBounded: async () => { if (!agent) throw new Error('no agent there'); return link; },
  _hostShell: async (h, script) => { sent.push(['ssh', script]); return runHere(['sh'], script); },
};
const wiring = W.create({ getHosts: () => hosts });
SI.useStarter(null);   // this suite's listings start their one program themselves (the hub's starter is test-sysinfo-starter's)
const pressBy = (wired) => async (host, pid, sig, start) => { try { return await wired.signalProc(host, pid, sig, { start, by: 'user' }); } catch (e) { return { threw: e.message, code: e.code, status: e.status, i18n: e.i18n }; } };
const press = pressBy(wiring);
const refused = (r, code) => r.code === code && r.status === 409 && typeof r.threw === 'string' && !!r.i18n && typeof r.i18n.key === 'string';

/** A section that throws is a red of its own; the next one still runs */
const section = async (name, fn) => { console.log(`— ${name}`); try { await fn(); } catch (e) { ok(false, `${name}: the section stopped — ${(e && e.message) || e}`, String((e && e.stack) || '').split('\n').slice(1, 3).join(' ')); } };

/** One machine's door, whole: every signal with the wrong pair and with the right one, then a press that names no process. */
async function door(name, host) {
  for (const sig of SIGNALS) {
    const A = await stand(`${name}: A for ${sig}`), B = await stand(`${name}: B for ${sig}`), was = sig === 'CONT';
    ok(/^l\d+$/.test(A.start) && /^l\d+$/.test(B.start) && A.start !== B.start && (!was || (await pause(A) && await pause(B))), `${name}, SIG${sig}: two living processes of one command, each with a start of its own${was ? ', both paused' : ''}`, { A: A.start, B: B.start });
    const wrong = await press(host, B.pid, sig, A.start);
    ok(await untouched(B, was), `${name}, SIG${sig}: B's number with the start of the process the row showed ⇒ B UNTOUCHED`, { wrong, state: stateOf(B), signal: B.signalCode });
    ok(refused(wrong, 'end_moved'), `${name}, SIG${sig}: …refused by its name (end_moved), with its words and their key`, wrong);
    const right = await press(host, A.pid, sig, A.start);
    ok(right.ok === true && await took(A, sig) && !over(B) && paused(B) === was, `${name}, SIG${sig}: the right pair reaches A, and A alone`, { right, A: [A.signalCode, stateOf(A)], B: [B.signalCode, stateOf(B)] });
    if (sig === 'TERM' || sig === 'KILL') ok(right.gone === true, `${name}, SIG${sig}: …and the answer says that it has ended`, right);
    for (const c of [A, B]) if (!over(c)) endOwn(c, `${name}: a stand-in for ${sig}`);
  }
  const B = await stand(`${name}: B of the bare number`), D = await stand(`${name}: one that has ended`);
  sent.length = 0;
  const said = [];
  for (const sig of SIGNALS) said.push([sig, await press(host, B.pid, sig), await press(host, B.pid, sig, null), await press(host, B.pid, sig, `${B.start}'; kill -9 ${B.pid} #`)]);
  ok(await untouched(B, false), `${name}: a number alone, a row with no start and a start that is none reach nobody, by any of the six`, { said, state: stateOf(B) });
  ok(said.every(([, old]) => refused(old, 'end_page_old')), `${name}: …the number alone (an older page) by its own name (end_page_old)`, said.map(([s, old]) => [s, old]));
  ok(said.every(([, , none, odd]) => refused(none, 'end_no_start') && refused(odd, 'end_no_start')), `${name}: …a row with no start by its own (end_no_start)`, said.map(([s, , none, odd]) => [s, none, odd]));
  ok(sent.length === 0, `${name}: …and nothing was sent for any of them`, sent.map(([road, t]) => [road, t.slice(-160)]));
  endOwn(D, 'the one that has ended'); await until(() => over(D));
  const gone = await press(host, D.pid, 'TERM', D.start), goneStop = await press(host, D.pid, 'STOP', D.start);
  ok(/no such process/.test(String(gone.threw)) && /no such process/.test(String(goneStop.threw)), `${name}: one that has ended already is said as that, for a stop and for a pause`, { gone, goneStop });
  const odd = [await press(host, 1, 'TERM', B.start), await press(host, B.pid, 'USR1', B.start), await press(host, `${B.pid}; true`, 'TERM', A0(B))];
  ok(odd.every((r) => typeof r.threw === 'string') && await untouched(B, false), `${name}: the first process, another signal and a number that is none are refused as before`, odd);
  return { B, said };
}
/** (another process's start, for a press whose number is not one) */
const A0 = (c) => `l${Number(String(c.start).slice(1)) - 1}`;

let here = null, far = null;
await section('§ 1 this machine', async () => {
  here = await door('this machine', '');
  const own = await press('', process.pid, 'TERM', PI.startToken(process.pid));
  ok(/VibeSpace server itself/.test(String(own.threw)), 'the server itself is refused by its own right pair too', own);
  ok(/^Nothing was ended: when this process started/.test(String(here.said[0][2].threw)) && /^Nothing was sent: when this process started/.test(String(here.said[4][2].threw)), 'a stop that was not sent and a pause that was not sent are said each in its own words', here.said.map(([s, , n]) => [s, n.threw]));
});

await section('§ 2 a paired machine', async () => {
  agent = async () => ({ procs: [], total: 0, sampled: false });
  far = await door('a paired machine', 'far');
  ok(/on far-one: its start was never recorded/.test(String(far.said[0][2].threw)) && far.said[0][2].i18n.params?.machine === 'far-one', 'a paired machine: a row with no start is told in the sentence every other stop there says', far.said[0][2]);
  agent = null;   // the same machine with no agent: its script goes over ssh
  const A = await stand('over ssh: A'), B = await stand('over ssh: B');
  sent.length = 0;
  const wrong = await press('far', B.pid, 'KILL', A.start), right = await press('far', A.pid, 'KILL', A.start);
  ok(await untouched(B, false) && refused(wrong, 'end_moved') && right.ok === true && right.gone === true && await took(A, 'KILL'), 'the ssh road: B untouched, the right pair ends A', { wrong, right });
  ok(sent.length === 2 && sent.every(([road]) => road === 'ssh'), '…one script a press', sent.map(([road]) => road));
});

await section('§ 3 the script itself', async () => {
  const S = W.signalVerdictScript, script = (c, sig, start = c.start) => S(c.pid, sig, start);
  const shells = [['sh'], ['bash'], ['zsh'], ['dash']].filter(([s]) => spawnSync('sh', ['-c', `command -v ${s}`]).status === 0 || console.log(`  · SKIP ${s}: not here`));
  const bb = ['/usr/bin/busybox', '/bin/busybox'].find((p) => fs.existsSync(p));
  if (bb) shells.push([bb, 'sh']); else console.log('  · SKIP busybox\'s shell: not here');
  const B = far.B, stranger = A0(B), said = [], ends = [];
  for (const sh of shells) for (const sig of SIGNALS) said.push([sh.join(' '), sig, runHere(sh, script(B, sig, stranger)).trim()]);
  ok(shells.length >= 2 && said.every(([, , o]) => o === 'VS_MOVED') && await untouched(B, false), `every shell here (${shells.length}), each of the six: another process's start ⇒ VS_MOVED, B untouched`, said.filter(([, , o]) => o !== 'VS_MOVED'));
  for (const sh of shells) { const c = await stand(`one for ${sh.join(' ')}`), o = runHere(sh, script(c, 'TERM')).trim(); ends.push([sh.join(' '), o, await took(c, 'TERM')]); }
  ok(ends.every(([, o, t]) => o === 'OK-GONE' && t), '…and the right pair ends it in each of them', ends);
  // a machine with no process folder (a Mac): the start is ps's text there. The script's own bytes, its /proc pointed at nothing
  const noProc = (t) => t.split('/proc/').join(`${ROOT}/no-proc/`);
  const lstartOf = (c) => 'u' + String(spawnSync('ps', ['-p', String(c.pid), '-o', 'lstart='], { encoding: 'utf8', env: { PATH: process.env.PATH, LC_ALL: 'C', LANG: 'C', TZ: 'UTC0' } }).stdout).trim().replace(/\s+/g, ' ');
  const mac = SIGNALS.map((sig) => runHere(['sh'], noProc(script(B, sig, 'uTue Dec 15 23:01:05 2020'))).trim());
  ok(PI.shownStart(lstartOf(B)) === lstartOf(B) && mac.every((o) => o === 'VS_MOVED') && await untouched(B, false), 'no process folder there (a Mac): another start ⇒ VS_MOVED for each of the six, B untouched', { mac, lstart: lstartOf(B) });
  const M1 = await stand('one for the Mac road'), macRight = (await runFree(['sh'], noProc(script(M1, 'TERM', lstartOf(M1))))).trim();
  ok(macRight === 'OK-GONE' && await took(M1, 'TERM'), '…and the right pair ends it there too', macRight);
  if (bb) {
    const blind = SIGNALS.map((sig) => runHere([bb, 'sh'], noProc(script(B, sig, lstartOf(B))), { PATH: path.join(ROOT, 'no-programs') }).trim());
    ok(blind.every((o) => o === 'VS_UNPROVEN') && await untouched(B, false), 'a machine where nothing can read the start ⇒ VS_UNPROVEN for each: never «gone», nothing signalled', blind);
  }
  const throws = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
  ok(throws(() => S(B.pid, 'TERM')) !== '' && throws(() => S(B.pid, 'TERM', "l1'; true")) !== '' && throws(() => S('7; true', 'TERM', B.start)) !== '' && throws(() => S(B.pid, 'USR1', B.start)) !== '', 'the script\'s builder takes no number without a start, and no word of another form');
  // CONTROLS: the release's own text (no verdict), on both roads
  const src = read(WIRING), M = mutantCopies('process-table-ends', REPO), W1 = await stand('the control\'s wrong one, far'), W2 = await stand('the control\'s wrong one, here');
  const bareFar = M.load(WIRING, anchored(src, "if vs_same_proc ${p} '${t}' && kill -${sig} ${p} 2>/dev/null; then ", 'VS_SAME_WHY=same; if kill -${sig} ${p} 2>/dev/null; then ', 'no-verdict'), 'no-verdict');
  const farSays = runHere(['sh'], bareFar.signalVerdictScript(W1.pid, 'KILL', A0(W1))).trim();
  ok(await took(W1, 'KILL'), 'CONTROL (a copy whose script asks no start, as released): the same press ENDS the wrong process and says it went well ⇒ RED', farSays);
  const bareHere = M.load(WIRING, anchored(src, "PE.askedEnd(pidRaw, start, { machine, sent })", '{ pid: Number(pidRaw), start: require(\'../proc-identity.js\').startToken(Number(pidRaw)) }', 'any-holder'), 'any-holder');
  const hereSays = await pressBy(bareHere.create({ getHosts: () => hosts }))('', W2.pid, 'KILL', A0(W2));
  ok(await took(W2, 'KILL') && hereSays.ok === true, 'CONTROL (a copy that takes whatever holds the number now): the wrong process is ended here too ⇒ RED', hereSays);
});

await section('§ 4 the lists', async () => {
  const A = await stand('listed A'), B = await stand('listed B');
  const of = (r, c) => ((r && r.procs) || []).find((p) => p.pid === c.pid) || {};
  // a crowded machine: the lists keep the largest rows only, and these stand-ins are small. This suite's reader hands the module its own
  // rows and three hundred others; the ssh road's cap is lifted for this section (the cap itself is test-sysinfo-op's)
  const mineFirst = (text) => { const own = new Set(held.map(([c]) => c.pid)); let others = 0; return String(text).split('\n').filter((l) => own.has(Number(l.trim().split(/\s+/)[1])) || ++others <= 300).join('\n'); };
  const runReal = async (bin, args) => { const r = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 20000 }); return { err: r.error || null, stdout: args.join(' ').includes(SI.PS_COLUMNS) ? mineFirst(r.stdout) : r.stdout }; };
  SI.useStarter(runReal);
  const capped = SI.capProcs; SI.capProcs = (all) => all;
  const both = (r) => of(r, A).start === A.start && of(r, B).start === B.start && of(r, A).cmd === 'sleep 600';
  const local = await SI.listProcs({ max: 2000 });
  ok(both(local), 'this machine\'s list: each row carries its process\'s start', { A: of(local, A), B: of(local, B), total: local.total });
  ok(local.starts === true && local.procs.filter((p) => p.start).length > local.procs.length / 2, '…and the list says that it reads them', { starts: local.starts, with: local.procs.filter((p) => p.start).length, of: local.procs.length });
  // from the list to the press
  const row = of(local, A), via = await press('', row.pid, 'TERM', row.start);
  ok(via.ok === true && await took(A, 'TERM') && !over(B), 'a row\'s own number and start, pressed, reach that very process', via);

  // the device agent's list is the same function; the hub hands its rows on as they are
  agent = async () => SI.listProcs({ max: 2000 });
  sent.length = 0;
  const device = await wiring.remoteProcs('far');
  ok(of(device, B).start === B.start && device.starts === true, 'a paired machine\'s list by its agent: the same row, the same start', of(device, B));
  // …an OLDER agent's rows carry none: they stay as they are, and no script is sent for them
  agent = async () => { const r = await SI.listProcs({ max: 2000 }); delete r.starts; return { ...r, procs: r.procs.map(({ start, ...p }) => p) }; };
  const older = await wiring.remoteProcs('far');
  ok(older.starts === undefined && older.procs.length > 0 && older.procs.every((p) => p.start === undefined) && sent.length === 0, 'an older agent\'s rows carry no start, the page is told so, and no script fills the gap', { starts: older.starts, sent: sent.length });
  const bare = await press('far', B.pid, 'KILL', null);
  ok(refused(bare, 'end_no_start') && await untouched(B, false) && sent.length === 0, '…and the press on such a row reaches nobody', bare);

  // the ssh road: ONE script a reading, whatever the machine's number of processes
  agent = null; sent.length = 0;
  const ssh = await wiring.remoteProcs('far');
  ok(of(ssh, B).start === B.start && of(ssh, B).cmd === 'sleep 600' && ssh.starts === true && ssh.sampled === false, 'the list over ssh: the same row, the same start', of(ssh, B));
  ok(sent.length === 1 && !/\b(?:for|while|xargs)\b/.test(sent[0][1]), '…in one call, with no program run for each process', sent.map(([, t]) => t));
  ok(!ssh.procs.some((p) => p.cmd.includes(SI.PS_COLUMNS)), '…and the listing never lists itself');
  const was = hosts._hostShell;
  hosts._hostShell = async (h, script) => runHere(['sh'], script.split('/proc/').join(`${ROOT}/no-proc/`));   // a machine with no process folder
  const mac = await wiring.remoteProcs('far');
  hosts._hostShell = was;
  ok(/^u[A-Z]/.test(String(of(mac, B).start)) && PI.shownStart(of(mac, B).start) !== null, 'the list over ssh of a machine with no process folder: ps\'s start, in the one form', of(mac, B));

  // A NUMBER HANDED OUT AGAIN BETWEEN THE TWO READS. The listing shows A2 (its words); by the next read the number is B's. The kernel's
  // answer for that number is planted by the time of the ask: A2's own start until the listing has been read, B's from then on.
  const race = async (Mod, wired) => {
    const T = await stand('the number\'s later holder'), rf = fs.promises.readFile, file = `/proc/${T.pid}/stat`;
    let listed = false;
    Mod.useStarter(async (bin, args) => { const r = await runReal(bin, args); if (args.join(' ').includes(Mod.PS_COLUMNS)) listed = true; return r; });
    fs.promises.readFile = async function (p, ...a) { const t = await rf.call(this, p, ...a); return p === file && !listed ? String(t).replace(` ${T.start.slice(1)} `, ` ${A0(T).slice(1)} `) : t; };
    let r; try { r = await Mod.listProcs({ max: 2000 }); } finally { fs.promises.readFile = rf; Mod.useStarter(runReal); }
    const p = (r.procs || []).find((x) => x.pid === T.pid) || {}, answer = await pressBy(wired)('', p.pid, 'KILL', p.start === undefined ? null : p.start);
    return { row: p, holder: T.start, answer, lives: await untouched(T, false) };
  };
  const mine = await race(SI, wiring);
  ok(mine.lives && mine.row.start !== mine.holder && typeof mine.answer.threw === 'string', 'a number handed out again between the two reads: the row\'s words are never joined to the later process\'s start, and its press reaches nobody', mine);
  const M = mutantCopies('process-table-list', REPO), siSrc = read('src/sysinfo.js');
  const SEEN = '  const seen = await seenBefore();\n', READ = '  const all = parsePsProcs(out);\n';
  const late = M.load('src/sysinfo.js', anchored(anchored(siSrc, SEEN, '', 'late: the first read'), READ, READ + SEEN, 'late: after the listing'), 'late');
  const bad = await race(late, wiring);
  ok(!bad.lives && bad.row.start === bad.holder, 'CONTROL (a copy that reads the starts after the listing): the row joins the first process\'s words to the later one\'s start, and the press ENDS it ⇒ RED', bad);
  SI.capProcs = capped; SI.useStarter(null);
});

await section('§ 5 who may press', async () => {
  const PAGE = { 'sec-fetch-site': 'same-origin' };
  const ask = (handler, body, headers) => new Promise((resolve) => {
    const res = { code: 200, set() { return this; }, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    Promise.resolve(handler({ body, headers, query: {}, socket: {}, method: 'POST', app: { locals: {} } }, res)).catch((e) => resolve({ code: 0, body: { error: String(e) } }));
  });
  const who = [['a conversation\'s', { ...PAGE, authorization: 'Bearer vsst_' + 'x'.repeat(24) }, 'human_only'], ['a job\'s', { ...PAGE, authorization: 'Bearer jbt_' + 'x'.repeat(24) }, 'human_only'],
    ['an automation\'s', { ...PAGE, authorization: 'Bearer vsak_' + 'x'.repeat(24) }, 'human_only'], ['a script\'s (no page behind it)', {}, 'cross_site'], ['another site\'s', { 'sec-fetch-site': 'cross-site' }, 'cross_site']];
  ok(typeof wiring.signalRoute === 'function', 'the panel\'s route is a function of its own', Object.keys(wiring));
  const B = await stand('the one an agent asks for'), said = [];
  if (wiring.signalRoute) for (const [name, headers, code] of who) for (const sig of ['KILL', 'STOP']) said.push([name, sig, code, await ask(wiring.signalRoute, { host: '', pid: B.pid, start: B.start, sig }, headers)]);
  ok(said.length === 10 && said.every(([, , code, r]) => r.code === 403 && r.body.code === code && /^only the person, on a page of this VibeSpace,/.test(r.body.error)) && await untouched(B, false), 'a conversation\'s, a job\'s and an automation\'s credential, a script and another site are refused by name, with the right pair: B untouched', said);
  const moved = wiring.signalRoute ? await ask(wiring.signalRoute, { host: '', pid: B.pid, start: A0(B), sig: 'KILL' }, PAGE) : {}, old = wiring.signalRoute ? await ask(wiring.signalRoute, { host: '', pid: B.pid, sig: 'KILL' }, PAGE) : {};
  ok(moved.code === 409 && moved.body.code === 'end_moved' && !!moved.body.i18n && old.code === 409 && old.body.code === 'end_page_old' && await untouched(B, false), 'a person\'s press of the wrong pair, and one of an older page: the refusal reaches the page with its name and its key', { moved, old });
  const right = wiring.signalRoute ? await ask(wiring.signalRoute, { host: '', pid: B.pid, start: B.start, sig: 'KILL' }, PAGE) : {};
  ok(right.code === 200 && right.body.ok === true && right.body.gone === true && await took(B, 'KILL'), 'a person\'s press of the right pair is answered as before', right);
  const server = read('server.js'), sessions = read('src/routes/sessions.js');
  ok(server.includes("app.post('/api/sysinfo/signal', signalRoute);"), 'the hub mounts that very function');
  // the rule is the route's kind, not this panel's: whatever takes a process's number from a page asks it first
  const PE = require('../src/server/page-end.js'), after = (src, at, n = 260) => { const i = src.indexOf(at); return i < 0 ? '' : src.slice(i, i + n); };
  ok(typeof PE.personsPress === 'function' && /personsPress\(req, res\)/.test(after(server, "app.post('/api/ports/kill-orphan'")) && /personsPress\(req, res\)/.test(after(sessions, "router.post('/api/kill-pid'")), 'the two other routes that end a process a page showed ask the same question first');
  const SR = require('../src/routes/sessions.js');
  SR.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: () => ({}), BUFFERS_DIR: ROOT, PERMISSION_MODES: [], execFileSync: () => { throw new Error('no program from this suite'); }, hosts, accounts: null, sessionAuth: () => ({}), serverSetting: () => undefined });
  const kill = SR.router.stack.find((l) => l.route?.path === '/api/kill-pid').route.stack[0].handle, K = await stand('one a script asks Terminate for');
  const kills = []; for (const [name, headers, code] of who) kills.push([name, code, await ask(kill, { pid: K.pid, start: K.start }, headers)]);
  ok(kills.every(([, code, r]) => r.code === 403 && r.body.code === code) && await untouched(K, false), 'Terminate on a conversation refuses the same five by the same names', kills);
});

await section('§ 6 the page', async () => {
  const src = read('src/lib/sidebar-rail.js');
  ok(/const host = dataHost, pid = p\.pid, start = p\.start \|\| null;/.test(src) && /fetchJson\('\/api\/sysinfo\/signal', \{[^\n]*body: JSON\.stringify\(\{ host, pid, start, sig \}\)/.test(src), 'the press hands back the number and the start of the row it was made on, both taken before the question is asked');
  const F = await import('../src/lib/process-row.js').catch((e) => ({ missing: String(e && e.message) }));
  ok(typeof F.rowPress === 'function', 'what a row offers is one function', F.missing || Object.keys(F));
  if (typeof F.rowPress === 'function') {
    const row = { pid: 41, start: 'l77', state: 'S' };
    ok(F.rowPress(row, { starts: true }).buttons === true && F.rowPress(row, { starts: true }).why === null, 'a row with its start offers the signals');
    const none = F.rowPress({ pid: 41, state: 'S' }, { starts: true }), far = F.rowPress({ pid: 41, state: 'S' }, { host: 'far', starts: false }), old = F.rowPress({ pid: 41, state: 'S' }, { host: 'far' });
    ok([none, far, old].every((r) => r.buttons === false) && none.why === 'unread' && far.why === 'unread' && old.why === 'older', 'a row without one offers none, and which of the two reasons it is: not read there, or an agent too old to say it', { none, far, old });
    ok(F.rowKey('far', row) !== F.rowKey('far', { ...row, start: 'l78' }) && F.rowKey('far', row) !== F.rowKey('', row), 'an opened row is that process\'s: when its number comes to another one, the row closes with it');
  }
  const why = [...src.matchAll(/tr\('((?:The VibeSpace agent on this machine is too old to say when a process started|When this process started is not known)[^']*)'\)/g)].map((m) => m[1]);
  ok(why.length === 2 && why.some((w) => w.includes('gets its start time at the next reading of the list')) && /!may\.buttons \? `<span class="[^"]*prc-why" data-why="\$\{may\.why\}">\$\{escHtml\(why\)\}<\/span>`/.test(src) && /data-why="older"\]'\)\?\.after\(agentUpdateDoor\(dataHost,/.test(src), 'the row draws that reason in the buttons\' place (one born between the two reads is told it gets its start at the next reading), and beside an older agent\'s its own «Update its agent…»', why);
  for (const lang of ['zh', 'ja']) { const words = read(`src/lib/i18n-${lang}.js`); ok([...why, ...Object.values(require('../src/server/page-end.js').SENT_WORDS || { none: 'missing' })].every((k) => words.includes(`  ${JSON.stringify(k)}: "`)), `each sentence has its ${lang} words`); }
  ok(/r\.code === 'end_moved'/.test(src) && /tr\(r\.i18n\.key, r\.i18n\.params \|\| \{\}\)/.test(src), 'a refusal is said in the reader\'s language, and a moved number has the list read again');
});

for (const [c, what] of held) if (!over(c)) endOwn(c, what);
const left = []; for (const [c, what] of held) if (!(await until(() => over(c), 5000))) left.push(`${what} (${c.pid})`);
ok(left.length === 0, 'every stand-in of this suite has ended', left);
report();
