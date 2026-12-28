#!/usr/bin/env node
// THE MEMORY BOUND OF A BACKGROUND JOB (lane jobs-memory-bound, F6 of B-7f9e, 2026-10-26) — the FAST half: PURE rows and the real
// engine IN-PROCESS over hand-written run records; NOTHING is spawned (no child_process here — the engine's _spawn records the
// start). A fleet pod's cgroup has memory.oom.group=1: ONE process past the container's limit kills the WHOLE pod, the hub with
// it (the forensics of 2026-10-27: 638 restarts in 74 h). The legs that spawn REAL scopes and processes are HEAVY by the tier
// rule (B-f4cb): scripts/test-jobs-memory-scopes.mjs (acceptance round 6 split them out).
//   §1 PURE  THE LADDER (a job's own › the owner's setting, 0 = unbounded › the cluster's env › 4096; a stored value under
//            the floor held AT it), the size verdict (an agent never 0; 512k is refused by name, never «unbounded»), the
//            rung record, the named end's words — the server's and the card's; the properties field (the exact value,
//            and a Set that changes nothing writes nothing); THE INSTANCE'S CAP (round 3) and WHICH limit (round 4); the
//            RECORD's words (round 5) and what a run LEFT — a task's stopped, a service's kept; round 6: what LEFT the group
//            (said, not stopped), what the record names past its bound, and WHEN what a service kept was stopped
//   §1c PURE B-e212: what a process that heard the stop started is spared by the drain's own listing (sparedOf, each law
//            with its red copy); `spared` / `sparedEnded` in the record, the words (twins, the card, zh / ja); the engine's clear
//            (主开发 r8131 (l) / r8475): THE TABLE — every road × kind × when first seen, against the law and the release, made-up
//            worlds through the engine's seams; its reds 04b431490's and 35ac26fc7's clears as they stood, and one copy per law
//   §1b PURE the wrapper's judges (data/bin/job-wrapper.js, required with no ctl dir): an allocation refused at the bound,
//            keyed on the CODE first, then the words of every node the hub runs; the manager's version; a scope's end
//   §2 PURE  THE PARK LAW and THE BOOT'S JUDGE (and the base's arithmetic as the control)
//   §3 IN-PROCESS (a fake cgroup tree through the engine's `cgroupRoot` seam; a busy threadpool = a read / write of it held)
//            ⑩ ONE JUDGE PER RUN END — five overlapping ticks over a held read judge one ended run once; ⑮ A REAP THAT DID
//            NOT FINISH IS ALWAYS RETRIED — the boot's, a replay's wait — and one that never answers is said once; ⑯ two
//            outcomes, two words (a scope gone is not a kernel without cgroup.kill); ⑰ a pass waits ONE read (judged first,
//            the deferred reaps retried at once); ⑱ an OOM the exit record names beats a stop pressed after it; ⑲ a kill
//            timer belongs to its run; ROUND 7: ㉚ the ladder is driven every tick (a timed-out task's wedged wrapper); ㉛ a
//            reap only for a wrapper proven gone; ㉜ one deadline a reap (the waits counted, no clock); ㉝ three causes, three
//            words; ㉞ nothing stopped is never «stopped at»; ROUND 8: ㊲ UNKNOWN blocks a spawn (a run whose wrapper is proven
//            neither gone nor alive: the replay and a person's start never start beside it — one notice; its scope read empty
//            or the person's stop ends it); ㊳ a cut scan proves nothing; ㊴ the scan's bound spent where it matters (the
//            record's pids and their children first; the unreadable told by owner); ROUND 9: ㊳ a cut walk is an ANSWER — ONE
//            /proc walk per decision (a stub that answers cut, its calls counted), the start refused at once by the doubt's
//            door, the person's stop ends it; the cap as the engine states it (uncapped or capped — run both)
//   §6       the doors where the job is — and the one road of the park law (src/jobs.js counts every end in ONE place)
// RED on 6428c67e (the base): no rung, no named end, no park. RED on 0259f1ea / 8a2727c8 / 222f7f5d / b8d2a3a0: see the lane's
// report (rounds 1–5). RED on ef0012b5 (round 5): the boot's reap past its read's bound is dropped (⑮), a gone scope is said
// «no cgroup.kill» (⑯), a pass awaits each scope in series (⑰), a stop after the exit record erases its OOM (⑱), a stop's kill
// timer SIGKILLs the next run and labels it (⑲), the «kept» words outlive the clearing (§1). RED on 336761e5 (round 6): the
// timeout's step armed once — [SIGTERM, scope], «up» for ever (㉚); a live service's scope killed blind at a boot that could not
// read its pid.json (㉛); a retry pass waits two bounds (㉜); «did not answer» for a refused kill and for survivors (㉝);
// «stopped at» for what had already ended (㉞); the advice twice on the card (§1). RED on e7147b71 (round 7): a run whose
// pid.json stays unreadable — the replay waited its grace, said «did not answer» and started beside it (㊲); `gone` off a cut
// scan, the next start released (㊳); the bound spent in readdir order, the recorded process past it never found (㊴); no
// «got less than the full grace» words (§1). RED on 887e8d66 = 4ef7e9494 (round 8, shipped in 2.369.363): a cut walk re-run
// every 50 ms for the whole grace, never refused by the doubt's door (㊳); the record drops «got less than the full grace» for a
// stop that needed no force (§1).
// ROUND 11 (the CI runner at load 7.5; one core at 25 % here): A BOUND PASSES WHEN THE LEG SAYS — ⑩ ⑯ ㉝ waited for a fake
// scope's REAL read inside a 5–40 ms REAL bound (red on the runner: «unread» for «nokill», survivors said nothing, a retry
// deferred again); ㉚ swept «inside» a 25 ms wedge step the box could outrun. Now the engine's one bound (`_within`) is on the
// leg's clock (legClock: it passes only on `pass()`), a held read / write opens when the leg opens its gate, a leg waits for
// the engine's own in-flight reap — never a polling window; ㉚'s ladder bounds are out of real time's reach and the leg
// ADVANCES the run's clock a step, then a wedge step.
// Load: none — no process is started; scratch dataDirs under os.tmpdir(), removed at the end.
import './scratch.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { inProcessWalker } from './lib/mark-walk-in-process.mjs';   // B-d8f4 (9): the engine's mark walk left the hub's loop — this suite's membersOf stub answers it in-process
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const M = require('../src/job-model.js');
const { JobManager } = require('../src/jobs.js');
const L = await import(new URL('../src/lib/jobs-layout.js', import.meta.url));
// the wrapper's PURE judges: a require() with no ctl dir on argv (an older wrapper has none — and would exit: not required)
const WRAPPER_SRC = fs.readFileSync(path.join(REPO, 'data/bin/job-wrapper.js'), 'utf8');
const JW = (() => { if (!/module\.exports = \{ allocationRefused/.test(WRAPPER_SRC)) return {}; const argv = process.argv.splice(2); try { return require('../data/bin/job-wrapper.js'); } finally { process.argv.push(...argv); } })();
let pass = 0, fail = 0, skip = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 25) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch { } await sleep(step); } return false; };
// r10266 (主开发: three legs of this suite read red by time in one week — leg ⑮ on 438's hosted candidate, the store writer's scenes on
// the train at load 59): A FACT IS AWAITED, NEVER A WINDOW. A wait for what a scene must reach ends on it; its bound (FACT_MS) only names
// a red, never the box's speed. A store scene is DRIVEN turn by turn (at most TURNS landings of its writer), each turn waiting for the
// reads, listings and stats of the history it started (settle) — never a guessed sleep
const FACT_MS = 30000, TURNS = 200;
const read = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { return ''; } };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const fn = (name) => (typeof M[name] === 'function' ? M[name] : () => ({})); // the base has none of these: its rows go RED, never a throw
const LF = (name) => (typeof L[name] === 'function' ? L[name] : () => '');
const WF = (name) => (typeof JW[name] === 'function' ? JW[name] : () => ({}));
const act = (E, m, ...a) => (typeof E[m] === 'function' ? E[m](...a) : {}); // an engine door the base lacks answers nothing
const MiB = 1024 * 1024;

console.log('§1 PURE — THE LADDER, the size verdict, the rung record, the named end, the properties field');
{
  const of = fn('memoryMbOf');
  const rows = [
    ['nothing set ⇒ 4096 (the default)', of({}, {}), { mb: 4096, source: 'default' }],
    ['the cluster\'s env (a string) ⇒ its value', of({}, { cluster: '2048' }), { mb: 2048, source: 'cluster' }],
    ['the cluster\'s 0 is NOT unbounded (never the default) ⇒ 4096', of({}, { cluster: '0' }), { mb: 4096, source: 'default' }],
    ['the owner\'s setting over the cluster\'s', of({}, { setting: 8192, cluster: '2048' }), { mb: 8192, source: 'setting' }],
    ['the owner\'s explicit 0 = unbounded', of({}, { setting: 0, cluster: '2048' }), { mb: 0, source: 'setting' }],
    ['a job\'s own over every default', of({ memoryMb: 512 }, { setting: 8192, cluster: '2048' }), { mb: 512, source: 'job' }],
    ['an unset setting (undefined) falls through', of({}, { setting: undefined }), { mb: 4096, source: 'default' }],
    ['a broken value (NaN / negative) falls through', of({ memoryMb: -1 }, { setting: NaN, cluster: 'x' }), { mb: 4096, source: 'default' }],
    ['a stored value under the floor is held AT it (a job\'s 100, a setting\'s 100, a cluster\'s 64 ⇒ 256 — never unbounded)', [of({ memoryMb: 100 }, {}), of({}, { setting: 100 }), of({}, { cluster: '64' })], [{ mb: 256, source: 'job' }, { mb: 256, source: 'setting' }, { mb: 256, source: 'cluster' }]],
  ];
  for (const [n, got, want] of rows) ok(JSON.stringify(got) === JSON.stringify(want), `ladder: ${n}`, got);
  // THE INSTANCE'S CAP (round 3): the hub keeps max(1 GiB, 25 %) of the instance's own memory.max; a job may have the rest
  const capOf = fn('instanceCapOf');
  ok(JSON.stringify(capOf(8192)) === JSON.stringify({ limitMb: 8192, hubMb: 2048, capMb: 6144 }) && capOf(32768).capMb === 24576 && capOf(2048).hubMb === 1024 && capOf(2048).capMb === 1024 && capOf(1024).capMb === 256 && capOf(null) === null && capOf(0) === null,
    'the instance\'s cap: 8 GiB keeps the hub 2 GiB (25 %) ⇒ 6 GiB for a job; 32 GiB ⇒ 24 GiB; 2 GiB keeps 1 GiB (the floor of the share) ⇒ 1 GiB; 1 GiB ⇒ the 256 MB floor; no limit ⇒ no cap', [capOf(8192), capOf(2048), capOf(1024)]);
  const big = of({ memoryMb: 16384 }, { instanceMb: 8192 });
  ok(JSON.stringify(big) === JSON.stringify({ mb: 6144, source: 'job', askedMb: 16384, cap: { limitMb: 8192, hubMb: 2048 } }), 'the effective bound: a 16 GB job on an 8 GiB instance ⇒ 6 GiB, both numbers and the cap said (8a2727c8: 16 GB — the pod dies first)', big);
  ok(JSON.stringify(of({ memoryMb: 4096 }, { instanceMb: 8192 })) === JSON.stringify({ mb: 4096, source: 'job' }) && of({ memoryMb: 16384 }, { instanceMb: null }).mb === 16384 && of({}, { setting: 8192 }).mb === 8192,
    'a bound under the cap is untouched; a host with no memory.max caps nothing');
  const zero = of({}, { setting: 0, instanceMb: 8192 });
  ok(zero.mb === 6144 && zero.askedMb === 0 && gateOf(zero.cap) && zero.cap.limitMb === 8192, 'the owner\'s 0 (unbounded) on an 8 GiB instance ⇒ 6 GiB, capped and said — unbounded is no bound at all where the container dies first', zero);
  const v = fn('memoryValueVerdict');
  ok(v('8G').mb === 8192 && v('512M').mb === 512 && v('1.5g').mb === 1536 && v('4096').mb === 4096 && v(2048).mb === 2048 && v('8GB').mb === 8192 && v('2GiB').mb === 2048, 'size: 8G · 512M · 1.5g · 4096 (MB) · 8GB · 2GiB read as MB');
  ok(v('0').ok === false && gateOf(/owner/.test(v('0').error || '')) && v('0', { byUser: true }).ok === true && v('0', { byUser: true }).mb === 0, 'size: 0 (unbounded) is the user\'s alone — an agent is refused by name');
  ok(v('100M').ok === false && v('lots').ok === false && v('-1G').ok === false && verdictOf(/not a size/.test(v('lots').error || '')), 'size: under 256 MB, words, a negative — refused, said');
  const k512 = v('512k', { byUser: true }), m01 = v('0.1M', { byUser: true }), half = v(0.5, { byUser: true });
  ok(k512.ok === false && gateOf(/at least 256 MB/.test(k512.error || '')) && m01.ok === false && gateOf(/at least 256 MB/.test(m01.error || '')) && half.ok === false, 'size: «512k» (0.5 MB) is refused BY NAME («at least 256 MB») even for the owner — never rounded to 0 = unbounded (0259f1ea: unbounded)', { k512, m01 });
  ok(v('off', { byUser: true }).ok === true && v('off', { byUser: true }).mb === 0 && v('off').ok === false && verdictOf(/owner/.test(v('off').error || '')), 'size: «off» = unbounded, typed as such by the owner; an agent\'s «off» is refused like its 0');
  const br = fn('boundRecord');
  ok(JSON.stringify(br({ mb: 4096, by: 'cgroup', why: 'scope' })) === JSON.stringify({ mb: 4096, by: 'cgroup', why: 'scope' }) && br({ by: 'teleport' }).by === 'none' && verdictOf(/did not say/.test(br({}).why || '')), 'the rung record: {mb, by, why}; an unknown rung is `none`, said');
  const w = fn('memoryEndWhat');
  ok(w({ cause: 'oom-bound', memoryBound: { mb: 4096 } }) === 'stopped: used more than 4 GB' && gateOf(/ran out of memory/.test(w({ cause: 'oom' }))) && w({ cause: 'error' }) === '', 'the journal\'s named end: «stopped: used more than 4 GB» · the instance\'s OOM · nothing for another end');
  const t = (k, p) => (p ? k.replace(/\{(\w+)\}/g, (_, x) => p[x]) : k);
  const chip = LF('memoryChip'), ends = LF('memoryEndWords');
  ok(chip({ state: 'up', memoryMb: 4096, memoryBound: { mb: 4096, by: 'cgroup' } }, t) === '4 GB · cgroup' && chip({ state: 'up', memoryMb: 4096, memoryBound: { mb: 4096, by: 'rlimit-data' } }, t) === '4 GB · rlimit'
    && chip({ state: 'up', memoryMb: 4096, memoryBound: { mb: 4096, by: 'none', why: 'no rung' } }, t) === 'unbounded — this host cannot enforce a bound' && chip({ state: 'down', memoryMb: 0 }, t) === 'unbounded — set by the owner' && chip({ state: 'down' }, t) === '',
  'the card\'s chip: «4 GB · cgroup» / «4 GB · rlimit» / «unbounded — this host cannot enforce a bound» / the owner\'s 0 / nothing from an older hub');
  const capChip = chip({ state: 'up', memoryMb: 6144, memoryAskedMb: 16384, memoryCap: { limitMb: 8192, hubMb: 2048 }, memoryBound: { mb: 6144, by: 'rlimit-data', cap: { limitMb: 8192, hubMb: 2048 } } }, t);
  ok(capChip === '6 GB · rlimit · capped by the instance’s 8 GB limit' && chip({ state: 'down', memoryMb: 6144, memoryCap: { limitMb: 8192, hubMb: 2048 }, memoryBound: { mb: 6144, by: 'cgroup' } }, t) === '6 GB · cgroup · capped by the instance’s 8 GB limit', 'the card\'s chip says the cap: «6 GB · rlimit · capped by the instance’s 8 GB limit»', capChip);
  ok(ends({ run: { cause: 'oom-bound' }, memoryBound: { mb: 256 } }, t) === 'stopped: used more than 256 MB' && ends({ parkedFor: 'memory', run: { cause: 'oom-bound' } }, t) === 'parked: out of memory twice — raise its bound or fix the job'
    && ends({ run: { cause: 'oom' } }, t) === 'killed: the instance ran out of memory' && ends({ run: { cause: 'ok' } }, t) === '', 'the card\'s named end: the bound, the park first, the instance\'s OOM, nothing else');
  // the properties field shows the STORED bound exactly; Set without a change writes nothing (0259f1ea: 1500 MB showed «1.5GB»
  // and Set wrote 1536 back)
  const field = LF('memoryFieldValue'), setv = LF('memorySetValue');
  const own = (mb) => ({ memorySource: 'job', memoryMb: mb });
  ok(field(own(1500)) === '1500M' && field(own(1536)) === '1536M' && field(own(4096)) === '4G' && field(own(0)) === '0' && field({ memorySource: 'setting', memoryMb: 8192 }) === '', 'the field: the job\'s own bound exactly — «1500M», «1536M», «4G», «0»; empty when it follows the ladder', [field(own(1500)), field(own(1536)), field(own(4096))]);
  ok(setv(own(1500), ' 1500M ') === null && setv({ memorySource: 'default', memoryMb: 4096 }, '') === null && setv(own(1500), '2G') === '2G' && setv(own(1500), '') === 'inherit', 'Set: the field unchanged ⇒ nothing is written (null); a new size is written; emptied ⇒ back to the ladder');
  // ROUND 4 — the field shows the STORED (asked) value, never the effective one a cap lowered it to; the effective bound and the
  // limit stand beside it, read-only; Set compares with the stored value only (222f7f5d: a stored 16G showed «6G», a stored 0
  // «6G», and typing 6G wrote nothing)
  const capd = { memorySource: 'job', memoryMb: 6144, memoryAskedMb: 16384, memoryCap: { limitMb: 8192, hubMb: 2048, of: 'instance' } }, capd0 = { ...capd, memoryAskedMb: 0 };
  ok(field(capd) === '16G' && field(capd0) === '0' && setv(capd, '6G') === '6G' && setv(capd, '16G') === null && setv(capd0, '0') === null, 'the field under the cap: a stored 16G shows «16G», a stored 0 «0» — never the effective 6G; typing 6G writes 6G; the stored value again writes nothing (222f7f5d: «6G», «6G», 6G wrote nothing)', [field(capd), field(capd0), setv(capd, '6G')]);
  const effw = LF('memoryEffectiveWords');
  ok(effw(capd, t) === 'effective 6 GB · the instance’s limit 8 GB' && effw({ ...capd, memoryMb: 24576, memoryCap: { limitMb: 32768, hubMb: 8192, of: 'user slice' } }, t) === 'effective 24 GB · the user slice’s limit 32 GB' && effw({ ...capd, memoryCap: { limitMb: 8192, hubMb: 2048, of: 'vibespace.service' } }, t) === 'effective 6 GB · vibespace.service’s limit 8 GB' && effw(own(4096), t) === '',
    'beside the field, read-only: «effective 6 GB · the instance’s limit 8 GB» (the user slice’s, a unit’s by its name); nothing when nothing lowers it', effw(capd, t));
  // ROUND 4 — WHICH limit capped: the one that CONTAINS the job, named by the cgroup that holds it
  const holder = fn('limitHolder'), cw = fn('capWords');
  ok(holder('/') === 'instance' && holder('') === 'instance' && holder('/user.slice') === 'user slice' && holder('/user.slice/user-1000.slice') === 'user slice' && holder('/user.slice/user-1000.slice/user@1000.service/app.slice/vibespace.service') === 'vibespace.service' && holder('/kubepods.slice/kubepods-burstable.slice') === 'kubepods-burstable.slice',
    'which limit: «/» (a container\'s own root) is the instance; user.slice / user-<uid>.slice the user slice; any other cgroup by its name', [holder('/'), holder('/user.slice/user-1000.slice'), holder('/a/vibespace.service')]);
  const named = of({ memoryMb: 49152 }, { instanceMb: 32768, instanceOf: 'user slice' });
  ok(named.mb === 24576 && gateOf(named.cap) && named.cap.of === 'user slice' && cw(named.cap) === "the user slice's 32 GB limit" && cw({ limitMb: 8192 }) === "the instance's 8 GB limit" && cw({ limitMb: 8192, of: 'vibespace.service' }) === "vibespace.service's 8 GB limit",
    'the cap says which limit: a 48 GB job under a 32 GiB user slice ⇒ 24 GiB, «the user slice\'s 32 GB limit» (the journal\'s and the CLI\'s words)', named);
  const brc = fn('boundRecord')({ mb: 24576, by: 'cgroup', why: 'scope', confirmed: true, cap: { limitMb: 32768, hubMb: 8192, cgroup: '/user.slice' } });
  ok(gateOf(brc.cap) && brc.cap.of === 'user slice' && brc.cap.limitMb === 32768 && brc.cap.hubMb === 8192, 'the rung record carries the cap its proof read off the scope, named by its cgroup', brc);
  ok(chip({ state: 'up', memoryMb: 4096, memoryBound: { mb: 24576, by: 'cgroup', cap: { limitMb: 32768, hubMb: 8192, of: 'user slice' } } }, t) === '24 GB · cgroup · capped by the user slice’s 32 GB limit'
    && chip({ state: 'down', memoryMb: 6144, memoryCap: { limitMb: 8192, hubMb: 2048, of: 'vibespace.service' }, memoryBound: { mb: 6144, by: 'rlimit-data' } }, t) === '6 GB · rlimit · capped by vibespace.service’s 8 GB limit'
    && chip({ state: 'up', memoryMb: 6144, memoryCap: { limitMb: 8192, hubMb: 2048 }, memoryBound: { mb: 16384, by: 'cgroup' } }, t) === '16 GB · cgroup',
  'the chip names the limit that contains the job — a live run\'s own proof («24 GB · cgroup · capped by the user slice’s 32 GB limit»; a scope the hub\'s limit does not contain: «16 GB · cgroup»), an idle job\'s next run (a unit by its name)');
  // ROUND 5 — the RECORD's words (an unbounded scope is never «a cgroup at 0 MB»), what a run's job LEFT (the ruling: a task's
  // stopped and said, a service's kept), the card's words for both
  const bw = fn('boundWords');
  ok(bw({ by: 'cgroup', mb: 0, why: 'scope' }) === 'unbounded (the owner set 0) · in its own scope' && bw({ by: 'cgroup', mb: 6144 }) === 'held by a cgroup at 6 GB' && bw({ by: 'rlimit-data', mb: 512 }) === 'held by RLIMIT_DATA at 512 MB' && bw({ by: 'none', mb: 4096, why: 'no prlimit here' }) === 'unbounded — no prlimit here',
    'the rung in the RECORD\'s words: an unbounded scope (the owner\'s 0, nothing it shares limited) reads «unbounded (the owner set 0) · in its own scope», never «a cgroup at 0 MB»', [bw({ by: 'cgroup', mb: 0 }), bw({ by: 'cgroup', mb: 6144 })]);
  const lw = fn('leftWords'), lr = fn('leftRecord'), ew = fn('runEndWords');
  ok(lw({ n: 1 }) === 'the job left 1 process running — it was stopped; to keep a daemon, run it as a service job' && lw({ n: 3, force: true }) === 'the job left 3 processes running — they were stopped by force; to keep a daemon, run it as a service job' && lw({ n: 2, kept: true }) === 'it left 2 processes running — kept: a service\'s own until it is stopped or started again',
    'what a run LEFT, said (the ruling): a task\'s «the job left 1 process running — it was stopped; to keep a daemon, run it as a service job» (by force past the grace), a service\'s «kept»', [lw({ n: 1 }), lw({ n: 2, kept: true })]);
  ok(JSON.stringify(lr({ n: 2, kept: true, pids: [[123, 456], ['x', 1], [1, 2]], boot: 'b' })) === JSON.stringify({ n: 2, kept: true, pids: [[123, 456]], boot: 'b' }) && lr({ n: 0 }) === null && lr('junk') === null && JSON.stringify(lr({ n: 1, force: true, kept: false })) === '{"n":1,"force":true}',
    'exit.json `left`, sanitized: a count, kept or forced, a kept job\'s processes by identity (pid, start) where no scope holds them — junk is none');
  ok(typeof JW.leftWords === 'function' && verdictOf([{ n: 1 }, { n: 2, force: true }, { n: 4, kept: true }].every((l) => WF('leftWords')(l) === lw(l))), 'the job\'s own log line says it in the SAME words (the wrapper\'s twin of the model\'s, pinned)');
  ok(ew({ left: { n: 1 }, forced: 'stopped by force: x' }) === lw({ n: 1 }) && ew({ forced: 'stopped by force: x' }) === 'stopped by force: x' && ew({}) === '', 'a run\'s end words (`show` / `poll`, the journal): what it left, else a kill we made, else none');
  const rlw = LF('runLeftWords');
  ok(rlw({ left: { n: 1 } }, t) === 'left 1 running — stopped; to keep a daemon, run it as a service job' && rlw({ left: { n: 2, force: true } }, t) === 'left 2 running — stopped by force; to keep a daemon, run it as a service job' && rlw({ left: { n: 1, kept: true } }, t) === 'left 1 running — kept: the service’s until it stops or starts again' && rlw({}, t) === '',
    'the card says it beside the state and in the run\'s row (a task\'s stopped, a service\'s kept)');
  const unb = chip({ state: 'up', memoryMb: 6144, memoryCap: { limitMb: 8192, hubMb: 2048 }, memoryBound: { mb: 0, by: 'cgroup' } }, t);
  ok(unb === 'unbounded (the owner set 0) · in its own scope', 'the chip of a live unbounded scope: «unbounded (the owner set 0) · in its own scope» (never the next run\'s capped ladder)', unb);
  // ROUND 6 — a task's process that LEFT its group (setsid: beyond a rung without a scope) is said, not stopped; what the record
  // names past its bound (64); once the engine stopped what a service kept, WHEN — never «kept» once they are gone (ef0012b5:
  // the card and show / poll said «kept» after the stop that stopped them)
  const at = new Date(2026, 9, 27, 14, 5).getTime();
  ok(lw({ n: 0, escaped: 1 }) === '1 process left its group — not stopped; run it as a service job' && lw({ n: 2, escaped: 1 }) === 'the job left 2 processes running — they were stopped; 1 process left its group — not stopped; run it as a service job'
    && lw({ n: 70, kept: true, pids: [[2, 1]], recorded: 64 }) === "it left 70 processes running — kept: a service's own until it is stopped or started again (64 of 70 recorded)" && lw({ n: 3, kept: true, escaped: 1 }) === "it left 3 processes running — kept: a service's own until it is stopped or started again (1 outside its group)"
    && lw({ n: 1, kept: true, cleared: at }) === 'it left 1 process running — stopped at 14:05',
  'round 6 words: what left its group «1 process left its group — not stopped; run it as a service job»; «(64 of 70 recorded)»; once stopped, «it left 1 process running — stopped at 14:05»', [lw({ n: 0, escaped: 1 }), lw({ n: 1, kept: true, cleared: at })]);
  ok(ew({ left: { n: 1, kept: true, cleared: at } }) === 'it left 1 process running — stopped at 14:05' && rlw({ left: { n: 1, kept: true, cleared: at } }, t) === 'left 1 running — stopped at 14:05'
    && rlw({ left: { n: 0, escaped: 2 } }, t) === '2 left its group — not stopped; run it as a service job' && rlw({ left: { n: 1, escaped: 1 } }, t) === 'left 1 running — stopped · 1 left its group — not stopped; run it as a service job',
  'after the stop that stopped what a service kept, `show` / `poll` and the card say WHEN — never «kept» (ef0012b5: «left 1 running — kept…» until the next run); what left the group is said on the card', [ew({ left: { n: 1, kept: true, cleared: at } }), rlw({ left: { n: 1, kept: true, cleared: at } }, t)]);
  ok(JSON.stringify(lr({ n: 0, escaped: 2 })) === '{"n":0,"escaped":2}' && lr({ n: 0 }) === null && JSON.stringify(lr({ n: 70, kept: true, pids: [[123, 4]], recorded: 64, cleared: at })) === JSON.stringify({ n: 70, kept: true, pids: [[123, 4]], boot: '', recorded: 64, cleared: at }) && !('cleared' in (lr({ n: 1, force: true, cleared: at }) || {})) && !('recorded' in (lr({ n: 2, kept: true, recorded: 1 }) || {})),
    'exit.json `left`, sanitized: an escapee-only record; the rows it names of more; WHEN a stopped service\'s were stopped (a kept record\'s only); a `recorded` with no rows is none');
  ok(typeof JW.leftWords === 'function' && verdictOf([{ n: 0, escaped: 1 }, { n: 2, force: true, escaped: 3 }, { n: 70, kept: true, pids: [[2, 1]], recorded: 64, escaped: 2 }, { n: 1, kept: true, cleared: at }, { n: 2, kept: true, gone: at }].every((l) => WF('leftWords')(l) === lw(l))), 'round 6: the job\'s own log line says the new words the SAME way (the twins, pinned over every new shape — round 7: «had already ended» too)');
  // B-7ca1 (the group rung — no scope): a TASK's STOP ends what left its group carrying its mark — counted with what it stopped
  // (`outside`, never more than `n`), said on the job's log, show / poll and the card; a NATURAL end's are still said, not stopped
  const sto = { n: 2, outside: 1 }, stoF = { n: 3, force: true, outside: 2, short: 1 };
  ok(lw(sto) === 'the job left 2 processes running — they were stopped (1 outside its group); to keep a daemon, run it as a service job'
    && lw(stoF) === 'the job left 3 processes running — they were stopped by force (2 outside its group) (1 process got less than the full grace); to keep a daemon, run it as a service job'
    && gateOf([sto, stoF].every((l) => WF('leftWords')(l) === lw(l)))
    && rlw({ left: sto }, t) === 'left 2 running — stopped; to keep a daemon, run it as a service job · 1 of them outside its group'
    && rlw({ left: { n: 2, outside: 1, escaped: 1 } }, t) === 'left 2 running — stopped · 1 of them outside its group · 1 left its group — not stopped; run it as a service job'
    && lw({ n: 2, outside: 1, escaped: 1 }) === 'the job left 2 processes running — they were stopped (1 outside its group); 1 process left its group — not stopped; run it as a service job'
    && JSON.stringify(lr({ n: 2, outside: 1 })) === '{"n":2,"outside":1}' && JSON.stringify(lr({ n: 1, outside: 5 })) === '{"n":1,"outside":1}' && !('outside' in (lr({ n: 2, kept: true, outside: 1 }) || {})) && lr({ n: 0, outside: 1 }) === null,
    'B-7ca1 words: a task\'s stop says what it stopped outside its group — «they were stopped (1 outside its group)» in the log and show / poll (the wrapper\'s twin the same), «· 1 of them outside its group» on the card; the record keeps `outside` ≤ n, never on a kept record, never alone', [lw(sto), rlw({ left: sto }, t), lr({ n: 1, outside: 5 })]);
  for (const lang of ['zh', 'ja']) ok(verdictOf(fs.readFileSync(path.join(REPO, `src/lib/i18n-${lang}.js`), 'utf8').includes(JSON.stringify('{n} of them outside its group') + ':')), `B-7ca1: the card\'s new words have their ${lang} row`);
  // ROUND 7 — the card says «run it as a service job» ONCE beside what left the group (336761e5: twice); what a service kept that
  // had already ended on its own is said so — never «stopped at» (nothing was signalled)
  const once = rlw({ left: { n: 2, force: true, escaped: 1 } }, t);
  ok(once === 'left 2 running — stopped by force · 1 left its group — not stopped; run it as a service job' && once.split('run it as a service job').length === 2 && lw({ n: 2, force: true, escaped: 1 }).split('run it as a service job').length === 2,
    `round 7: the advice ONCE on the card — «${once}» (336761e5: «…; to keep a daemon, run it as a service job · …; run it as a service job»)`, once);
  ok(lw({ n: 1, kept: true, gone: at }) === 'it left 1 process running — it had already ended by 14:05' && lw({ n: 2, kept: true, gone: at }) === 'it left 2 processes running — they had already ended by 14:05' && rlw({ left: { n: 1, kept: true, gone: at } }, t) === 'left 1 running — had already ended by 14:05'
    && lr({ n: 1, kept: true, pids: [[2, 1]], gone: at }).gone === at && !lr({ n: 1, kept: true, pids: [[2, 1]], cleared: at, gone: at }).gone,
    'round 7: what had already ended on its own — «it left 1 process running — it had already ended by 14:05» (show / poll, the card); the record keeps `gone`, never beside `cleared`', [lw({ n: 1, kept: true, gone: at }), rlw({ left: { n: 1, kept: true, gone: at } }, t)]);
  // ROUND 8 — a stop has ONE clock: what was first seen after it got only what was LEFT of its grace, and the words say how many
  ok(lw({ n: 2, kept: true, cleared: at, short: 1 }) === 'it left 2 processes running — stopped at 14:05 (1 process got less than the full grace)' && lw({ n: 3, force: true, short: 2 }) === 'the job left 3 processes running — they were stopped by force (2 processes got less than the full grace); to keep a daemon, run it as a service job'
    && rlw({ left: { n: 2, kept: true, cleared: at, short: 1 } }, t) === 'left 2 running — stopped at 14:05 · 1 got less than the full grace' && (lr({ n: 2, kept: true, pids: [[2, 1]], cleared: at, short: 1 }) || {}).short === 1 && !('short' in (lr({ n: 2, kept: true, pids: [[2, 1]], short: 1 }) || {})) && (lr({ n: 1, force: true, short: 5 }) || {}).short === 1
    && (lr({ n: 2, short: 2 }) || {}).short === 2 && M.leftWords(lr({ n: 2, short: 2 }) || {}) === WF('leftWords')({ n: 2, short: 2 })
    && typeof JW.leftWords === 'function' && verdictOf([{ n: 2, kept: true, cleared: at, short: 1 }, { n: 3, force: true, short: 2 }].every((l) => WF('leftWords')(l) === lw(l))),
    'round 8: «… (1 process got less than the full grace)» — show / poll, the card, the record (a stop\'s end only, never more than were left), the twins; round 9: ONE SOURCE — a stop that needed no force keeps the wrapper\'s count (887e8d66: the job\'s log said it, the record dropped it)', [lw({ n: 2, kept: true, cleared: at, short: 1 }), rlw({ left: { n: 2, kept: true, cleared: at, short: 1 } }, t)]);
  // the words exist in every language the card speaks (the i18n tables carry each key)
  const keys = ['stopped: used more than {size}', 'parked: out of memory twice — raise its bound or fix the job', 'killed: the instance ran out of memory', 'unbounded — this host cannot enforce a bound', '{name}: parked — out of memory twice. Raise its bound or fix the job, then start it again', 'Memory bound of a background job (MB)', 'capped by the instance’s {size} limit',
    'capped by the user slice’s {size} limit', 'capped by {name}’s {size} limit', 'effective {size}', 'the instance’s limit {size}', 'the user slice’s limit {size}', '{name}’s limit {size}',
    'unbounded (the owner set 0) · in its own scope', 'left {n} running — stopped; to keep a daemon, run it as a service job', 'left {n} running — stopped by force; to keep a daemon, run it as a service job', 'left {n} running — kept: the service’s until it stops or starts again',
    'left {n} running — stopped at {time}', '{n} left its group — not stopped; run it as a service job', '{n} got less than the full grace',
    '{name}: cannot prove the previous run is gone ({why}) — not restarted; if it is gone: {ifGone}, then start it again; if it runs: it keeps running'];
  for (const lang of ['zh', 'ja']) { const src = read(`src/lib/i18n-${lang}.js`); const miss = keys.filter((k) => !src.includes(JSON.stringify(k) + ':')); ok(!miss.length, `the named end, the park and the setting speak ${lang}`, miss); }
}

console.log('§1b PURE — the wrapper\'s judges: a refused allocation (the CODE first, then every node\'s words), the manager\'s version, a scope\'s end');
{
  { // 主开发 r11118 (R1, R5's fast half): WHO STOPPED, WITH NO CLOCK — the wrapper's judgement of the engine's stop intent, PURE: an intent
    // is the engine's by the identity written in it (this run's id, this wrapper's pid and start) and is taken ONCE; never by its age
    const iv = WF('intentVerdict');
    const T = 1796900000000;   // FIXED stamps: the judgement reads no clock, and neither does its leg
    const me = { run: String(T), pid: 4242, starttime: 77 }, intent = (x = {}) => ({ id: `${T}-1-1`, run: String(T), wrapper: [4242, 77], at: T, ...x });
    const taken = new Set(), stale = intent({ at: T - 2600, id: 'stale' }), fresh = intent();
    const v1 = iv(stale, me, taken), v2 = iv(fresh, me, taken);
    if (v2.engine) taken.add(v2.id);
    const again = iv(fresh, me, taken), other = iv(intent({ run: '1796800000000', id: 'x' }), me, new Set()), otherW = iv(intent({ wrapper: [4243, 77], id: 'y' }), me, new Set()), none = iv(null, me, new Set());
    const oldTaken = new Set(), noRun = iv({ id: 'z', at: T }, me, oldTaken); if (noRun.engine) oldTaken.add(noRun.id); const noRunAgain = iv({ id: 'z', at: T }, me, oldTaken);
    ok(gateOf(typeof iv === 'function') && v1.engine === true && v2.engine === true && again.engine === false && again.why === 'taken' && !other.engine && !otherW.engine && !none.engine,
      'r11118 R1: an intent of THIS run (its run id, its wrapper\'s pid and start) is the engine\'s whatever its age (one 2.6 s old: the slow disk\'s road) — taken ONCE (a later signal meets it taken); another run\'s, another wrapper\'s, none: not the engine\'s', { v1, v2, again, other: other.why, otherW: otherW.why, none: none.why });
    ok(noRun.engine === true && noRun.old === true && noRunAgain.engine === false && noRunAgain.why === 'taken', 'r11140 S4: an intent in THIS run\'s folder that names NO run is an OLDER engine\'s — read by that engine\'s protocol (`old`), taken once', { noRun, noRunAgain });
    // RED (S6): the PRODUCT's judge on a CHANGED COPY — the release's clock put back into intentVerdict (never a second statement of the rule
    // here): the engine's own intent of an earlier instant is «a signal»
    const rdir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-r11140-')), rf = path.join(rdir, 'bin', 'job-wrapper.js');
    fs.mkdirSync(path.dirname(rf), { recursive: true });
    fs.writeFileSync(rf, anchored(WRAPPER_SRC, 'function intentVerdict(s, me, taken) {\n', "function intentVerdict(s, me, taken) {\n  return !!s && Date.now() - s.at <= 2000 ? { engine: true, id: 'release' } : { engine: false, why: 'its age' };   // the release's clock\n", 'r11140 the release\'s clock in the judge'));
    const RIV = (() => { const argv = process.argv.splice(2); try { return require(rf).intentVerdict; } finally { process.argv.push(...argv); } })();
    try { fs.rmSync(rdir, { recursive: true, force: true }); } catch { }
    ok(gateOf(typeof RIV === 'function') && RIV(intent({ at: 0, id: 'early' }), me, new Set()).engine === false && iv(intent({ at: 0, id: 'early' }), me, new Set()).engine === true, 'RED (the release\'s clock in a copy of the product\'s judge): the engine\'s own intent of an earlier instant is «a signal» — the product\'s judge takes it');
  }
  { // 主开发 r11255 / r11256 (S2): AN INTENT STANDS FOR THE TELLING IN HAND only where it names this wrapper and its SENDER still stands by its
    // identity (number AND start) — read through a stand-in of the kernel's table (PURE: no process read here); a read that fails is no standing
    const st = WF('intentStands'), table = new Map([[4100, 77], [4102, -1]]), startOf = (pid) => table.get(pid) || 0;   // 4102: no such process (-1)
    const base = { id: 'x', run: '1796900000000', wrapper: [4242, 77], sender: [4100, 77] };
    const cases = [[base, true, ''], [{ ...base, wrapper: undefined }, false, 'names no wrapper'], [{ ...base, sender: undefined }, false, 'names no sender'],
      [{ ...base, sender: [4101, 77] }, false, 'sender unread'], [{ ...base, sender: [4100, 78] }, false, 'sender gone'], [{ ...base, sender: [4102, 77] }, false, 'sender gone'], [{ ...base, sender: [4100, 0] }, false, 'sender unread']];
    const bad = cases.filter(([x, stands, why]) => { const r = st(x, startOf); return r.stands !== stands || r.why !== why; });
    ok(gateOf(typeof st === 'function') && verdictOf(!bad.length), 'r11256 S2: an intent stands only where it names this wrapper and its sender stands (its number AND its start); no wrapper, no sender, a sender gone or unread — no standing (the safe side)', bad);
  }
  { // 主开发 r11345 (a): THE ENGINE's OWN START is read again at each stop until a read succeeds — a FAILED read (0) is never kept for the
    // hub's whole life (every stop of that life would take the told-twice road)
    const PIs = require('../src/proc-identity.js');   // the same module object the engine reads (this block runs before the suite's own PIM)
    const once = (Cls) => { const E = new Cls({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'vs-jobs-sender-')), broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { } }); const real = PIs.starttimeOf; let n = 0;
      PIs.starttimeOf = (p) => (++n === 1 ? null : real(p));
      try { const a = E._senderIdentity(), b = E._senderIdentity(), c = E._senderIdentity(); return { a: a[1], b: b[1], kept: b === c }; } finally { PIs.starttimeOf = real; } };
    const JSs = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
    const TIP = mutantCopies('r11345-sender', REPO).load('src/jobs.js', anchored(JSs, "  _senderIdentity() { if (this._sender) return this._sender; const st = Number(PI.starttimeOf(process.pid)) || 0, id = [process.pid, st]; if (st > 0) this._sender = id; return id; }", "  _senderIdentity() { return this._sender || (this._sender = [process.pid, Number(PI.starttimeOf(process.pid)) || 0]); }", 'r11345: the tip keeps a failed start')).JobManager;
    const g = once(JobManager), r = once(TIP);
    ok(verdictOf(g.a === 0 && g.b > 0 && g.kept), `r11345 (a): a failed read of the engine's own start is not kept — read again at the next stop (${g.a} then ${g.b}, kept once read)`, g);
    ok(gateOf(r.a === 0 && r.b === 0), 'RED (this tip, a copy): the failed read kept for the life — every later stop names a sender of start 0', r);
  }
  { // B-f494: the wrapper's scope property for a lowered job — only a weight the server asked AND cpu ENABLED among the scope's
    // siblings (its parent's cgroup.subtree_control): THE LAW (主开发 04:23Z) — never switched ON where it was off
    const cw = WF('cpuWeightArgs');
    const rows = [[33, 'cpuset cpu io memory pids', ['-p', 'CPUWeight=33']], [33, 'cpuset io memory pids', []], [undefined, 'cpu memory', []], [0, 'cpu memory', []], [20000, 'cpu memory', []], [33.5, 'cpu memory', []], [1, 'cpu', ['-p', 'CPUWeight=1']], [10000, 'cpu', ['-p', 'CPUWeight=10000']], [10001, 'cpu', []], ['33', 'cpu', []],   // the range's two edges and one past it; a string is no weight
      [33, 'memory pids', []],   // AVAILABLE only (the manager's cgroup.controllers holds cpu, its siblings' subtree does not): none — never turned on
      [33, '', []], [33, null, []]];   // unreadable: none
    const bad = rows.filter(([w, c, want]) => JSON.stringify(cw(w, c)) !== JSON.stringify(want));
    ok(typeof JW.cpuWeightArgs === 'function' && !bad.length && gateOf(/'-p', 'MemorySwapMax=0', \.\.\.cpuWeightArgs\(spec\.cpuWeight, siblingsSubtree\)/.test(WRAPPER_SRC))
      && verdictOf(/if \(cg && spec\.cpuWeight\) siblingsSubtree = siblingsSubtreeOf\('\/sys\/fs\/cgroup', cg\);/.test(WRAPPER_SRC)),
      'B-f494: the cgroup rung asks `-p CPUWeight=<w>` only for a weight the server sent (1–10000) and cpu ENABLED among the scope\'s siblings — available only, or unreadable, asks none; the rung\'s argv spreads it, the read made for a lowered job only', bad);
    // THE PARENT: app.slice under the manager where it exists, else the manager's own group; '' when unreadable (a fake tree)
    const ss = WF('siblingsSubtreeOf'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-cpu-siblings-'));
    try {
      const mk = (rel, sub) => { fs.mkdirSync(path.join(T, rel), { recursive: true }); if (sub !== null) fs.writeFileSync(path.join(T, rel, 'cgroup.subtree_control'), sub); };
      mk('withapp/u', 'memory pids\n'); mk('withapp/u/app.slice', 'cpu memory pids\n');   // the manager's own group lacks cpu; app.slice has it: app.slice is read
      mk('noapp/u', 'cpu memory\n');                                                       // no app.slice: the manager's own group
      mk('gone/u', null);                                                                  // no file
      const got = [ss(path.join(T, 'withapp'), '/u'), ss(path.join(T, 'noapp'), '/u'), ss(path.join(T, 'gone'), '/u'), ss(path.join(T, 'nowhere'), '/u')];
      ok(JSON.stringify(got) === JSON.stringify(['cpu memory pids\n', 'cpu memory\n', '', '']),
        'B-f494: the siblings\' subtree is app.slice\'s where the manager has one, the manager\'s own group\'s where it has none, and empty where it cannot be read', got);
    } finally { fs.rmSync(T, { recursive: true, force: true }); }
  }
  const refused = WF('allocationRefused');
  // the job's last words under RLIMIT_DATA, MEASURED 2026-10-27 (Buffer.allocUnsafe past a 1 GB bound, uncaught) — one per
  // wording of every node the hub runs (/usr/bin/node 22.22.1, the nvm 24.12.0 and 24.22.1)
  const N24_22 = "    at evalTypeScript (node:internal/process/execution:295:3) {\n  code: 'ERR_MEMORY_ALLOCATION_FAILED'\n}\n\nNode.js v24.22.1\n";
  const N24_22_MSG = 'RangeError: Failed to allocate memory\n    at createUnsafeBuffer (node:internal/buffer:1113:25)\n    at allocate (node:buffer:493:10)\n';
  const N22 = 'RangeError: Array buffer allocation failed\n    at createUnsafeBuffer (node:internal/buffer:1089:25)\n    at allocate (node:buffer:448:10)\n\nNode.js v22.22.1\n';
  const N24_12 = 'RangeError: Array buffer allocation failed\n    at new ArrayBuffer (<anonymous>)\n    at new Uint8Array (<anonymous>)\n\nNode.js v24.12.0\n';
  const fixtures = [
    ['node 24.22 — the CODE (its print ends in the error\'s props)', N24_22, 'code ERR_MEMORY_ALLOCATION_FAILED'],
    ['node 24.22 — its words alone («Failed to allocate memory», a caught and re-said error)', N24_22_MSG, '«Failed to allocate memory»'],
    ['node 22.22', N22, '«Array buffer allocation failed»'],
    ['node 24.12', N24_12, '«Array buffer allocation failed»'],
    ['V8\'s heap', 'FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory\n', '«JavaScript heap out of memory»'],
    ['a syscall\'s ENOMEM', "Error: spawn ENOMEM\n    at ChildProcess.spawn (node:internal/child_process:420:11) {\n  errno: -12,\n  code: 'ENOMEM'\n}\n", 'code ENOMEM'],
    ['Python', 'Traceback (most recent call last):\n  File "<string>", line 1, in <module>\nMemoryError\n', '«MemoryError»'],
    ['C++', "terminate called after throwing an instance of 'std::bad_alloc'\n  what():  std::bad_alloc\n", '«std::bad_alloc»'],
    ['Go', 'fatal error: runtime: out of memory\n', '«runtime: out of memory»'],
    ['Rust', 'memory allocation of 1073741824 bytes failed\n', '«memory allocation of 1073741824 bytes failed»'],
    ['a JVM', 'Exception in thread "main" java.lang.OutOfMemoryError: Java heap space\n', '«OutOfMemoryError»'],
    ['NOT one: a name that does not resolve', 'Error: getaddrinfo ENOTFOUND db.internal\n', ''],
    ['NOT one: a line about memory', 'memory: 512 MB in use, all good\nexit 1\n', ''],
  ];
  for (const [n, text, want] of fixtures) { const got = refused(text); ok(got === want, `refused allocation: ${n} ⇒ ${want || 'none'}`, got); }
  const ver = WF('systemdMajor');
  ok(ver('259.5-0ubuntu3.4') === 259 && ver('systemd 249 (249.11-0ubuntu3.12)') === 249 && ver('252.33-1~deb12u1') === 252 && ver('') === 0 && ver(null) === 0, 'the manager\'s version: «259.5-0ubuntu3.4» (show -p Version) · «systemd 249 (…)» (--version) · nothing ⇒ 0 (OOMPolicy= only from 253)');
  const byResult = WF('scopeResultEnd');
  ok(byResult('oom-kill', 256 * MiB, 256).cause === 'oom-bound' && byResult('oom-kill', 100 * MiB, 256).cause === 'oom' && JSON.stringify(byResult('success', 0, 256)) === '{}', 'a scope ≥ 253: Result oom-kill at its bound ⇒ oom-bound; well below it ⇒ the host\'s oom; success ⇒ nothing');
  ok(byResult('oom-kill', 300 * MiB, 0).cause === 'oom', 'a scope with no bound of its own (the owner\'s 0, nothing containing it) killed by the kernel ⇒ the host\'s oom, never its «bound» (222f7f5d: oom-bound)');
  const wcap = WF('capOf'), rule = { minMb: M.MEMORY.minMb, hubShareMinMb: M.MEMORY.hubShareMinMb, hubShareRatio: M.MEMORY.hubShareRatio };
  ok(gateOf([1024, 2048, 3000, 8192, 32768, 1048576].every((l) => JSON.stringify(wcap(l, rule)) === JSON.stringify(M.instanceCapOf(l)))) && wcap(0, rule) === null && wcap(8192, null) === null, 'the cap\'s arithmetic: the wrapper\'s copy (its numbers handed in by the server) equals the model\'s instanceCapOf, limit for limit');
  const sharedA = WF('sharedAncestors');
  ok(JSON.stringify(sharedA('/user.slice/user-1000.slice/user@1000.service/app.slice/vibespace-job-x.scope', '/user.slice/user-1000.slice/user@1000.service/app.slice/vibespace.service')) === JSON.stringify(['/user.slice/user-1000.slice/user@1000.service/app.slice', '/user.slice/user-1000.slice/user@1000.service', '/user.slice/user-1000.slice', '/user.slice', '/']) && JSON.stringify(sharedA('/a/b.scope', '/')) === JSON.stringify(['/']),
    'what a scope SHARES with the hub: the common ancestors (app.slice up to «/») — never the hub\'s own unit');
  const byEvents = WF('scopeEventsEnd'), e = (oom, oomKill) => ({ oom, oomKill, oomGroupKill: 0 });
  ok(byEvents(e(0, 0), e(1, 1)).cause === 'oom-bound' && gateOf(/memory\.events/.test(byEvents(e(0, 0), e(1, 1)).how || '')) && byEvents(e(0, 0), e(0, 1)).cause === 'oom' && JSON.stringify(byEvents(e(0, 0), e(3, 0))) === '{}' && JSON.stringify(byEvents(null, e(1, 1))) === '{}', 'a scope < 253: its own memory.events — oom_kill with its own oom ⇒ oom-bound; oom_kill alone ⇒ the host\'s; no kill or nothing read ⇒ nothing');
}

console.log('§1c PURE — B-e212 (主开发 r8001 / r8008): what a process that heard the stop started is its own work in the grace — spared by the drain\'s own listing, never by a time; the record and the words');
{
  const NP = 2 ** 22, MU = (k) => NP + 5000 + k;   // made-up numbers (2^22 and above, never a process): rows of a listing
  const [W1, M1, D1, Q1, X1, Y1, Z1] = [1, 2, 3, 4, 5, 6, 7].map(MU);
  const row = (pid, start = 900) => [pid, start], key = (r) => `${r[0]}:${r[1]}`;
  // the drain's listing: the member M (it HEARD the stop: landed in the table), its cleanup D (listed under M), D's own command Q
  // (listed under D); X there before the stop and never reached, its child Y; Z whose starter is gone (listed under init)
  const ROWS = [row(M1), row(D1), row(Q1), row(X1), row(Y1), row(Z1)];
  const PARENT = new Map([[M1, W1], [D1, M1], [Q1, D1], [X1, W1], [Y1, X1], [Z1, 1]]);
  const spare = (f, rows = ROWS, parent = PARENT, heard = new Set([key(row(M1))])) => (typeof f === 'function' ? f(rows, { parentOf: parent, heard: (k) => heard.has(k) }) : new Set());
  const names = (s) => [['M', M1], ['D', D1], ['Q', Q1], ['X', X1], ['Y', Y1], ['Z', Z1]].filter(([, p]) => [...s].some((k) => k.startsWith(`${p}:`))).map(([n]) => n).join(',') || 'none';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-e212-'));
  try {
    const copy = (anchor, to, tag) => {
      const f = path.join(dir, tag, 'bin', 'job-wrapper.js'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, anchored(WRAPPER_SRC, anchor, to, `B-e212 §1c red copy «${tag}»`));   // the anchor once, or ANCHOR GONE by the copy's name
      const argv = process.argv.splice(2); try { return require(f).sparedOf; } finally { process.argv.push(...argv); }
    };
    const s = spare(JW.sparedOf);
    ok(names(s) === 'D,Q', `B-e212: SPARED — D, listed under the member that heard the stop, and Q, listed under the spared D (a cleanup script's own command); never M (it heard the stop itself), X (there before the stop and never reached), Y (born of X) or Z (its starter gone: listed under init) — they keep the release's rule: spared ${names(s)}`);
    const noPass = spare(copy('      if (heard(pk) || spared.has(pk)) { spared.add(k); grew = true; }', '      if (heard(pk)) { spared.add(k); grew = true; }', 'nopass'));
    ok(names(noPass) === 'D', `RED (no passing down): the cleanup's own command Q is signalled in the grace — spared ${names(noPass)} (the law above bites)`);
    const anyParent = spare(copy('      if (heard(pk) || spared.has(pk)) { spared.add(k); grew = true; }', '      if (true) { spared.add(k); grew = true; }', 'anyparent'));
    ok(anyParent.has(key(row(Y1))), `RED (spared by any listed parent): Y, born of X that never heard the stop, is spared — spared ${names(anyParent)} (the law above bites)`);
    const orphan = spare(copy('      if (!pr) continue;\n', '      if (!pr) { spared.add(k); grew = true; continue; }\n', 'orphan'));
    ok(orphan.has(key(row(Z1))), `RED (a row whose parent is not in the listing taken as spared): Z is spared — spared ${names(orphan)} (the law above bites)`);
    const self = spare(copy('      if (spared.has(k) || heard(k)) continue;\n', '      if (spared.has(k)) continue;\n', 'self'), ROWS, new Map([...PARENT, [M1, D1]]));
    ok(!spare(JW.sparedOf, ROWS, new Map([...PARENT, [M1, D1]])).has(key(row(M1))) && self.has(key(row(M1))), 'a row that HEARD the stop is never «spared», whatever its listed parent; RED: a copy without that test counts it spared (the law above bites)');
    // identity: the parent's pid in the table with ANOTHER start (a recycled pid) is not the one that heard
    ok(names(spare(JW.sparedOf, [row(M1, 901), row(D1)], new Map([[D1, M1]]))) === 'none', 'the listed parent is the one that heard only by pid AND start: the same pid with another start (a recycled pid) spares nothing');
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } }
  // THE RECORD and THE WORDS (iii): true when the hard end met a spared one at the close
  const lw = fn('leftWords'), lr = fn('leftRecord'), rlw = LF('runLeftWords'), t = (k, p) => (p ? k.replace(/\{(\w+)\}/g, (_, x) => p[x]) : k);
  const at = new Date(2026, 9, 27, 14, 5).getTime(), a = { n: 2, force: true, spared: 2, sparedEnded: 1 }, b = { n: 1, kept: true, cleared: at, spared: 1 };
  ok(lw(a) === 'the job left 2 processes running — they were stopped by force (2 left to finish within the grace; 1 ended at the grace\'s close); to keep a daemon, run it as a service job'
    && lw(b) === 'it left 1 process running — stopped at 14:05 (1 left to finish within the grace)'
    && rlw({ left: a }, t) === 'left 2 running — stopped by force; to keep a daemon, run it as a service job · 2 left to finish within the grace · 1 ended at the grace\'s close'
    && rlw({ left: b }, t) === 'left 1 running — stopped at 14:05 · 1 left to finish within the grace',
    'B-e212 words (r8125 (f): «ended at the grace\'s close»): «… (2 left to finish within the grace; 1 ended at the grace\'s close)» in show / poll and the job\'s log, «· 2 left to finish within the grace · 1 ended at the grace\'s close» on the card', [lw(a), lw(b), rlw({ left: a }, t)]);
  ok(typeof JW.leftWords === 'function' && verdictOf([a, b, { n: 3, short: 1, spared: 1 }].every((l) => WF('leftWords')(l) === lw(l))), 'B-e212: the job\'s own log line says it in the SAME words (the wrapper\'s twin, pinned)');
  ok(JSON.stringify(lr({ n: 2, spared: 5, sparedEnded: 9 })) === '{"n":2,"spared":2,"sparedEnded":2}' && !('spared' in (lr({ n: 1, kept: true, pids: [[2, 1]], spared: 1 }) || {})) && !('sparedEnded' in (lr({ n: 2, sparedEnded: 1 }) || {})) && (lr({ n: 2, kept: true, pids: [[2, 1]], cleared: at, spared: 1 }) || {}).spared === 1,
    'B-e212: exit.json `left` keeps `spared` ≤ n and `sparedEnded` ≤ spared, a stop\'s end only (never on a kept record before its clear), never alone');
  // r8125 (g): THE RECORD's FAULT CHECK knows the two new counts — a writer that says more spared than it left, or more ended than it spared
  const rf = fn('leftRecordFault');
  ok(/spared 3 of n 2/.test(String(rf({ n: 2, spared: 3 }))) && /sparedEnded 2 of spared 1/.test(String(rf({ n: 2, spared: 1, sparedEnded: 2 }))) && rf({ n: 2, spared: 2, sparedEnded: 1 }) === '', 'r8125 (g): the record\'s fault check names a `spared` past n and a `sparedEnded` past spared — a bug in its writer, said; a sound record says none', [rf({ n: 2, spared: 3 }), rf({ n: 2, spared: 1, sparedEnded: 2 })]);
  // r8125 (h): THE CLOSE's OWN SPARE, ACROSS ITS ROUNDS (closeSpared) — P, listed under the member M that heard, is killed in round 0; C,
  // which P forked between the rounds, is listed in round 1 under P (no row of round 1 any more): still spared — its parent read from the
  // round that listed it. RED: a copy that judges each round alone counts C «got less than the full grace»
  {
    const NP2 = 2 ** 22, [M2, P2, C2, W2] = [21, 22, 23, 20].map((k) => NP2 + 5000 + k), heardM = new Set([`${M2}:900`]);
    const passes = [{ rows: [[M2, 900], [P2, 900]], parents: new Map([[M2, W2], [P2, M2]]) }, { rows: [[C2, 900]], parents: new Map([[C2, P2]]) }];
    const cs = typeof JW.closeSpared === 'function' ? JW.closeSpared(passes, { heard: (k) => heardM.has(k) }) : new Set();
    ok(cs.has(`${P2}:900`) && cs.has(`${C2}:900`) && !cs.has(`${M2}:900`), 'r8125 (h): what a spared parent forked between two rounds of the close is spared too, its parent read from the round that listed it', [...cs].map((k) => Number(k.split(':')[0]) - NP2));
    const dirC = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-e212c-'));
    try {
      const f = path.join(dirC, 'bin', 'job-wrapper.js'); fs.mkdirSync(path.dirname(f), { recursive: true });
      const A = '  for (const p of passes || []) { for (const r of p.rows || []) rows.set(Number(r[0]), r); for (const [c, pp] of p.parents || []) parents.set(Number(c), Number(pp)); }\n';
      fs.writeFileSync(f, anchored(WRAPPER_SRC, A, '  for (const p of (passes || []).slice(-1)) { for (const r of p.rows || []) rows.set(Number(r[0]), r); for (const [c, pp] of p.parents || []) parents.set(Number(c), Number(pp)); }   /* RED: each round alone */\n', 'r8125 (h) red copy «each round alone»'));
      const argv = process.argv.splice(2); let red = null; try { red = require(f).closeSpared; } finally { process.argv.push(...argv); }
      ok(typeof red === 'function' && !red(passes, { heard: (k) => heardM.has(k) }).has(`${C2}:900`), 'RED (each round of the close judged alone): C is not spared — «got less than the full grace» of a cleanup that had it (the law above bites)');
    } finally { try { fs.rmSync(dirC, { recursive: true, force: true }); } catch { } }
  }
  // 主开发 r8131 (l), B-e212's SECOND ROAD: THE ENGINE's CLEAR, one poll (PI.clearPoll, PURE on what it is handed) — each NEW pid read
  // ONCE (its identity and its parent from the same stat read), a known one never read again; the shipped twin's sparedOf decides from
  // the poll's OWN listing and the SIGTERMs of the clear that landed. RED copies of src/proc-identity.js: a poll that reads every pid
  // again; the release's decision (nothing spared)
  {
    const PIx = require('../src/proc-identity.js'), NP3 = 2 ** 22, [K3, C3, Q3, Z3] = [31, 32, 33, 34].map((k) => NP3 + 5000 + k);
    const stat = { [K3]: [K3, 'S', 1, 700], [C3]: [C3, 'S', K3, 701], [Q3]: [Q3, 'S', NP3 + 5099, 702], [Z3]: [Z3, 'S', K3, 703] };
    const row = (pid) => { const r = Array(22).fill('0'); const x = stat[pid]; if (!x) return null; r[0] = x[1]; r[1] = String(x[2]); r[19] = String(x[3]); return r; };
    const run5 = (PM) => {
      if (!PM || typeof PM.clearPoll !== 'function') return null;
      let reads = 0; const known = new Map(), landed = new Set(), readStat = (pid) => { reads++; return row(pid); };
      const p1 = PM.clearPoll([K3], { known, readStat, heard: (k) => landed.has(k) });   // the first poll: nothing has heard yet
      landed.add(`${K3}:700`);                                                          // K hears the clear's SIGTERM
      const r1 = reads;
      const p2 = PM.clearPoll([K3, C3, Q3], { known, readStat, heard: (k) => landed.has(k) });   // C under K; Q under a parent no row of the listing
      const p3 = PM.clearPoll([C3, Z3], { known: new Map([[C3, { id: { pid: C3, starttime: 701 }, ppid: K3 }]]), readStat: (pid) => row(pid), heard: (k) => landed.has(k) });   // K gone from the listing
      return { first: p1.spare.size, r1, reads2: reads - r1, c: p2.spare.has(C3), q: p2.spare.has(Q3), k: p2.spare.has(K3), orphanZ: p3.spare.has(Z3) };
    };
    const v = run5(PIx);
    ok(!!v && v.first === 0 && v.r1 === 1 && v.reads2 === 2 && v.c && !v.q && !v.k && !v.orphanZ, 'r8131 (l): the engine\'s clear spares C, listed under K whose SIGTERM landed; never K (it heard), never Q (its parent no row of the listing: (ii)), never Z once K is no row of the poll; each NEW pid read ONCE, a known one never again ((iii): 1 read, then 2 for two new pids)', v);
    const dirP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-e212l-'));
    try {
      const SRC = fs.readFileSync(path.join(REPO, 'src/proc-identity.js'), 'utf8');
      const load = (src, tag) => { const f = path.join(dirP, tag, 'proc-identity.js'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, src); return require(f); };
      const reRead = run5(load(anchored(SRC, '  for (const p of pids || []) if (!known.has(p)) { reads++;', '  for (const p of pids || []) if (true) { reads++;', 'r8131 (l) red: a poll that reads every pid again'), 'reread'));
      const release = run5(load(anchored(SRC, '  const spared = sparedOf(rows, { parentOf: new Map(listed.map((p) => [p, known.get(p).ppid])), heard });\n', '  const spared = new Set();   /* RED: the release\'s clear spares nothing */\n', 'r8131 (l) red: the release\'s decision'), 'release'));
      ok(!!reRead && reRead.reads2 === 3, 'RED (a poll that reads every pid again): K is read a second time — (iii) bites', reRead);
      ok(!!release && !release.c, 'RED (the release\'s decision): C, born of what heard the clear, is not spared — told to end at once (the law above bites)', release);
    } finally { try { fs.rmSync(dirP, { recursive: true, force: true }); } catch { } }
  }
  // 主开发 r8475: THE GATE IS A TABLE — the engine's clear driven FAST through its seams: every ROAD (the scope; the scope's blind path;
  // the group) against every KIND of process against WHEN it is FIRST SEEN. Each cell prints what the process hears and when, beside
  // what THE LAW demands and what THE RELEASE (2.369.430's clear) did in the same world: equal to the law in every cell, and no cell
  // harsher than the release. A WORLD is made-up processes (2^22 + 7000 and above: never a process — pid_max is 2^22 at most), each its
  // parent, what it does on SIGTERM (stands, or ends) and whom it starts then or at its birth; every read and every signal of the engine
  // is answered by its world alone (one stub for all, by the number's block: the worlds and the engines run side by side). Its reds:
  // 04b431490's and 35ac26fc7's clears AS THEY STAND (each spliced into today's file, its sha-256 checked), and one copy per law
  {
    const NPt = 2 ** 22 + 7000, GRACE = 300, PIt = require('../src/proc-identity.js'), MCt = mutantCopies('e212-table', REPO), JSRC = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
    // THE SCENE'S CLOCK (主开发 r12974 / r12990, the timing unit). Every cell of the table asks WHEN: before the deadline or at it,
    // a soft signal or a hard one first, the walks before it and at it, the grace K had. On the wall clock a stall of the box moved
    // the deadline under the scene: GB's later walk met the deadline after 200 ms of stall, F and G of SB went unlisted after 250 ms,
    // GW's fourth walk after 350 ms, 35ac26fc7's early end read as one at the deadline after 245 ms. So the table runs on the scene's
    // own clock: each copy of src/jobs.js (this tip's text too) reads its time and pauses from the scene, two lines swapped by anchor,
    // the rest its own text. The clock moves only when EVERY world of the scene waits in a pause, and only to the next pause's end:
    // the deadline is an event of the scene, and nothing the box does between two pauses moves it. A world that never waits is cut
    // after SCENE_LOOKS looks of the clock in a row (each at least 1 ms: a COUNT, never a clock compare) and said by name. Its red: GB with a planted stall longer than the grace in its second
    // walk, driven on the scene's clock (every cell as GB's) and on the wall clock as the table ran before (the law bites)
    const SCENE_LOOKS = 30000, { AsyncLocalStorage } = require('node:async_hooks'), SCENE = new AsyncLocalStorage();
    const sc = { vt: Date.now(), timers: [], live: new Set(), n: 0, cut: null };
    globalThis[Symbol.for('vs.e212.sceneClock')] = {
      now: () => (SCENE.getStore() && !sc.cut ? sc.vt : Date.now()),
      pause: (ms) => { const w = SCENE.getStore(); return w && !sc.cut ? new Promise((res) => { sc.timers.push({ w, at: sc.vt + ms, res, n: sc.n++ }); }) : sleep(ms); },
    };
    const SC = globalThis[Symbol.for('vs.e212.sceneClock')], WALL = { now: () => Date.now(), pause: sleep };
    const clocked = (src, tag) => anchored(anchored(src, 'const now = () => Date.now();\n', "const now = () => globalThis[Symbol.for('vs.e212.sceneClock')].now();\n", `${tag}: the scene's clock`),
      'const pause = (ms) => new Promise((res) => setTimeout(res, ms));\n', "const pause = (ms) => globalThis[Symbol.for('vs.e212.sceneClock')].pause(ms);\n", `${tag}: the scene's pause`);
    const sceneRun = (fn) => { const w = { id: sc.live.size + 1 }; sc.live.add(w); return SCENE.run(w, fn).finally(() => sc.live.delete(w)); };
    const sceneTicks = async () => {   // the clock: once every live world waits, to the next pause's end (those due resolved in the order they were asked)
      let looks = 0;   // the looks in a row at a world not waiting
      for (;;) {
        await new Promise((r) => setImmediate(r));
        if (!sc.live.size) return;
        const waiting = new Set(sc.timers.map((t) => t.w));
        if ([...sc.live].some((w) => !waiting.has(w))) {
          if (++looks > SCENE_LOOKS) { sc.cut = `a world did not wait in ${SCENE_LOOKS} looks of the clock in a row — the scene's clock cut, the rest on the wall clock`; for (const t of sc.timers.splice(0)) t.res(); return; }
          await sleep(1); continue;   // a world at work outside the scene's pauses (a planted stall): the clock waits for it
        }
        looks = 0;
        const at = Math.min(...sc.timers.map((t) => t.at)), due = sc.timers.filter((t) => t.at === at).sort((a, b) => a.n - b.n);
        sc.timers = sc.timers.filter((t) => t.at !== at); sc.vt = at;
        for (const t of due) t.res();
      }
    };
    const KINDS = { before: 'there before the clear', stands: 'born under a heard parent that still stands', gone: 'born under a heard parent that has gone', ofSpared: 'born of a spared one', out: 'one that left the group or scope' };
    const WHENS = { first: 'the first listing', later: 'a later poll or walk', deadline: 'the deadline\'s listing' };
    const ROADS = { scope: 'the scope', blind: 'the scope\'s blind path', group: 'the group' };
    const SOFT = 'soft at once', SPARED = 'spared to the deadline', HARD = 'hard at the deadline', NEVER = 'never', EARLY = 'hard BEFORE the deadline', SOFT_LATE = 'soft AFTER it was first seen', UNBORN = 'not born in this world';
    const RANK = { [NEVER]: 0, [UNBORN]: 0, [SPARED]: 1, [HARD]: 1, [SOFT_LATE]: 2, [SOFT]: 2, [EARLY]: 3 };   // harsher is higher: a soft signal at once cuts a cleanup short; a hard end before the deadline cuts it shortest
    const NO_SIGNAL_YET = '— the first listing is taken before any signal: nothing has heard yet', HELD = '— the first listing holds what was there before the clear';
    const NOT_BEFORE = '— a walk before the deadline comes only once every process told to end has ended', FIRST_SPARES_NONE = '— the first listing spares nothing';
    const LAW = {
      scope: { before: { first: SOFT, later: HELD, deadline: HELD }, stands: { first: NO_SIGNAL_YET, later: SPARED, deadline: HARD }, gone: { first: NO_SIGNAL_YET, later: SOFT, deadline: HARD }, ofSpared: { first: NO_SIGNAL_YET, later: SPARED, deadline: HARD }, out: { first: NEVER, later: NEVER, deadline: NEVER } },
      blind: { before: { first: SOFT, later: HELD, deadline: HELD }, stands: { first: SOFT, later: SPARED, deadline: HARD }, gone: { first: SOFT, later: SOFT, deadline: HARD }, ofSpared: { first: FIRST_SPARES_NONE, later: SPARED, deadline: HARD }, out: { first: NEVER, later: NEVER, deadline: NEVER } },
      group: { before: { first: SOFT, later: HELD, deadline: HELD }, stands: { first: NO_SIGNAL_YET, later: NOT_BEFORE, deadline: HARD }, gone: { first: NO_SIGNAL_YET, later: SOFT, deadline: HARD }, ofSpared: { first: NO_SIGNAL_YET, later: NOT_BEFORE, deadline: HARD }, out: { first: SOFT, later: SOFT, deadline: HARD } },
    };
    // a process: `on` 'start' (there before the clear) or 'deadline' (the scope road: born after its last poll, met by the scope's kill),
    // else born when its parent hears SIGTERM (onTerm) or at its parent's birth (atBirth); parent 0: none of any listing (it left its
    // starter at once, re-parented); deaf: it stands on SIGTERM (its handler runs, it goes on), else it ends there; rec: in the run's
    // record; out: outside the scope (the scope road never lists it; the group road finds it by the job's mark); cell: [kind, when]
    const OUT3 = { X1: { on: 'start', parent: 0, out: 1, deaf: 1, cell: ['out', 'first'] }, X2: { parent: 'K', out: 1, deaf: 1, cell: ['out', 'later'] }, X3: { on: 'deadline', parent: 'K', out: 1, deaf: 1, cell: ['out', 'deadline'] } };
    const GB_P = { K: { on: 'start', rec: 1, onTerm: ['L'] }, L: { parent: 'K', onTerm: ['M', 'X2'], cell: ['gone', 'later'] }, M: { parent: 'L', deaf: 1, cell: ['gone', 'later'] }, X2: { parent: 0, out: 1, deaf: 1, cell: ['out', 'later'] } };
    // the scene clock's red (never a row of the table): GB with a REAL stall of the grace and 50 ms in its second walk, the walk that lists L
    const STALLED = { GBS: { road: 'group', stallWalk: [2, GRACE + 50], p: GB_P } };
    const WORLDS = {
      SA: { road: 'scope', p: { K: { on: 'start', rec: 1, deaf: 1, onTerm: ['C', 'X2'] }, D: { on: 'start', parent: 'K', deaf: 1, cell: ['before', 'first'] }, D2: { on: 'start', parent: 'K', onTerm: ['Q'] }, C: { parent: 'K', deaf: 1, atBirth: ['E'], cell: ['stands', 'later'] }, E: { parent: 'C', deaf: 1, cell: ['ofSpared', 'later'] }, Q: { parent: 'D2', deaf: 1, cell: ['gone', 'later'] }, ...OUT3,
        T2: { on: 'deadline', parent: 'K', deaf: 1, cell: ['stands', 'deadline'] }, T3: { on: 'deadline', parent: 0, deaf: 1, cell: ['gone', 'deadline'] }, T4: { on: 'deadline', parent: 'C', deaf: 1, cell: ['ofSpared', 'deadline'] } } },
      SB: { road: 'blind', p: { K: { on: 'start', rec: 1, deaf: 1, onTerm: ['C', 'X2'] }, K2: { on: 'start', rec: 1, onTerm: ['R'] }, C: { parent: 'K', deaf: 1, cell: ['stands', 'first'] }, R: { parent: 'K2', deaf: 1, cell: ['gone', 'first'] }, D: { on: 'start', parent: 'K', deaf: 1, onTerm: ['F'], cell: ['before', 'first'] }, D2: { on: 'start', parent: 'K', onTerm: ['Q'] }, F: { parent: 'D', deaf: 1, atBirth: ['G'], cell: ['stands', 'later'] }, G: { parent: 'F', deaf: 1, cell: ['ofSpared', 'later'] }, Q: { parent: 'D2', deaf: 1, cell: ['gone', 'later'] }, ...OUT3,
        T2: { on: 'deadline', parent: 'K', deaf: 1, cell: ['stands', 'deadline'] }, T3: { on: 'deadline', parent: 0, deaf: 1, cell: ['gone', 'deadline'] }, T4: { on: 'deadline', parent: 'F', deaf: 1, cell: ['ofSpared', 'deadline'] } } },
      GA: { road: 'group', p: { K: { on: 'start', rec: 1, deaf: 1, onTerm: ['C', 'X3'] }, D: { on: 'start', parent: 'K', deaf: 1, cell: ['before', 'first'] }, D2: { on: 'start', parent: 'K', onTerm: ['Q'] }, C: { parent: 'K', deaf: 1, atBirth: ['E'], cell: ['stands', 'deadline'] }, E: { parent: 'C', deaf: 1, cell: ['ofSpared', 'deadline'] }, Q: { parent: 'D2', deaf: 1, cell: ['gone', 'deadline'] }, X1: OUT3.X1, X3: { parent: 0, out: 1, deaf: 1, cell: ['out', 'deadline'] } } },
      // GB: K ends on SIGTERM after starting L; L ends on SIGTERM after starting M and X2 — a cleanup whose own child is found after it ended
      GB: { road: 'group', p: GB_P },
      // GC, THE CLOCK (r8477 (2)): K stands; the first walk takes 250 ms — the grace is counted from K's soft signal (the train's
      // r8951: 100 ms left the red copies' K 200 ms of its 300, judged under 250 — a timer 50 ms late under load read 250, the control red;
      // at 250 ms the copies give K 50 ms, 200 ms of room for a late timer, and the law's side still counts the whole grace; since the
      // timing unit the scene's clock reads them exact: the tip's K 300 ms, the copies' 50 ms)
      GC: { road: 'group', p: { K: { on: 'start', rec: 1, deaf: 1 } }, slowFirstWalk: 250 },
      // GW, A TREE THAT KEEPS STARTING PROCESSES (主开发 r8524): each, told to end, starts the next and ends — the late walks stop at
      // CLEAR_LATE_WALKS, and the deadline's listing ends what stands (a longer grace: three rounds of 50 ms fit with room)
      GW: { road: 'group', grace: 500, p: { K: { on: 'start', rec: 1, onTerm: ['L1'] }, L1: { parent: 'K', onTerm: ['L2'] }, L2: { parent: 'L1', onTerm: ['L3'] }, L3: { parent: 'L2', onTerm: ['L4'] }, L4: { parent: 'L3', onTerm: ['L5'] }, L5: { parent: 'L4', deaf: 1 } } },
      // GK, THE HARD END AWAITS ITS END (主开发 r8777): K stands through its SIGTERM AND its SIGKILL (killDeaf: a kill that does not end it
      // within the bound) — said «not stopped», the record never cleared; the bound shortened to 150 ms (reapConfirmMs, the scope road's knob)
      GK: { road: 'group', confirmMs: 150, p: { K: { on: 'start', rec: 1, deaf: 1, killDeaf: 1 } } },
      // GK2 (r8803, the round's MUST): two recorded, both deaf to SIGTERM — K2's kill ends it, K's does not: the line counts them APART
      GK2: { road: 'group', confirmMs: 150, p: { K: { on: 'start', rec: 1, deaf: 1, killDeaf: 1 }, K2: { on: 'start', rec: 1, deaf: 1 } } },
      // GU (r8803 (b)): K's identity can no longer be read after its SIGKILL (killUnread: its read answers «unknown») — «not read», never stopped
      GU: { road: 'group', confirmMs: 150, p: { K: { on: 'start', rec: 1, deaf: 1, killUnread: 1 } } },
    };
    const outcome = (p, t0, grace) => {
      if (!p) return UNBORN;
      const term = p.sigs.find(([g]) => g === 'SIGTERM'), hard = p.sigs.find(([g]) => g !== 'SIGTERM'), dl = t0 + grace - 5;
      if (term) return term[2] === p.firstSeq ? SOFT : SOFT_LATE;
      if (!hard) return NEVER;
      if (hard[1] < dl) return EARLY;
      return p.firstSeq && p.firstAt < dl ? SPARED : HARD;
    };
    const worlds = new Map(); let blocks = 0;
    const drive = async (wname, JM, clk) => {   // clk: the scene's clock (SC) or the wall clock (WALL, the red's) — every time this world reads is clk's
      const spec = WORLDS[wname] || STALLED[wname], road = spec.road, grace = spec.grace || GRACE, block = ++blocks, base = NPt + 100 * block, Wp = base + 99, procs = new Map(), byPid = new Map(), said = [], walkAt = [];
      let next = base + 1, seq = 0, t0 = 0, blindLeft = road === 'blind' ? 1 : 0, walks = 0, syncReads = 0;
      const born = (name, forker) => { const s = spec.p[name], pid = next++, p = { name, pid, start: 900 + (pid % 89), ppid: s.parent === 0 ? 1 : forker, alive: true, sigs: [], firstSeq: 0, firstAt: 0 }; procs.set(name, p); byPid.set(pid, p); for (const c of s.atBirth || []) born(c, pid); return p; };
      const end = (p) => { p.alive = false; for (const c of byPid.values()) if (c.alive && c.ppid === p.pid) c.ppid = 1; };   // its children re-parented: no row of any listing
      const bornOn = (on) => { for (const [name, s] of Object.entries(spec.p)) if (s.on === on) { const par = s.parent ? procs.get(s.parent) : null; born(name, par ? par.pid : s.parent ? 1 : Wp); } };   // a parent this world never bore (a red's): none of any listing
      const listed = (ps) => { seq++; for (const p of ps) if (!p.firstSeq) { p.firstSeq = seq; p.firstAt = clk.now(); } return ps; };
      let stalledMs = 0;   // the planted stall, read on the wall clock (the scene's clock never sees it)
      const inScope = () => [...byPid.values()].filter((p) => p.alive && !spec.p[p.name].out);
      worlds.set(block, {
        alive: (id) => { const p = byPid.get(Number(id.pid)); if (p && p.unread) return null; return !!p && p.alive && Number(id.starttime) === p.start; },
        signal: (id, sig) => { const p = byPid.get(Number(id.pid)); if (!p || !p.alive || Number(id.starttime) !== p.start) return { ok: false }; p.sigs.push([sig, clk.now(), seq]); if (sig !== 'SIGTERM') { if (spec.p[p.name].killUnread) p.unread = true; else if (!spec.p[p.name].killDeaf) end(p); } else { for (const c of spec.p[p.name].onTerm || []) born(c, p.pid); if (!spec.p[p.name].deaf) end(p); } return { ok: true }; },
        stat: (pid) => { syncReads++; const p = byPid.get(Number(pid)); if (!p || !p.alive) return null; const r = Array(22).fill('0'); r[0] = 'S'; r[1] = String(p.ppid); r[19] = String(p.start); return r; },
        identity: (pid) => { syncReads++; const p = byPid.get(Number(pid)); return p && p.alive ? { pid: p.pid, starttime: p.start, bootId: PIt.bootIdOf() } : null; },
      });
      bornOn('start');
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-e212t-'));
      try {
        const E = new JM({ dataDir: dir, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, ...(spec.confirmMs ? { reapConfirmMs: spec.confirmMs } : {}) });
        const job = { id: `jb-e212t-${wname}-${block}`, kind: 'service', runs: [] }, run = { startedAt: 1, endedAt: 2 };
        job.runs.push(run);
        Object.assign(E, {
          _graceMs: () => { if (!t0) t0 = clk.now(); return grace; }, _runWrapper: () => null, _hubTest: () => () => false, _touch: (j, ev) => { if (ev && ev.what) said.push(ev.what); },
          _runScope: () => (road === 'group' ? null : { dir }), _scopeEmpty: async () => true,
          _scopeProcs: async () => { if (blindLeft > 0) { blindLeft--; seq++; return null; } return listed(inScope()).map((p) => p.pid); },
          _killScope: async () => { bornOn('deadline'); for (const p of inScope()) { p.sigs.push(['SCOPE-KILL', clk.now(), seq]); end(p); } return 'killed'; },
          _ctlJson: (j, r, f) => (f === 'pid.json' ? { pid: Wp, starttime: 1, bootId: PIt.bootIdOf() } : null),
          _walkMarked: async () => { if (spec.slowFirstWalk && !walks) await clk.pause(spec.slowFirstWalk); if (spec.stallWalk && walks + 1 === spec.stallWalk[0]) { const s = Date.now(); await sleep(spec.stallWalk[1]); stalledMs = Date.now() - s; } walks++; walkAt.push(clk.now()); const rows = listed([...byPid.values()].filter((p) => p.alive)).map((p) => ({ pid: p.pid, starttime: p.start, bootId: PIt.bootIdOf(), ppid: p.ppid })); rows.scan = { scanned: rows.length, total: rows.length, unreadable: 0, others: 0, ending: 0, cut: false }; return rows; },
        });
        const l = { kept: true, n: 1, pids: [...procs.values()].filter((p) => spec.p[p.name].rec).map((p) => [p.pid, p.start]), boot: PIt.bootIdOf() };
        await E._clearKeptOnce(job, run, l);
        const hears = {}, sigs = {};
        for (const [name, s] of Object.entries(spec.p)) if (s.cell) { hears[name] = outcome(procs.get(name), t0, grace); sigs[name] = procs.has(name) ? procs.get(name).sigs.map(([g, at]) => `${g} +${at - t0} ms`).join(', ') || 'nothing' : 'not born'; }
        const k = procs.get('K'), kT = k.sigs.find(([g]) => g === 'SIGTERM'), kH = k.sigs.find(([g]) => g !== 'SIGTERM');
        const lines = [...procs.values()].filter((p) => p.name !== 'K').map((p) => `${p.name} ${outcome(p, t0, grace)}`);
        return { world: wname, road, grace, rec: { cleared: !!l.cleared, cut: l.cut ? String(l.cut.why) : null }, hears, sigs, lines, spared: l.spared || 0, sparedEnded: l.sparedEnded || 0, said: said.join(' | '), kGrace: kT && kH ? kH[1] - kT[1] : null, syncReads, walksBefore: walkAt.filter((t) => t < t0 + grace - 5).length, walksAfter: walkAt.filter((t) => t >= t0 + grace - 5).length, standing: [...byPid.values()].filter((p) => p.alive).map((p) => p.name), stalledMs };
      } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } }
    };
    // the copies: a commit's clear spliced into today's file by its own hunks (each anchored once), the result checked whole against that
    // commit's method by its sha-256 — a copy that is not that commit's text builds nothing and says so
    const methodOf = (src) => { const a = src.indexOf('  async _clearKeptOnce(job, run, l) {\n'), b = src.indexOf('  _startAfter(job, trigger, should, opts = {}) {\n', a); return a < 0 || b < 0 ? '' : src.slice(a, b); };
    const asItStood = (tag, hunks, sha) => {
      let src = JSRC;
      try { for (const [from, to] of hunks) src = anchored(src, from, to, `r8475 the table: ${tag}'s clear`); } catch (e) { return { tag, why: e.message }; }
      const got = require('node:crypto').createHash('sha256').update(methodOf(src)).digest('hex');
      return got === sha ? { tag, JM: MCt.load('src/jobs.js', clocked(src, tag)).JobManager, got } : { tag, why: `its method's sha-256 is ${got.slice(0, 12)}, not ${sha.slice(0, 12)} — today's clear moved: build the hunks again` };
    };
    // 主开发 r8607 (4), the ended walk's second read, and r8777, the hard end's bounded wait: this unit's own lines in today's clear,
    // undone first — the hunks below then build each commit's clear from (l)'s, as they were built (the method's sha-256 checks the whole)
    // B-6eab (主开发 r11363): this unit's own lines in today's clear (the shapes read off the loop), undone FIRST — every rebuild below then
    // starts from the clear as it stood at e497a4346 (its hunks found by a line diff of the method; the method's sha-256 checks the whole)
    const UNDO_6EAB = [
      ["    // B-6eab (主开发 r11363): the shapes this clear judges by are read OFF the loop — asked for what is not kept (at most CLEAR_SHAPE_ASKS\n    // asks a clear, each within KILL_ACT_MS of its own act); one still unread is HELD (never signalled blind) and counted\n    let shapeAsks = 0;\n    const shaped = async (pids) => {\n      const h = this._hubTest(ownW); for (const p of pids || []) h(Number(p));\n      const u = h.unknown || new Set();\n      if (u.size && shapeAsks < CLEAR_SHAPE_ASKS) { shapeAsks++; await this._askShapes([...u], this._askBy(now())); }\n    };\n    const unshapedOf = (pids) => { const h = this._hubTest(ownW), su = this._hubTest(ownW, { unknownAs: false }); return (pids || []).map(Number).filter((p) => h(p) && !su(p)); };\n    let unshapedN = 0;\n",
        ""],
      ["      const ownOf = async (ps) => { if (!ps) return ps; await shaped(ps); const hubs = this._hubTest(ownW); unshapedN = unshapedOf(ps).length; return ps.filter((x) => !hubs(x)); };   // B-2c5c: what the hub runs inside the scope is not the run's (small 4: one memo a pass); B-6eab: nor one not judged\n      let pids = await ownOf(await this._scopeProcs(scope));\n      if (pids) poll(pids); else { blind = true; await shaped(recorded.map((id) => id.pid)); for (const id of recorded) seenK.add(keyOf(id)); term(recorded); }   // B-6eab: the record's shapes too\n",
        "      const ownOf = (ps) => { const hubs = this._hubTest(ownW); return ps && ps.filter((x) => !hubs(x)); };   // B-2c5c: what the hub runs inside the scope is not the run's (small 4: one memo a pass)\n      let pids = ownOf(await this._scopeProcs(scope));\n      if (pids) poll(pids); else { blind = true; for (const id of recorded) seenK.add(keyOf(id)); term(recorded); }\n"],
      ["        const p = await ownOf(await this._scopeProcs(scope));\n",
        "        const p = ownOf(await this._scopeProcs(scope));\n"],
      ["        const ask = (o) => this._walkMarked({ pgid: anchored ? st.pid : 0, since: Number(st.starttime) || 0, mark: `VIBESPACE_JOB_ID=${job.id}`, first: recorded.map((id) => id.pid), shapes: true, stop: process.pid, ...o });   // B-6eab: its rows' and its record's shapes, read by the walk\n",
        "        const ask = (o) => this._walkMarked({ pgid: anchored ? st.pid : 0, since: Number(st.starttime) || 0, mark: `VIBESPACE_JOB_ID=${job.id}`, first: recorded.map((id) => id.pid), ...o });\n"],
      ["      { const all = await scan(); await shaped([...recorded, ...all].map((id) => id.pid)); const hubs0 = this._hubTest(ownW), found = all.filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }   // the grace runs from the first soft signal (r8477 (2))\n",
        "      { const hubs0 = this._hubTest(ownW), found = (await scan()).filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }   // the grace runs from the first soft signal (r8477 (2))\n"],
      ["        await shaped(rows.map((id) => id.pid));   // B-6eab: a late walk's new rows, judged by shapes read off the loop\n",
        ""],
      ["      unshapedN = unshapedOf([...recorded, ...rows].filter(alive).map((id) => id.pid)).length;   // B-6eab: kept, alive, not judged\n",
        ""],
      ["    // B-6eab (主开发 r11363 (b)): a process it kept that it could not judge (its shape unread: never signalled blind) may still run — the\n    // record is never «cleared» over it: stamped as a cut (the doubt's door says it at the next start; a later decision asks again)\n    if (unshapedN) { l.cut = { at: now(), why: `${unshapedN} process${unshapedN === 1 ? '' : 'es'} it left could not be judged (${unshapedN === 1 ? 'its' : 'their'} shape could not be read: never signalled blind)${stoppedN ? `; ${stoppedN} found and stopped` : ''}${held ? `; not stopped: ${heldParts}` : ''}` }; this._dirty = true; if (owed) { l.cut.why += `; ${owed}`; this._handOver(job, run, 'clear'); } return; }   // the follow's K6 (\u4e3b\u5f00\u53d1 r11626): a kill the force could not write is HANDED to the reap first (the owed branch below is never reached)\n",
        ""],
    ];
    // row B-1ec1 slice A (主开发 r14077 / r14210 M4): this unit's own lines in today's clear — its records awaited first, and a process record
    // not read held — undone FIRST, before every hunk below (the method's sha-256 checks the whole)
    const UNDO_1EC1 = [
      ["    // 主开发 r14210 M4: THE CLEAR CAN WAIT — both records awaited (the promise form, the line's own bound); a cut below only for an ANSWERED\n    // failure or the read's bound itself (ETIMEDOUT); a wait in the line or a full line defers and saves nothing (the next decision asks again)\n    { const w = this._recAwait([[job, run, 'bound.json'], [job, run, 'pid.json']]); if (w) { const ans = await w; if (ans.some((a) => recWaits(a) && a.code !== 'ETIMEDOUT')) return; } }   // an answer already in hand awaits nothing (the clear's own order, as the base's)\n", ''],
      ["    { const pa = this._recKept(job, run, 'pid.json'); if (pa.state === 'unreadable') { if (!l.cut) l.cut = { at: now(), why: `its process record could not be read (${pa.code}) — what it left is not judged` }; this._dirty = true; return; } }   // row B-1ec1 slice A (r14077 (d)): not read is never «nothing left»\n", ''],
    ];
    const UNDO_EW = [
      ["    let notStopped = 0, notRead = 0;   // 主开发 r8777 / r8803 (b): of what the group road's hard end met, what still stood after its bounded wait, and what could not be read\n    // an ended walk in its own words; 主开发 r8607 (4): what the second read of the record's own answered, said beside it\n    const endedSaid = (s) => `${require('./server/marked-walk.js').endedWords(s.ended)}${s.again === 'read' ? '; its record\\'s own processes read again' : s.again ? `; a second read of its record's own ${s.again === 'deadline' ? 'was ended at its bound too' : 'did not answer either'}` : ''}`;\n",
        ""],
      ["        const ask = (o) => this._walkMarked({ pgid: anchored ? st.pid : 0, since: Number(st.starttime) || 0, mark: `VIBESPACE_JOB_ID=${job.id}`, first: recorded.map((id) => id.pid), ...o });\n        let found = await ask({});\n        // 主开发 r8607 (4): an ENDED walk read no row at all, not even the record's own children, so a child forked after the record\n        // would outlive the Stop. The clear asks ONCE more, for the record's own candidates alone (its pids and their children: what\n        // membersOf reads first), bounded and off the loop as the walk is, and signals what it finds by identity. That read is still a\n        // cut (the rest unread), stamped, with the next start held as today; if it is ended too, both are said by name\n        // (主开发 r8642 (B): on this road the FIRST walk and its second read come BEFORE any soft signal — the record's own children are read\n        // while their parent stands, never after a SIGTERM that ended it)\n        if (found.ended) { const again = await ask({ firstOnly: true }); again.endedFirst = found.ended; found = again; }\n        if (found.scan) seen = { ...found.scan, cut: !!(found.scan.cut || (seen && seen.cut)), ...(seen && seen.ended ? { ended: seen.ended, ...(seen.again ? { again: seen.again } : {}) } : {}) }; // round 7: what it could not read, said; r8803 (a): an earlier walk's «ended» and «again» carried as its «cut» is (never «could not check 0 of N»)\n",
        "        const found = await this._walkMarked({ pgid: anchored ? st.pid : 0, since: Number(st.starttime) || 0, mark: `VIBESPACE_JOB_ID=${job.id}`, first: recorded.map((id) => id.pid) });\n        if (found.scan) seen = { ...found.scan, cut: !!(found.scan.cut || (seen && seen.cut)) }; // round 7: what it could not read, said\n"],
      ["        if (found.endedFirst) seen = { ...seen, cut: true, ended: found.endedFirst, again: found.ended || 'read' };   // r8607 (4): the first read ended; what the second answered\n",
        ""],
      ["      if (seen && seen.cut && seen.ended) l.cut = { at: now(), why: `${endedSaid(seen)}${sent.size ? `; ${sent.size} found and stopped` : ''}` };   // B-d8f4 (9)\n",
        "      if (seen && seen.cut && seen.ended) l.cut = { at: now(), why: `${require('./server/marked-walk.js').endedWords(seen.ended)}${sent.size ? `; ${sent.size} found and stopped` : ''}` };   // B-d8f4 (9)\n"],
      ["      if (standing.length) {\n        force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL');\n        // 主开发 r8777: the hard end AWAITS the end it sent — the scope road's form (its kill confirmed within reapConfirmMs, 1 s): alive\n        // checks only, 50 ms apart; what still stands after it is «not stopped», never said stopped, and the record is not cleared\n        // r8803 (b): a process whose identity could not be read is kept as «not read», never taken as stopped — ONE read of each per pass,\n        // the last pass's verdicts the ones said (r7941: one act, one read)\n        const t1 = now() + (this.d.reapConfirmMs ?? 1000), look = (xs) => xs.map((x) => ({ id: x.id, v: PI.aliveIdentity(x.id) })).filter((x) => x.v !== false);\n        let still = look(standing.map((id) => ({ id })));\n        while (still.length && now() < t1) { await pause(50); still = look(still); }\n        notStopped = still.filter((x) => x.v === true).length; notRead = still.length - notStopped;\n        for (const x of still) sparedEnd.delete(keyOf(x.id));   // r8803: «ended at the grace's close» counts only what ended\n      }\n",
        "      if (standing.length) { force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL'); }\n"],
      ["    // 主开发 r8803 (the round's MUST): the words count what ended and what stands APART — what still stands (or could not be read) is never\n    // inside a «stopped» count\n    const held = notStopped + notRead, stoppedN = n - held, s1 = (this.d.reapConfirmMs ?? 1000) / 1000;\n    const heldParts = [notStopped ? `${notStopped} still standing ${s1} s after its SIGKILL` : '', notRead ? `${notRead} not read ${s1} s after its SIGKILL — not proven gone` : ''].filter(Boolean).join('; ');\n",
        ""],
      ["      const cutBase = seen.ended ? endedSaid(seen) : `could not check ${seen.total - seen.scanned} of ${seen.total} processes for what it left running`;   // the late walk's cut — an ENDED late walk in its own words (主开发 r2228 (1): never «could not check 0 of N»)\n      if (!l.cut) l.cut = { at: now(), why: `${cutBase}${n ? `; ${n} found and stopped` : ''}` };\n      if (held) l.cut.why = `${cutBase}${stoppedN ? `; ${stoppedN} found and stopped` : ''}; not stopped: ${heldParts}`;   // r8777 / r8803: what still stands, said with the cut — never counted stopped (an earlier stamp's count included)\n",
        "      if (!l.cut) l.cut = { at: now(), why: `${seen.ended ? require('./server/marked-walk.js').endedWords(seen.ended) : `could not check ${seen.total - seen.scanned} of ${seen.total} processes for what it left running`}${n ? `; ${n} found and stopped` : ''}` }; // the late walk's cut — an ENDED late walk in its own words (主开发 r2228 (1): never «could not check 0 of N»)\n"],
      ["    if (held) l.cut = { at: now(), why: `not stopped: ${heldParts}` };   // r8777: never cleared while something it met still stands (or is not proven gone) — the next start held, as for a cut\n    else l.cleared = now();\n",
        "    l.cleared = now();\n"],
      ["    const what = !held ? `stopped what its last run left running (${n} process${n === 1 ? '' : 'es'})${how}${sparedWords}${scanned}`\n      : stoppedN ? `stopped ${stoppedN} of the ${n} processes its last run left running${how}${sparedWords}; not stopped: ${heldParts}${scanned}`   // r8803: counted apart\n      : `what its last run left running (${n} process${n === 1 ? '' : 'es'}) was not stopped${how}${sparedWords}: ${heldParts}${scanned}`;\n",
        "    const what = `stopped what its last run left running (${n} process${n === 1 ? '' : 'es'})${how}${sparedWords}${scanned}`;\n"],
    ];
    // each commit's hunks against today's clear (from, to), applied in order — built from git, checked here by the method's sha-256
    const REL = asItStood("2.369.430 (the release)", [
      ...UNDO_1EC1,
      ["    if (scope && scope.unread) { if (!l.cut) l.cut = { at: now(), why: `its bound record could not be read (${scope.why}) — what it left is not judged` }; this._dirty = true; return; }   // 主开发 r9287 (3): a bound record not read — never the group's road taken on it; held not proven, the next decision reads it again\n",
        ""],   // 主开发 r9287 (3): the clear holds on a bound record not read (FIRST: before every hunk that reads the lines around it)
      ...UNDO_6EAB,
      ...UNDO_EW,
      ["    const grace = this._graceMs(), scope = this._runScope(job, run), ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk\n    let until = now() + grace;   // 主开发 r8477 (2): the group road starts it again at its first soft signal (its first walk is awaited before it)\n",
        "    const grace = this._graceMs(), scope = this._runScope(job, run), until = now() + grace, ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk\n"],
      ["    // B-e212's SECOND ROAD (主开发 r8131 (l)): what a process that HEARD this clear's SIGTERM starts is its own work in the grace — never\n    // signalled before the deadline, where the kill meets it with the rest. Judged by the shipped twin's sparedOf over this clear's OWN\n    // listing (PI.clearPoll: each new pid read ONCE, its parent from the same stat read) and the SIGTERMs of this clear that LANDED\n    const landedK = new Set(), sparedK = new Set(), spared = new Map(), known = new Map(), seenK = new Set(), keyOf = (id) => `${id.pid}:${id.starttime}`;\n    const alive = (id) => PI.aliveIdentity(id) === true;\n    const heard = (k) => landedK.has(k) || sparedK.has(k);\n    const term = (ids) => { const hubs = this._hubTest(ownW); for (const id of ids) if (id && !sent.has(id.pid) && !hubs(id.pid) && PI.aliveIdentity(id) === true && !sparedK.has(keyOf(id))) { sent.set(id.pid, id); const r = PI.signalIdentity(id, 'SIGTERM'); if (r && r.ok) landedK.add(keyOf(id)); } };   // B-2c5c: never the hub's\n    // 主开发 r8458 MUST 1: a row is spared only when it FIRST APPEARS in a later listing under one that heard — never one an earlier\n    // listing (the first is taken before any signal) already held: a child K had before the clear hears the soft signal with it.\n    // (b) the hub's own test stands where the spare is used. A number reused inside one clear keeps the identity first read for it\n    // (`known`, never read again): it hears no soft signal of ours, and the deadline's kill (the scope's, the group's) still meets it\n    const spare = (ids, lst) => { const hubs = this._hubTest(ownW); for (const id of ids) if (lst.spare.has(id.pid) && !sent.has(id.pid) && !seenK.has(keyOf(id)) && !hubs(id.pid)) { sparedK.add(keyOf(id)); spared.set(id.pid, id); } };\n    // the group road's walk: ITS rows are the listing (each row's start and parent read once, in the walk); a parent no row of it is no parent\n    const walkPoll = (rows) => PI.clearPoll(rows.map((id) => id.pid), { known: new Map(rows.map((id) => [id.pid, { id, ppid: Number(id.ppid) || 0 }])), readStat: () => null, heard });\n    let firstListed = false;   // the scope road's first listing (or the record, on the blind path) spares nothing\n    const poll = (ps) => { const lst = PI.clearPoll(ps, { known, readStat: (p) => PI.statRest(p), bootId: PI.bootIdOf(), heard }); if (firstListed) spare(lst.ids, lst); for (const id of lst.ids) seenK.add(keyOf(id)); firstListed = true; term(lst.ids); };   // one poll: what first appears under one that heard is spared, the rest hear SIGTERM\n",
        "    const term = (ids) => { const hubs = this._hubTest(ownW); for (const id of ids) if (id && !sent.has(id.pid) && !hubs(id.pid) && PI.aliveIdentity(id) === true) { sent.set(id.pid, id); PI.signalIdentity(id, 'SIGTERM'); } };   // B-2c5c: never the hub's\n"],
      ["    const sparedEnd = new Set();   // B-e212's second road: of the spared, what the deadline's kill met\n",
        ""],
      ["      if (pids) poll(pids); else { blind = true; for (const id of recorded) seenK.add(keyOf(id)); term(recorded); }\n      n = Math.max(pids ? pids.length : 0, sent.size + spared.size);\n",
        "      if (pids) term(pids.map((p) => PI.identityOf(p))); else { blind = true; term(recorded); }\n      n = Math.max(pids ? pids.length : 0, sent.size);\n"],
      ["        if (p) { poll(p); pids = p; n = Math.max(n, sent.size + spared.size); }\n",
        "        if (p) { term(p.map((x) => PI.identityOf(x))); pids = p; n = Math.max(n, sent.size); }\n"],
      ["        for (const id of spared.values()) if (PI.aliveIdentity(id) === true) sparedEnd.add(keyOf(id));   // met by the deadline's kill\n",
        ""],
      ["      // 主开发 r8458 MUST 1: THE FIRST LISTING BEFORE ANY SIGNAL, as the wrapper's own table; then the soft signal to the recorded and the\n      // found together. Nothing of this listing is ever spared\n      { const hubs0 = this._hubTest(ownW), found = (await scan()).filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }   // the grace runs from the first soft signal (r8477 (2))\n",
        "      term(recorded); term(await scan());\n"],
      ["      const hubsL = this._hubTest(ownW);\n      let rows = sent.size ? await scan() : [], walks = 0;\n      // B-e212's second road and 主开发 r8475 (A), THE LATE WALKS — each once every process told to end has ended, or at the deadline.\n      // A row first listed in one under a row that heard and STILL STANDS is spared: only at the deadline (a walk before it finds every\n      // process that heard ended). Any other row first listed hears its FIRST soft signal when found and keeps the rest of the grace\n      // (the drain's round-7 law: a cleanup whose parent is gone cannot be told from a stranger's child — the same limit on both roads),\n      // then the next walk; a row first listed at the deadline meets the hard end with no soft signal before it. The hard end comes at\n      // the deadline only, aimed from the listing taken there. A tree that keeps starting new processes is walked CLEAR_LATE_WALKS\n      // times, then at the deadline (the table of test-jobs-memory §1c: a cleanup's own child met the hard end at once when the\n      // listing after one late round was taken as the deadline's)\n      for (;;) {\n        const fresh = rows.filter((id) => !sent.has(id.pid) && !spared.has(id.pid) && !hubsL(id.pid));\n        if (fresh.length) spare(fresh, walkPoll(rows));\n        for (const id of rows) seenK.add(keyOf(id));\n        const told = fresh.filter((id) => !spared.has(id.pid));\n        if (!told.length) break;\n        if (now() >= until) { for (const id of told) sent.set(id.pid, id); break; }\n        term(told);\n        let w = told.filter(alive);\n        do { await pause(50); w = w.filter(alive); } while (w.length && now() < until);\n        if (++walks >= CLEAR_LATE_WALKS) while (now() < until) await pause(50);\n        rows = await scan();\n      }\n      const standing = [...sent.values(), ...spared.values()].filter(alive);\n      for (const id of standing) if (spared.has(id.pid)) sparedEnd.add(keyOf(id));   // the spared meet the hard end with the rest (r8458 MUST 2)\n      n = sent.size + spared.size;\n      if (standing.length) { force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL'); }\n",
        "      const hubsL = this._hubTest(ownW), late = sent.size ? (await scan()).filter((id) => !sent.has(id.pid) && !hubsL(id.pid)) : []; // forked during the grace: by force with the rest — B-2c5c r1 (S2): never the hub's\n      for (const id of late) sent.set(id.pid, id);\n      live.push(...late.filter((id) => PI.aliveIdentity(id) === true));\n      n = sent.size;\n      if (live.length) { force = true; for (const id of live) PI.signalIdentity(id, 'SIGKILL'); }\n"],
      ["    // B-e212's second road, (c) and r8477 (3): ONE number for the card and the journal line, the TRUE one — the run's count grows to what\n    // this clear stopped (what it found beyond the record and what it spared are the run's too), so «never more than it left» holds uncut\n    const spN = spared.size, spEndN = sparedEnd.size;\n    if (Number.isInteger(n) && n > (Number(l.n) || 0)) l.n = n;\n    if (spN) { l.spared = spN; if (spEndN) l.sparedEnded = spEndN; else delete l.sparedEnded; }\n",
        ""],
      ["    const sparedWords = spN ? ` (${spN} left to finish within the grace${spEndN ? `; ${spEndN} ended at the grace's close` : ''})` : '';\n    const what = `stopped what its last run left running (${n} process${n === 1 ? '' : 'es'})${how}${sparedWords}${scanned}`;\n",
        "    const what = `stopped what its last run left running (${n} process${n === 1 ? '' : 'es'})${how}${scanned}`;\n"],
      ["        const kr = await this._within(this._killScope(scope, {}, ownW, undefined, { ended: true }), 2 * (this.d.reapReadMs ?? REAP_READ_MS));   // r9178: twice the read's bound — an unread list answers «unread» itself\n        if (kr === 'unread' || kr === null) owed = this._owedWhy(scope, kr); else await this._scopeEmpty(scope, 1000);   // r9178: no kill written — handed to the reap below\n",
        "        await this._within(this._killScope(scope, {}, ownW), this.d.reapReadMs ?? REAP_READ_MS);\n        await this._scopeEmpty(scope, 1000);\n"],   // 主开发 r9134 / r9178: the force's scope kill is an ENDED run's, its answer kept (after every commit here)
      ["    let n = 0, force = false, blind = false, seen = null, owed = '';\n",
        "    let n = 0, force = false, blind = false, seen = null;\n"],   // r9178: the force's answer
      ["    if (owed) {   // 主开发 r9178: the force wrote no kill — never «stopped», never cleared: held not proven (the next start's door) and HANDED to the reap's passes, which reach the bound and settle it\n      l.cut = { at: now(), why: owed };\n      this._handOver(job, run, 'clear');\n      const what = `what its last run left running (${n} process${n === 1 ? '' : 'es'}) was not stopped by force — ${owed}${scanned}`;\n      this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });\n      return;\n    }\n    if (!n) {\n",
        "    if (!n) {\n"],   // r9178: a force that wrote no kill hands the scope to the reap
    ], "3346c0916e003cc01269114ac0a85490742b039db188e85ff14172d097a04ac9");
    const C04B = asItStood("04b431490", [
      ...UNDO_1EC1,
      ["    if (scope && scope.unread) { if (!l.cut) l.cut = { at: now(), why: `its bound record could not be read (${scope.why}) — what it left is not judged` }; this._dirty = true; return; }   // 主开发 r9287 (3): a bound record not read — never the group's road taken on it; held not proven, the next decision reads it again\n",
        ""],   // 主开发 r9287 (3): the clear holds on a bound record not read (FIRST: before every hunk that reads the lines around it)
      ...UNDO_6EAB,
      ...UNDO_EW,
      ["    const grace = this._graceMs(), scope = this._runScope(job, run), ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk\n    let until = now() + grace;   // 主开发 r8477 (2): the group road starts it again at its first soft signal (its first walk is awaited before it)\n",
        "    const grace = this._graceMs(), scope = this._runScope(job, run), until = now() + grace, ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk\n"],
      ["    const landedK = new Set(), sparedK = new Set(), spared = new Map(), known = new Map(), seenK = new Set(), keyOf = (id) => `${id.pid}:${id.starttime}`;\n    const alive = (id) => PI.aliveIdentity(id) === true;\n",
        "    const landedK = new Set(), sparedK = new Set(), spared = new Map(), known = new Map(), keyOf = (id) => `${id.pid}:${id.starttime}`;\n"],
      ["    // 主开发 r8458 MUST 1: a row is spared only when it FIRST APPEARS in a later listing under one that heard — never one an earlier\n    // listing (the first is taken before any signal) already held: a child K had before the clear hears the soft signal with it.\n    // (b) the hub's own test stands where the spare is used. A number reused inside one clear keeps the identity first read for it\n    // (`known`, never read again): it hears no soft signal of ours, and the deadline's kill (the scope's, the group's) still meets it\n    const spare = (ids, lst) => { const hubs = this._hubTest(ownW); for (const id of ids) if (lst.spare.has(id.pid) && !sent.has(id.pid) && !seenK.has(keyOf(id)) && !hubs(id.pid)) { sparedK.add(keyOf(id)); spared.set(id.pid, id); } };\n",
        "    const spare = (ids, lst) => { for (const id of ids) if (lst.spare.has(id.pid) && !sent.has(id.pid)) { sparedK.add(keyOf(id)); spared.set(id.pid, id); } };\n"],
      ["    const walkPoll = (rows) => PI.clearPoll(rows.map((id) => id.pid), { known: new Map(rows.map((id) => [id.pid, { id, ppid: Number(id.ppid) || 0 }])), readStat: () => null, heard });\n    let firstListed = false;   // the scope road's first listing (or the record, on the blind path) spares nothing\n    const poll = (ps) => { const lst = PI.clearPoll(ps, { known, readStat: (p) => PI.statRest(p), bootId: PI.bootIdOf(), heard }); if (firstListed) spare(lst.ids, lst); for (const id of lst.ids) seenK.add(keyOf(id)); firstListed = true; term(lst.ids); };   // one poll: what first appears under one that heard is spared, the rest hear SIGTERM\n",
        "    const walkPoll = (rows) => PI.clearPoll(rows.map((id) => id.pid), { known: new Map(rows.map((id) => [id.pid, { id, ppid: Number(id.ppid) || 0 }])), readStat: () => null, bootId: PI.bootIdOf(), heard });\n    const poll = (ps) => { const lst = PI.clearPoll(ps, { known, bootId: PI.bootIdOf(), heard }); spare(lst.ids, lst); term(lst.ids); };   // one poll: spared first, the rest hear SIGTERM\n"],
      ["      if (pids) poll(pids); else { blind = true; for (const id of recorded) seenK.add(keyOf(id)); term(recorded); }\n",
        "      if (pids) poll(pids); else { blind = true; term(recorded); }\n"],
      ["      // 主开发 r8458 MUST 1: THE FIRST LISTING BEFORE ANY SIGNAL, as the wrapper's own table; then the soft signal to the recorded and the\n      // found together. Nothing of this listing is ever spared\n      { const hubs0 = this._hubTest(ownW), found = (await scan()).filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }   // the grace runs from the first soft signal (r8477 (2))\n",
        "      term(recorded);\n      { const found = await scan(); spare(found, walkPoll(found)); term(found); }   // B-e212's second road: judged by the walk's OWN rows (each its start and parent, read once)\n"],
      ["      const hubsL = this._hubTest(ownW);\n      let rows = sent.size ? await scan() : [], walks = 0;\n      // B-e212's second road and 主开发 r8475 (A), THE LATE WALKS — each once every process told to end has ended, or at the deadline.\n      // A row first listed in one under a row that heard and STILL STANDS is spared: only at the deadline (a walk before it finds every\n      // process that heard ended). Any other row first listed hears its FIRST soft signal when found and keeps the rest of the grace\n      // (the drain's round-7 law: a cleanup whose parent is gone cannot be told from a stranger's child — the same limit on both roads),\n      // then the next walk; a row first listed at the deadline meets the hard end with no soft signal before it. The hard end comes at\n      // the deadline only, aimed from the listing taken there. A tree that keeps starting new processes is walked CLEAR_LATE_WALKS\n      // times, then at the deadline (the table of test-jobs-memory §1c: a cleanup's own child met the hard end at once when the\n      // listing after one late round was taken as the deadline's)\n      for (;;) {\n        const fresh = rows.filter((id) => !sent.has(id.pid) && !spared.has(id.pid) && !hubsL(id.pid));\n        if (fresh.length) spare(fresh, walkPoll(rows));\n        for (const id of rows) seenK.add(keyOf(id));\n        const told = fresh.filter((id) => !spared.has(id.pid));\n        if (!told.length) break;\n        if (now() >= until) { for (const id of told) sent.set(id.pid, id); break; }\n        term(told);\n        let w = told.filter(alive);\n        do { await pause(50); w = w.filter(alive); } while (w.length && now() < until);\n        if (++walks >= CLEAR_LATE_WALKS) while (now() < until) await pause(50);\n        rows = await scan();\n      }\n      const standing = [...sent.values(), ...spared.values()].filter(alive);\n      for (const id of standing) if (spared.has(id.pid)) sparedEnd.add(keyOf(id));   // the spared meet the hard end with the rest (r8458 MUST 2)\n",
        "      const hubsL = this._hubTest(ownW), all2 = sent.size ? await scan() : [], late = all2.filter((id) => !sent.has(id.pid) && !spared.has(id.pid) && !hubsL(id.pid)); // forked during the grace: by force with the rest — B-2c5c r1 (S2): never the hub's\n      // B-e212's second road: a late row listed (in THIS walk) under what heard or was spared is spared too — it waits for the deadline,\n      // then the kill with the rest\n      if (late.length) spare(late, walkPoll(all2));\n      const lateOther = late.filter((id) => !spared.has(id.pid));\n      for (const id of lateOther) sent.set(id.pid, id);\n      { let sp = [...spared.values()].filter((id) => PI.aliveIdentity(id) === true); while (sp.length && now() < until) { await pause(50); sp = sp.filter((id) => PI.aliveIdentity(id) === true); } for (const id of sp) sparedEnd.add(keyOf(id)); live.push(...sp); }\n      live.push(...lateOther.filter((id) => PI.aliveIdentity(id) === true));\n"],
      ["      if (standing.length) { force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL'); }\n",
        "      if (live.length) { force = true; for (const id of live) PI.signalIdentity(id, 'SIGKILL'); }\n"],
      ["    // B-e212's second road, (c) and r8477 (3): ONE number for the card and the journal line, the TRUE one — the run's count grows to what\n    // this clear stopped (what it found beyond the record and what it spared are the run's too), so «never more than it left» holds uncut\n    const spN = spared.size, spEndN = sparedEnd.size;\n    if (Number.isInteger(n) && n > (Number(l.n) || 0)) l.n = n;\n    if (spN) { l.spared = spN; if (spEndN) l.sparedEnded = spEndN; else delete l.sparedEnded; }\n",
        "    if (spared.size) { l.spared = spared.size; if (sparedEnd.size) l.sparedEnded = sparedEnd.size; else delete l.sparedEnded; }   // B-e212's second road: said as the wrapper's drain says it\n"],
      ["    const sparedWords = spN ? ` (${spN} left to finish within the grace${spEndN ? `; ${spEndN} ended at the grace's close` : ''})` : '';\n",
        "    const sparedWords = spared.size ? ` (${spared.size} left to finish within the grace${sparedEnd.size ? `; ${sparedEnd.size} ended at the grace's close` : ''})` : '';\n"],
      ["        const kr = await this._within(this._killScope(scope, {}, ownW, undefined, { ended: true }), 2 * (this.d.reapReadMs ?? REAP_READ_MS));   // r9178: twice the read's bound — an unread list answers «unread» itself\n        if (kr === 'unread' || kr === null) owed = this._owedWhy(scope, kr); else await this._scopeEmpty(scope, 1000);   // r9178: no kill written — handed to the reap below\n",
        "        await this._within(this._killScope(scope, {}, ownW), this.d.reapReadMs ?? REAP_READ_MS);\n        await this._scopeEmpty(scope, 1000);\n"],   // 主开发 r9134 / r9178: the force's scope kill is an ENDED run's, its answer kept (after every commit here)
      ["    let n = 0, force = false, blind = false, seen = null, owed = '';\n",
        "    let n = 0, force = false, blind = false, seen = null;\n"],   // r9178: the force's answer
      ["    if (owed) {   // 主开发 r9178: the force wrote no kill — never «stopped», never cleared: held not proven (the next start's door) and HANDED to the reap's passes, which reach the bound and settle it\n      l.cut = { at: now(), why: owed };\n      this._handOver(job, run, 'clear');\n      const what = `what its last run left running (${n} process${n === 1 ? '' : 'es'}) was not stopped by force — ${owed}${scanned}`;\n      this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });\n      return;\n    }\n    if (!n) {\n",
        "    if (!n) {\n"],   // r9178: a force that wrote no kill hands the scope to the reap
    ], "6f0a450d2badab4d440cbcdcb8c23e3c67b56e0a508a72baa0a4f412686b1b8b");
    const C35AC = asItStood("35ac26fc7", [
      ...UNDO_1EC1,
      ["    if (scope && scope.unread) { if (!l.cut) l.cut = { at: now(), why: `its bound record could not be read (${scope.why}) — what it left is not judged` }; this._dirty = true; return; }   // 主开发 r9287 (3): a bound record not read — never the group's road taken on it; held not proven, the next decision reads it again\n",
        ""],   // 主开发 r9287 (3): the clear holds on a bound record not read (FIRST: before every hunk that reads the lines around it)
      ...UNDO_6EAB,
      ...UNDO_EW,
      ["    const grace = this._graceMs(), scope = this._runScope(job, run), ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk\n    let until = now() + grace;   // 主开发 r8477 (2): the group road starts it again at its first soft signal (its first walk is awaited before it)\n",
        "    const grace = this._graceMs(), scope = this._runScope(job, run), until = now() + grace, ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk\n"],
      ["      { const hubs0 = this._hubTest(ownW), found = (await scan()).filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }   // the grace runs from the first soft signal (r8477 (2))\n",
        "      { const hubs0 = this._hubTest(ownW), found = (await scan()).filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); term(recorded); term(found); }\n"],
      ["      const hubsL = this._hubTest(ownW);\n      let rows = sent.size ? await scan() : [], walks = 0;\n      // B-e212's second road and 主开发 r8475 (A), THE LATE WALKS — each once every process told to end has ended, or at the deadline.\n      // A row first listed in one under a row that heard and STILL STANDS is spared: only at the deadline (a walk before it finds every\n      // process that heard ended). Any other row first listed hears its FIRST soft signal when found and keeps the rest of the grace\n      // (the drain's round-7 law: a cleanup whose parent is gone cannot be told from a stranger's child — the same limit on both roads),\n      // then the next walk; a row first listed at the deadline meets the hard end with no soft signal before it. The hard end comes at\n      // the deadline only, aimed from the listing taken there. A tree that keeps starting new processes is walked CLEAR_LATE_WALKS\n      // times, then at the deadline (the table of test-jobs-memory §1c: a cleanup's own child met the hard end at once when the\n      // listing after one late round was taken as the deadline's)\n      for (;;) {\n        const fresh = rows.filter((id) => !sent.has(id.pid) && !spared.has(id.pid) && !hubsL(id.pid));\n        if (fresh.length) spare(fresh, walkPoll(rows));\n        for (const id of rows) seenK.add(keyOf(id));\n        const told = fresh.filter((id) => !spared.has(id.pid));\n        if (!told.length) break;\n        if (now() >= until) { for (const id of told) sent.set(id.pid, id); break; }\n        term(told);\n        let w = told.filter(alive);\n        do { await pause(50); w = w.filter(alive); } while (w.length && now() < until);\n        if (++walks >= CLEAR_LATE_WALKS) while (now() < until) await pause(50);\n        rows = await scan();\n      }\n      const standing = [...sent.values(), ...spared.values()].filter(alive);\n      for (const id of standing) if (spared.has(id.pid)) sparedEnd.add(keyOf(id));   // the spared meet the hard end with the rest (r8458 MUST 2)\n",
        "      const hubsL = this._hubTest(ownW), all2 = sent.size ? await scan() : [], late = all2.filter((id) => !sent.has(id.pid) && !hubsL(id.pid)); // forked during the grace: by force with the rest — B-2c5c r1 (S2): never the hub's\n      // B-e212's second road (主开发 r8458 MUST 2: NOTHING ESCAPES THE DEADLINE). This walk runs once every process that heard has ended,\n      // or at the deadline — as on the release. Nothing was spared before it (MUST 1), and a row first listed here can be spared only\n      // under one that heard and STILL STANDS, which is only at the deadline: so this walk IS the listing taken at the deadline. The\n      // spared are counted (the spared's own work, left to the grace's close) and meet the hard end now, with the rest of this listing\n      if (late.length) spare(late, walkPoll(all2));\n      for (const id of late) { if (!spared.has(id.pid)) sent.set(id.pid, id); if (alive(id)) { if (spared.has(id.pid)) sparedEnd.add(keyOf(id)); live.push(id); } }\n"],
      ["      if (standing.length) { force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL'); }\n",
        "      if (live.length) { force = true; for (const id of live) PI.signalIdentity(id, 'SIGKILL'); }\n"],
      ["    // B-e212's second road, (c) and r8477 (3): ONE number for the card and the journal line, the TRUE one — the run's count grows to what\n    // this clear stopped (what it found beyond the record and what it spared are the run's too), so «never more than it left» holds uncut\n    const spN = spared.size, spEndN = sparedEnd.size;\n    if (Number.isInteger(n) && n > (Number(l.n) || 0)) l.n = n;\n",
        "    // B-e212's second road, (c): ONE number for the card and the journal line — never more than the run left (the record's own rule)\n    const spN = Math.min(spared.size, Number.isInteger(l.n) && l.n > 0 ? l.n : spared.size), spEndN = Math.min(sparedEnd.size, spN);\n"],
      ["        const kr = await this._within(this._killScope(scope, {}, ownW, undefined, { ended: true }), 2 * (this.d.reapReadMs ?? REAP_READ_MS));   // r9178: twice the read's bound — an unread list answers «unread» itself\n        if (kr === 'unread' || kr === null) owed = this._owedWhy(scope, kr); else await this._scopeEmpty(scope, 1000);   // r9178: no kill written — handed to the reap below\n",
        "        await this._within(this._killScope(scope, {}, ownW), this.d.reapReadMs ?? REAP_READ_MS);\n        await this._scopeEmpty(scope, 1000);\n"],   // 主开发 r9134 / r9178: the force's scope kill is an ENDED run's, its answer kept (after every commit here)
      ["    let n = 0, force = false, blind = false, seen = null, owed = '';\n",
        "    let n = 0, force = false, blind = false, seen = null;\n"],   // r9178: the force's answer
      ["    if (owed) {   // 主开发 r9178: the force wrote no kill — never «stopped», never cleared: held not proven (the next start's door) and HANDED to the reap's passes, which reach the bound and settle it\n      l.cut = { at: now(), why: owed };\n      this._handOver(job, run, 'clear');\n      const what = `what its last run left running (${n} process${n === 1 ? '' : 'es'}) was not stopped by force — ${owed}${scanned}`;\n      this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });\n      return;\n    }\n    if (!n) {\n",
        "    if (!n) {\n"],   // r9178: a force that wrote no kill hands the scope to the reap
    ], "2db19f547a2780d2a32d2d4da6a9e80b18e44417fe3c4dbf55bcaad79c063283");
    const red = (anchor, to, tag) => MCt.load('src/jobs.js', clocked(anchored(JSRC, anchor, to, `r8475 the table's red: ${tag}`), tag)).JobManager;
    const TIPC = MCt.load('src/jobs.js', clocked(JSRC, 'this tip')).JobManager;   // this tip's own text on the scene's clock (its two clock lines swapped, by anchor)
    // B-6eab: the tip's first listing asks its shapes off the loop before any signal — the red keeps that ask, only its order is the old one
    const R_OLD_FIRST = red("{ const all = await scan(); await shaped([...recorded, ...all].map((id) => id.pid)); const hubs0 = this._hubTest(ownW), found = all.filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }", "await shaped(recorded.map((id) => id.pid)); term(recorded); { const found = await scan(); await shaped(found.map((id) => id.pid)); spare(found, walkPoll(found)); term(found); }   /* RED: the first listing after the soft signal */", 'the first listing after the soft signal');
    const R_NO_SPARE = red('        if (fresh.length) spare(fresh, walkPoll(rows));\n', '', 'the late walks without their spare');
    const R_ESCAPE = red('      const standing = [...sent.values(), ...spared.values()].filter(alive);\n', '      const standing = [...sent.values()].filter(alive);   /* RED: the hard end not aimed at the spared */\n', 'the spared outlive the clear');
    const R_BLIND = red('if (firstListed) spare(lst.ids, lst);', 'spare(lst.ids, lst);', 'the first readable poll spares');
    const R_ONE_ROUND = red('        if (now() >= until) { for (const id of told) sent.set(id.pid, id); break; }\n', '        if (now() >= until || walks) { for (const id of told) sent.set(id.pid, id); break; }   /* RED: one late round, then the hard end */\n', 'one late round, then the hard end');
    const R_NO_BOUND = red('const CLEAR_LATE_WALKS = 3;', 'const CLEAR_LATE_WALKS = 1e9;   /* RED: the late walks unbounded */', 'the late walks unbounded');
    const R_NO_WAIT = red("      if (standing.length) {\n        force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL');\n        // 主开发 r8777: the hard end AWAITS the end it sent — the scope road's form (its kill confirmed within reapConfirmMs, 1 s): alive\n        // checks only, 50 ms apart; what still stands after it is «not stopped», never said stopped, and the record is not cleared\n        // r8803 (b): a process whose identity could not be read is kept as «not read», never taken as stopped — ONE read of each per pass,\n        // the last pass's verdicts the ones said (r7941: one act, one read)\n        const t1 = now() + (this.d.reapConfirmMs ?? 1000), look = (xs) => xs.map((x) => ({ id: x.id, v: PI.aliveIdentity(x.id) })).filter((x) => x.v !== false);\n        let still = look(standing.map((id) => ({ id })));\n        while (still.length && now() < t1) { await pause(50); still = look(still); }\n        notStopped = still.filter((x) => x.v === true).length; notRead = still.length - notStopped;\n        for (const x of still) sparedEnd.delete(keyOf(x.id));   // r8803: «ended at the grace's close» counts only what ended\n      }\n", "      if (standing.length) { force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL'); }   /* RED: the release's hard end — the end it sent never awaited */\n", 'the hard end not awaited');
    const R_UNREAD_GONE = red("look = (xs) => xs.map((x) => ({ id: x.id, v: PI.aliveIdentity(x.id) })).filter((x) => x.v !== false);", "look = (xs) => xs.map((x) => ({ id: x.id, v: PI.aliveIdentity(x.id) })).filter((x) => x.v === true);   /* RED: an unread identity taken as gone */", 'an unread identity taken as gone');
    const R_CLOCK = red('seenK.add(keyOf(id)); until = now() + grace; term(recorded);', 'seenK.add(keyOf(id)); term(recorded);', 'the grace counted from the clear\'s start');
    const saved = { a: PIt.aliveIdentity, s: PIt.signalIdentity, r: PIt.statRest, i: PIt.identityOf }, W = (pid) => worlds.get(Math.floor((Number(pid) - NPt) / 100));
    PIt.aliveIdentity = (id) => { const w = id && W(id.pid); return !!w && w.alive(id); };
    PIt.signalIdentity = (id, sig) => { const w = id && W(id.pid); return w ? w.signal(id, sig) : { ok: false }; };   // never a real signal: only a world's made-up rows answer
    PIt.statRest = (pid) => { const w = W(pid); return w ? w.stat(pid) : null; };
    PIt.identityOf = (pid) => { const w = W(pid); return w ? w.identity(pid) : null; };
    const ALL = ['SA', 'SB', 'GA', 'GB'], GROUP = ['GA', 'GB'];
    let res;
    try {
      const plan = [['tip', TIPC, [...ALL, 'GC', 'GW', 'GK', 'GK2', 'GU', 'GBS']], ['WALL', JobManager, ['GBS'], WALL], ['release', REL.JM, [...ALL, 'GC', 'GW', 'GK', 'GK2', 'GU']], ['NO_WAIT', R_NO_WAIT, ['GK']], ['UNREAD_GONE', R_UNREAD_GONE, ['GU']], ['NO_BOUND', R_NO_BOUND, ['GW']], ['04b431490', C04B.JM, GROUP], ['35ac26fc7', C35AC.JM, [...ALL, 'GC']], ['OLD_FIRST', R_OLD_FIRST, ['GA']], ['NO_SPARE', R_NO_SPARE, ['GA']], ['ESCAPE', R_ESCAPE, ['GA']], ['BLIND', R_BLIND, ['SB']], ['ONE_ROUND', R_ONE_ROUND, ['GB']], ['CLOCK', R_CLOCK, ['GC']]];
      const runs = plan.flatMap(([who, JM, ws, clk = SC]) => (JM ? ws.map((w) => ({ who, w, JM, clk })) : []));
      const going = runs.map(({ who, w, JM, clk }) => (clk === SC ? sceneRun(() => drive(w, JM, clk)) : drive(w, JM, clk)).then((r) => ({ who, ...r }), (e) => ({ who, world: w, threw: String(e && e.stack || e) })));
      const ticks = sceneTicks();   // every scene world is live before the clock's first tick (sceneRun counts it at once)
      const out = await Promise.all(going); await ticks;
      res = (who, w) => out.find((r) => r.who === who && r.world === w) || null;
    } finally { Object.assign(PIt, { aliveIdentity: saved.a, signalIdentity: saved.s, statRest: saved.r, identityOf: saved.i }); }
    for (const c of [REL, C04B, C35AC]) ok(!!c.JM, `${c.tag}: its clear AS IT STOOD, spliced into today's file and checked whole (sha-256 ${c.JM ? c.got.slice(0, 12) : '—'})`, c.why);
    const threw = ['tip', 'release'].flatMap((who) => [...ALL, 'GC', 'GW'].map((w) => res(who, w))).filter((r) => !r || r.threw);
    ok(!threw.length, 'every world ran on this tip and on the release', threw);
    // THE TABLE, as printed: each cell its subjects — what each heard on this tip, the law, what the release did in the same world
    const cellsOf = (who, road) => { const m = []; for (const w of Object.keys(WORLDS)) { const r = res(who, w); if (!r || r.road !== road || !r.hears) continue; for (const [name, s] of Object.entries(WORLDS[w].p)) if (s.cell) m.push({ w, name, kind: s.cell[0], when: s.cell[1], hears: r.hears[name], sigs: r.sigs[name] }); } return m; };
    console.log('  THE TABLE (this tip · the law · the release, 2.369.430) — what each process hears and when; grace ' + GRACE + ' ms of the scene\'s clock');
    for (const road of Object.keys(ROADS)) for (const kind of Object.keys(KINDS)) for (const when of Object.keys(WHENS)) {
      const law = LAW[road][kind][when], here = cellsOf('tip', road).filter((c) => c.kind === kind && c.when === when), head = `${ROADS[road]} · ${KINDS[kind]} · ${WHENS[when]}`;
      if (law.startsWith('—')) { ok(!here.length, `  ${head}: ${law}`, here); continue; }
      for (const c of here) {
        const rel = (cellsOf('release', road).find((x) => x.w === c.w && x.name === c.name) || {}).hears || UNBORN;
        ok(c.hears === law && (rel === UNBORN || RANK[c.hears] <= RANK[rel]), `  ${head} (${c.name}): this tip «${c.hears}» · the law «${law}» · the release «${rel}»`, c.sigs);   // not born under the release (it ended the parent first): no harshness to compare
      }
      if (!here.length) ok(false, `  ${head}: the law «${law}» — no world drives this cell`);
    }
    const ga = res('tip', 'GA'), sa = res('tip', 'SA'), sb = res('tip', 'SB'), gc = res('tip', 'GC'), gcR = res('release', 'GC');
    ok(!!ga && ga.spared === 2 && ga.sparedEnded === 2 && /\(2 left to finish within the grace; 2 ended at the grace's close\)/.test(ga.said) && !!sa && sa.spared === 2 && sa.sparedEnded === 2 && !!sb && sb.spared === 2 && sb.sparedEnded === 2, 'THE COUNT (c): the record and the journal line say the spared that were — the group (C, E), the scope (C, E), the blind path (F, G): 2 each, each met by the hard end', { ga, sa, sb });
    const gw = res('tip', 'GW'), gwR = res('release', 'GW'), gwN = res('NO_BOUND', 'GW');
    ok(!!gw && gw.walksBefore === 4 && gw.walksAfter === 1 && !gw.standing.length && gw.lines.join() === `L1 ${SOFT},L2 ${SOFT},L3 ${SOFT},L4 ${HARD}`, `A TREE THAT KEEPS STARTING PROCESSES (r8524): each told to end starts the next and ends — this tip walked ${gw && gw.walksBefore} times before the deadline (the first + CLEAR_LATE_WALKS 3), then ${gw && gw.walksAfter} at it, and nothing stands after: ${gw && gw.lines.join(' · ')}; the release ${gwR && gwR.lines ? gwR.lines.join(' · ') : '—'} (it walked ${gwR && gwR.walksBefore} times)`, { gw, gwR });
    ok(['GA', 'GB', 'GC', 'GW'].every((w) => { const r = res('tip', w); return !!r && r.syncReads === 0; }), 'THE GROUP ROAD\'s LATE WALKS READ AS ITS FIRST (r8524): every listing is the walk\'s own (off the hub\'s loop); no stat or identity read of a listed number on the loop — the alive checks only, as the release', ['GA', 'GB', 'GC', 'GW'].map((w) => (res('tip', w) || {}).syncReads));
    ok(!!gc && gc.kGrace >= GRACE - 5 && !!gcR && gcR.kGrace >= GRACE - 5, `THE CLOCK (r8477 (2)): on the group road the grace runs from the first soft signal — the first walk took 250 ms and K still had its whole grace (this tip ${gc && gc.kGrace} ms, the release ${gcR && gcR.kGrace} ms; grace ${GRACE} ms)`, { gc, gcR });
    { const k = res('tip', 'GK'), kR = res('release', 'GK'), kN = res('NO_WAIT', 'GK'), NS = 'not stopped: 1 still standing 0.15 s after its SIGKILL';
      ok(!!k && k.standing.includes('K') && !!k.rec && !k.rec.cleared && k.rec.cut === NS && k.said === 'what its last run left running (1 process) was not stopped — by force, 0.3 s after its SIGTERM: 1 still standing 0.15 s after its SIGKILL', `THE HARD END AWAITS ITS END (主开发 r8777, its words r8803): K stands through its SIGKILL — the clear waits its bound (alive checks only), says «${k && k.said}» — never «stopped» of what stands — and stamps the record instead of clearing it (the next start held); the release said «${kR && kR.said}»`, { k, kR });
      ok(!!kN && kN.standing.includes('K') && !!kN.rec && kN.rec.cleared && !kN.rec.cut && !/not stopped/.test(kN.said), 'RED (the hard end not awaited — the release\'s form): K still stands, yet the record is cleared and the line says it stopped (the law above bites)', kN);
      const k2 = res('tip', 'GK2');
      ok(!!k2 && k2.standing.join() === 'K' && !!k2.rec && !k2.rec.cleared && k2.rec.cut === NS && k2.said === 'stopped 1 of the 2 processes its last run left running — by force, 0.3 s after its SIGTERM; not stopped: 1 still standing 0.15 s after its SIGKILL', `THE WORDS COUNT APART (r8803, the round\'s MUST): of the two the hard end met, one ended and one stands — «${k2 && k2.said}»`, k2);
      const u = res('tip', 'GU'), uN = res('UNREAD_GONE', 'GU');
      ok(!!u && !!u.rec && !u.rec.cleared && u.rec.cut === 'not stopped: 1 not read 0.15 s after its SIGKILL — not proven gone' && u.said === 'what its last run left running (1 process) was not stopped — by force, 0.3 s after its SIGTERM: 1 not read 0.15 s after its SIGKILL — not proven gone', `AN UNREAD IDENTITY IS NO STOP (r8803 (b)): K\'s identity unread after its SIGKILL — «${u && u.said}», the record stamped, never cleared`, u);
      ok(!!uN && !!uN.rec && uN.rec.cleared && !uN.rec.cut && /^stopped what its last run left running \(1 process\)/.test(uN.said), 'RED (an unread identity taken as gone — the wait\'s old filter): the record cleared and the line says it stopped (the law above bites)', uN); }
    // THE REDS: each a copy the table judges — a cell off the law (or harsher than the release) by name
    const offLaw = (who) => { const d = []; for (const w of Object.keys(WORLDS)) { const r = res(who, w), rr = res('release', w); if (!r || !r.hears) continue; for (const [name, s] of Object.entries(WORLDS[w].p)) if (s.cell) { const law = LAW[r.road][s.cell[0]][s.cell[1]], h = r.hears[name], rel = rr && rr.hears ? rr.hears[name] : UNBORN; const harsher = rel !== UNBORN && RANK[h] > RANK[rel]; if (h !== law || harsher) d.push(`${w} ${name} (${ROADS[r.road]} · ${KINDS[s.cell[0]]} · ${WHENS[s.cell[1]]}): «${h}», the law «${law}»${harsher ? `, HARSHER than the release «${rel}»` : ''}`); } } return d; };
    const bites = (who, w, name) => offLaw(who).some((x) => x.startsWith(`${w} ${name} `));
    ok(bites('04b431490', 'GA', 'D'), `RED (04b431490's clear as it stood): ${offLaw('04b431490').join('; ')}`);
    ok(bites('35ac26fc7', 'GB', 'L') && offLaw('35ac26fc7').some((x) => /HARSHER/.test(x)), `RED (35ac26fc7's clear as it stood — the round's r8471): ${offLaw('35ac26fc7').join('; ')}`);
    ok(bites('OLD_FIRST', 'GA', 'D'), `RED (the first listing after the soft signal; K deaf — r8477 (1)): ${offLaw('OLD_FIRST').join('; ')}`);
    ok(bites('ESCAPE', 'GA', 'C') && bites('ESCAPE', 'GA', 'E'), `RED (the hard end not aimed at the spared): ${offLaw('ESCAPE').join('; ')}`);
    ok(bites('BLIND', 'SB', 'D'), `RED (the first readable poll spares, on the blind path): ${offLaw('BLIND').join('; ')}`);
    ok(bites('ONE_ROUND', 'GB', 'M'), `RED (one late round, then the hard end — a cleanup's own child found after it ended): ${offLaw('ONE_ROUND').join('; ')}`);
    { const r = res('NO_SPARE', 'GA'); ok(!!r && r.spared === 0 && !/left to finish within the grace/.test(r.said), 'RED (the late walks without their spare): what each process hears is the same at the deadline — the count bites: none spared is recorded or said', r); }
    ok(!!gwN && gwN.walksBefore > 4, `RED (the late walks unbounded): the tree is walked ${gwN && gwN.walksBefore} times before the deadline (the bound bites)`, gwN);
    { const r = res('CLOCK', 'GC'), c = res('35ac26fc7', 'GC'); ok(!!r && r.kGrace !== null && r.kGrace < GRACE - 50 && !!c && c.kGrace !== null && c.kGrace < GRACE - 50, `RED (the grace counted from the clear's start, as 35ac26fc7): K had ${r && r.kGrace} ms (35ac26fc7 ${c && c.kGrace} ms) of its ${GRACE} ms — the first walk ate the rest`, { r, c }); }
    // THE SCENE'S CLOCK (the timing unit): no world left the scene's clock, and a stall of the box between two pauses moves no cell
    ok(!sc.cut && !sc.timers.length, `THE SCENE'S CLOCK: every world of the table waited only in the scene's pauses, the clock moved by them alone (${sc.cut || 'none cut'})`, sc.cut);
    { const g = res('tip', 'GB'), s = res('tip', 'GBS'), w = res('WALL', 'GBS'), SOFT3 = (r) => !!r && !!r.hears && ['L', 'M', 'X2'].every((x) => r.hears[x] === SOFT);
      ok(SOFT3(g) && SOFT3(s) && !!s && s.stalledMs > GRACE && s.lines.join() === g.lines.join() && s.said === g.said, `A STALL MOVES NO CELL: GB with a real stall of ${s && s.stalledMs} ms in its second walk (more than the grace), on the scene's clock — L, M, X2 each «${SOFT}» as in GB: ${s && s.lines ? s.lines.join(' · ') : '—'}`, { g, s });
      ok(!!w && !!w.hears && w.hears.L !== SOFT && w.stalledMs > GRACE, `RED (the table on the wall clock, as it ran before the timing unit): the same stall puts L's walk past the deadline — L «${w && w.hears ? w.hears.L : '—'}», the law «${SOFT}» (the stall the scene's clock does not see bites here)`, w); }
  }
  for (const lang of ['zh', 'ja']) { const src = read(`src/lib/i18n-${lang}.js`), miss = ['{n} left to finish within the grace', '{n} ended at the grace\'s close', '1 process not stopped (pid {pids}): not proven the job\'s — it may still be running', '{n} processes not stopped (pid {pids}): not proven the job\'s — they may still be running', '{n} processes not stopped (pid {pids} and {more} more): not proven the job\'s — they may still be running', '1 process not stopped: not proven the job\'s — it may still be running', '{n} processes not stopped: not proven the job\'s — they may still be running'].filter((k) => !src.includes(JSON.stringify(k) + ':')); ok(!miss.length, `B-e212: the card's new words have their ${lang} rows`, miss); }
}

console.log('§2 PURE — THE PARK LAW, THE BOOT\'S JUDGE (and the base\'s arithmetic as the control)');
{
  const on = fn('onMemoryEnd');
  const walk = (causes) => { let sup = { consecutiveFails: 0, parkedAt: null }, parkedAt = null; for (const [i, c] of causes.entries()) { const r = on(sup, c, 1000 + i); sup = r.supervise || sup; if (r.park && parkedAt === null) parkedAt = i; } return { parkedAt, sup }; };
  ok(walk(['oom-bound', 'oom-bound']).parkedAt === 1 && walk(['oom-bound', 'oom-bound']).sup.parkedFor === 'memory', 'two oom-bound ends in a row ⇒ parked at the second, by name (parkedFor memory)');
  ok(walk(['oom', 'oom-bound']).parkedAt === 1, 'an `oom` (a kill from outside) counts like its own bound');
  ok(walk(['oom-bound', 'ok', 'oom-bound', 'error', 'oom-bound']).parkedAt === null, 'any other end resets the count — never parked for ends that were not in a row');
  ok(walk(['oom', 'env-restart', 'oom']).parkedAt === null, 'an env-restart resets it too — OOM / restart / OOM is not two in a row');
  ok(walk(['oom' /* the boot's judge */, 'oom-bound' /* the replayed run, judged live */]).parkedAt === 1, 'a BOOT\'s judged end counts exactly like a run\'s (the replay is the second end ⇒ parked)');
  // CONTROL — the base's only law: onServiceExit parks after 6 FAST fails (uptime < 60 s); a job that grows for minutes, then
  // takes the pod down, is restarted forever (and a boot that finds no exit record never calls it at all)
  let sup = { consecutiveFails: 0, parkedAt: null }, basePark = false;
  for (let i = 0; i < 10; i++) { const d = M.onServiceExit({ desiredUp: true, supervise: sup }, { uptimeMs: 5 * 60e3, now: i }); sup = d.supervise; basePark = basePark || !!d.park; }
  ok(basePark === false, 'CONTROL: the base\'s arithmetic never parks a service that dies of memory after five minutes, ten times running');
  const judge = (...a) => { try { return fn('bootEndCause')(...a); } catch (e) { return { threw: e.message }; } }; // an older judge's options may throw on a second argument
  // the reviewer's scenario: an 8 GB pod, 7.4 GB in use (3.6 GB of it page cache), a healthy 3.8 GB service, a rolling update
  // — no OOM kill. The sample carries the round-1 fields too (jobMb / usedMb), so 0259f1ea's judge sees what it saw.
  const roll = { at: 9, cgId: 'b:7', oomKillAtStart: 0, oomGroupKillAtStart: 0, jobAnonMb: 3891, anonMb: 4199, fileMb: 3379, usedMb: 7578, limitMb: 8192, jobMb: 3891 };
  const rv = judge(roll, { cgId: 'b:7', oomKill: 0, oomGroupKill: 0 });
  ok(rv.cause === 'env-restart' && gateOf(/no OOM kill/.test(rv.why || '')) && rv.usedMb === 7578 && rv.anonMb === 4199, 'boot judge: the reviewer\'s rolling update (8 GB limit, 7.4 GB used — 3.6 GB of it cache — a 3.8 GB service, no OOM kill) ⇒ env-restart, its reasoning in the record (0259f1ea: oom, counted)', rv);
  const real = judge(roll, { cgId: 'b:7', oomKill: 0, oomGroupKill: 1 });
  ok(real.cause === 'oom' && real.oomKills === 1 && real.jobAnonMb === 3891 && verdictOf(/held 3891 of its 4199 MB of anon/.test(real.why || '')), 'boot judge: the SAME cgroup\'s oom_group_kill rose and the job held most of its anon ⇒ `oom`, both numbers in the record', real);
  ok(judge(roll, { cgId: 'b:8', oomKill: 0, oomGroupKill: 5 }).cause === 'env-restart' && verdictOf(/new container/.test(judge(roll, { cgId: 'b:8', oomGroupKill: 5 }).why || '')), 'boot judge: another cgroup (a new container) — its count is not this run\'s ⇒ env-restart');
  ok(judge({ ...roll, jobAnonMb: 300 }, { cgId: 'b:7', oomGroupKill: 1 }).cause === 'env-restart', 'boot judge: an OOM kill, but the job held 300 of 4199 MB anon (an innocent beside the runaway) ⇒ env-restart');
  ok(judge(null, null).cause === 'env-restart' && judge(null, { cgId: 'b:7', oomGroupKill: 9 }).cause === 'env-restart', 'boot judge: no sample (the instance never near its limit in anon) ⇒ env-restart (the base\'s word)');
}


// ── §3 IN-PROCESS — the real engine over scratch dataDirs and hand-written run records; NOTHING is spawned (its _spawn records
// the start instead — this file imports no child_process); a scope is a FAKE cgroup tree (the engine's `cgroupRoot` seam: its
// cgroup.procs and cgroup.kill regular files, a write to cgroup.kill empties cgroup.procs as the kernel would), and a busy
// threadpool is a read / write of THAT tree held back (FAULTS below). The legs are independent and run at once.
const said = [], logs = [], engines = [], dirs = [];
const owner = { conversation: { backend: 'claude', id: 'conv-M' }, sessionId: 'sess-M', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };
const tmp = (p) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), p)); dirs.push(d); return d; };
const NO_LIMIT = (() => { const d = tmp('vs-jobs-mem-nolimit-'); fs.writeFileSync(path.join(d, 'memory.max'), 'max\n'); return d; })();
const BOOT = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch { return ''; } })();
// a pid no process can have (past pid_max): a wrapper that is gone, without starting one to watch it die
const DEAD = (() => { try { return Number(fs.readFileSync('/proc/sys/kernel/pid_max', 'utf8').trim()) + 1; } catch { return 4194305; } })();
const engine = (dir, extra = {}, before = () => { }, JM = JobManager) => {
  const own = [];   // r10266: this engine's own lines — a scene reads its own, never a line a scene beside it said meanwhile
  const E = new JM({ dataDir: dir, broadcast: () => { }, notifyUser: (n) => said.push({ ...n, text: String(n.words.key).replace(/\{(\w+)\}/g, (m, k) => (n.words.params && n.words.params[k] !== undefined ? String(n.words.params[k]) : m)), i18n: { text: n.words } }), log: (...a) => { const l = a.join(' '); logs.push(l); own.push(l); }, memoryUnitPrefix: 'jobs-memory-bound-fast', memoryLimitDir: NO_LIMIT, ...extra });
  E.spawned = []; E.ownLogs = own;
  E._spawn = (job, trigger) => { E.spawned.push({ id: job.id, trigger }); job.runs.push({ startedAt: Date.now(), trigger, log: '' }); job.state = 'starting'; }; // never a process: the start, recorded
  before(E); // a stub the boot itself must meet
  E.init();
  for (const t of E._timers) clearInterval(t); // the suite drives the sweep itself
  E._timers = []; engines.push(E);
  return E;
};
const stopEngine = (E) => { for (const j of E.jobs.values()) j.desiredUp = false; E.shutdown(); };
const journal = (E, j, re) => E.events.some((e) => e.jobId === j.id && re.test(e.what || ''));
const lastRun = (j) => j.runs[j.runs.length - 1] || {};
// THE FAKE KERNEL: one shim over fs.promises for every leg — a path under a registered fault is read late / never, written
// late / never, or vanishes once read; a write to a fake cgroup.kill empties its cgroup.procs (every process killed)
const FAULTS = new Map(), realRead = fs.promises.readFile, realWrite = fs.promises.writeFile;
const faultOf = (p) => { for (const [k, f] of FAULTS) if (String(p).includes(k)) return f; return null; };
const never = () => new Promise(() => { });
const faultRead = function (p, ...a) {
  const f = faultOf(p);
  if (f && f.onRead) f.onRead(p);
  const go = () => realRead.call(fs.promises, p, ...a).finally(() => { if (f) f.readAt = f.readAt || Date.now(); }).then((v) => { if (f && f.vanish && String(p).endsWith('cgroup.procs')) fs.rmSync(path.dirname(String(p)), { recursive: true, force: true }); return v; });
  return f && f.readErr ? Promise.reject(Object.assign(new Error(f.readErr), { code: f.readErr })) : f && f.readHang ? never() : f && f.readGate ? f.readGate.then(go) : f && f.readMs ? sleep(f.readMs).then(go) : go();
};
fs.promises.writeFile = function (p, ...a) {
  const f = faultOf(p);
  const go = () => realWrite.call(fs.promises, p, ...a).then((v) => { if (String(p).endsWith('cgroup.kill') && FAULTS.has(path.basename(path.dirname(String(p)))) && !(f && f.survive)) fs.writeFileSync(path.join(path.dirname(String(p)), 'cgroup.procs'), ''); return v; });
  return f && f.writeHang ? never() : f && f.writeGate ? f.writeGate.then(go) : f && f.writeMs ? sleep(f.writeMs).then(go) : go();
};
// r10266: THE HISTORY's OWN I/O IN FLIGHT, by the scene's data folder — every read, listing and stat of job-notifications-read an engine
// starts is counted until it answers (a store scene's turn waits for none in flight); any other path passes through uncounted. A fault's
// `readErr` refuses a read AT ONCE (no bound passing)
const HIST_IO = new Map(), realStat = fs.promises.stat, realReaddir = fs.promises.readdir;
const histIO = (p, run) => {
  const t = String(p), i = t.indexOf(`${path.sep}job-notifications-read`), d = i > 0 ? t.slice(0, i) : null;
  if (!d) return run();
  HIST_IO.set(d, (HIST_IO.get(d) || 0) + 1);
  let q; try { q = run(); } catch (e) { q = Promise.reject(e); }
  return q.finally(() => HIST_IO.set(d, HIST_IO.get(d) - 1));
};
fs.promises.readFile = function (p, ...a) { return histIO(p, () => faultRead(p, ...a)); };
fs.promises.stat = function (p, ...a) { return histIO(p, () => realStat.call(fs.promises, p, ...a)); };
fs.promises.readdir = function (p, ...a) { return histIO(p, () => realReaddir.call(fs.promises, p, ...a)); };
// a scope of the fake tree: <root>/fake.slice/<unit>, holding `pids` (never a real process: past pid_max), with a cgroup.kill
// unless `nokill` (a kernel before 5.14); its bound.json names it the way a wrapper's does
const fakeScope = (root, name, { pids = [DEAD + 1], nokill = false } = {}) => {
  const unit = `jobs-memory-bound-fast-${name}-${process.pid}.scope`, dir = path.join(root, 'fake.slice', unit);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'cgroup.procs'), pids.map((p) => `${p}\n`).join(''));
  if (!nokill) fs.writeFileSync(path.join(dir, 'cgroup.kill'), '');
  FAULTS.set(unit, {});
  return { unit, dir, cgroup: `/fake.slice/${unit}`, procs: () => { try { return fs.readFileSync(path.join(dir, 'cgroup.procs'), 'utf8').split('\n').filter(Boolean); } catch { return []; } } };
};
// round 11: A BOUND PASSES WHEN THE LEG SAYS — the engine's one bound (`_within`: a promise's answer, or null once its time
// passed) on the leg's clock: after `pass()` every bound waiting and every one asked until `hold()` answers null (its time
// passed); otherwise a bounded wait waits for its answer. NEVER is a deadline real time never reaches inside a leg (the
// reap's `until`, read off the real clock): the leg's clock decides, never the box's speed
const NEVER = 3600000;
const legClock = (E) => {
  const waiting = new Set();
  let passed = false;
  E._within = (p) => { let w; const bound = new Promise((res) => { w = () => res(null); if (passed) w(); else waiting.add(w); }); return Promise.race([p, bound]).finally(() => waiting.delete(w)); };
  return { pass: () => { passed = true; for (const w of waiting) w(); waiting.clear(); }, hold: () => { passed = false; } };
};
// a held read / write that answers when the leg opens it (a busy threadpool that frees up — by state, never a delay)
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
// the engine's own in-flight reap of these runs, awaited (its answer — never a polling window)
const reapsOf = (E, runs) => Promise.all(runs.map((r) => (E._reaping && E._reaping.get(r)) || null));
// a run a hub left behind, written by hand: its wrapper gone (a pid past pid_max), its bound naming a scope (or none)
const deadJob = (dir, id, { kind = 'task', scope = null, exit = null, state = 'up', desiredUp = true, restart = 'never', extra = {} } = {}) => {
  const startedAt = Date.now() - 60000, ctl = path.join(dir, 'job-logs', id, String(startedAt));
  fs.mkdirSync(ctl, { recursive: true });
  fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: DEAD, starttime: 1, bootId: BOOT, startedAt }));
  fs.writeFileSync(path.join(ctl, 'current.log'), '');
  if (scope) fs.writeFileSync(path.join(ctl, 'bound.json'), JSON.stringify({ by: 'cgroup', mb: 256, askedMb: 256, confirmed: true, maxBytes: 256 * MiB, unit: scope.unit, cgroup: scope.cgroup }));
  if (exit) fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify(exit));
  return { id, name: id, kind, cmd: { argv: ['true'] }, state, desiredUp, restart, supervise: { consecutiveFails: 0, parkedAt: null }, owner, access: { view: 'group', control: 'session' }, runs: [{ startedAt, trigger: 'manual', log: path.join(ctl, 'current.log') }], createdAt: startedAt, ...extra };
};
// round 8: ONE stub of src/proc-identity.js membersOf for legs that run at once — keyed by the job its mark names (a leg's own
// stub-and-restore races another leg's)
const PIM = require('../src/proc-identity.js'), MEMBERS = new Map(), realMembers = PIM.membersOf;
PIM.membersOf = (q = {}, o) => { const id = String(q.mark || '').split('=')[1]; return MEMBERS.has(id) ? MEMBERS.get(id)(q, o) : realMembers(q, o); };
require('../src/server/marked-walk.js').setRunImpl(inProcessWalker(PIM));   // B-d8f4 (9): the engine's walks reach this stub through the walk's own seam (the child's argv, its one line)
const legs = [];
const leg = (title, body) => legs.push({ title, body, rows: [] });
// the CLI's own memLine (data/bin/vibespace-job — a file that ships alone): its lines, run over the engine's snapshot
const CLI = (() => { try { const src = read('data/bin/vibespace-job'), pick = (re) => (re.exec(src) || [''])[0]; return new Function(`${pick(/^const sizeWords = .*$/m)}\n${pick(/^const capWords = .*$/m)}\n${pick(/^function memLine\(j\) \{[\s\S]*?\n\}/m)}\n${pick(/^function nodeHeapLine\(j\) \{[\s\S]*?\n\}/m)}\n${pick(/^function budgetLine\(j\) \{[\s\S]*?\n\}/m)}\nreturn { memLine };`)(); } catch { return { memLine: () => '' }; } })();

leg('§3 IN-PROCESS ⑩ ONE JUDGE PER RUN END — five overlapping ticks while a scope\'s read is slow judge one ended run ONCE (round 4: once per tick — parked after a single OOM)', async (ok) => {
  // the reviewer's df2 repro, in-process and short: a service run whose wrapper is gone, its exit record oom-bound ONCE, its
  // bound naming a scope whose cgroup.procs read answers late (a busy threadpool — THIS scope only); the read's bound is the
  // engine's seam (0.008 s for 2 s); five ticks land while the first pass waits. Round 11: the read and the kill held by GATES,
  // the bound passed by the leg the moment the read is asked (legClock) — the runner's load answered a 25 ms hold past an 8 ms
  // bound all the same, but its retry read missed the 8 ms bound too (deferred again: red)
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-'), S = fakeScope(root, 'judge', { pids: [] });
  const E = engine(dir, { reapReadMs: 8, reapConfirmMs: 10, cgroupRoot: root }), clock = legClock(E), rg = gate(), wg = gate();
  const b = { by: 'cgroup', mb: 256, askedMb: 256, confirmed: true, maxBytes: 256 * MiB, unit: S.unit, cgroup: S.cgroup };
  const job = deadJob(dir, 'jb-judge001', { kind: 'service', scope: S, restart: 'always', exit: { code: null, signal: 'SIGKILL', endedAt: Date.now(), memory: { ...b, cause: 'oom-bound', how: 'its scope was killed at MemoryMax (oom-kill)' } } });
  E.jobs.set(job.id, job);
  const f = Object.assign(FAULTS.get(S.unit), { readGate: rg.p, writeGate: wg.p, onRead: () => clock.pass() }); // its read and its kill held; the bound passes while they wait
  let finals = 0, heldAtJudge = null;
  const fin = E._finalizeRun.bind(E);
  E._finalizeRun = (...a) => { finals++; if (heldAtJudge === null) heldAtJudge = !f.readAt; return fin(...a); };
  await Promise.all([1, 2, 3, 4, 5].map(() => E._sweep()));
  await reapsOf(E, [job.runs[0]]); // the reap that did not finish (its bound passed, its read still held): enqueued
  const pending = E._reapLater.size, heldAfter = !f.readAt;
  clock.hold(); f.onRead = null; rg.open(); wg.open(); // the threadpool is free again: the held read and kill answer
  await (E._procReads && E._procReads.get(S.dir));
  await E._sweep(); // a later tick: what did not finish is retried — every read answered (no bound passes now)
  const sup = job.supervise || {};
  ok(finals === 1 && sup.oomEnds === 1 && !sup.parkedAt && job.state !== 'failed' && !said.some((n) => n.jobId === job.id && /parked/.test(n.text || '')), `one end, ONE judgment: five overlapping ticks ⇒ finalizeCalls ${finals}, oomEnds ${sup.oomEnds}, ${sup.parkedAt ? 'PARKED' : 'not parked'} (b8d2a3a0: one per tick — parked «out of memory twice» after a single OOM)`, { finals, sup, state: job.state });
  ok(heldAtJudge === true && heldAfter && pending === 1 && E._reapLater instanceof Map && E._reapLater.size === 0,
    'the read past its bound never holds the judgment: judged from exit.json while the read was still held; the reap that did not finish was enqueued (1) and ran on a later tick', { heldAtJudge, heldAfter, pending, reapLater: E._reapLater && E._reapLater.size });
  const before = JSON.stringify(job.supervise);
  fin(job, job.runs[0], { code: null, signal: 'SIGKILL', endedAt: Date.now(), memory: { ...b, cause: 'oom-bound' } }, 'sweep');
  ok(JSON.stringify(job.supervise) === before, 'a run already judged (endedAt) is never judged again — a second caller returns, oomEnds stays 1', job.supervise);
  // `show` / `poll` of a run an UNBOUNDED scope held (the owner's 0, nothing shared limited): the record's words
  const line = CLI.memLine(E.snapshot({ ...job, id: 'jb-judge002', memoryMb: 0, runs: [{ startedAt: Date.now(), trigger: 'manual', memoryMb: 0, memoryBound: { mb: 0, by: 'cgroup', why: 'a scope of the user systemd' } }] }));
  ok(/ · last run unbounded \(the owner set 0\) · in its own scope/.test(line) && !/0 MB/.test(line), `show / poll: «${line}» — the record's words (b8d2a3a0: «held by a cgroup at 0 MB»)`, line);
  stopEngine(E);
});

leg('§3 IN-PROCESS ⑮ A REAP THAT DID NOT FINISH IS ALWAYS RETRIED — the boot\'s, a start\'s — and one that never answers is said ONCE (ef0012b5: the boot\'s answer was dropped — an ended run\'s scope ran on for ever, unsaid); 主开发 r9134: AN UNREAD LIST WRITES NO KILL AT ONCE — the blind kill only at its bound (a clock seam), said with its own reason', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-');
  const A = fakeScope(root, 'boot-exit'), B = fakeScope(root, 'boot-noexit'), C = fakeScope(root, 'never'), D = fakeScope(root, 'replay');
  // the hub's boot meets a busy threadpool: these scopes' reads are HELD until the leg frees them (by state, never a delay — r9134: a
  // read answering on a later pass would read the list, and no blind kill would be left to see); their writes late (A, B) or held
  // until D's replay started; C's never answer at all
  const rA = gate(), rB = gate(), rD = gate();
  Object.assign(FAULTS.get(A.unit), { readGate: rA.p, writeMs: 20 }); Object.assign(FAULTS.get(B.unit), { readGate: rB.p, writeMs: 20 });
  let openD; Object.assign(FAULTS.get(D.unit), { readGate: rD.p, writeGate: new Promise((r) => { openD = r; }) });
  Object.assign(FAULTS.get(C.unit), { readHang: true, writeHang: true });
  const jobs = [
    deadJob(dir, 'jb-bootexit', { scope: A, exit: { code: 0, signal: null, endedAt: Date.now() - 30000 } }), // a task judged from its exit record
    deadJob(dir, 'jb-bootnoex', { scope: B }),                                                                // a task with none: env-restart
    deadJob(dir, 'jb-bootnever', { scope: C, exit: { code: 0, signal: null, endedAt: Date.now() - 30000 } }), // a scope that never answers
    deadJob(dir, 'jb-bootrepl', { kind: 'service', scope: D }),                                               // a service the boot replays
  ];
  fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify(jobs));
  const E = engine(dir, { reapReadMs: 5, reapConfirmMs: 10, reapTries: 3, cgroupRoot: root, memorySample: { stopMs: 5 } }); // stopMs: the replay's wait (10 s), 0.005 s
  const [a, b, c, d] = jobs.map((j) => E.jobs.get(j.id));
  // B-3dbd (主开发 r3297): each wait of this scene ends ON ITS FACT, bounded at 30 s (the release gave the spawn and the queue 1 s and the
  // held kills 0.5 s, read on regardless: on the loaded pod a kill still in flight when the threadpool was freed and the sweep ran)
  const spawnedOne = await until(() => E.spawned.length === 1, 30000, 5); // the replay: past its wait, «starts anyway»
  // r1649 (the load row — seen red at aa1a73f97-20261121223303-both, UTC: «… jb-bootexit, jb-bootnoex, jb-bootrepl», no
  // jb-bootnever): the pending set was read AT THE SPAWN, an event of its own — C's read gives up on ITS 5 ms bound, the replay
  // starts on ITS 5 ms wait, and on a loaded runner the replay came first. A reap enters _reapLater when its bound runs out and
  // leaves only at a later reap (E._sweep below): so the leg WAITS FOR THAT STATE — every reap queued — bounded, red by name
  const queued = await until(() => E._reapLater.size >= 4, 30000, 5);
  const atSpawn = { pending: [...E._reapLater.keys()].map((r) => [a, b, c, d].find((j) => j.runs.includes(r)).id).sort(), dProcs: D.procs(), queued };
  openD(); // D's writes may land — its replay started
  ok(lastRun(a).cause === 'ok' && a.state === 'done' && lastRun(b).cause === 'env-restart' && E.spawned.length === 1 && E.spawned[0].trigger === 'boot' && journal(E, d, /^its last run's scope did not answer a read in 0\.005 s — its next run starts anyway \(the reap is retried\)$/),
    'the boot judges what it finds (done; env-restart) without its reads; the replay waits out its bound, then starts — said', { a: lastRun(a).cause, b: lastRun(b).cause, spawned: E.spawned });
  ok(JSON.stringify(atSpawn.pending) === JSON.stringify(['jb-bootexit', 'jb-bootnever', 'jb-bootnoex', 'jb-bootrepl']), `every reap that did not finish ENQUEUED ITSELF — the boot's, and the one the replay waited on: ${atSpawn.pending.join(', ') || 'none'}${atSpawn.queued ? '' : ' — NOT ALL QUEUED within 30 s of the replay\'s start (the last read above)'} (ef0012b5: none — the boot's answers dropped, the replay's given up)`, atSpawn);
  // r9134: NOTHING WRITTEN AT ONCE — four ticks, past the 3 tries, while every list stays unread: each scope still holds its process,
  // no kill was written, every reap still queued (an unread list waits out its bound UNCOUNTED: the tick's tries would drop it before
  // its blind kill), nothing said
  for (let i = 0; i < 4; i++) await E._sweep();
  const ids = [a, b, c, d].map((j) => j.id), early = { left: [A, B, C, D].map((s) => s.procs().length), pending: E._reapLater.size, killed: [a, b, d].filter((j) => j.runs[0]._reap && j.runs[0]._reap.killed).length, said: E.events.filter((e) => ids.includes(e.jobId) && /not reaped|was killed/.test(e.what || '')).map((e) => e.what) };
  ok(early.left.every((n) => n === 1) && early.pending === 4 && !early.killed && !early.said.length, `r9134 AN UNREAD LIST WRITES NO KILL AT ONCE: four ticks past their 3 tries — every scope still holds its process [${early.left.join(' ')}], no kill written, all ${early.pending} reaps still queued, nothing said (round 6: the kill written blind at the boot)`, early);
  // THE BOUND, a CLOCK SEAM (never a real minute): each scope's first unread pass moved 60 s back — the next tick writes the kill all
  // the same (A's and B's land 20 ms late, D's at once; C's write never answers)
  // 主开发 r13047 (THE TIMING UNIT's FOLLOW, its train form): THE SEAM ON A SETTLED SCENE. The bound's ONE sweep below must run FRESH
  // passes: a reap of this scene still in flight at the seam is JOINED by that sweep (_reapScope hands back the reap in flight), and
  // its pass was taken before the seam, so no blind kill is written on that sweep and the scopes stay full through the 30 s wait after
  // it (no tick inside) — the red the release form's kept logs held since 12-06. The leg waits until no reap of the scene is in flight —
  // the engine's own marks: its reaps in flight (_reaping) and a kill whose answer is still out (run._reap.kill without its answer) —
  // bounded, red by name. The product's sentence (lane bl-jobs'): a run whose reap is in flight at its bound gets its blind kill one
  // sweep later. The landing itself is read as r10266 reads it here: the kernel's fact, the scope read empty
  const inFlight = () => [a, b, c, d].filter((j) => { const r = j.runs[0], k = r && r._reap && r._reap.kill; return !!(E._reaping && E._reaping.has(r)) || (!!k && k.r === undefined); }).map((j) => j.id);
  const settledAtSeam = await until(() => !inFlight().length, FACT_MS, 5);
  ok(settledAtSeam, `THE SEAM ON A SETTLED SCENE (主开发 r13047): no reap of the scene in flight when the bound's clock seam is set (in flight: ${inFlight().join(', ') || 'none'})`, inFlight());
  for (const s of [A, B, C, D]) E._unreadSince.set(s.unit, Date.now() - 60000);
  await E._sweep();
  // r10266 (438's hosted candidate, UTC, Node 22: red once after 30 s): the blind kills land LATE (the pass gave up first — its runtime
  // record keeps «killed») or INSIDE their pass (it finishes, says it and lets its record go: D's write is open, so a pass whose read bound
  // ended early by the wall clock meets its answer). The fact both orders keep is the kernel's — the scope read empty (the fake kernel
  // empties a scope when its cgroup.kill lands) — never the reap's runtime record (the control at the end of this leg plants the order)
  const killsLanded = await until(() => [A, B, D].every((s) => !s.procs().length), 30000, 5);
  ok(spawnedOne && queued && killsLanded, `the scene's facts came, each waited for: the replay spawned (${spawnedOne}), every reap queued (${queued}), the blind kills landed at the bound (${killsLanded})`);
  for (const [s, g] of [[A, rA], [B, rB], [D, rD]]) { Object.assign(FAULTS.get(s.unit), { readGate: null, writeMs: 0 }); g.open(); } // the threadpool is free again
  await E._sweep(); // a later tick, whatever the jobs' states (done, interrupted, up)
  const W1 = /^stopped by force: its wrapper was gone and its scope did not answer a read in 0\.005 s — its list could not be read for 6\d s: its scope was killed all the same \(whatever was in it ended — a VibeSpace hub the job started among it, if there was one\)$/;
  ok([A, B, D].every((s) => !s.procs().length) && [a, b, d].every((j) => W1.test(j.runs[0].forced || '') && journal(E, j, /its scope was killed all the same/)),
    `the next tick finishes them — the scopes empty (each one's kill, written blind at its bound, landed late: still OURS, said), each run says «${a.runs[0].forced}» (ef0012b5: [${atSpawn.dProcs.join(' ')}] kept running, nothing said)`, [a, b, d].map((j) => j.runs[0].forced));
  await E._sweep(); await E._sweep(); await E._sweep(); // C never answers (its blind kill's write neither): its third counted try — then said, dropped; the later ticks say nothing
  const cSaid = E.events.filter((e) => e.jobId === c.id && /its scope did not answer a read in 3 tries — not reaped: systemctl --user kill --signal=KILL jobs-memory-bound-fast-never-/.test(e.what || ''));
  {   // 主开发 r13047 THE READ PROVEN, a RED made by the suite's own hand: ONE reap of a small scene held in flight ACROSS the seam — its pass
      // taken BEFORE it (the list unread, no kill), its answer held until the bound's sweep has JOINED it — and the cure's form against it
      // (the same reap let settle before the seam). Each judged at the engine's own marks, never a window: a kill in flight settles first
    const seamScene = async (settleFirst, tag) => {
      const dirH = tmp('vs-jobs-mem-'), rootH = tmp('vs-jobs-mem-cg-'), X = fakeScope(rootH, `seam-${tag}`), rX = gate();
      Object.assign(FAULTS.get(X.unit), { readGate: rX.p, writeMs: 0 });   // its list never reads (the gate stays shut); its kill lands at once
      const jx = deadJob(dirH, `jb-seam-${tag}`, { scope: X, exit: { code: 0, signal: null, endedAt: Date.now() - 30000 } });
      fs.writeFileSync(path.join(dirH, 'jobs.json'), JSON.stringify([jx]));
      const EH = engine(dirH, { reapReadMs: 5, reapConfirmMs: 10, reapTries: 3, cgroupRoot: rootH, memorySample: { stopMs: 5 } });
      const x = EH.jobs.get(jx.id), xr = x.runs[0];
      const killOut = () => !!(xr._reap && xr._reap.kill && xr._reap.kill.r === undefined);
      const bootDone = await until(() => EH._reapLater.has(xr) && !(EH._reaping && EH._reaping.has(xr)) && !killOut(), FACT_MS, 5);   // the boot's reap queued, settled
      let release = null, passDone = false, joined = false; const hold = new Promise((r) => { release = r; });
      const ro = EH._reapOnce.bind(EH), rs = EH._reapScope.bind(EH);
      EH._reapOnce = (job, run) => (run === xr ? ro(job, run).then((v) => { passDone = true; return hold.then(() => v); }) : ro(job, run));   // its pass now, its answer held
      EH._reapScope = (job, run) => { if (run === xr && EH._reaping && EH._reaping.has(run)) joined = true; return rs(job, run); };
      const heldP = EH._reapScope(x, xr);   // in flight from here
      const passBefore = await until(() => passDone && !killOut(), FACT_MS, 5);   // its pass answered (unread) and its kill call settled — BEFORE the seam
      if (settleFirst) { release(); await heldP; }   // THE CURE's FORM: the reap settles before the seam
      EH._unreadSince.set(X.unit, Date.now() - 60000);   // THE SEAM
      const sw = EH._sweep();
      if (!settleFirst) { await until(() => joined, FACT_MS, 5); release(); }   // the bound's sweep JOINED the held reap: now it answers
      await sw; await heldP;
      await until(() => !killOut(), FACT_MS, 5);
      const onSweep = !X.procs().length;   // the kernel's fact (r10266): the scope read empty
      let next = null;
      if (!onSweep) { await EH._sweep(); await until(() => !killOut(), FACT_MS, 5); next = !X.procs().length; }
      stopEngine(EH);
      return { bootDone, passBefore, joined, onSweep, next };
    };
    const hr = await seamScene(false, 'held'), cr = await seamScene(true, 'settled');
    ok(hr.bootDone && hr.passBefore && hr.joined && !hr.onSweep && hr.next === true, `r13047 RED (a reap of the scene held in flight across the seam, by the suite's own hand): the bound's sweep JOINED it (${hr.joined}) and wrote no blind kill (landed on that sweep: ${hr.onSweep}); it landed on the NEXT sweep (${hr.next}) — a run whose reap is in flight at its bound gets its blind kill one sweep later`, hr);
    ok(cr.bootDone && cr.passBefore && !cr.joined && cr.onSweep, `r13047 THE CURE's FORM against it: the same reap let settle before the seam — the bound's ONE sweep ran a fresh pass and its blind kill landed on that sweep (${cr.onSweep})`, cr);
  }
  ok(cSaid.length === 1 && E._reapLater.size === 0 && C.procs().length === 1, `a scope that never answers is retried a bounded number of times past its bound, then said ONCE — «${(cSaid[0] || {}).what || 'nothing'}» (ef0012b5: never retried; round 5's sweep retried for ever at 2 s a pass, unsaid)`, { said: cSaid.length, pending: E._reapLater.size });
  stopEngine(E);
  // RED (the tick's hold taken out — an unread list's tries counted before its bound): the same boot over a scope that never answers
  // is dropped after its 3 tries, said «not reaped», before its blind kill was ever due
  const dirR = tmp('vs-jobs-mem-'), rootR = tmp('vs-jobs-mem-cg-'), X = fakeScope(rootR, 'never-red');
  Object.assign(FAULTS.get(X.unit), { readHang: true, writeHang: true });
  const jx = deadJob(dirR, 'jb-r9134red', { scope: X, exit: { code: 0, signal: null, endedAt: Date.now() - 30000 } });
  fs.writeFileSync(path.join(dirR, 'jobs.json'), JSON.stringify([jx]));
  const NOHOLD = mutantCopies('r9134-hold', REPO).load('src/jobs.js', anchored(fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8'), '      if (this._unreadAhead(e.job, r)) return;', '', 'r9134: the tick without its hold')).JobManager;
  const ER = engine(dirR, { reapReadMs: 5, reapConfirmMs: 10, reapTries: 3, cgroupRoot: rootR }, () => { }, NOHOLD);
  await until(() => ER._reapLater.size === 1, 30000, 5);
  for (let i = 0; i < 4; i++) await ER._sweep();
  const xSaid = ER.events.filter((e) => e.jobId === jx.id && /not reaped/.test(e.what || '')).length;
  ok(xSaid === 1 && ER._reapLater.size === 0, `RED (the tick without its hold): the unread reap dropped after its 3 tries, said «not reaped» ${xSaid} time(s), before its bound (the law above bites)`, { said: xSaid, pending: ER._reapLater.size });
  stopEngine(ER);
  // r10266 CONTROL — THE ORDER THE WAIT ABOVE ONCE MISSED, planted: one scope whose list is refused AT ONCE (EIO — no bound passing) and
  // whose write is open, its first unread pass moved 60 s back, the engine's bounds on the leg's clock (held: a bounded wait waits for its
  // answer) — its blind kill answers INSIDE the reap's pass, the pass finishes and lets its runtime record go: the release's wait
  // (run._reap.killed) reads false for its whole bound; the scope read empty — the fact the leg waits on now — reads true
  {
    const dirK = tmp('vs-jobs-mem-'), rootK = tmp('vs-jobs-mem-cg-'), K = fakeScope(rootK, 'inpass');
    Object.assign(FAULTS.get(K.unit), { readErr: 'EIO' });
    const EK = engine(dirK, { reapReadMs: NEVER, reapConfirmMs: 10, reapTries: 3, cgroupRoot: rootK, hubCgroup: '/fake.slice/elsewhere.scope' });
    legClock(EK);
    const jk = deadJob(dirK, 'jb-inpass01', { scope: K, exit: { code: 0, signal: null, endedAt: Date.now() - 30000 } }), rk = jk.runs[0];
    EK.jobs.set(jk.id, jk);
    (EK._unreadSince || (EK._unreadSince = new Map())).set(K.unit, Date.now() - 60000);
    await EK.pressReady(jk);   // row B-1ec1 slice A (主开发 r14247): the run's records answered first, as the pass that hands it to the reap read them — the reap's own await then awaits nothing and the planted order holds
    const done = await EK._reapScope(jk, rk);
    const oldForm = !!(rk._reap && rk._reap.killed), fact = !K.procs().length;
    ok(done === true && !oldForm && fact && /its list could not be read for 6\d s: its scope was killed all the same/.test(rk.forced || ''),
      `CONTROL (r10266 — the order the wait above once missed, planted): a blind kill answering INSIDE its reap's pass — the pass finishes (${done}), says «${rk.forced}» and lets its runtime record go: the release's wait (run._reap.killed) reads ${oldForm} for its whole bound; the scope read empty — the fact the leg waits on now — reads ${fact}`, { done, oldForm, fact, forced: rk.forced });
    stopEngine(EK);
  }
});

leg('§3 IN-PROCESS 主开发 r9178 THE TWO ONE-SHOT ROADS — the clear\'s force and the doubt\'s force (a person\'s stop of a run not proven gone) call the scope\'s writer ONCE: on a list that never reads they write nothing then, say so, and HAND the run to the reap\'s passes, which reach the bound with no second press and say the blind kill ONCE; the minute starts at the first unread read of the road', async (ok) => {
  // ONE SCENE for the tip and its RED (a copy with both hand-overs taken out): a task whose last run ended and KEPT one process in its
  // scope (the clear's road), and one whose wrapper is not proven gone (its pid.json away — the doubt's road); both scopes never answer
  // a read (a hung list) and their kill files take writes. Each job is placed AFTER the boot (no boot reap of its own); the scene calls the
  // two roads as the stop does, then drives the tick itself; the bound is a CLOCK SEAM (each first unread read moved 60 s back)
  const MC9178 = mutantCopies('r9178-roads', REPO), JSRC9178 = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
  const NO_HAND = MC9178.load('src/jobs.js', anchored(anchored(JSRC9178, "      this._handOver(job, run, 'clear');\n", '', 'r9178: the clear without its hand-over'), "    if (owedWhy) this._handOver(job, run, 'stop');\n", '', 'r9178: the stop without its hand-over')).JobManager;
  const NO_MINUTE = MC9178.load('src/jobs.js', anchored(JSRC9178, ' this._unreadMark(scope, r); return r; });', ' return r; });', 'r9178 (3): the list reads stamp nothing')).JobManager;
  // 主开发 r12974 (THE TIMING UNIT): `stallMs` plants a stall on the clear scope's list read (each read answers that much later than its
  // own bound) — the order a loaded loop makes: the road's 10 ms bound on the force wins before the writer's own read has stamped.
  // `awaitForce` (the cure, on by default): the force's own promise is awaited (bounded by the scene's fact wait) before the minute is read
  const scene = async (JM, tag, { stallMs = 0, awaitForce = true } = {}) => {
    const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-'), C = fakeScope(root, `r9178-clear-${tag}`), S = fakeScope(root, `r9178-stop-${tag}`);
    for (const x of [C, S]) Object.assign(FAULTS.get(x.unit), { readHang: true });
    const E = engine(dir, { reapReadMs: 5, reapConfirmMs: 10, reapTries: 3, cgroupRoot: root, hubCgroup: '/fake.slice/elsewhere.scope', memorySample: { stopMs: 500 } }, () => { }, JM);   // r9404's gate: a 300 ms grace left the minute's 150 ms discriminator 16 ms at load 23 (the first unread read at 172 / 190 ms, the force at 306 / 328) — 500 ms gives it room   // the hub's own cgroup named: no read of /proc/self/cgroup inside the writer's bound
    // r9667's gate (load 35: the first read 1178 ms in, the force at 1216 ms — a clock margin is no judge): (3) judged by ORDER — whether
    // the clear's scope already stood unread when its FORCE began (a read of the road stamped it) or the force's own read stamps it
    let markAtForce = null, forceP = null;
    const killScope = E._killScope.bind(E);
    E._killScope = (scope, ...a) => { if (scope && scope.unit === C.unit && markAtForce === null) markAtForce = !!(E._unreadSince && E._unreadSince.has(C.unit)); const p = killScope(scope, ...a); if (scope && scope.unit === C.unit && !forceP) forceP = p; return p; };
    if (stallMs > 0) { const scopeProcs = E._scopeProcs.bind(E); E._scopeProcs = (scope, ...a) => { const p = scopeProcs(scope, ...a); return scope && scope.unit === C.unit ? p.then((r) => sleep(stallMs).then(() => r)) : p; }; }   // the planted stall (the red's order)
    const ended = (j) => { j.state = 'done'; j.desiredUp = false; j.runs[0].endedAt = Date.now() - 30000; return j; };
    const c = ended(deadJob(dir, `jb-r9178c${tag}`, { scope: C, exit: { code: 0, signal: null, endedAt: Date.now() - 30000 } }));
    c.runs[0].left = { kept: true, n: 1, pids: [[DEAD + 1, 5]], boot: BOOT };
    const d = ended(deadJob(dir, `jb-r9178s${tag}`, { scope: S }));
    const ctlD = path.dirname(d.runs[0].log); fs.renameSync(path.join(ctlD, 'pid.json'), path.join(ctlD, 'pid.json.away'));   // not proven gone
    MEMBERS.set(d.id, () => Object.assign([], { scan: { scanned: 40, total: 40, unreadable: 0, others: 0, cut: false } }));   // its mark nowhere
    for (const j of [c, d]) E.jobs.set(j.id, j);
    const [rc, rd] = [c.runs[0], d.runs[0]], t0 = Date.now();
    await E._clearKept(c, rc);
    const tForce = Date.now();
    // r12974: THE WRITER's OWN READ SETTLES BEFORE THE MINUTE IS READ — the road races the force's call against a 10 ms bound, so on a
    // loaded loop the road returns before the writer's own read has stamped (the train's red at 5ecbdb0ca: the minute read null); the
    // force's promise answers only after that read, so the minute is read after it — an event of the scene, bounded by its fact wait
    const forceSettled = awaitForce && forceP ? await Promise.race([Promise.resolve(forceP).then(() => true, () => true), sleep(FACT_MS).then(() => false)]) : null;
    const firstUnread = E._unreadSince && E._unreadSince.get(C.unit);
    await E._stopDoubt(d, rd);
    const killFile = (x) => fs.readFileSync(path.join(x.dir, 'cgroup.kill'), 'utf8');
    const at = { procs: [C.procs().length, S.procs().length], kill: [killFile(C), killFile(S)], queued: [E._reapLater.has(rc), E._reapLater.has(rd)], cut: rc.left.cut, cleared: rc.left.cleared, minute: firstUnread === undefined ? null : firstUnread - t0, force: tForce - t0, markAtForce, forceSettled };
    const clearSaid = E.events.filter((e) => e.jobId === c.id).map((e) => e.what), stopSaid = E.events.filter((e) => e.jobId === d.id).map((e) => e.what);
    for (let i = 0; i < 4; i++) await E._sweep();   // past their 3 tries, the bound ahead: uncounted
    const held = { procs: [C.procs().length, S.procs().length], queued: [E._reapLater.has(rc), E._reapLater.has(rd)] };
    for (const x of [C, S]) if (E._unreadSince && E._unreadSince.has(x.unit)) E._unreadSince.set(x.unit, Date.now() - 60000);   // THE BOUND, a clock seam
    await E._sweep();
    const landed = await until(() => [rc, rd].every((r) => !E._reapLater.has(r) || (r._reap && r._reap.killed)), FACT_MS, 5);
    for (let i = 0; i < 3; i++) await E._sweep();
    const blind = (j) => E.events.filter((e) => e.jobId === j.id && /killed all the same/.test(e.what || '')).map((e) => e.what);
    const out = { at, held, landed, clearSaid, stopSaid, procs: [C.procs().length, S.procs().length], blindC: blind(c), blindS: blind(d), left: { cut: rc.left.cut || null, cleared: rc.left.cleared || null }, queued: [E._reapLater.has(rc), E._reapLater.has(rd)] };
    stopEngine(E);
    return out;
  };
  const NOW = 'its list did not answer a read: its scope is not killed now; it is read again';
  // the f4 gate's own reading (load 25.8): the force's kill is bounded at TWICE the read's bound, so on a loaded loop its own bound can
  // fire before the list's unread answer — «its kill did not answer in 0.01 s: its scope is not proven killed now», as true: either
  // cause the product names, judged by its words (never the release's «its scope killed»)
  const OWED_RE = /^(?:its list did not answer a read: its scope is not killed now|its kill did not answer in [0-9.]+ s: its scope is not proven killed now); it is read again$/;
  const [t, r, m, ms, mo] = await Promise.all([scene(JobManager, 'tip'), scene(NO_HAND, 'red'), scene(NO_MINUTE, 'minute-red'),
    scene(NO_MINUTE, 'minute-stall', { stallMs: 40 }), scene(NO_MINUTE, 'minute-stall-old', { stallMs: 40, awaitForce: false })]);   // five engines side by side (their scopes, jobs and walk stubs their own)
  ok(t.at.procs.join() === '1,1' && t.at.kill.join('|') === '|' && t.at.queued.join() === 'true,true' && t.at.cut && OWED_RE.test(t.at.cut.why || '') && !t.at.cleared,
    `(1) A FORCE THAT WROTE NO KILL HANDS THE RUN OVER: at the clear's force and at the doubt's force the list never read — nothing written (both kill files untouched), both runs queued for the reap's passes; the clear's record held not proven («${t.at.cut && t.at.cut.why}»), never cleared`, t.at);
  ok(t.clearSaid.some((w) => w.startsWith('what its last run left running (1 process) was not stopped by force — ') && OWED_RE.test(w.slice('what its last run left running (1 process) was not stopped by force — '.length))) && t.stopSaid.some((w) => { const m = /^stopped by its owner — the previous run was not proven gone: (.+); 0 processes carrying its mark stopped/.exec(w); return !!m && OWED_RE.test(m[1]); }) && ![...t.clearSaid, ...t.stopSaid].some((w) => /its scope killed|stopped what its last run/.test(w)),
    `(2) THE WORDS, both roads: «${t.clearSaid[0]}» · «${t.stopSaid[0]}» — never «its scope killed», never «stopped what its last run left running»`, { clear: t.clearSaid, stop: t.stopSaid });
  ok(t.at.minute !== null && t.at.markAtForce === true, `(3) THE MINUTE STARTS AT THE FIRST UNREAD READ OF THE ROAD: the clear's scope already stood unread when its force began — a read of the road stamped it (${t.at.minute} ms after the clear began; the force came at ${t.at.force} ms) — a list unread through the whole grace gets no fresh minute at the force (judged by order, never a clock margin)`, t.at);
  const BLIND_C = /^stopped by force: its wrapper was gone and its scope did not answer a read in 0\.005 s — its list could not be read for 6\d s: its scope was killed all the same \(whatever was in it ended — a VibeSpace hub the job started among it, if there was one\)$/;
  const BLIND_S = /^stopped by force: its owner stopped it \(its run not proven gone\) and its scope did not answer a read in 0\.005 s — its list could not be read for 6\d s: its scope was killed all the same \(/;
  ok(t.held.procs.join() === '1,1' && t.held.queued.join() === 'true,true' && t.landed && t.procs.join() === '0,0' && t.blindC.length === 1 && BLIND_C.test(t.blindC[0]) && t.blindS.length === 1 && BLIND_S.test(t.blindS[0]) && !t.left.cut && t.left.cleared && t.queued.join() === 'false,false',
    `THE REAP's PASSES REACH THE BOUND WITH NO SECOND PRESS: four ticks past the tries — both still held, unkilled; at the bound (a clock seam) both scopes killed, each said ONCE: «${t.blindC[0]}» · «${t.blindS[0]}»; the clear's record settled (cleared, its cut gone)`, t);
  ok(r.procs.join() === '1,1' && !r.blindC.length && !r.blindS.length && r.queued.join() === 'false,false', `RED (no hand-over — the one-shot roads as r9134 left them): past the bound both scopes still hold their process, nothing said, nothing queued — never killed without a second press (the law above bites)`, r);
  ok(m.at.minute !== null && m.at.markAtForce === false, `RED (the list's reads stamp nothing — only the writer's own): the scope not yet marked when the force began — the minute starts at the clear's force, ${m.at.minute} ms after it began (the law above bites)`, m.at);
  // r12974 THE ORDER A LOADED LOOP MAKES, PLANTED: the clear scope's list read stalls 40 ms past its bound, so the road's 10 ms bound on
  // the force always wins before the writer's own read stamps — the cure (the force's promise awaited) still reads the writer's minute;
  // its RED (the leg as it read before: no await) reads it null, the train's red at 5ecbdb0ca
  ok(ms.at.forceSettled === true && ms.at.minute !== null && ms.at.markAtForce === false, `r12974 (the minute read after the writer's own read, a loaded loop's order planted): with the clear's list read stalled 40 ms the force's promise settled (${ms.at.forceSettled}) and the minute is the writer's own, ${ms.at.minute} ms after the clear began — never read before it landed`, ms.at);
  ok(mo.at.minute === null && mo.at.markAtForce === false, `r12974 RED (the cure cut — the minute read when the road returns, the leg as it read before): in the same planted order the minute reads ${mo.at.minute === null ? 'null' : mo.at.minute + ' ms'} — the red the train's gate met at 5ecbdb0ca (the law above bites)`, mo.at);
});

leg('§3 IN-PROCESS 主开发 r9287 THE JOBS\' OWN WRITES ON THE STORE WRITER (B-574d\'s jobs slice, unit 1) — the drain\'s history queued, never written on the typed turn; a clear\'s rewrite whole; the answers mirror in order and the panel\'s record at its landing (finding 7); a stop\'s SIGTERM riding its intent\'s landing, at its bound all the same and said; three readers that never take «not read» for empty', async (ok) => {
  // A STAND-IN WRITER (deps.writer): every store's write HELD until the leg lands it (land: its producer asked, its onWritten told, its
  // durables answered) or passes its bound (bound: its durables answered false); nothing written by it
  const SW = () => {
    const st = new Map(), dur = [];
    return {
      st, dur,
      dirty(file, o = {}) { const s = st.get(file) || { asked: 0 }; Object.assign(s, o); s.asked++; st.set(file, s); },
      durable(file, { timeoutMs = 0, answer = null } = {}) { const d = { file, timeoutMs, answer, done: false }; dur.push(d); return new Promise((r) => { d.resolve = r; }); },
      whenDurable(files, o, answer) { if (answer) answer(true); return Promise.resolve(true); },
      flushSync: () => ({ written: [], left: [], ms: 0 }), pending: () => false, exitStartedAt() { return this.exitAt || null; }, stats: () => [], owed: () => null, forget() { }, landedRead() { }, noteRead() { },
      afterLanding(file, step, opts = {}) { let value; try { value = step(); } catch (e) { return Promise.resolve({ landed: false, error: e }); } if (opts.answer) { try { opts.answer(true, value); } catch { } } return Promise.resolve({ landed: true, value }); },
      land(file) { const s = st.get(file); if (!s || !s.produce) return null; const b = s.produce(); if (s.onWritten) s.onWritten(true); for (const d of dur.filter((x) => x.file === file && !x.done)) { d.done = true; if (d.answer) d.answer(true); d.resolve(true); } return b; },
      bound(file) { for (const d of dur.filter((x) => x.file === file && !x.done)) { d.done = true; if (d.answer) d.answer(false); d.resolve(false); } },
    };
  };
  const MC = mutantCopies('r9287-writes', REPO), JS = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
  const copy = (anchor, to, tag) => MC.load('src/jobs.js', anchored(JS, anchor, to, `r9287: ${tag}`)).JobManager;
  const mk = (JM) => { const W = SW(), dir = tmp('vs-jobs-mem-'); return { E: engine(dir, { writer: W }, () => { }, JM), W, dir }; };
  const CLEARED = "[cleared at the user's request]";
  const items = (id, words) => [1, 2, 3].map((k) => ({ ts: Date.now() + k, jobId: id, jobName: 'nightly', text: `${words} ${k}` }));
  // (f) THE DRAIN: queued, never written on its turn; the blocks land in order; RED: the drain's write back on its turn
  {
    const { E, W } = mk(JobManager), f = E.spillNotifs('conv-r9287', items('jb-0000000a', 'step')), onDisk = fs.existsSync(f), s = W.st.get(f) || {};
    const b1 = W.land(f); E.spillNotifs('conv-r9287', items('jb-0000000b', 'next')); const b2 = W.land(f);
    ok(!onDisk && s.name === 'jobs-spill.write' && !s.rotateAt && s.makeDir === true && !!b1 && /jb-0000000a nightly: step 1[\s\S]*jb-0000000a nightly: step 3/.test(b1.append) && !!b2 && !/jb-0000000a/.test(b2.append) && /jb-0000000b nightly: next 1/.test(b2.append),
      '(f) THE DRAIN WRITES NOTHING ON ITS TURN (the hook\'s, a person\'s typed prompt): its block QUEUED to the store writer (jobs-spill.write, ONE append store a conversation — no ring: r9488\'s trim keeps its bound) — no file after the call; the blocks land in the order they were drained, each once', { onDisk, name: s.name, rotateAt: s.rotateAt, b1: b1 && b1.append.slice(0, 120), b2: b2 && b2.append.slice(0, 120) });
    stopEngine(E);
    const R = copy("      const s = this._spillStore(file);\n      s.q.push(block);\n      if (!s.hold) s.ask();\n", "      fs.mkdirSync(path.dirname(file), { recursive: true }); fs.appendFileSync(file, block);\n", 'the drain writes on its turn');
    const r = mk(R), fr = r.E.spillNotifs('conv-r9287-red', items('jb-0000000a', 'step'));
    ok(fs.existsSync(fr), 'RED (the drain\'s write on its turn — the release\'s): the history is written by the hook\'s own call (the law above bites)', { onDisk: fs.existsSync(fr) });
    stopEngine(r.E);
  }
  // (f) / 主开发 r9488: THE DRAINED HISTORY IS ONE FILE — a clear's rewrite and a trim each a step of the conversation's ONE chain
  const landAs = (W, file) => {   // the writer's landing applied to the file as its thread would (an append, a plain whole, the rewrite door); at an exit, or with the writer fallen back to the main thread (W.mainThread), a rewrite is refused (the main thread runs none)
    const st = W.st.get(file); if (!st || !st.produce) return null;
    const b = st.produce(); if (b == null) return null;
    if (b.rewrite && (W.exitAt || W.mainThread)) { if (st.onWritten) st.onWritten(false, Object.assign(new Error('a rewrite is never written on the main thread'), { code: 'EREWRITEMAIN' })); return b; }
    if (typeof b === 'string') fs.writeFileSync(file, b);
    else if (b.rewrite) { const buf = fs.readFileSync(file), r = b.rewrite.ranges, kept = []; for (let i = 0; i < r.length; i += 2) kept.push(buf.subarray(r[i], r[i + 1])); fs.writeFileSync(file, Buffer.concat([...kept, buf.subarray(b.rewrite.size), Buffer.from(b.then || '')])); }
    else if (b.append) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.appendFileSync(file, b.append); }
    if (st.onWritten) st.onWritten(true);
    for (const d of W.dur.filter((x) => x.file === file && !x.done)) { d.done = true; if (d.answer) d.answer(true); d.resolve(true); }
    return b;
  };
  const copy2 = (pairs, tag) => MC.load('src/jobs.js', pairs.reduce((t, [a, b]) => anchored(t, a, b, `r9488: ${tag}`), JS)).JobManager;
  const storeOf = (E, f) => (E._spills || new Map()).get(f);
  const handed = (E, f, kind) => until(() => { const st = storeOf(E, f); return !!(st && st.whole && (kind === 'trim' ? !!st.whole.rewrite : !st.whole.rewrite)); }, FACT_MS, 5);
  // r10266: ONE TURN of a store scene — a turn of the loop (what was owed starts), every read, listing and stat of its history in flight
  // answered, a turn more (what they owed starts or is done)
  const settle = async (E) => { await new Promise((r) => setImmediate(r)); await until(() => !(HIST_IO.get(E.d.dataDir) > 0), FACT_MS, 1); await new Promise((r) => setImmediate(r)); };
  // the store's own timers still owed: a reread of a refused read, a relisting of a refused folder (each leaves its map when it fires)
  const timersOwed = (E) => !!((E._spillRereads && E._spillRereads.size) || (E._spillRelists && E._spillRelists.size));
  // DRIVE a scene: land the writer's next write, turn by turn, until `done` — or until nothing is left to land, nothing is in flight and
  // no timer of the store is owed (the scene can move no further: what a red copy leaves standing then is its verdict)
  const drive = async (E, W, f, done = () => false) => {
    for (let i = 0; i < TURNS; i++) {
      if (done()) return true;
      const b = landAs(W, f);
      await settle(E);
      if (b != null || done()) continue;
      if (timersOwed(E)) { await until(() => !timersOwed(E), FACT_MS, 5); await settle(E); continue; }
      if (landAs(W, f) != null) { await settle(E); continue; }
      return done();
    }
    return done();
  };
  const histFile = (dir, tag) => { const f = path.join(dir, 'job-notifications-read', `conv-${tag}.md`); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
  const blockOf = (id, text) => [{ ts: Date.now(), jobId: id, jobName: 'nightly', text }];
  // (f) A CLEAR: the queue held, what waits redacted, the file read off the loop and handed as ONE plain whole of the file (the exit's own
  // flush can write it); RED: a copy that redacts nothing that waits
  const rewriteScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag);
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000c nightly: the secret plan\n- 2026-12-01T00:00:01.000Z jb-0000000d other: kept words\n');
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000c', 'queued secret'));   // queued, not landed
    const p = E._rewriteSpills(new Set(['jb-0000000c']));
    const formed = await handed(E, f, 'clear');
    const rw = formed ? landAs(W, f) : null;
    await p;
    const q = landAs(W, f), disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { formed, rw: typeof rw === 'string' ? rw : null, q: q && q.append, disk };
  };
  const NO_QUEUE_REDACT = [["st.q = st.q.map((x) => spillRedact(x, gone)); ", ''], ["      s.q = s.q.map((x) => spillRedact(x, gone));\n", '']];
  const [rs, rsx] = await Promise.all([rewriteScene(JobManager, 'r9287-clear'), rewriteScene(copy2(NO_QUEUE_REDACT, 'what waits is not redacted'), 'r9287-clear-red')]);
  ok(rs.formed && !!rs.rw && rs.rw.includes(`jb-0000000c ${CLEARED}`) && !rs.rw.includes('secret plan') && rs.rw.includes('kept words') && !!rs.q && !rs.q.includes('queued secret') && rs.q.includes(CLEARED) && !/secret/.test(rs.disk),
    '(f) A CLEAR REWRITES THE HISTORY OFF THE LOOP: the file read, handed as ONE plain whole of the file (its queue held: nothing lands past it — the exit\'s own flush can write it), the cleared job\'s words gone, another\'s kept; what waited in the queue lands after it, redacted too', { rw: rs.rw, q: rs.q });
  ok(!!rsx.q && rsx.q.includes('queued secret'), 'RED (a clear that leaves the queue as it is): the cleared job\'s words land after the clear (the law above bites)', rsx.q);
  // 主开发 r9404 / r9488 THE MUST — TWO CLEARS CROSSED ON ONE HISTORY, the first's whole held by a writer that answers nothing past both
  // answers' bound: each answer «not on disk» at its bound from ITS OWN call (law (5)); neither clear abandoned (law (4)); the storage
  // answers — both land in order, the later having read what the earlier left; neither job's words stand; a block drained after lands
  const words = (x) => /first secret|second secret/.test(x);
  const crossScene = async (JM, tag, absent = false) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag);
    E.d.spillAnswerMs = 150;
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000c nightly: the first secret\n- 2026-12-01T00:00:01.000Z jb-0000000e weekly: the second secret\n- 2026-12-01T00:00:02.000Z jb-0000000d other: kept words\n');
    const st = { one: null, two: null }, door = { one: null, two: null };
    const p1 = E._rewriteSpills(new Set(['jb-0000000c'])); p1.then((v) => { st.one = v; });
    E.persisted(null, { spillSeq: p1.seq }).then((v) => { door.one = v; });
    await handed(E, f, 'clear');   // the first clear's whole handed — the writer answers nothing yet
    const p2 = E._rewriteSpills(new Set(['jb-0000000e'])); p2.then((v) => { st.two = v; });
    E.persisted(null, { spillSeq: p2.seq }).then((v) => { door.two = v; });
    // both answers in (150 ms each from its own call) — nothing landed meanwhile (r9667: an until, never a guessed sleep). r10266: a copy
    // whose answers never come (`absent`, the red below) is read once the second clear's own budget has passed by the product's clock
    // (its call's stamp + the budget) — the law's own deadline, never a window of the leg's
    const sp2 = E._spillBySeq && E._spillBySeq.get(p2.seq);
    if (absent) { await until(() => !!sp2 && Date.now() >= sp2.at + E.d.spillAnswerMs, FACT_MS, 5); await settle(E); }
    else await until(() => door.one !== null && door.two !== null, FACT_MS, 5);
    const held = { one: st.one, two: st.two, doorOne: door.one, doorTwo: door.two };   // ORDER, not a clock: each answer came while the writer still held its whole
    await drive(E, W, f, () => st.one !== null && st.two !== null);   // r10266: turn by turn, never 800 ms
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000f', 'drained after the clears'));
    await settle(E); landAs(W, f);
    const live = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { one: st.one, two: st.two, held, door, live };
  };
  // the side-by-side scenes below are DEFINED before the one call that runs them (a800ee4e9's gate)
  const ONE_CHAIN = "    const run = (s.rw || Promise.resolve()).then(() => (kind === 'clear' ? this._spillClear(file, s, gone, rec, reread) : this._spillTrim(file, s)));";
  const NO_CHAIN = [[ONE_CHAIN, "    const run = Promise.resolve().then(() => (kind === 'clear' ? this._spillClear(file, s, gone, rec, reread) : this._spillTrim(file, s)));"]];
  // (4) NEVER ABANDONED, NEVER SILENT: a clear whose whole keeps failing answers «not on disk» at its bound and SAYS it stays the next write;
  // its hold stays (the block behind it waits) until the storage answers — then the whole lands and the block after it
  const failScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    E.d.spillAnswerMs = 150;
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000c nightly: the secret\n');
    let settled = null;
    const p = E._rewriteSpills(new Set(['jb-0000000c'])); p.then((v) => { settled = v; });
    const door = E.persisted(null, { spillSeq: p.seq });
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'waiting block'));
    const asked = await handed(E, f, 'clear');
    // r10266: three failed writes BY COUNT (never 300 ms) while its whole is out; its door answers at its own budget, awaited below
    for (let i = 0; i < 3; i++) { const r = W.st.get(f); if (r && r.produce) { r.produce(); if (r.onWritten) r.onWritten(false, Object.assign(new Error('EIO'), { code: 'EIO' })); } await settle(E); }   // the writer tries and fails, again and again
    const doorV = await door, mid = fs.readFileSync(f, 'utf8'), during = { settled, block: mid.includes('waiting block'), secret: mid.includes('the secret') };
    await drive(E, W, f);   // the storage answers again (r10266: turn by turn until nothing is left to land)
    const disk = fs.readFileSync(f, 'utf8'), said = E.ownLogs.some((l) => l.includes("a clear's rewrite of the drained history is not on disk in 0.15 s — it goes on (its whole the history's next write, a refused read read again) until the storage answers"));
    stopEngine(E);
    return { asked, settled, doorV, during, disk, said };
  };
  // (f) a FIRST drained block still queued (no file yet) is the clear's too
  const firstScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = path.join(dir, 'job-notifications-read', `conv-${tag}.md`);
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000c', 'first block secret'));   // queued: no file
    const v = await E._rewriteSpills(new Set(['jb-0000000c']));
    const b = landAs(W, f);
    stopEngine(E);
    return { v, append: b && b.append };
  };
  // (B) THE TRIM: past 512 KB the newest 256 KB kept from a LINE's first byte — whole records only; the newest block in it
  const recordsOf = (n, tag) => { let t = ''; for (let k = 0; t.length < n; k++) t += (k % 20 === 0 ? `\n## drained 2026-11-0${1 + (k % 9)}T00:00:00.000Z\n` : '') + `- 2026-11-01T00:00:${String(k % 60).padStart(2, '0')}.000Z jb-0000${k % 10} made-up: ${tag} notice ${k}\n`; return t; };
  const RECORD = /^(## drained \S+|- \S+ jb-\S+ .*)?$/;
  const trimScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), old = recordsOf(524288 + 4000, 'older');
    fs.writeFileSync(f, old);
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'the newest block'));
    landAs(W, f);   // the block lands: the store asks its trim (its size not known: read once, off the loop)
    const asked = await handed(E, f, 'trim');
    const rw = asked ? landAs(W, f) : null;
    const disk = asked ? fs.readFileSync(f, 'utf8') : '';
    stopEngine(E);
    const cut = rw && rw.rewrite ? rw.rewrite.ranges[0] : -1;
    return { asked, cut, atLine: cut > 0 && Buffer.from(old)[cut - 1] === 0x0a, bytes: Buffer.byteLength(disk), whole: disk.split('\n').every((l) => RECORD.test(l)), newest: disk.trimEnd().endsWith('the newest block') };
  };
  // (A) ONE CHAIN FOR CLEARS AND TRIMS: a trim whose rewrite is out when a clear arrives lands first, the clear reading the trimmed file; a
  // trim asked while a clear's whole is out waits for it, reading the cleared file — no cleared word stands, no block drained meanwhile lost
  const orderScene = async (JM, tag, first) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), old = recordsOf(524288 + 4000, 'older') + '- 2026-11-02T00:00:00.000Z jb-0000000c nightly: the cleared words\n';
    // r10266: BY ORDER — which step began, never a window: a clear's or a trim's step begun, a step taken
    const began = { clear: false, trim: false }, stepped = { clear: false, trim: false };
    const sc = E._spillClear.bind(E), stm = E._spillTrim.bind(E), ss = E._spillStep.bind(E);
    E._spillClear = (...a) => { began.clear = true; return sc(...a); }; E._spillTrim = (...a) => { began.trim = true; return stm(...a); };
    E._spillStep = (file, st, kind, ...a) => { stepped[kind] = true; return ss(file, st, kind, ...a); };
    fs.writeFileSync(f, old);
    let settled = null;
    if (first === 'trim') {
      E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block one')); landAs(W, f);
      await handed(E, f, 'trim');   // the trim's rewrite is out
      began.clear = false; stepped.clear = false;
      E._rewriteSpills(new Set(['jb-0000000c'])).then((v) => { settled = v; });   // a clear arrives meanwhile
      E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block two'));
      // r10266 (never a 150 ms window): the clear's step taken (its listing answered), then a turn — a clear that does NOT wait (the red)
      // has begun, and its whole, read off the untrimmed file, is awaited; the chain's clear has not begun: it waits for the trim
      await until(() => stepped.clear, FACT_MS, 5); await settle(E);
      if (began.clear) await until(() => { const st = storeOf(E, f); return !!(st && st.whole && !st.whole.rewrite); }, FACT_MS, 5);
    } else {
      E._rewriteSpills(new Set(['jb-0000000c'])).then((v) => { settled = v; });
      await handed(E, f, 'clear');   // the clear's whole is out
      E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block one'));
      const st = storeOf(E, f); st.size = 524288 + 9999; began.trim = false; E._spillTrimCheck(f, st);   // a trim asked meanwhile (as a landing asks it)
      E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block two'));
      // r10266 (never a 150 ms window): the trim's step is taken at the call; a turn — a trim that does NOT wait (the red) has begun, and
      // its rewrite, read off the uncleared file, is awaited; the chain's trim has not begun: it waits for the clear
      await settle(E);
      if (began.trim) await until(() => { const s2 = storeOf(E, f); return !!(s2 && s2.whole && s2.whole.rewrite); }, FACT_MS, 5);
    }
    await drive(E, W, f, () => { const st = storeOf(E, f); return settled !== null && (!st || (!st.steps && !st.whole && !st.q.length)); });   // r10266: turn by turn, never 800 ms
    const disk = fs.readFileSync(f, 'utf8'), left = storeOf(E, f);
    stopEngine(E);
    return { settled, bytes: Buffer.byteLength(disk), cleared: !disk.includes('the cleared words'), blocks: /block one[\s\S]*block two/.test(disk), stuck: !!left && left.steps > 0 };   // a step that never settles (its whole displaced) is stuck
  };
  // (C) ACROSS THE HUB's EXIT: a clear's whole handed and not landed is written by the exit's own flush (on the main thread: a plain whole,
  // with the block queued behind it); RED: a copy whose clear goes through the rewrite door (the main thread runs none)
  const exitScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag);
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000c nightly: the exit secret\n- 2026-12-01T00:00:01.000Z jb-0000000d other: kept\n');
    E._rewriteSpills(new Set(['jb-0000000c']));
    const asked = await handed(E, f, 'clear');
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'queued at the exit'));   // held behind the whole
    W.exitAt = Date.now();   // the hub's exit begins: its flush writes what is owed, once, on the main thread
    const b = landAs(W, f), disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { asked, disk, kind: b == null ? null : typeof b === 'string' ? 'whole' : b.rewrite ? 'rewrite' : 'append' };
  };
  // 主开发 r9667 THE LAW — A TRIM NEVER HOLDS AN APPEND OR A CLEAR: the writer fallen back to the main thread (every rewrite refused,
  // EREWRITEMAIN) and a history past the bound — the trim is let go, said once; the next block lands and a clear lands; RED: the second
  // follow's form (a refused trim stays the store's next write: nothing behind it ever lands)
  const mainScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    W.mainThread = true;
    fs.writeFileSync(f, recordsOf(524288 + 4000, 'older') + '- 2026-11-02T00:00:00.000Z jb-0000000c nightly: the main-thread secret\n');
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block one')); landAs(W, f);   // it lands: the store asks its trim
    const asked = await handed(E, f, 'trim');
    landAs(W, f);   // the writer refuses the trim's rewrite
    let settled = null;
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block two'));
    E._rewriteSpills(new Set(['jb-0000000c'])).then((v) => { settled = v; });
    await drive(E, W, f, () => settled !== null); await drive(E, W, f);   // r10266: turn by turn until it settles, then until nothing is left to land
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    const said = E.ownLogs.filter((l) => l.includes(`the drained histories cannot be trimmed while the store writer has no thread (a rewrite is never made on the main thread; met at conv-${tag}.md)`)).length;   // r9788 (3): this process does no trim, said once
    return { asked, settled, two: disk.includes('block two'), cleared: !disk.includes('main-thread secret'), big: Buffer.byteLength(disk) > 524288, said };
  };
  const TRIM_HOLDS = [["      } else if (f && f.whole && f.whole.rewrite && err && err.code === 'EREWRITEMAIN') {", "      } else if (false) {"], ["      } else if (f && f.whole && f.whole.rewrite) {", "      } else if (false) {"]];
  // 主开发 r9667 (1) A CLEAR PINS THE STORE IT TAKES: between the clear's call and its folder listing's answer the store's append lands
  // (nothing queued, nothing held) and a drain queues a new block — the clear steps on the ONE store, the block lands after its whole;
  // RED: the second follow's take (the store pruned at that landing and made again beside it — two producers of one file: the clear's
  // whole, read before the new block, written last, and the new block never asked again)
  const pinScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag);
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000c nightly: the pinned secret\n');
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block one'));
    storeOf(E, f).size = 100;   // its size known and small: its landing asks no trim
    let settled = null;
    E._rewriteSpills(new Set(['jb-0000000c'])).then((v) => { settled = v; });
    landAs(W, f);   // the append lands before the listing answers
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block two'));   // a drain in the same gap
    const n = W.st.get(f).asked;
    await until(() => W.st.get(f).asked > n, FACT_MS, 5);   // the clear's whole handed (its ask) — nothing landed since the drain
    await drive(E, W, f, () => settled !== null); await drive(E, W, f);   // r10266: turn by turn until it settles, then until nothing is left to land
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { settled, one: disk.includes('block one'), two: disk.includes('block two'), cleared: !disk.includes('pinned secret') };
  };
  const NO_PIN = [["const st = this._spillStore(f); st.steps++; st.q = st.q.map", "const st = this._spillStore(f); st.q = st.q.map"], ["return this._spillStep(f, st, 'clear', gone, rec, true); }", "return this._spillStep(f, st, 'clear', gone, rec); }"]];
  // 主开发 r9667 (2) WHAT A PERSON IS TOLD IS TRUE: a clear whose read is refused (EIO) answers not on disk and says once that the file is
  // read again until it answers (or the job cleared again) — and it IS read again: the read answers, the cleared words leave the file;
  // RED: the second follow's form (said, never read again — the words stand)
  const rereadScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    E.d.spillRereadMs = 20;
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000c nightly: the unread secret\n- 2026-12-01T00:00:01.000Z jb-0000000d other: kept words\n');
    let refuse = 3, reads = 0;   // the storage refuses the first three reads
    const read = E._spillRead.bind(E);
    E._spillRead = (file) => { reads++; return refuse-- > 0 ? Promise.resolve({ e: Object.assign(new Error('EIO'), { code: 'EIO' }) }) : read(file); };
    const p = E._rewriteSpills(new Set(['jb-0000000c'])), door = await E.persisted(null, { spillSeq: p.seq });
    // r10266: until the fourth read (the storage answers) — or, a copy that never reads again (the red), until no reread is owed and
    // nothing is in flight: by state, never 1000 ms; then driven until the words are gone or nothing is left
    await until(() => reads >= 4 || (reads >= 1 && !timersOwed(E) && !(HIST_IO.get(E.d.dataDir) > 0)), FACT_MS, 5);
    await drive(E, W, f, () => !fs.readFileSync(f, 'utf8').includes('unread secret'));
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    const said = E.ownLogs.filter((l) => l.includes(`conv-${tag}.md could not be read for a clear (EIO) — not rewritten yet: read again every 0.02 s until it answers (or clear the job again)`)).length;
    return { door, reads, cleared: !disk.includes('unread secret'), kept: disk.includes('kept words'), said };
  };
  const NO_REREAD = [["        this._spillReread(file, gone, rec);\n", '']];
  // r9667 (small): a FIRST LINE torn by the release's own head-trim (cut wherever 256 KB fell) holds a cleared job's words and names no
  // job — a clear's rewrite drops it; RED: a copy that keeps it
  const tornScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag);
    fs.writeFileSync(f, '0:00.000Z jb-0000000c nightly: the torn secret\n\n## drained x\n- 2026-12-01T00:00:01.000Z jb-0000000d other: kept words\n');
    let v = null;
    E._rewriteSpills(new Set(['jb-0000000c'])).then((x) => { v = x; });
    await until(() => v !== null || !!(storeOf(E, f) && storeOf(E, f).whole), FACT_MS, 5);
    if (v === null) landAs(W, f);
    await until(() => v !== null, FACT_MS, 5);
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { v, torn: disk.includes('torn secret'), kept: disk.includes('kept words') };
  };
  const KEEP_TORN = [["      const text = nl > 0 && !/^(## drained |- \\S+ jb-)/.test(read.slice(0, nl)) ? read.slice(nl) : read;", "      const text = read;"]];
  // r9667 (small): ONE LINE longer than the kept half ends the history — never cut inside it: nothing trimmed, nothing lost, said once;
  // RED: a cut wherever it falls
  const longScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    fs.writeFileSync(f, recordsOf(262144, 'older'));
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'L'.repeat(300000)));   // one notice longer than 256 KB
    landAs(W, f);   // it lands: the store asks its trim
    await until(() => { const st = storeOf(E, f); return st ? !!(st.whole && st.whole.rewrite) : !!(E._spillSizes && E._spillSizes.has(f)); }, FACT_MS, 5);   // a rewrite handed, or the store let go with its size
    const st = storeOf(E, f), rw = st && st.whole ? landAs(W, f) : null, disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    const said = E.ownLogs.filter((l) => l.includes(`the drained history conv-${tag}.md ends in one line longer than 256 KB`)).length;
    return { rw: !!rw, size: E._spillSizes ? E._spillSizes.get(f) : null, whole: disk.split('\n').every((l) => RECORD.test(l)), bytes: Buffer.byteLength(disk), said };
  };
  // r9667 (lens three): A TRIM PENDING AT THE HUB's EXIT is dropped — the exit's ONE pass lands the queued block, the file not trimmed;
  // RED: a copy without the exit's drop (that pass meets the rewrite, refused on the main thread — the block not written in it)
  const exitTrimScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag);
    fs.writeFileSync(f, recordsOf(524288 + 4000, 'older'));
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block one')); landAs(W, f);
    const asked = await handed(E, f, 'trim');
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'queued at the exit'));
    W.exitAt = Date.now();
    landAs(W, f);   // the exit's one pass
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { asked, block: disk.includes('queued at the exit'), big: Buffer.byteLength(disk) > 524288 };
  };
  const NO_EXIT_DROP = [["      if (s.whole && s.whole.rewrite && exiting()) { const w = s.whole; s.whole = null; w.done(false); }\n", '']];
  // 主开发 r9788 (1): A CLEAR WHOSE FOLDER LISTING IS REFUSED (EIO) — listed again on the reread's timer, said once; the file no store held
  // is then taken and cleared, said. RED: the third follow's form (the folder never listed again: the words stand)
  const relistScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    E.d.spillRereadMs = 20;
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000c nightly: the unlisted secret\n- 2026-12-01T00:00:01.000Z jb-0000000d other: kept words\n');
    let refuse = 1;
    const list = E._spillList.bind(E);
    E._spillList = (d) => (refuse-- > 0 ? Promise.reject(Object.assign(new Error('EIO'), { code: 'EIO' })) : list(d));
    const p = E._rewriteSpills(new Set(['jb-0000000c'])), door = await E.persisted(null, { spillSeq: p.seq });
    // r10266: until the whole is handed (or the words gone) — or, a copy that never lists again (the red), until no relisting is owed and
    // nothing is in flight: by state, never 1000 ms; then driven until the words are gone or nothing is left
    await until(() => !!(storeOf(E, f) && storeOf(E, f).whole) || !fs.readFileSync(f, 'utf8').includes('unlisted secret') || (refuse < 1 && !timersOwed(E) && !(HIST_IO.get(E.d.dataDir) > 0)), FACT_MS, 5);
    await drive(E, W, f, () => !fs.readFileSync(f, 'utf8').includes('unlisted secret'));
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    const l = E.ownLogs;
    return { door, cleared: !disk.includes('unlisted secret'), kept: disk.includes('kept words'), said: l.filter((x) => x.includes("the drained histories' folder could not be listed for a clear (EIO) — listed again every 0.02 s until it answers (or clear the job again)")).length, again: l.filter((x) => x.includes("the drained histories' folder listed again — 1 more file step taken for 1 clear")).length };
  };
  // 主开发 r9994: ONE PENDING LISTING A FOLDER — three clears refused on one folder join ONE listing (each with its own ids and count); when
  // the folder answers it is listed ONCE and every clear takes its files. RED: one chain a clear (the fourth follow's form: three listings)
  const relistOneScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    E.d.spillRereadMs = 200;   // a period every clear joins before it ends (the three refusals come first)
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000a one: secret one\n- 2026-12-01T00:00:01.000Z jb-0000000b two: secret two\n- 2026-12-01T00:00:02.000Z jb-0000000c three: secret three\n- 2026-12-01T00:00:03.000Z jb-0000000d other: kept words\n');
    let refuse = true, lists = 0, listsAfter = 0, released = false;
    const list = E._spillList.bind(E);
    E._spillList = (d) => { lists++; if (released) listsAfter++; return refuse ? Promise.reject(Object.assign(new Error('EIO'), { code: 'EIO' })) : list(d); };
    for (const id of ['jb-0000000a', 'jb-0000000b', 'jb-0000000c']) E._rewriteSpills(new Set([id]));
    await until(() => lists >= 3, FACT_MS, 5);   // each clear's own listing refused
    const pend = E._spillRelists ? [...E._spillRelists.values()] : [];
    const pending = { folders: pend.length, clears: pend.length ? pend[0].clears.length : 0 };
    refuse = false; released = true;   // the folder answers
    // r10266: BY ORDER — a timer of the same period set now fires after every relisting the refusals set (one list a period: theirs
    // first); then driven until the words are gone and nothing is left — a chain of its own has listed again by then (never 150 ms more)
    await new Promise((r) => setTimeout(r, E.d.spillRereadMs));
    await drive(E, W, f, () => !/secret/.test(fs.readFileSync(f, 'utf8'))); await drive(E, W, f);
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { pending, listsAfter, cleared: !/secret/.test(disk), kept: disk.includes('kept words'), said: E.ownLogs.filter((x) => x.includes("the drained histories' folder listed again — 3 more file steps taken for 3 clears")).length };
  };
  const LIST_PER_CLEAR = [["    if (p) { p.clears.push(clear); return; }", "    if (false) { p.clears.push(clear); return; }"]];
  const NO_RELIST = [["this._spillRelist(dir, gone, rec, (e && e.code) || e, touched); return null; })", "this.d.log('[jobs] the spill folder could not be listed for a clear —', (e && e.code) || e); return null; })"]];
  // 主开发 r9788 (2) (4): ONE PENDING REREAD A FILE — three clears refused on one file join ONE reread (the union of their ids); when the
  // storage answers it reads ONCE and clears all three, said once. RED: the third follow's form (one timer a clear: three reads)
  const coalesceScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    E.d.spillRereadMs = 200;   // a period every clear joins before it ends (the three refusals come first)
    fs.writeFileSync(f, '\n## drained x\n- 2026-12-01T00:00:00.000Z jb-0000000a one: secret one\n- 2026-12-01T00:00:01.000Z jb-0000000b two: secret two\n- 2026-12-01T00:00:02.000Z jb-0000000c three: secret three\n- 2026-12-01T00:00:03.000Z jb-0000000d other: kept words\n');
    let refuse = true, reads = 0, readsAfter = 0, released = false;
    const read = E._spillRead.bind(E);
    E._spillRead = (file) => { reads++; if (released) readsAfter++; return refuse ? Promise.resolve({ e: Object.assign(new Error('EACCES'), { code: 'EACCES' }) }) : read(file); };
    for (const id of ['jb-0000000a', 'jb-0000000b', 'jb-0000000c']) E._rewriteSpills(new Set([id]));
    await until(() => reads >= 3, FACT_MS, 5);   // each clear's own read refused
    const pend = E._spillRereads ? [...E._spillRereads.values()] : [];
    const pending = { files: pend.length, ids: pend.length ? [...pend[0].gone].sort().join(',') : '' };
    refuse = false; released = true;   // the storage answers
    // r10266: BY ORDER — a timer of the same period set now fires after every reread the refusals set (one list a period: theirs first);
    // then driven until the words are gone and nothing is left — a chain of its own has read again by then (never 150 ms more)
    await new Promise((r) => setTimeout(r, E.d.spillRereadMs));
    await drive(E, W, f, () => !/secret/.test(fs.readFileSync(f, 'utf8'))); await drive(E, W, f);
    const disk = fs.readFileSync(f, 'utf8');
    stopEngine(E);
    return { pending, readsAfter, cleared: !/secret/.test(disk), kept: disk.includes('kept words'), landedSaid: E.ownLogs.filter((x) => x.includes(`conv-${tag}.md read again and cleared`)).length };
  };
  const PER_CLEAR = [["        this._spillReread(file, gone, rec);\n", "        { const t = setTimeout(() => { if (!this._unreadStopped) this._spillStep(file, this._spillStore(file), 'clear', gone, rec); }, this.d.spillRereadMs ?? SPILL_REREAD_MS); t.unref?.(); }\n"]];
  // 主开发 r9788 (3): A WRITER ON THE MAIN THREAD FOR GOOD — at its first refused trim this process does NO trim, said once: the next 256 KB
  // reads nothing for a trim and hands no rewrite. RED: the third follow's form (the whole file read again, its rewrite refused again)
  const noTrimScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), f = histFile(dir, tag), from = logs.length;
    W.mainThread = true;
    fs.writeFileSync(f, recordsOf(524288 + 4000, 'older'));
    let reads = 0; const read = E._spillRead.bind(E); E._spillRead = (file) => { reads++; return read(file); };
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'block one')); landAs(W, f);
    const asked = await handed(E, f, 'trim');
    landAs(W, f);   // refused: the main thread makes no rewrite
    await settle(E);
    const before = reads;
    E.spillNotifs(`conv-${tag}`, blockOf('jb-0000000d', 'L'.repeat(300000))); landAs(W, f);   // another 300 KB lands
    // r10266: BY STATE, never a 300 ms window — what that landing started (in a copy that tries again: a trim's stat and its read) has
    // answered; then the store's next write is read — a rewrite handed, or none
    await settle(E); await settle(E);
    const again = (() => { const st = storeOf(E, f); return !!(st && st.whole && st.whole.rewrite); })();
    stopEngine(E);
    return { asked, readsAfter: reads - before, again, said: E.ownLogs.filter((x) => x.includes(`the drained histories cannot be trimmed while the store writer has no thread (a rewrite is never made on the main thread; met at conv-${tag}.md)`)).length };
  };
  const LET_GO_ONLY = [["      } else if (f && f.whole && f.whole.rewrite && err && err.code === 'EREWRITEMAIN') {", "      } else if (false) {"]];
  const DOOR_CLEAR = [["      if (s.whole) { const n = exiting() ? s.q.length : 0; s.fly = { whole: s.whole, n }; return s.whole.bytes + (n ? s.q.join('') : ''); }", "      if (s.whole) { s.fly = { whole: s.whole }; return { rewrite: { ranges: new Float64Array(0), size: Buffer.byteLength(s.whole.bytes) }, then: s.whole.bytes, as: 'jobs-spill.write' }; }"]];
  const ABANDON = [["      for (const r of s.idle.splice(0)) r();\n      if (ok && f && f.n && !f.whole) this._spillTrimCheck(file, s);", "      if (f && f.whole && !ok) { if (s.whole === f.whole) s.whole = null; f.whole.done(false); }\n      for (const r of s.idle.splice(0)) r();\n      if (ok && f && f.n && !f.whole) this._spillTrimCheck(file, s);"]];
  const OWN_TIMER = [["          t = setTimeout(() => { if (sOk !== null) return;", "          if (false) setTimeout(() => { if (sOk !== null) return;"]];
  const MID_CUT = [["    const cut = spillCut(rd.buf, size - SPILL_KEEP);", "    const cut = size - SPILL_KEEP;"]];
  const NO_WALK = [["    for (const f of (this._spills ? [...this._spills.keys()] : [])) if (path.dirname(f) === dir) take(f);\n", '']];
  const [cx, cxr, cxt, fx, fxr, fq, fqr, tr, trx, oa, oax, ob, obx, ex, exr, mn, mnr, pn, pnr, rr, rrr, tn, tnr, lg, lgr, et, etr, rl, rlr, co, cor, nt, ntr, ro, ror] = await Promise.all([
    crossScene(JobManager, 'r9488-cross'), crossScene(copy2(NO_CHAIN, 'two rewrites of one history at once'), 'r9488-cross-red'), crossScene(copy2(OWN_TIMER, 'the answer waits the rewrite alone'), 'r9488-cross-timer-red', true),
    failScene(JobManager, 'r9488-fail'), failScene(copy2(ABANDON, 'a failed whole abandoned'), 'r9488-fail-red'),
    firstScene(JobManager, 'r9404-first'), firstScene(copy2(NO_WALK, 'the queued stores not walked'), 'r9404-first-red'),
    trimScene(JobManager, 'r9488-trim'), trimScene(copy2(MID_CUT, 'a cut wherever it falls'), 'r9488-trim-red'),
    orderScene(JobManager, 'r9488-order-a', 'trim'), orderScene(copy2(NO_CHAIN, 'trims and clears at once'), 'r9488-order-a-red', 'trim'),
    orderScene(JobManager, 'r9488-order-b', 'clear'), orderScene(copy2(NO_CHAIN, 'trims and clears at once'), 'r9488-order-b-red', 'clear'),
    exitScene(JobManager, 'r9488-exit'), exitScene(copy2(DOOR_CLEAR, 'a clear through the rewrite door'), 'r9488-exit-red'),
    mainScene(JobManager, 'r9667-main'), mainScene(copy2(TRIM_HOLDS, 'a refused trim stays the next write'), 'r9667-main-red'),
    pinScene(JobManager, 'r9667-pin'), pinScene(copy2(NO_PIN, 'the take counts no step'), 'r9667-pin-red'),
    rereadScene(JobManager, 'r9667-reread'), rereadScene(copy2(NO_REREAD, 'a refused read said, never read again'), 'r9667-reread-red'),
    tornScene(JobManager, 'r9667-torn'), tornScene(copy2(KEEP_TORN, 'the torn first line kept'), 'r9667-torn-red'),
    longScene(JobManager, 'r9667-long'), longScene(copy2(MID_CUT, 'a cut wherever it falls'), 'r9667-long-red'),
    exitTrimScene(JobManager, 'r9667-exit-trim'), exitTrimScene(copy2(NO_EXIT_DROP, 'the exit keeps its trim'), 'r9667-exit-trim-red'),
    relistScene(JobManager, 'r9788-relist'), relistScene(copy2(NO_RELIST, 'the folder never listed again'), 'r9788-relist-red'),
    coalesceScene(JobManager, 'r9788-one'), coalesceScene(copy2(PER_CLEAR, 'one reread a clear'), 'r9788-one-red'),
    noTrimScene(JobManager, 'r9788-notrim'), noTrimScene(copy2(LET_GO_ONLY, 'a trim let go, tried again'), 'r9788-notrim-red'),
    relistOneScene(JobManager, 'r9994-onelist'), relistOneScene(copy2(LIST_PER_CLEAR, 'one listing chain a clear'), 'r9994-onelist-red')]);   // engines side by side
  ok(cx.held.one === null && cx.held.two === null && cx.held.doorOne === false && cx.held.doorTwo === false && cx.one === true && cx.two === true && !words(cx.live) && cx.live.includes('kept words') && cx.live.includes('drained after the clears'),
    '(f) r9488 THE MUST — TWO CLEARS CROSSED ON ONE HISTORY, the first\'s whole held past both answers\' bound: each answers «not on disk» from ITS OWN call while the storage still holds the first whole (judged by order: both answers in before anything landed); neither is abandoned (both still owed then); the storage answers — both land in order, the later having read what the earlier left: NEITHER job\'s words stand, another\'s kept, a block drained after lands', { held: cx.held, door: cx.door, one: cx.one, two: cx.two, live: cx.live });
  ok(!(cxr.one === true && cxr.two === true && !words(cxr.live)), 'RED (two rewrites of one history at once): the second reads the text from before the first\'s write — one job\'s words stand, or a clear never settles (the law above bites)', { one: cxr.one, two: cxr.two, live: cxr.live });
  ok(cxt.held.doorTwo === null, 'RED (5) (the answer waiting for the rewrite alone): the second clear hears nothing while the storage holds the first — no answer inside its budget (the law above bites)', cxt.held);
  ok(fx.doorV === false && fx.during.settled === null && !fx.during.block && fx.during.secret && fx.settled === true && !fx.disk.includes('the secret') && /\[cleared[\s\S]*waiting block/.test(fx.disk) && fx.said,
    '(f) r9488 (4) NEVER ABANDONED, NEVER SILENT: a clear whose whole keeps failing answers «not on disk» at its bound and says «it goes on (its whole the history\'s next write, a refused read read again) until the storage answers»; its hold stays (the block behind it waits); the storage answers — the whole lands, then the block after it', { doorV: fx.doorV, during: fx.during, settled: fx.settled, said: fx.said });
  ok(fxr.disk.includes('the secret'), 'RED (a failed whole abandoned — the r9404 form): the cleared job\'s words stand on disk after the storage answers again (the law above bites)', { disk: fxr.disk });
  ok(fq.v === true && !!fq.append && !fq.append.includes('first block secret') && fq.append.includes(CLEARED), '(f) r9404: A FIRST BLOCK STILL QUEUED (no file yet) is the clear\'s too — its words gone before it lands', fq);
  ok(!!fqr.append && fqr.append.includes('first block secret'), 'RED (a clear that walks the folder alone): a first block still queued lands with the cleared job\'s words (the law above bites)', fqr);
  ok(tr.asked && tr.atLine && tr.whole && tr.newest && tr.bytes <= 262144 + 200, '(f) r9488 (B) THE TRIM: past 512 KB the newest 256 KB kept through the store\'s own rewrite door, cut at a LINE\'s first byte — every line of what is left a whole record, the newest block in it (the release\'s head-trim cut wherever 256 KB fell, inside a line)', tr);
  ok(trx.asked && (!trx.atLine || !trx.whole), 'RED (a cut wherever it falls — the release\'s): the trimmed file opens inside a record (the law above bites)', trx);
  ok(oa.settled === true && oa.cleared && oa.blocks && oa.bytes <= 262144 + 400 && !oa.stuck, '(f) r9488 (A) A TRIM OUT WHEN A CLEAR ARRIVES: the trim lands first, the clear reads the TRIMMED file — no cleared word stands, both blocks drained meanwhile are there, in order', oa);
  ok(!(oax.settled === true && oax.cleared && oax.blocks && oax.bytes <= 262144 + 400 && !oax.stuck), 'RED (trims and clears at once): the clear\'s whole takes the trim\'s place — the trim\'s step never settles (a later trim redoes its work), or a clear never lands (the law above bites)', oax);
  ok(ob.settled === true && ob.cleared && ob.blocks && ob.bytes <= 262144 + 400 && !ob.stuck, '(f) r9488 (A) A TRIM ASKED WHILE A CLEAR\'s WHOLE IS OUT waits for it and reads the CLEARED file — no cleared word stands, no block lost', ob);
  ok(!(obx.settled === true && obx.cleared && obx.blocks && obx.bytes <= 262144 + 400 && !obx.stuck), 'RED (trims and clears at once): the trim takes the clear\'s place — the clear never lands, its words stand (the law above bites)', obx);
  ok(ex.kind === 'whole' && !ex.disk.includes('exit secret') && ex.disk.includes('kept') && ex.disk.includes('queued at the exit'), '(f) r9488 (C) ACROSS THE HUB\'s EXIT: a clear\'s whole handed and not landed is written by the exit\'s own flush (a plain whole, the block queued behind it with it) — after the stop no cleared word stands', ex);
  ok(exr.disk.includes('exit secret'), 'RED (a clear through the rewrite door): the exit\'s flush runs no rewrite — the cleared words stand after the stop (the law above bites)', exr);
  ok(mn.asked && mn.settled === true && mn.two && mn.cleared && mn.big && mn.said === 1,
    '(f) 主开发 r9667 THE LAW — A TRIM NEVER HOLDS AN APPEND OR A CLEAR: the writer fallen back to the main thread refuses the trim\'s rewrite (EREWRITEMAIN) — the trim is LET GO, said once; the block drained after it lands and a clear lands (its words gone); the file stays past the bound, its trim tried again after another 256 KB', mn);
  ok(mnr.asked && !(mnr.settled === true && mnr.two), 'RED (the second follow\'s form — a refused trim stays the store\'s next write): the block behind it never lands, the clear never settles (the law above bites)', mnr);
  ok(pn.settled === true && pn.one && pn.two && pn.cleared, '(f) 主开发 r9667 (1) A CLEAR PINS THE STORE IT TAKES: the store\'s append landing and a drain in the gap between the clear\'s call and its folder listing\'s answer — the clear steps on the ONE store; both blocks on disk, the cleared words gone', pn);
  ok(!(pnr.settled === true && pnr.one && pnr.two && pnr.cleared), 'RED (the take counts no step — the second follow\'s): the store pruned at that landing and made again beside it; the clear\'s whole, read before the new block, written last — the new block never lands (the law above bites)', pnr);
  ok(rr.door === false && rr.reads >= 4 && rr.cleared && rr.kept && rr.said === 1, '(f) 主开发 r9667 (2) WHAT A PERSON IS TOLD IS TRUE: a clear whose read is refused (EIO) answers not on disk and says ONCE «… read again every 0.02 s until it answers (or clear the job again)» — and it IS read again: the storage answers, the cleared words leave the file, another job\'s kept', rr);
  ok(rrr.reads === 1 && !rrr.cleared, 'RED (said, never read again — the second follow\'s form): one read, the cleared words stand when the storage answers (the law above bites)', rrr);
  ok(tn.v === true && !tn.torn && tn.kept, '(f) r9667 (small): A FIRST LINE TORN by the release\'s own head-trim, holding a cleared job\'s words and naming no job — a clear\'s rewrite drops it; whole records kept', tn);
  ok(tnr.torn, 'RED (the torn first line kept): the cleared job\'s words stand after the clear (the law above bites)', tnr);
  ok(!lg.rw && lg.size === 262144 && lg.whole && lg.bytes > 524288 && lg.said === 1, '(f) r9667 (small): ONE LINE LONGER THAN THE KEPT HALF ends the history — never cut inside it: no rewrite, nothing lost (every line a whole record), said once; looked at again after another 256 KB (its size taken as 256 KB)', lg);
  ok(lgr.rw && !lgr.whole, 'RED (a cut wherever it falls): the trimmed file opens inside that line (the law above bites)', lgr);
  ok(et.asked && et.block && et.big, '(f) r9667 (lens three): A TRIM PENDING AT THE HUB\'s EXIT is dropped — the exit\'s one pass lands the block queued behind it; the file not trimmed (the next start\'s first landing asks it again)', et);
  ok(etr.asked && !etr.block, 'RED (the exit keeps its trim): that pass meets the rewrite, refused on the main thread — the block not written in it (the law above bites)', etr);
  ok(rl.door === false && rl.cleared && rl.kept && rl.said === 1 && rl.again === 1, '(f) 主开发 r9788 (1): A CLEAR WHOSE FOLDER LISTING IS REFUSED (EIO) answers not on disk and says once that the folder is listed again — and it IS: the file no store held is taken and cleared, another job\'s words kept', rl);
  ok(!rlr.cleared, 'RED (the third follow\'s form: the folder never listed again) — the cleared words stand when the storage answers (the law above bites)', rlr);
  ok(ro.pending.folders === 1 && ro.pending.clears === 3 && ro.listsAfter === 1 && ro.cleared && ro.kept && ro.said === 1, '(f) 主开发 r9994: ONE PENDING LISTING A FOLDER — three clears refused on one folder join ONE listing; when the folder answers it is listed ONCE and every clear takes its file, said once', ro);
  ok(ror.listsAfter >= 3, 'RED (one listing chain a clear — the fourth follow\'s form): the folder listed again once a clear (the law above bites)', ror);
  ok(co.pending.files === 1 && co.pending.ids === 'jb-0000000a,jb-0000000b,jb-0000000c' && co.readsAfter === 1 && co.cleared && co.kept && co.landedSaid === 1, '(f) 主开发 r9788 (2) (4): ONE PENDING REREAD A FILE — three clears refused on one file join ONE reread carrying all three ids; when the storage answers it reads ONCE and clears all three, said once', co);
  ok(cor.readsAfter >= 3, 'RED (one timer a clear — the third follow\'s form): three chains read the same file again when it answers (the law above bites)', cor);
  ok(nt.asked && nt.said === 1 && nt.readsAfter === 0 && !nt.again, '(f) 主开发 r9788 (3): A WRITER ON THE MAIN THREAD FOR GOOD — its first refused trim is said once and this process does NO trim: the next 300 KB reads nothing for one and hands no rewrite', nt);
  ok(ntr.again || ntr.readsAfter > 0, 'RED (the trim let go and tried again — the third follow\'s form): the whole file read again for a rewrite refused again (the law above bites)', ntr);
  ok(!/\bfs\./.test((JS.match(/\n {2}spillNotifs\(cid, items\) \{[\s\S]*?\n {2}\}\n/) || [''])[0]) && /_spillRead\(file\) \{ return fs\.promises\.readFile\(file\)/.test(JS) && !/readFileSync|statSync|writeFileSync/.test((JS.match(/\n {2}async _spillTrim\([\s\S]*?\n {2}\}\n/) || [''])[0]),
    '(f) r9488 (E) THE DRAIN\'s TURN TOUCHES NO FILE: spillNotifs calls no fs at all; the trim\'s read (its size, its cut) is fs.promises, off the loop');
  // (g) THE ANSWERS MIRROR: two answers land in the order given; the panel's record changes only at its line's landing (finding 7: never
  // a closed panel on disk whose child waits for ever); a second answer to the same panel is refused while the first is on its way
  const answerScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), j = deadJob(dir, `jb-r9287${tag}`, { state: 'awaiting-user' });
    j.stdinOpen = true; j.interaction = { pending: { version: 1, panel: { blocks: [] } } }; E.jobs.set(j.id, j);
    const af = path.join(path.dirname(j.runs[0].log), 'answers.jsonl');
    const r1 = E.answerPanel(j, { version: 1, button: 'ok', note: 'first' }), at1 = { pending: !!j.interaction.pending, answers: (j.interaction.answers || []).length };
    const r2 = E.answerPanel(j, { version: 1, button: 'ok', note: 'again' });
    const b = W.land(af), after = { pending: !!j.interaction.pending, answers: (j.interaction.answers || []).length };
    j.interaction.pending = { version: 2, panel: { blocks: [] } };
    E.answerPanel(j, { version: 2, button: 'ok', note: 'second' }); E.answerPanel(j, { version: 2, button: 'ok', note: 'third' });
    const b2 = W.land(af);
    stopEngine(E);
    return { r1, r2, at1, after, b, b2 };
  };
  const an = await answerScene(JobManager, 'a');
  ok(an.r1.ok && an.r1.landing && an.at1.pending && an.at1.answers === 0 && an.r2.code === 'answer-landing' && !!an.b && /"note":"first"/.test(an.b.append) && !an.after.pending && an.after.answers === 1,
    '(g) THE ANSWERS MIRROR, HANDED: the answer\'s line queued (jobs-answers.write); until it lands the panel shows nothing new (still open, no answer recorded) and a second answer to it is refused by name; at its landing the record changes (the panel closed, the answer kept) — finding 7\'s order', { r1: an.r1, r2: an.r2, at1: an.at1, after: an.after });
  const anx = await answerScene(copy("    if (p) p._answering = rec;\n    this._answersStore(af).queue(JSON.stringify(rec) + '\\n', take, ", "    take(); this._answersStore(af).queue(JSON.stringify(rec) + '\\n', null, ", 'the record before its line'), 'x');
  ok(!anx.at1.pending && anx.at1.answers === 1, 'RED (the record changed before its line lands): the panel is closed in the record while the job\'s line is still on its way — a kill then leaves a closed panel whose child waits for ever (the law above bites)', anx.at1);
  // r9404 (a): a reply that arrives while the job's own WITHDRAW lands is told the panel is closing (a second withdraw: its withdraw is
  // being saved); (d): an answer's landing closes ONLY the panel it answered — a new panel posted meanwhile stays open, its For-you item too
  const panelScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), j = deadJob(dir, `jb-r9404${tag}`, { state: 'awaiting-user' }), resolved = [];
    E.d.resolveJobAsk = (id) => resolved.push(id);
    j.stdinOpen = true; j.interaction = { pending: { version: 1, panel: { blocks: [] } } }; E.jobs.set(j.id, j);
    const af = path.join(path.dirname(j.runs[0].log), 'answers.jsonl');
    const w = E.withdrawAsk(j), r = E.answerPanel(j, { version: 1, button: 'ok' }), w2 = E.withdrawAsk(j);
    W.land(af);
    j.interaction.pending = { version: 2, panel: { blocks: [] } };
    const a2 = E.answerPanel(j, { version: 2, button: 'ok', note: 'two' });
    j.interaction.pending = { version: 3, panel: { blocks: [] } };   // the job posts a new panel while the answer's line is on its way
    W.land(af);
    const after = { pending: j.interaction.pending ? j.interaction.pending.version : null, answered: (j.interaction.answers || []).map((x) => x.version), resolved: resolved.length };
    const a3 = E.answerPanel(j, { version: 3, button: 'ok' }), w3 = E.withdrawAsk(j);   // a withdraw while a person's answer lands
    stopEngine(E);
    return { w, r, w2, a2, a3, w3, after };
  };
  const pw = await panelScene(JobManager, 'p');
  ok(pw.w.landing === true && pw.r.code === 'answer-landing' && pw.r.error === 'the job withdrew this panel — it closes when that is saved' && pw.w2.already === 'its withdraw is being saved — the panel closes when it lands' && pw.a3.landing === true && pw.w3.already === 'its answer is being saved — the panel closes when it lands',
    '(g) r9404 (a): WHAT A PERSON IS TOLD IS WHAT LANDS — a reply while the job\'s withdraw lands is told «the job withdrew this panel — it closes when that is saved» (never «its answer is being saved»), a second withdraw «its withdraw is being saved», a withdraw while a person\'s answer lands «its answer is being saved»', { r: pw.r, w2: pw.w2, w3: pw.w3 });
  ok(pw.a2.landing === true && pw.after.pending === 3 && pw.after.answered.includes(2) && pw.after.resolved === 1,
    '(g) r9404 (d): AN ANSWER\'s LANDING CLOSES ONLY ITS OWN PANEL — the answer to panel 2 is kept, the panel 3 the job posted meanwhile stays open and its For-you item is not resolved (only the withdrawn panel\'s was)', pw.after);
  const pwx = await panelScene(copy("p._answering.withdrawn ? 'the job withdrew this panel — it closes when that is saved' : ", '', 'the answer\'s words for a withdraw'), 'px');
  ok(pwx.r.error === 'its answer is being saved — the panel updates when it lands', 'RED (the unit\'s first words): a reply during the job\'s withdraw is told its answer is being saved (the law above bites)', pwx.r);
  const pdx = await panelScene(copy("const closed = job.interaction.pending === p;   // r9404 (d): the landing closes ONLY", "const closed = true;   // r9404 (d): the landing closes ONLY", 'the landing closes whatever panel is open'), 'pd');
  ok(pdx.after.pending === null, 'RED (the landing closes whatever panel is open — the unit\'s first form): the job\'s new panel is closed unanswered (the law above bites)', pdx.after);
  // r9404 (a should, cured): a line whose run folder is GONE (the job removed while it waited) is dropped and said, never retried
  // for the hub's life; the panel stays open (the answer was not taken)
  const goneScene = async (JM, tag) => {
    const { E, W, dir } = mk(JM), j = deadJob(dir, `jb-r9404${tag}`, { state: 'awaiting-user' }), from = logs.length;
    j.stdinOpen = true; j.interaction = { pending: { version: 1, panel: { blocks: [] } } }; E.jobs.set(j.id, j);
    const af = path.join(path.dirname(j.runs[0].log), 'answers.jsonl');
    const r1 = E.answerPanel(j, { version: 1, button: 'ok' }), st = W.st.get(af);
    if (st && st.onWritten) st.onWritten(false, Object.assign(new Error('ENOENT'), { code: 'ENOENT' }));
    const retry = st && st.produce ? st.produce() : 'none';   // the writer's retry: what it would write now
    const r2 = E.answerPanel(j, { version: 1, button: 'ok', note: 'again' });
    const said = logs.slice(from).some((l) => /1 answer line not written — the run's folder is gone \([^)]+\): its panel stays as it stood/.test(l));
    const row = E.events.some((e) => e.jobId === j.id && /its panel's answer was not written — its run's folder is gone; the panel is still open/.test(e.what || ''));   // r9488: the page told (its row)
    stopEngine(E);
    return { r1, r2, retry, said, row, open: !!j.interaction.pending };
  };
  const gn = await goneScene(JobManager, 'g');
  ok(gn.r1.landing === true && gn.retry === null && gn.said && gn.row && gn.open && gn.r2.landing === true, '(g) r9404 / r9488: A LINE WHOSE RUN FOLDER IS GONE is dropped and said — on the job\'s row too (the page told), the writer\'s retry finding nothing to write (never retried for the hub\'s life); the panel stays open and answers again', gn);
  const gnr = await goneScene(copy("this._touch(job, { what: 'its panel\\'s answer was not written — its run\\'s folder is gone; the panel is still open', verb: 'answers' }); ", '', 'the page not told'), 'gr');
  ok(gnr.said && !gnr.row, 'RED (the hub log alone — the unit\'s first form): the person who was told «landing» learns nothing on the page (the law above bites)', gnr);
  const gnx = await goneScene(copy("      else if (!ok && err && err.code === 'ENOENT') {", "      else if (false) {", 'a gone folder retried for ever'), 'gx');
  ok(gnx.r2.code === 'answer-landing' && !!gnx.retry && !!gnx.retry.append, 'RED (a gone folder retried for ever — the unit\'s first form): the panel stays «being saved» and its line is kept for a writer that cannot land it (the law above bites)', gnx);
  // (d) A STOP's INTENT BEFORE ITS SIGTERM: held ⇒ no signal; its landing ⇒ the signal; its bound ⇒ the signal all the same, said in the
  // run's log and in the Stop's reply. RED: a copy that signals at once
  const stopScene = async (JM, tag, how) => {
    const { E, W, dir } = mk(JM), j = deadJob(dir, `jb-r9287s${tag}`, {}), run = j.runs[0], sf = path.join(path.dirname(run.log), 'stop.json'), sent = [];
    E.jobs.set(j.id, j);
    E._readStamp = () => ({ pid: DEAD + 7, starttime: 5, bootId: BOOT }); E._verifyAlive = () => true; E._killGroup = (jb, sig, word, o = {}) => { sent.push(`group:${sig}`); if (o.onDone) o.onDone({ ok: true, leaderAlone: false, unjudged: 0 }); return true; };   // B-6eab: the act's words when it is done
    await E.pressReady(j);   // row B-1ec1 slice B (its gate at 3d3067921): the stop as its door makes it — the run's records answered first (the stopping record is never kept)
    const pressAt = Date.now();
    const t = E._termRun(j, run), early = sent.length, onDisk = fs.existsSync(sf), d = W.dur.find((x) => x.file === sf);
    E._armKillStep(j, run, null);   // as the Stop's road arms it after its _termRun
    const stepsEarly = (j._killSteps || new Set()).size, owedEarly = !!run._stepOwed;
    const r = { ok: true }; let replied = false; E.stopIntentAnswer(j, r, () => { replied = true; });
    const beforeReply = replied;
    // the timing unit's train item (r9287's intent gap): the stamp is judged by ORDER against the landing's own instant, never a gap
    // under 50 ms on the wall clock (a stall between the press and its _termRun made the red copy's gap longer, the red green)
    let landAt = null; if (how === 'land') { await sleep(60); landAt = Date.now(); }   // the landing waits: a loaded writer
    const bytes = how === 'land' ? W.land(sf) : (W.bound(sf), null);
    const stepsAfter = (j._killSteps || new Set()).size; for (const x of j._killSteps || []) clearTimeout(x);
    const said = how === 'bound' ? await until(() => { try { return /its stop's intent did not reach the disk in 2 s — the wrapper stops by its own walk/.test(fs.readFileSync(run.log, 'utf8')); } catch { return false; } }, FACT_MS, 5) : null;
    stopEngine(E);
    return { t, early, onDisk, bound: d && d.timeoutMs, sent, bytes, beforeReply, replied, intent: r.intent || null, said, atGap: bytes ? JSON.parse(bytes).at - pressAt : null, atLanding: bytes && landAt !== null ? JSON.parse(bytes).at >= landAt : null, stepsEarly, owedEarly, stepsAfter };
  };
  const sl = await stopScene(JobManager, 'l', 'land'), sb = await stopScene(JobManager, 'b', 'bound');
  ok(sl.t === true && sl.early === 0 && !sl.onDisk && sl.bound === 2000 && sl.sent.join() === 'group:SIGTERM' && typeof sl.bytes === 'string' && JSON.parse(sl.bytes).sig === 'SIGTERM' && !sl.beforeReply && sl.replied && !sl.intent,
    '(d) THE INTENT BEFORE ITS SIGNAL: stop.json handed (jobs-stop.write, a 2 s bound) — no SIGTERM while it is held, the SIGTERM at its landing; the Stop\'s reply waits for it and says nothing more', sl);
  ok(sb.early === 0 && sb.sent.join() === 'group:SIGTERM' && sb.replied && !!sb.intent && sb.intent.onDisk === false && sb.said === true,
    '(d) AT ITS BOUND THE SIGNAL GOES ALL THE SAME: a stop is never held on a disk — the run\'s log says «its stop\'s intent did not reach the disk in 2 s — the wrapper stops by its own walk», and so does the Stop\'s reply', sb);
  ok(sl.atLanding === true && sl.stepsEarly === 0 && sl.owedEarly && sl.stepsAfter === 1 && sb.stepsAfter === 1,
    '(d) THE STOP\'s CLOCK RUNS FROM ITS SIGNAL: the intent\'s own instant is its WRITE\'s (the wrapper counts the grace from it — a landing that waited never comes off the job\'s grace); the engine\'s kill step is armed at the signal, landed or at the bound (a second after the wrapper\'s grace, never inside it)', { atGap: sl.atGap, stepsEarly: sl.stepsEarly, owedEarly: sl.owedEarly, after: [sl.stepsAfter, sb.stepsAfter] });
  const sxa = await stopScene(copy("produce: () => JSON.stringify({ ...intent, at: now() })", "produce: () => JSON.stringify(intent)", 'the intent stamped at the press'), 'xa', 'land');
  ok(sxa.atLanding === false, 'RED (the intent stamped at the press): its instant is before its landing\'s — the press\'s — the landing\'s wait comes off the job\'s grace (the heavy twin\'s graceful job killed by force at its grace)', { atGap: sxa.atGap, atLanding: sxa.atLanding });
  const sxk = await stopScene(copy("    if (run && run._termPending) { run._stepOwed = { scope }; return null; }", '', 'the kill step armed at the press'), 'xk', 'land');
  ok(sxk.stepsEarly === 1, 'RED (the kill step armed at the press): it counts from before the signal — a landing past a second puts the engine\'s step inside the wrapper\'s grace', { stepsEarly: sxk.stepsEarly });
  const sx = await stopScene(copy("      this._stopIntent(job, run, ctl, intent, send);\n      return true;", "      this._stopIntent(job, run, ctl, intent, null);\n      return send();", 'the signal before its intent'), 'x', 'land');
  ok(sx.early === 1, 'RED (the SIGTERM sent at once, its intent still held): the wrapper hears a stop whose intent is not on disk (the law above bites)', sx);
  // r9404 (THE KILL LAW): THE SIGNAL IS BOUND TO ITS RUN — a run that ended while its intent waited, a restart's next run already stamped,
  // gets nothing from the old stop; said in the ended run's own log
  const nextRunScene = async (JM, tag, wait = true, how = 'land') => {   // how: 'land' (the intent lands after its run ended) or 'bound' (r13356 (2): its bound answers «not landed» then)
    const { E, W, dir } = mk(JM), j = deadJob(dir, `jb-r9404n${tag}`, {}), run = j.runs[0], sf = path.join(path.dirname(run.log), 'stop.json'), sent = [];
    E.jobs.set(j.id, j);
    E._readStamp = () => ({ pid: DEAD + 7, starttime: 5, bootId: BOOT }); E._verifyAlive = () => true; E._killGroup = (jb, sig, word, o = {}) => { sent.push(`group:${sig}`); if (o.onDone) o.onDone({ ok: true, leaderAlone: false, unjudged: 0 }); return true; };   // B-6eab: the act's words when it is done
    await E.pressReady(j);   // row B-1ec1 slice B (its gate at 3d3067921): the stop as its door makes it — the run's records answered first (the stopping record is never kept)
    E._termRun(j, run);
    const r = { ok: true }; E.stopIntentAnswer(j, r, () => { });   // the Stop's reply, waiting on the intent
    run.endedAt = Date.now();   // it ended by itself while its intent waited…
    j.runs.push({ startedAt: Date.now(), trigger: 'restart', log: path.join(path.dirname(run.log), 'next.log') });   // …and a restart's next run is stamped
    if (how === 'bound') W.bound(sf); else W.land(sf);
    const SAID = how === 'bound' ? /nothing (was )?signalled/ : /its run ended before its stop's intent landed — nothing signalled/;   // the bound's form: its last line, either words
    const said = wait ? await until(() => { try { return SAID.test(fs.readFileSync(run.log, 'utf8')); } catch { return false; } }, FACT_MS, 5) : null;
    let log = ''; try { log = fs.readFileSync(run.log, 'utf8'); } catch { }
    stopEngine(E);
    return { sent: sent.join(), said, intent: r.intent || null, log };
  };
  const nr = await nextRunScene(JobManager, 'a');
  const nrw = await nextRunScene(copy("    rec.noRun = w;   // 主开发 r9488: said in the Stop's reply too (intent.signalled: false), not only in the run's log\n", '', 'the reply not told'), 'w');
  ok(!!nr.intent && nr.intent.signalled === false && /its run ended before its stop's intent landed — nothing signalled/.test(nr.intent.words) && !nrw.intent, '(d) r9488: …AND THE STOP\'s REPLY SAYS SO (intent.signalled: false, «nothing signalled»), not only the run\'s log; RED (the run\'s log alone): the reply reads as a plain stop', { intent: nr.intent, red: nrw.intent });
  ok(nr.sent === '' && nr.said === true, '(d) r9404 THE SIGNAL IS BOUND TO ITS RUN: an intent that lands after its run ended (a restart\'s next run stamped meanwhile) signals NOTHING — said in the ended run\'s log «its run ended before its stop\'s intent landed — nothing signalled»', nr);
  const nrx = await nextRunScene(copy("      if (!this._runLive(job, run)) { say('its run had ended, nothing was signalled'); return this._stopNoRun(job, run, rec, runLog, !!cause); }\n", '', 'the signal not bound to its run'), 'x', false);
  // 主开发 r13356 (2): THE ROAD WHERE THE RUN HAD ENDED, its bound MISSED — the bound's words say the road taken: the run had ended and
  // nothing was signalled, ONCE (the run's log holds that one line and not the kill law's again; the reply carries it once, signalled false)
  const ENDED = "its stop's intent did not reach the disk in 2 s — its run had ended, nothing was signalled";
  const [nb, nbr] = await Promise.all([nextRunScene(JobManager, 'b', true, 'bound'), nextRunScene(copy("{ say('its run had ended, nothing was signalled'); return this._stopNoRun(job, run, rec, runLog, !!cause); }", '{ say(); return this._stopNoRun(job, run, rec, runLog); }', 'the base\'s words carried'), 'br', true, 'bound')]);
  ok(nb.sent === '' && nb.said === true && nb.log.split(ENDED).length === 2 && !/its run ended before its stop's intent landed/.test(nb.log) && !/stops by its own walk/.test(nb.log) && !!nb.intent && nb.intent.signalled === false && nb.intent.words === ENDED,
    '(d) r13356 (2): A STOP WHOSE RUN ENDED WHILE ITS INTENT WAITED, ITS BOUND MISSED — nothing signalled; the run\'s log says «' + ENDED + '» ONCE (the kill law\'s line not again), and the Stop\'s reply carries the same words once (signalled false)', { sent: nb.sent, said: nb.said, intent: nb.intent, log: nb.log.slice(-400) });
  ok(nbr.sent === '' && /— the wrapper stops by its own walk/.test(nbr.log) && /its run ended before its stop's intent landed — nothing signalled/.test(nbr.log),
    'RED (the base\'s words carried, a copy): on that road the bound\'s line says «the wrapper stops by its own walk» for a stop that signalled nothing, and the kill law\'s line says it again (the law above bites)', { sent: nbr.sent, log: nbr.log.slice(-400) });
  ok(nrx.sent === 'group:SIGTERM', 'RED (the signal read from the job\'s latest stamp — the unit\'s first form): the restart\'s new run gets the old stop\'s SIGTERM (the law above bites)', nrx);
  // r9404 (b): the stop's failure words say what happened — a write refused at once its cause, a write never handed its cause; the clock only
  // at the bound (the leg above); a later Stop's reply never carries an earlier stop's words
  const causeScene = async (JM, how) => {
    const { E, W, dir } = mk(JM), j = deadJob(dir, `jb-r9404c${how}`, {}), run = j.runs[0], sf = path.join(path.dirname(run.log), 'stop.json'), sent = [];
    E.jobs.set(j.id, j);
    E._readStamp = () => ({ pid: DEAD + 7, starttime: 5, bootId: BOOT }); E._verifyAlive = () => true; E._killGroup = (jb, sig, word, o = {}) => { sent.push(`group:${sig}`); if (o.onDone) o.onDone({ ok: true, leaderAlone: false, unjudged: 0 }); return true; };   // B-6eab: the act's words when it is done
    if (how === 'failed') W.whyNotDurable = (f) => (f === sf ? { why: 'failed', code: 'EFOLDER' } : null);
    if (how === 'thrown') { const d0 = W.dirty; W.dirty = (f, o) => { if (f === sf) throw new Error('the writer is gone'); return d0.call(W, f, o); }; }
    await E.pressReady(j);   // row B-1ec1 slice B (its gate at 3d3067921): the stop as its door makes it — the run's records answered first (the stopping record is never kept)
    E._termRun(j, run);
    const r = { ok: true }; let replied = false; E.stopIntentAnswer(j, r, () => { replied = true; });
    const rb = { ok: true }; E.stopIntentAnswer(j, rb, () => { });   // a SECOND reply waiting on the same stop (the page and the CLI together)
    if (how === 'failed') W.bound(sf);
    const sentAtStop = sent.join();
    E.stop(j, { force: true });   // a NEW press, after the first stop settled
    const r2 = { ok: true }; E.stopIntentAnswer(j, r2, () => { });
    stopEngine(E);
    return { sent: sentAtStop, words: r.intent ? r.intent.words : null, second: rb.intent ? rb.intent.words : null, replied, later: r2.intent || null };
  };
  const cf = await causeScene(JobManager, 'failed'), ct = await causeScene(JobManager, 'thrown');
  ok(cf.words === "its stop's intent could not be written (EFOLDER) — the wrapper stops by its own walk" && cf.second === cf.words && cf.sent === 'group:SIGTERM' && cf.replied && cf.later === null
    && ct.words === "its stop's intent could not be handed (the writer is gone) — the wrapper stops by its own walk" && ct.sent === 'group:SIGTERM' && ct.replied,
    '(d) r9404 (b): THE STOP\'s WORDS ARE TRUE — a write refused at once says its cause («could not be written (EFOLDER)»), an intent the writer never took says so («could not be handed (…)») and its signal goes at once; r9488: EVERY reply waiting on that stop carries them, and a NEW press\'s reply carries no earlier stop\'s words', { cf, ct });
  const [cfs, cfn] = await Promise.all([causeScene(copy("    rec.waiters.push(go);", "    if (rec.waiters.length) { cb(); return; } rec.waiters.push(go);", 'a second waiter muted'), 'failed'), causeScene(copy("    { const r0 = job.runs && job.runs[job.runs.length - 1]; if (r0 && r0._stopIntent && r0._stopIntent.landed !== null) delete r0._stopIntent; }", '', 'a new press keeps the old record'), 'failed')]);
  ok(cfs.second === null && cfn.later !== null, 'RED (told once — the follow\'s first form; and a new press that keeps the settled record): the second reply hears nothing, the new press\'s reply carries the old stop\'s words (the laws above bite)', { second: cfs.second, later: cfn.later });
  const cfx = await causeScene(copy("`its stop's intent ${handErr ? `could not be handed (${handErr})` : why && why.why === 'failed' ? `could not be written (${why.code || 'a write error'})` : `did not reach the disk in ${(this.d.stopIntentMs ?? STOP_INTENT_MS) / 1000} s`}`", "`its stop's intent did not reach the disk in ${(this.d.stopIntentMs ?? STOP_INTENT_MS) / 1000} s`", 'the clock whatever the cause'), 'failed');
  ok(cfx.words === "its stop's intent did not reach the disk in 2 s — the wrapper stops by its own walk", 'RED (the unit\'s first words): a write refused at once is said as a 2 s wait (the law above bites)', cfx);
  const ctx = await causeScene(copy("    if (handErr) { done(false); return rec; }", '', 'an intent never handed waits for a landing'), 'thrown');
  ok(ctx.words === null && ctx.sent === '', 'RED (an intent the writer never took waits for its landing — the unit\'s first form): nothing is said and no signal goes (the law above bites)', ctx);
  // r9404 (c): the doubt's door with a bound record not read names the stop door alone — never a command with an empty unit
  const doorOf = (JM) => { const { E, dir } = mk(JM), j = deadJob(dir, 'jb-r9404door', {}); E._runScope = () => ({ unread: true, why: 'EIO', unit: '', dir: '', cg: '' }); const g = E._ifGone(j, j.runs[0]); stopEngine(E); return g; };
  const dg = doorOf(JobManager), dgx = doorOf(copy("    return scope && scope.unit ? `systemctl", "    return scope ? `systemctl", 'the door with an empty unit'));
  ok(dg === 'vibespace-job stop jb-r9404door' && /systemctl --user kill --signal=KILL {2}\(or vibespace-job stop/.test(dgx), '(3) r9404 (c): the doubt\'s door with a bound record not read is «vibespace-job stop <id>» alone; RED (the unit\'s first form): «systemctl --user kill --signal=KILL  (or …)» with no unit', { dg, dgx });
  // r9404 (a should, cured): an end whose memory is not known (its sample torn or not read) leaves the park's count as it stood — never
  // counted, never reset; a known env-restart still resets it
  const countOf = (JM) => {
    const { E, dir } = mk(JM), seen = [];
    E._countEnd = (jb, cause) => { seen.push(`${jb.id}:${cause}`); return { count: 0, park: false }; };
    const a = deadJob(dir, 'jb-r9404u', {}), b = deadJob(dir, 'jb-r9404k', {}); E.jobs.set(a.id, a); E.jobs.set(b.id, b);
    E._bootNoExit(a, a.runs[0], { cause: 'env-restart', unknown: true, why: 'its memory sample could not be read (torn) — whether memory ended it is not known' });
    E._bootNoExit(b, b.runs[0], { cause: 'env-restart' });
    stopEngine(E);
    return seen.join();
  };
  const cn = countOf(JobManager), cnx = countOf(copy("    const mp = ends && !v.unknown ? this._countEnd(job, v.cause) : null;", "    const mp = ends ? this._countEnd(job, v.cause) : null;", 'an unknown end counted'));
  ok(cn === 'jb-r9404k:env-restart' && cnx === 'jb-r9404u:env-restart,jb-r9404k:env-restart', '(3) r9404: AN END WHOSE MEMORY IS NOT KNOWN leaves the park\'s count as it stood (a known env-restart still resets it); RED (the unit\'s first form): the unknown end reset the count', { cn, cnx });
  // r9404 (lens three, the routes and the wrapper's form pinned): both Stop doors answer through stopIntentAnswer; the wrapper writes
  // stopping.json by a synced rename (never a plain write again)
  const WIRE = fs.readFileSync(path.join(REPO, 'src/server/jobs-wiring.js'), 'utf8'), AROUTES = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  ok(WIRE.split("if (act === 'stop') return void jm.stopIntentAnswer(job, r, reply);").length === 2 && AROUTES.split("if (act === 'stop') return void a.jm.stopIntentAnswer(job, r, reply);").length === 2
    && WRAPPER_SRC.split("renameSynced(path.join(ctlDir, 'stopping.json.tmp'), path.join(ctlDir, 'stopping.json'), JSON.stringify({ at: Date.now(), by })").length === 2 && !/writeFileSync\(path\.join\(ctlDir, 'stopping\.json'\)/.test(WRAPPER_SRC),
  '(d)/(3) WIRING: the owner\'s and the agent\'s Stop doors answer through stopIntentAnswer (each once); the wrapper\'s stopping record is a synced rename, never a plain write');
  // (3) THE THREE READERS — a record that cannot be read (or is torn) is never taken for empty; an older wrapper's plain stopping.json
  // reads whole, a torn one as «not read»
  const readerScene = async (JM, tag) => {
    const { E, dir } = mk(JM), out = {};
    { const j = deadJob(dir, `jb-r9287b${tag}`, { scope: { unit: `jobs-r9287-${tag}.scope`, cgroup: `/x/jobs-r9287-${tag}.scope` } }), bf = path.join(path.dirname(j.runs[0].log), 'bound.json');
      E.jobs.set(j.id, j); fs.rmSync(bf); fs.mkdirSync(bf);   // EISDIR: its read FAILS
      out.reap = await E._reapOnce(j, j.runs[0]); out.reapSaid = journal(E, j, /its bound record could not be read \(EISDIR\) — its scope is not reaped yet/); }
    for (const [k, body] of [['torn', '{"at":17'], ['old', '{"at":17,"by":"its own stop"}']]) {
      const j = deadJob(dir, `jb-r9287t${tag}${k}`, {}), run = j.runs[0], ctl = path.dirname(run.log), sent = [];
      E.jobs.set(j.id, j); fs.writeFileSync(path.join(ctl, 'stopping.json'), body);   // an older wrapper writes it plainly — whole, or torn
      E._readStamp = () => ({ pid: DEAD + 9, starttime: 5, bootId: BOOT }); E._verifyAlive = () => true; E._killGroup = (jb, sig, word, o = {}) => { sent.push(`group:${sig}`); if (o.onDone) o.onDone({ ok: true, leaderAlone: false, unjudged: 0 }); return true; };   // B-6eab: the act's words when it is done
      await E.pressReady(j);   // row B-1ec1 slice B: the stop as its door makes it — its stopping record answered (whole, or torn: an ANSWERED failure)
      E._termRun(j, run);
      const b = E._writer().land(path.join(ctl, 'stop.json'));
      out[k] = { alone: !!(b && JSON.parse(b).alone), group: sent.length };
    }
    { const j = deadJob(dir, `jb-r9287p${tag}`, {}); E.jobs.set(j.id, j); fs.writeFileSync(path.join(path.dirname(j.runs[0].log), 'pressure.json'), '{"jobAnonMb":12'); out.pressure = E._bootEndOf(j, j.runs[0]); }
    stopEngine(E);
    return out;
  };
  const rd = await readerScene(JobManager, 'c');
  ok(rd.reap === false && rd.reapSaid && rd.torn.alone && rd.torn.group === 0 && rd.old.alone && rd.old.group === 0 && rd.pressure.cause === 'env-restart' && /whether memory ended it is not known/.test(rd.pressure.why || ''),
    '(3) NOT READ IS NEVER EMPTY: a bound record that cannot be read (EISDIR) — the reap answers «not done», said, never «nothing to reap»; a stopping record TORN (an older wrapper\'s plain write) — the wrapper signalled ALONE, as for one read whole; a pressure sample torn — «whether memory ended it is not known», never «not memory»', rd);
  const r1 = await readerScene(copy("    if (ba && (ba.state === 'unreadable' || ba.state === 'corrupt')) return { unread: true, why: ba.state === 'corrupt' ? 'torn' : (ba.code || 'unreadable'), unit: '', dir: '', cg: '' };\n", '', 'bound.json not read taken for no scope'), 'r1');
  ok(r1.reap === true, 'RED (a bound record not read taken for «no scope»): the reap answers «nothing to reap» (the law above bites)', r1.reap);
  const r2 = await readerScene(copy("alone = sjA.state === 'data' || sjUnread || hubInGroup;", "alone = sjA.state === 'data' || hubInGroup;", 'a torn stopping record taken for none'), 'r2');
  ok(r2.torn.group === 1 && !r2.torn.alone, 'RED (a torn stopping record taken for «not stopping by itself»): the whole group signalled — a second SIGTERM for what the wrapper is already stopping (the law above bites)', r2.torn);
  const r3 = await readerScene(copy("    if (pa && (pa.state === 'unreadable' || pa.state === 'corrupt')) return { cause: 'env-restart', unknown: true, why: `its memory sample could not be read (${pa.state === 'corrupt' || pa.code === 'torn bytes' ? 'torn' : REC_UNANSWERED.has(pa.code) ? recWaitWords(pa.code) : pa.code || 'unreadable'}) — whether memory ended it is not known` };", '', 'a torn sample taken for none'), 'r3');   // row B-1ec1 slice C: the anchor restated (the late judge's awaited sample, its code worded)
  ok(r3.pressure.cause === 'env-restart' && !/not known/.test(r3.pressure.why || ''), 'RED (a torn pressure sample taken for «no pressure»): the boot judges the end «not memory» on a file it could not read (the law above bites)', r3.pressure);
});

leg('§3 IN-PROCESS ⑳ B-2c5c — a scope that holds THIS hub (started by hand inside the job) is never killed whole', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-');
  // the hub (this process) and a member that is gone (past pid_max): the kill must leave the hub's processes and write no cgroup.kill
  const H = fakeScope(root, 'hub', { pids: [process.pid] }), X = fakeScope(root, 'hub-x', { pids: [process.pid, DEAD + 1] }), S = fakeScope(root, 'hub-s', { pids: [process.pid, DEAD + 1] });
  const E = engine(dir, { reapReadMs: NEVER, reapConfirmMs: 10, cgroupRoot: root, hubCgroup: H.cgroup }); legClock(E);
  const out = {}, r = await E._killScope({ unit: H.unit, dir: H.dir, cg: H.cgroup }, out), words = E._hubScopeWords(out);
  const E3 = engine(tmp('vs-jobs-mem-'), { reapReadMs: NEVER, reapConfirmMs: 10, cgroupRoot: root, hubCgroup: S.cgroup }); legClock(E3);
  const outS = {}, rs = await E3._killScope({ unit: S.unit, dir: S.dir, cg: S.cgroup }, outS);
  const below = await E._hubInScope({ unit: 'x.scope', dir: '', cg: H.cgroup.replace(/\/[^/]+$/, '') }), beside = await E._hubInScope({ unit: X.unit, dir: X.dir, cg: X.cgroup });
  // CONTROL: the hub's own cgroup is ANOTHER scope's (the check answering «not inside») — the whole scope's cgroup.kill is written
  const E2 = engine(tmp('vs-jobs-mem-'), { reapReadMs: NEVER, reapConfirmMs: 10, cgroupRoot: root, hubCgroup: '/fake.slice/elsewhere.scope' }); legClock(E2);
  const rx = await E2._killScope({ unit: X.unit, dir: X.dir, cg: X.cgroup });
  ok(r === 'hub' && H.procs().length === 1 && out.hub && out.hub.kept === 1 && out.hub.killed === 0 && out.hub.left === 0 && /never killed whole/.test(words) && /the hub and what it runs left alone/.test(words) && below && !beside
    && rs === 'refused' && S.procs().length === 2 && /survived the kill around the hub/.test(outS.code || ''),
    `a scope that holds this hub: NO cgroup.kill (its list kept), the hub's processes left alone, said («${words}»); a process that SURVIVES the kill around it is «refused» (retried), never «done» (the read's S3); a hub in a cgroup UNDER the scope counts as inside, one beside it does not`, { r, out, rs, outS, below, beside });
  ok(rx === 'killed' && X.procs().length === 0, 'CONTROL (the hub read as outside the scope): the scope\'s cgroup.kill is written — every process in it, the hub with it — RED', { rx });
  stopEngine(E); stopEngine(E2); stopEngine(E3);
});

leg('§3 IN-PROCESS ⑯ TWO OUTCOMES, TWO WORDS — a scope that is gone is not a kernel without cgroup.kill', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-');
  const K = fakeScope(root, 'kill'), G = fakeScope(root, 'gone'), N = fakeScope(root, 'nokill', { nokill: true }), V = fakeScope(root, 'vanish');
  const E = engine(dir, { reapReadMs: NEVER, reapConfirmMs: 10, cgroupRoot: root }); // round 11: every read answers (the outcome's words are the subject, never a bound)
  legClock(E);
  const sc = (s) => ({ unit: s.unit, dir: s.dir });
  fs.rmSync(G.dir, { recursive: true, force: true });
  const outs = [await E._killScope(sc(K)), await E._killScope(sc(G)), await E._killScope(sc(N))];
  ok(JSON.stringify(outs) === JSON.stringify(['killed', 'gone', 'nokill']), `_killScope: «killed» / «gone» (nothing there) / «nokill» (it holds processes, no cgroup.kill — a kernel before 5.14) — ${JSON.stringify(outs)} (ef0012b5: true / false / false)`, outs);
  // the reviewer's 1.85 s shape: the read lists the job, then it ends and its scope goes before the kill lands
  FAULTS.get(V.unit).vanish = true;
  const v = deadJob(dir, 'jb-vanish01', { scope: V, exit: { code: 0, signal: null, endedAt: Date.now() } }), n = deadJob(dir, 'jb-nokill01', { scope: N, exit: { code: 0, signal: null, endedAt: Date.now() } });
  E.jobs.set(v.id, v); E.jobs.set(n.id, n);
  await E._sweep();
  await reapsOf(E, [v.runs[0], n.runs[0]]);
  ok(!v.runs[0].forced && !E.events.some((e) => e.jobId === v.id && /cgroup\.kill/.test(e.what || '')), `a scope gone before its kill: nothing killed, nothing said (ef0012b5: «${'not killed: this kernel has no cgroup.kill'}» on a 7.0 kernel)`, v.runs[0].forced);
  ok(/^its wrapper was gone and its scope still held 1 process — not killed: this kernel has no cgroup\.kill — systemctl --user kill --signal=KILL jobs-memory-bound-fast-nokill-\d+\.scope$/.test(n.runs[0].forced || '') && N.procs().length === 1, 'a scope that holds a process on a kernel with no cgroup.kill: said so, with the line to run', n.runs[0].forced);
  stopEngine(E);
});

leg('§3 IN-PROCESS ⑰ A PASS WAITS ONE READ — the runs are judged first, the reaps go on beside them, the deferred ones retried AT ONCE (ef0012b5: in series — K hung scopes held a pass 2K s)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-');
  const hung = [1, 2, 3].map((i) => fakeScope(root, `hung${i}`));
  for (const s of hung) Object.assign(FAULTS.get(s.unit), { readHang: true, writeHang: true });
  const E = engine(dir, { reapReadMs: 6, reapConfirmMs: 10, cgroupRoot: root });
  const H = hung.map((s, i) => { const j = deadJob(dir, `jb-hung0${i + 1}`, { scope: s, exit: { code: 0, signal: null, endedAt: Date.now() } }); E.jobs.set(j.id, j); return j; });
  const B = deadJob(dir, 'jb-behind1', { exit: { code: 0, signal: null, endedAt: Date.now() } }); E.jobs.set(B.id, B); // behind them, no scope
  // what the engine's own bound saw: how many runs were judged when the first read gave up; how many reads a retry pass began
  // before its first one gave up (no clock — the order of events)
  const w = E._within.bind(E), sp = E._scopeProcs.bind(E), seen = [];
  let calls = 0;
  E._within = (p, ms) => w(p, ms).then((x) => { if (x === null) seen.push({ judged: [...H, B].filter((j) => j.runs[0].endedAt).length, calls }); return x; });
  E._scopeProcs = (s) => { calls++; return sp(s); };
  await E._sweep();
  // r6409 (B-3dbd, lane bl-tests-a): the scene's premise is a FACT — the three reaps deferred AND the first read's give-up seen. The
  // pass starts each reap beside it, unawaited; the release waited 500 ms for the deferral, read no answer of that wait and judged what
  // it found: an EMPTY scene ({}) read red once in the box zone at load 21.4 (run 67fc15c2a-20261130075807-both) — the legs run at once
  // and the background reaps had not given up yet. Waited on its fact under a generous bound; an expiry is a named harness line
  const formed = await until(() => E._reapLater.size === 3 && seen.length > 0, 20000, 5);
  if (!formed) { ok(false, `HARNESS: the scene did not form in 20 s (${E._reapLater.size} of 3 reaps deferred, ${seen.length} give-ups seen) — the suite's bound, not a verdict`); stopEngine(E); return; }
  const firstGiveUp = seen[0] || {};
  seen.length = 0; calls = 0;
  await E._sweep(); // the deferred reaps: retried
  const retryGiveUp = seen[0] || {};
  ok(firstGiveUp.judged === 4 && B.runs[0].endedAt, `judged FIRST: all ${firstGiveUp.judged} runs (the job behind three hung scopes too) were judged before the first read gave up (ef0012b5: ${'0'} — each scope's read awaited in turn)`, firstGiveUp);
  ok(retryGiveUp.calls === 3, `the deferred reaps are retried at once: ${retryGiveUp.calls} reads begun before the first gave up (ef0012b5: 1 — in series)`, retryGiveUp);
  stopEngine(E);
  // r6409 PLACED AT WILL (never by load): the same scene with each background reap HELD behind a gate the leg opens once the release's form
  // has read (r10266: never a timer racing its 500 ms). Its RED CONTROL is the release's form (a 500 ms wait for the deferral, its answer unread): it judges an
  // empty scene; the fact wait sees the same scene form, every run judged first
  {
    const dir2 = tmp('vs-jobs-mem-'), root2 = tmp('vs-jobs-mem-cg-');
    const held = [1, 2, 3].map((i) => fakeScope(root2, `held${i}`));
    for (const s of held) Object.assign(FAULTS.get(s.unit), { readHang: true, writeHang: true });
    const E2 = engine(dir2, { reapReadMs: 6, reapConfirmMs: 10, cgroupRoot: root2 });
    const H2 = held.map((s, i) => { const j = deadJob(dir2, `jb-held0${i + 1}`, { scope: s, exit: { code: 0, signal: null, endedAt: Date.now() } }); E2.jobs.set(j.id, j); return j; });
    const B2 = deadJob(dir2, 'jb-behind2', { exit: { code: 0, signal: null, endedAt: Date.now() } }); E2.jobs.set(B2.id, B2);
    const w2 = E2._within.bind(E2), seen2 = [];
    E2._within = (p, ms) => w2(p, ms).then((x) => { if (x === null) seen2.push({ judged: [...H2, B2].filter((j) => j.runs[0].endedAt).length }); return x; });
    let open = null; const gate = new Promise((r) => { open = r; }); const ro = E2._reapOnce.bind(E2);
    E2._reapOnce = (job, run) => gate.then(() => ro(job, run));
    await E2._sweep();
    const oldWait = await until(() => E2._reapLater.size === 3, 500, 5), oldScene = seen2[0] || {};   // the release's form
    open();   // r10266: the reaps let go by the leg, after the release's form read — never by a timer
    const formed2 = await until(() => E2._reapLater.size === 3 && seen2.length > 0, FACT_MS, 5);
    ok(oldWait === false && oldScene.judged === undefined && formed2 && seen2[0].judged === 4, `RED CONTROL (the release's form: a 500 ms wait for the deferral, its answer unread): with the reaps held past its 500 ms (opened by the leg once it read) it judges an EMPTY scene (${JSON.stringify(oldScene)}); the fact wait sees the scene form, all ${seen2[0] ? seen2[0].judged : '?'} runs judged first`, { oldWait, oldScene, formed2, seen: seen2.slice(0, 2) });
    stopEngine(E2);
  }
});

leg('§3 IN-PROCESS ⑱ THE EXIT RECORD\'S OWN WORDS WIN — an out-of-memory end it names, the owner\'s stop pressed after it, is still counted (ef0012b5: erased — interrupted)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), E = engine(dir);
  const mem = { by: 'rlimit-data', mb: 256, askedMb: 256, confirmed: true, cause: 'oom-bound', how: 'an allocation past RLIMIT_DATA was refused (its last words: «Array buffer allocation failed»)' };
  const late = deadJob(dir, 'jb-latestp1', { kind: 'service', desiredUp: false, exit: { code: 1, signal: null, endedAt: Date.now(), memory: mem } });
  const real = deadJob(dir, 'jb-realstp1', { kind: 'service', desiredUp: false, exit: { code: null, signal: 'SIGTERM', stop: 'SIGTERM', endedAt: Date.now(), memory: mem } });
  for (const j of [late, real]) { j._stopRequested = true; E.jobs.set(j.id, j); }
  await E._sweep();
  ok(late.runs[0].cause === 'oom-bound' && (late.supervise || {}).oomEnds === 1, `a stop pressed after exit.json was written (no \`stop\` in it): the OOM it names stands — ${late.runs[0].cause}, oomEnds ${(late.supervise || {}).oomEnds} (ef0012b5: interrupted, the count reset)`, { cause: late.runs[0].cause, sup: late.supervise });
  ok(real.runs[0].cause === 'interrupted' && !(real.supervise || {}).oomEnds, 'a stop the wrapper heard (`stop` in its exit record) stays a stop', { cause: real.runs[0].cause, sup: real.supervise });
  stopEngine(E);
});

leg('§3 IN-PROCESS ⑲ A KILL TIMER BELONGS TO ITS RUN — a stop\'s kill step never reaches the run started after it (ef0012b5: SIGKILLed it, «stopped by force: it did not end on SIGTERM»)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), E = engine(dir);
  const job = deadJob(dir, 'jb-timer001', { kind: 'service' }); E.jobs.set(job.id, job);
  const kills = [];
  E._killGroup = (j, sig, word, o = {}) => { kills.push(sig); if (o.onDone) o.onDone({ ok: true, leaderAlone: false, unjudged: 0 }); return true; }; // its group answers (no process: the signal recorded); B-6eab: the act's words when it is done
  E._killStepMs = () => 10; // the grace's seam (10 s, a second more on every rung)
  // the timing unit (主开发 r12974): judged when the kill step HAS FIRED — its timer leaves the run's set (_armKillStep) — never after
  // a fixed 30 ms (a stall could judge before the step ran: a green that read nothing)
  const stepFired = (j) => !!j._killSteps && j._killSteps.size === 0;
  await E.pressReady(job);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it — the run's records answered first
  E.stop(job);
  const armed = !!job._killSteps && job._killSteps.size === 1;
  const run1 = job.runs[0];
  run1.endedAt = Date.now(); run1.cause = 'interrupted'; // it ended on its SIGTERM, judged — and the owner starts it again at once
  const run2 = { startedAt: Date.now() + 1, trigger: 'manual' }; job.runs.push(run2); job.state = 'up';
  const fired = await until(() => stepFired(job), FACT_MS, 5);
  ok(armed && fired && JSON.stringify(kills) === JSON.stringify(['SIGTERM']) && !job._forced, `the first stop's kill step, past its grace, fired and reached nothing — signals ${JSON.stringify(kills)}, no words on the new run (ef0012b5: SIGKILL to the new run's group, «stopped by force» on a run nobody stopped)`, { armed, fired, kills, forced: job._forced });
  stopEngine(E);
  {   // RED (the timing unit): the step's run guard cut (ef0012b5's form) and its step longer than the old window — at 30 ms the old
      // form read only the SIGTERM (a green that judged before the step ran); at the step's firing the SIGKILL to the new run is there
    const G = 'if (this._runLive(job, run)) this._escalate(job, scope, this._graceWords(), run); }, this._killStepMs(scope));';
    const JMg = mutantCopies('t19-guard', REPO).load('src/jobs.js', anchored(fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8'), G, 'this._escalate(job, scope, this._graceWords()); }, this._killStepMs(scope));   /* RED: the step reaches whatever runs now (its run guard and its run cut: ef0012b5) */', 'the timing unit: the kill step without its run guard')).JobManager;
    const dirG = tmp('vs-jobs-mem-'), EG = engine(dirG, {}, () => { }, JMg), jg = deadJob(dirG, 'jb-timer002', { kind: 'service' }); EG.jobs.set(jg.id, jg);
    const kg = []; EG._killGroup = (j, sig, word, o = {}) => { kg.push(sig); if (o.onDone) o.onDone({ ok: true, leaderAlone: false, unjudged: 0 }); return true; }; EG._killStepMs = () => 60;   // the union's signature (a153a2a8c): its act's words when it is done — the force's words are said there (B-6eab)
    await EG.pressReady(jg);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it — the run's records answered first
    EG.stop(jg);
    // 主开发 r13848 (the same class as ㉛'s red): the old form's read formed by ORDER — the step's escalation HELD by the leg (the step
    // reaches it through _escalate; the SIGTERM goes by _killGroup) and the SIGTERM awaited as a fact — never a 30 ms window that
    // starts after stop()'s synchronous work, against a 60 ms step armed inside it
    const heldG = gate(), escG = EG._escalate.bind(EG); EG._escalate = (...a) => heldG.p.then(() => escG(...a));
    Object.assign(jg.runs[0], { endedAt: Date.now(), cause: 'interrupted' }); jg.runs.push({ startedAt: Date.now() + 1, trigger: 'manual' }); jg.state = 'up';
    await EG.pressReady(jg);   // row B-1ec1 slice A (主开发 r14247): the new run's records answered (its pass reads a live run's) — the held escalation's door meets an answer, never «not read»
    await until(() => kg.includes('SIGTERM'), FACT_MS, 5); const atOld = [...kg];   // the old form's read: the SIGTERM there, the step not yet escalated
    heldG.open();
    const firedG = await until(() => stepFired(jg) && kg.slice(1).some((s) => /KILL/.test(s)), FACT_MS, 5);
    ok(JSON.stringify(atOld) === JSON.stringify(['SIGTERM']) && firedG && kg.length > 1 && kg.slice(1).some((s) => /KILL/.test(s)) && !!jg._forced, `RED (the step's run guard cut, its step 60 ms, its escalation held by the leg): the old form's read, before the step ran, read ${JSON.stringify(atOld)} — a green; at the step's firing ${JSON.stringify(kg)} (the law bites)`, { atOld, kg });
    stopEngine(EG);
  }
});

// ── ROUND 7 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
leg('§3 IN-PROCESS ㉚ THE LADDER IS DRIVEN EVERY TICK — a timed-out task whose wrapper is wedged after its scope\'s kill: SIGTERM, the scope, then its wrapper with its group; the run ends «timeout» (336761e5: the step armed once — [SIGTERM, scope], «up» for ever)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-'), S = fakeScope(root, 'ladder');
  // round 11: THE LEG ADVANCES THE RUN'S CLOCK — the ladder's two bounds (its kill step, its wedge step) lie out of real time's
  // reach (a minute each) and the leg moves the run's instants (its SIGTERM's, its scope kill's) a step back: a step passes only
  // when the leg says (a 25 ms wedge step with ticks «inside» it: the box outran it under one core at 25 % — 3 of 8 red)
  const STEP = 60000, WEDGE = 60000;
  const E = engine(dir, { cgroupRoot: root, wedgeMs: WEDGE, killRecordMs: 0 }); // WEDGE_MS 3 s; its kill in the pass's own turn (B-dc30: else it waits for its record's landing — test-job-kill-restart)
  const job = deadJob(dir, 'jb-ladder01', { scope: S, extra: { timeoutMs: 1000 } }); E.jobs.set(job.id, job); // started 60 s ago: past its time limit
  const kills = [];
  let wedged = true; // its wrapper: alive and wedged (it never writes its end) until its group is killed
  E._verifyAlive = (st) => !!st && wedged;
  E._killGroup = (j, sig, word, o = {}) => { kills.push(`group:${sig}`); if (sig === 'SIGKILL') wedged = false; if (o.onDone) o.onDone({ ok: true, leaderAlone: false, unjudged: 0 }); return true; };   // B-6eab: the act's words when it is done
  let scopeKill = null;
  const ks = E._killScope.bind(E); E._killScope = (s, o) => { kills.push('scope'); return (scopeKill = ks(s, o)); };
  E._killStepMs = () => STEP; // the grace's seam (10 s, a second more on every rung)
  const advance = (ms) => { if (job._termAt) job._termAt -= ms; if (job._scopeKilled) job._scopeKilled.at -= ms; }; // the run's clock, moved on
  await E._sweep();                          // its time limit: SIGTERM, once
  await E._writer().whenDurable([path.join(path.dirname(job.runs[0].log), 'stop.json')]);   // 主开发 r9287 (d): that SIGTERM rides its intent's landing
  advance(STEP); await E._sweep();           // a step later: its scope
  await scopeKill;                           // its kill written (the fake kernel empties the scope)
  await E._sweep(); await E._sweep();        // inside the wedge step: nothing more
  const before = [...kills];
  advance(WEDGE); await E._sweep();          // its wrapper still there a wedge step on: with its group
  await E._sweep();                          // its wrapper gone: the run judged
  const run = job.runs[0];
  ok(before[0] === 'group:SIGTERM' && kills.filter((k) => k === 'group:SIGTERM').length === 1, `rung 1: its SIGTERM, once — ${JSON.stringify(kills)}`, kills);
  ok(JSON.stringify(before) === JSON.stringify(['group:SIGTERM', 'scope']) && !S.procs().length, `rung 2: its scope killed ONCE, a kill step after the SIGTERM — ticks inside the wedge step write nothing more (${JSON.stringify(before)})`, before);
  ok(kills[kills.length - 1] === 'group:SIGKILL' && run.cause === 'timeout' && job.state === 'failed' && /stopped by force: it did not end on SIGTERM in 10 s — its scope was killed, then its wrapper \(still there 60 s later\) with its process group/.test(run.forced || ''),
    `rung 3: a wrapper still there a wedge step later is killed with its group, every tick until it is gone — the run ends «${run.cause}», «${run.forced}» (336761e5: [group:SIGTERM, scope] and «up» for ever)`, { kills, cause: run.cause, state: job.state, forced: run.forced });
  stopEngine(E);
});

leg('§3 IN-PROCESS ㉛ A REAP ONLY FOR A WRAPPER PROVEN GONE — its pid.json unreadable at a boot whose read of the scope hangs: nothing killed, said; once read alive, nothing reaped and no run beside it (336761e5: the live service\'s scope killed blind)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-'), S = fakeScope(root, 'unproven');
  Object.assign(FAULTS.get(S.unit), { readHang: true }); // a busy threadpool: its read never answers
  const job = deadJob(dir, 'jb-unprov01', { kind: 'service', scope: S });
  const ctl = path.dirname(job.runs[0].log), pj = path.join(ctl, 'pid.json');
  fs.renameSync(pj, pj + '.away'); // the stamp unreadable at the boot (no /proc proof either way)
  fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify([job]));
  const killed = [];
  // B-99e2 (the adversarial read): the two lines come only from the boot replay's grace loop, which ran 400 ms from init — a stall
  // of that size before the leg's pid.json write ended the replay as a doubt. A grace no stall reaches (8 s, the wait's own guard)
  const E = engine(dir, { reapReadMs: 5, reapConfirmMs: 10, cgroupRoot: root, memorySample: { stopMs: 8000 } }, (E0) => { const ks = E0._killScope.bind(E0); E0._killScope = (s, o) => { killed.push(s.unit); return ks(s, o); }; E0._killGroup = () => false; });
  const j = E.jobs.get(job.id);
  await until(() => E.events.some((e) => e.jobId === j.id && /^cannot prove its wrapper is gone \(pid\.json unreadable\)/.test(e.what || '')), FACT_MS, 5);   // r10266: the boot's own words awaited — never 20 ms
  const W = /^cannot prove its wrapper is gone \(pid\.json unreadable\) — its scope is not reaped; if it is gone: systemctl --user kill --signal=KILL jobs-memory-bound-fast-unproven-\d+\.scope$/;
  ok(!killed.length && S.procs().length === 1 && E.events.filter((e) => e.jobId === j.id && W.test(e.what || '')).length === 1, `the boot proves nothing — its scope keeps its process, no kill written, said once: «${(E.events.find((e) => e.jobId === j.id && /cannot prove/.test(e.what || '')) || {}).what || 'nothing'}» (336761e5: «its wrapper was gone and its scope did not answer a read» — killed)`, { killed, procs: S.procs() });
  const me = { ...JSON.parse(fs.readFileSync(pj + '.away', 'utf8')), pid: process.pid, starttime: Number(fs.readFileSync('/proc/self/stat', 'utf8').split(') ')[1].split(' ')[19]) };
  fs.writeFileSync(pj, JSON.stringify(me)); // read again: its wrapper RUNS (a live identity)
  // B-99e2: wait on the two journal lines themselves, never a 300 ms window (the .393 prep mirror read neither at load 7 —
  // nothing killed, nothing spawned): the engine reads the stamp again on its own reap pace; the guard only ends a wait that never comes
  await until(() => journal(E, j, /its wrapper is running after all/) && journal(E, j, /not started beside it/), FACT_MS, 5);
  ok(!killed.length && S.procs().length === 1 && !E.spawned.length && journal(E, j, /its wrapper is running after all \(its pid\.json read again\) — nothing reaped/) && journal(E, j, /^its last run's wrapper still runs \(pid \d+\) — not started beside it \(boot\)/),
    'read alive: nothing reaped and its replay never starts a run beside it — both said', { killed, spawned: E.spawned });
  stopEngine(E);
  {   // RED (the timing unit): the same boot with its scope's read HELD by the leg — the old form read at 20 ms, before the boot
      // answered (no line: its positive red); the line's own wait reads it said once. 主开发 r13848 (the candidate of 2.369.448, Node 22,
      // fast 1/2): this red was a 50 ms bound against a 20 ms window that starts only after the engine's synchronous construction —
      // where that construction cost more than 30 ms the bound fired first and the control could not form. Now an ORDER the leg holds:
      // the read answers only when the leg opens its gate, and the bound (FACT_MS) never ends before it
    const dir2 = tmp('vs-jobs-mem-'), root2 = tmp('vs-jobs-mem-cg-'), S2 = fakeScope(root2, 'unproven'), rd2 = gate();
    Object.assign(FAULTS.get(S2.unit), { readGate: rd2.p });
    const job2 = deadJob(dir2, 'jb-unprov02', { kind: 'service', scope: S2 }), pj2 = path.join(path.dirname(job2.runs[0].log), 'pid.json');
    fs.renameSync(pj2, pj2 + '.away'); fs.writeFileSync(path.join(dir2, 'jobs.json'), JSON.stringify([job2]));
    const E2 = engine(dir2, { reapReadMs: FACT_MS, reapConfirmMs: 10, cgroupRoot: root2, memorySample: { stopMs: 8000 } }, (E0) => { E0._killGroup = () => false; });
    const W2 = /^cannot prove its wrapper is gone \(pid\.json unreadable\) — its scope is not reaped/, n2 = () => E2.events.filter((e) => e.jobId === job2.id && W2.test(e.what || '')).length;
    await sleep(20); const atOld = n2();   // the old form, read where it read: the read still held, so by ORDER the boot has not answered
    rd2.open();   // the boot's read answers (its process listed): the boot says its line
    await until(() => n2() > 0, FACT_MS, 5);
    ok(atOld === 0 && n2() === 1, `RED (the boot's scope read held by the leg): the old 20 ms window read the line ${atOld} time(s) — the boot had not answered; its own wait reads it ${n2()} time(s)`, { atOld, now: n2() });
    stopEngine(E2);
  }
});

leg('§3 IN-PROCESS ㉜ ONE DEADLINE PER REAP — a retry pass over hung reads and kill writes waits ONE budget per reap: the kill still in flight is inspected, never awaited again (no clock: the waits counted; 336761e5: two in series — 4 s a pass at the 2 s bound)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-');
  const hung = [1, 2, 3].map((i) => fakeScope(root, `deadline${i}`));
  for (const s of hung) Object.assign(FAULTS.get(s.unit), { readHang: true, writeHang: true });
  const E = engine(dir, { reapReadMs: 8, reapConfirmMs: 10, cgroupRoot: root });
  for (const [i, s] of hung.entries()) { const j = deadJob(dir, `jb-deadln${i + 1}`, { scope: s, exit: { code: 0, signal: null, endedAt: Date.now() } }); E.jobs.set(j.id, j); }
  // row B-1ec1 slice B (its gate at 0d763ca16, placed by a probe never lined: ccd573c3c): THE KILLS STAY IN FLIGHT BY CONSTRUCTION — each kill
  // of pass 1 is HELD by the leg until the retry pass has been counted (a kill whose own listing read hangs resolves «unread» on that read's
  // bound, 8 ms here: the probe read it 3 ms after the leg's count, so a slower moment made the count short — a clock, not an order); the
  // scene the law speaks of is formed: the kills still in flight when the retry pass meets them
  let openKills = null; const killsHeld = new Promise((r) => { openKills = r; }), ks = E._killScope.bind(E);
  E._killScope = (...a) => killsHeld.then(() => ks(...a));
  await E._sweep();
  const reached = await until(() => E._reapLater.size === 3, FACT_MS, 5); // pass 1's reaps: each read past its bound, each kill in flight (held)
  // 主开发 r14360 / r14365 (the L2 unit): JUDGED BY AN ORDER, NOT EIGHT MILLISECONDS — pass 1's attempts all SETTLED before the retry pass is
  // read (at load 20 a straggler of pass 1 was read as the retry's fourth wait: «8, 8, 8, then 1 ms answered»); the retry pass is then
  // counted by WHAT it waits on: ONE read wait per hung scope (by its scope), and the kill still in flight NEVER handed to a wait
  const runs = [...E._reapLater.keys()];
  for (const run of runs) { const p = E._reaping && E._reaping.get(run); if (p) await p; }
  const killPs = new Set(runs.map((r) => r._reap && r._reap.kill && r._reap.kill.p).filter(Boolean));
  const w = E._within.bind(E), sp = E._scopeProcs.bind(E), reads = new Map(), killWaits = [];
  E._within = (p, ms) => { if (killPs.has(p)) killWaits.push(ms); return w(p, ms); };
  E._scopeProcs = (scope, ms) => { const rec = { ms, gaveUp: false }; (reads.get(scope.dir) || reads.set(scope.dir, []).get(scope.dir)).push(rec); return sp(scope, ms).then((x) => { if (x === null) rec.gaveUp = true; return x; }); };
  await E._sweep(); // the retry pass
  const per = [...reads.values()], most = Math.max(...per.flat().map((x) => x.ms));
  openKills();   // the retry pass counted: the held kills go on
  ok(reached && killPs.size === 3 && reads.size === 3 && per.every((a) => a.length === 1 && a[0].gaveUp) && killWaits.length === 0 && most <= 8, `the retry pass: ONE bounded read wait for each of the 3 hung scopes, each within its ONE budget (≤ ${most} ms of 8), and the 3 kills still in flight inspected, never handed to a wait (336761e5: the kill awaited again — two bounds a pass)`, { reached, reaps: runs.length, killsInFlight: killPs.size, reads: Object.fromEntries([...reads].map(([d, a], i) => [`scope ${i + 1}`, a])), killWaits });
  stopEngine(E);
});

leg('§3 IN-PROCESS ㉝ THREE CAUSES, THREE WORDS — a dropped reap says why: no read answered, its kill refused (the errno), processes that survived its kill (the count) (336761e5: «did not answer» for all three)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-');
  const R = fakeScope(root, 'refused', { nokill: true }), V = fakeScope(root, 'survived', { pids: [DEAD + 1, DEAD + 2] });
  fs.mkdirSync(path.join(R.dir, 'cgroup.kill')); // a write to it is REFUSED (EISDIR) — its reads answer every time
  FAULTS.get(V.unit).survive = true;               // its kill lands, its processes stay (a D-state process survives cgroup.kill)
  const E = engine(dir, { reapReadMs: NEVER, reapConfirmMs: 20, reapTries: 2, cgroupRoot: root }); // round 11: every read answers (a 40 ms real bound missed under one core at 25 %: «did not answer» for the refused kill, nothing said for the survivors)
  legClock(E);
  const r = deadJob(dir, 'jb-refused1', { scope: R, exit: { code: 0, signal: null, endedAt: Date.now() } }), v = deadJob(dir, 'jb-survive1', { scope: V, exit: { code: 0, signal: null, endedAt: Date.now() } });
  E.jobs.set(r.id, r); E.jobs.set(v.id, v);
  for (let i = 0; i < 4; i++) { await E._sweep(); await reapsOf(E, [r.runs[0], v.runs[0]]); }
  const said = (j) => (E.events.filter((e) => e.jobId === j.id && /not reaped/.test(e.what || '')).map((e) => e.what));
  ok(said(r).length === 1 && /^its wrapper was gone and its scope still held 1 process — its kill was refused \(EISDIR\) in 2 tries — not reaped: systemctl --user kill --signal=KILL jobs-memory-bound-fast-refused-\d+\.scope$/.test(said(r)[0]), `a refused kill: «${said(r)[0]}»`, said(r));
  ok(said(v).length === 1 && /^its wrapper was gone and 2 processes survived its kill in 2 tries — not reaped: /.test(said(v)[0]) && V.procs().length === 2, `processes that survived its kill: «${said(v)[0]}» (the unanswered read: ⑮ — «did not answer a read in 3 tries»)`, said(v));
  stopEngine(E);
});

leg('§3 IN-PROCESS ㉞ NOTHING STOPPED IS NEVER «STOPPED AT» — what a service kept had already ended on its own: said so, no `cleared`; the scan\'s bound and what it could not read are said (336761e5: «stopped at HH:MM», nothing signalled)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), E = engine(dir, { memorySample: { stopMs: 5 } });
  const j = deadJob(dir, 'jb-alreadyg', { kind: 'service', state: 'down', exit: null });
  j.runs[0].endedAt = Date.now() - 1000; j.runs[0].cause = 'ok';
  j.runs[0].left = { n: 1, kept: true, pids: [[DEAD, 12345]], boot: BOOT }; // its daemon exited on its own since its run's end
  E.jobs.set(j.id, j);
  MEMBERS.set(j.id, () => Object.assign([], { scan: { scanned: 3100, total: 3100, unreadable: 2, others: 2, cut: false } })); // round 8: a FINISHED scan (a cut one: ㊳)
  try { E.stop(j); await until(() => j.runs[0].left.gone || j.runs[0].left.cleared, FACT_MS, 5); } finally { MEMBERS.delete(j.id); }
  const l = j.runs[0].left, snap = E.snapshot(j), card = LF('runLeftWords')({ left: snap.run.left }, (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v || {})[k]));
  ok(!l.cleared && l.gone > 0 && /^it left 1 process running — it had already ended by \d\d:\d\d$/.test(snap.run.endWords || '') && /^left 1 running — had already ended by \d\d:\d\d$/.test(card) && !E.events.some((e) => e.jobId === j.id && /^stopped what/.test(e.what || '')),
    `nothing was running: «${snap.run.endWords}» / card «${card}» — no «stopped at», no journal line claiming a stop (336761e5: «stopped at HH:MM»)`, { left: l, end: snap.run.endWords, card });
  ok(journal(E, j, /^what its last run left running had already ended — nothing stopped \(its mark searched in 3100 processes; unreadable: 2 of other users\)$/), 'the scan says what it could not read, and whose — never a silent skip', E.events.filter((e) => e.jobId === j.id).map((e) => e.what));
  ok(!E._pending(j, j.runs[0]), 'and nothing is pending for its next start');
  stopEngine(E);
});

leg('§3 IN-PROCESS ㊲ UNKNOWN BLOCKS A SPAWN — a service whose last run\'s wrapper is proven neither gone nor alive (its pid.json unreadable for good; a start time of 0 on a live pid): the boot\'s replay and a person\'s start never start beside it — said once, ONE For-you notice; its scope read empty (the person\'s systemctl kill) or the person\'s stop ends the doubt (e7147b71: the replay waited its grace, said «did not answer» of a scope that answered, and started a second run beside the live one)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), root = tmp('vs-jobs-mem-cg-'), S = fakeScope(root, 'doubt');
  const a = deadJob(dir, 'jb-doubt001', { kind: 'service', scope: S }); // the cgroup rung: its pid.json unreadable — and it STAYS so
  const ctlA = path.dirname(a.runs[0].log); fs.renameSync(path.join(ctlA, 'pid.json'), path.join(ctlA, 'pid.json.away'));
  const b = deadJob(dir, 'jb-doubt002', { kind: 'service' }); // a pod's rung: a stamp whose start is 0 (its own read failed) — on a LIVE pid
  fs.writeFileSync(path.join(path.dirname(b.runs[0].log), 'pid.json'), JSON.stringify({ pid: process.pid, starttime: 0, bootId: BOOT }));
  fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify([a, b]));
  MEMBERS.set('jb-doubt002', () => Object.assign([], { scan: { scanned: 40, total: 40, unreadable: 0, others: 0, cut: false } })); // the person's stop: its mark nowhere
  const E = engine(dir, { reapReadMs: 5, reapConfirmMs: 10, cgroupRoot: root, memorySample: { stopMs: 15 } }); // the replay's wait: 0.015 s
  const A = E.jobs.get(a.id), B = E.jobs.get(b.id);
  const notices = (j) => said.filter((n) => n.jobId === j.id && /cannot prove the previous run is gone/.test(n.text || ''));
  const words = (j, re) => E.events.filter((e) => e.jobId === j.id && re.test(e.what || '')).length;
  // B-d24c (the .404 readings unit's hosted run, both tries): every wait of this leg is on the STATE it names, never a window
  // (400 / 600 ms read nothing on a runner ×1.15 slower); the guard only ends a wait that never comes
  await until(() => notices(A).length && notices(B).length, FACT_MS, 5);
  const WA = /^cannot prove the previous run is gone \(pid\.json unreadable\) — not restarted; if it is gone: systemctl --user kill --signal=KILL jobs-memory-bound-fast-doubt-\d+\.scope \(or vibespace-job stop jb-doubt001\), then start it again; if it runs: it keeps running$/;
  const WB = /^cannot prove the previous run is gone \(pid\.json incomplete\) — not restarted; if it is gone: vibespace-job stop jb-doubt002, then start it again; if it runs: it keeps running$/;
  ok(!E.spawned.length && S.procs().length === 1 && words(A, WA) === 1 && words(B, WB) === 1 && notices(A).length === 1 && notices(B).length === 1 && A.runs[0].doubtNoticed > 0 && notices(A)[0].i18n && /^\{name\}: cannot prove/.test(notices(A)[0].i18n.text.key) && !E.events.some((e) => [A.id, B.id].includes(e.jobId) && /did not answer/.test(e.what || '')),
    `the boot's replay starts NEITHER — said once each, ONE For-you notice each: «${(E.events.find((e) => e.jobId === A.id && /cannot prove the previous/.test(e.what || '')) || {}).what}» (e7147b71: «did not answer in … — starts anyway», a second run beside the live one)`, { spawned: E.spawned, procs: S.procs(), notices: notices(A).length + notices(B).length });
  const r1 = E.start(A);
  await until(() => !A._starting, FACT_MS, 5);
  ok(r1.ok && /cannot be proven gone \(pid\.json unreadable\)/.test(r1.after || '') && !E.spawned.length && notices(A).length === 1 && words(A, WA) === 1, `a person's start never starts beside it either — «${r1.after}»; still ONE notice, said once`, { r1, spawned: E.spawned });
  fs.writeFileSync(path.join(S.dir, 'cgroup.procs'), ''); // the person's `systemctl --user kill …` — its scope now empty
  // B-d24c (the adversarial read: on the hosted run A was NEVER spawned — its start decides inside the leg's 15 ms grace on a scope
  // read bounded at 5 ms, and one loop stall refused it for good): THIS start gets bounds no stall reaches (the boot's part above keeps
  // the leg's 15 ms / 5 ms); a read still in flight from r1 answers the old scope, the loop asks again and reads it empty
  const was = { memorySample: E.d.memorySample, reapReadMs: E.d.reapReadMs }; // the leg's own 15 ms / 5 ms — PUT BACK after (the verdict's small)
  E.d.memorySample = { stopMs: 8000 }; E.d.reapReadMs = 8000;
  try { E.start(A); await until(() => E.spawned.length, FACT_MS, 5); } finally { E.d.memorySample = was.memorySample; E.d.reapReadMs = was.reapReadMs; }
  ok(E.spawned.length === 1 && E.spawned[0].id === A.id && journal(E, A, /^its scope is empty — nothing of its last run runs \(its wrapper is still not proven gone: pid\.json unreadable\)$/), 'its scope read EMPTY ends the doubt — the next start goes, said', E.spawned);
  E.stop(B); await until(() => B.runs[0].doubtOver, FACT_MS, 5); // the person's stop: what can be named of it is stopped, the doubt ended
  E.start(B); await until(() => E.spawned.length === 2, FACT_MS, 5);
  ok(!!B.runs[0].doubtOver && B.runs[0].doubtOver.by === 'stop' && journal(E, B, /^stopped by its owner — the previous run was not proven gone: 0 processes carrying its mark stopped; it may start again$/) && E.spawned.length === 2 && E.spawned[1].id === B.id,
    'a person\'s stop ends the doubt (its mark found nowhere in a FINISHED scan) — then its start goes; a start time of 0 on a live pid proves nothing', { over: B.runs[0].doubtOver, spawned: E.spawned });
  MEMBERS.delete('jb-doubt002');
  stopEngine(E);
});

leg('§3 IN-PROCESS ㊳ A CUT SCAN PROVES NOTHING — AND IS AN ANSWER: what a service kept, searched in only part of /proc — never «had already ended»; ONE walk per decision, its answer stamped (`cut`) and the start refused AT ONCE by the doubt\'s door (said, ONE For-you notice); a later start walks once more and a FINISHED walk proves it; the person\'s stop ends it with no second walk (e7147b71: `gone` stamped off a cut scan, the next start released; 887e8d66: the walk re-run every 50 ms for the whole grace — 38 walks at 10 s, the hub\'s loop 91 % stalled)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), E = engine(dir, { memorySample: { stopMs: 2000 } }); // a grace the start must NOT wait out
  const kept = (id) => { const j = deadJob(dir, id, { kind: 'service', state: 'down', desiredUp: false }); Object.assign(j.runs[0], { endedAt: Date.now() - 1000, cause: 'ok', left: { n: 1, kept: true, pids: [[DEAD, 12345]], boot: BOOT } }); E.jobs.set(j.id, j); return j; };
  const j = kept('jb-cutscan1'), k = kept('jb-cutscan2'), walks = { [j.id]: 0, [k.id]: 0 }, cut = { [j.id]: true, [k.id]: true };
  let asked = null;
  for (const x of [j, k]) MEMBERS.set(x.id, (q) => { walks[x.id]++; if (x === j) asked = q; return Object.assign([], { scan: cut[x.id] ? { scanned: 3000, total: 3100, unreadable: 0, others: 0, cut: true } : { scanned: 3100, total: 3100, unreadable: 3, others: 2, cut: false } }); });
  const notices = (x) => said.filter((n) => n.jobId === x.id && /cannot prove the previous run is gone/.test(n.text || '')).length;
  const doorW = (x) => new RegExp(`^cannot prove the previous run is gone \\(could not check 100 of 3100 processes for what it left running\\) — not restarted; if it is gone: vibespace-job stop ${x.id}, then start it again; if it runs: it keeps running$`);
  // 主开发 r1993 (B-d8f4 (9): what a run KEPT is walked OFF the hub's thread — a start's answer cannot hold the walk's verdict; it
  // replaces round 10's «the start's own answer is the refusal»): the FIRST start's answer promises no start («checked and stopped
  // first … else it is not started and you are told why»); the walk's refusal comes ONE BEAT LATER — said once in its journal, the
  // door's ONE For-you notice, never started — and THE STARTER TOLD by name on the road that tells a job's owner; a LATER start is
  // refused in its own answer (the cut stamp read at once) and walks once more. RED below: the tell cut from _startAfter leaves the
  // starter untold. Never a millisecond count (8ad58d8b timed it — a wall-clock bound in a fast suite, test-ci-gate §2e red)
  const STARTER = { conversationId: owner.conversation.id, sessionId: owner.sessionId, sessionCreatedAt: owner.sessionCreatedAt, groups: new Set() };
  const told = [], tellRoad = (eng) => { eng._deliverTo = (cid, job, ev, o) => { told.push({ eng, cid, id: job.id, what: String((ev && ev.what) || ''), text: String((o && o.text) || '') }); }; };
  const KEPT_FIRST = /^what its last run left running is checked and stopped first — it starts once that is proven, else it is not started and you are told why$/;
  tellRoad(E);
  await E.pressReady(j); await E.pressReady(k);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it — the run's records answered first
  const r1 = E.start(j, { caller: STARTER }), walked1 = walks[j.id]; E.start(k); await until(() => !j._starting && !k._starting, FACT_MS, 5);
  const l = j.runs[0].left, toldJ = told.filter((x) => x.eng === E && x.id === j.id), toldK = told.filter((x) => x.eng === E && x.id === k.id);
  ok(walked1 === 1 && r1.ok && KEPT_FIRST.test(r1.after || '') && walks[j.id] === 1 && !l.gone && !l.cleared && l.cut && l.cut.at > 0 && E._pending(j, j.runs[0]) && !E.spawned.length && E.events.filter((e) => e.jobId === j.id && doorW(j).test(e.what || '')).length === 1 && notices(j) === 1 && !!asked && JSON.stringify(asked.first) === JSON.stringify([DEAD])
    && toldJ.length === 1 && toldJ[0].cid === STARTER.conversationId && toldJ[0].what.startsWith('not started: ') && doorW(j).test(toldJ[0].what.slice('not started: '.length)) && toldJ[0].text.includes(E.labelOf(j)) && !toldK.length,
    `ONE walk per decision, its answer STAMPED; the FIRST start's answer promises no start («${r1.after}»); the doubt's door refuses when the walk answers — said once, ONE For-you notice, never started — and THE STARTER IS TOLD by name («${toldJ[0] ? toldJ[0].what : 'nothing'}»; a start nobody pressed tells nobody); the record's own pids asked first (887e8d66: two walks every 50 ms until the grace, then held unsaid by the door; 8ad58d8b: answered «ok»)`, { walks: { ...walks }, r1, left: l, spawned: E.spawned, told: told.map((x) => ({ cid: x.cid, id: x.id, what: x.what })) });
  {   // RED (r1993): _startAfter's own text with the tell's call cut, on an engine of its own — the same cut walk, the same starter
    const CALL = ' if (pr && pr.owed) this._tellNotStarted(job, run, pr.owed);', SA = JobManager.prototype._startAfter.toString();
    if (SA.split(CALL).length !== 2) ok(false, `ANCHOR (src/jobs.js _startAfter): ${JSON.stringify(CALL)} — found ${SA.split(CALL).length - 1} time(s): the control builds nothing`);
    else {
      const dir2 = tmp('vs-jobs-mem-'), E2 = engine(dir2, { memorySample: { stopMs: 2000 } });
      E2._startAfter = new Function('return function ' + SA.replace(CALL, '') + ';')();   // eslint-disable-line no-new-func
      tellRoad(E2);
      const c = deadJob(dir2, 'jb-cutscan3', { kind: 'service', state: 'down', desiredUp: false }); Object.assign(c.runs[0], { endedAt: Date.now() - 1000, cause: 'ok', left: { n: 1, kept: true, pids: [[DEAD, 12345]], boot: BOOT } }); E2.jobs.set(c.id, c);
      MEMBERS.set(c.id, () => Object.assign([], { scan: { scanned: 3000, total: 3100, unreadable: 0, others: 0, cut: true } }));
      await E2.pressReady(c);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it — the run's records answered first
      const rc = E2.start(c, { caller: STARTER }); await until(() => !c._starting, FACT_MS, 5);
      const toldC = told.filter((x) => x.eng === E2);
      ok(rc.ok && KEPT_FIRST.test(rc.after || '') && !E2.spawned.length && E2.events.filter((e) => e.jobId === c.id && doorW(c).test(e.what || '')).length === 1 && !toldC.length,
        'CONTROL (the tell cut from _startAfter, its own text in a copy): the same cut walk refuses the start — journal and For-you only — and the STARTER, answered «checked first», is NEVER told (red)', { rc, told: toldC.map((x) => x.what) });
      MEMBERS.delete(c.id); stopEngine(E2);
    }
  }
  // r2228 (2): a press behind a standing stamp walks through the clear ALONE (no _startAfter): the leg waits on the engine's own
  // in-flight clear — its answer settles before the next press (a press inside it joins it, by design)
  const clearing = (x) => !!(E._clearing && E._clearing.has(x.runs[0]));
  await E.pressReady(j);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it
  const r2 = E.start(j, { caller: STARTER }), walked2 = walks[j.id]; await until(() => !j._starting && !clearing(j), FACT_MS, 5);
  ok(walked2 === 2 && doorW(j).test(r2.error || '') && !r2.ok && !E.spawned.length && notices(j) === 1 && E.events.filter((e) => e.jobId === j.id && doorW(j).test(e.what || '')).length === 1 && told.filter((x) => x.eng === E && x.id === j.id).length === 1,
    `a later start is a new decision: ONE walk more — still cut, its answer the refusal («${r2.error}»), nothing said twice, no second notice, its starter (answered by the refusal itself) not told again (8ad58d8b: «ok — it starts only once it is», and nothing walked again)`, { walked2, r2 });
  cut[j.id] = false; // the next walk finishes
  // 主开发 r2228 (2): this press comes while r2's cut stamp STANDS — refused in its own reply and NOT KEPT: its walk runs once more
  // (finished now: `gone`, the stamp lifted) and NOTHING starts from it, so its reply «not restarted … then start it again» is true;
  // the next press goes at once (the walk proved it — no walk more). Round w353xjah9: before, that walk started the service the reply
  // had just called «not restarted»
  // the timing unit (主开发 r12974): «nothing started from it» is judged when NOTHING IS LEFT TO START IT — its clear settled and no start
  // waits on it (a kept press holds _starting until its clear answers, then spawns in that same step) — never after a 150 ms window
  await E.pressReady(j);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it
  const r3 = E.start(j, { caller: STARTER }); await until(() => !clearing(j) && !j._starting, FACT_MS, 5);
  ok(!r3.ok && doorW(j).test(r3.error || '') && walks[j.id] === 3 && l.gone > 0 && !l.cut && !E.spawned.length && journal(E, j, /^what its last run left running had already ended — nothing stopped \(its mark searched in 3100 processes; unreadable: 2 of other users, 1 process of ours \(in uninterruptible sleep, inside an exec, or not dumpable\)\)$/) && told.filter((x) => x.eng === E && x.id === j.id).length === 1,
    `r2228 (2): THE THIRD PRESS READS ITS OWN REPLY — «${r3.error}»: refused and not kept; its walk once more FINISHED (\`gone\`, the stamp lifted, what it could not read said by owner — «of other users» only for theirs) and nothing started from it`, { r3, left: l, spawned: E.spawned });
  const r4 = E.start(j, { caller: STARTER }); await until(() => E.spawned.length, FACT_MS, 5);
  ok(r4.ok && walks[j.id] === 3 && E.spawned.length === 1 && E.spawned[0].id === j.id, 'then the next press starts AT ONCE — the finished walk proved it (no walk more)', { r4, walks: { ...walks }, spawned: E.spawned });
  {   // RED (r2228 (2)): start()'s own text with the early refusal cut, on an engine of its own — the press is KEPT behind a standing
      // stamp: refused in its reply («not restarted»), its walk then finishes clean and the service STARTS
    const A = '      if (cut0) {', ST = JobManager.prototype.start.toString();
    if (ST.split(A).length !== 2) ok(false, `ANCHOR (src/jobs.js start): ${JSON.stringify(A)} — found ${ST.split(A).length - 1} time(s): the control builds nothing`);
    else {
      const dir3 = tmp('vs-jobs-mem-'), E3 = engine(dir3, { memorySample: { stopMs: 2000 } });
      E3.start = new Function('M', 'now', 'oneTimeOver', 'return function ' + ST.replace(A, '      if (false && cut0) {   /* MUTANT: the press kept behind a standing stamp */') + ';')(M, () => Date.now(), () => null);   // eslint-disable-line no-new-func   (B-f576: a service has no schedule, so no time of it is past)
      const c2 = deadJob(dir3, 'jb-cutscan4', { kind: 'service', state: 'down', desiredUp: false });
      Object.assign(c2.runs[0], { endedAt: Date.now() - 1000, cause: 'ok', left: { n: 1, kept: true, pids: [[DEAD, 12345]], boot: BOOT, cut: { at: Date.now() - 500, why: 'could not check 100 of 3100 processes for what it left running' } } }); E3.jobs.set(c2.id, c2);
      MEMBERS.set(c2.id, () => Object.assign([], { scan: { scanned: 3100, total: 3100, unreadable: 0, others: 0, cut: false } }));
      // the timing unit's red: its walk HELD by the leg (主开发 r13848: an ORDER, never a 300 ms stall against a 150 ms window that
      // starts after start()'s synchronous work) — the old 150 ms window read nothing started (a green), the settle read above (its
      // clear settled, no start waiting) reads the start the kept press made once the walk goes on
      const hold3 = gate(), wm3 = E3._walkMarked.bind(E3); E3._walkMarked = (o) => hold3.p.then(() => wm3(o));
      const rc2 = E3.start(c2, { caller: STARTER }), oldWin = await until(() => E3.spawned.length, 150, 5);
      hold3.open();
      await until(() => !(E3._clearing && E3._clearing.has(c2.runs[0])) && !c2._starting, FACT_MS, 5);
      ok(!rc2.ok && doorW(c2).test(rc2.error || '') && oldWin === false && E3.spawned.length === 1 && E3.spawned[0].id === c2.id, 'CONTROL (the early refusal cut from start, its own text in a copy): the press is KEPT behind a standing stamp — its reply says «not restarted», its walk finishes clean and the service STARTS (red); with its walk held by the leg the old 150 ms window read nothing started (a green: the timing unit\'s red), the settle read reads the start', { rc2, oldWin, spawned: E3.spawned });
      MEMBERS.delete(c2.id); stopEngine(E3);
    }
  }
  E.stop(k); await until(() => k.runs[0].doubtOver, FACT_MS, 5); // the person's stop: its clear walks ONCE (still cut) — the person's word ends it
  ok(walks[k.id] === 2 && k.runs[0].doubtOver && k.runs[0].doubtOver.by === 'stop' && journal(E, k, /^stopped by its owner — what its last run left was not proven gone \(could not check 100 of 3100 processes for what it left running\); it may start again$/),
    `the person's stop ends a cut hold — its own clear's ONE walk, no second (${walks[k.id] - 1} for the stop), said`, { walks, over: k.runs[0].doubtOver });
  E.start(k); await until(() => E.spawned.length === 2, FACT_MS, 5);
  ok(E.spawned.length === 2 && E.spawned[1].id === k.id && walks[k.id] === 3, 'then its start goes (its own walk once more: what can be found of it is stopped first)', { walks, spawned: E.spawned });
  for (const x of [j, k]) MEMBERS.delete(x.id);
  stopEngine(E);
});

leg('§3 IN-PROCESS ㊵ A CUT WALK OF THE PARK\'S OR THE STOP\'S OWN CLEAR IS SAID AT ONCE — a service parked (its crashes, its memory) whose last run KEPT a process, the walk cut: the doubt\'s door says it in the journal and the log at once with ONE For-you notice, and the person\'s start then answers that refusal, nothing said twice; a service its owner stopped says the person\'s word ended it (8ad58d8b: stamped silently — nothing said until someone pressed start)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), E = engine(dir, { memorySample: { stopMs: 2000 } });
  const left = { n: 1, kept: true, pids: [[DEAD, 12345]], boot: BOOT };
  const end = (id, how) => { // a run that ends NOW keeping a process — judged by the engine's own _finalizeRun
    const j = deadJob(dir, id, { kind: 'service', desiredUp: how !== 'stopped', restart: 'on-failure', extra: { supervise: how === 'crash' ? { consecutiveFails: M.SUPERVISE.failCap - 1 } : how === 'memory' ? { consecutiveFails: 0, oomEnds: M.MEMORY.parkAfter - 1 } : { consecutiveFails: 0 } } });
    j.runs[0].startedAt = Date.now() - 5000; const ctl = path.join(dir, 'job-logs', id, String(j.runs[0].startedAt)); fs.mkdirSync(ctl, { recursive: true });
    fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: DEAD, starttime: 1, bootId: BOOT, startedAt: j.runs[0].startedAt })); fs.writeFileSync(path.join(ctl, 'current.log'), ''); j.runs[0].log = path.join(ctl, 'current.log');
    const exit = how === 'memory' ? { code: null, signal: 'SIGKILL', endedAt: Date.now(), memory: { by: 'rlimit', mb: 512, cause: 'oom-bound', how: 'rlimit' }, left } : { code: 1, signal: null, endedAt: Date.now(), memory: { by: 'none', mb: 0 }, left };
    fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify(exit));
    E.jobs.set(j.id, j); MEMBERS.set(j.id, () => Object.assign([], { scan: { scanned: 3000, total: 3100, unreadable: 0, others: 0, cut: true } }));
    E._finalizeRun(j, j.runs[0], exit, 'sweep');
    return j;
  };
  const door = (j) => new RegExp(`^cannot prove the previous run is gone \\(could not check 100 of 3100 processes for what it left running\\) — not restarted; if it is gone: vibespace-job stop ${j.id}, then start it again; if it runs: it keeps running$`);
  const doubts = (j) => said.filter((n) => n.jobId === j.id && /cannot prove the previous run is gone/.test(n.text || '')).length;
  const [c, m, s] = [end('jb-parkcut1', 'crash'), end('jb-parkcut2', 'memory'), end('jb-stopcut1', 'stopped')];
  await until(() => doubts(c) && doubts(m) && s.runs[0].doubtOver, FACT_MS, 5);
  for (const j of [c, m]) {
    const lines = E.events.filter((e) => e.jobId === j.id && door(j).test(e.what || '')).length;
    ok(j.state === 'failed' && lines === 1 && logs.some((x) => x.includes(j.id) && /cannot prove the previous run is gone \(could not check 100 of 3100/.test(x)) && doubts(j) === 1,
      `${j.id === c.id ? 'parked after its crashes' : 'parked out of memory'}, its leftovers' walk CUT: said at once — journal and log, ONE For-you notice (8ad58d8b: nothing anywhere)`, E.events.filter((e) => e.jobId === j.id).map((e) => e.what));
  }
  ok(journal(E, s, /^stopped by its owner — what its last run left was not proven gone \(could not check 100 of 3100 processes for what it left running\); it may start again$/) && !doubts(s),
    'a service its owner stopped: said at once — the person\'s word ended the hold, no notice to the person who did it', E.events.filter((e) => e.jobId === s.id).map((e) => e.what));
  const r = E.start(c); await until(() => !c._starting, FACT_MS, 5);
  ok(door(c).test(r.error || '') && !E.spawned.length && doubts(c) === 1 && E.events.filter((e) => e.jobId === c.id && door(c).test(e.what || '')).length === 1,
    `the person's start then: its answer the same refusal («${r.error}»), nothing said twice, no second notice`, r);
  for (const j of [c, m, s]) MEMBERS.delete(j.id);
  stopEngine(E);
});

leg('§3 IN-PROCESS ㊼ A STOP STEP IS IDEMPOTENT, AND A STOP GOES ONCE — Stop pressed twice: one SIGTERM to the group, the second press delivers nothing and says «already stopping (k s left)»; a wrapper already delivering a stop step itself (its stopping.json — its own stop, or the drain of what its ended job left) is signalled ALONE, the intent saying so (8ad58d8b: the whole group signalled again on every press — a cleanup cut off by its second SIGTERM)', async (ok) => {
  const dir = tmp('vs-jobs-mem-'), E = engine(dir, { memorySample: { stopMs: 2000 } });
  // a wrapper no process is (its pid past pid_max): proven alive to THIS engine only, its signals recorded, never sent
  const FAKE = DEAD + 47, calls = [], real = PIM.signalIdentity, alive = E._verifyAlive.bind(E);
  E._verifyAlive = (st) => (!!st && st.pid === FAKE) || alive(st);
  PIM.signalIdentity = (id, sig, o = {}) => (Number(id && id.pid) === FAKE ? (calls.push({ sig, group: !!o.group }), { ok: true, target: o.group ? -FAKE : FAKE }) : real(id, sig, o));
  try {
    const live = (id) => { const j = deadJob(dir, id); fs.writeFileSync(path.join(path.dirname(j.runs[0].log), 'pid.json'), JSON.stringify({ pid: FAKE, starttime: 1, bootId: BOOT, startedAt: j.runs[0].startedAt })); E.jobs.set(j.id, j); return j; };
    const a = live('jb-stoptwice'); await E.pressReady(a);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it — the run's records answered first
    const r1 = E.stop(a), r2 = E.stop(a);
    const landed = (j) => E._writer().whenDurable([path.join(path.dirname(j.runs[0].log), 'stop.json')]);   // 主开发 r9287 (d): the SIGTERM rides its intent's landing
    await landed(a);
    ok(r1.ok && r1.hadProc && !r1.already && r2.ok && /^already stopping \(\d+ s left\)$/.test(r2.already || '') && calls.length === 1 && calls[0].group && calls[0].sig === 'SIGTERM',
      `pressed twice: ONE SIGTERM to its group (${calls.length} sent), the second press «${r2.already}» (8ad58d8b: 2 — the group signalled again)`, { r1, r2, calls: [...calls] });
    const b = live('jb-stopalone'), ctl = path.dirname(b.runs[0].log); calls.length = 0;
    fs.writeFileSync(path.join(ctl, 'stopping.json'), JSON.stringify({ at: Date.now(), by: 'drain' })); // the wrapper drains what its ended job left
    await E.pressReady(b);   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it
    const r3 = E.stop(b); await landed(b);
    const intent = JSON.parse(fs.readFileSync(path.join(ctl, 'stop.json'), 'utf8'));
    ok(r3.ok && r3.hadProc && calls.length === 1 && !calls[0].group && calls[0].sig === 'SIGTERM' && intent.alone === true,
      'a wrapper already delivering a stop step: the stop signals IT alone, the intent says so (`alone`) — its one table delivers the rest (8ad58d8b: the group again — a leftover mid-cleanup heard SIGTERM twice)', { r3, calls: [...calls], intent });
  } finally { PIM.signalIdentity = real; }
  stopEngine(E);
});

leg('§3 IN-PROCESS ㊽ A COUNT IN THE RECORD IS THE SIZE OF A SET — of what a job left, how many got less than the full grace is never more than it left: a record that says more is a bug in its writer, said in the hub\'s log ONCE, and its words say no more than were left (63a311ad0: «short 4» of n 3 clamped in silence — the cut of 2.369.364)', async (ok) => {
  const F = M.leftRecordFault, dir = tmp('vs-jobs-mem-'), E = engine(dir), from = logs.length;
  const bad = deadJob(dir, 'jb-short-over', { exit: { code: 0, endedAt: Date.now(), left: { n: 3, force: true, short: 4 } } });
  const sound = deadJob(dir, 'jb-short-ok', { exit: { code: 0, endedAt: Date.now(), left: { n: 3, force: true, short: 2 } } });
  E.jobs.set(bad.id, bad); E.jobs.set(sound.id, sound);
  await E._sweep();
  await until(() => lastRun(bad).endedAt && lastRun(sound).endedAt, FACT_MS, 5);
  const said = (j) => logs.slice(from).filter((x) => x.includes(j.id) && /counts more than it left/.test(x));
  const words = M.runEndWords(lastRun(bad)) || '';
  ok(typeof F === 'function' && /short 4 of n 3/.test(F({ n: 3, kept: true, cleared: 1, short: 4 })) && F({ n: 3, short: 3 }) === '' && F({ n: 3 }) === '' && F(null) === ''
    && said(bad).length === 1 && said(sound).length === 0 && (lastRun(bad).left || {}).short === 3 && (lastRun(sound).left || {}).short === 2 && /\(3 processes got less than the full grace\)/.test(words),
    `a record past its set is said once in the hub's log — «${(said(bad)[0] || '').replace(/^\[jobs\] \S+ /, '')}» — and its words say no more than it left: «${words}»; a sound record says nothing (63a311ad0: no such line — clamped in silence)`, { bad: said(bad), sound: said(sound), left: lastRun(bad).left });
  ok(/outside 4 of n 3/.test(F({ n: 3, force: true, outside: 4 })) && F({ n: 3, outside: 3 }) === '' && F({ n: 3, outside: 0 }) === '', 'B-d8f4 (8): leftRecordFault\'s branch for «outside» over n — a record that counts more stopped outside its group than it left is a fault, said; at n or under it is none', { over: F({ n: 3, outside: 4 }), at: F({ n: 3, outside: 3 }) });
  { // B-d8f4 (unit 1's round, lens 3): ITS CONTROL — leftRecordFault compiled from the source with the «outside» branch cut says nothing (red)
    const MSRC = fs.readFileSync(path.join(REPO, 'src/job-model.js'), 'utf8'), a0 = MSRC.indexOf('function leftRecordFault(l) {'), b0 = MSRC.indexOf('\n}\n', a0) + 2;
    const body = MSRC.slice(a0, b0), OUTL = '  if (Number.isInteger(l.outside) && l.outside > l.n) return';
    const F2 = a0 >= 0 && body.includes(OUTL) ? new Function(`${body.split('\n').filter((x) => !x.startsWith(OUTL)).join('\n')}; return leftRecordFault;`)() : null;
    ok(!!F2 && F2({ n: 3, outside: 4 }) === '' && /short 4 of n 3/.test(F2({ n: 3, short: 4 })), 'CONTROL (the «outside» branch cut, compiled from the source): the record that counts more outside than it left says NOTHING (red)', F2 && F2({ n: 3, outside: 4 }));
  }
  stopEngine(E);
});

leg('§1b PURE ㊴ THE SCAN SPENDS ITS BOUND WHERE IT MATTERS — the job\'s own candidates (the pids its record names, and their children) first, outside the bound; the rest newest first; an unreadable environ told by its OWNER (e7147b71: the bound spent in readdir order — a recorded process past it never found)', async (ok) => {
  const root = tmp('vs-jobs-mem-proc-'), mark = 'VIBESPACE_JOB_ID=jb-scan0001', me = process.getuid();
  const proc = (pid, { env = '', uid = -1, unreadable = false, children = null } = {}) => { // a fake /proc row: stat (field 22 = 500), environ; status, children where read
    const d = path.join(root, String(pid)); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (x) S 1 ${pid} ${'0 '.repeat(16)}500 0\n`);
    fs.writeFileSync(path.join(d, 'environ'), `${env || 'A=1'}\0`); if (unreadable) fs.chmodSync(path.join(d, 'environ'), 0);
    if (uid >= 0) fs.writeFileSync(path.join(d, 'status'), `Name:\tx\nUid:\t${uid}\t${uid}\t${uid}\t${uid}\n`);
    if (children !== null) { fs.mkdirSync(path.join(d, 'task', String(pid)), { recursive: true }); fs.writeFileSync(path.join(d, 'task', String(pid), 'children'), children); }
  };
  for (let p = 200; p < 218; p++) proc(p);
  proc(98, { env: mark, children: '99 ' }); proc(99, { env: mark }); // the recorded process and its child: the OLDEST pids — and last in readdir's lexical order
  proc(219, { unreadable: true, uid: me + 1 }); proc(218, { unreadable: true, uid: me }); // environs this user cannot read: another user's, one of ours
  const o = { procRoot: root };
  const blind = PIM.membersOf({ mark, maxRows: 5 }, o), first = PIM.membersOf({ mark, first: [98], maxRows: 5 }, o), all = PIM.membersOf({ mark }, o);
  const asRoot = me === 0; // root reads a mode-0 file: the owner row is moot there
  ok(blind.scan.cut && !blind.length && first.scan.cut && first.map((x) => x.pid).sort().join() === '98,99' && all.length === 2 && !all.scan.cut && (asRoot || (all.scan.unreadable === 2 && all.scan.others === 1)),
    `cut at 5 rows: nothing found without the record's pids (${blind.scan.scanned} of ${blind.scan.total}), with them the recorded pid AND its child (${first.map((x) => x.pid).join(', ')}); a finished scan: ${all.scan.unreadable} unreadable, ${all.scan.others} of other users`, { blind: blind.scan, first: first.scan, all: all.scan });
});

leg('§3 IN-PROCESS — the cap as the engine states it, and the properties (the ladder\'s answer, the cap said)', async (ok) => {
  // the engine's own read, without the seam: the tightest memory.max of its cgroup and every ancestor (env.sh's scope carries
  // 24 GiB, a CI runner none) — the suite's own walk of /proc/self/cgroup
  const own = (() => { let mb = null; const rel = (fs.readFileSync('/proc/self/cgroup', 'utf8').split('\n').find((l) => l.startsWith('0::')) || '0::/').slice(3); const parts = rel.split('/').filter(Boolean);
    for (let i = parts.length; i >= 0; i--) { try { const v = fs.readFileSync(path.join('/sys/fs/cgroup', ...parts.slice(0, i), 'memory.max'), 'utf8').trim(); if (/^\d+$/.test(v)) mb = Math.min(mb === null ? Infinity : mb, Math.floor(Number(v) / MiB)); } catch { } } return mb; })();
  const H = engine(tmp('vs-jobs-mem-'), { memoryLimitDir: undefined });
  // round 5: the engine's answer AS IT STATES IT — {mb: null, of: null} on a host with no limit (b8d2a3a0's row turned the null
  // into {} through a method round 4 removed: red on every uncapped host — a CI runner, this box's plain shell)
  const hubRead = act(H, '_instanceLimit');
  ok(hubRead && hubRead.mb === own && (own === null ? hubRead.of === null : typeof hubRead.of === 'string'), `cap: the engine reads its own cgroup's tightest memory.max (here ${own === null ? 'none — no cap' : own + ' MB'})`, hubRead);
  stopEngine(H);
  const dir = tmp('vs-jobs-mem-'), lim = path.join(dir, 'instance-cgroup');
  fs.mkdirSync(lim); fs.writeFileSync(path.join(lim, 'memory.max'), String(8 * 1024 * MiB)); // a pod's own memory.max: 8 GiB
  const E = engine(dir, { memoryLimitDir: lim });
  const j = deadJob(dir, 'jb-props001', { state: 'done', extra: { memoryMb: 16384 } }); E.jobs.set(j.id, j);
  const set = act(E, 'setMemory', j, '8G'), evs = E.events.length, again = act(E, 'setMemory', j, '8192');
  ok(set.ok && set.memoryMb === 6144 && set.memoryAskedMb === 8192 && again.unchanged === true && E.events.length === evs, 'properties: 8G on an 8 GiB instance answers the effective 6 GiB (asked 8192); the same value again changes nothing and writes nothing', { set, again });
  const four = act(E, 'setMemory', j, '4G'), back = act(E, 'setMemory', j, '16G');
  ok(four.memoryMb === 4096 && !four.memoryCap && back.memoryMb === 6144 && back.memoryAskedMb === 16384 && back.memoryCap && back.memoryCap.limitMb === 8192 && E.events.some((e) => e.jobId === j.id && /capped by the instance's 8 GB limit \(asked 16 GB\)/.test(e.what || '')), 'cap: the properties / CLI take the ASKED value and answer the effective one (4G stays 4 GB; 16G ⇒ 6 GB, capped, said in the journal)', { four, back });
  ok(act(E, 'setMemory', j, 'inherit').memorySource === 'default', 'properties: «inherit» goes back to the ladder');
  stopEngine(E);
});

try {
  await Promise.all(legs.map(async (g) => {
    const rec = (c, n, e) => g.rows.push(['row', c, n, e]);
    rec.say = (line) => g.rows.push(['say', line]);
    try { await g.body(rec); } catch (e) { g.rows.push(['row', false, `${g.title.slice(0, 20)}: the leg threw`, String(e && e.stack || e).slice(0, 400)]); }
  }));
  for (const g of legs) { console.log(g.title); for (const [k, a, b, c] of g.rows) if (k === 'say') console.log(a); else ok(verdictOf(a), b, c); }
  console.log('§6 the doors where the job is — the CLI, the routes, the setting, the chart, the one road of the park law');
  {
    const cli = read('data/bin/vibespace-job'), wiring = read('src/server/jobs-wiring.js'), routes = read('src/agent-routes.js'), schema = read('src/lib/settings-schema.js'), chart = read('deploy/helm/vibespace-user/templates/main.yaml'), panel = read('src/lib/jobs-panel.js'), jobs = read('src/jobs.js');
    ok(gateOf(/memoryMb: typeof flags\.memory === 'string' \? flags\.memory : undefined/.test(cli)) && gateOf(/case 'memory': \{/.test(cli)) && verdictOf(/\[--memory 8G\]/.test(cli)), 'CLI: `vibespace-job run --memory 8G` carries it, `memory <id> <size>` changes it, the usage says so');
    ok(gateOf(/memoryMb: b\.memoryMb/.test(routes)) && gateOf(/act === 'memory'\) r = a\.jm\.setMemory\(job, req\.body\?\.value \?\? null, \{ byUser: false \}\)/.test(routes)) && verdictOf(/act === 'memory' \|\| act === 'notify'|act === 'notify' \|\| act === 'memory'/.test(routes)), 'agent routes: create carries memoryMb; `memory` is the owner conversation\'s (canEdit) and never 0');
    ok(gateOf(/act === 'memory'\) r = jm\.setMemory\(job, req\.body\?\.value \?\? null, \{ byUser: true \}\)/.test(wiring)) && verdictOf(/memoryCtx: \(\) => \(\{ setting: serverSetting\('jobs\.memoryMb'\), cluster: process\.env\.VIBESPACE_JOBS_MEMORY_MB \}\)/.test(wiring)), 'jobs-wiring: the panel\'s properties set it (the user may say 0); the ladder reads the setting AS STORED and the chart\'s env');
    ok(verdictOf(/'jobs\.memoryMb': \{\s*\n\s*type: 'number', default: 4096, min: 0,/.test(schema)), 'the setting jobs.memoryMb lives in the schema (default 4096, 0 = unbounded)');
    ok(gateOf(/name: VIBESPACE_JOBS_MEMORY_MB/.test(chart)) && verdictOf(/fetchJson\(`\/api\/jobs\/\$\{j\.id\}\/memory`/.test(panel)), 'the chart renders the cluster\'s default; the card\'s properties post the bound');
    ok(gateOf(/memIn\.value = BOUNDS\.has\(job\.id\) \? BOUNDS\.get\(job\.id\) : memoryFieldValue\(job\);/.test(panel)) && verdictOf(/const typed = memIn\.value, value = memorySetValue\(job, typed\);\s*\n\s*if \(value === null\)/.test(panel)), 'the properties field shows the stored bound exactly (or what is typed in it and not set yet), and an unchanged Set posts nothing');
    ok(gateOf(/capped by \$\{capWords\(c\)\} \(asked \$\{asked\}; the hub keeps/.test(cli)) && gateOf(/capped by \$\{capWords\(r\.memoryCap\)\} \(asked/.test(cli)) && gateOf(/r2\.memoryCap\?\.limitMb \? ' · ' \+ memoryCapWords\(r2\.memoryCap, t\)/.test(panel)) && verdictOf(/memoryAskedMb: r\.memoryAskedMb \?\? null, memoryCap: r\.memoryCap \|\| null/.test(wiring)),
      'the cap is said where the job is, and WHICH limit: `show` / `poll` (asked, effective, the hub\'s share), `memory <id>`, the properties toast, the API\'s runs');
    ok(gateOf(/memEff\.textContent = memoryEffectiveWords\(job, t\);/.test(panel)) && verdictOf(/memRow\.append\(memLbl, memIn, memSet, memFact, memEff, memHeap, memBudget\);/.test(panel)), 'the properties: the effective bound and its limit stand BESIDE the stored value, read-only');
    // a stop ends the JOB: the gate execs it on every rung (the < 253 keeper sits beside it, never its parent) and nothing but
    // its own rung and child is read by a proof's timer
    ok(gateOf(/const GATE_KEEP = 'read -r go <&3 \|\| exit 125; \( \(trap "" TERM INT HUP; read -r ack <&3\) <\/dev\/null >\/dev\/null 2>&1 & echo "keeper \$!" >&3 \); exec "\$@" 3<&-';/.test(WRAPPER_SRC)) && gateOf(/const isKeeper = \(pid\) => !!keeper && Number\(pid\) === keeper\.pid/.test(WRAPPER_SRC)) && !/\/cmdline`/.test(WRAPPER_SRC.replace(/\nfunction hubShaped\(pid\) \{[\s\S]*?\n\}\n/, '\n')) && (WRAPPER_SRC.match(/\/cmdline`/g) || []).length === 1 && !/GATE_HOLD/.test(WRAPPER_SRC) && gateOf(/r\.timer = setTimeout\(\(\) => prove\(r, c, deadline\), 10\)/.test(WRAPPER_SRC)) && !/setTimeout\(\(\) => prove\(deadline\)/.test(WRAPPER_SRC),
      'the wrapper: the job is exec\'d on every rung (the < 253 keeper double-forked beside it, deaf to a stop — round 6: known by the PID its gate says, never its command line — the ONE command-line read is B-2c5c\'s hubShaped, a hub of this checkout); a proof\'s timer is bound to its rung and its child');
    ok(gateOf(/const hadProc = force && scope \? this\._escalate\(job, scope, undefined, run\) : force \? this\._killGroup\(job, 'SIGKILL', null, \{ onDone: forcedLeft \}\) : this\._termRun\(job, run, sa\);/.test(jobs)) && gateOf(/this\._escalate\(job, this\._runScope\(job, run\), undefined, run\); \/\/ round 4/.test(jobs)) && gateOf(/else if \(run && !this\._reapLater\.has\(run\)\) this\._reapLater\.set\(run, \{ job, tries: 0 \}\);/.test(jobs)) && jobs.split("setTimeout(() => this._killGroup(job, 'SIGKILL')").length === 1,
      'src/jobs.js: every kill step goes through _escalate (the scope on the cgroup rung, whether or not its wrapper lives); a dead wrapper\'s scope is reaped — round 6: a reap that did not finish enqueues itself');
    // ROUND 6: a kill timer belongs to its run — armed for it, fired only while it runs, disarmed by the next spawn; every start
    // of a service goes through _startAfter
    ok(!jobs.includes('setTimeout(() => this._escalate(') && jobs.split('this._armKillStep(job, run, ').length === 4 && jobs.split('this._termDue(job, run').length === 5   /* 主开发 r15427: a limit's, a marker's (its grace's end, or owed past an unread door: its pass, never a bare timer) and a removed job's step by the one method, the stop's and the landing's by their own */ && gateOf(/if \(run && run\._termPending\) \{ run\._stepOwed = \{ scope \}; return null; \}/.test(jobs)) && gateOf(/if \(owed && this\._runLive\(job, run\)\) this\._armKillStep\(job, run, owed\.scope\);/.test(jobs)) && gateOf(/for \(const t of job\._killSteps \|\| \[\]\) clearTimeout\(t\);/.test(jobs)) && gateOf(/if \(this\._runLive\(job, run\)\) this\._escalate\(job, scope, this\._graceWords\(\), run\);/.test(jobs)) && gateOf(/this\._startAfter\(job, 'manual', /.test(jobs)) && !/prev\.left\.kept && !prev\.left\.cleared\) \{/.test(jobs),
      'src/jobs.js: a kill step is armed for its run (stop, timeout, until-marker — no bare timer left; 主开发 r9287 (d): a step whose run\'s SIGTERM still waits on its intent\'s landing is armed at the signal), fires only while that run runs, and the next spawn disarms it; every start of a service goes through _startAfter');
    // ROUND 5: one judge per run end (no re-entered pass, an idempotent judge); every service start awaits its predecessor;
    // a service's spec says it is one (it keeps what it leaves)
    ok(gateOf(/if \(run\.endedAt\) return; \/\/ ONE JUDGE PER RUN END/.test(jobs)) && gateOf(/if \(this\._sweepRun\) \{/.test(jobs)) && gateOf(/this\._startAfter\(job, 'boot', replays\)/.test(jobs)) && gateOf(/this\._startAfter\(job, 'restart-policy'/.test(jobs)) && gateOf(/kind: job\.kind === 'service' \? 'service' : 'task'/.test(jobs)) && !/this\._spawn\(job, 'boot'\)/.test(jobs) && !/this\._spawn\(job, 'restart-policy'\)/.test(jobs),
      'src/jobs.js: a run is judged once (a pass never re-entered, the judge idempotent); the boot replay and the restart policy start a service only through _startAfter; the spec names a service');
    // THE ONE ROAD: the model's park law is called in ONE place, and every end — the sweep's and the boot's, `oom` and
    // env-restart — goes through it (0259f1ea: two bookkeeping paths, the boot's env-restart in neither)
    ok(jobs.split('M.onMemoryEnd(').length === 2 && gateOf(/const memPark = windowEnd \? null : this\._countEnd\(job, run\.cause\);/.test(jobs)) && gateOf(/const mp = ends && !v\.unknown \? this\._countEnd\(job, v\.cause\) : null;/.test(jobs)) && jobs.split('this._bootNoExit(job, run, this._bootEndOf(job, run').length === 3 && verdictOf(/_bootEndOf\(job, run, given\) \{[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n    return M\.bootEndCause\(sample, sample \? this\._cgroupNow\(\) : null\);\n  \}/.test(jobs)), 'src/jobs.js: ONE call of the park law (_countEnd) — _finalizeRun and the boot\'s _bootNoExit (oom AND env-restart) both end there; both boot roads read their verdict through ONE reader (_bootEndOf — 主开发 r9287 (3))');
    // the wrapper's named end reads only the job's own facts: no counter of the hub's whole subtree, and OOMPolicy= only ≥ 253
    const memEnd = (/function memoryEnd\(code, signal\) \{[\s\S]*?\n\}/.exec(WRAPPER_SRC) || [''])[0];
    ok(gateOf(memEnd) && !/ownCg|oomKillsAtSpawn|oomKills\(\)/.test(memEnd) && !/oomKillsAtSpawn/.test(WRAPPER_SRC) && gateOf(/\.\.\.\(policy \? \['-p', 'OOMPolicy=stop'\] : \[\]\)/.test(WRAPPER_SRC)) && verdictOf(/const policy = version >= 253;/.test(WRAPPER_SRC)), 'the wrapper: its named end reads no counter of the hub\'s subtree; OOMPolicy=stop only where the manager is ≥ 253');
  }
} finally {
  fs.promises.readFile = realRead; fs.promises.writeFile = realWrite;
  for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
}

console.log(`\n${pass} passed, ${fail} failed${skip ? `, ${skip} skipped (said above)` : ''}`);
process.exit(fail ? 1 : 0);
