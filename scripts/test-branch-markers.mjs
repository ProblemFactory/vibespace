#!/usr/bin/env node
// NO COMMIT OF THE BRANCH CARRIES CONFLICT MARKERS (a clean final tree hides an unbisectable middle) — MOVED here from the heavy
// scripts/test-queue-steer.mjs section ⑫ (lane bl-chat-c, 主开发 r7321 / r7328 / r7333). That section ran a whole-tree `git grep`
// for EVERY commit of <remote master>..HEAD: on a clone whose remote ref stands still the range only grows (1032 commits on 11-21,
// 4101 on 12-01) and the heavy suite's seconds followed the calendar (697.6 s at 2948 commits, 879.5 s at 4097, against 900 s).
// It needs no browser and no hub: it judges the checkout's history.
//
// THE RANGE IS READ FROM HEAD's OWN HISTORY, NEVER FROM A REF (the law of r7328: a suite's reading never depends on the day it runs
// nor on how stale a ref is): from the CUT of the version the head stands on to HEAD. The newest commit that changes package.json's
// top-level "version" line cuts the head's version W; when W's release stands below the head (a commit whose subject begins «W: »)
// that cut is the bound, and the range is the release's own tail plus the commits on it (a lane's unit: a few); when it does not
// (a train after its cut, before its release) the bound is the cut before, and the range is that release's tail plus the whole train
// (the last trains: 189 and 247 commits). Either way it holds every commit a push of HEAD would add over the release it stands on.
// A clone whose remote ref is thousands behind, a fresh one, and a hosted job at a pushed head (where <ref>..HEAD is EMPTY and the
// release's road judged nothing) all read the SAME commits. A checkout whose needed cut is out of reach (a depth-1 clone) reads the head's
// own tree, and says so — never a leg that judges nothing. MEASURED (the kit's second machine, beside other runs, 12-02): the pass
// reads 28 commits in 1.5 s and a 247-commit train in 7.4 s, where the per-commit scan took 11.2 s and 129.3 s; over the 4103
// commits of the stale ref's range the pass alone took 186.7 s — the reason the range is bounded by the head's history.
//
// THE SAME JUDGMENT, A PASS NOT A GREP PER COMMIT: a commit of the range can carry a marker line in a file only if a boundary
// commit's tree carried one there or a commit of the range ADDED one (by induction on the first parent). So: one grep of each
// boundary tree (normally the bound alone), then ONE `git log -m -G` pass over the range (the commits whose patch adds or removes a
// marker line — normally none). The files those name are the only ones that can be dirty; when there are any, the list is rebuilt
// exactly as the per-commit scan printed it (every commit of the range whose tree carries a marker, with its files) by grepping
// ONLY those files at each commit — the red case's cost only. The paths judged: every text file but the top-level CHANGELOG.md.
//
// Legs: the detector and its negative control; the frozen 817550d4 markers (positive control, B-4075); a SCRATCH REPOSITORY with
// version cuts (released history that once carried a marker; a commit that ADDS one, one that carries it on, one that removes it, a
// marker in CHANGELOG.md, a merge whose resolution keeps one) — the pass prints the per-commit scan's list; RED: a copy that reads
// only the tip's tree; the bound reads the same range with a stale, a fresh and a pushed ref — RED: the release's road read three
// different ranges; after a cut whose release is not made the bound steps back — RED: the newest cut alone misses the train; a
// depth-1 clone reads the head's own tree; the pin that the heavy suite no longer holds the scan; then THIS checkout, its range and
// seconds printed.
// B-7e49 (主开发 r8916, lane bl-ci): THIS CHECKOUT's leg runs in the heavy twin scripts/test-branch-markers-checkout.mjs
// (BRANCH_MARKERS_CHECKOUT=1, this whole file): its cost is the real history's range — on a train every commit since the
// release's cut (816 in the probe a932617b5: the train 8d8c4b23d and two commits on it) — so the fast row judges the pass and the bound on its scratch repositories, each
// with its red, and the checkout's own range is read in the heavy tier, the leg moved verbatim.
// Run: node scripts/test-branch-markers.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of its code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gitEnvFrom } from './git-env.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GIT_ENV = gitEnvFrom(process.env);
const CHECKOUT = process.env.BRANCH_MARKERS_CHECKOUT === '1';   // B-7e49: the heavy twin reads THIS checkout's range
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (typeof name !== 'string') throw new TypeError(`ok(): the name is a ${typeof name} — swapped arguments (B-1747: a swap is a crash, never a green leg)`); if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${extra !== undefined ? `\n      ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`); } };

const PATTERN = '^(<<<<<<< |>>>>>>> )';           // `=======` alone is ordinary prose (CHANGELOG rules, setext headings)
const MARKER = /^(<<<<<<< |>>>>>>> )/m;
const PATHS = ['--', '.', ':(exclude)CHANGELOG.md'];
const VERSION_LINE = '^  "version": ';
const gitIn = (cwd, env = GIT_ENV) => (args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

/** `git grep -I -l` of one commit's tree → its dirty files. Status 1 is «none»; any other failure THROWS (a scan that cannot run
 *  must never read as clean). */
function grepFiles(cwd, env, rev, paths = PATHS) {
  const r = spawnSync('git', ['grep', '-I', '-l', '-E', PATTERN, rev, ...paths], { cwd, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status === 1 && !r.stderr.trim()) return [];
  if (r.status !== 0) throw new Error(`git grep at ${rev}: status ${r.status} ${r.error ? r.error.message : ''} ${(r.stderr || '').slice(0, 300)}`);
  return r.stdout.split('\n').filter(Boolean).map((l) => l.slice(l.indexOf(':') + 1));
}

/** THE BOUND, from the head's own history (reads no ref): the two newest commits whose package.json patch touches the top-level
 *  "version" line; the newest cuts the head's version W. When a commit from that cut to HEAD (the cut included) has a subject
 *  beginning «W: » — W's release — the head stands on it and that cut is the bound; otherwise the head is after the cut and before
 *  its release, and the bound is the cut before. → { bound: <sha> | null (out of reach), why } */
function findBound(git) {
  let cuts = [];
  try { cuts = git(['log', '-G', VERSION_LINE, '--format=%H', '-2', 'HEAD', '--', 'package.json']).split('\n').filter(Boolean); } catch { cuts = []; }
  if (!cuts.length) return { bound: null, why: 'no version cut in reach' };
  let version = '';
  try { version = String(JSON.parse(git(['show', 'HEAD:package.json'])).version || ''); } catch { version = ''; }
  const subjects = [git(['log', '-1', '--format=%s', cuts[0]]), ...git(['log', '--format=%s', `${cuts[0]}..HEAD`]).split('\n')].map((s) => s.trim());
  if (version && subjects.some((s) => s.startsWith(`${version}: `))) return { bound: cuts[0], why: `the cut of ${version}, its release below the head` };
  if (cuts.length === 2) return { bound: cuts[1], why: `the cut before ${version || 'the head\'s version'}'s, whose release is not made yet` };
  return { bound: null, why: 'the cut before the head\'s is out of reach' };
}

/** THE PER-COMMIT SCAN (the release's road, kept as the reference the pass must equal on a small repository): every commit of
 *  base..head, its whole tree grepped → { commits, dirty: [`<sha8> → files`] } */
function scanEach(cwd, env, base, head = 'HEAD') {
  const commits = gitIn(cwd, env)(['rev-list', `${base}..${head}`]).split('\n').filter(Boolean);
  const dirty = [];
  for (const c of commits) { const files = grepFiles(cwd, env, c); if (files.length) dirty.push(`${c.slice(0, 8)} → ${files.join(', ')}`); }
  return { commits: commits.length, dirty };
}

/** THE PASS over bound..head (no bound: the head's own tree) → { commits, dirty, candidates, mode } */
function scanPass(cwd, env, bound, head = 'HEAD') {
  const git = gitIn(cwd, env);
  const headSha = git(['rev-parse', '--verify', `${head}^{commit}`]).trim();
  const own = (mode) => { const files = grepFiles(cwd, env, headSha); return { commits: 0, dirty: files.length ? [`${headSha.slice(0, 8)} → ${files.join(', ')}`] : [], candidates: 0, mode }; };
  if (!bound) return own('the head\'s own tree (its version\'s cut out of reach)');
  const walk = git(['rev-list', '--boundary', `${bound}..${headSha}`]).split('\n').filter(Boolean);
  const commits = walk.filter((l) => !l.startsWith('-')), boundary = walk.filter((l) => l.startsWith('-')).map((l) => l.slice(1));
  if (!commits.length) return own('the head\'s own tree (the head is the bound)');
  const dirtyFiles = new Set();
  for (const b of boundary) for (const f of grepFiles(cwd, env, b)) dirtyFiles.add(f);
  const cands = new Set(git(['log', '-m', '--no-renames', '--no-textconv', '--no-ext-diff', '--format=%H', '-G', PATTERN, `${bound}..${headSha}`, ...PATHS]).split('\n').filter(Boolean));
  for (const c of cands) {
    for (const f of git(['diff-tree', '-m', '-r', '--root', '--no-renames', '--no-commit-id', '--name-only', '-z', c]).split('\0').filter(Boolean)) if (f !== 'CHANGELOG.md') dirtyFiles.add(f);
  }
  if (!dirtyFiles.size) return { commits: commits.length, dirty: [], candidates: cands.size, boundary: boundary.length, mode: 'the pass' };
  const only = ['--', ...[...dirtyFiles].map((f) => `:(literal)${f}`)];
  const dirty = [];
  for (const c of commits) { const files = grepFiles(cwd, env, c, only); if (files.length) dirty.push(`${c.slice(0, 8)} → ${files.join(', ')}`); }
  return { commits: commits.length, dirty, candidates: cands.size, boundary: boundary.length, mode: 'the pass, its red list rebuilt per commit over the dirty files' };
}

/** THE RELEASE's ROAD for its base (kept for the RED of the law): origin/master || master, its range counted; none or empty, nothing judged */
function releaseRange(git) {
  for (const r of ['origin/master', 'master']) {
    try { git(['rev-parse', '--verify', '--quiet', r + '^{commit}']); return { ref: r, commits: git(['rev-list', `${r}..HEAD`]).split('\n').filter(Boolean) }; } catch { }
  }
  return { ref: null, commits: [] };
}

console.log('— the detector, and its negative control FIRST (a scan that cannot see a marker would pass vacuously)');
ok('the detector fires on a conflicted buffer and not on prose', MARKER.test('a\n<<<<<<< HEAD\nx\n=======\ny\n>>>>>>> other\nb\n') && !MARKER.test('a\n=======\nb\n'));

console.log('— the frozen 817550d4 markers (B-4075: a lane commit master never held — the same pattern trips on its two lines)');
{
  const fx = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/off-master/817550d4b-kb-markers.json'), 'utf8'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bm-frozen-')), f = path.join(dir, 'kb-file-structure.md');
  fs.writeFileSync(f, ['the text above the conflict', ...Object.values(fx.lines).map((pieces) => pieces.join('')), 'the text below it', ''].join('\n'));
  let hits = '';
  try { hits = execFileSync('git', ['grep', '--no-index', '-I', '-l', '-E', PATTERN, '--', path.basename(f)], { cwd: dir, env: GIT_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch { hits = ''; }
  fs.rmSync(dir, { recursive: true, force: true });
  ok('positive control: the ORIGINAL pick commit 817550d4 trips this pattern (docs/kb-file-structure.md, its two marker lines frozen)', /kb-file-structure\.md/.test(hits), hits.slice(0, 200));
}

console.log('— a scratch repository with version cuts: the pass prints the per-commit scan\'s list, whatever the ref says');
{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bm-repo-')), dir = path.join(root, 'r');
  const env = { ...GIT_ENV, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'gate test', GIT_AUTHOR_EMAIL: 'gate@test.local', GIT_COMMITTER_NAME: 'gate test', GIT_COMMITTER_EMAIL: 'gate@test.local' };
  const g = (args, cwd = dir) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const put = (f, text) => fs.writeFileSync(path.join(dir, f), text);
  const commit = (msg) => { g(['add', '-A']); g(['commit', '-q', '-m', msg]); return g(['rev-parse', 'HEAD']).trim(); };
  const conflicted = () => ['line one', ['<<<', '<<<< HEAD'].join(''), 'ours', '=======', 'theirs', ['>>>', '>>>> other'].join(''), ''].join('\n');   // built at run time: no file of the tree carries a marker
  const pkg = (v) => `{\n  "name": "scratch",\n  "version": "${v}"\n}\n`;
  try {
    fs.mkdirSync(dir); g(['init', '-q', '-b', 'main']); g(['config', 'commit.gpgsign', 'false']);
    put('package.json', pkg('1.0.0')); put('a.txt', 'clean\n'); put('CHANGELOG.md', 'a release\n'); const c0 = commit('root');
    put('old.txt', conflicted()); const c1 = commit('released history ADDS a marker');
    put('old.txt', 'clean\n'); commit('released history removes it');
    put('package.json', pkg('1.0.1')); commit('cut: 1.0.0 → 1.0.1');
    put('a.txt', 'one\n'); commit('1.0.1: a release');
    put('package.json', pkg('1.0.2')); const cutHead = commit('cut: 1.0.1 → 1.0.2');
    put('a.txt', 'two\n'); const rel = commit('1.0.2: a release');
    put('b.txt', 'b clean\n'); commit('clean one');
    put('a.txt', conflicted()); const adds = commit('ADDS a marker');
    put('c.txt', 'c\n'); const carries = commit('carries it on');
    put('a.txt', 'clean again\n'); commit('removes it');
    put('CHANGELOG.md', conflicted()); commit('a marker in CHANGELOG.md (not judged, as before)');
    g(['checkout', '-q', '-b', 'side', rel]); put('d.txt', 'side\n'); commit('side');
    g(['checkout', '-q', 'main']); g(['merge', '-q', '--no-ff', '--no-commit', 'side']); put('d.txt', conflicted()); const merge = commit('a merge whose resolution keeps a marker');
    put('e.txt', 'last\n'); commit('the tip');
    const git = gitIn(dir, env);

    const fb = findBound(git), bound = fb.bound;
    ok(`the bound is the cut of the version the head stands on (${fb.why}: ${String(bound).slice(0, 8)})`, bound === cutHead, { fb, cutHead });
    const each = scanEach(dir, env, bound), passed = scanPass(dir, env, bound);
    ok(`the per-commit scan and the pass print the SAME list (${each.dirty.length} dirty commits of ${each.commits}; the pass read ${passed.candidates} candidate commit(s))`,
      each.dirty.length === 4 && JSON.stringify([...each.dirty].sort()) === JSON.stringify([...passed.dirty].sort()), { each: each.dirty, pass: passed.dirty });
    const named = (sha, file) => passed.dirty.includes(`${sha.slice(0, 8)} → ${file}`);
    ok('the pass names the adding commit, the one that carried it on, and the merge that kept one — never CHANGELOG.md',
      named(adds, 'a.txt') && named(carries, 'a.txt') && named(merge, 'd.txt') && !passed.dirty.some((l) => /CHANGELOG/.test(l)), passed.dirty);
    const tipFiles = grepFiles(dir, env, 'HEAD');
    ok(`RED CONTROL: a copy that reads only the tip's tree misses the commits whose markers were removed later (${tipFiles.length ? 1 : 0} line against ${each.dirty.length})`, tipFiles.length === 1 && each.dirty.length > 1, tipFiles);

    // THE LAW: the bound reads no ref — a stale, a fresh and a pushed one give the same range; the release's road gave three
    const readings = {};
    for (const [name, at] of [['stale', c0], ['fresh', rel], ['pushed', 'HEAD']]) {
      g(['update-ref', 'refs/remotes/origin/master', at]);
      readings[name] = { road: releaseRange(git).commits.length, bound: findBound(git).bound, list: scanPass(dir, env, findBound(git).bound).dirty.join(' | ') };
    }
    const roadList = (at) => { g(['update-ref', 'refs/remotes/origin/master', at]); return scanEach(dir, env, 'origin/master').dirty; };
    const staleList = roadList(c0), freshList = roadList(rel);
    ok(`a stale, a fresh and a pushed ref read the SAME bounded range and list — RED: the release's road read ${readings.stale.road}, ${readings.fresh.road} and ${readings.pushed.road} commits (the last judged nothing), its stale list ${staleList.length} lines against the fresh ${freshList.length}`,
      readings.stale.bound === cutHead && readings.fresh.bound === cutHead && readings.pushed.bound === cutHead
      && readings.stale.list === readings.fresh.list && readings.fresh.list === readings.pushed.list
      && readings.stale.road > readings.fresh.road && readings.pushed.road === 0
      && staleList.some((l) => l.startsWith(c1.slice(0, 8))) && !freshList.some((l) => l.startsWith(c1.slice(0, 8))), { readings, staleList, freshList });
    const pushAdds = git(['rev-list', `${rel}..HEAD`]).split('\n').filter(Boolean), inBound = new Set(git(['rev-list', `${bound}..HEAD`]).split('\n').filter(Boolean));
    ok(`every commit a push would add over the release it stands on is in the bounded range (${pushAdds.length} of ${inBound.size})`, pushAdds.length > 0 && pushAdds.every((c) => inBound.has(c)));

    // a train after its cut and before its release: the bound steps back to the cut before, so the train's earlier commits stay read
    put('package.json', pkg('1.0.3')); const cutNext = commit('cut: 1.0.2 → 1.0.3');
    const fbTrain = findBound(git), trainAdds = git(['rev-list', `${rel}..HEAD`]).split('\n').filter(Boolean);
    const trainRange = new Set(git(['rev-list', `${fbTrain.bound}..HEAD`]).split('\n').filter(Boolean)), newestOnly = git(['rev-list', `${cutNext}..HEAD`]).split('\n').filter(Boolean);
    ok(`after a cut whose release is not made yet, the bound is the cut before it (${fbTrain.why}) and holds all ${trainAdds.length} commits a push would add — RED: the newest cut alone reads ${newestOnly.length} of them`,
      fbTrain.bound === cutHead && trainAdds.every((c) => trainRange.has(c)) && newestOnly.length < trainAdds.length, { fbTrain, trainAdds: trainAdds.length, newestOnly: newestOnly.length });
    put('f.txt', 'released\n'); commit('1.0.3: a release');
    const fbRel = findBound(git);
    ok(`once that release is made the bound is its own cut again (${fbRel.why})`, fbRel.bound === cutNext, fbRel);

    // a depth-1 clone of the release head: its one commit is the only cut in reach — the head's own tree, said
    const shallow = path.join(root, 'shallow');
    g(['clone', '-q', '--depth', '1', '--no-local', `file://${dir}`, shallow], root);
    const sg = gitIn(shallow, env), sb = findBound(sg).bound, sp = scanPass(shallow, env, sb);
    ok(`a depth-1 clone reads the head's own tree and names its marker (${sp.mode}: ${sp.dirty.join(' | ')})`, sp.commits === 0 && /head's own tree/.test(sp.mode) && sp.dirty.length === 1 && /→ d\.txt$/.test(sp.dirty[0]), sp);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

console.log('— the heavy suite no longer holds the scan (it moved here)');
{
  const qs = fs.readFileSync(path.join(REPO, 'scripts/test-queue-steer.mjs'), 'utf8');
  ok('scripts/test-queue-steer.mjs greps no commit\'s tree and names this suite where its ⑫ stood',
    !/rev-list', `\$\{baseRef\}\.\.HEAD`/.test(qs) && !/\^\(<<<<<<< \|>>>>>>> \)/.test(qs) && /⑫[^\n]*MOVED to the fast scripts\/test-branch-markers\.mjs/.test(qs));
}

if (!CHECKOUT) console.log('— THIS checkout: its bounded range is read by the heavy twin test-branch-markers-checkout (B-7e49)');
if (CHECKOUT) {
console.log('— THIS checkout: no commit of the bounded range, nor its head, carries a marker');
{
  const git = gitIn(REPO);
  const t0 = Date.now();
  const { bound, why } = findBound(git);
  const r = scanPass(REPO, GIT_ENV, bound);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const at = bound ? `${bound.slice(0, 8)}..HEAD (from ${why})` : `HEAD (${why})`;
  if (!bound) console.log(`  SKIP: the bounded range of this checkout — ${why} (a depth-1 clone); the head's own tree is judged in its place`);   // §75: a degraded read is named
  ok(`every one of the ${r.commits || 1} commit(s) of ${at} is marker-free — read by ${r.mode} in ${secs} s`, r.dirty.length === 0, r.dirty);
}
}

console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
