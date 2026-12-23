#!/usr/bin/env node
// test-cli-env's ⑬ AND ITS RED CONTROL, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a, 主开发 r5905). An rc's PLAIN background
// program under the person's REAL zsh and REAL bash, asked by the product's own askShell (`-l -i -c`, its session, its bound) under
// stand-in homes: dead after the ask's answer and after the bound's kill. Its seconds are the shells' own bounds: the red control
// (the starter's session option dropped) waits out its answer road's whole 8000 ms ask in each shell — the program it leaves holds
// the shell's output open — and each of its four death waits runs its whole 1500 ms; the legs themselves ask each shell's bound road
// at 1500 ms. That was 28.2 of test-cli-env's 31.3 s at the release 1cf6d2b78 (the never-lined probe 4ed307575, machine 1).
// Everything below is test-cli-env.mjs's own text, in its order, but this head, the imports, the checker (the shared one, with the
// fast file's argument order and its truthiness, a swap refused), the scratch names (this suite's own), the REAL8 shim (bgLegs reads
// its SHELLS only: that line, verbatim), the copy census's floor (one copy) and ⑦'s sleepy reap (no sleepy shell here). The fast
// file pins that this one holds the moved lines (§T there).
// Run: node scripts/test-cli-env-background.mjs
import { scratch } from './scratch.mjs';   // FIRST (主开发 r1845 2, test-architecture §113: the scratch import before every other)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { heldEnds, armEnds } from './lib/held-ends.mjs';   // B-a2fc (主开发 r16009): an end goes by the number AND the start, and its answer is read
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const CHK = checker();   // B-7e49 r3655 (3): a twin takes the shared checker (scripts/lib/check.mjs), never an inline helper of its own
const ok = (n, c, e) => { if (typeof n !== 'string') throw new TypeError(`ok(name, cond): the name is a ${typeof n} — the arguments are swapped`); return CHK.ok(!!c, n, e); };   // test-cli-env's order and truthiness
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const { endKnown, endRest } = heldEnds((name, answer) => ok(name, false, answer));
const BORN = [];   // every program an rc of these legs started, by its number and its start: read again at the end
const DIR = scratch('cli-env-background');   // test-cli-env.mjs's DIR, under this suite's own name
fs.rmSync(DIR, { recursive: true, force: true });

// THE DEATH, MEASURED (主开发 2026-11-20 08:58Z — the .413 cut's box-zone red: «…the shell AND its rc's leftover child are dead» judged
// through ~1 s of 5 ms looks (the deadSoon it replaces), at load 5–6, and both were dead a moment later): the WALL CLOCK bounds the wait
// (DEATH_MS), and
// the answer is how many ms after `t0` the process was gone (a zombie counts gone) — null = still alive at the bound
const DEATH_MS = 5000;
// r1649 (the load row — B-1217's class; seen red at 4861f5e5c-20261121204803-both, the box zone, machine 1: «child … ALIVE 5000 ms
// after the bound answered», the shell dead at 0 ms): a SIGKILLed task dies when the kernel next RUNS it, and on a loaded test
// machine a task in uninterruptible sleep can stay past any bound with the kill already delivered. The PRODUCT's act is the
// kill (the shell, then its session's group); the kernel's scheduling is not. So a death is judged GONE, or SIGKILL PENDING (its
// /proc status holds signal 9 in SigPnd or ShdPnd: the kill reached it), waited for under the same bound; a task that is neither
// is said with its state, its process group and its session — a group other than the probe's own is the product's fault, named
const KILL_BIT = 1n << 8n;   // signal 9 (SIGKILL) in a /proc pending mask
const killPending = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/status`, 'utf8'); return ['SigPnd', 'ShdPnd'].some((k) => { const m = st.match(new RegExp('^' + k + ':\\s*([0-9a-f]+)', 'm')); return !!m && (BigInt('0x' + m[1]) & KILL_BIT) !== 0n; }); } catch { return false; } };
const taskFacts = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); return { state: f[0], pgrp: Number(f[2]), session: Number(f[3]), killPending: killPending(pid) }; } catch { return { state: 'gone' }; } };
const KILLED_NOT_RUN = new Set();   // the pids whose wait ended on a pending SIGKILL (the kill delivered, the kernel had not run them yet)
// r5613 (主开发 2026-11-28 — the fourth candidate's once-red at LOW load, machine 1's box zone: «child … ALIVE 5000 ms after the bound
// answered … (state gone …)»: not gone and no SIGKILL pending through the whole wait, GONE a moment later): THE WAIT SAYS ITS OWN LOOKS.
// Each look of a pid's wait is kept (the first twenty, then the last): ms after the bound's answer, the task's state, whether the
// kernel marks it EXITING (PF_EXITING, 0x4 in /proc/<pid>/stat's flags: the task took a fatal signal and is on its exit path — a
// state the old words read as «never signalled»), a pending SIGKILL, its process group and session — said at a red, the verdict
// and the bound unchanged
const PF_EXITING = 0x4;
const LOOKS = new Map();   // pid → { first: [the first twenty looks], last, n, lastMs }
const looksOf = (pid) => { const l = LOOKS.get(pid); return l ? `${l.n} looks; the first ${l.first.length}: ${l.first.join(' · ')}${l.n > l.first.length ? ` … the last: ${l.last}` : ''}` : 'no looks'; };
// ONE READ DECIDES EACH LOOK (r5613's PLACEMENT, 2026-11-28 — the red printed its words at 5c986db0d-20261128041155c-both: the only
// look found a KILLED ZOMBIE «+1 Z EXITING KILL-PENDING», the wait's loop read «ended», then a SECOND read of the same look said
// alive with nothing pending — the zombie's reaper releasing it (state X for an instant), which `alive` counted alive — and the wait
// answered «alive» for a task the kill had ended; the line then said «ALIVE 5000 ms» from the constant, the facts a moment later
// «gone»: the once-red of 6303f0aac and of 6931b7c9b). Each look is ONE /proc read of the task (its stat, then its status) and the
// verdict is that look's: gone (unreadable, Z or X), or its SIGKILL pending — never read again after the loop
const readTask = (pid) => { let st; try { st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); } catch { return { gone: true, state: 'gone' }; } const f = st.slice(st.lastIndexOf(')') + 2).split(' '); const state = f[0]; if (state === 'Z' || state === 'X') return { gone: true, state, flags: Number(f[6]), pgrp: f[2], sid: f[3] }; return { gone: false, state, flags: Number(f[6]), pgrp: f[2], sid: f[3], pending: killPending(pid) }; };
const diedWithin = async (pid, t0, bound = DEATH_MS) => {
  if (!(pid > 1)) return null;
  const L = { first: [], last: '', n: 0, lastMs: 0 }; LOOKS.set(pid, L);
  for (;;) {
    const ms = Date.now() - t0, t = readTask(pid);
    const x = t.state === 'gone' ? `+${ms} gone` : `+${ms} ${t.state}${(t.flags & PF_EXITING) ? ' EXITING' : ''}${t.pending ? ' KILL-PENDING' : ''} pg ${t.pgrp} sid ${t.sid}`;
    L.n++; L.last = x; L.lastMs = ms; if (L.first.length < 20) L.first.push(x);
    if (t.gone) return ms;
    if (t.pending) { KILLED_NOT_RUN.add(pid); return ms; }
    if (ms >= bound) return null;
    await new Promise((r) => setTimeout(r, 10));
  }
};

/** what a stand-in home's rc wrote of its program and of the second one of the bound's rc: [number, start, its own sleep length] */
const HOMES = new Map(), num = (f) => { try { return Number(fs.readFileSync(f, 'utf8').trim()) || 0; } catch { return 0; } };
const bornAt = (h, n) => [['bg', n], ['fg', n + 50]].map(([k, len]) => [num(path.join(h, k + '.pid')), num(path.join(h, k + '.start')), len]).filter(([pid]) => pid > 1);
// every road out (主开发 r16427), for a home whose programs are not ended yet. LIMIT: a stop before the rc wrote a number leaves that shell and its sleep. A number with no start: the shell's group kill took it before its start was read; gone, or that kill pending, needs no end
armEnds(() => { for (const [h, n] of HOMES) for (const [pid, start, len] of bornAt(h, n)) { const t = readTask(pid); if (start || !(t.gone || t.pending)) endKnown({ pid, starttime: start || null }, `the rc's own sleep ${len}`); } });

const CLI = require(path.join(REPO, 'src/server/cli-cmd.js'));
const REAL8 = (() => {   // test-cli-env.mjs's REAL8 holds ⑧'s shapes too; bgLegs reads only its SHELLS — that line, verbatim:
  const SHELLS = [['zsh', ['/usr/bin/zsh', '/bin/zsh'].find((p) => fs.existsSync(p))], ['bash', ['/bin/bash', '/usr/bin/bash'].find((p) => fs.existsSync(p))]].filter(([, p]) => p);
  return { SHELLS };
})();
const M = mutantCopies('cli-env-background', REPO);   // test-cli-env.mjs's copy set, under this suite's own name

let sleepyChain = Promise.resolve();
const sleepyTurn = (f) => (sleepyChain = sleepyChain.then(f, f));   // the sleepy rc writes ONE pair of pid files: its mutants take turns
// ⑬ AN RC's PLAIN BACKGROUND PROGRAM UNDER THE PERSON's REAL SHELLS (主开发 r5617): a person's rc that starts ONE program with an
// ampersand and nothing more (`prog &`), asked by the product's OWN askShell (`-l -i -c`, its session, its bound) in REAL zsh and
// REAL bash under stand-in homes. MEASURED FIRST (the never-lined probe da70add3b, machine 1, the box zone, 2026-11-28): asked that
// way — no terminal behind it — both shells run WITHOUT job control (`$-` holds no m), so the program stays in the shell's process
// group, and the product's group kill ends it, at the shell's exit (the answer) and at the bound's kill. THE LAW, PINNED: an rc's
// plain background program does not outlive the look — its group is the shell's, and it is dead (gone, or its SIGKILL pending)
// after the ask's answer AND after the bound's kill; each line prints the facts (job control, the shell, the program, its group,
// its looks). A program that makes a session of its own (a daemon) is NOT this measure (the person's, left alone). Its red: ⑦'s
// «session not signalled» mutant, run on these legs too.
async function bgLegs(mod, { deathMs = DEATH_MS } = {}) {
  const out = [], leg = (name, pass, detail) => out.push({ name, pass: !!pass, detail });
  const txt = (f) => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return '(none written)'; } };
  // by the number AND the start its own rc wrote; a program the shell's group kill took before its start was read is over, or that kill is on its way: waited for
  const reap = async (pid, start, n) => { const id = { pid, starttime: start || null }, what = `the rc's own sleep ${n}`; if (!start && (await diedWithin(pid, Date.now())) !== null) return; BORN.push([id, what]); endKnown(id, what); };
  let k = 0;
  for (const [sn, sp] of REAL8.SHELLS) {
    const F2 = {};
    for (const road of ['answer', 'bound']) {
      const n = 7000 + (process.pid % 997) * 4 + (++k);   // the program's own sleep length names it in /proc (never another's)
      const h = path.join(DIR, 'homes', `bg-${sn}-${road}-${deathMs}`); fs.rmSync(h, { recursive: true, force: true }); fs.mkdirSync(h, { recursive: true });
      // the rc: its shell's pid, its job-control flag, ONE plain background program (its pid, its group read at once); the bound's
      // rc then never returns (it waits on a second program, killed with the group)
      const rc = `echo $$ > "$HOME/sh.pid"; case $- in *m*) echo on;; *) echo off;; esac > "$HOME/jc"; sleep ${n} & echo $! > "$HOME/bg.pid"; cut -d' ' -f5 /proc/$!/stat > "$HOME/bg.pgrp"; cut -d' ' -f22 /proc/$!/stat > "$HOME/bg.start"`
        + (road === 'bound' ? `; sleep ${n + 50} & echo $! > "$HOME/fg.pid"; cut -d' ' -f22 /proc/$!/stat > "$HOME/fg.start"; wait` : '');
      fs.writeFileSync(path.join(h, '.zshenv'), 'skip_global_compinit=1\n');
      for (const f of ['.zshrc', '.bash_profile']) fs.writeFileSync(path.join(h, f), rc + '\n');
      HOMES.set(h, n); const env = { HOME: h, PATH: '/usr/bin:/bin', USER: process.env.USER || 'u', LOGNAME: process.env.LOGNAME || 'u', LANG: 'C.UTF-8' };
      let a = null, at = 0;
      for (const bound of road === 'bound' ? [1500, 6000] : [8000]) {   // a slow start that wrote no program pid inside the first bound is asked again
        for (const f of ['sh.pid', 'bg.pid', 'bg.pgrp', 'bg.start', 'fg.pid', 'fg.start', 'jc']) fs.rmSync(path.join(h, f), { force: true });
        a = await mod.askShell('vs-bg-none', { shell: sp, env, timeoutMs: bound }); at = Date.now();
        if (num(path.join(h, 'bg.pid')) > 1) break;
      }
      const shp = num(path.join(h, 'sh.pid')), bgp = num(path.join(h, 'bg.pid')), pg = num(path.join(h, 'bg.pgrp')), jc = txt(path.join(h, 'jc'));
      const d = bgp > 1 ? await diedWithin(bgp, at, deathMs) : null;
      F2[road] = { a: `${a.kind}${a.why ? ':' + a.why : ''}`, jc, shp, bgp, pg, d, looks: bgp > 1 ? looksOf(bgp) : 'no program pid written' };
      for (const b of bornAt(h, n)) await reap(...b); HOMES.delete(h);
    }
    const A = F2.answer, B = F2.bound;
    const said = (x) => `answer ${x.a} · job control ${x.jc} · shell ${x.shp} · program ${x.bgp} in group ${x.pg} (${x.pg === x.shp ? "the shell's" : 'NOT the shell\'s'}) · ${x.d === null ? `ALIVE ${deathMs} ms after the answer` : `dead ${x.d} ms after the answer${KILLED_NOT_RUN.has(x.bgp) ? ' (its SIGKILL pending)' : ''}`} · looks ${x.looks}`;
    leg(`⑬ ${sn}: an rc's PLAIN background program does not outlive the look — in the shell's process group (job control ${A.jc} / ${B.jc}), dead after the ask's ANSWER (${A.d === null ? 'ALIVE' : A.d + ' ms'}) and after the BOUND's kill (${B.d === null ? 'ALIVE' : B.d + ' ms'})`,
      A.bgp > 1 && B.bgp > 1 && A.pg === A.shp && B.pg === B.shp && A.d !== null && B.d !== null && B.a === 'unanswered:timeout', `ANSWER: ${said(A)} — BOUND: ${said(B)}`);
  }
  return out;
}

const SEVEN = (() => {
  const cc = read('src/server/cli-cmd.js');
  const MUT = [
    ['session not signalled, on ⑬ (r5617: the rc\'s plain background program under real zsh / bash outlives the look)', " session: { cwd: home } };\n", ' };\n', (m) => sleepyTurn(() => bgLegs(m, { deathMs: 1500 })), /PLAIN background program/],   // 1.5 s: the shell is gone at once, a child nobody signalled lives on (sleep 60) — the real leg keeps DEATH_MS
  ];
  const runs = MUT.map(([label, from, to, legs]) => cc.includes(from)
    ? legs(M.load('src/server/cli-cmd.js', editAnchor(cc, from, to, "src/server/cli-cmd.js"), label.split(' ')[0].replace(/[^a-z]/g, ''))).then((rs) => rs.filter((r) => !r.pass).map((r) => r.name))
    : Promise.resolve(null));
  return { MUT, reds: Promise.all(runs) };
})();

console.log('⑦ mutants of the shell rung (patched copies outside the tree, judged side by side)');
{
  const { MUT } = SEVEN;
  const reds = await SEVEN.reds;
  MUT.forEach(([label, , , , want], i) => {
    if (!ok(`mutant «${label}»: its line exists in cli-cmd.js`, reds[i] !== null)) return;
    const red = reds[i];
    ok(`mutant «${label}» ⇒ RED (${red.length} red: ${red.slice(0, 2).join(' | ').slice(0, 160)})`, red.some((n) => want.test(n)), red.join(' | ').slice(0, 300));
  });
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1 })) ok(r.name, r.pass, r.detail);   // a FLOOR: the ⑬ control's one copy
}

console.log('⑬ an rc\'s PLAIN background program under the person\'s REAL zsh / bash (主开发 r5617) — the product\'s own ask, stand-in homes');
for (const r of await sleepyTurn(() => bgLegs(CLI))) ok(r.name, r.pass, r.detail);

{ const rest = await endRest(BORN, { ms: DEATH_MS }); ok(`B-a2fc: the ${rest.held} programs these rcs started are over, each read by its number and its start`, rest.ok && rest.held > 0, rest); }
CHK.report();
