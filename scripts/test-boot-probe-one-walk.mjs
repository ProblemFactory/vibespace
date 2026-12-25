#!/usr/bin/env node
// THE BOOT PROBE's ONE WALK (lane hub-loop-stalls, 主开发 r10662 (b), r10686; src/server/boot-restore.js probeSockets). fuser reads
// every process's descriptors, and the boot asked it once a survivor: on a placed table (10 414 tasks, 230 438 descriptors, machine 1,
// 2026-12-09) the pass took 11.8 s over 56 survivors; ONE fuser over all 56 took 756 ms — the time of one. So the pass asks ONE
// `fuser -a -v` over every socket and ONE `pgrep -a -f` over those no process holds. The laws, each a leg beside its RED:
//   ① ONE WALK, TODAY's VERDICTS: a placed table of twenty survivors (eight a process holds, six only a command line names, six
//      nobody's) — the tip starts fuser ONCE and pgrep ONCE, and every verdict is today's pass's over the same table. RED today's pass
//      planted back (scripts/lib/probe-walk-fakes.mjs todaysPass): one walk a survivor and a second one for each not held (32).
//   ② NO ANSWER RETIRES NOBODY: (a) a placed SLOW WALKER (a fuser that waits — never load) past the walk's own bound: every survivor
//      unanswered, adopted alive and probe-pending, none retired; the walker was the hub's own child, ended at its bound by the hub's
//      handle, and nothing else was ended (the bystander alive — what that witness proves: the walker is ended through the child's own
//      handle) — RED (r10889 T2) a copy reading a call with no answer as «nobody»: live sockets retired. (b) THE CEILING
//      UNDER THE PASS's CAP: a bound past the cap ends at the cap's moment — RED a copy whose walk does not stop at the cap: the walker
//      outlives the pass. (c) A walk that FAILS (the tool's own fault, 2): every survivor unanswered, no second rung asked — RED the same
//      copy: retired. (d) A walk
//      that LEAVES NAMES OUT: those survivors unanswered and kept, the named ones settled — RED a copy reading a left-out name as
//      «nobody»: live sockets retired.
//   ③ A NAME's VERDICT BY AN EXACT COMPARISON OF THAT NAME: (a) the PURE reads (fuserBlocks, pgrepHeld) over placed answers — a name
//      that begins another, a word of the tool's own, a name left out, this hub's own attach clients — RED (r10889 T2) a one-point copy
//      whose block opens on a name that only BEGINS the line (the whole name and its colon dropped); (b) THE REAL TOOLS over sockets
//      whose folder holds a dot, a plus, a bracket and a blank: a file this process holds (fuser), a process whose command line names a
//      socket exactly (pgrep), and a DECOY whose command line only the raw pattern of a third socket would match — alive, alive, dead.
//      RED today's pass over the same scene: the true holder missed (its raw pattern reads the plus and the bracket) and the decoy taken.
//   ④ A LIST THE CALL CANNOT CARRY IS SPLIT, OR LEFT BY NAME — NEVER CUT IN SILENCE: walkCalls (PURE) at a small size; a socket folder
//      whose name is not printable ASCII: no walk started, every survivor unanswered, said once.
//   ⑤ THE ANSWER's SIZE: a placed answer of the measure's shape (56 names, 52 rows) and of 2 000 names — its bytes and its read,
//      PRINTED (never judged).
//   ⑥ (r10889 T1) LAW 1 IN THE RE-PROBE: a survivor the pass left pending is asked again after the listen; a first rung with NO answer
//      is no answer there too — its socket stays pending (asked again at the re-probe's own next turn), never retired on the second rung's
//      «none». RED the release's two rungs planted back (the second rung's «none» stands after a silent first): retired. RED (r10987) the
//      re-probe's exception widened to any «no answer»: retired.
//   ⑦ (r10889 T3) THE SECOND RUNG's «NONE» ONLY A CLEAN ONE: a pgrep that exits 1 with its usage text (a tool that does not know the flag)
//      is no answer — in the walk and in the re-probe; RED a copy taking it as «none»: retired.
//   ⑧ (主开发 r10987) A RUNG THAT IS NOT THERE IS NOT A RUNG THAT DID NOT ANSWER: at the re-probe a first rung whose program is NOT FOUND lets
//      the second rung answer — a clean «none» recorded stopped at its first try, a «found» kept (RED the exception dropped: pending after
//      five tries); both rungs missing: no answer; the ladder's reader with fuser missing: no answer, nothing ended (RED the exception
//      passed there too: «nobody»); `programMissing` reads the start's own ENOENT only.
// Run: node scripts/test-boot-probe-one-walk.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { todaysPass } from './lib/probe-walk-fakes.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string — the arguments are swapped'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const until = async (fn, ms) => { const end = Date.now() + ms; while (!fn() && Date.now() < end) await sleep(20); return fn(); };

// what this suite starts is ended at its exit: each process it spawned by its own handle (a no-op once it ended); each walker the hub
// started (this process: the hub is in-process) by the identity read when it was found (its birth: never a number alone)
const kids = [], walkers = [];
const endWalker = (w) => { if (w && w.id) endId(w.id, 'SIGKILL'); };   // only while it is still that very process (its birth read when found)
process.on('exit', () => { for (const k of kids) { try { if (k.exitCode === null && k.signalCode === null) k.kill('SIGKILL'); } catch { } } for (const w of walkers) endWalker(w); });
const ROOT = scratch('boot-probe-one-walk');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('boot-probe-one-walk', REPO);
const PATH0 = process.env.PATH;
const realBin = (b) => PATH0.split(':').map((d) => path.join(d, b)).find((f) => { try { fs.accessSync(f, fs.constants.X_OK); return true; } catch { return false; } });
const REAL_FUSER = realBin('fuser'), REAL_PGREP = realBin('pgrep');
const BRP = path.join(REPO, 'src/server/boot-restore.js');
const brSrc = fs.readFileSync(BRP, 'utf8');
const BR = require(BRP);
const TLS = require(path.join(REPO, 'src/server/tls.js'));
const W = BR.oneWalk || {};
/** a red copy of the product: its anchor met ONCE, or this suite's own red row names it */
const copyWith = (from, to, tag) => { const n = brSrc.split(from).length - 1; ok(n === 1, `ANCHOR (src/server/boot-restore.js, ${tag}): ${JSON.stringify(from).slice(0, 110)} — found ${n} times, one meant`); return require(M.write('src/server/boot-restore.js', brSrc.replace(from, to), tag)); };

// ── a scratch hub over a scratch data dir (test-boot-probes' instance, its shape) ──
function instance(BRm, d) {
  const SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  for (const x of [SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
  const metaFile = (s) => path.join(META, s + '.json');
  const activeSessions = new Map(), notes = [];
  const api = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: (id, sp, s) => { s.pty = null; }, setupSessionPty: () => { },
    readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(metaFile(s), 'utf8')); } catch { return {}; } },
    writeSessionMeta: (s, m) => fs.writeFileSync(metaFile(s), JSON.stringify(m)), deleteSessionMeta: (s) => { try { fs.unlinkSync(metaFile(s)); } catch { } },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { },
    getHosts: () => null, getDialBridge: () => null, getExitProxy: () => ({ onSessionEnd: () => { } }), note: (l) => notes.push(l), retireWaitMs: 500 });
  const add = (n) => {
    const sock = `cw-${n}-${1760480000000 + n * 1000}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(metaFile(sock), JSON.stringify({ webuiSessionId: id, name: `shell ${n}`, cwd: '/srv/work/app', backend: 'shell', mode: 'terminal', createdAt: 1760480000000 + n * 1000 }));
    fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ mode: 'terminal' })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
    return { n, sock, id, sockPath: path.join(SOCK, sock), meta: metaFile(sock) };
  };
  return { api, activeSessions, notes, add, SOCK };
}
/** fake programs first on PATH, env knobs set — only while `fn` runs; the console's lines kept */
async function withEnv({ bin = null, env = {} }, fn) {
  const keep = { PATH: process.env.PATH }; for (const k of Object.keys(env)) keep[k] = process.env[k];
  const lines = [], log = console.log, warn = console.warn;
  console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' '));
  if (bin) process.env.PATH = bin + ':' + PATH0;
  for (const [k, v] of Object.entries(env)) process.env[k] = v;
  try { return { r: await fn(), lines }; }
  finally { console.log = log; console.warn = warn; for (const [k, v] of Object.entries(keep)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
}
const binOf = (tag, progs) => { const b = path.join(ROOT, 'bin-' + tag); fs.mkdirSync(b, { recursive: true }); for (const [name, text] of Object.entries(progs)) fs.writeFileSync(path.join(b, name), text, { mode: 0o755 }); return b; };
const calls = (log) => { try { return fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => l.split(' ')[0]); } catch { return []; } };
const signals = []; const realKill = process.kill.bind(process);
process.kill = (pid, sig) => { if (sig !== 0 && sig !== undefined) signals.push([pid, sig]); return realKill(pid, sig); };

try {
  console.log('① ONE WALK over a placed table — today\'s verdicts');
  {
    // the table: F = a process holds the socket (fuser's row), P = only a command line names it (pgrep's line), none = nobody's
    const kind = (n) => (n <= 8 ? 'F' : n <= 14 ? 'P' : '-');
    const scene = (BRm, tag) => {
      const X = instance(BRm, path.join(ROOT, 'table-' + tag)), socks = [];
      for (let n = 1; n <= 20; n++) socks.push(X.add(n));
      const T = path.join(ROOT, `table-${tag}.txt`), LOG = path.join(ROOT, `calls-${tag}.log`);
      fs.writeFileSync(T, socks.map((s) => `${kind(s.n)} ${s.sock}`).join('\n') + '\n');
      const head = `#!/bin/sh\nT=${JSON.stringify(T)}\nS=${JSON.stringify(X.SOCK)}\n`;
      const bin = binOf(tag, {
        fuser: head + String.raw`echo "fuser $#" >> ` + JSON.stringify(LOG) + '\n' + String.raw`if [ "$1" = -a ]; then shift 2; rc=1
  for n; do if grep -qxF "F $(basename "$n")" "$T"; then printf '%s:  user  F.... dtach\n' "$n" >&2; printf ' 4343'; rc=0; else printf '%s:\n' "$n" >&2; fi; done
  echo; exit $rc
fi
for a; do last=$a; done
grep -qxF "F $(basename "$last")" "$T" && { echo 4343; exit 0; }; exit 1
`,
        pgrep: head + String.raw`echo "pgrep $#" >> ` + JSON.stringify(LOG) + '\n' + String.raw`if [ "$1" = -a ]; then rc=1
  while read -r k b; do [ "$k" = P ] || continue; case "$3" in *"$b"*) printf '4344 dtach -A %s/%s -Ez sh\n' "$S" "$b"; rc=0;; esac; done < "$T"
  exit $rc
fi
for a; do last=$a; done
grep -qxF "P $(basename "$last")" "$T" && { echo 4344; exit 0; }; exit 1
`,
      });
      return { X, socks, bin, LOG };
    };
    const TP = todaysPass(brSrc);
    ok(TP.found, 'the RED copy: the one walk\'s block and its place in the race are each found once (todaysPass)');
    const TODAY = require(M.write('src/server/boot-restore.js', TP.text, 'todays-pass'));
    const verdicts = (out, socks) => socks.map((s) => `${s.n}:${out.alive.get(s.sock)}`).join(' ');
    const tip = scene(BR, 'tip'), old = scene(TODAY, 'today');
    const { r: tOut } = await withEnv({ bin: tip.bin, env: { VIBESPACE_PROBE_CAP_MS: '10000' } }, () => tip.X.api.probeSockets());
    const { r: oOut } = await withEnv({ bin: old.bin, env: { VIBESPACE_PROBE_CAP_MS: '10000' } }, () => old.X.api.probeSockets());
    const tc = calls(tip.LOG), oc = calls(old.LOG);
    const want = tip.socks.map((s) => `${s.n}:${kind(s.n) !== '-'}`).join(' ');
    ok(tc.filter((c) => c === 'fuser').length === 1 && tc.filter((c) => c === 'pgrep').length === 1 && tc.length === 2,
      `THE TIP WALKS ONCE: fuser ${tc.filter((c) => c === 'fuser').length}, pgrep ${tc.filter((c) => c === 'pgrep').length} for twenty survivors (the second over the twelve no process holds)`, tc);
    ok(verdicts(tOut, tip.socks) === want && tOut.unanswered.size === 0 && !tOut.capped, `each verdict from its own line: ${verdicts(tOut, tip.socks)}`, { got: verdicts(tOut, tip.socks), want, unanswered: [...tOut.unanswered] });
    ok(verdicts(oOut, old.socks) === verdicts(tOut, tip.socks) && oOut.unanswered.size === 0, 'TODAY\'s VERDICTS: the same table through today\'s pass reads every survivor the same', { today: verdicts(oOut, old.socks) });
    ok(tip.socks.filter((s) => kind(s.n) === '-').every((s) => tOut.deadFacts.has(s.sock)) && tOut.deadFacts.size === 6, `a dead socket's run's own facts read with its «dead», as before (${tOut.deadFacts.size} of the six)`);
    ok(oc.filter((c) => c === 'fuser').length === 20 && oc.filter((c) => c === 'pgrep').length === 12,
      `RED (today's pass planted back): ${oc.filter((c) => c === 'fuser').length} fuser and ${oc.filter((c) => c === 'pgrep').length} pgrep — one walk of the table a survivor, and a second for each no process holds`, oc.length);
  }

  console.log('② NO ANSWER RETIRES NOBODY');
  const NOANS_NOBODY = copyWith('    if (noAnswer(r)) continue;\n    for (const [n, v] of fuserBlocks(', '    if (noAnswer(r)) { for (const n of call) got.set(n, false); continue; }\n    for (const [n, v] of fuserBlocks(', 'no-answer-read-as-nobody');
  {
    const PF = path.join(ROOT, 'walker-pid');
    // a program that WAITS (never load): it says its pid and its parent, then sleeps
    const slowBin = binOf('slow', { fuser: `#!/bin/sh\necho "$$ $PPID" > ${JSON.stringify(PF)}\nexec sleep 30\n`, pgrep: '#!/bin/sh\nexit 1\n' });
    const walker = () => { try { const [p, pp] = fs.readFileSync(PF, 'utf8').trim().split(' ').map(Number); return p > 1 ? { pid: p, ppid: pp, id: idOf(p) } : null; } catch { return null; } };
    // (a) past the walk's own bound
    {
      fs.rmSync(PF, { force: true });
      const X = instance(BR, path.join(ROOT, 'slow')); const socks = [1, 2, 3, 4, 5, 6].map((n) => X.add(n));
      const by = spawn('sleep', ['60'], { stdio: 'ignore' }); kids.push(by);
      const s0 = signals.length, t0 = Date.now();
      const { r: out } = await withEnv({ bin: slowBin, env: { VIBESPACE_ONE_WALK_MS: '700', VIBESPACE_PROBE_CAP_MS: '6000' } }, () => X.api.probeSockets());
      const ms = Date.now() - t0, w = walker(); if (w) walkers.push(w);
      ok(!out.capped && out.unanswered.size === 6 && [...out.unanswered.values()].every((q) => q === 'fuser'),
        `a walker past the walk's own bound (700 ms): the pass ends at the bound, never at the cap (capped: ${out.capped}; ${ms} ms, said) — every survivor unanswered (fuser)`, { ms, capped: out.capped, unanswered: [...out.unanswered] });
      const gone = !!w && await until(() => !alive(w.pid), 2 * TLS.KILL_AFTER_MS);
      ok(!!w && w.ppid === process.pid && gone, `the walker was the hub's own child (its parent ${w && w.ppid}, the hub ${process.pid}), ended at its bound by the hub's own handle`, w);
      ok(signals.length === s0 && alive(by.pid), 'NOTHING ELSE IS ENDED: the bystander of the suite\'s still runs (what this witness proves — the walker is ended through the child\'s own handle, which no signal of this process carries)', signals.slice(s0));
      const t = await withEnv({}, () => X.api.restoreSessions());
      const pend = X.api.probePending();
      ok(X.activeSessions.size === 6 && socks.every((s) => pend.has(s.sock) && fs.existsSync(s.sockPath) && fs.existsSync(s.meta)) && !t.lines.some((l) => /Dead socket/.test(l)),
        'NONE RETIRED: all six adopted alive and probe-pending (asked again after the listen), every socket and record in place', { live: X.activeSessions.size, pend: [...pend.keys()] });
      by.kill('SIGKILL');
      // RED (r10889 T2): a copy reading a call with NO answer as «nobody» for its names — the second rung then reads its «none»
      const R = instance(NOANS_NOBODY, path.join(ROOT, 'slow-red')); const rs = [1, 2, 3].map((n) => R.add(n));
      fs.rmSync(PF, { force: true });
      await withEnv({ bin: slowBin, env: { VIBESPACE_ONE_WALK_MS: '700', VIBESPACE_PROBE_CAP_MS: '6000' } }, () => R.api.probeSockets());
      const rw = walker(); if (rw) walkers.push(rw);
      await withEnv({}, () => R.api.restoreSessions());
      ok(rs.every((x) => !fs.existsSync(x.sockPath)), `RED (a copy reading a call with no answer as «nobody»): the walker past its bound, and every live socket retired (${rs.filter((x) => !fs.existsSync(x.sockPath)).length} of 3)`);
    }
    // (b) the walk's bound is a ceiling UNDER the pass's cap: a bound past the cap ends at the cap's moment
    {
      const run = async (BRm, tag) => {
        fs.rmSync(PF, { force: true });
        const X = instance(BRm, path.join(ROOT, 'ceil-' + tag)); for (let n = 1; n <= 3; n++) X.add(n);
        const t0 = Date.now();
        const { r: out } = await withEnv({ bin: slowBin, env: { VIBESPACE_ONE_WALK_MS: '60000', VIBESPACE_PROBE_CAP_MS: '900', VIBESPACE_PROBE_MORE_MS: '200' } }, () => X.api.probeSockets());
        const ms = Date.now() - t0;
        await until(() => !!walker(), 1000);
        const w = walker(); if (w) walkers.push(w);
        const goneBy = 900 + 2 * TLS.KILL_AFTER_MS + 300;
        await until(() => !!w && !alive(w.pid), Math.max(0, goneBy - (Date.now() - t0)));
        return { ms, out, w, gone: !!w && !alive(w.pid), at: Date.now() - t0 };
      };
      const tip = await run(BR, 'tip');
      ok(tip.out.unanswered.size === 3 && tip.gone, `a walk bound of 60 s under a cap of 900 ms: the pass ends by ${tip.ms} ms and its walker is gone by ${tip.at} ms — no walk outlives the pass`, { ms: tip.ms, gone: tip.gone });
      const PAST = copyWith('    const until = Date.now() + capMs;', '    const until = Infinity;', 'walk-past-the-cap');
      const red = await run(PAST, 'red');
      ok(red.out.capped && !!red.w && !red.gone, `RED (a copy whose walk does not stop at the cap): the pass ends at its cap (${red.ms} ms) but its walker still runs at ${red.at} ms`, { ms: red.ms, gone: red.gone });
      if (red.w) endWalker(red.w);   // the hub's own child (this process), ended by its identity
    }
    // (c) a walk that FAILS: the tool's own fault (2)
    {
      const LOG = path.join(ROOT, 'calls-fault.log');
      const bin = binOf('fault', { fuser: `#!/bin/sh\necho fuser >> ${JSON.stringify(LOG)}\necho 'fuser: a fault of its own' >&2\nexit 2\n`, pgrep: `#!/bin/sh\necho pgrep >> ${JSON.stringify(LOG)}\nexit 1\n` });
      const X = instance(BR, path.join(ROOT, 'fault')); const socks = [1, 2, 3, 4].map((n) => X.add(n));
      const { r: out } = await withEnv({ bin }, () => X.api.probeSockets());
      await withEnv({}, () => X.api.restoreSessions());
      ok(out.unanswered.size === 4 && calls(LOG).join() === 'fuser' && X.activeSessions.size === 4 && socks.every((s) => fs.existsSync(s.sockPath)),
        'a walk that FAILS (exit 2): every survivor unanswered and adopted, no second rung asked, nothing retired', { unanswered: [...out.unanswered], calls: calls(LOG) });
      const R = instance(NOANS_NOBODY, path.join(ROOT, 'fault-red')); const rs = [1, 2, 3, 4].map((n) => R.add(n));
      await withEnv({ bin }, () => R.api.probeSockets());
      await withEnv({}, () => R.api.restoreSessions());
      ok(rs.every((x) => !fs.existsSync(x.sockPath)), `RED (the same copy: a failed walk read as «nobody»): every socket retired (${rs.filter((x) => !fs.existsSync(x.sockPath)).length} of 4)`);
    }
    // (d) a walk that LEAVES NAMES OUT: the named settle, the rest stay
    {
      const odd = String.raw`#!/bin/sh
if [ "$1" = -a ]; then shift 2; for n; do case "$(basename "$n")" in cw-1-*|cw-3-*|cw-5-*) printf '%s:\n' "$n" >&2;; esac; done; exit 1; fi
exit 1
`;
      const bin = binOf('leaves', { fuser: odd, pgrep: '#!/bin/sh\nexit 1\n' });
      const scene = async (BRm, tag) => {
        const X = instance(BRm, path.join(ROOT, 'leaves-' + tag)); const socks = [1, 2, 3, 4, 5, 6].map((n) => X.add(n));
        const { r: out } = await withEnv({ bin }, () => X.api.probeSockets());
        await withEnv({}, () => X.api.restoreSessions());
        return { X, socks, out, kept: socks.filter((s) => fs.existsSync(s.sockPath)).map((s) => s.n).join(' ') };
      };
      const tip = await scene(BR, 'tip');
      ok(tip.kept === '2 4 6' && [2, 4, 6].every((n) => tip.out.unanswered.has(tip.socks[n - 1].sock)) && [1, 3, 5].every((n) => tip.out.alive.get(tip.socks[n - 1].sock) === false),
        `a walk that LEAVES NAMES OUT (three of six printed, none held): the three it named are settled dead and retired; the three it left out are unanswered and kept (${tip.kept})`, { kept: tip.kept, unanswered: [...tip.out.unanswered] });
      const RED = copyWith('        if (v === undefined) continue;   // no answer for it: unanswered (alive, asked again)', '        if (v === undefined) { none.push(sf); continue; }', 'left-out-read-as-nobody');
      const red = await scene(RED, 'red');
      ok(red.kept === '', `RED (a copy reading a left-out name as «nobody»): every socket retired — the three no walk answered among them (kept: ${red.kept || 'none'})`, { kept: red.kept });
    }
  }

  console.log('③ A NAME\'s VERDICT BY AN EXACT COMPARISON OF THAT NAME');
  {
    // (a) the PURE reads over placed answers
    const A = '/d/a b/sockets/cw-1-1760480001000', AX = A + ' x', B = '/d/a b/sockets/cw-2-1760480002000', C = '/d/a b/sockets/cw-3-1760480003000';
    const text = ['                     USER        PID ACCESS COMMAND', `${AX}:          user  F.... dtach`, `${A}:`, 'Specified filename /d/elsewhere does not exist.', `${B}:`, '                     user  F.... dtach', ''].join('\n');
    const fb = W.fuserBlocks ? W.fuserBlocks(text, [A, AX, B, C]) : new Map();
    ok(fb.get(AX) === true && fb.get(A) === false && fb.get(B) === true && !fb.has(C),
      'fuserBlocks: each name by its WHOLE name and colon (a name that begins another is not taken for it), a row on its line or under it, a word of the tool\'s own owns no row, a name with no line of its own: no entry (no answer)', Object.fromEntries(fb));
    {   // RED (r10889 T2): ONE POINT of the rule — the block opens on the first name that only BEGINS the line (the whole name and its colon dropped)
      const HEAD = "if (line && !/^\\s/.test(line)) for (let c = line.indexOf(':'); c > 0; c = line.indexOf(':', c + 1)) { const nx = line[c + 1]; if ((nx === undefined || nx === ' ' || nx === '\\t') && want.has(line.slice(0, c))) head = line.slice(0, c); }";
      const BEGINS = copyWith(HEAD, "if (line && !/^\\s/.test(line)) for (const n of want) if (head === null && line.startsWith(n)) head = n;", 'name-only-begins-the-line');
      const rb = BEGINS.oneWalk.fuserBlocks(text, [A, AX, B, C]);
      ok(rb.get(A) === true && !rb.has(AX), `RED (a block opened on a name that only begins the line): ${A.slice(-17)} read as held by the row of ${AX.slice(-19)}, which gets no entry`, Object.fromEntries(rb));
    }
    const ph = W.pgrepHeld ? W.pgrepHeld(`4242 dtach -A ${A} -Ez sh\n 77 dtach -a ${B}\n4243 sleep 61 /d/aXb/sockets/cw-3-1760480003000\n`, [A, B, C], new Set([77])) : new Map();
    ok(ph.get(A) === true && ph.get(B) === false && ph.get(C) === false, 'pgrepHeld: a line holding the name\'s own characters (never a line of this hub\'s own attach clients; a line only a pattern would read is none)', Object.fromEntries(ph));
    ok(W.ereQuote && W.ereQuote('/a.b+[c] (d)|e*?^$\\') === '/a\\.b\\+\\[c\\] \\(d\\)\\|e\\*\\?\\^\\$\\\\', 'ereQuote: every mark the pattern would read quoted', W.ereQuote && W.ereQuote('/a.b+[c] (d)|e*?^$\\'));
    // (b) THE REAL TOOLS over a socket folder whose name holds a dot, a plus, a bracket and a blank
    ok(!!REAL_FUSER && !!REAL_PGREP, `the machine's own fuser and pgrep (${REAL_FUSER} · ${REAL_PGREP})`);
    if (REAL_FUSER && REAL_PGREP) {
      const scene = async (BRm, tag) => {
        const X = instance(BRm, path.join(ROOT, `real-${tag}`, 'm.a+[b] c'));
        const s1 = X.add(1), s2 = X.add(2), s3 = X.add(3);
        const fd = fs.openSync(s1.sockPath, 'r');   // s1: held by this process (fuser's row)
        const h2 = spawn('sleep', ['60'], { argv0: s2.sockPath, stdio: 'ignore' }); kids.push(h2);   // s2: a command line naming it exactly
        const decoy = s3.sockPath.replace('m.a+[b] c', 'mXaab c');   // what s3's RAW pattern would read: any mark, «a» once or more, «b»
        const h3 = spawn('sleep', ['60'], { argv0: decoy, stdio: 'ignore' }); kids.push(h3);
        await until(() => { try { return fs.readFileSync(`/proc/${h2.pid}/cmdline`, 'utf8').startsWith(s2.sockPath) && fs.readFileSync(`/proc/${h3.pid}/cmdline`, 'utf8').startsWith(decoy); } catch { return false; } }, 3000);
        try {
          const { r: out } = await withEnv({}, () => X.api.probeSockets());
          return { a: [s1, s2, s3].map((s) => out.alive.get(s.sock)).join(' '), unanswered: [...out.unanswered] };
        } finally { fs.closeSync(fd); h2.kill('SIGKILL'); h3.kill('SIGKILL'); }
      };
      const tip = await scene(BR, 'tip');
      ok(tip.a === 'true true false' && tip.unanswered.length === 0, `the real tools, a folder «m.a+[b] c»: the file this process holds ALIVE (fuser), the socket a command line names exactly ALIVE (pgrep), the third DEAD though a decoy's line matches its raw pattern (${tip.a})`, tip);
      // the old pass asks one socket at a time, two seconds each; on a loaded machine not one of the three was answered in that (red once, at a load of
      // 12.7: three empty words), and a pass that heard nothing has missed nobody. Its asks have the time of the one walk here: what it READS is the leg
      const BOUNDS = ["run('fuser', [sp], 2000)", "run('pgrep', ['-f', sp], 2000)"], old = todaysPass(brSrc).text, patient = BOUNDS.reduce((s, b) => s.replace(b, b.replace('2000', '20000')), old);
      ok(BOUNDS.every((b) => old.split(b).length === 2), 'ANCHOR (src/server/boot-restore.js): the two bounds of the old pass\'s asks, each once', BOUNDS.map((b) => old.split(b).length - 1));
      const red = await scene(require(M.write('src/server/boot-restore.js', patient, 'todays-pass-real')), 'today');
      ok(red.unanswered.length === 0 && red.a === 'true false true', `RED (today's pass over the same scene — pgrep -f with the raw path): the true holder MISSED (its plus and bracket read as marks) and the decoy TAKEN (${red.a})`, red);
    }
  }

  console.log('④ SPLIT, OR LEFT BY NAME — NEVER CUT IN SILENCE');
  {
    const names = ['/s/cw-1-1', '/s/cw-2-22', '/s/cw-3-333', '/s/bad\nline', '/s/cw-4-4444', '/s/caf\u00e9', '/s/' + 'x'.repeat(150), '/s/cw-5-55555'];
    const r = W.walkCalls ? W.walkCalls(names, (n) => Buffer.byteLength(n) + 1, 40) : { calls: [], left: [] };
    const flat = r.calls.flat();
    ok(r.calls.length >= 2 && r.calls.every((c) => c.reduce((s, n) => s + Buffer.byteLength(n) + 1, 0) <= 40) && flat.join('|') === ['/s/cw-1-1', '/s/cw-2-22', '/s/cw-3-333', '/s/cw-4-4444', '/s/cw-5-55555'].join('|'),
      `walkCalls at 40 bytes a call: ${r.calls.length} calls, each within its size, every walkable name once and in its order`, r.calls);
    ok(r.left.length === 3 && r.left.includes('/s/bad\nline') && r.left.includes('/s/caf\u00e9') && r.left.includes(names[6]), 'left BY NAME: a name with a line break, a name outside printable ASCII, a name alone past one call\'s size', r.left);
    ok(Number.isInteger(W.WALK_ARGS_BYTES) && W.WALK_ARGS_BYTES > 0 && W.WALK_ARGS_BYTES <= 65536 && W.ONE_WALK_MS === 20000, `one call's names at most ${W.WALK_ARGS_BYTES} bytes (half the kernel's 128 KiB an argument); the walk's own bound ${W.ONE_WALK_MS} ms`);
    const LOG = path.join(ROOT, 'calls-ascii.log');
    const bin = binOf('ascii', { fuser: `#!/bin/sh\necho fuser >> ${JSON.stringify(LOG)}\nexit 1\n`, pgrep: `#!/bin/sh\necho pgrep >> ${JSON.stringify(LOG)}\nexit 1\n` });
    const X = instance(BR, path.join(ROOT, 'caf\u00e9')); for (let n = 1; n <= 3; n++) X.add(n);
    const { r: out, lines } = await withEnv({ bin }, () => X.api.probeSockets());
    const said = lines.filter((l) => /^\[boot\] 3 socket\(s\) no walk can carry/.test(l));
    ok(calls(LOG).length === 0 && out.unanswered.size === 3 && said.length === 1, `a socket folder outside printable ASCII: no walk started, all three unanswered (asked one at a time after the listen), said once: ${said[0]}`, { calls: calls(LOG), lines });
  }

  console.log('⑤ THE ANSWER\'s SIZE AND ITS READ (printed, never judged)');
  {
    const shape = (count, held) => {
      const names = Array.from({ length: count }, (_, i) => `/home/userN/workspace/vibespace/data/sockets/cw-${i + 1}-${1765000000000 + i}`);
      const err = ['                     USER        PID ACCESS COMMAND'];
      names.forEach((n, i) => err.push(i < held ? `${n}:\n                     userN      F.... dtach` : `${n}:`));
      return { names, err: err.join('\n') + '\n', out: names.slice(0, held).map((_, i) => ` ${100000 + i}`).join('') + '\n' };
    };
    for (const [count, held] of [[56, 52], [2000, 1900]]) {
      const s = shape(count, held);
      const t0 = performance.now(); const got = W.fuserBlocks ? W.fuserBlocks(s.err, s.names) : new Map(); const ms = performance.now() - t0;
      const yes = [...got.values()].filter(Boolean).length;
      ok(got.size === count && yes === held, `${count} names, ${held} held: the answer ${Buffer.byteLength(s.err)} bytes on stderr and ${Buffer.byteLength(s.out)} on stdout, read in ${ms.toFixed(2)} ms (one pass over its lines)`, { size: got.size, yes });
    }
  }

  console.log('⑥ LAW 1 IN THE RE-PROBE (r10889 T1): a first rung with no answer is no answer after the listen too');
  {
    // fuser's own fault (2) at every ask — the walk's and the re-probe's; pgrep's clean «none»
    const bin = binOf('reprobe-silent', { fuser: '#!/bin/sh\necho "fuser: a fault of its own" >&2\nexit 2\n', pgrep: '#!/bin/sh\nexit 1\n' });
    const scene = async (BRm, tag) => {
      const X = instance(BRm, path.join(ROOT, 'reprobe-' + tag)); const socks = [1, 2].map((n) => X.add(n));
      await withEnv({ bin }, () => X.api.probeSockets());
      await withEnv({}, () => X.api.restoreSessions());
      const pend0 = [...X.api.probePending().keys()].sort().join();
      const { r: tally } = await withEnv({ bin }, () => X.api.reprobePending());
      return { X, socks, pend0, tally, kept: socks.filter((x) => fs.existsSync(x.sockPath)).length, pend1: [...X.api.probePending().keys()].sort().join() };
    };
    const tip = await scene(BR, 'tip');
    ok(tip.pend0 === tip.socks.map((x) => x.sock).sort().join() && tip.tally && tip.tally.dead.length === 0 && tip.tally.open.length === 2 && tip.kept === 2 && tip.pend1 === tip.pend0,
      `the pass left both pending; the re-probe's first rung gave NO answer: both stay adopted and pending (open ${tip.tally && tip.tally.open.length}, dead ${tip.tally && tip.tally.dead.length}) — asked again at the re-probe's own next turn, never faster`, { pend0: tip.pend0, tally: tip.tally, kept: tip.kept });
    const RELEASE = copyWith('if (noAnswer(r) && !(missingFirst && programMissing(r))) return null; if (!rung2) return false;', 'if (!rung2) return noAnswer(r) ? null : false;', 'release-two-rungs');
    const red = await scene(RELEASE, 'red');
    ok(red.tally && red.tally.dead.length === 2 && red.kept === 0, `RED (the release's two rungs planted back: the second rung's «none» stands after a silent first): both retired at the re-probe (dead ${red.tally && red.tally.dead.length}, kept ${red.kept})`, { tally: red.tally });
    // r10987 (leg 2): A FIRST RUNG THAT IS THERE AND SILENT STAYS T1 — RED the re-probe's exception widened to ANY «no answer»: retired again
    const WIDE = copyWith('!(missingFirst && programMissing(r))', '!(missingFirst && noAnswer(r))', 'exception-widened');
    const wide = await scene(WIDE, 'wide');
    ok(wide.tally && wide.tally.dead.length === 2 && wide.kept === 0, `RED (r10987: the re-probe's exception widened to any «no answer», a fuser that is there and silent): both retired (dead ${wide.tally && wide.tally.dead.length}) — the exception is for a program NOT FOUND only`, { tally: wide.tally });
  }

  console.log('⑦ THE SECOND RUNG\'s «NONE» ONLY A CLEAN ONE (r10889 T3)');
  {
    // fuser: nobody holds any (the walk's blocks with no rows; a single ask exits 1 silently); pgrep: its usage text and exit 1
    const bin = binOf('usage', {
      fuser: '#!/bin/sh\nif [ "$1" = -a ]; then shift 2; for n; do printf \'%s:\\n\' "$n" >&2; done; exit 1; fi\nexit 1\n',
      pgrep: '#!/bin/sh\necho "pgrep: invalid option -- \'a\'" >&2\necho "Usage: pgrep [-flnovx] PATTERN" >&2\nexit 1\n',
    });
    const scene = async (BRm, tag) => {
      const X = instance(BRm, path.join(ROOT, 'usage-' + tag)); const socks = [1, 2, 3].map((n) => X.add(n));
      const { r: out } = await withEnv({ bin }, () => X.api.probeSockets());
      await withEnv({}, () => X.api.restoreSessions());
      const kept1 = socks.filter((x) => fs.existsSync(x.sockPath)).length;
      const { r: tally } = await withEnv({ bin }, () => X.api.reprobePending());
      return { out, kept1, tally, kept2: socks.filter((x) => fs.existsSync(x.sockPath)).length };
    };
    const tip = await scene(BR, 'tip');
    ok(tip.out.unanswered.size === 3 && [...tip.out.unanswered.values()].every((q) => q === 'pgrep') && tip.kept1 === 3,
      `the walk: a pgrep that exits 1 with its usage text is NO answer — all three unanswered (pgrep), kept (${tip.kept1})`, { unanswered: [...tip.out.unanswered] });
    ok(tip.tally && tip.tally.dead.length === 0 && tip.tally.open.length === 3 && tip.kept2 === 3, `the re-probe: the same second rung is no answer there too — all three open, kept (${tip.kept2})`, tip.tally);
    const RAW = copyWith('    if (noAnswer(g) || !cleanNone(g)) continue;', '    if (noAnswer(g)) continue;', 'usage-text-as-none');
    const red = await scene(RAW, 'red');
    ok(red.kept1 === 0, `RED (a copy taking the usage text's exit as «none»): every socket retired by the walk (kept ${red.kept1})`);
  }

  console.log('⑧ A RUNG THAT IS NOT THERE IS NOT A RUNG THAT DID NOT ANSWER (主开发 r10987): at the re-probe only, a missing fuser lets pgrep answer');
  {
    const CS = require(path.join(REPO, 'src/server/child-starter.js')), OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
    const NOT_FOUND = { started: false, code: null, error: 'ENOENT' };   // the starter's answer for a program not on the PATH (its spawn's own word)
    // the boot's pass: fuser's own fault at its walk (the pass leaves every survivor pending, T4); the re-probe's rungs through a FAKE starter
    const bin = binOf('missing-boot', { fuser: '#!/bin/sh\necho "fuser: a fault of its own" >&2\nexit 2\n', pgrep: '#!/bin/sh\nexit 1\n' });
    const scene = async (BRm, tag, table, passes = 1) => {
      const X = instance(BRm, path.join(ROOT, 'missing-' + tag)); const socks = [1, 2].map((n) => X.add(n));
      await withEnv({ bin }, () => X.api.probeSockets());
      await withEnv({}, () => X.api.restoreSessions());
      const pend0 = [...X.api.probePending().keys()].sort().join();
      CS.setChildStarter({ run: async (b, args) => { const a = table(b, args, socks); return a || { code: 1, stdout: '', stderr: '' }; } });
      let tally = null;
      try { for (let i = 0; i < passes; i++) ({ r: tally } = await withEnv({}, () => X.api.reprobePending())); } finally { CS.setChildStarter(null); }
      return { socks, pend0, tally, gone: socks.filter((x) => !fs.existsSync(x.sockPath)).map((x) => x.sock), pend1: [...X.api.probePending().keys()].sort().join() };
    };
    // leg 1: fuser NOT THERE; pgrep: socket 1 a clean «none», socket 2 found (a pid not this hub's)
    const leg1 = (b, args, socks) => (b === 'fuser' ? NOT_FOUND : b === 'pgrep' ? (String(args[args.length - 1]).includes(socks[1].sock) ? { code: 0, stdout: '4242\n', stderr: '' } : { code: 1, stdout: '', stderr: '' }) : null);
    const c1 = await scene(BR, 'cure', leg1);
    ok(c1.pend0 === c1.socks.map((x) => x.sock).sort().join() && !!c1.tally && c1.tally.dead.length === 1 && c1.gone.join() === c1.socks[0].sock && c1.pend1 === '',
      `leg 1: the first rung's program NOT FOUND, the second a clean «none»: socket 1 recorded stopped at the re-probe's FIRST try (dead ${c1.tally && c1.tally.dead.length}); socket 2, found by the second rung, kept and its mark cleared — nothing left pending`, { tally: c1.tally, gone: c1.gone, pend1: c1.pend1 });
    const DROPPED = copyWith("own, starterP, { missingFirst: true });", "own, starterP);", 'exception-dropped');
    const r1 = await scene(DROPPED, 'dropped', leg1, 5);
    ok(!!r1.tally && r1.tally.open.length === 2 && r1.tally.dead.length === 0 && r1.gone.length === 0, `RED (the exception dropped: the follow's tip): both still pending after FIVE tries — a machine without fuser never records them stopped (open ${r1.tally && r1.tally.open.length})`, { tally: r1.tally });
    // leg 4: BOTH rungs missing — no answer
    const c4 = await scene(BR, 'both', (b) => (b === 'fuser' || b === 'pgrep' ? NOT_FOUND : null));
    ok(!!c4.tally && c4.tally.open.length === 2 && c4.tally.dead.length === 0 && c4.gone.length === 0, `leg 4: both rungs NOT FOUND — no answer: both stay adopted and pending (open ${c4.tally && c4.tally.open.length})`, { tally: c4.tally });
    // leg 3: THE LADDER's READER with the first rung missing — no answer, the session NOT ended (both rungs must answer there)
    const ladder = async (BRm, tag) => {
      const X = instance(BRm, path.join(ROOT, 'ladder-' + tag)); const s = X.add(1);
      const parts = OPS.provide({});
      CS.setChildStarter({ run: async (b) => (b === 'fuser' ? NOT_FOUND : { code: 1, stdout: '', stderr: '' }) });
      try { return await parts.socketOwnedNow(s.sockPath); } finally { CS.setChildStarter(null); }
    };
    const l3 = await ladder(BR, 'cure');
    ok(l3 === null, `leg 3: the ladder's reader (socketOwnedNow) with fuser NOT FOUND and pgrep's clean «none»: NO answer (${l3}) — the session is not ended`);
    const PASSED = copyWith('  return ownedP(socketPath, true, () => { }, own, starterP);', '  return ownedP(socketPath, true, () => { }, own, starterP, { missingFirst: true });', 'ladder-passes-it');
    const r3 = await ladder(PASSED, 'red');
    ok(r3 === false, `RED (the exception passed by the ladder's reader too): «nobody» (${r3}) — it would end a session on the second rung alone`);
    // the ONE pure test reads both answer shapes alike: runChild's (code 'ENOENT') and the starter's (read by starterRead to the same code)
    const pm = W.programMissing;
    ok(typeof pm === 'function' && pm({ code: 'ENOENT', out: '', err: 'spawn fuser ENOENT', stderr: '' }) && !pm({ code: 2, out: '', stderr: 'fuser: a fault' }) && !pm({ code: 'TIMEOUT' }) && !pm({ code: 1, out: '' }),
      'programMissing: the start\'s own ENOENT only — a fault, a bound, a «none» are not «not there»');
  }

} catch (e) {
  fail++; console.error('  ✗ the suite threw: ' + ((e && e.stack) || e));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
