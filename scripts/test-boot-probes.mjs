#!/usr/bin/env node
// A PROBE THAT CANNOT BE REAPED IS AN ANSWER, NEVER A WAIT (fast, in-process — B-92a4, lane boot-probes-unkillable,
// 2026-10-14). Production's hub printed `[safe-fs] worker pool up` and then nothing for 96 s, no listener: the boot
// restore's `fuser` (data/sockets on NFS) sat in D state; runChild only TERMed it at its timer and resolved only in
// execFile's callback, which a child that cannot die never fires — and server.js listens after probeSockets().
//   ① runChild ANSWERS at its own timer: a TERM-ignoring child ⇒ TIMEOUT within timeout + 1.5 s, KILLed within 2 s more;
//     what it wrote before the timer is the answer's out; an answer given during a held loop stays the child's own; one
//     console line per (bin, socket basename). CONTROL: the old runChild (a scratch copy) is still pending at 5 s (RED).
//   ② probeSockets has a CAP: a fake `fuser` + `pgrep` that never die ⇒ it settles at the cap, `unanswered` names every
//     socket and its open question (r10686: ONE walk in flight for all — fuser), probeFacts says `N unanswered (fuser cw-…)`.
//     CONTROL: no cap (the race cut, and the walk's bound no longer stopped at the cap's moment) ⇒ pending at cap + 5 s (RED).
//   ③ restoreSessions never asks itself: over a scratch data dir the unanswered sockets are adopted probe-pending (alive),
//     nothing is retired or killed — an undecided duplicate set included; the deferred re-probe (the fakes now answering)
//     settles alive (the mark clears) / dead (the shared dead-socket retire) / the duplicate's loser (the shared duplicate
//     retire, its SIGTERM by the pgrep answer) / still unanswered; after the fifth try it stays alive, said — never a kill.
//   ③c THE RE-PROBE RIDES THE HUB'S STARTER (B-323e's remainder, lane nl-starts): over four probe-pending sockets (alive, dead, a
//     duplicate pair, the older's program proven ended) its six questions (fuser ×5 — four sockets, then the retired one's master —
//     pgrep ×1 — a dead one's rung) are asked
//     of the starter with runChild's bounds / buffer and the hub's PATH, NONE started from this process (counted at
//     ChildProcess.prototype.spawn), the same tally and Diagnostics line as the release's road. NO REPLY (the starter's silence, an
//     EAGAIN start, pgrep's own fault) is never evidence — nothing retired or signalled — and is said once per (program, socket).
//     REDs: a copy on the release's runner starts all seven here; the release's «no answer» retires a socket on an EAGAIN; the pass's
//     text names starterP at its four asking calls (a remote member's fuser reverted ⇒ 3).
//   ③d (a pair decided by each socket's own program) MOVED word for word into scripts/test-boot-probes-pairs.mjs (主开发 r5537).
//   ④ THE CENSUS: src/server/boot-restore.js holds no sync child (execFileSync / spawnSync / execSync) — a planted one is RED.
//   ⑥ r11131: WHAT THE PASS SAYS OF ITS CAP IS TRUE WHICHEVER OF ITS TWO CLOCKS ENDS IT — the cap's own timer held back by the scene
//     for as long as the pass runs (a placement, never a load) so the walk's bounded ask ends the pass: «capped», and the
//     boot trace's facts say it. RED this tip's copy (only the timer says it): capped false with twelve unanswered.
//   ⑦ B-6bb9: A CAP THAT COMES LATE READS WHAT LIES THERE FIRST — this process stands over the cap while the walk's answer already lies in its
//     pipe: the running one is heard, and the ended one's second question is asked in the time the pass gets then, once. REDs: the cap that spoke at
//     once hears neither; one that only reads what lies there never asks the second question, and the ended one comes back as running.
// The fakes: `fuser` / `pgrep` read a mode file per (tool,) socket basename (r10686: the boot's ONE walk answered through WALK_FORM,
// scripts/lib/probe-walk-fakes.mjs — each name asked of the fake in its single form; one that hangs hangs the walk) (hang = TERM ignored, never answers — the
// D-state stand-in; alive; dead) (B-b2d3 step 2: no fd scan is asked any more — its fake `cut` left with it). The legs that wait run side by
// side (the two controls, three probe passes): ~7 s. Run: node scripts/test-boot-probes.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { WALK_FORM } from './lib/probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it
import { heldEnds, armEnds, shBirth, birthsIn } from './lib/held-ends.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const settledBy = (p, ms) => Promise.race([p.then((v) => ({ v })), sleep(ms).then(() => null)]);
const until = async (fn, ms) => { const end = Date.now() + ms; while (!fn() && Date.now() < end) await sleep(25); return fn(); };

const kids = [];
const SESS = [];   // [pid, start] of each session's wrapper stand-in (a grandchild, read from its master's children list): swept at exit only while its birth reads the same
let PIDS = null, BORN = null; // every hanging fake appends its pid (what was asked) and its BIRTH: the exit sweep ends what a bound has not — registered BEFORE scratch(), whose own exit hook removes the root (and this file) first otherwise
const { endOwn, endKnown, endRest } = heldEnds((n, e) => ok(false, n, e));
/** all this suite holds: its children by their handles, the fakes and the session wrappers by number AND start (B-a2fc) */
const heldNow = () => [...kids.map((k) => [k, 'a stand-in']), ...(BORN ? birthsIn(BORN) : []).map((b) => [b, 'a hanging fake']), ...SESS.filter(([p]) => p).map(([p, st]) => [PIt.identityFromToken(p, st), 'a session wrapper'])];
armEnds(() => { for (const [x, what] of heldNow()) (typeof x.kill === 'function' ? endOwn : endKnown)(x, what); });
const ROOT = scratch('boot-probes');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(path.join(ROOT, 'bin'), { recursive: true });
PIDS = path.join(ROOT, 'pids'); BORN = path.join(ROOT, 'births');
const realBin = (b) => process.env.PATH.split(':').map((d) => path.join(d, b)).find((f) => { try { fs.accessSync(f, fs.constants.X_OK); return true; } catch { return false; } });
const REAL_FUSER = realBin('fuser');   // B-b2d3 step 2 (③d (a)): the kernel's own answer for one socket's file, read before the fakes go on PATH
const HANG = (what) => `echo "$$ ${what}" >> "$d/pids"; ${shBirth('"$d/births"')}; trap '' TERM; exec sleep 60`; // <pid> <socket basename or cut>
fs.writeFileSync(path.join(ROOT, 'bin', 'fuser'), `#!/bin/sh\n${WALK_FORM}\nd=${JSON.stringify(ROOT)}\nfor a; do last=$a; done\nm=$(cat "$d/mode-$(basename "$0")-$(basename "$last")" 2>/dev/null || cat "$d/mode-$(basename "$last")" 2>/dev/null || cat "$d/mode" 2>/dev/null || echo hang)\ncase "$m" in\n  alive) cat "$d/alive-pid"; exit 0;;\n  dead) exit 1;;\nesac\n${HANG('$(basename "$last")')}\n`, { mode: 0o755 });
fs.copyFileSync(path.join(ROOT, 'bin', 'fuser'), path.join(ROOT, 'bin', 'pgrep')); fs.chmodSync(path.join(ROOT, 'bin', 'pgrep'), 0o755);
const mode = (name, m) => fs.writeFileSync(path.join(ROOT, name ? `mode-${name}` : 'mode'), m); // name = '<socket>' or '<tool>-<socket>' or 'cut'
mode(null, 'hang');
process.env.PATH = path.join(ROOT, 'bin') + ':' + process.env.PATH;
process.env.VIBESPACE_PROBE_CAP_MS = '1500';
const CAP = 1500;
const victim = spawn('sh', ['-c', 'sleep 60 & exec sleep 61'], { stdio: 'ignore' }); kids.push(victim); // the "dtach husk" a duplicate's retire SIGTERMs (the fake pgrep names it) — its wrapper's PARENT (r5523: only that master is signalled)
fs.writeFileSync(path.join(ROOT, 'alive-pid'), String(victim.pid));

const TLS = require(path.join(REPO, 'src/server/tls.js'));
const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
const M = mutantCopies('boot-probes', REPO);
// the pre-fix runChild (2.369.274), verbatim: the timer only TERMs, the promise settles only in execFile's callback
const OLD_RUN_CHILD = `function runChild(bin, args, timeout) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let timer = null, timedOut = false;
    const child = execFile(bin, args, { maxBuffer: 4 * 1024 * 1024 }, (e, out, err) => {
      clearTimeout(timer);
      resolve({ code: e ? (e.code === 'ENOENT' ? 'ENOENT' : timedOut && e.signal ? 'TIMEOUT' : e.code || e.signal || 1) : 0, out: String(out || ''), err: String(err || (e && e.message) || ''), ms: Date.now() - t0 });
    });
    timer = setTimeout(() => { timedOut = true; try { child.kill(); } catch { } }, timeout);
  });
}
`;
const tlsSrc = fs.readFileSync(path.join(REPO, 'src/server/tls.js'), 'utf8');
const rcAt = tlsSrc.indexOf('function runChild('), rcEnd = tlsSrc.indexOf('\n}\n', rcAt) + 3;
const OLD = require(M.write('src/server/tls.js', tlsSrc.slice(0, rcAt) + OLD_RUN_CHILD + tlsSrc.slice(rcEnd), 'old-runchild'));

// ── a scratch data dir: sockets, metas (session-stdout's file shape), buffers + sidecars ──
const dataDir = (tag) => { const d = path.join(ROOT, tag); for (const s of ['sockets', 'meta', 'buffers']) fs.mkdirSync(path.join(d, s), { recursive: true }); return d; };
function instance(BRm, d, { onAttach = null, retireWaitMs = 1000 } = {}) {   // B-b2d3 step 2: the retire's bound here 1 s (the hub's 5 s): a program of ours ends at its signal
  const SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  const metaFile = (s) => path.join(META, s + '.json');
  const activeSessions = new Map(), attached = [], notes = [], broadcasts = { n: 0 }, ended = [];
  const api = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: (id, sp, s, o) => { if (onAttach) onAttach(id, s, o); attached.push(id); s.pty = null; }, setupSessionPty: () => { },
    readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(metaFile(s), 'utf8')); } catch { return {}; } },
    writeSessionMeta: (s, m) => fs.writeFileSync(metaFile(s), JSON.stringify(m)), deleteSessionMeta: (s) => { try { fs.unlinkSync(metaFile(s)); } catch { } },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { broadcasts.n++; }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { },
    getHosts: () => null, getDialBridge: () => null, getExitProxy: () => ({ onSessionEnd: (s, id) => ended.push(id) }), note: (l) => notes.push(l), retireWaitMs });
  // a session the shape of a real one: cw-<counter>-<ms> socket, its meta, its wrapper sidecar + buffer
  const add = (n, meta = {}) => {
    const sock = `cw-${n}-${1760480000000 + n * 1000}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(metaFile(sock), JSON.stringify({ webuiSessionId: id, name: `shell ${n}`, cwd: '/srv/work/app', backend: 'shell', mode: 'terminal', createdAt: 1760480000000 + n * 1000, ...meta }));
    fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ mode: 'terminal' })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
    return { sock, id, sockPath: path.join(SOCK, sock), meta: metaFile(sock), buf: path.join(BUF, id + '.buf') };
  };
  return { api, activeSessions, attached, notes, broadcasts, ended, add };
}
// B-b2d3 step 2: a pair member's PROGRAM as its wrapper's side file records it — `liveChild()` a sleep of ours with its real birth
// (alive), `deadChild()` the same number with a birth that is not its own (pid-recycled = proven dead); `programAs(x, rec)` writes it
const PIt = require(path.join(REPO, 'src/proc-identity.js'));
const kidsOfP = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).map(Number).filter((n) => n > 1); } catch { return []; } };
const cmdOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'); } catch { return ''; } };
// A SESSION's stand-ins (主开发 r5523: the retire signals only the master THIS session started — its wrapper's parent): `sh` forks the wrapper
// stand-in and execs into the master; the wrapper's birth read only while the kernel lists it as that held master's child
const wrapperOfMaster = async (m) => { await until(() => kidsOfP(m.pid).length > 0 && cmdOf(m.pid).startsWith('sleep\u000061'), 3000); const w = kidsOfP(m.pid)[0] || 0, st = PIt.startToken(w); SESS.push([w, st]); return { w, rec: { pid: w, pidStart: st, pidBoot: PIt.bootToken() } }; };
const sessionOf = async ({ deafWrapper = false, deafMaster = false } = {}) => {
  const m = spawn('sh', ['-c', `${deafWrapper ? '(trap "" TERM; exec sleep 60)' : 'sleep 60'} & ${deafMaster ? 'trap "" TERM; ' : ''}exec sleep 61`], { stdio: 'ignore' }); kids.push(m);
  const r = await wrapperOfMaster(m); fs.writeFileSync(path.join(ROOT, 'alive-pid'), String(m.pid));   // the fake fuser names this master
  return { m, ...r };
};
const liveChild = () => { const v = spawn('sleep', ['60'], { stdio: 'ignore' }); kids.push(v); return { childPid: v.pid, childStart: PIt.startToken(v.pid), childBoot: PIt.bootToken(), proc: v }; };
const deadChild = () => { const v = spawn('sleep', ['60'], { stdio: 'ignore' }); kids.push(v); return { childPid: v.pid, childStart: 'l1', childBoot: PIt.bootToken(), proc: v }; };
const PAIR_WORDS = "two cards of one conversation: «claude older» and «claude newer» — both kept: each one's program runs or is not proven ended, and none is ended because of a pair; end the one you meant";   // B-b2d3 step 2: a kept pair's ONE sentence, by its cards' names (word (b))
const programAs = (x, rec) => { const f = x.buf.replace(/\.buf$/, '.json'); let cur = {}; try { cur = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { } const { proc, ...keep } = rec || {}; fs.writeFileSync(f, JSON.stringify({ ...cur, ...keep })); };
const logged = async (fn) => { const lines = [], log = console.log, warn = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return { r: await fn(), lines }; } finally { console.log = log; console.warn = warn; } };
const signals = []; const realKill = process.kill.bind(process);
process.kill = (pid, sig) => { if (sig !== 0 && sig !== undefined) signals.push([pid, sig]); return realKill(pid, sig); };

try {
  const ignorer = (tag) => { const pf = path.join(ROOT, `pid-${tag}`); return { pf, args: ['-c', `${shBirth('"$1"')}; echo partial; trap "" TERM; exec sleep 30`, 'sh', pf], born: () => birthsIn(pf)[0] || null, pid: () => (birthsIn(pf)[0] || {}).pid || null }; };
  const timed = (p) => { const t0 = Date.now(); return p.then((v) => ({ v, ms: Date.now() - t0 })); };
  // ── what waits starts first and runs beside the rest: the two controls (each must still be PENDING at its mark) and three probe passes ──
  const oldK = ignorer('old'), oldP = OLD.runChild('sh', oldK.args, 600), oldT0 = Date.now();
  const brSrc = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  const RACE = /await Promise\.race\(\[Promise\.all\(\[drain\(\), drain\(\), drain\(\), drain\(\), readsDone, walked\]\), capOver\]\);/;   // unit 2 of (g): the reads ride the same race
  const NOCAP = require(M.write('src/server/boot-restore.js', editAnchor(editAnchor(brSrc, RACE, 'await Promise.all([drain(), drain(), drain(), drain(), readsDone, walked]);', "src/server/boot-restore.js"), 'const until = Date.now() + capMs;', 'const until = Infinity;', 'src/server/boot-restore.js'), 'no-cap'));   // r10686: the one walk's bound stops at the cap's moment — the copy takes that away too (the walk's own 20 s is past the mark)
  const B = instance(NOCAP, dataDir('nocap')); for (let i = 31; i <= 42; i++) B.add(i);
  const bP = B.api.probeSockets(), bT0 = Date.now();
  const A = instance(BR, dataDir('cap')); for (let i = 1; i <= 12; i++) A.add(i);
  const aP = timed(A.api.probeSockets());
  const R = instance(BR, dataDir('restore'));
  const live = R.add(21), dead = R.add(22), mute = R.add(23);
  const cid = '5f0c2a8e-7d41-4b9a-9e36-0c1d2b3a4f50';
  const dOld = R.add(24, { backend: 'claude', claudeSessionId: cid, name: 'claude older' }), dNew = R.add(25, { backend: 'claude', claudeSessionId: cid, name: 'claude newer' });
  const dOldRcpt = dOld.buf.replace(/\.buf$/, '.receipts');
  fs.writeFileSync(dOldRcpt, '{"type":"_stdin_ack","msg_id":"vs-cli-1"}\n');   // lane human-cli r5: a person's CLI chatted with it — its wrapper's receipts
  const rP = R.api.probeSockets();
  // ③c's boots (B-323e's remainder, lane nl-starts): the tip, a copy on the release's re-probe runner, a copy with the release's
  // «no answer» rule — every fuser hangs (the default mode) and the pair's programs are not proven (no child number in their side
  // files): each settles at the cap beside the rest, all
  // probe-pending (the duplicate pair undecided)
  const SP_HEAD = 'const starterP = (bin, args, ms) => {\n  const t0 = Date.now();', SP_TAIL = '\n      return r;\n    });\n};\n';
  const spAt = brSrc.indexOf(SP_HEAD), spEnd = spAt >= 0 ? brSrc.indexOf(SP_TAIL, spAt) : -1;
  const SP_BLOCK = spAt >= 0 && spEnd > spAt ? brSrc.slice(spAt, spEnd + SP_TAIL.length) : SP_HEAD;   // not found ⇒ the anchor below fails by name
  const OLDROAD = require(M.write('src/server/boot-restore.js', editAnchor(brSrc, SP_BLOCK, 'const starterP = runChildP;\n', 'src/server/boot-restore.js'), 'reprobe-old-road'));
  const OLDNA = require(M.write('src/server/boot-restore.js', editAnchor(brSrc, 'const noAnswer = (r) => !(r.code === 0 || r.code === 1);', "const noAnswer = (r) => r.code === 'TIMEOUT' || r.code === 'ENOENT';", 'src/server/boot-restore.js'), 'reprobe-old-noanswer'));   // stale-pins: kept (the release's rule, put back in a RED copy)
  const C3 = {};
  for (const [k, mod, n] of [['mine', BR, 81], ['old', OLDROAD, 91]]) {
    const X = instance(mod, dataDir('reprobe-' + k)), cid3 = `5f0c2a8e-7d41-4b9a-9e36-0c1d2b3a4f${n}`;
    C3[k] = { X, up: X.add(n), gone: X.add(n + 1), dOld: X.add(n + 2, { backend: 'claude', claudeSessionId: cid3, name: 'claude older' }), dNew: X.add(n + 3, { backend: 'claude', claudeSessionId: cid3, name: 'claude newer' }) };
    C3[k].boot = X.api.probeSockets();
  }
  { const X = instance(OLDNA, dataDir('reprobe-na')); C3.na = { X, gone: X.add(71) }; C3.na.boot = X.api.probeSockets(); }
  // r4793: the tip da7320225 read the starter through src/server/tls.js runViaStarter's table, where three no-replies read as 1
  const TIPREAD = require(M.write('src/server/boot-restore.js', editAnchor(brSrc, SP_BLOCK, "const starterP = (bin, args, ms) => require('./tls.js').runViaStarter(bin, args, ms);\n", 'src/server/boot-restore.js'), 'reprobe-tip-read'));
  { const X = instance(TIPREAD, dataDir('reprobe-tip')); C3.tip = { X, over: X.add(61), rej: X.add(62), noexit: X.add(63) }; C3.tip.boot = X.api.probeSockets(); }

  console.log('① runChild answers at its own timer');
  {
    const k = ignorer('new'), BOUND = 600;
    const { v: r, ms } = await timed(TLS.runChild('sh', k.args, BOUND));
    const pid = k.pid(), heldAtAnswer = alive(pid);
    ok(r.code === 'TIMEOUT' && verdictOf(heldAtAnswer), `a TERM-ignoring child: the answer is TIMEOUT while the child still runs — the promise did not wait for it (${ms} ms over a ${BOUND} ms bound)`, r);
    ok(ms < BOUND + TLS.KILL_AFTER_MS, `…at the bound, before runChild's own KILL step (bound + KILL_AFTER_MS ${TLS.KILL_AFTER_MS} ms)`);
    ok(r.out === 'partial\n' && r.err === 'timeout', `what it wrote before the timer is the answer's out (${JSON.stringify(r.out)}), err 'timeout'`, r);
    await until(() => !alive(pid), 2 * TLS.KILL_AFTER_MS);
    ok(gateOf(pid) && !alive(pid), `…and the child (pid ${pid}) is gone after the KILL step — KILLed, never waited on`);
    const p = TLS.runChild('sh', ['-c', 'echo held-answer'], 200); const holdEnd = Date.now() + 700; while (Date.now() < holdEnd);
    const h = await p;
    ok(h.code === 0 && h.out === 'held-answer\n', `an answer given during a 700 ms hold over a 200 ms bound stays the child's own (code ${h.code}) — the bound never overtakes an exited child`, h);
    const t = await logged(async () => { for (let i = 0; i < 2; i++) await TLS.runChild('sh', ['-c', 'sleep 5', 'sh', path.join(ROOT, 'sockets', 'cw-9-1760480009000')], 100); });
    const said = t.lines.filter((l) => l.startsWith('[child] sh cw-9-1760480009000: no answer in 100 ms'));
    ok(said.length === 1 && !t.lines.some((l) => l.includes(ROOT)), `one console line per (bin, socket basename), never the path: ${said[0]}`, t.lines);
  }

  console.log('② probeSockets settles at its cap; the span names what did not answer');
  const { v: aOut, ms: aMs } = await aP;
  const askedA = () => { let n = 0; try { for (const l of fs.readFileSync(PIDS, 'utf8').split('\n')) if (aOut.unanswered.has(l.split(' ')[1])) n++; } catch { } return n; };
  const askedAtCap = askedA();
  {
    // CAP - 5: a Node timer may fire up to 1 ms early against Date.now() (monotonic ms truncation vs the wall clock) — the hosted runner measured 1499 ms on a 1500 ms cap (ci/int277)
    ok(gateOf(aOut.capped) && aMs >= CAP - 5 && aMs < CAP + TLS.KILL_AFTER_MS, `twelve sockets whose fuser + pgrep never die: probeSockets settles at the cap (${aMs} ms, cap ${CAP})`);
    const qs = [...aOut.unanswered.values()];
    ok(aOut.unanswered.size === 12 && qs.filter((q) => q === 'fuser').length === 12, `unanswered names every socket with its open question (fuser — ONE walk in flight for all twelve, r10686)`, [...aOut.unanswered]);
    const facts = A.api.probeFacts(aOut);
    ok(!!facts && facts.unanswered === 12 && verdictOf(/^12 unanswered \(fuser cw-\d+-\d+, fuser cw-\d+-\d+, fuser cw-\d+-\d+, \+9\)$/.test(facts.note)), `the boot trace's restore-probes facts: ${facts && facts.note}`, facts);
    ok(verdictOf(RACE.test(brSrc)), 'CONTROL setup: the cap\'s race is where the no-cap copy cuts it');
  }

  console.log('③ restoreSessions adopts what did not answer; the re-probe settles it');
  {
    const out = await rP;
    ok(out.unanswered.size === 5 && gateOf(out.unanswered.get(dOld.sock)) && out.programs.get(dOld.sock) === 'unknown' && out.programs.get(dNew.sock) === 'unknown', `the probes: 5 unanswered, the pair's programs not proven (no child number in their side files) (${[...out.unanswered].map(([s, q]) => q + ' ' + s).join(', ')})`);
    const t = await logged(async () => R.api.restoreSessions());
    const pend = R.api.probePending();
    ok(R.activeSessions.size === 5 && R.attached.length === 5, `every unanswered socket is adopted ALIVE and attached (${R.activeSessions.size} sessions, ${R.attached.length} attaches)`);
    ok(gateOf([live, dead, mute, dOld, dNew].every((x) => fs.existsSync(x.sockPath) && fs.existsSync(x.meta))) && !t.lines.some((l) => /Dead socket|Duplicate of/.test(l)) && !signals.length,
      'nothing retired, nothing killed: every socket + meta in place, no Dead / Duplicate line, no signal sent', { lines: t.lines, signals });
    ok(pend.size === 5 && pend.get(live.sock).join() === 'alive' && pend.get(dOld.sock).join() === 'alive,dedup' && pend.get(dNew.sock).join() === 'alive,dedup', 'each is probe-pending with its open questions (the duplicate pair undecided: alive + dedup)', [...pend]);
    const pendLine = R.notes.filter((l) => /^5 session\(s\) adopted probe-pending — no answer \(fuser cw-/.test(l));
    ok(R.notes.length === 2 && pendLine.length === 1 && R.notes.filter((l) => l === PAIR_WORDS).length === 1,
      'the note sink (the boot trace → ⚙ Diagnostics): its probe-pending line, and the pair kept UNPROVEN said once by its cards\' names (B-b2d3 step 2)', R.notes);
    // the fakes answer now: one alive, one dead, one still mute (fuser says nobody, pgrep never answers); the pair's sockets
    // alive, the older's program proven ended by its side file (B-b2d3 step 2) ⇒ it retires
    mode(live.sock, 'alive'); mode(dead.sock, 'dead'); mode(`fuser-${mute.sock}`, 'dead'); mode(dOld.sock, 'alive'); mode(dNew.sock, 'alive');
    const vw = await wrapperOfMaster(victim);   // r5523: the husk's own wrapper on record — its parent proven, the husk is this session's master
    programAs(dOld, { ...deadChild(), ...vw.rec }); programAs(dNew, liveChild());   // B-b2d3 step 2: the older's program proven ended (its birth not its own), the newer's alive
    const b0 = R.broadcasts.n;
    const r = await logged(async () => R.api.reprobePending());
    const tally = r.r;
    ok(tally.alive.sort().join() === [live.sock, dNew.sock].sort().join() && tally.dead.join() === dead.sock && tally.duplicate.join() === dOld.sock && tally.open.join() === mute.sock,
      `the re-probe settles each: alive ${tally.alive.join(' ')} · dead ${tally.dead.join(' ')} · duplicate ${tally.duplicate.join(' ')} · open ${tally.open.join(' ')}`, tally);
    ok(!fs.existsSync(dead.sockPath) && !fs.existsSync(dead.meta) && !R.activeSessions.has(dead.id) && gateOf(r.lines.some((l) => l.includes(`✗ Dead socket: ${dead.sock}`))) && R.broadcasts.n > b0,
      'dead ⇒ the boot\'s own dead-socket retire (socket + meta gone, the Dead line) and the adopted session goes (the list re-broadcast)');
    await until(() => !alive(victim.pid) && !fs.existsSync(dOld.buf), 2 * TLS.KILL_AFTER_MS);   // B-574d: the wrapper's files go off the loop
    ok(!fs.existsSync(dOld.sockPath) && !fs.existsSync(dOld.meta) && !fs.existsSync(dOld.buf) && !R.activeSessions.has(dOld.id) && gateOf(r.lines.some((l) => l.includes(`⤫ Duplicate of ${cid} — retiring stale ${dOld.sock}`)))
      && gateOf(signals.some(([pid, sig]) => pid === victim.pid && sig === 'SIGTERM')) && !alive(victim.pid),
      'the older duplicate (its program proven ended) ⇒ the boot\'s own duplicate retire: SIGTERM to its wrapper, then to its socket\'s master — the fuser answer\'s pid, proven this session\'s by its wrapper\'s parent, by its birth (the husk is gone) — then socket + buffer + meta', { signals });
    await until(() => !fs.existsSync(dOldRcpt), 3000);   // its removal is the wrapper files' own async rm (B-b2d3 step 2: the retire's end now comes before the husk's wait ends)
    ok(!fs.existsSync(dOldRcpt), '…and its <id>.receipts with them (lane human-cli r5: THE ONE LIST of a wrapper\'s files — round 4 left this end path\'s to the 7-day sweep)');
    ok(gateOf(R.activeSessions.has(live.id)) && gateOf(R.activeSessions.has(dNew.id)) && gateOf(R.activeSessions.has(mute.id)) && verdictOf([live, dNew, mute].every((x) => fs.existsSync(x.sockPath))), 'the alive, the winner and the still-mute session stay adopted, their sockets in place');
    ok(R.ended.slice().sort().join() === [dead.id, dOld.id].sort().join(), `each un-adopted session ends through the exit proxy's onSessionEnd, as any ended one (${R.ended.join(', ')})`, R.ended);
    ok([...R.api.probePending()].map(([s, q]) => s + ':' + q.join()).join() === `${mute.sock}:alive`, 'only the still-mute socket keeps its mark');
    const passLine = R.notes.filter((l) => l.startsWith('re-probe 1/5'));
    ok(passLine.length === 1 && gateOf(/^re-probe 1\/5: 2 alive, 1 dead \(retired\), 1 duplicate \(retired\), 1 still unanswered$/.test(passLine[0])) && R.notes.filter((l) => l === PAIR_WORDS).length === 1, `its line: ${passLine[0]} (the pair, now decided, not said again)`, R.notes);
  }

  console.log('② (cont.) past the cap nothing more is asked; CONTROL no cap');
  {
    const n = askedA();
    ok(n === askedAtCap && n === 1, `${n - askedAtCap} probe child(ren) for those twelve sockets after the cap — only the ONE walk in flight at it ever ran (r10686: no second rung after a walk with no answer)`);
    const r = await settledBy(bP, Math.max(0, CAP + 5000 - (Date.now() - bT0)));
    ok(r === null, `CONTROL no cap (the race cut from a copy): the same twelve sockets are still PENDING at cap + 5 s — the listener would wait (RED)`, r && { unanswered: r.v.unanswered.size });
  }

  console.log('① CONTROL the old runChild');
  {
    const r = await settledBy(oldP, Math.max(0, 5000 - (Date.now() - oldT0)));
    const pid = oldK.pid();
    ok(r === null && gateOf(pid) && verdictOf(alive(pid)), `CONTROL the old runChild (a scratch copy): the same TERM-ignoring child is still PENDING at 5 s, the child alive (RED)`, r);
    if (pid) endKnown(oldK.born(), 'the old runChild\'s child');
  }

  console.log('③b five tries without an answer (here: no fuser, no pgrep on PATH — a missing tool is no answer either): kept alive, said, never a kill');
  {
    const PATH0 = process.env.PATH; process.env.PATH = path.join(ROOT, 'empty'); fs.mkdirSync(process.env.PATH);
    const G = instance(BR, dataDir('giveup')); const g1 = G.add(90);
    let tallies = [];
    try { const p = await G.api.probeSockets(); ok(p.unanswered.get(g1.sock) === 'fuser' && !p.capped, `the probe: fuser ENOENT ⇒ unanswered (${p.unanswered.get(g1.sock)}), not dead — a walk with no answer asks no second rung (r10686)`); await logged(async () => G.api.restoreSessions()); for (let i = 0; i < 5; i++) tallies.push(await G.api.reprobePending()); }
    finally { process.env.PATH = PATH0; }
    ok(tallies.length === 5 && gateOf(tallies.every((t) => t.open.join() === g1.sock)) && gateOf(G.activeSessions.has(g1.id)) && gateOf(fs.existsSync(g1.sockPath)) && verdictOf(fs.existsSync(g1.meta)), `five passes, ${g1.sock} never answered: still adopted, socket + meta in place`, tallies);
    ok(G.notes.filter((l) => /^re-probe \d\/5: 0 alive, 0 dead \(retired\), 0 duplicate \(retired\), 1 still unanswered$/.test(l)).length === 5
      && G.notes.filter((l) => l === `re-probe gave up after 5 tries: ${g1.sock} kept alive — a non-answer is never a kill`).length === 1, `the Diagnostics lines: five passes, then once: ${G.notes.at(-1)}`, G.notes);
  }

  console.log('③c B-323e\'s remainder (lane nl-starts): THE RE-PROBE RIDES THE HUB\'S STARTER — every question it asks, none from this process; no reply is never a kill, and said; RED the release\'s runner, the release\'s «no answer»');
  {
    const CS = require(path.join(REPO, 'src/server/child-starter.js')), real = CS.childStarter();
    const rec = []; let mute = null;   // mute(cmd, args) → the answer a starter gives instead of running it (a throw: a run that rejects; null: the real starter runs it)
    CS.setChildStarter({ run: (cmd, args, o) => { rec.push({ cmd: path.basename(String(cmd)), args, o }); return mute ? Promise.resolve().then(() => mute(path.basename(String(cmd)), args)) : real.run(cmd, args, o); }, stats: () => real.stats(), closePipe: () => real.closePipe() });
    const CPm = require('child_process'), realCpSpawn = CPm.ChildProcess.prototype.spawn, direct = [];
    CPm.ChildProcess.prototype.spawn = function (o) { direct.push(path.basename(String((o && o.file) || ''))); return realCpSpawn.call(this, o); };   // every async start of this process (spawn / execFile) passes here
    const tools = (l) => l.filter((b) => b === 'fuser' || b === 'pgrep' || b === 'sh').sort().join(' ');
    // a duplicate's husk of our own for the fake fuser / pgrep to name — a SESSION's master (r5523): its wrapper's parent, the wrapper on the older's record
    const husk = async (x) => { const h = await sessionOf(); programAs(x, h.rec); return h.m; };
    const pend = (c) => [...c.X.api.probePending()].map(([f, q]) => q.join()).sort().join(' ');
    const line = (c) => String(c.X.notes.filter((l) => String(l).startsWith('re-probe ')).at(-1) || '').replace(/^re-probe \d\/5/, 're-probe k/5');
    try {
      for (const c of [C3.mine, C3.old, C3.na, C3.tip]) { await c.boot; await logged(async () => c.X.api.restoreSessions()); }
      ok(pend(C3.mine) === 'alive alive alive,dedup alive,dedup' && pend(C3.old) === pend(C3.mine) && pend(C3.na) === 'alive' && pend(C3.tip) === 'alive alive alive', `the boot's questions got no answer: every socket adopted probe-pending, the pair undecided (${pend(C3.mine)})`);
      const M3 = C3.mine, socks = [M3.up, M3.gone, M3.dOld, M3.dNew];
      mode(M3.up.sock, 'alive'); mode(M3.gone.sock, 'dead'); mode(M3.dOld.sock, 'alive'); mode(M3.dNew.sock, 'alive');
      programAs(M3.dOld, deadChild()); programAs(M3.dNew, liveChild());
      // (a) NO REPLY IS NEVER EVIDENCE (主开发 r4793: on this road the only answer is the program's own clean end with its own number).
      // The FIRST pass mixes four kinds by socket — the starter's silence, an EAGAIN start, an output past the buffer, a run that rejects —
      // so each kind's words are read; then a pass of each other kind — an end with neither a number nor a signal, a signal, fuser's none
      // then pgrep's own fault (3) — and one with NO PATH in the hub's env (none sent: the starter's own)
      const s0 = signals.length, d0 = direct.length;
      const KIND_OF = { [M3.up.sock]: 'silence', [M3.gone.sock]: 'EAGAIN', [M3.dOld.sock]: 'overflow', [M3.dNew.sock]: 'reject' };
      const sockOf = (args) => path.basename(String((args || []).find((x) => typeof x === 'string' && x.startsWith('/')) || ''));
      const kindAnswer = (kind, cmd) => {
        if (kind === 'reject') throw new Error('the leg: a run that rejects');
        return kind === 'silence' ? { unknown: true, why: 'the leg' } : kind === 'EAGAIN' ? { started: false, code: null, error: 'EAGAIN' }
          : kind === 'overflow' ? { started: true, overflow: true, code: 0, signal: null, stdout: '', stderr: '' } : kind === 'no-exit' ? { started: true, code: null, signal: null, stdout: '', stderr: '' }
          : kind === 'signal' ? { started: true, code: null, signal: 'SIGKILL', stdout: '', stderr: '' } : { started: true, code: cmd === 'fuser' ? 1 : 3, stdout: '', stderr: '' };
      };
      const noReply = [];
      for (const [kind, m] of [['four kinds by socket', (cmd, args) => kindAnswer(KIND_OF[sockOf(args)], cmd)], ['no exit, no signal', (cmd) => kindAnswer('no-exit', cmd)], ['a signal', (cmd) => kindAnswer('signal', cmd)],
        ['fuser none, pgrep 3', (cmd) => kindAnswer('pgrep3', cmd)], ['no PATH in the hub', (cmd) => kindAnswer('silence', cmd)]]) {
        const P0 = process.env.PATH, q = rec.length; if (kind === 'no PATH in the hub') delete process.env.PATH;
        mute = m; let t; try { t = await logged(async () => M3.X.api.reprobePending()); } finally { mute = null; process.env.PATH = P0; }
        noReply.push({ kind, t: t.r, asked: rec.slice(q), said: t.lines.filter((l) => l.startsWith('[child] ') && l.includes("through the hub's starter")) });
      }
      // r10889 (T1, lane hub-loop-stalls): the second rung is asked only after the first answered «nobody» — a pass whose first rung gets no
      // reply asks four (one a socket); the pass where fuser answers its clean none asks the second rung too (eight)
      const askedOf = (x) => (x.kind === 'fuser none, pgrep 3' ? 8 : 4);
      ok(gateOf(noReply.every((x) => x.t.open.length === 4 && !x.t.alive.length && !x.t.dead.length && !x.t.duplicate.length && x.asked.length === askedOf(x))) && signals.length === s0 && gateOf(socks.every((x) => fs.existsSync(x.sockPath) && fs.existsSync(x.meta))) && direct.length === d0,
        `NO REPLY is never evidence — ${noReply.map((x) => x.kind).join(' / ')}: each pass asks its first rung of the four (the second only after a clean «nobody»: ${noReply.map((x) => x.asked.length).join(' / ')}), leaves all four pending, retires nothing, signals nothing, starts nothing here`, noReply.map((x) => ({ kind: x.kind, t: x.t, asked: x.asked.length })));
      const said = noReply[0].said, WORD = { silence: 'none in 2000 ms', EAGAIN: 'EAGAIN', overflow: 'OVERFLOW', reject: 'REJECTED' };
      ok(said.length === 4 && gateOf(socks.every((x) => said.some((l) => l.startsWith(`[child] fuser ${x.sock}: no answer through the hub's starter (${WORD[KIND_OF[x.sock]]}) — no answer, never a kill`)))) && !said.some((l) => l.startsWith('[child] pgrep '))
        && verdictOf(noReply.slice(1).every((x) => (x.kind === 'fuser none, pgrep 3' ? x.said.length === 4 && x.said.every((l) => l.startsWith('[child] pgrep ')) : !x.said.length))),
        `…and SAID by its kind, once per (program, socket) — ${said.length} lines on the first pass (silence / EAGAIN / OVERFLOW / REJECTED: the first rung's; the second never asked), none again but the second rung's own the first time it is asked (fuser none, pgrep 3)`, noReply.map((x) => x.said));
      ok(gateOf(noReply[4].asked.every((x) => !('envAdd' in x.o))) && verdictOf(noReply[0].asked.every((x) => x.o.envAdd && x.o.envAdd.PATH === process.env.PATH)), 'no PATH in the hub\'s env ⇒ no PATH sent (the starter\'s own) — never an empty one', noReply[4].asked.map((x) => x.o));
      // (f) RED (r4793): the tip da7320225's reading — through runViaStarter's table — reads an output past the buffer, a run that rejects
      // and an end with neither a number nor a signal as exit 1, «nobody owns it»: three live sockets retired as dead
      const TIP3 = C3.tip, TIPKIND = { [TIP3.over.sock]: 'overflow', [TIP3.rej.sock]: 'reject', [TIP3.noexit.sock]: 'no-exit' };
      mute = (cmd, args) => kindAnswer(TIPKIND[sockOf(args)], cmd);
      let tipT; try { tipT = await logged(async () => TIP3.X.api.reprobePending()); } finally { mute = null; }
      // r10889 (T3, lane hub-loop-stalls): the second rung's «none» counts only when it is a clean one — the rejected run's exit 1 carries the
      // rejection's words on its error stream, so its «none» is no answer even through that table; the two silent misreads still retire
      ok(tipT.r.dead.slice().sort().join() === [TIP3.over.sock, TIP3.noexit.sock].sort().join() && ![TIP3.over, TIP3.noexit].some((x) => fs.existsSync(x.sockPath))
        && tipT.r.open.includes(TIP3.rej.sock) && fs.existsSync(TIP3.rej.sockPath),
        `RED: the tip's reading through runViaStarter's table — an output past the buffer and an end with no number and no signal each read as «nobody owns it»: ${tipT.r.dead.length} sockets retired as dead (the rejected run's words keep its own «none» no answer since r10889 T3: open)`, tipT.r);
      // (b) THE STARTER ANSWERS — every question asked of it, none started from this process; their bounds, buffer and PATH as runChild's
      const v = await husk(M3.dOld), q0 = rec.length, d1 = direct.length;
      const b = await logged(async () => M3.X.api.reprobePending());
      await until(() => !alive(v.pid), 3000);
      const asked3 = rec.slice(q0);
      ok(tools(asked3.map((x) => x.cmd)) === 'fuser fuser fuser fuser fuser pgrep' && tools(direct.slice(d1)) === '', `the pass's six questions — fuser ×5 (four sockets, then the retired one's master), pgrep ×1 (a dead socket's rung) — asked of the starter, NONE started from the hub's process (${tools(direct.slice(d1)) || 'none'})`, asked3.map((x) => x.cmd));
      ok(verdictOf(asked3.every((x) => x.o.timeoutMs === (x.cmd === 'sh' ? 20000 : 2000) && x.o.maxBuffer === 4 * 1024 * 1024 && x.o.capture === true && x.o.envAdd && x.o.envAdd.PATH === process.env.PATH && Object.keys(x.o.envAdd).length === 1)),
        'THE BOUND, THE BUFFER AND THE ENV each hands: fuser / pgrep 2 s, runChild\'s 4 MiB, the hub\'s PATH of the moment and no other name', asked3.map((x) => ({ cmd: x.cmd, o: x.o })));
      ok(b.r.alive.sort().join() === [M3.up.sock, M3.dNew.sock].sort().join() && b.r.dead.join() === M3.gone.sock && b.r.duplicate.join() === M3.dOld.sock && !b.r.open.length
        && !fs.existsSync(M3.gone.sockPath) && !fs.existsSync(M3.dOld.sockPath) && gateOf(signals.some(([pid, sig]) => pid === v.pid && sig === 'SIGTERM')) && !alive(v.pid),
        `…with the release's answers: alive ${b.r.alive.join(' ')} · dead ${b.r.dead.join(' ')} · the older duplicate retired (its program proven ended), its wrapper and then its socket's master — the wrapper's proven parent — SIGTERMed by their births`, b.r);
      // (c) RED: a copy whose re-probe runner is the release's (runChild)
      const O3 = C3.old;
      mode(O3.up.sock, 'alive'); mode(O3.gone.sock, 'dead'); mode(O3.dOld.sock, 'alive'); mode(O3.dNew.sock, 'alive');
      programAs(O3.dOld, deadChild()); programAs(O3.dNew, liveChild());
      const v2 = await husk(O3.dOld), q1 = rec.length, d2 = direct.length;
      const o = await logged(async () => O3.X.api.reprobePending());
      await until(() => !alive(v2.pid), 3000);
      ok(tools(direct.slice(d2)) === 'fuser fuser fuser fuser fuser pgrep' && rec.length === q1 && o.r.duplicate.join() === O3.dOld.sock && o.r.dead.join() === O3.gone.sock,
        `RED: a copy with the release's runner — the same tally, its six questions started from the hub's process (${tools(direct.slice(d2))})`, { direct: direct.slice(d2), tally: o.r });
      ok(line(M3) !== '' && line(M3) === line(O3), `the Diagnostics line the same on both roads: ${line(M3)}`, { mine: line(M3), old: line(O3) });
      // (d) RED: the release's «no answer» (TIMEOUT / ENOENT only) — a start that failed reads «nobody owns it» and a live socket is retired
      mute = () => ({ started: false, code: null, error: 'EAGAIN' });
      const n4 = await logged(async () => C3.na.X.api.reprobePending()); mute = null;
      ok(n4.r.dead.join() === C3.na.gone.sock && !fs.existsSync(C3.na.gone.sockPath), `RED: the release's «no answer» — an EAGAIN start reads as «nobody owns it»: ${n4.r.dead.join(' ')} retired as dead`, n4.r);
      // (e) THE THREE ROADS of the pass, read from its text: the alive rung, a remote member's fuser, the duplicate retire (ONE road
      // since B-b2d3 step 2: a decided pair's losers and an undecided pair's proven-ended members) —
      // each names the starter's runner (a remote member's leg needs a machine; this reads it), none runChild
      const rpAt = brSrc.indexOf('async function reprobePass(onlyKeys = null) {'), rpEnd = rpAt >= 0 ? brSrc.indexOf('\n}\n', rpAt) : -1, rp = rpAt >= 0 && rpEnd > rpAt ? brSrc.slice(rpAt, rpEnd) : '';
      const roads = (t) => ({ starter: t.split('starterP').length - 1, runChild: t.split('runChildP').length - 1, asks: t.split('ownedP(').length - 1 + t.split('retireDuplicate(').length - 1 });
      const rr = roads(rp), red5 = roads(editAnchor(rp, 'ownedP(path.join(SOCKETS_DIR, r.sockFile), false, undefined, undefined, starterP)', 'ownedP(path.join(SOCKETS_DIR, r.sockFile), false)', 'src/server/boot-restore.js reprobePass'));   // stale-pins: kept (the release's call, put back in a RED text)
      ok(rp !== '' && rr.starter === 3 && rr.runChild === 0 && rr.asks === 3, `the pass's three asking calls name starterP (${rr.starter}), none runChildP (${rr.runChild})`, rr);
      ok(red5.starter === 2 && red5.asks === 3, `RED: the remote member's fuser back on its default runner — the count says it (${red5.starter} of 3)`, red5);
    } finally { CPm.ChildProcess.prototype.spawn = realCpSpawn; CS.setChildStarter(real); mute = null; }
  }


  console.log('④ the census: no sync child in the boot restore');
  {
    const SYNC = /\b(?:execFileSync|spawnSync|execSync)\b/g;
    const sites = (src) => [...src.matchAll(SYNC)].length;
    ok(sites(brSrc) === 0, `src/server/boot-restore.js: ${sites(brSrc)} execFileSync / spawnSync / execSync site(s) — none allowed`);
    // pinned here too, in a fast suite (B-b2d3's births follow, its round's should); test-writer-sweep §11 keeps its own (its advertised assert
    // count stands in an INDEX line held verbatim)
    ok(!/fdScanShellFns|vs_fd_scan/.test(brSrc.split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).join('\n')), 'boot-restore asks NO fd scan (B-b2d3 step 2) — neither the shared one nor a copy of it');
    ok(!/live-conversation fd scan failed/.test(brSrc), 'the restore\'s «fd scan failed» line left with its scan (B-b2d3 step 2: no pair waits on it)');   // stale-pins: kept (the line's absence, on purpose)
    for (const plant of ["require('child_process').execFileSync('fuser', [socketPath], { timeout: 2000 });", "require('child_process').spawnSync('pgrep', ['-f', socketPath]);", "require('child_process').execSync('true');"])
      ok(sites(brSrc.replace('function restoreSessions() {\n', `function restoreSessions() {\n  try { ${plant} } catch { }\n`)) === 1, `CONTROL: a planted ${plant.split('(')[1].split('.')[1] || plant.slice(0, 30)} in restoreSessions is RED`);
  }

  console.log('⑤ B-cd4b: the survivors\' attaches in bounded batches (every survivor in the live set at once; one used before its batch is attached at once)');
  {
    // 20 survivors no probe answered (adopted ALIVE, as ③): restoreSessions returns with all 20 in the live set and NONE attached
    // (the round's follow: a restore bigger than one batch attaches from the next loop turn on — the registration's turn holds no
    // attach); they attach a batch a turn (src/server/loop-turns.js — the listen step's turns in the same queue: a step asked
    // right after the restore returns, as server.js asks the rest of its listen step, runs AFTER the first batch and BEFORE the
    // second: a batch never shares a turn with it), each waiting one carrying its attach-at-first-use
    // (`_attachPending` — every door that writes to its pty asks it first): one USED before its batch is attached at once and
    // never again; one whose attach throws stays pending (said) and its next use attaches it; one that ended while it waited is
    // never attached; every attach takes the local road (`restore: true`); the restore's timing said once. THE DOOR (the real
    // sender, src/server/user-input.js send): a chat message to a survivor whose attach still waits is written after its attach,
    // never refused. RED: the bound taken away (one batch of all) ⇒ every attach in the listen turn; the attach-at-first-use taken
    // away ⇒ the used one waits for its batch; the door's ask taken away ⇒ «not a live chat session», nothing written; the first
    // batch put back in the registration's turn ⇒ 8 attached at its return; the batches chained by setImmediate ⇒ the second
    // batch runs before the step asked after the first (the two share a turn)
    const BATCH = 'const ATTACH_BATCH = 8,';
    const LT = require(path.join(REPO, 'src/server/loop-turns.js'));   // the ONE queue (a copy of the restore requires the same file)
    const run = async (BRm, tag) => {
      const opts = [], byId = new Map(), threw = new Set(), order = []; let throwId = null;
      const X = instance(BRm, dataDir(tag), { onAttach: (id, s, o) => { order.push(id); opts.push(o || null); if (id === throwId && !threw.has(id)) { threw.add(id); throw new Error('spawn EAGAIN (planted)'); } byId.set(id, o || null); } });
      const socks = Array.from({ length: 20 }, (_, i) => X.add(300 + i));
      throwId = socks[15].id;
      const t = await logged(async () => X.api.restoreSessions());
      const pending = () => [...X.activeSessions.values()].filter((v) => typeof v._attachPending === 'function').length;
      const atReturn = { live: X.activeSessions.size, attached: X.attached.length, pending: pending() };
      // THE ROUND'S MUST (wzvgb5033): two survivors WRITE after the restore read their buffers — one waits for a later batch, one is
      // used first; each attach must hand what was written meanwhile (whole records: the read's partial last line «$ » with it)
      const GROWN = 'line written after the read\n{"type":"result","subtype":"success"}\n';
      fs.appendFileSync(socks[18].buf, GROWN); fs.appendFileSync(socks[12].buf, GROWN);
      const usedId = socks[12].id, used = X.activeSessions.get(usedId);
      const usedPend = !!used && typeof used._attachPending === 'function';
      if (usedPend) used._attachPending();   // a door's ask, before the survivor's batch
      const usedAtOnce = X.attached.includes(usedId);
      const gone = socks.find((x) => !X.attached.includes(x.id) && x.id !== throwId); if (gone) X.activeSessions.delete(gone.id);   // ends before its turn
      LT.turn(() => order.push('step'));   // the rest of the listen step, asked right after the restore returned (server.js hub.turn)
      const lines = [];
      const log0 = console.log, warn0 = console.warn; console.log = console.warn = (...a) => lines.push(a.join(' '));
      const RESTORED = /^\[boot-restore\] 20 survivor\(s\): registered in /;
      try { const tEnd = Date.now() + 5000; while (!(lines.concat(t.lines).some((l) => RESTORED.test(l)) && order.includes('step')) && Date.now() < tEnd) await new Promise((r) => setTimeout(r, 5)); }   // the restore's own last line (its batches are done) and the step's turn
      finally { console.log = log0; console.warn = warn0; }
      const si = order.indexOf('step'), early = socks.slice(0, 8).map((x) => x.id), late = socks.slice(8).map((x) => x.id);
      const stepBetween = si > 0 && order.slice(0, si).some((x) => early.includes(x)) && order.slice(0, si).every((x) => early.includes(x) || x === usedId) && order.slice(si + 1).length > 0 && order.slice(si + 1).every((x) => late.includes(x));
      const after = X.attached.length, thrown = X.activeSessions.get(throwId);
      const stillPending = !!thrown && typeof thrown._attachPending === 'function' && !X.attached.includes(throwId);
      if (stillPending) thrown._attachPending();   // its next use
      return { atReturn, usedPend, usedAtOnce, usedOnce: X.attached.filter((x) => x === usedId).length, after, goneAttached: gone ? X.attached.includes(gone.id) : null, stepBetween, stepAt: si, order: order.map((x) => (x === 'step' ? x : socks.findIndex((y) => y.id === x))),
        stillPending, thrownAttached: X.attached.includes(throwId), allLocal: opts.length > 0 && opts.every((o) => !!o && o.restore === true),
        cuBatched: (byId.get(socks[18].id) || {}).catchUp || null, cuUsed: (byId.get(usedId) || {}).catchUp || null, cuOther: (byId.get(socks[17].id) || {}).catchUp || null, GROWN,
        warned: lines.find((l) => /the attach failed \(spawn EAGAIN \(planted\)\) — it stays pending: its next use attaches it, or a retry in 2 s/.test(l)) || null,
        said: lines.concat(t.lines).find((l) => /^\[boot-restore\] 20 survivor\(s\): registered in \d+ ms; attached in \d+ batch\(es\) of ≤ 8 \(\d+ ms, the longest batch \d+ ms\); 1 attached at their first use; 2 caught up what they wrote since the read$/.test(l)) || null };
    };
    const g = await run(BR, 'batches');
    const r1 = await run(require(M.write('src/server/boot-restore.js', anchored(brSrc, BATCH, 'const ATTACH_BATCH = Infinity,', 'b-cd4b-one-pass'), 'cd4b-one-pass')), 'batches-red');
    const r2 = await run(require(M.write('src/server/boot-restore.js', anchored(brSrc, ' entry[2]._attachPending = entry.pend; }', ' }', 'b-cd4b-no-first-use'), 'cd4b-no-first-use')), 'batches-red2');
    const r3 = await run(require(M.write('src/server/boot-restore.js', anchored(brSrc, 'catchUp: cu && cu.text ? cu : null', 'catchUp: null', 'b-cd4b-no-catchup'), 'cd4b-no-catchup')), 'batches-red3');
    const r4 = await run(require(M.write('src/server/boot-restore.js', anchored(brSrc, '  if (total <= ATTACH_BATCH) one(); else loopTurn(one);', '  one();', 'b-cd4b-first-in-turn'), 'cd4b-first-in-turn')), 'batches-red4');
    const r5 = await run(require(M.write('src/server/boot-restore.js', anchored(brSrc, '    if (queue.length) { loopTurn(one); return; }', '    if (queue.length) { setImmediate(one); return; }', 'b-cd4b-immediate-chain'), 'cd4b-immediate-chain')), 'batches-red5');   // stale-pins: kept (the red plants the old chain)
    const cuOk = (c, G) => !!c && c.text === '$ ' + G && c.drop === '$ ';
    ok(gateOf(cuOk(g.cuBatched, g.GROWN)) && gateOf(cuOk(g.cuUsed, g.GROWN)) && g.cuOther === null,
      `THE ROUND'S MUST: a survivor that WROTE after the restore's read hands it to its attach, in the attach's turn — waiting for a later batch (${JSON.stringify(g.cuBatched)}) and used first; its read's partial last line moves with it (whole records); one that wrote nothing hands nothing`, { batched: g.cuBatched, used: g.cuUsed, other: g.cuOther });
    ok(r3.cuBatched === null && r3.cuUsed === null, 'RED: the catch-up dropped ⇒ the two attaches hand nothing — what was written in the window never reaches the conversation');
    ok(g.atReturn.live === 20 && g.atReturn.attached === 0 && g.atReturn.pending === 20 && gateOf(g.usedPend) && gateOf(g.usedAtOnce) && g.usedOnce === 1 && g.after === 18 && g.goneAttached === false
      && gateOf(g.stillPending) && gateOf(g.thrownAttached) && gateOf(g.allLocal) && !!g.warned && !!g.said && verdictOf(g.stepBetween),
      `20 survivors: all 20 in the live set when restoreSessions returns, ${g.atReturn.attached} attached in that turn (the registration's turn holds no attach), ${g.atReturn.pending} waiting with their attach-at-first-use; the step asked after the restore ran between the first and the second batch (the order: ${JSON.stringify(g.order)}); one USED before its batch attached at once (and once: ${g.usedOnce}); then the batches, the one that ended never, the one whose attach threw said and kept pending — its next use attached it; every attach on the local road; said: ${g.said}`, g);
    ok(r4.atReturn.attached === 8 && r5.stepBetween === false && r5.stepAt > 8,
      `RED: the first batch back in the registration's turn ⇒ ${r4.atReturn.attached} attached at its return; the batches chained by setImmediate ⇒ the second batch runs before the step asked after the first (the step at ${r5.stepAt}: ${JSON.stringify(r5.order)})`, { r4: r4.atReturn, r5: r5.order });
    ok(r1.atReturn.attached >= 19 && r2.usedPend === false && r2.usedAtOnce === false,
      `RED: one batch of all ⇒ every attach in the listen turn (${r1.atReturn.attached}); the attach-at-first-use taken away ⇒ a survivor used before its batch is not attached (${r2.usedAtOnce})`, { r1: r1.atReturn, r2: { usedPend: r2.usedPend, usedAtOnce: r2.usedAtOnce } });
    // ONE CARD, ONE CHAIN (round wed0m8jzl): a survivor whose attach ALWAYS throws — its retries shortened in a copy (20, 40,
    // 60 ms) — used twice while its first retry is armed, then once after the chain is spent: 1 batch + 2 uses + 3 retries + 1
    // use = 7 tries, ONE card, and each use while the retry is armed SAYS it arms none (the retries are counted once, so a second
    // chain shows as these words gone, not as more tries). RED: the chain's guard taken away ⇒ the two uses arm their own
    // retries (the words gone); the card's guard taken away ⇒ a second card at the use after the chain is spent
    const N5 = require(path.join(REPO, 'src/normalizers'));
    // AND UNDER AN END (主开发 r15459): two more whose FIRST attach throws, so each has a retry armed when a person's Terminate marks it — one
    // while its end runs (`_ending`), one that was ended and is not proven gone (`_endState` alone). Nothing attaches to either, by its retry or
    // by a use; the end that breaks clears its marks, and that one's retry attaches it. RED: the condition taken away (the release)
    // THE WAITS ARE FACTS, not times: the chain is spent at the sixth try, the ended end's retry at its second; one tail after them, longer than
    // the longest retry (60 ms), for the try that must not come
    const chain = async (BRm, tag, { red = false } = {}) => {
      const cards = []; const feed0 = N5.feedPeerCard; N5.feedPeerCard = (s, c) => { cards.push(c && c.text); return true; };
      try {
        let tries = 0; let bad = null;
        const asked = new Map();
        const X = instance(BRm, dataDir(tag), { onAttach: (id) => { asked.set(id, (asked.get(id) || 0) + 1); if (id === bad) { tries++; throw new Error('spawn EAGAIN (planted, always)'); } if ((id === way || id === left) && asked.get(id) === 1) throw new Error('spawn EAGAIN (planted, once)'); } });
        const socks = Array.from({ length: 5 }, (_, i) => X.add(400 + i)), way = socks[3].id, left = socks[4].id; bad = socks[1].id;
        await logged(async () => X.api.restoreSessions());
        const s1 = X.activeSessions.get(bad), sWay = X.activeSessions.get(way), sLeft = X.activeSessions.get(left);
        const armed = [asked.get(way), asked.get(left)].join() === '1,1' && typeof sWay._attachPending === 'function' && typeof sLeft._attachPending === 'function';
        Object.assign(sWay, { _ending: new Promise(() => { }), _endState: 'ending' }); Object.assign(sLeft, { _ending: null, _endState: 'not-proven-gone' });   // as src/ws-handler.js endSessionBody writes them
        if (sLeft._attachPending) sLeft._attachPending();   // a use: any page frame that names the row asks it
        const u2 = await logged(async () => { s1._attachPending(); s1._attachPending(); });   // two uses while the first retry is armed
        const armedSaid = (u2.lines || []).filter((l) => /its retry is armed already/.test(l));
        await logged(() => until(() => (red ? asked.get(way) > 1 && asked.get(left) > 1 : tries > 5), 3000));   // the shortened chain runs out (the red copy: both are attached under their end)
        const under = { armed, way: asked.get(way), left: asked.get(left), waits: typeof sWay._attachPending === 'function' };
        Object.assign(sWay, { _ending: null, _endState: null });                     // the end broke: both marks cleared (endSessionSettled)
        await logged(async () => { s1._attachPending(); });                          // a use after the chain is spent
        await logged(async () => { if (red) return; await until(() => asked.get(way) > 1, 3000); await sleep(90); });
        under.then = asked.get(way); under.attached = X.attached.includes(way); under.leftAttached = X.attached.includes(left);
        return { under, tries, cards: cards.length, pending: typeof s1._attachPending === 'function', failed: s1._attachFailed || null, armedSaid: armedSaid.length, uses: (u2.lines || []).slice(0, 2) };
      } finally { N5.feedPeerCard = feed0; }
    };
    const UNDER_END = "    if (session._ending || session._endState) { if (session._ending && !entry.timer) look(entry, ATTACH_RETRY_MS[Math.max(0, entry.tries - 1)]); return; }\n";
    const SHORT = (src) => anchored(src, 'ATTACH_RETRY_MS = [2000, 10000, 30000]', 'ATTACH_RETRY_MS = [20, 40, 60]', 'b-cd4b-short');
    const cg = await chain(require(M.write('src/server/boot-restore.js', SHORT(brSrc), 'cd4b-short')), 'chain');
    const noChain = anchored(SHORT(brSrc), "      if (entry.timer) { console.warn(", "      if (false) { console.warn(", 'b-cd4b-no-chain-guard');
    const cr1 = await chain(require(M.write('src/server/boot-restore.js', noChain, 'cd4b-no-chain-guard')), 'chain-red1');
    const cr2 = await chain(require(M.write('src/server/boot-restore.js', anchored(SHORT(brSrc), '      if (entry.carded) return;\n', '', 'b-cd4b-no-card-guard'), 'cd4b-no-card-guard')), 'chain-red2');
    ok(cg.tries === 7 && cg.cards === 1 && cg.armedSaid === 2 && gateOf(cg.pending) && verdictOf(/spawn EAGAIN/.test(cg.failed || '')),
      `ONE CARD, ONE CHAIN: an attach that always throws — 1 batch + 2 uses while its retry is armed + 3 retries + 1 use after = ${cg.tries} tries, ${cg.cards} card; each use said it armed none (${JSON.stringify(cg.uses)}); it stays pending, its failure named`, cg);
    ok(cr1.armedSaid === 0 && cr2.cards > 1, `RED: the chain's guard away ⇒ each failed use arms its own retry (none says it armed none: ${JSON.stringify(cr1.uses)}); the card's guard away ⇒ a card again (${cr2.cards} cards)`, { cr1, cr2 });
    ok(gateOf(cg.under.armed) && cg.under.way === 1 && gateOf(cg.under.waits) && cg.under.then === 2 && gateOf(cg.under.attached) && cg.under.left === 1 && cg.under.leftAttached === false,
      `UNDER AN END: a retry armed before the Terminate attaches nothing while the end runs (${cg.under.way} try, the one before it), and once the end broke and its marks were cleared it attaches (${cg.under.then} tries); a row ended and not proven gone is attached by neither its retry nor a use (${cg.under.left} try)`, cg.under);
    const cr3 = (await chain(require(M.write('src/server/boot-restore.js', anchored(SHORT(brSrc), UNDER_END, '', 'b-cd4b-under-an-end'), 'cd4b-under-an-end')), 'chain-red3', { red: true })).under;
    ok(gateOf(cr3.armed) && cr3.way === 2 && cr3.left === 2 && gateOf(cr3.leftAttached), `RED (the release: a retry asks for the row and its bridge alone): both are attached under their end (${cr3.way} and ${cr3.left} tries)`, cr3);
    // THE DOOR: the real sender, a chat survivor whose attach still waits
    const UI_HOOK = "    if (!session.pty && typeof session._attachPending === 'function') session._attachPending();";
    const uiSrc = fs.readFileSync(path.join(REPO, 'src/server/user-input.js'), 'utf8');
    const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
    const ad = new ClaudeCodeAdapter({ buffersDir: ROOT });
    const door = (UI) => {
      const written = [];
      const s = { mode: 'chat', backend: 'claude', buffer: '', pty: null };
      s._attachPending = () => { s._attachPending = null; s.pty = {}; };   // as the restore's: the pty is there once it returns
      const send = UI.createUserInputSender({ activeSessions: new Map([['w-pend', s]]), adapterRegistry: { get: () => ad }, BUFFERS_DIR: ROOT, broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput: (x, l) => written.push(l), log() { } }).send;
      const r = send('w-pend', 'typed before its batch', { msgId: 'm-pend', origin: 'ws' });
      return { r, written, attached: !!s.pty };
    };
    const dg = door(require(path.join(REPO, 'src/server/user-input.js')));
    const dr = door(require(M.write('src/server/user-input.js', anchored(uiSrc, UI_HOOK, '    // (the ask taken away)', 'b-cd4b-door'), 'cd4b-door')));
    ok(gateOf(dg.attached) && dg.written.length === 1 && gateOf(/typed before its batch/.test(dg.written[0])) && !(dg.r && dg.r.code === 'not_chat'),
      `the door (the real send): a chat message to a survivor whose attach still waits attaches it and is written (${dg.written.length} line), never refused`, dg);
    ok(!dr.attached && dr.written.length === 0 && !!dr.r && dr.r.code === 'not_chat', `RED the door's ask taken away: «${dr.r && dr.r.error}», nothing written — the message lost`, dr);
    ok(verdictOf(/async function handleMessage\(data\) \{\n(?:\s*\/\/[^\n]*\n)*\s*if \(data && typeof data\.sessionId === 'string' && activeSessions\) \{ const s = activeSessions\.get\(data\.sessionId\); if \(s && !s\.pty && !s\._ending && typeof s\._attachPending === 'function'\) s\._attachPending\(\); \}(?:[ \t]*\/\/[^\n]*)?\n\s*switch \(data\.type\) \{/.test(fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'))),
      'the page\'s socket (src/ws-handler.js): every message naming a session asks its attach-at-first-use BEFORE the switch (its input, an interrupt, a resize, an attach) — never under a conversation\'s end (B-318f) — pinned by text: the handler is not loaded here');
  }
  console.log('⑥ B-cd4b (round wzvgb5033): what a survivor wrote between the restore\'s read and its attach reaches the conversation');
  {
    // restoreCatchUp over real files: nothing new; appended (the plain case); the ring REWRITTEN (trimmed, a new file); another file
    const d6 = dataDir('catchup'), f6 = path.join(d6, 'buffers', 'cu.buf');
    const lines6 = Array.from({ length: 30 }, (_, i) => `{"type":"x","n":${i},"pad":"${'p'.repeat(24)}"}`);
    const partial6 = '{"type":"res', more6 = 'ult","subtype":"success"}\n{"type":"system","subtype":"session_state_changed","state":"idle"}\n';
    fs.writeFileSync(f6, lines6.join('\n') + '\n' + partial6);
    const rb6 = BR.restoreBufOf(f6, fs.readFileSync(f6));
    const none6 = BR.restoreCatchUp(rb6);
    fs.appendFileSync(f6, more6);
    const app6 = BR.restoreCatchUp(rb6);
    fs.writeFileSync(f6 + '.tmp', lines6.slice(10).join('\n') + '\n' + partial6 + more6); fs.renameSync(f6 + '.tmp', f6);
    const rew6 = BR.restoreCatchUp(rb6);
    fs.writeFileSync(f6, '{"type":"another conversation"}\n');
    const lost6 = BR.restoreCatchUp(rb6);
    ok(none6 === null && !!app6 && app6.text === partial6 + more6 && app6.drop === partial6 && !!rew6 && rew6.text === app6.text && rew6.drop === partial6 && !!lost6 && verdictOf(/rewritten/.test(lost6.skipped || '')),
      `restoreCatchUp: nothing new ⇒ nothing; appended ⇒ the read's partial last line + what followed (whole records); the ring rewritten ⇒ found after the read's last whole line, the same text; another file ⇒ said, nothing fed («${lost6 && lost6.skipped}»)`, { none6, app6, rew6, lost6 });
    // the backfill (PURE): the LAST source a buffer holds; none ⇒ unset; it reads the restore's own copy, never `<id>.buf` by name
    ok(BR.lastApiKeySource('{"apiKeySource":"none"}\n{"apiKeySource":"ANTHROPIC_API_KEY"}\n') === 'ANTHROPIC_API_KEY' && BR.lastApiKeySource('{"apiKeySource":"ANTHROPIC_API_KEY"}\n{"apiKeySource":"none"}\n') === 'none' && BR.lastApiKeySource('{"type":"system","subtype":"init"}\n') === null && BR.lastApiKeySource('') === null,
      'the backfill: the LATER of two billing sources wins (both orders); a buffer with none ⇒ unset (no meta write follows a null)');
    ok(gateOf(/const src = billingRead\.has\(s\) \? billingRead\.get\(s\) : lastApiKeySource\(typeof s\.buffer === 'string' \? s\.buffer : ''\);/.test(brSrc)) && gateOf(/const src = lastApiKeySource\(savedBuffer\); if \(src\) billingRead\.set\(session, src\);/.test(brSrc)) && verdictOf(/if \(src\) \{\n\s*s\._apiKeySource = src;/.test(brSrc)),
      'the backfill writes the source the REGISTRATION read (r1487: nothing fed after the attach takes it away), else the copy the restore holds (`s.buffer`: the file resolveWrapperFiles named, a counter collision included), and only a source it found — pinned by text');
    // THE CONSUMER SIDE (src/server/session-stdout.js setupSessionPty `catchUp`, the REAL claude consumer): the caught-up records are
    // parsed before the pty's first byte, the buffer holds them once (the partial line not doubled). RED: the feed taken away
    const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
    const soOf = (mod, tag) => { const dd = dataDir(tag); const engine = new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true });
      return mod.create({ rootDir: dd, BUFFERS_DIR: path.join(dd, 'buffers'), META_DIR: path.join(dd, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(dd, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(), engine,
        checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
        getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn(), getPages: () => null, getPermissionRules: () => null, agentEnv: () => ({}) }); };
    const { ptyListeners } = require(path.join(REPO, 'src/pty-duck.js'));
    const { createMessageManager } = require(path.join(REPO, 'src/normalizers'));
    const fed = (so) => {
      const Ld = ptyListeners(), Le = ptyListeners();
      const duck = { pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write() { }, resize() { }, kill() { } };
      const sid = 'w-cu6', drop = '{"type":"sys';
      const text = drop + 'tem","subtype":"status","status":"x"}\n{"type":"system","subtype":"init","session_id":"cu6","apiKeySource":"caught-up"}\n';
      const sess = { mode: 'chat', backend: 'claude', buffer: '{"type":"old"}\n' + drop, sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', sid) };
      let threw = null; try { so.setupSessionPty(sess, sid, duck, { catchUp: { text, drop } }); } catch (e) { threw = String((e && e.message) || e); }
      return { threw, apiKeySource: sess._apiKeySource || null, buffer: sess.buffer, want: '{"type":"old"}\n' + text };
    };
    const soSrc = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8');
    const fg = fed(soOf(require(path.join(REPO, 'src/server/session-stdout.js')), 'cu-so'));
    const fr = fed(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '      for (const cb of caught) { try { cb(catchUp.text); }', '      for (const cb of []) { try { cb(catchUp.text); }', 'b-cd4b-no-feed'), 'cd4b-no-feed')), 'cu-so-red'));
    ok(!fg.threw && fg.apiKeySource === 'caught-up' && fg.buffer === fg.want,
      `the consumer side: the caught-up records reach the REAL claude consumer before the pty's first byte (its init parsed: apiKeySource «${fg.apiKeySource}») and the buffer holds them once, the partial line not doubled`, fg);
    ok(!fr.threw && fr.apiKeySource === null, 'RED: the feed taken away ⇒ the consumer never sees the caught-up init (apiKeySource unset): what the CLI said in the window is lost to the conversation', fr);
    // an attach that keeps failing is said AT THE CONVERSATION (the card road) and in the send's own words, never «not a live chat session»
    ok(gateOf(/require\('\.\.\/normalizers'\)\.feedPeerCard\(session, \{ fromName: 'VibeSpace', kind: 'notification', text: `This conversation could not be reconnected after the restart \(\$\{why\}\)/.test(brSrc))
      && gateOf(/if \(!session\.pty && session\._attachFailed\) return \{ ok: false, code: 'attach_failed'/.test(fs.readFileSync(path.join(REPO, 'src/server/user-input.js'), 'utf8')))
      && gateOf(/if \(session && !session\.pty && typeof session\._attachPending === 'function'\) session\._attachPending\(\);/.test(fs.readFileSync(path.join(REPO, 'src/server/input-road.js'), 'utf8')))
      && verdictOf(/return s && \(s\.pty !== null \|\| typeof s\._attachPending === 'function'\) \? null : \{ cause: 'not-running'/.test(fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8'))),
      'a survivor whose attach spent its retries: ONE card at the conversation, and a send answers «could not be reconnected after the restart (its words)»; the permission answer asks the attach first; the deliverer\'s wake gate counts a waiting survivor as running (r587) — pinned by text');
  }
  console.log('⑥b B-cd4b (the round\'s follow): the catch-up\'s close is said when it fails, never swallowed (test-fd-close-census\'s law)');
  {
    // the descriptor's close answers EBADF once (the real close done first: nothing leaks) — the catch-up still returns what it read,
    // and SAYS the close's errno and the file. RED: the empty catch put back ⇒ the same return, nothing said
    const fc = path.join(dataDir('close'), 'buffers', 'fc.buf');
    fs.writeFileSync(fc, '{"type":"a"}\n{"ty'); const rbc = BR.restoreBufOf(fc, fs.readFileSync(fc)); fs.appendFileSync(fc, 'pe":"b"}\n');
    const failClose = async (Mod) => {
      const c0 = fs.closeSync; let n = 0;
      fs.closeSync = (fd) => { c0(fd); if (!n++) { const e = new Error('EBADF: bad file descriptor, close'); e.code = 'EBADF'; throw e; } };
      try { return await logged(async () => Mod.restoreCatchUp(rbc)); } finally { fs.closeSync = c0; }
    };
    const SAID = "catch (e) { console.warn(`[boot-restore] the catch-up could not close its descriptor of ${rb.file} (${(e && e.code) || (e && e.message) || e})`); }";
    const cg6 = await failClose(BR), cr6 = await failClose(require(M.write('src/server/boot-restore.js', anchored(brSrc, SAID, 'catch { }', 'b-cd4b-close-swallowed'), 'cd4b-close-swallowed')));
    const saidRe = /^\[boot-restore\] the catch-up could not close its descriptor of \S*fc\.buf \(EBADF\)$/;
    const read6 = (x) => !!x.r && x.r.text === '{"type":"b"}\n' && x.r.drop === '{"ty';
    ok(gateOf(read6(cg6)) && cg6.lines.filter((l) => saidRe.test(l)).length === 1, `a failed close is said once (${JSON.stringify(cg6.lines)}) and the catch-up still returns what it read (${JSON.stringify(cg6.r)})`, cg6);
    ok(gateOf(read6(cr6)) && !cr6.lines.some((l) => /could not close/.test(l)), 'RED: the empty catch put back ⇒ the same return, the failed close unheard', cr6);
  }
  console.log('⑦ B-cd4b (the round\'s follow): one job a loop turn — the listen step in turns of its own, the restore\'s batches in the same queue');
  {
    // src/server/loop-turns.js — asked from a TIMERS callback (the listen callback ran in one: the restore's probes ended on their
    // cap on the first test machine): a timer asked beside the ask fires BEFORE the first job (a timers phase between the asking
    // turn and the job: the loop turned), and the first job's own immediate runs before the second job (the second is a turn
    // later). RED: a hop by setImmediate alone ⇒ the job runs in the asking turn's own check phase, before the timer (one hold
    // for the loop's clock); every queued job in one hop ⇒ the second job runs before the first's immediate (one turn)
    const ltSrc = fs.readFileSync(path.join(REPO, 'src/server/loop-turns.js'), 'utf8');
    const seq = (T) => new Promise((resolve) => setTimeout(() => {
      const seen = [], push = (x) => { seen.push(x); if (seen.length === 4) resolve(seen); };
      setTimeout(() => push('timer'), 0);
      T.turn(() => { push('job1'); setImmediate(() => push('imm1')); });
      T.turn(() => push('job2'));
    }, 0));
    const lg = await seq(require(path.join(REPO, 'src/server/loop-turns.js')));
    const lr1 = await seq(require(M.write('src/server/loop-turns.js', anchored(ltSrc, 'setTimeout(() => setImmediate(next), 0)', 'setImmediate(next)', 'b-cd4b-turn-immediate'), 'cd4b-turn-immediate')));
    const lr2 = await seq(require(M.write('src/server/loop-turns.js', anchored(ltSrc, '  const fn = queue.shift();\n  try { if (fn) fn(); }', '  const fn = () => { while (queue.length) queue.shift()(); };\n  try { if (fn) fn(); }', 'b-cd4b-turn-all'), 'cd4b-turn-all')));
    ok(lg.join() === 'timer,job1,imm1,job2', `one job a loop turn: asked from a timers callback, the first job runs after the next timers phase (${lg.join(' → ')}), the second a turn after the first`, lg);
    ok(lr1.indexOf('job1') < lr1.indexOf('timer') && lr2.indexOf('job2') < lr2.indexOf('imm1'), `RED: a hop by setImmediate alone ⇒ the job before the timer (${lr1.join(' → ')}); every job in one hop ⇒ the second before the first's immediate (${lr2.join(' → ')})`, { lr1, lr2 });
    // a job that THROWS (planted; the process's uncaught handler hears it, as the hub's own does): the job asked after it still runs.
    // RED: the re-arm taken out of the finally ⇒ the queue stops at the throw (the next job never runs)
    const thrownSeq = async (T) => {
      const heard = [], ran = [];
      const onU = (e) => { if (e && e.message === 'planted: a job that throws') heard.push(1); else throw e; };
      process.on('uncaughtException', onU);
      try {
        T.turn(() => { throw new Error('planted: a job that throws'); }); T.turn(() => ran.push('after'));
        const tEnd = Date.now() + 300; while (!ran.length && Date.now() < tEnd) await new Promise((r) => setTimeout(r, 5));
        return { heard: heard.length, ran: ran.length };
      } finally { process.removeListener('uncaughtException', onU); }
    };
    const tg7 = await thrownSeq(require(path.join(REPO, 'src/server/loop-turns.js')));
    const tr7 = await thrownSeq(require(M.write('src/server/loop-turns.js', anchored(ltSrc, '  try { if (fn) fn(); } finally { if (queue.length) hop(); else armed = false; }', '  if (fn) fn();\n  if (queue.length) hop(); else armed = false;', 'b-cd4b-turn-no-rearm'), 'cd4b-turn-no-rearm')));
    ok(tg7.heard === 1 && tg7.ran === 1, `a job that throws: the throw reaches the process and the job after it still runs (${tg7.ran} ran)`, tg7);
    ok(tr7.heard === 1 && tr7.ran === 0, `RED: the re-arm out of the finally ⇒ the queue stops at the throw (${tr7.ran} ran after it)`, tr7);
    // server.js (pinned by text: it is not loaded here): the listen callback's restore in a turn of its own ('restore'), the rest of
    // the step in the turn after it ('listen'); the person's CLI index configured in that last turn (its boot write lists the
    // survivors); the hub's turns named through the boot trace; the front holds new connections until the last turn (test-tls-demux §6)
    const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    const lA = srv.indexOf('  migrateLegacyHomeProjects(); hub.turn(() => { //'), lB = srv.indexOf('\n  restoreSessions(); hub.turn(() => { bootBrowserKeeper(); ');
    const lI = srv.indexOf("try { require('./src/server/local-index.js').configure("), lEnd = srv.indexOf("\n}, 'listen-rest'); }, 'restore'); })));");   // the separation's B2b: the listen rides .finally(() => hubForm.then(…)) — one more close
    ok(lA > 0 && srv.indexOf('\n', lA) === lB && lI > lB && lEnd > lI && srv.split("require('./src/server/local-index.js').configure(").length === 2
      && verdictOf(/const hub = require\('\.\/src\/server\/tls\.js'\)\.create\(\{[^\n]*, step: \(name, fn\) => bootTrace\.step\(name, fn\) \}\);/.test(srv)),
      'server.js: the restore\'s registration in a loop turn of its own (\'restore\'), the rest of the listen step in the turn after it (\'listen-rest\'), the CLI index configured in that last turn, the turns named in the boot trace');
  }

  console.log('⑥ r11131: WHAT THE PASS SAYS OF ITS CAP IS TRUE WHICHEVER OF ITS TWO CLOCKS ENDS IT — the walk\'s bound placed first');
  {
    // THE PLACEMENT, by no clock: the walk's ONE fuser starts with the cap's remainder as its bound and answers TIMEOUT at it; the cap's
    // own timer — the one whose function writes «capped» — is taken by the scene as the pass sets it and never let go while the pass
    // runs. So the walk's clock ends the pass at the cap's moment, every ask cut by it, on a machine of any pace. (Before: the thread
    // held 250 ms between the two starts, the walk's answer due that much before the timer. A loop that then went 250 ms without a turn
    // had both due at once, and under twelve lanes the timer said «capped» in the red copy.) A walk that never ends the pass would
    // hang here: the timer comes after 30 s, and `came` tells it
    const CAP6 = 250;
    const scene = async (BRm, tag) => {
      const X = instance(BRm, dataDir('capword-' + tag)); for (let i = 501; i <= 512; i++) X.add(i);
      const real = globalThis.setTimeout; let taken = 0, came = false;
      globalThis.setTimeout = function (fn, ms, ...a) {
        if (typeof fn !== 'function' || !String(fn).includes('out.capped = true')) return real.call(this, fn, ms, ...a);
        taken++; return real.call(this, () => { came = true; fn(...a); }, 30000);
      };
      const cap0 = process.env.VIBESPACE_PROBE_CAP_MS; process.env.VIBESPACE_PROBE_CAP_MS = String(CAP6);
      const t0 = Date.now();
      try { const out = await X.api.probeSockets(); return { out, ms: Date.now() - t0, placed: taken === 1 && !came, facts: X.api.probeFacts(out) }; }
      finally { globalThis.setTimeout = real; process.env.VIBESPACE_PROBE_CAP_MS = cap0; }
    };
    const WORD = "    if (capCut) out.capped = true;   // r11131: the walk's clock ended the pass at the cap's moment — capped, as the timer's would say\n";
    const TIMERONLY = require(M.write('src/server/boot-restore.js', editAnchor(brSrc, WORD, '', 'src/server/boot-restore.js'), 'cap-word-timer-only'));
    const cure = await scene(BR, 'cure');
    const allFuser = (o) => o.unanswered.size === 12 && [...o.unanswered.values()].every((q) => q === 'fuser');
    ok(cure.placed && allFuser(cure.out) && cure.out.capped === true,
      `the walk's bound ends the pass, the cap's timer held back by the scene: twelve unanswered at ${cure.ms} ms — and the pass says «capped» (${cure.out.capped})`, { placed: cure.placed, ms: cure.ms, capped: cure.out.capped, unanswered: [...cure.out.unanswered] });
    ok(!!cure.facts && cure.facts.capped === true && cure.facts.unanswered === 12, `…the boot trace's restore-probes facts carry it: ${JSON.stringify(cure.facts && { capped: cure.facts.capped, unanswered: cure.facts.unanswered })}`, cure.facts);
    const red = await scene(TIMERONLY, 'red');
    ok(red.placed && allFuser(red.out) && red.out.capped === false,
      `RED (this tip: only the cap's timer says it): the same placement — twelve unanswered at ${red.ms} ms, the pass ended at the cap's moment by the walk's clock, and «capped» is ${red.out.capped}`, { placed: red.placed, ms: red.ms, capped: red.out.capped });
  }

  console.log('⑦ B-6bb9: A CAP THAT COMES LATE — what lies in the pipes is read first, and the second question is still asked');
  {
    // THE STAND, by no load: the scene takes the cap's timer as the pass sets it (the walk's one fuser is started by then, in the same turn) and
    // keeps this thread, in the check phase, until that child has ended — its answer lies in the pipe, unread. The clock then reads 4 s past
    // the cap, and the timer's function is due as the loop goes on: its clocks first, its pipes after them, as after any stand. (Where the
    // child's end was read before the scene came to it, or its stand-in could not answer, nothing was placed: the scene is laid again)
    // `told`: in which turn after the stand this loop told the child's exit and its close, and with what code — a full machine may hand an end on
    // a moment late, so the copy that has its turns alone is judged on a scene whose close was told within them (the close comes at the end of the
    // second turn; a copy with two turns heard nothing, six scenes of six)
    const CAP7 = 25000, LATE7 = 4000, SOON7 = 300;
    let laid = 0;
    const once = async (BRm, tag, late) => {
      const X = instance(BRm, dataDir(`late-${tag}-${++laid}`)), up = X.add(521), over = X.add(522); mode(up.sock, 'alive'); mode(over.sock, 'dead');
      const timer = globalThis.setTimeout, clock = Date.now, CPm = require('child_process'), spawn0 = CPm.ChildProcess.prototype.spawn, made = [], told = {}, began = clock(); let taken = 0, lay = false, asked = 0, turn = 0;
      const stateOf = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return s.slice(s.lastIndexOf(')') + 2, s.lastIndexOf(')') + 3); } catch { return ''; } };
      const tick = () => { if (++turn < 50) setImmediate(tick); };
      const stand = (fire) => {
        const cell = new Int32Array(new SharedArrayBuffer(4)), c = made[0]; asked = made.length;
        for (let i = 0, s = ''; c && i < 4000 && (s = stateOf(c.pid)) && !(lay = s === 'Z'); i++) Atomics.wait(cell, 0, 0, 5);
        if (c) { c.once('exit', (code) => { told.exit = turn; told.code = code; }); c.once('close', () => { told.close = turn; }); }
        const off = CAP7 + late - (clock() - began); Date.now = () => clock() + off; timer(fire, 0); setImmediate(tick); Atomics.wait(cell, 0, 0, 5);
      };
      CPm.ChildProcess.prototype.spawn = function (...a) { made.push(this); return spawn0.apply(this, a); };
      globalThis.setTimeout = function (fn, ms, ...a) { if (typeof fn !== 'function' || !String(fn).includes('out.capped = true') || taken++) return timer.call(this, fn, ms, ...a); setImmediate(stand, fn); return timer.call(this, () => { }, 0); };
      const cap0 = process.env.VIBESPACE_PROBE_CAP_MS; process.env.VIBESPACE_PROBE_CAP_MS = String(CAP7);
      try { const out = await X.api.probeSockets(); return { placed: taken >= 1 && asked === 1 && lay && !told.code, told: { ...told }, up: out.alive.get(up.sock), over: out.alive.get(over.sock), capped: out.capped, unanswered: [...out.unanswered.values()] }; }
      finally { globalThis.setTimeout = timer; Date.now = clock; CPm.ChildProcess.prototype.spawn = spawn0; process.env.VIBESPACE_PROBE_CAP_MS = cap0; }
    };
    const scene = async (BRm, tag, { late = LATE7, within = 0 } = {}) => { let r = null; for (let k = 1; k <= 6; k++) { r = { ...await once(BRm, tag, late), laid: k }; if (within && !(r.told.close <= within)) r.placed = false; if (r.placed) break; } return r; };
    const TURNS = '        let turns = CAP_TURNS; const speak = () => { if (closed) return; if (--turns > 0) setImmediate(speak); else { out.capped = true; r(); } };\n        setImmediate(speak);\n', AGAIN = '        if (!more) { const late = Math.max(0, Date.now() - until); more = late + Math.min(CAP_HEAR_MS, capMs / 10) + Math.min(CAP_STOOD_MS, late); cap = setTimeout(due, more - late); return; }\n';
    const ATONCE = require(M.write('src/server/boot-restore.js', editAnchor(editAnchor(brSrc, TURNS, '        out.capped = true; r();\n', 'src/server/boot-restore.js'), AGAIN, '', 'src/server/boot-restore.js'), 'cap-at-once'));
    const ONCEONLY = require(M.write('src/server/boot-restore.js', editAnchor(brSrc, AGAIN, '', 'src/server/boot-restore.js'), 'cap-turns-only'));
    const cure = await scene(BR, 'cure'), atOnce = await scene(ATONCE, 'at-once'), turns = await scene(ONCEONLY, 'turns', { within: 3 }), soon = await scene(BR, 'soon', { late: SOON7 });
    console.log(`  · the scenes, laid and told: ${JSON.stringify([cure, atOnce, turns, soon].map((r) => [r.laid, r.told]))}`);
    ok(cure.placed && cure.up === true && cure.over === false && cure.capped === false && cure.unanswered.length === 0, "a cap that comes 4 s late over an answer that lies in its pipe: the running one is heard, the ended one is asked its second question and found ended, nothing is «capped»", cure);
    ok(atOnce.placed && atOnce.up == null && atOnce.over == null && atOnce.capped === true && atOnce.unanswered.length === 2, 'RED (the release: the cap speaks at once): neither is heard, though the answer lay there', atOnce);
    ok(turns.placed && turns.up === true && turns.over == null && turns.capped === true && turns.unanswered.join() === 'pgrep', 'RED (what lies there is read, no time is given): the running one is heard, the ended one has no second question — it would come back as running', turns);
    ok(soon.placed && soon.up === true && soon.over !== true && !soon.unanswered.includes('fuser'), 'a cap 0.3 s late: what lies there is heard all the same (its second question has a second, and is not judged here)', soon);
  }
} catch (e) { fail++; console.error('  ✗ threw: ' + (e && e.stack || e)); }
{ const rest = await endRest(heldNow()); ok(rest.held > 0 && rest.ok, `nothing this suite started runs on past it: ${rest.held} held by handle or birth, ${rest.stood.length} still ran and were ended there`, rest.left); }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
