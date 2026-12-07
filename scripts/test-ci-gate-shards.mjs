#!/usr/bin/env node
// test-ci-gate-shards — a PART of THE RELEASE GATE'S OWN GATE (scripts/test-ci-gate.mjs: its head says what the gate guards and why).
// lane fast-tier-ratchet (2026-10-20) split the one 37 s process into seven ≤ 10 s suites, every section's text unchanged;
// the shared kit is scripts/ci-gate-kit.mjs. This part: §8b shards — every heavy suite in exactly one slice · §8c hosts — the self-hosted batch + the hosted shards partition the tier.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SUITES, EXCLUDED, censusFindings, listSuiteFiles, heavyBlocker, machineGlobalFixtures, defaultLockPath, killedFromOutside, OUTSIDE_SIGNALS, scratchOrphans, judgeScratch, liveScratchPaths, SCRATCH_ROOT_RE, REAP_NAMES, reapReport, reapByHand, scratchRootsOf, ROOT_ENV, argvScratchRoots, PRODUCT_ROOT_RE, FAST_DISQUALIFIERS, FAST_MAX_MS, fastRuleFindings, FAST_SUM_CAP_MS } from './ci.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, git, makeRepo, commit, STUB_SLICE, stubGateRepo, writeMarker, report } from './ci-gate-kit.mjs'; // the shared kit (lane fast-tier-ratchet: the gate is seven ≤ 10 s parts)

try {

// ── §8b SHARDS: the Actions mirror runs the heavy tier as n slices (lane mirror-green r2, 2026-10-03) ──
console.log('\n§8b shards — every heavy suite in exactly one slice, the serial group whole, the matrix runs every slice');
{
  const { shardPlan, shardCensus, parseShard, SERIAL } = await import('./ci.mjs');
  const heavy = SUITES.filter((s) => s.tier === 'heavy');
  const srcOf = (name) => { try { return fs.readFileSync(path.join(REPO, 'scripts', name + '.mjs'), 'utf-8'); } catch { return ''; } };
  for (const n of [1, 2, 3, 4, 6, 7]) {
    const p = shardPlan(heavy, n, { sourceOf: srcOf });
    const problems = shardCensus(heavy, p.shards, p.serial);
    ok(p.shards.length === n && !problems.length && p.shards.every((s) => s.length),
      `n=${n}: ${p.shards.map((s) => s.length).join(' + ')} = ${heavy.length} heavy suites, each in exactly one shard, none empty${problems.length ? ' — ' + problems.slice(0, 3).join('; ') : ''}`);
  }
  const p4 = shardPlan(heavy, 4, { sourceOf: srcOf });
  ok(SERIAL.every((r) => p4.serial.includes(r.name)) && p4.serial.every((name) => p4.shards[0].some((s) => s.name === name)),
    `the serial group (${p4.serial.join(', ')}) is whole in shard 1`);
  const split = (p) => p.shards.map((s) => s.map((x) => x.name).sort().join()).join('|');
  ok(split(shardPlan([...heavy].reverse(), 4, { sourceOf: srcOf })) === split(p4), 'the SAME table gives the SAME split — a function of the names and n, not of the table order');
  const grown = shardPlan([...heavy, { name: 'test-zz-added-suite', tier: 'heavy' }], 4, { sourceOf: srcOf });
  ok(grown.shards.every((s, k) => p4.shards[k].every((x) => s.some((y) => y.name === x.name))), 'adding a suite moves NO other suite (a hash of the name, not a position)');
  // CONTROLS: the census is red for each way a split can lose or double a suite
  const victim = p4.shards[2][0].name;
  const dropped = p4.shards.map((s, k) => (k === 2 ? s.slice(1) : s));
  ok(shardCensus(heavy, dropped, p4.serial).some((x) => x.includes(victim) && /NO shard/.test(x)), `CONTROL: ${victim} dropped from every shard is RED (no mirror job would run it)`);
  const twice = p4.shards.map((s, k) => (k === 3 ? [...s, p4.shards[2][0]] : s));
  ok(shardCensus(heavy, twice, p4.serial).some((x) => x.includes(victim) && /AND shard/.test(x)), 'CONTROL: a suite in two shards is RED');
  ok(shardCensus([{ name: 'a' }, { name: 'b' }], [[{ name: 'a' }], [{ name: 'b' }]], ['a', 'b']).some((x) => /serial group is split/.test(x)), 'CONTROL: a serial group split over two shards is RED');
  ok(parseShard('2/4')?.i === 2 && parseShard('4/4')?.n === 4 && !parseShard('0/4') && !parseShard('5/4') && !parseShard('1/0') && !parseShard('x') && !parseShard(''),
    'parseShard: <i>/<n> with 1 ≤ i ≤ n; anything else refused');
  // THE CLI, end to end (every call is a --dry-run: a refusal that failed would otherwise start a real tier)
  const cli = (args) => spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), ...args], { cwd: REPO, encoding: 'utf-8', env: { ...process.env, ...GIT_ENV } });
  const listed = [];
  for (let i = 1; i <= 4; i++) {
    const r = cli(['--heavy', '--shard', `${i}/4`, '--dry-run']);
    if (r.status === 0) listed.push(...r.stdout.split('\n').filter((l) => /^  test-/.test(l)).map((l) => l.trim())); else listed.push(`(shard ${i}/4 exit ${r.status})`);
  }
  ok(listed.length === heavy.length && new Set(listed).size === heavy.length && heavy.every((s) => listed.includes(s.name)),
    `--heavy --shard i/4 --dry-run × 4 lists ${listed.length} names = the ${heavy.length} heavy suites, each once`);
  const bad = cli(['--heavy', '--shard', '5/4', '--dry-run']);
  ok(bad.status === 2 && /--shard/.test(bad.stderr), '--shard 5/4 is a loud exit 2 (never a run of nothing)');
  ok(cli(['--heavy', '--shard', '1/4', '--only=' + heavy[0].name, '--dry-run']).status === 2, '--shard with --only is refused (a shard slices the FULL tier)');
  // THE WORKFLOW: the matrix runs every slice its denominator names, and one aggregate job is the tier's status
  const wf = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'ci.yml'), 'utf-8');
  const mat = /shard:\s*\[([\d,\s]+)\]/.exec(wf);
  const den = /--shard \$\{\{ matrix\.shard \}\}\/(\d+)/.exec(wf);
  const slots = mat ? mat[1].split(',').map((x) => Number(x.trim())) : [];
  ok(!!den && slots.length === Number(den[1]) && slots.every((v, k) => v === k + 1), `ci.yml's heavy matrix runs shards [${slots.join(', ')}] of ${den ? den[1] : '?'} — every slice, once`);
  ok(/needs:\s*heavy-shards/.test(wf) && /if:\s*always\(\)/.test(wf) && /test "\$\{\{ needs\.heavy-shards\.result \}\}" = success/.test(wf),
    'one aggregate `heavy` job needs the matrix, runs always() and is green only when needs.heavy-shards.result is success');
  // CONTROL of that census: a matrix that drops a slice is red
  const short = wf.replace(/shard:\s*\[[\d,\s]+\]/, 'shard: [1, 2, 3]');
  const sm = /shard:\s*\[([\d,\s]+)\]/.exec(short)[1].split(',').map((x) => Number(x.trim()));
  ok(!(sm.length === Number(den ? den[1] : 0)), 'CONTROL: a matrix of [1, 2, 3] under --shard …/4 fails the matrix census');
}

// ── §8c HOSTS: the heavy tier on two runners (lane ci-aidev-desktop-batch, design q-038 step ①, 2026-10-14) ──
// The hosted Actions shards run what a hosted runner can; the self-hosted DESKTOP batch (AIDev, ci-remote.mjs --batch
// desktop) runs the suites that drive xpra / Xvfb / x11vnc / LibreOffice or a real binary the hosted image lacks. The
// split is DERIVED from each suite's code (ci.mjs hostOf) — this section holds it to a partition, every self-hosted
// suite to the program that put it there, the provision script to a row per program, the hosted shards to THE SHARD
// LAW (packed by need, each need inside the job's bound — r9742), the hub to its LOAD RULE (4 lanes; no full tier by day), the lanes to their
// private env; and PRINTS the derivation against the design's census with a computed reason per differing name.
console.log('\n§8c hosts — the self-hosted desktop batch + the hosted shards partition the tier, each shard inside its bound; the hub\'s LOAD RULE');
{
  const C = await import('./ci.mjs');
  const heavy = SUITES.filter((s) => s.tier === 'heavy');
  const srcOf = (name) => { try { return fs.readFileSync(path.join(REPO, 'scripts', name + '.mjs'), 'utf-8'); } catch { return ''; } };
  const readR = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf-8'); } catch { return ''; } };
  const names = (l) => l.map((s) => s.name);
  const plan = C.hostPlan(heavy, { sourceOf: srcOf });
  const three = [...names(plan.desktop), ...names(plan.binary), ...names(plan.hosted)];
  ok(three.length === heavy.length && new Set(three).size === heavy.length && heavy.every((s) => three.includes(s.name)) && plan.self.length === plan.desktop.length + plan.binary.length,
    `the hosts PARTITION the heavy tier: ${plan.desktop.length} desktop + ${plan.binary.length} binary (self-hosted ${plan.self.length}) + ${plan.hosted.length} hosted = ${heavy.length}, each once`);
  ok(plan.desktop.length >= 25 && plan.binary.length >= 5 && plan.hosted.length >= 200 && names(plan.desktop).filter((n) => /^test-desktop-xpra-window-/.test(n)).length >= 4 && names(plan.binary).includes('test-opencode-s9'),
    'non-vacuous: the xpra giant\'s parts are desktop, the real opencode serve is binary, most of the tier is hosted');
  ok(!plan.problems.length, `no row's host declaration is refused (${plan.problems.join(' | ') || 'none declared wrong'})`);
  const unnamed = plan.self.filter((s) => { const v = plan.verdicts.get(s.name); return v.declared ? !v.why : !v.programs.length; });
  ok(!unnamed.length, `every self-hosted suite names the program that puts it there (or declares what it reaches) — ${unnamed.map((s) => s.name).join(', ') || plan.self.length + ' suites'}`);
  // the provision script: a PROGRAMS row for every program the self-hosted set runs
  const prov = readR('scripts/ci-provision-aidev.sh');
  const rowsOf = (txt) => { const m = /PROGRAMS='([^']*)'/.exec(txt); return m ? m[1].split('\n').map((l) => l.trim().split(/\s+/)[0]).filter(Boolean) : []; };
  const needed = [...new Set(plan.self.flatMap((s) => plan.verdicts.get(s.name).programs))].sort();
  ok(needed.length >= 6 && needed.every((p) => rowsOf(prov).includes(p)), `scripts/ci-provision-aidev.sh has a PROGRAMS row for every program the self-hosted set runs (${needed.join(', ')}${needed.filter((p) => !rowsOf(prov).includes(p)).length ? ' — MISSING ' + needed.filter((p) => !rowsOf(prov).includes(p)).join(', ') : ''})`);
  const XP = ['xp', 'ra'].join('');
  const cut = prov.replace(new RegExp(`(PROGRAMS='|\\n)${XP} ${XP}\\n`), '$1');
  ok(rowsOf(cut).length > 5 && needed.filter((p) => !rowsOf(cut).includes(p)).join() === XP, `CONTROL: the provision list without its ${XP} row is red for ${XP} alone`);
  ok(/apparmor_restrict_unprivileged_userns = 0/.test(prov) && /\/etc\/sysctl\.d\//.test(prov) && /apt-mark hold/.test(prov) && /fonts-noto-core/.test(prov),
    'the provision persists the ONE sysctl (B-4260 userns), pins + holds xpra, installs the hub\'s default sans (fonts-noto-core)');
  // the design's census, printed with a computed reason per differing name
  const q = readR('scripts/fixtures/ci-hosts-q038.txt').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const diff = C.hostDesignDiff(plan, q);
  for (const x of diff.onlyThere) console.log(`    − ${x.name}: ${x.why}`);
  for (const x of diff.onlyHere) console.log(`    + ${x.name}: ${x.why}`);
  for (const x of diff.split) console.log(`    = ${x.name}: split by § into ${x.parts.join(', ')}`);
  ok(q.length === 67 && [...diff.onlyThere, ...diff.onlyHere].every((x) => x.why && !/not a heavy suite/.test(x.why)),
    `the design's census (${q.length}) vs the derivation: ${diff.onlyThere.length} there only, ${diff.onlyHere.length} here only — each with its computed reason (printed above)`);
  const xw = diff.split.find((x) => x.name === 'test-desktop-xpra-window');
  ok(!!xw && xw.parts.length >= 4 && xw.parts.every((p) => names(plan.desktop).includes(p)) && !diff.onlyHere.some((x) => xw.parts.includes(x.name)),
    `the design's xpra giant reads as SPLIT (q-038 ②): ${xw ? xw.parts.length + ' parts, each desktop, none listed as a newer suite' : 'NOT FOUND'}`);
  const gone = C.hostDesignDiff(plan, [...q, 'test-not-a-suite-anywhere']).onlyThere.find((x) => x.name === 'test-not-a-suite-anywhere');
  const offSide = C.hostDesignDiff({ ...plan, self: plan.self.filter((s) => s.name !== (xw && xw.parts[0])) }, q).onlyThere.find((x) => x.name === 'test-desktop-xpra-window');
  ok(!!gone && /not a heavy suite/.test(gone.why) && !!offSide && /NOT self-hosted/.test(offSide.why),
    'CONTROL: a listed name with no suite and no family is still "not a heavy suite"; a family part off the self-hosted side is named');
  // the rule through its own shapes — ASSEMBLED, so this file's text runs none of them (THE TIER RULE reads it too)
  const P_ = { cx: ['co', 'dex'].join(''), oc: ['open', 'code'].join(''), bw: ['bw', 'rap'].join(''), rc: ['rcl', 'one'].join(''), fz: '/dev/' + 'fuse', cv: ['command', '-v'].join(' '), xs: ['startX', 'Server'].join('') };
  const H = (code, row = {}) => C.hostOf(row, code);
  ok(H(`const p = spawn('${XP}', ['start', ':9']);`).host === 'desktop' && H(`await D.${P_.xs}({ bin: 'X' });`).host === 'desktop',
    'NEG: a suite whose code names a desktop program (or starts an X server through desktop-display) is desktop');
  ok(H(`execSync('${P_.cv} ${P_.cx}');`).programs.join() === P_.cx && H(`spawn('${P_.oc}', ['serve']);`).programs.join() === P_.oc && H(`dm.open({ cmd: '${P_.bw}' });`).programs.join() === P_.bw
    && H(`const R = path.join(repo, 'data/bin/${P_.rc}');`).programs.join() === P_.rc && H(`fs.existsSync('${P_.fz}')`).programs.join() === P_.rc && H(`execSync('${P_.cv} ${P_.cx}');`).host === 'binary',
    'NEG: a binary by a probe, a literal command, a cmd: field, a path ending in it, /dev/fuse — binary');
  const cmt = H(`// no ${XP} on this box\nconst a = 1;`);
  ok(cmt.host === 'hosted' && cmt.mentions.includes(XP) && H(`effortDisplay('${P_.cx}', 'ultra'); const m = { backend: '${P_.oc}' };`).host === 'hosted',
    'NON-HITS: a program named only in a comment, a harness id, a backend name — hosted (the design census\'s over-reads)');
  ok(H('', { host: 'desktop', hostWhy: 'reaches it through src/desktop-display.js' }).host === 'desktop'
    && /toward the self-hosted side only/.test(H(`spawn('${XP}');`, { host: 'hosted' }).problems.join()) && H(`spawn('${XP}');`, { host: 'hosted' }).host === 'desktop'
    && /without a hostWhy/.test(H('', { host: 'binary' }).problems.join()) && /none of/.test(H('', { host: 'laptop', hostWhy: 'x' }).problems.join()),
    'a DECLARED host moves a suite toward the self-hosted side only; \'hosted\' over a derived verdict, a reasonless or unknown host is a problem (and moves nothing)');
  for (const [n, h] of [['test-desktop-xpra-window-open', 'desktop'], ['test-opencode-s9', 'binary'], ['test-node-bootstrap', 'binary'], ['test-channels-i18n', 'hosted'], ['test-toast-pass-through', 'hosted']]) {
    ok(plan.verdicts.get(n) && plan.verdicts.get(n).host === h, `CONTROL: ${n} is ${h} (${plan.verdicts.get(n) && (plan.verdicts.get(n).programs.join(',') || 'names none it runs')})`);
  }
  // THE HANDED DOORS (主开发 r7567 / r7572, lane bl-ci): a heavy suite whose code opens a door no runner hands by itself says so in its
  // row (`handed` + `handedWhy`) — the range's self-hosted list selects it and the push road asks a box row or a no-road line for it.
  // An opener without its field, a stale field, a door outside the table: each RED by name. Every door's shape below is ASSEMBLED —
  // this file's own text opens none (the kill-law ring, §113's caller census and THE TIER RULE read it too).
  { const hp = C.handedPlan(heavy, { sourceOf: srcOf }), by = (d) => hp.byDoor[d] || [];
    console.log(`    doors: ${C.DOORS.map((d) => `${d.door} ${by(d.door).length} (${d.road})`).join(' · ')}`);
    ok(!hp.problems.length, `every heavy suite that opens a door names it in its row (handed + handedWhy) — no stale field, no door outside the table${hp.problems.length ? ' — RED: ' + hp.problems.join(' | ') : ''}`);
    ok(by('driver').length >= 20 && by('cli-fence').length >= 5 && by('vendor-turn').length >= 1 && by('kernel').length >= 1 && by('docker').length >= 2 && by('ssh-machine').length >= 1,
      `non-vacuous: the doors are opened where the .429 proof found them (${C.DOORS.map((d) => `${d.door} ${by(d.door).length}`).join(', ')})`);
    // the .429 proof's twelve «ran no leg there» names (主开发 r7566): each carries its road now
    const TWELVE = ['app-install', 'browser-bind-stall', 'browser-daemon', 'browser-dialog-chrome', 'browser-environment-measure', 'browser-live-fit', 'browser-paired-scope', 'browser-resources', 'browser-share', 'graduate-dial', 'sign-in-notice-cli', 'vault-focus-pin-kernel'].map((n) => 'test-' + n);
    const cls12 = TWELVE.map((n) => [n, C.handedClassOf(SUITES.find((s) => s.name === n))]);
    ok(cls12.every(([, c]) => !!c), `the twelve the .429 verdict named each carry their road: ${cls12.map(([n, c]) => `${n.slice(5)} ${c}`).join(', ')}`);
    const clsOf = (n) => C.handedClassOf(SUITES.find((s) => s.name === n)) || '';
    ok(C.DOORS.map((d) => `${d.door}=${d.road}`).join() === 'driver=box,cli-fence=by-word,vendor-turn=never,kernel=by-word,docker=box,ssh-machine=box' && C.DOORS.every((d) => C.HANDED_ROADS.includes(d.road))
      && by('cli-fence').every((n) => /^(by-word|never):/.test(clsOf(n))) && by('kernel').every((n) => clsOf(n).startsWith('by-word:')) && by('vendor-turn').every((n) => clsOf(n).startsWith('never:'))
      && clsOf('test-stdout-registry') === 'never:cli-fence+vendor-turn',
      'THE LAW in the table: the driver, docker and the ssh machine to the box; the fence and the kernel BY WORD; a REAL turn of the vendor\'s program NEVER (主开发 r7589: test-stdout-registry\'s wire leg — the suite partial by law)');
    const { REAL_DRIVER_RE } = await import('./lib/ends-by-identity.mjs');
    ok(C.DOORS[0].door === 'driver' && C.DOORS[0].re.source === REAL_DRIVER_RE.source, 'the driver\'s door IS the kill-law census\'s ring (the same three shapes, one definition)');
    const Q = "'", OPEN = {
      driver: `import { ${['DRI', 'VER'].join('')} } from ${Q}${['.', '/scratch', '.mjs'].join('')}${Q};`,
      'cli-fence': `const c = ${['handed', 'Cli', 'Candidates'].join('')}('claude');`,
      kernel: `const K = process.env.${['VIBESPACE', 'FOCUS', 'PIN', 'KERNEL'].join('_')};`,
      docker: `spawnSync(${Q}${['dock', 'er'].join('')}${Q}, ['info']);`,
      'ssh-machine': `const H = process.env.${['T', 'HOST'].join('_')};`,
      'vendor-turn': `execFileSync(process.execPath, [path.join(REPO, 'scripts/${['probe', 'claude', 'stdout'].join('-')}.mjs')]);`,
    };
    const HD = (code, row = {}) => C.handedOf(row, code);
    const per = Object.entries(OPEN).map(([d, code]) => [d, HD(code), HD(code, { handed: d, handedWhy: 'what it reaches, through what' })]);
    ok(per.length === C.DOORS.length && per.every(([d, bare, kept]) => bare.opens.join() === d && bare.problems.length === 1 && bare.problems[0].includes(`opens the ${d} door`) && !kept.problems.length && kept.cls === C.handedClassOf({ handed: d })),
      `CONTROL, per door: an opener with no field is RED by name (${per.map(([d, b]) => `${d} ${b.problems.length}`).join(', ')}); the same code with its field and its reason is quiet`);
    ok(Object.values(OPEN).every((code) => !HD(`// ${code}\nconst a = 1;`).opens.length && !HD(`/* ${code} */\nconst a = 1;`).problems.length),
      'NON-HIT: a door named only in a comment opens nothing (quiet)');
    ok(/a stale field/.test(HD('const a = 1;', { handed: 'docker', handedWhy: 'x' }).problems.join()) && /no door of the table/.test(HD('', { handed: 'laptop', handedWhy: 'x' }).problems.join())
      && /without a handedWhy/.test(HD(OPEN.docker, { handed: 'docker' }).problems.join()) && HD('', { handed: 'laptop', handedWhy: 'x' }).cls === null,
      'CONTROL: a stale field (its code opens no such door), a door outside the table, a field without its reason — each RED; a name outside the table prints no class');
    ok(C.handedClassOf({ handed: 'driver' }) === 'handed:driver' && C.handedClassOf({ handed: 'kernel' }) === 'by-word:kernel' && C.handedClassOf({ handed: ['docker', 'cli-fence'] }) === 'by-word:docker+cli-fence'
      && C.handedClassOf({ handed: ['cli-fence', 'vendor-turn'] }) === 'never:cli-fence+vendor-turn' && C.handedClassOf({}) === null,
      'the class a row prints: «handed:<door>» on the box road, «by-word:<doors>» when any door is by word, «never:<doors>» when any door is never run, none without a field');
  }
  // THE PUSH ROAD's HANDED ROWS (主开发 r9464 / r9477, lane bl-ci): the road's earlier-tip rule asks --list-affected with --host set to
  // the class --self-hosted printed; a handed class is asked AS WHAT IT IS (exact match), the rest still refused by name
  {
    const H = (n, handed) => ({ name: `test-h-${n}`, tier: 'heavy', ...(handed ? { handed, handedWhy: 'what it reaches, through what' } : {}) });
    const rows = [H('drv', 'driver'), H('drv2', 'driver'), H('two', ['driver', 'docker']), H('dock', 'docker'), H('ssh', 'ssh-machine'), H('fence', 'cli-fence'), H('kern', 'kernel'), H('plain', null)];
    const listedBy = (F, want) => F(rows, want).map((s) => s.name.slice(7)).join(',');
    const L = { driver: listedBy(C.hostFilter, 'handed:driver'), two: listedBy(C.hostFilter, 'handed:driver+docker'), docker: listedBy(C.hostFilter, 'handed:docker'), ssh: listedBy(C.hostFilter, 'handed:ssh-machine') };
    console.log(`    the push road's handed classes, each asked as what it is, listed: handed:driver → ${L.driver}; handed:driver+docker → ${L.two}; handed:docker → ${L.docker}; handed:ssh-machine → ${L.ssh}`);
    ok(L.driver === 'drv,drv2' && L.two === 'two' && L.docker === 'dock' && L.ssh === 'ssh',
      'a handed class asked AS WHAT IT IS lists exactly its rows — a row of two doors never stands for a row of one (handed:driver leaves «two» out), nor the reverse (handed:driver+docker leaves «drv» out)', L);
    const refusedBy = (want) => { try { C.hostFilter(rows, want); return null; } catch (e) { return String(e.message); } };
    const R = { byWord: refusedBy('by-word:cli-fence'), never: refusedBy('never:vendor-turn'), noDoor: refusedBy('handed:nosuch'), notBox: refusedBy('handed:kernel'), empty: refusedBy('handed:'), malformed: refusedBy('handed:driver+'), noRunner: refusedBy('laptop') };
    ok(/coordinator's word/.test(R.byWord || '') && /partial by law/.test(R.never || '') && /no door of the table/.test(R.noDoor || '') && /not the box/.test(R.notBox || '') && /handed:<door>/.test(R.empty || '') && /handed:<door>/.test(R.malformed || '') && /--host wants/.test(R.noRunner || ''),
      'still REFUSED, each by its words: by-word:… (the coordinator\'s word only), never:… (partial by law), a door outside the table, a door whose road is not the box, an empty class, a malformed one, a name that is no runner', R);
    const cliR = (args) => spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), ...args], { cwd: REPO, encoding: 'utf-8', env: { ...process.env, ...GIT_ENV } });
    const askOk = cliR(['--list-affected', '--range=HEAD..HEAD', '--host=handed:driver']), askBy = cliR(['--list-affected', '--range=HEAD..HEAD', '--host=by-word:cli-fence']);
    ok(askOk.status === 0 && askBy.status === 2 && /coordinator's word/.test(askBy.stderr || ''),
      `the road's own question at the CLI: --list-affected --host=handed:driver answers (exit ${askOk.status}); --host=by-word:cli-fence exits ${askBy.status} with its words`, { ok: (askOk.stderr || '').slice(-300), by: (askBy.stderr || '').slice(-300) });
    // RED: a copy of ci.mjs without the new branch — today's refusal of every handed class (the eighteen rows of .436's cut worded by hand)
    const CISRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), BRANCH = '  if (isHandedClass(want)) {   // r9477';
    const OLD = CISRC.split(BRANCH).length === 2 ? await import(pathToFileURL(mutantCopies('ci-handed-host', REPO).write('scripts/ci.mjs', CISRC.replace(BRANCH, '  if (false) {   // r9477'), 'no-handed-branch', { esm: true })).href) : null;
    let oldWords = null; try { OLD && OLD.hostFilter(rows, 'handed:driver'); } catch (e) { oldWords = String(e.message); }
    ok(!!OLD && /--host wants/.test(oldWords || ''), `RED (a copy of ci.mjs without the handed branch): handed:driver is refused as no runner («${(oldWords || '').slice(0, 90)}») — the leg above goes red on it`);
  }
  // the hosted half: THE SHARD LAW (主开发 r9739 / r9742, lane bl-ci, 2026-12-07 — hosted run 47773300761 lost heavy 4/7 and 7/7 to
  // the runner's 60-min cut, no verdict, no log): the hosted shards are PACKED by each one's NEED — the job's setup, its suites over
  // the lanes, its serial group, its longest suite once more (a red's second try) — and EVERY need fits inside the job's own bound,
  // read from ci.yml and STATED HERE: 60 min. A suite's time is the larger of the checked-in runner time (scripts/fixtures/
  // ci-shard-timings.json, refreshed from each hosted run's first tries) and its row's «· N s»; a suite with neither is red, never 0.
  const tm = C.shardTimings(REPO);
  const hosted = plan.hosted;
  const WF = readR('.github/workflows/ci.yml'), BOUND = C.workflowHeavyBoundAt(WF), N = (C.workflowShardsAt(WF) || {}).n || 0;
  ok(BOUND === 60, `the heavy-shards job's own bound, read from ci.yml, is the 60 min this census states (read ${BOUND}) — a bound moved there is red here until this statement moves with it, never in silence`);
  ok(C.workflowHeavyBoundAt(WF.replace(/(\n  heavy-shards:\n[\s\S]*?\n    timeout-minutes: )60\n/, '$175\n')) === 75 && C.workflowHeavyBoundAt('jobs:\n  fast:\n    timeout-minutes: 25\n    steps:\n') === null,
    'CONTROL: the reader reads a raised bound (75), so the statement above goes red on it; a workflow with no heavy-shards job states none');
  ok(!!tm && hosted.every((s) => C.shardTimeOf(s, tm) !== null), `every hosted suite has a time on the runner — the file's, or its row's «· N s» (${tm ? hosted.filter((s) => s.name in tm).length : 0} of ${hosted.length} in the file)`);
  const lp = C.heavyShardPlan(hosted, N, { sourceOf: srcOf, timings: tm || {} });
  const law = C.shardLawFindings(lp, BOUND * 60000);
  for (const l of law.table) console.log('    ' + l);
  if (law.long.length) console.log(`    split candidates (over ${C.HEAVY_LONG_SUITE_MS / 60000} min on the runner — printed, never red): ${law.long.join(', ')}`);
  const needMax = (p) => Math.max(...p.needs.map((x) => x.ms)), minOf = (ms) => (ms / 60000).toFixed(1);
  ok(N > 0 && !law.bad.length, `THE SHARD LAW: each of the ${N} hosted shards needs at most ${BOUND} min — the setup ${C.HEAVY_SHARD_SETUP_MS / 60000} min + its suites over ${C.HEAVY_SHARD_LANES} lanes + its serial group + its longest once more: the worst ${N ? minOf(needMax(lp)) : '?'} min${law.bad.length ? ' — ' + law.bad.join(' | ') : ''}`);
  ok(!C.shardCensus(hosted, lp.shards, lp.serial).length && lp.serial.every((n) => lp.shards[0].some((s) => s.name === n)) && lp.shards.every((x) => x.length),
    `${N} hosted shards (packed by need): ${lp.shards.map((x) => x.length).join(' + ')} = ${hosted.length}, each once, the serial group (${lp.serial.join(', ')}) whole in shard 1`);
  ok(needMax(lp) / Math.min(...lp.needs.map((x) => x.ms)) < 1.1, `the packing balances the needs: ${lp.needs.map((x) => minOf(x.ms)).join(' / ')} min (max/min < 1.1)`);
  const judged = (p) => ({ ...p, needs: p.shards.map((list) => C.shardNeedOf(list, { serial: p.serial, timeOf: lp.timeOf })), untimed: [], timeOf: lp.timeOf });
  // RED (r9742's leg): TONIGHT's PLAN — the packing as it ran (LPT by the file's sums, seven shards), under the times as refreshed
  const tonight = judged(C.shardPlan(hosted, 7, { sourceOf: srcOf, timings: tm || {} })), tonightBad = C.shardLawFindings(tonight, BOUND * 60000).bad;
  ok(tonightBad.length >= 1, `RED: tonight's plan (LPT by the file's sums, 7 shards) under the refreshed times breaks the law — ${tonightBad.length} shard(s) over ${BOUND} min, the worst ${minOf(needMax(tonight))} min`);
  const eight = C.heavyShardPlan(hosted, 8, { sourceOf: srcOf, timings: tm || {} });
  ok(!C.shardLawFindings(eight, BOUND * 60000).bad.length, `GREEN: eight shards packed by need hold it — the worst ${minOf(needMax(eight))} min`);
  const fnv = judged(C.shardPlan(hosted, N, { sourceOf: srcOf }));
  ok(needMax(fnv) > needMax(lp), `CONTROL: the name-hash split of the same set needs more (the worst ${minOf(needMax(fnv))} min vs ${minOf(needMax(lp))})`);
  const sp = (p) => p.shards.map((x) => x.map((y) => y.name).sort().join()).join('|');
  ok(sp(C.heavyShardPlan([...hosted].reverse(), N, { sourceOf: srcOf, timings: tm || {} })) === sp(lp), 'the SAME table and times give the SAME split (every matrix job agrees) — not a function of the table order');
  const grown = C.heavyShardPlan([...hosted, { name: 'test-zz-added-suite', tier: 'heavy' }], N, { sourceOf: srcOf, timings: tm || {} });
  ok(grown.shards.every((x, k) => lp.shards[k].every((y) => x.some((z) => z.name === y.name))), 'a suite with NO time takes its name-hash slot and moves no timed one…');
  ok(C.shardLawFindings(grown, BOUND * 60000).bad.some((x) => x.startsWith('test-zz-added-suite: no runner time')), '…and is RED by name: no runner time and no «· N s», it would count 0 s (never nought)');
  // a suite's time: the file's, or its row's STATEMENT when larger — never statedMsOf's fallback to a why's first number
  const W = { name: 'test-zz-w', why: 'chrome — a leg that once ran 1080 s before its split' };
  ok(C.statementMsOf(W) === null && C.statedMsOf(W) === 1080000 && C.shardTimeOf(W, { 'test-zz-w': 20000 }) === 20000
    && C.shardTimeOf({ name: 'test-zz-s', why: 'chrome · 90 s' }, { 'test-zz-s': 20000 }) === 90000 && C.shardTimeOf({ name: 'test-zz-n', why: 'none' }, {}) === null,
    'a suite\'s runner time: the larger of the file\'s and its row\'s «· N s»; a why\'s first number that is no statement («ran 1080 s») is not read; neither ⇒ null');
  // THE REFRESH (r9742 (7)): a time rises on ONE reading; it is lowered only on TWO, both below it — a refresh never makes a red green by itself
  const RF = C.refreshShardTimes({ a: 100, b: 100, c: 100, d: 100 }, { a: [150], b: [60], c: [60, 70], e: [5] });
  ok(RF.ms.a === 150 && RF.ms.b === 100 && RF.ms.c === 70 && RF.ms.d === 100 && RF.ms.e === 5 && RF.lowered.length === 1 && RF.lowered[0].readings.join() === '60,70' && RF.kept.length === 1 && RF.kept[0].name === 'b' && RF.added.join() === 'e',
    'the refresh: raised on one reading (a 100 → 150); ONE reading lower is kept (b stays 100); TWO readings lower it to the larger (c 100 → 70, said with 60 and 70); an unread suite keeps its time (d); a new one is added (e)');
  // B-9ab7 THE IN-SHARD ORDER ON A FRESH RUNNER: no markers there, so the order is the checked-in times (markers win per suite), else
  // the time the row states — never the table position for a suite that has a time anywhere
  { const has = typeof C.orderTimings === 'function' && typeof C.statedMsOf === 'function';
    ok(has, 'the heavy gate\'s order has its times door (orderTimings + statedMsOf)');
    const OT = has ? C.orderTimings : (m) => ({ ...(m || {}) });
    const fx = ['a', 'b', 'c', 'd'].map((name) => ({ name, tier: 'heavy', why: name === 'd' ? 'slow — 1200 s alone' : 'slow — 1 s' })), times = { a: 900e3, b: 10e3, c: 500e3 };
    const statedFx = Object.fromEntries(fx.map((s) => [s.name, has ? C.statedMsOf(s) : null]).filter(([, ms]) => ms !== null));
    const ordOf = (timings) => C.scheduleLanes(fx, { timings }).parallel.map((s) => s.name).join();
    ok(ordOf(OT({}, times, statedFx)) === 'd,a,c,b', `a fresh runner (no marker) starts the LONGEST first: the checked-in times, and a suite with none by the time its row states (d, 1200 s) — ${ordOf(OT({}, times, statedFx))}`);
    ok(ordOf(times) !== ordOf({}) && ordOf({}) === 'd,c,b,a', `CONTROL — markers only, the base: the table read backwards (${ordOf({})}), the 900 s suite LAST`);
    ok(ordOf(OT({ b: 2000e3 }, times, statedFx)) === 'b,d,a,c' && has && C.statedMsOf({ why: 'chrome — ~503 s measured' }) === 503000 && C.statedMsOf({ why: 'a 50 ms census over every row · 45 s' }) === 45000 && C.statedMsOf({ why: 'in-process · 250 ms' }) === 250 && C.statedMsOf({ why: 'a census over 2.369.403\'s rows' }) === null,
      'a suite\'s own marker time wins; statedMsOf reads a why\'s «· N s» statement, else its first «N ms | s | min» (a version number is no time)');
    const lead = lp.shards.map((sh) => {
      const statedSh = Object.fromEntries(sh.map((s) => [s.name, has ? C.statedMsOf(s) : null]).filter(([, ms]) => ms !== null));
      const par = C.scheduleLanes(sh, { timings: OT({}, tm || {}, statedSh), sourceOf: srcOf }).parallel;
      const t = (s) => ((tm || {})[s.name] ?? statedSh[s.name] ?? 0);
      const want = [...par].sort((x, y) => t(y) - t(x)).slice(0, 2).map((s) => s.name).sort().join(), got = par.slice(0, 2).map((s) => s.name).sort().join();
      return { want, got };
    });
    ok(lead.every((l) => l.want === l.got), `on a fresh runner every hosted shard STARTS its TWO longest (checked-in times, else the row's): ${lead.map((l) => l.got.replace(/test-/g, '')).join(' | ')}`);
    const ci = readR('scripts/ci.mjs');
    ok(/const plan = scheduleLanes\(heavy, \{ timings: orderTimings\(previousTimings\(dir\), shardTimings\(runRoot\), stated\),/.test(ci) && /const stated = Object\.fromEntries\(heavy\.map\(\(s\) => \[s\.name, statedMsOf\(s\)\]\)/.test(ci),
      'WIRING: the heavy gate orders its lanes by the markers, else the tree\'s checked-in runner times, else the rows\' stated times'); }
  // the two runners together: the hosted shards + the self-hosted batch = the tier, each suite once
  const together = [...lp.shards.flat().map((s) => s.name), ...names(plan.self)];
  ok(together.length === heavy.length && new Set(together).size === heavy.length, `the ${N} hosted shards + the desktop batch run ${together.length} = the ${heavy.length} heavy suites, each exactly once`);
  const wf = readR('.github/workflows/ci.yml');
  const hostedRun = /node scripts\/ci\.mjs --heavy --dirty-ok --host=hosted --shard \$\{\{ matrix\.shard \}\}\/8/;
  ok(hostedRun.test(wf) && /shard:\s*\[1, 2, 3, 4, 5, 6, 7, 8\]/.test(wf) && /branches: \[master, 'ci\/\*\*'\]/.test(wf), 'ci.yml runs the HOSTED half as 8 shards — THE SHARD LAW\'s eight (r9742) — and a ci/** push gets the same mirror');
  ok(!hostedRun.test(wf.replace('--host=hosted ', '')), 'CONTROL: a workflow without --host=hosted fails that census (it would rerun the self-hosted suites as skips)');
  // the hub's LOAD RULE: 4 lanes, forced or not; only a second machine's run goes past it
  ok(C.HUB_MAX_LANES === 4 && C.laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: '8' } }) === 4 && C.laneCount({ cpus: 128, env: {} }) === 4
    && C.laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: '3' } }) === 3 && C.laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: '8', VIBESPACE_CI_REMOTE_RUN: 'r1' } }) === 8,
    'the hub\'s LOAD RULE: at most 4 lanes even when VIBESPACE_CI_LANES asks 8; a second machine\'s run (VIBESPACE_CI_REMOTE_RUN) takes its 8');
  const at = (h) => new Date(2026, 9, 14, h, 30);
  ok(/--allow-hub-full/.test(C.hubFullRefusal({ full: true, env: {}, now: at(13) }) || '') && C.hubFullRefusal({ full: true, env: {}, now: at(7) }) !== null
    && C.hubFullRefusal({ full: true, env: {}, now: at(23) }) !== null && C.hubFullRefusal({ full: true, env: {}, now: at(6) }) === null && C.hubFullRefusal({ full: true, env: {}, now: at(0) }) === null,
    'a FULL tier on the hub by day (07:00–24:00 local) is refused, naming --allow-hub-full; at night it runs');
  ok([C.hubFullRefusal({ full: false, env: {}, now: at(13) }), C.hubFullRefusal({ full: true, allow: true, env: {}, now: at(13) }), C.hubFullRefusal({ full: true, env: { VIBESPACE_CI_REMOTE_RUN: 'r' }, now: at(13) }), C.hubFullRefusal({ full: true, env: { GITHUB_ACTIONS: 'true' }, now: at(13) })].every((x) => x === null),
    'NON-HITS: a scoped run, --allow-hub-full, a second machine\'s run, a hosted runner');
  const ciSrc = readR('scripts/ci.mjs');
  const gateAt = ciSrc.indexOf('hubFullRefusal({ full: !only && !shard && !host && !range'), lockAt = ciSrc.indexOf('const held = acquireMachineLock(lockPath');
  ok(gateAt > 0 && lockAt > gateAt && /if \(dayNo && range\) \{ scope = 'affected'/.test(ciSrc),
    'the gate refuses at t=0 (before the machine lock / a build); the push launcher runs the AFFECTED tier by day instead of a due FULL one');
  // a lane's private env (the desktop batch's VIBESPACE_CI_LANE_ROOT)
  const LR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-gate-lane-'));
  try {
    const base = { PATH: '/bin', HOME: '/home/real', DISPLAY: ':0', WAYLAND_DISPLAY: 'w-0', DBUS_SESSION_BUS_ADDRESS: 'unix:path=/run/user/1000/bus', XDG_RUNTIME_DIR: '/run/user/1000' };
    const e = C.laneEnv(3, { root: LR, env: base });
    ok(e.HOME === path.join(LR, 'lane-3', 'home') && e.XDG_RUNTIME_DIR === path.join(LR, 'lane-3', 'run') && (fs.statSync(e.XDG_RUNTIME_DIR).mode & 0o777) === 0o700
      && !('DISPLAY' in e) && !('WAYLAND_DISPLAY' in e) && !('DBUS_SESSION_BUS_ADDRESS' in e) && e.PATH === '/bin',
      'a lane\'s env: its own HOME + XDG_RUNTIME_DIR (0700), no DISPLAY, and never the caller\'s session bus when its own is not up');
    fs.writeFileSync(path.join(LR, 'lane-3', 'run', 'bus'), '');
    ok(C.laneEnv(3, { root: LR, env: base }).DBUS_SESSION_BUS_ADDRESS === 'unix:path=' + path.join(LR, 'lane-3', 'run', 'bus') && C.laneEnv(1, { root: '', env: base }) === base,
      '…its own bus once up; with no lane root the env is the caller\'s, untouched');
  } finally { fs.rmSync(LR, { recursive: true, force: true }); }
  // the CLI: --hosts prints the partition + the diff; a bad --host is a loud exit 2 (never a run of nothing)
  const cli = (args) => spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), ...args], { cwd: REPO, encoding: 'utf-8', env: { ...process.env, ...GIT_ENV } });
  const hr = cli(['--hosts']);
  ok(hr.status === 0 && new RegExp(`hosts: ${heavy.length} heavy suites = ${plan.desktop.length} desktop \\+ ${plan.binary.length} binary`).test(hr.stdout) && /the design's census \(q-038, 67 names\)/.test(hr.stdout)
    && /\ndoors: driver \d+ \(box\) · cli-fence \d+ \(by-word\) · vendor-turn \d+ \(never\) · kernel \d+ \(by-word\) · docker \d+ \(box\) · ssh-machine \d+ \(box\)/.test(hr.stdout),
    '`ci.mjs --hosts` prints the partition, the design diff and the doors with their roads (exit 0)');
  ok(cli(['--heavy', '--host=laptop', '--shard', '1/6', '--dry-run']).status === 2, '--host=laptop is a loud exit 2');
  // ONE slice through the CLI is enough to hold it to the in-process split above (the partition is asserted there)
  const d4 = cli(['--heavy', '--host=hosted', '--shard', `4/${N}`, '--dry-run']);
  const listed4 = d4.status === 0 ? d4.stdout.split('\n').filter((l) => /^  test-/.test(l)).map((l) => l.trim()) : [];
  ok(listed4.length > 20 && listed4.slice().sort().join() === names(lp.shards[3]).sort().join() && /\(--host=hosted\) — the shard law: need \d+\.\d min/.test(d4.stdout),
    `--heavy --host=hosted --shard 4/${N} --dry-run lists exactly slice 4 of the need-packing (${listed4.length} suites), its need said — the matrix job and this gate cut the same split`);
  { // THE REFRESH's CLI (--dry-run reads the tree's file and writes nothing): two readings below a suite's time lower it, said with both; one is kept
    const tmd = mktmp('shard-refresh'), pick = hosted.map((s) => s.name).find((n) => tm && tm[n] >= 60000);
    const lg = (k, ms) => { const f = path.join(tmd, `run${k}.log`); fs.writeFileSync(f, `2026-12-07T08:00:00.0000000Z   ✓ ${pick} (${ms}ms) [lane 1] — ALL PASS (3)\n`); return f; };
    const before = readR('scripts/fixtures/ci-shard-timings.json'), half = Math.round(tm[pick] / 2);
    const two = cli(['--shard-timings', lg(1, half), lg(2, half + 1000), '--dry-run']), one = cli(['--shard-timings', lg(3, half), '--dry-run']);
    ok(new RegExp(`lowered ${pick}: \\d+ s → \\d+ s on the readings \\d+ s, \\d+ s`).test(two.stdout) && new RegExp(`kept ${pick} at \\d+ s: 1 reading lower`).test(one.stdout)
      && /the hosted shards under these times/.test(two.stdout) && readR('scripts/fixtures/ci-shard-timings.json') === before,
      `--shard-timings <logs> --dry-run: two readings below ${pick}'s time lower it, said with both; one is kept; each shard's need said; the file is not written`, { two: two.stdout.slice(0, 600), one: one.stdout.slice(0, 600) });
  }
}

// ── §8e THE JOB's DEADLINE (主开发 r9739 / r9742 (10), lane bl-ci, 2026-12-07): a hosted shard ends INSIDE its bound, by its own word ──
console.log('\n§8e the job\'s deadline — the step stops before the runner cuts it: no new suite past the stop, no second try without room, OUT OF TIME is red');
{
  const C = await import('./ci.mjs');
  // PURE, the clock handed in (never a real wait)
  const dl = C.jobDeadlineOf({ t0: 1000, boundMin: 60 }), at = (min) => 1000e3 + min * 60000;
  ok(!!dl && dl.stopAtMs === at(60) - C.HEAVY_DEADLINE_ROOM_MS && C.jobDeadlineOf({ t0: '', boundMin: 60 }) === null && C.jobDeadlineOf({ t0: 1000, boundMin: null }) === null,
    `the deadline: the job's start (VS_CI_JOB_T0) + its bound − ${C.HEAVY_DEADLINE_ROOM_MS / 60000} min for the upload; no start or no bound ⇒ none (a run off the runner)`);
  const a = C.deadlineSays(dl, at(30), 10 * 60000), b = C.deadlineSays(dl, at(50), 10 * 60000), c = C.deadlineSays(dl, at(57));
  ok(a.start && a.again && b.start && !b.again && !c.start && C.deadlineSays(null, at(99), 1e9).again,
    'at 30 min a red of 10 min is tried again; at 50 min it is not (7 min left); at 57 min no suite starts; with no deadline, always');
  const line = C.shardReadingLine({ job: 'heavy 4/8', nowMs: at(41), t0Ms: 1000e3, total: 69, done: [{ name: 'test-a', ms: 12000, tries: 1, ok: true }, { name: 'test-c', ms: 850000, tries: 2, ok: false }], running: [{ name: 'test-b', at: at(39) }] });
  ok(line === 'heavy 4/8 at 41 min of its job: 2 of 69 read (1 red); running test-b since 120 s; not started 66 — test-a 12 s, test-c 850 s×2 ✗',
    'the running reading: what ran (each suite\'s seconds, its try, a red), what runs since when, what has not started', line);
  // THE STEP, end to end on a stub repository (the real ci.mjs, a `node -e 0` build): a ci.yml stating the bound, a PLACED slow suite
  // (its runner time in the stub's own timings file) and the job's start handed in — never a real wait
  const stubRun = (tag, { t0Ago = null, red = false, place = null } = {}) => {
    const stub = stubGateRepo('deadline-' + tag);
    fs.mkdirSync(path.join(stub.root, '.github', 'workflows'), { recursive: true });
    fs.writeFileSync(path.join(stub.root, '.github', 'workflows', 'ci.yml'), 'jobs:\n  heavy-shards:\n    timeout-minutes: 60\n    steps:\n      - run: true\n');
    if (place) { fs.mkdirSync(path.join(stub.root, 'scripts', 'fixtures'), { recursive: true }); fs.writeFileSync(path.join(stub.root, 'scripts', 'fixtures', 'ci-shard-timings.json'), JSON.stringify({ ms: { [STUB_SLICE]: place } }) + '\n'); }
    if (red) fs.writeFileSync(path.join(stub.root, 'scripts', STUB_SLICE + '.mjs'), "console.log('  ✗ a planted red'); process.exit(1);\n");
    git(stub.root, ['add', '-A']); git(stub.root, ['commit', '-q', '-m', 'the deadline stub']);
    const mdir = mktmp('deadline-' + tag + '-m');
    const r = spawnSync(process.execPath, [path.join(stub.root, 'scripts', 'ci.mjs'), '--heavy', '--dirty-ok', '--markers=' + mdir, '--only=' + STUB_SLICE, '--lock=' + path.join(mdir, 'lock')],
      { cwd: stub.root, encoding: 'utf-8', env: { ...GIT_ENV, VS_CI_JOB_T0: t0Ago === null ? '' : String(Math.floor(Date.now() / 1000) - t0Ago * 60) } });
    return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
  };
  const late = stubRun('late', { t0Ago: 58 });
  ok(late.status === 1 && /HEAVY TIER OUT OF TIME/.test(late.out) && new RegExp(`not reached: ${STUB_SLICE}`).test(late.out) && !/npm run build/.test(late.out) && !new RegExp(`[✓✗] ${STUB_SLICE} `).test(late.out) && !/HEAVY (GATE|TIER) GREEN/.test(late.out),
    'past the stop (the job 58 min old, 3 min of room): no build, no suite — OUT OF TIME, exit 1 (red, never green), the suite named «not reached»', late.out.slice(-1500));
  const tight = stubRun('tight', { t0Ago: 10, red: true, place: 3600000 });
  ok(tight.status === 1 && new RegExp(`✗ ${STUB_SLICE}: no room for its second try`).test(tight.out) && !/retrying once/.test(tight.out) && new RegExp(`HEAVY (GATE|TIER) RED for \\w+ in \\d+s — failed: ${STUB_SLICE}`).test(tight.out),
    'a red whose runner time (placed: 60 min) passes the room left (47 min) is NOT tried again — red by name «no room for its second try»', tight.out.slice(-1500));
  const roomy = stubRun('roomy', { t0Ago: 10, red: true, place: 1000 });
  ok(/retrying once before calling it red/.test(roomy.out) && !/no room for its second try/.test(roomy.out), 'CONTROL: the same red with room (placed: 1 s) is tried again, as before', roomy.out.slice(-1500));
  const off = stubRun('off');
  ok(off.status === 0 && /HEAVY (GATE|TIER) GREEN/.test(off.out) && !/OUT OF TIME|the job's deadline/.test(off.out), 'CONTROL: a run with no job start handed in (off the runner) has no deadline and runs as before', off.out.slice(-1500));
}
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
