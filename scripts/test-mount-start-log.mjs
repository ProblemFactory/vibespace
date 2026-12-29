#!/usr/bin/env node
// test-mount-start-log — THE LOG OF A STORAGE'S START, WHERE THE DISK UNDER IT DOES NOT ANSWER (主开发 r18809, lane bl-storage; the other half of test-mounts-data-away).
// The starter opens the log of a program it starts for good (src/server/child-starter.js openStartLog: its folder, its turn at a size, its marker), beside its own loop.
//   ① in the real starter: a log that does not open holds that start alone, «LOG_AWAY» at its bound, and what opens later starts nothing; the marker and the rotation; a disk that
//     refuses it; one that opens past the request's last instant begins nothing. The question to the drive with the hub's data finds its program in the system's folders alone
//   ② the old road, in the hub's own process after two faults, the same: the log asked once for the starts that wait for it, and closed again
//   ③ RED: the log opened on the starter's own thread, and another storage's start has no answer either; the starter ends with the hub though a log still stands, RED: its last word cut
// The log is a pipe nobody reads or writes: its opening stands in the kernel, as on such a disk. Run: node scripts/test-mount-start-log.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify, ROOT = scratchDir('start-log');
const { ok, report } = checker(), MC = mutantCopies('start-log', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), CS = require(path.join(REPO, 'src/server/child-starter.js')), MSRC = read('src/mounts.js');
const opened = [];   // every opening beside the loop of this process (the old road's)
{ const real = fs.promises.open; fs.promises.open = async function (p, ...a) { opened.push(String(p)); return real.call(this, p, ...a); }; }

console.log('① IN THE REAL STARTER');
const PROC = 'src/server/child-starter-proc.js', PSRC = read(PROC), pipes = [];
const pipe = (name) => { const p = path.join(ROOT, name); execFileSync('mkfifo', [p], { stdio: 'ignore' }); return p; }, letGo = (p) => { const fd = fs.openSync(p, fs.constants.O_RDWR | fs.constants.O_NONBLOCK); pipes.push(fd); return fd; };   // both ends held: whoever stands at its opening goes on
const mark = (name) => path.join(ROOT, name), starts = (S, log, file, timeoutMs, more = {}) => S.run('sh', ['-c', 'echo up; echo ran >> "$1"', 'sh', mark(file)], { detach: { log, ...more }, wholeEnv: true, env: { PATH: process.env.PATH }, timeoutMs });
const quietLog = { warn() { } }, own = [];
/** a start on a log that was let go, asked until it goes on → what each ask was told. The opening before it stands on the starter's books until it has landed, a moment behind letGo, and a start asked in that moment is told «LOG_AWAY» at once, as it should be */
const goesOn = async (S, log, file) => { const told = []; await untilFact(() => told.at(-1) === 'started', 'the log that opened after all', { step: async () => { const r = await starts(S, log, file, 20000); told.push(r.started ? 'started' : r.error || J(r)); await sleep(20); } }); await untilFact(() => fs.existsSync(mark(file)), 'the next start\'s program'); return told; };
/** one start whose log stands, one of another storage beside it; then the first one's log opens after all */
const two = async (S, tag) => {
  const stuck = pipe(`${tag}.stuck`), a = starts(S, stuck, `${tag}.a`, 400), b = starts(S, path.join(ROOT, tag, 'logs', 'b.log'), `${tag}.b`, 20000), rb = await b, ra = await a, again = await starts(S, stuck, `${tag}.again`, 700);
  const once = opened.filter((p) => p === stuck).length; letGo(stuck); await goesOn(S, stuck, `${tag}.next`);
  if (rb.started) await untilFact(() => fs.existsSync(mark(`${tag}.b`)), 'the other storage\'s program');
  await untilFact(() => CS.standing.n === 0, 'its logs closed'); const held = fs.readdirSync('/proc/self/fd').filter((n) => { try { return fs.readlinkSync('/proc/self/fd/' + n) === stuck; } catch { return false; } }).length;
  return { a: ra.error || J(ra), b: rb.started === true, once, held, again: again.error, later: [`${tag}.a`, `${tag}.again`].filter((f) => fs.existsSync(mark(f))) };
};
{
  const S = CS.createChildStarter({ log: quietLog }); own.push(S); const r = await two(S, 'now');
  ok(r.a === 'LOG_AWAY' && r.b === true, 'a log that does not open: that start is answered «not started» at its bound, and another storage\'s start beside it goes on', r);
  ok(r.again === 'LOG_AWAY' && r.later.length === 0, 'asked again meanwhile: the same word; and what the drive opens later starts nothing', r);
  const ASK = (/^const DISK_ASK_PATH = '([^']+)';/m.exec(MSRC) || [])[1], q = await S.run('test', ['-e', path.join(ROOT, 'nobody-has-this-name')], { timeoutMs: 20000, envAdd: { PATH: ASK } }); ok(q.started === true && q.code === 1, 'the question to the drive, in the real starter: its program is found in the system\'s folders alone', { ASK, q });
  const log = path.join(ROOT, 'turn', 'logs', 't.log'); fs.mkdirSync(path.dirname(log), { recursive: true }); fs.writeFileSync(log, 'the words of an earlier one\n'); const t = await starts(S, log, 'turn.ran', 20000, { mark: '=== a marker', rotateAt: 10 });
  await untilFact(() => /up/.test(fs.readFileSync(log, 'utf8')), 'the program\'s own line'); ok(t.started && fs.readFileSync(log, 'utf8') === '=== a marker\nup\n' && fs.readFileSync(log + '.1', 'utf8') === 'the words of an earlier one\n', 'past its size the log is moved aside; the marker stands first, the program\'s lines behind it', fs.readFileSync(log, 'utf8'));
  fs.writeFileSync(path.join(ROOT, 'a-file'), ''); const no = await starts(S, path.join(ROOT, 'a-file', 'x.log'), 'none', 20000); ok(no.started === false && /^LOG E[A-Z]+$/.test(no.error), 'a disk that refuses the log: its own code', no);
  // a log that opens past the request's last instant (row B-44c1: its asker has heard «unknown» by then), and a start behind it on the same log
  const BY = "    if (h !== null && Number(m.by) > 0 &&", LATE = PSRC.split('\n').find((l) => l.startsWith(BY)) + '\n', tooLate = async (tag, { script = null, begun = false, gate = null } = {}) => {
    const L = CS.createChildStarter({ ...(script ? { script } : {}), log: quietLog }), at = pipe(`${tag}.stuck`); own.push(L); await L.run('true', [], { timeoutMs: 20000 });
    L._proc().stdin.write(J({ op: 'detach', id: 900001, by: Number(process.hrtime.bigint()) / 1e6 + 1000, cmd: 'touch', args: [mark(`${tag}.ran`)], env: {}, log: at, timeoutMs: 20000 }) + '\n'); await sleep(1100); letGo(at);
    const once = gate ? await starts(L, at, `${tag}.next`, 20000) : null; if (gate) fs.writeFileSync(gate, ''); const told = await goesOn(L, at, `${tag}.next`); if (begun) await untilFact(() => fs.existsSync(mark(`${tag}.ran`)), 'the late one\'s program'); return { once: once && (once.error || J(once)), next: told.at(-1), asks: told.length, ran: fs.existsSync(mark(`${tag}.ran`)) }; };
  // …and the moment between, held open: the first one's log is let go and has not landed yet, until the gate stands
  const NEEDS = "const { openStartLog, standing, stands } = require('./child-starter');", gate = path.join(ROOT, 'landed'), HOLDS = `{ const f = require('fs'), real = f.promises.open; let first = true; f.promises.open = async (...a) => { const h = await real.apply(f.promises, a); if (first) { first = false; while (!f.existsSync(${J(gate)})) await new Promise((r) => setTimeout(r, 5)); } return h; }; }\n${NEEDS}`;
  const [l, h, lR] = await Promise.all([tooLate('late'), tooLate('held', { script: MC.write(PROC, anchored(PSRC, NEEDS, HOLDS, 'landing-held'), 'landing-held'), gate }), tooLate('late-red', { script: MC.write(PROC, anchored(PSRC, LATE, '', 'begun-late'), 'begun-late'), begun: true })]);
  ok(l.next === 'started' && !l.ran && lR.ran, 'a log that opens once its asker has heard «unknown»: nothing is begun behind that, and the next start goes on. RED (not asked behind the opening): it is begun', { l, lR });
  ok(h.once === 'LOG_AWAY' && h.next === 'started' && !h.ran, 'a start asked while that opening still lands is told the same word at once, and goes on when it is asked again (asked once alone, a scene here waited for a program that never came)', h);
  console.log('② THE OLD ROAD');
  const fault = path.join(ROOT, 'fault.js'); fs.writeFileSync(fault, 'process.exit(3);\n'); const O = CS.createChildStarter({ script: fault, log: quietLog }); own.push(O); for (let k = 0; k < 2; k++) await O.run('true', [], { timeoutMs: 3000 });
  const o = await two(O, 'old'); ok(O.stats().direct === true && o.a === 'LOG_AWAY' && o.b === true && o.again === 'LOG_AWAY' && o.later.length === 0 && o.once === 1 && o.held === 1, 'the old road, in the hub\'s own process, the same: the log asked once for the two starts, and what it opened later closed again (this suite\'s own end is left)', o);
  console.log('③ THE REDS, AND THE STARTER\'S OWN END');
  const OPENS = "  openStartLog({ log: m.log, mark: m.mark, rotateAt: m.rotateAt }, Number(m.timeoutMs)).then(go, no);\n", SYNC = "  let h = null; try { const fd = require('fs').openSync(String(m.log), 'a'); h = { fd, close: async () => require('fs').closeSync(fd) }; } catch (e) { return no(e); }\n  go(h);\n";
  const R = CS.createChildStarter({ script: MC.write(PROC, anchored(PSRC, OPENS, SYNC, 'on-its-thread'), 'on-its-thread'), log: quietLog, guardMs: 300 }); own.push(R); await R.run('true', [], { timeoutMs: 20000 });   // it is up
  const stuck = pipe('red.stuck'), ra = starts(R, stuck, 'red.a', 500), rb = await starts(R, path.join(ROOT, 'red', 'b.log'), 'red.b', 500); letGo(stuck); await ra;
  ok(rb.started !== true, 'RED: the log opened on the starter\'s own thread: the other storage\'s start has no answer either', rb);
  // (the starter's process holds this one by nothing: a timer does, till its end is seen)
  const ends = async (script, tag) => { const awake = setInterval(() => { }, 1000), E = CS.createChildStarter({ ...(script ? { script } : {}), log: quietLog }), at = pipe(`${tag}.stuck`); await starts(E, at, tag, 300); const p = E.closePipe(), over = new Promise((r) => p.once('exit', () => r('ended')));
    let t; const is = await Promise.race([over, new Promise((r) => { t = setTimeout(() => r('stands'), script ? 1000 : 20000); })]); clearTimeout(t); letGo(at); await over; clearInterval(awake); return is; };
  const LAST = "  if (standing.n) process.kill(process.pid, 'SIGKILL');", e = await ends(null, 'end'), eR = await ends(MC.write(PROC, anchored(PSRC, LAST, '  ', 'no-last-word'), 'no-last-word'), 'end-red');
  ok(e === 'ended' && eR === 'stands', `the hub is gone while a log still stands: the starter ends (${e}). RED: without its last word it waits for the drive (${eR})`, { e, eR });
}

for (const S of own) { try { S.closePipe(); } catch { } } for (const fd of pipes) fs.closeSync(fd);
report();
