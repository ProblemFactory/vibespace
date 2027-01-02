#!/usr/bin/env node
// The health sweep's TWO QUESTIONS (lane mount-liveness, 2026-10-09 — the owner's OneDrive torn down 37× in 7 days by
// ONE `ls` that took over 6 s). src/mount-liveness.js is the verdict table (PURE); src/mounts.js only gathers witnesses.
//   ① the (attr, list, backend, cpuΔ, strikes) matrix → verdict, on fixtures FROM REAL DATA: the 10-08 20:34 profile
//     (listing hung, daemon alive, backend answers in 2 s ⇒ slow, never a teardown — the OLD single-ls first-strike rule
//     on the same fixture tears down), SIGSTOP (attr hung × strikes ⇒ dead), unreachable (both silent ⇒ blocked + said,
//     teardown only at the ceiling), daemon gone ⇒ died, wedged (backend answered twice ⇒ teardown)
//   ② every row's probe cell + the defaults (strikes ≥ 2; cephfs keeps 12 s / 2) · ③ the words en/zh/ja
//   ④ the REAL MountManager over stubbed probes: the verdict line + metric per strike, a named teardown, list().probe;
//     the child resolver (a drive child never reads the s3 row's flag)
//   ⑤ patched-copy controls: the verdict line removed ⇒ red · strikes 1 ⇒ red · the child resolver reverted ⇒ red
//   ⑧ 主开发 r9711 / r9714 / r9718: a HUNG ROOT CHECK whose daemon's own door answered the sweep's one ask is not dead (limited · paced ·
//     unreachable · unanswered, every verdict on the episode's one clock, the path held, the words true); a held check is one check; no
//     door (a kernel mount, an absent socket) keeps the release's count
//   (主开发 r8973: the legs count only the hub's own VERDICT lines — LIVENESS.verdictLine's form — and keep everything else the
//   sweep caught to print it: a stray warning at a loaded moment neither fills the count nor hides in it)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhSays, zhQuoted } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const L = require(path.join(REPO, 'src/mount-liveness.js'));
const PROVIDERS = require(path.join(REPO, 'src/mount-providers/index.js'));
const cloud = PROVIDERS.rowOf('onedrive');
const W = (attr, list, backend, cpu = 0, now = 0) => ({ daemonAlive: true, now, cpuTicks: cpu,
  attr: { state: attr, ms: attr === 'hung' ? 6000 : 4 }, list: { state: list, ms: list === 'hung' ? 20000 : 1800 }, backend: { state: backend, ms: 2000 } });
const run = (Lx, seq, row = cloud) => { let st; return seq.map((w) => { const v = Lx.livenessStep(st, w, row); st = v.state; return v; }); };

// ── ① the matrix on real fixtures ──
console.log('① verdicts');
// the 10-08 20:34 profile: 41 threads futex-waiting, +0–1 CPU ticks, the listing past the probe, Graph answering a fresh lsf in ~2 s
const PROFILE = W('ok', 'hung', 'ok', 1);
const oldRule = (w, row) => w.list.state === 'hung' && !(w.cpuTicks >= 30) && 1 >= (row.hungStrikes || 0);   // base 4135dd64e: first hung ls tears down a cloud row
{
  const [v] = run(L, [PROFILE]);
  ok(v.verdict === 'slow' && !v.teardown && v.blockMs > 0 && v.words.key === 'slow', '① the 10-08 20:34 profile ⇒ slow: kept connected, path blocked, said — never a teardown', JSON.stringify(v));
  ok(oldRule(PROFILE, cloud) === true, '① CONTROL: the old single-ls first-strike rule on the SAME fixture tears down (the 37 disconnects)');
  const many = run(L, [PROFILE, W('ok', 'hung', 'skipped', 0), PROFILE, W('ok', 'hung', 'skipped', 0)]);
  ok(verdictOf(many.every((x) => x.verdict === 'slow' && !x.teardown)), '① a slow listing forever, with no backend comparison between, never tears down (the wedged chain breaks)');
}
{
  const [a, b] = run(L, [W('hung', 'skipped', 'skipped', 0), W('hung', 'skipped', 'skipped', 0)]);
  ok(a.verdict === 'dead' && !a.teardown && a.blockMs > 0 && a.strikes.n === 1 && a.strikes.N === 2, '① SIGSTOP strike 1: the path is blocked from strike 1, no teardown', JSON.stringify(a));
  ok(b.verdict === 'dead' && gateOf(b.teardown) && verdictOf(/did not answer a root check 2 sweeps/.test(b.reason)), '① SIGSTOP strike 2 ⇒ dead: teardown with a named cause', b.reason);
  const [, c] = run(L, [W('hung', 'skipped', 'skipped', 0), W('ok', 'ok', 'skipped', 0)]);
  ok(c.verdict === 'alive' && gateOf(c.unblock) && c.state.silent === 0, '① one silent sweep then an answer ⇒ alive, unblocked, strikes reset');
  const [d] = run(L, [W('hung', 'skipped', 'skipped', 40)]);
  ok(d.verdict === 'slow' && d.words.key === 'busy' && d.strikes.n === 0, '① the 10-04 CPU guard as a witness: attr hung while the daemon burns CPU ⇒ never a dead strike');
}
{
  const CEIL = L.probeCell(cloud).unreachableCeilingMs;
  const v = run(L, [W('ok', 'hung', 'hung', 0, 1000), W('ok', 'hung', 'hung', 0, 1000 + CEIL / 2), W('ok', 'hung', 'hung', 0, 1000 + CEIL)]);
  ok(v[0].verdict === 'unreachable' && !v[0].teardown && v[0].blockMs > 0 && v[0].words.key === 'unreachable', '① unreachable (listing + fresh check silent) ⇒ kept mounted, blocked, said');
  ok(!v[1].teardown && gateOf(v[2].teardown) && v[2].words.key === 'gone', '① …torn down only at the unreachable ceiling (the dead-host defense survives)', JSON.stringify(v.map((x) => x.teardown)));
}
{
  const v = L.livenessStep(undefined, { daemonAlive: false }, cloud);
  ok(v.verdict === 'died' && gateOf(v.teardown) && v.words.key === 'died', '① daemon gone ⇒ died');
  const [a, b] = run(L, [W('ok', 'hung', 'ok'), W('ok', 'hung', 'error')]);
  ok(a.verdict === 'slow' && !a.teardown && b.verdict === 'wedged' && gateOf(b.teardown) && verdictOf(/backend answered each time/.test(b.reason)), '① wedged: the listing hung twice while the backend answered (an auth error is an answer) ⇒ teardown');
  const [, c] = run(L, [W('ok', 'hung', 'ok'), W('ok', 'error', 'skipped')]);
  ok(c.verdict === 'alive' && !c.teardown, '① a listing that answers with an error is alive here (the access-error path judges it)');
}
{
  // B-edbe «limited» (主开发 r7275 / r7276): the listing hung while the daemon's profile shows BOTH pacer frames ⇒ limited — no strike,
  // no teardown, the chain HELD, the path blocked; one frame alone ⇒ today's verdicts; past LIMITED.boundMs of the episode ⇒ today's
  const PZ = (waiter, sleeper, now, backend = 'skipped') => ({ ...W('ok', 'hung', backend, 0, now), pacer: { waiter, sleeper } });
  const [, b] = run(L, [W('ok', 'hung', 'ok', 0, 1000), PZ(true, true, 61000)]);
  ok(b.verdict === 'limited' && !b.teardown && !b.park && b.blockMs > 0 && b.strikes.n === 1 && b.state.wedged === 1 && b.words.key === 'limited' && b.state.limitedSince === 61000,
    '① limited: BOTH pacer frames while the listing hung ⇒ no strike, no teardown, the chain held at 1, the path blocked, the episode dated', JSON.stringify(b));
  const one = run(L, [PZ(true, false, 1000), PZ(false, true, 2000)]);
  ok(one.every((x) => x.verdict === 'slow'), '① one frame alone (a waiter, or a sleeper) ⇒ today\'s verdict, never limited', JSON.stringify(one.map((x) => x.verdict)));
  const B = L.LIMITED.boundMs, long = run(L, [PZ(true, true, 1000), PZ(true, true, 1000 + B - 1), PZ(true, true, 1000 + B, 'ok')]);
  ok(B === 30 * 60e3 && long[0].verdict === 'limited' && long[1].verdict === 'limited' && long[2].verdict === 'slow' && long[2].strikes.n === 1,
    '① the bound: 30 min of one episode believed; past it the strikes count again', JSON.stringify(long.map((x) => x.verdict)));
}
{
  // 主开发 r9278 «paced»: the root's listing hung, the provider ANSWERED a fresh listing, calls wait in the daemon's OWN rate limit ⇒
  // paced — no strike, no teardown, the chain HELD, the row's words with the rate and the count; the provider giving no answer, a
  // refusal, or no call waiting ⇒ today's verdicts; past the bound (limited's, ON ITS CLOCK) ⇒ today's. Each red (the candidate's
  // judge, in a copy of the table) in ⑤
  const PQ = (waiting, now, backend = 'ok', rate = 2) => ({ ...W('ok', 'hung', backend, 0, now), paced: { waiting, rate } });
  const seq = run(L, [PQ(41, 1000), PQ(160, 61000), PQ(12, 121000)]);
  ok(seq.every((x) => x.verdict === 'paced' && !x.teardown && !x.park && x.blockMs > 0 && x.strikes.n === 0 && x.state.wedged === 0) && seq[1].words.key === 'paced'
    && seq[1].words.vars.r === 2 && seq[1].words.vars.m === 160 && seq[2].state.limitedSince === 1000 && seq[2].state.unreachableSince === 0,
    `① paced: three sweeps, the listing hung, the provider answering, 41 · 160 · 12 calls waiting ⇒ ${seq.map((x) => x.verdict).join(' · ')} — no strike, no teardown, the path blocked as for slow, the episode dated at its first`, JSON.stringify(seq[1]));
  const held = run(L, [W('ok', 'hung', 'ok', 0, 1000), PQ(41, 61000), PQ(41, 121000)]);
  ok(held[0].verdict === 'slow' && held[1].verdict === 'paced' && held[2].verdict === 'paced' && held[2].strikes.n === 1 && held[2].state.wedged === 1,
    `① a strike before it (no call waiting at that sweep): the chain HELD at 1 while paced — never advanced, never reset (${held.map((x) => `${x.verdict} ${x.strikes.n}`).join(' · ')})`);
  const silent = run(L, [PQ(41, 1000, 'hung'), PQ(41, 61000, 'hung')]), refused = run(L, [PQ(41, 1000, 'error'), PQ(41, 61000, 'error')]), none = run(L, [PQ(0, 1000), PQ(0, 61000)]);
  ok(silent.every((x) => x.verdict === 'unreachable') && refused[1].verdict === 'wedged' && refused[1].words.key === 'wedgedRetry' && none[0].verdict === 'slow' && none[1].verdict === 'wedged' && none[1].park === true,
    `① today's verdicts stand: calls waiting but the fresh listing got NO ANSWER ⇒ ${silent.map((x) => x.verdict).join(' · ')} (a dead network is never called paced); a REFUSAL ⇒ ${refused.map((x) => x.verdict).join(' · ')}; NO call waiting ⇒ ${none.map((x) => x.verdict).join(' · ')} (parked)`);
  const B = L.LIMITED.boundMs, long = run(L, [PQ(41, 1000), PQ(41, 1000 + B - 1), PQ(41, 1000 + B), PQ(41, 1000 + B + 60e3)]);
  ok(long.map((x) => x.verdict).join() === 'paced,paced,slow,wedged' && long[2].strikes.n === 1 && long[3].teardown === true && long[3].park === true,
    `① the bound (LIMITED.boundMs, ${B / 60e3} min — ONE place for both): ${long.map((x) => x.verdict).join(' · ')} — past it the strikes count again, the teardown, the park's ladder`);
  // 主开发 r9302 (3): THE HELD CHAIN AND THE BOUND TOGETHER — a strike that stood before the episode is HELD through it, so the FIRST
  // sweep past the bound is the teardown (about 30 min in); with no strike before, the second sweep past it
  const struck = run(L, [W('ok', 'hung', 'ok', 0, 1000), PQ(41, 61000), PQ(41, 61000 + B - 1), PQ(41, 61000 + B)]);
  ok(struck.map((x) => x.verdict).join() === 'slow,paced,paced,wedged' && struck[3].teardown === true && struck[3].park === true && long.map((x) => x.verdict).join() === 'paced,paced,slow,wedged',
    `① the held chain and the bound together: a strike before the episode ⇒ ${struck.map((x) => x.verdict).join(' · ')} — the FIRST sweep past the bound tears down and parks; none before ⇒ ${long.map((x) => x.verdict).join(' · ')} — the second`);
  const PZ = (waiter, sleeper, now) => ({ ...W('ok', 'hung', 'skipped', 0, now), pacer: { waiter, sleeper } });
  const both = run(L, [PZ(true, true, 1000), PQ(41, 1000 + B - 1), PQ(41, 1000 + B)]);
  ok(both.map((x) => x.verdict).join() === 'limited,paced,slow',
    `① ONE episode, ONE clock: «limited» then «paced» are believed ${B / 60e3} min in all, never 30 + 30 (${both.map((x) => x.verdict).join(' · ')})`);
  const [u] = run(L, [PQ(41, 1000, 'ok', null)]), line = L.verdictLine('od', seq[0], PQ(41, 1000));
  ok(u.verdict === 'paced' && u.words.key === 'pacedQueue' && JSON.stringify(u.words.vars) === '{"m":41}' && /^\[mounts\] od paced: attr 4ms · list hung · backend 2000ms · cpu \+0 · strike 0\/2 — paced by its own request limit: 41 calls waiting in the daemon's rate limit \(2 a second\)/.test(line),
    `① the rate NOT read ⇒ the words without it (${u.words.key}, never a typed rate); the journal line names the count and the rate: «${line}»`);
  const en = L.wordsFor('paced', 'en', { r: 2, m: 41 }), zh = L.wordsFor('paced', 'zh', { r: 2, m: 41 }), ja = L.wordsFor('paced', 'ja', { r: 2, m: 41 });
  ok(en.includes('paced at 2 a second, with 41 waiting their turn; kept connected') && !/by itself/.test(en) && L.wordsFor('paced', 'en', { r: 2, m: 1 }).includes('with 1 waiting their turn') && zh.includes('每秒 2 个') && zh.includes('41 个') && ja.includes('毎秒 2 件') && ja.includes('41 件'),
    `① the row says it in the person's language, promising nothing (主开发 r9718 M5: no «by itself») — «${en}» · «${zh}» · «${ja}»`);
}
{
  // 主开发 r9278 (5): THE FRAMES' NAMES PINNED against the published source's own text, quoted in the kb WITH THE VERSION — each name in
  // its entry (in backticks), its package's file, its declaration quoted («func (… *T) f(» / «func f(»), rclone at the manager's pin
  // and golang.org/x/time at the version rclone's go.mod names. RED: a frame renamed in a copy of the names, not in the kb
  const kb = fs.readFileSync(path.join(REPO, 'docs/kb-file-structure.md'), 'utf8'), entry = kb.split('\n').find((l) => l.startsWith('**主开发 r9275 / r9278 «PACED»')) || '';
  const pinV = require(path.join(REPO, 'src/rclone-pin.js')).VERSION || '';   // the pin's ONE place (r10320; the manager reads it there)
  const unpinned = (frames) => frames.filter((f) => {
    const m = /^(.*?)\.(?:\(\*(\w+)\)\.)?(\w+)$/.exec(f);
    if (!m) return true;
    const [, pkg, recv, fn] = m, file = pkg.startsWith('github.com/rclone/rclone/') ? pkg.slice('github.com/rclone/rclone/'.length) + '/' : pkg.startsWith('golang.org/x/time/') ? pkg.slice('golang.org/x/time/'.length) + '/' : null;
    const decl = new RegExp(recv ? `«func \\(\\w+ \\*${recv}\\) ${fn}\\(` : `«func ${fn}\\(`);
    return !(file && entry.includes('`' + f + '`') && entry.includes(file) && decl.test(entry));
  });
  const red = unpinned(L.PACED.frames.map((f) => f.replace(/\.wait$/, '.waitN')));
  ok(entry.length > 0 && pinV === 'v1.76.1' && entry.includes(`rclone ${pinV}`) && entry.includes('«golang.org/x/time v0.16.0»') && L.PACED.frames.length === 3 && unpinned(L.PACED.frames).length === 0 && red.length === 1,
    `① the frames (${L.PACED.frames.join(' · ')}) pinned against the source's own text in the kb, rclone ${pinV} and golang.org/x/time v0.16.0; RED (a frame renamed, not in the kb): ${red.join() || 'none caught'}`, unpinned(L.PACED.frames).join());
}
// ── ② cells ──
console.log('② probe cells');
{
  const d = L.probeCell({});
  ok(d.attrMs === 6000 && d.listMs === 20000 && d.strikes === 2 && d.wedgedStrikes === 2, '② a row that declares nothing gets the table defaults (attr 6 s, list 20 s, strikes 2)');
  ok(L.probeCell({ probe: { strikes: 1, wedgedStrikes: 0 } }).strikes === 2, '② strikes never below 2 (a row asking for 1 gets 2)');
  const ceph = L.probeCell(PROVIDERS.rowOf('cephfs'));
  ok(ceph.attrMs === 12000 && ceph.listMs === 12000 && ceph.strikes === 2, '② cephfs keeps its 12 s / 2 strikes through the same cell');
  const bad = [];
  for (const r of PROVIDERS.rows) {
    if (r.filesystem === false) continue;
    if (r.probe) for (const p of L.cellProblems(r.probe)) bad.push(`${r.id}: ${p}`);
    if (r.probeMs !== undefined || r.hungStrikes !== undefined) bad.push(`${r.id}: a legacy probeMs/hungStrikes cell`);
    if (L.probeCell(r).strikes < 2) bad.push(`${r.id}: strikes < 2`);
  }
  ok(bad.length === 0 && PROVIDERS.rows.length >= 10, `② row census: every filesystem row's probe cell valid, strikes ≥ 2 (${PROVIDERS.rows.length} rows)`, bad.join('; '));
}
// ── ③ words ──
console.log('③ words');
{
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  const bad = Object.entries(L.WORDS).filter(([, w]) => !w.en || !w.zh || !w.ja || holes(w.en) !== holes(w.zh) || holes(w.en) !== holes(w.ja)).map(([k]) => k);
  ok(bad.length === 0 && Object.keys(L.WORDS).length >= 8, '③ every verdict sentence in en/zh/ja with the same placeholders', bad.join());
  ok(gateOf(L.wordsFor('slow', 'zh', { s: 20 }).includes('20 秒')) && verdictOf(L.wordsFor('slow', 'xx', { s: 20 }).startsWith('storage slow')), '③ wordsFor fills placeholders; an unknown language falls back to en');
  const line = L.verdictLine('OneDrive', L.livenessStep(undefined, PROFILE, cloud), PROFILE);
  ok(verdictOf(/^\[mounts\] OneDrive slow: attr 4ms · list hung · backend 2000ms · cpu \+1 · strike 1\/2$/.test(line)), '③ the journal line carries every witness', line);
}

// ── ④ the real MountManager over stubbed probes ──
// the hub's own verdict / teardown line (src/mount-liveness.js verdictLine): «[mounts] <id> <verdict>: attr …»
const VERDICT_LINE = /^\[mounts\] \S+ [a-z-]+: attr /;
async function managerLegs(MM, Lx, tag, { stray = false } = {}) {
  const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || '/tmp', 'vs-mlive-' + tag + '-'));
  const mm = new MM({ dataDir: D, broadcast: () => {} });
  mm._state.mounts.push({ id: 'od', name: 'OneDrive', type: 'onedrive', desired: 'mounted' }, { id: 'p', name: 'G', type: 'drive', kind: 'credential' }, { id: 'c', name: 'Gc', parentId: 'p' });
  const lines = [], caught = [], metrics = [], calls = [];   // lines: the verdict lines counted · caught: every warn of the sweeps, printed
  const warn = console.warn; console.warn = (s) => { const t = String(s); caught.push(t); if (VERDICT_LINE.test(t)) lines.push(t); };
  global.__vsMetric = (n, v, d) => metrics.push([n, v, d]);
  mm.isMounted = (m) => m.id === 'od'; mm._daemonAlive = () => true; mm._daemonPids = () => []; mm._kindOf = (m) => m.kind === 'credential' ? 'credential' : 'mount';
  let strayed = false;   // r8973: a warning of another kind at the sweep's moment (a loaded hub's own), planted once
  mm._probeMountpoint = async (mp, ms, verb) => { if (stray && !strayed) { strayed = true; console.warn('[loop] held 312 ms by a sync read (a stray warning)'); } return verb === 'attr' ? { health: 'ok', ms: 4 } : { health: 'hung', ms }; };
  mm._probeBackendAccess = async () => 'ok';
  mm.unmount = async (id) => { calls.push(id); }; mm._killMountDaemon = () => {}; mm._noteReconnectBackoff = () => {}; mm._maybeAutoRemount = async () => {};
  try {
    await mm._healthSweep();
    const r1 = { lines: lines.slice(), caught: caught.slice(), unmounts: calls.length, probe: mm.list().find((x) => x.id === 'od').probe, blocked: !!mm.pathBlocked(mm.pathOf(mm._get('od'))) };
    await mm._healthSweep();
    const r2 = { lines: lines.slice(), caught: caught.slice(), unmounts: calls.length, metrics: metrics.slice() };
    let childS3 = null;
    try { const { rowFor } = MM.__module || {}; childS3 = (rowFor || (() => null))(mm, mm._get('c'))?.s3Backend ? true : false; } catch {}
    return { r1, r2, childS3, lx: Lx };
  } finally { console.warn = warn; delete global.__vsMetric; fs.rmSync(D, { recursive: true, force: true }); }
}
console.log('④ the real MountManager');
const MOUNTS = path.join(REPO, 'src/mounts.js');
const mod = require(MOUNTS);
const legs = async (m, tag, o) => { m.MountManager.__module = m; return managerLegs(m.MountManager, L, tag, o); };
const real = await legs(mod, 'real');
ok(real.r1.unmounts === 0 && real.r1.lines.length === 1 && verdictOf(/od slow: attr 4ms · list hung · backend \d+ms/.test(real.r1.lines[0])), '④ sweep 1: ONE verdict line, no teardown', real.r1.caught.join(' | '));
ok(gateOf(real.r1.probe) && real.r1.probe.verdict === 'slow' && real.r1.probe.strikes === 1 && verdictOf(real.r1.blocked), '④ list() carries probe {verdict, strikes, lastMs}; the path is blocked', JSON.stringify(real.r1.probe));
ok(real.r2.unmounts === 1 && verdictOf(/od wedged: .* — TEARDOWN: the listing hung 2 sweeps in a row while the backend answered/.test(real.r2.lines[1] || '')), '④ sweep 2: wedged — the teardown line names its cause', real.r2.lines[1]);
ok(real.r2.metrics.length === 2 && verdictOf(real.r2.metrics.every(([n, , d]) => n === 'mount-probe-ms' && /^mount=od verdict=(slow|wedged)$/.test(d))), '④ ONE mount-probe-ms metric per strike / teardown', JSON.stringify(real.r2.metrics));
ok(real.childS3 === false, '④ a drive CHILD reads its parent\'s row: no s3 flag (the /mnt/gdrive_39ai_shared live proof)');
{
  const src = fs.readFileSync(MOUNTS, 'utf8');
  const bare = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /(?<![\w.])rowOf\(/.test(l) && !/^const (rowOf|rowFor) = /.test(l));
  ok(bare.length === 0 && (src.match(/rowFor\(this, /g) || []).length >= 35, `④ census: every row read in src/mounts.js goes through rowFor(this, …) (${(src.match(/rowFor\(this, /g) || []).length} sites; PROVIDERS.rowOf(<type>) is a type lookup)`, bare.map(([n, l]) => n + ': ' + l.trim().slice(0, 80)).join(' | '));
  // B-b8a3's follow: ONE predicate (isS3) for every road that signs, beside the argv builder's own (its row and connection already in hand)
  ok((src.match(/s3Backend\?\.\(/g) || []).length === 2 && src.includes('const isS3 = (x, m) => !!rowFor(x, m).s3Backend?.(m.parentId ? x._connOf(m) : m);') && src.includes('const conn = this._connOf(m), row = rowFor(this, m);\n    return rcloneMountArgs({ row, remote, mountpoint: mp, cacheDir, s3: !!row.s3Backend?.(conn),'), '④ census: both s3 predicates (isS3 for every road, the argv) read the effective row with the connection');
}

// ── ⑤ patched-copy controls ──
console.log('⑤ controls');
const MC = mutantCopies('mount-liveness', REPO);
{
  // 主开发 r7823 (b): the same frames while a DEAD network fails calls fast — the time «limited» stood counts toward the unreachable
  // ceiling: past the bound, a backend that still gives no answer is torn down AT ONCE (no later than without «limited»);
  // RED (the release's limited branch resetting the clock, in a copy): unreachable starts counting only then — a second half hour
  const PZ = (waiter, sleeper, now, backend = 'skipped') => ({ ...W('ok', 'hung', backend, 0, now), pacer: { waiter, sleeper } }), B = L.LIMITED.boundMs;
  const dead = (Lx) => run(Lx, [PZ(true, true, 1000), PZ(true, true, 1000 + B - 1), PZ(true, true, 1000 + B, 'hung')]);
  const dd = dead(L), lsrcB = fs.readFileSync(path.join(REPO, 'src/mount-liveness.js'), 'utf8');
  const LB = require(MC.write('src/mount-liveness.js', editAnchor(lsrcB, 'unreachableSince: s.unreachableSince || now, limitedSince: s.limitedSince || now', 'unreachableSince: 0, limitedSince: s.limitedSince || now', 'src/mount-liveness.js'), 'limclock')), rd = dead(LB);   // stale-pins: kept — the RED restores the release's reset of the clock
  ok(dd[0].verdict === 'limited' && dd[0].state.unreachableSince === 1000 && dd[2].verdict === 'unreachable' && dd[2].teardown === true
    && rd[2].verdict === 'unreachable' && !rd[2].teardown,
    '⑤ r7823 (b): a DEAD network behind both frames: the time «limited» stood counts toward the unreachable ceiling — past the bound it is torn down at once; RED (the clock reset while limited, in a copy): not torn down for another half hour', JSON.stringify({ dd: dd.map((x) => [x.verdict, !!x.teardown]), rd: rd.map((x) => [x.verdict, !!x.teardown]) }));
}
{
  // 主开发 r9278 «paced»: EACH leg's red — the candidate's judge and three untrue rules, in copies of the table
  const lsrcP = fs.readFileSync(path.join(REPO, 'src/mount-liveness.js'), 'utf8'), B = L.LIMITED.boundMs;
  const PQ = (waiting, now, backend = 'ok') => ({ ...W('ok', 'hung', backend, 0, now), paced: { waiting, rate: 2 } });
  const PZ = (now) => ({ ...W('ok', 'hung', 'skipped', 0, now), pacer: { waiter: true, sleeper: true } });
  const copy = (from, to, tag) => require(MC.write('src/mount-liveness.js', editAnchor(lsrcP, from, to, 'src/mount-liveness.js'), tag));
  const V = (seq) => seq.map((x) => x.verdict + (x.park ? ' (parked)' : '')).join(' · ');
  const judge = run(copy('  if (pacedNow(s, w)) {', '  if (false) {', 'paced-judge'), [PQ(41, 1000), PQ(41, 61000)]);
  const answer = run(copy("w.backend && w.backend.state === 'ok' && ", '', 'paced-answer'), [PQ(41, 1000, 'hung'), PQ(41, 61000, 'hung')]);
  const waiter = run(copy('p.waiting >= 1', 'p.waiting >= 0', 'paced-waiter'), [PQ(0, 1000), PQ(0, 61000)]);
  const bound = run(copy('boundMs: 30 * 60e3,', 'boundMs: Infinity,', 'paced-bound'), [PQ(41, 1000), PQ(41, 1000 + B), PQ(41, 1000 + B + 60e3)]);
  // r9302 (3)'s red: the chain NOT held through «paced» (reset to 0, in a copy) — the first sweep past the bound is only a strike
  const chain = run(copy('state: { ...s, silent: 0, slow: s.slow + 1, unreachableSince: 0, limitedSince: s.limitedSince || now } });', 'state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, unreachableSince: 0, limitedSince: s.limitedSince || now } });', 'paced-chain'),
    [W('ok', 'hung', 'ok', 0, 1000), PQ(41, 61000), PQ(41, 61000 + B - 1), PQ(41, 61000 + B)]);
  const clock = run(copy('const p = w && w.paced, now = Number.isFinite(w && w.now) ? w.now : 0, since = Number((state && state.limitedSince) || 0);', 'const p = w && w.paced, now = Number.isFinite(w && w.now) ? w.now : 0, since = 0;', 'paced-clock'), [PZ(1000), PQ(41, 1000 + B - 1), PQ(41, 1000 + 2 * B - 2)]);
  ok(V(judge) === 'slow · wedged (parked)' && V(answer) === 'paced · paced' && V(waiter) === 'paced · paced' && V(bound) === 'paced · paced · paced' && V(clock) === 'limited · paced · paced' && V(chain) === 'slow · paced · paced · slow',
    `⑤ «paced»'s REDs, in copies of the table: the candidate's judge (no paced rule) ⇒ ${V(judge)} — a LIVE daemon struck, torn down and parked; the fresh listing's answer not asked ⇒ ${V(answer)} (a dead network called paced); no call waiting ⇒ ${V(waiter)}; no bound ⇒ ${V(bound)}; its own clock ⇒ ${V(clock)} (30 + 30); the chain not held ⇒ ${V(chain)} (the strike before the episode lost)`);
}
{
  const src = fs.readFileSync(MOUNTS, 'utf8');
  const from = 'console.warn(LIVENESS.verdictLine(m.id, v, w));';
  ok(verdictOf(src.includes(from)), '⑤ the verdict-line anchor exists');
  const m = await legs(require(MC.write('src/mounts.js', src.replace(from, 'void 0;'), 'noline')), 'noline');
  ok(m.r1.lines.length === 0, `⑤ CONTROL: the verdict line removed ⇒ the ④ line assert is red (no journal line; the sweep caught ${m.r1.caught.length} warning(s) of other kinds${m.r1.caught.length ? ': ' + m.r1.caught.join(' | ') : ''})`);
  // r8973: the same copy with a STRAY warning at the sweep's moment — not counted as a verdict line, and printed; the capture as it
  // stood (every warn of the process) would have counted it: the control's red at a loaded moment
  const ms = await legs(require(MC.write('src/mounts.js', src.replace(from, 'void 0;'), 'noline-stray')), 'noline-stray', { stray: true });
  ok(ms.r1.lines.length === 0 && ms.r1.caught.some((l) => l.startsWith('[loop] held 312 ms')),
    `⑤ a stray warning at the sweep (${JSON.stringify(ms.r1.caught)}): not counted as the hub's verdict line, and printed — the capture as it stood would have counted ${ms.r1.caught.length}`);
  const from2 = 'const rowFor = (x, m) => rowOf((m && !m.type && m.parentId && x?._state?.mounts?.find((r) => r.id === m.parentId)) || m);';
  ok(verdictOf(src.includes(from2)), '⑤ the child-resolver anchor exists');
  const m2 = await legs(require(MC.write('src/mounts.js', src.replace(from2, 'const rowFor = (x, m) => rowOf(m);'), 'norowfor')), 'norowfor');
  ok(m2.childS3 === true, '⑤ CONTROL: the child resolver reverted ⇒ a drive child reads the s3 row (red)');
}
{
  const lsrc = fs.readFileSync(path.join(REPO, 'src/mount-liveness.js'), 'utf8');
  const one = editAnchor(editAnchor(lsrc, '  strikes: 2,  ', '  strikes: 1,  ', "src/mount-liveness.js"), "const FLOORS = Object.freeze({ strikes: 2, wedgedStrikes: 2 });", "const FLOORS = Object.freeze({ strikes: 1, wedgedStrikes: 1 });", "src/mount-liveness.js");
  ok(one !== lsrc, '⑤ the strikes anchors exist');
  const L1 = require(MC.write('src/mount-liveness.js', one, 'strikes1'));
  const [a] = run(L1, [W('hung', 'skipped', 'skipped', 0)]);
  ok(a.teardown === true, '⑤ CONTROL: strikes 1 ⇒ the SIGSTOP strike-1 assert is red (one silent sweep tears down)');
}

// ⑥ B-afc4 (lane mount-readers-blocked): a BLOCKED path is answered by every door in ms, never read. The fake FUSE is a
// reader that records the ask and NEVER resolves — a door that reads first would hang (or record) instead of answering.
{
  const DOOR = require(path.join(REPO, 'src/mount-door.js'));
  const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
  const DFS = require(path.join(REPO, 'src/design-fs.js'));
  const { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js'));
  const CTX = require(path.join(REPO, 'src/ctx-sync.js'));
  const { runUsageWalk } = require(path.join(REPO, 'src/usage-walker.js'));
  const os = require('node:os');
  const tmp6 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-door-'));
  const MP = path.join(tmp6, 'od'), PROJ = path.join(tmp6, 'projects'), PD = path.join(PROJ, '-home-x-proj');
  fs.mkdirSync(path.join(MP, 'ctx'), { recursive: true }); fs.mkdirSync(PD, { recursive: true });
  fs.writeFileSync(path.join(PD, 's1.jsonl'), '');
  const roots = [MP, PD];
  DOOR.register({ pathBlocked: (p) => roots.find((r) => p === r || p.startsWith(r + '/')) || false });
  const asked = [], warn = [];
  const fsp = fs.promises, rd0 = fsp.readdir, rds0 = fs.readdirSync, w0 = console.warn;
  fsp.readdir = (p, ...a) => { asked.push(String(p)); return new Promise(() => {}); };   // the silent FUSE
  fs.readdirSync = (p, ...a) => { if (String(p).startsWith(tmp6)) asked.push(String(p)); return rds0(p, ...a); };
  console.warn = (...a) => warn.push(a.join(' '));
  // the door answers BEFORE THE EVENT LOOP TURNS — no read, no worker, no timer (a door that read first would never
  // answer: the fake FUSE never resolves); that is the evidence, never a wall-clock bound (lane mirror-flake-hardening:
  // the old `< 50 ms` judged the machine). The ms are printed for information.
  const timed = async (fn) => { const t0 = performance.now(), r = {}; const p = (async () => { try { r.v = await fn(); } catch (x) { r.e = x; } })(); r.inTurn = await Promise.race([p.then(() => true), new Promise((res) => setImmediate(() => res(false)))]); r.ms = performance.now() - t0; return r; };
  // SafeFs: the pool's door — a pool whose pick records and whose worker never answers
  const sfs = Object.create(SafeFs.prototype);
  let picked = 0;
  Object.assign(sfs, { _closed: false, _blockedOf: DOOR.blocked, timeouts: { default: 60000 }, _pick: () => { picked++; return null; }, _inlineRun: () => new Promise(() => {}) });
  const sf = await timed(() => sfs.call('listDir', { path: path.join(MP, 'Docs') }));
  const sm = await timed(() => sfs.call('move', { src: '/var/tmp/x', dest: path.join(MP, 'x') }));
  ok(sf.e?.status === 503 && sf.e.code === 'storage-blocked' && sf.e.message === DOOR.SENTENCE && sm.e?.code === 'storage-blocked' && picked === 0 && gateOf(sf.inTurn) && verdictOf(sm.inTurn),
    `⑥ SafeFs refuses a blocked path at the pool door: 503 storage-blocked by the files route's sentence before the loop turned (${sf.ms.toFixed(1)} / ${sm.ms.toFixed(1)} ms; a move's dest too), no worker picked (${picked})`);
  const df = await timed(() => DFS.run('read', { dir: path.join(MP, 'design') }));
  ok(df.v?.ok === false && df.v.code === 'storage_blocked' && gateOf(df.inTurn) && !asked.some((p) => p.startsWith(MP)), `⑥ the design folder read answers storage_blocked before the loop turned (${df.ms.toFixed(1)} ms), never read (${df.v?.code})`);
  const tg = { _isPathShadowed: () => null, renderTaskMd() { asked.push('render'); return ''; }, notesNow: (t) => ({ dir: t.contextDir }) };   // lane task-group-context: _syncTaskMd asks the store for the 记笔记 row's folder
  const tt = await timed(() => { TaskGroupManager.prototype._syncTaskMd.call(tg, { id: 'T-1', contextDir: path.join(MP, 'ctx') }); TaskGroupManager.prototype._syncTaskMd.call(tg, { id: 'T-1', contextDir: path.join(MP, 'ctx') }); });
  ok(!asked.includes('render') && !fs.existsSync(path.join(MP, 'ctx', '.vibespace')) && warn.filter((l) => l.includes('TASK.md for T-1 skipped')).length === 1 && verdictOf(tt.inTurn),
    `⑥ the TASK.md writer skips a context folder under a blocked mount, said ONCE over two passes, before the loop turned (${tt.ms.toFixed(1)} ms)`);
  let dialled = 0;
  const cx = await timed(() => CTX.syncGroupCtxOverDevice({ hosts: { deviceBounded: () => { dialled++; return new Promise(() => {}); } }, hostId: 'h', group: { contextDir: path.join(MP, 'ctx') }, remoteDir: '/r' }));
  ok(cx.e?.code === 'storage-blocked' && dialled === 0 && verdictOf(cx.inTurn), `⑥ the group context sync is refused by name before the device is dialled, before the loop turned (${cx.ms.toFixed(1)} ms, dialled ${dialled})`);
  const cur = path.join(tmp6, 'cursors.json');
  const uw = await timed(() => { runUsageWalk({ projectsDir: PROJ, cursorFile: cur, home: tmp6 }); runUsageWalk({ projectsDir: PROJ, cursorFile: cur, home: tmp6 }); });
  ok(!uw.e && !asked.includes(PD) && warn.filter((l) => l.includes('[usage] walk skipped') && l.includes(PD)).length === 1 && verdictOf(uw.inTurn),
    `⑥ the usage walk skips a blocked project folder, said ONCE over two walks, before the loop turned (${uw.ms.toFixed(1)} ms${uw.e ? ', ' + uw.e.message : ''})`);
  // CONTROL: no manager registered (a worker / a process with no mounts) ⇒ the same asks reach the reader
  DOOR.register(null);
  asked.length = 0;
  sfs.call('listDir', { path: path.join(MP, 'Docs') }).catch(() => {});   // B-3b03: with no live worker the pool refuses by name — the PICK is what this control reads
  const dctl = await timed(() => DFS.run('read', { dir: path.join(MP, 'design') }));
  ok(picked === 1 && verdictOf(asked.includes(path.join(MP, 'design'))), '⑥ CONTROL: with no blocked root the SafeFs pick and the design readdir ARE reached (the legs above prove the door, not a dead reader)');
  ok(dctl.inTurn === false, '⑥ CONTROL: …and that read is still unanswered when the loop turns (the fake FUSE never resolves) — "before the loop turned" separates a door from a read');
  fsp.readdir = rd0; fs.readdirSync = rds0; console.warn = w0;
  fs.rmSync(tmp6, { recursive: true, force: true });
}
// ⑦ B-5ce7 (the owner's OneDrive 10-23/24: three wedged teardowns in a night, each reconnected in 2 min and wedged again in
// 10–30 min, 20+ hub stalls between): a WEDGE PARKS — no automatic reconnect, a For-you item with its Reconnect door — and the
// wedged chain is HELD (never reset to 0/0) while the listing is the same hung probe («list hung (still)») and the backend's
// answer is inconclusive. Every record here has its mount point under the scratch dir (customPath) and the rclone install road
// stubbed (round 2: a record without one resolves under HOME, and restore() may install rclone).
console.log('⑦ B-5ce7: a wedged mount is parked and said; the wedged chain is held while the listing is still hung');
const H = (backend, now = 0) => ({ ...W('ok', 'hung', backend, 0, now), list: { state: 'hung', ms: 80000, held: true } });
const heldSeq = (Lx) => run(Lx, [W('ok', 'hung', 'ok'), H('skipped'), H('skipped'), H('ok')]);
// ⑦'s mounts.js controls share ONE patched copy (one compile, not three): each edit is guarded by its own switch, set only
// while its control runs — A: the park removed (the backoff instead), B: the auto-remount's park check removed, K: the alive
// branch's resolve of the stopped-process notice removed, F: Reconnect's freshness rule removed. Each anchor must exist or its control is red by name.
const MUT7 = { A: ["        if (v.park) this._park(live, v, w, evidence);\n", "        if (v.park && !globalThis.__vsMut7.A) this._park(live, v, w, evidence);\n"],   // B-edbe: the park carries its evidence
  B: ["    if (m.parked) return this._parkTry(m);   // B-5ce7 + B-edbe", "    if (m.parked && !globalThis.__vsMut7.B) return this._parkTry(m);   // B-5ce7 + B-edbe"],   // B-edbe: a parked mount's own try (its ladder) — removed, it falls into the remount loop
  K: ["      if (first || this._killedSaid?.has(m.id)) {", "      if (!globalThis.__vsMut7.K && (first || this._killedSaid?.has(m.id))) {"],
  F: ["    if (ok !== 'starting' && lv && lv.verdict === 'alive' && lv.seq > s0) return", "    if (ok !== 'starting' && (globalThis.__vsMut7.F ? (!lv || lv.verdict === 'alive') : (lv && lv.verdict === 'alive' && lv.seq > s0))) return"] };
let mut7mod = null;
const mut7 = () => {
  if (mut7mod) return mut7mod;
  let src = fs.readFileSync(MOUNTS, 'utf8');
  for (const [k, [a, b]] of Object.entries(MUT7)) { ok(verdictOf(src.includes(a)), `⑦ the control anchor ${k} exists in src/mounts.js`); src = src.replace(a, b); }
  globalThis.__vsMut7 = {};
  return (mut7mod = require(MC.write('src/mounts.js', src, 'mut7')));
};
const withMut7 = async (k, fn) => { mut7(); globalThis.__vsMut7 = { [k]: true }; try { return await fn(); } finally { globalThis.__vsMut7 = {}; } };
{
  const [a, b] = run(L, [W('ok', 'hung', 'ok'), W('ok', 'hung', 'ok')]);
  ok(a.park === false && gateOf(b.teardown) && b.park === true && b.words.key === 'wedged' && verdictOf(/Reconnect in For you/.test(L.wordsFor('wedged', 'en', { N: 2 }))), '⑦ the wedged teardown PARKS (no automatic reconnect) and its words name the doors (Connect, Reconnect in For you)', JSON.stringify(b));
  const [, dn] = run(L, [W('ok', 'hung', 'error'), W('ok', 'hung', 'error')]);
  ok(dn.verdict === 'wedged' && gateOf(dn.teardown) && dn.park === false && dn.words.key === 'wedgedRetry', '⑦ a wedge whose provider REFUSED (a dead token: the fresh lsf says 401) is torn down but NOT parked — the reconnect meets the refusal and says its re-authorize words (r1 #3)', JSON.stringify(dn));
  const CEIL = L.probeCell(cloud).unreachableCeilingMs;
  const others = [run(L, [W('hung', 'skipped', 'skipped'), W('hung', 'skipped', 'skipped')])[1], L.livenessStep(undefined, { daemonAlive: false }, cloud), run(L, [W('ok', 'hung', 'hung', 0, 1000), W('ok', 'hung', 'hung', 0, 1000 + CEIL)])[1]];
  ok(verdictOf(others.every((v) => v.teardown && v.park === false)), '⑦ …and only an answered wedge: the dead / died / unreachable-ceiling teardowns keep the reconnect with backoff', JSON.stringify(others.map((v) => [v.verdict, v.park])));
  const held = heldSeq(L);
  ok(held[1].state.wedged === 1 && held[1].strikes.n === 1 && held[1].strikes.N === 2 && held[2].state.wedged === 1 && !held[1].teardown && !held[2].teardown && gateOf(held[3].teardown) && verdictOf(held[3].park),
    '⑦ «list hung (still)»: an inconclusive (skipped) backend neither advances nor resets the chain — never 0/0; the next answered sweep parks', JSON.stringify(held.map((v) => [v.verdict, v.strikes, v.state.wedged])));
  const outage = run(L, [W('ok', 'hung', 'ok'), H('hung'), H('ok')]);
  ok(outage[1].state.wedged === 0 && !outage.some((v) => v.teardown), '⑦ an OUTAGE (the backend silent too) breaks the chain even under «hung (still)» — the storage, not the daemon (r1 #12)', JSON.stringify(outage.map((v) => [v.verdict, v.state.wedged])));
  const fresh = run(L, [W('ok', 'hung', 'ok'), W('ok', 'hung', 'skipped'), W('ok', 'hung', 'ok')]);
  ok(!fresh.some((v) => v.teardown) && fresh[1].state.wedged === 0, '⑦ a FRESH hung listing with no backend answer still breaks the chain (the ① law: no comparison between ⇒ never a teardown)');
  const line = L.verdictLine('od', held[1], H('skipped'));
  ok(gateOf(/list hung \(still\)/.test(line)) && verdictOf(/strike 1\/2$/.test(line)), '⑦ the journal line says «hung (still)» · strike 1/2 (it read 0/0)', line);
}
const scratchRec = (D, extra = {}) => ({ id: 'od', name: 'OneDrive', type: 'onedrive', desired: 'mounted', customPath: path.join(D, 'mnt', 'od'), ...extra });
const noInstall = (mm) => { mm.maybeUpgradePinnedRclone = () => {}; mm.rcloneAvailable = () => true; return mm; };
async function parkLegs(MM, tag, { upTo = null, race = false } = {}) {   // upTo 'noRemount': a control stops after the sweeps it tests
  const os = require('node:os');
  const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-mlive-park-' + tag + '-'));
  const out = {};
  const parks = [], unparks = [], removedSaid = [], calls = { mount: 0, backoff: 0, internal: 0 };
  const listing = { hung: true, check: false };
  const warn = console.warn; console.warn = () => {};
  const stubbed = (mm, mounted) => {
    noInstall(mm);
    mm.isMounted = (m) => m.id === 'od' && mounted.v; mm._daemonAlive = () => mounted.v; mm._daemonPids = () => []; mm._kindOf = () => 'mount';   // its daemon lives while it is mounted
    mm._probeMountpoint = async (mp, ms, verb) => verb === 'attr' ? { health: 'ok', ms: 4 } : (listing.hung ? { health: 'hung', ms } : { health: 'ok', ms: 900 });
    mm._probeBackendAccess = async () => 'ok'; mm._accessErrorFor = async () => null;
    // the connect: the REAL first check (_afterMounted: _probeLiveness → _livenessApply) when `listing.check`, else none (a
    // mount() that returns without one — the isMounted early return)
    mm._killMountDaemon = () => {}; mm._mountInner = async (id) => { calls.mount++; mounted.v = true; if (listing.check) { const r = mm._state.mounts.find((x) => x.id === id); return mm._afterMounted(r, mm.pathOf(r)); } return true; };
    const nb = mm._noteReconnectBackoff.bind(mm); mm._noteReconnectBackoff = (id) => { calls.backoff++; nb(id); };
    mm.onPark = (m, info) => parks.push([m.id, info]); mm.onUnpark = (m, why) => unparks.push([m.id, why]); mm.onRemoved = (m) => removedSaid.push(m.id);
    return mm;
  };
  try {
    const mounted = { v: true };
    const mm = stubbed(new MM({ dataDir: D, broadcast: () => {} }), mounted);
    mm._state.mounts.push(scratchRec(D));
    const rec = () => mm._state.mounts.find((x) => x.id === 'od');
    // the teardown's internal unmount (stubbed: no fusermount); `race` = the person's Unmount lands while it is awaited
    mm.unmount = async (id, o) => { if (o && o.internal) { calls.internal++; mounted.v = false; if (race) rec().desired = 'unmounted'; } };
    await mm._healthSweep(); await mm._healthSweep();
    out.parked = { parked: rec() && rec().parked ? { verdict: rec().parked.verdict, strikes: rec().parked.strikes } : null, internal: calls.internal, backoff: calls.backoff, parks: parks.map(([id, i]) => [id, i.verdict, i.strikes]), row: mm.list().find((x) => x.id === 'od'), blocked: !!mm.pathBlocked(mm.pathOf(rec())) };
    if (race) return out;
    // two minutes later (the owner's journal: the remount came 2 min after each teardown): the backoff and EVERY path block
    // (the park's own too) are lifted here — so only the park check can stop the sweep's dead-mount branch
    // B-edbe: unblockPath no longer lifts a PARKED path (only the park's end does) — the park's own block is taken out of the map here
    mm._reconnects?.clear(); try { mm._blockedPaths?.delete(mm.pathOf(rec())); } catch { }
    await mm._healthSweep(); await mm._healthSweep();   // the sweep's dead-mount branch: no reconnect for a parked record
    out.noRemount = { mount: calls.mount, still: !!(rec() && rec().parked) };
    if (upTo === 'noRemount') return out;
    const p0 = parks.length;
    await mm.restore();
    out.restore = { mount: calls.mount, still: !!(rec() && rec().parked), error: mm.list().find((x) => x.id === 'od').error, refiled: parks.length === p0 + 1, blocked: !!mm.pathBlocked(mm.pathOf(rec())),
      provider: [parks[0] && parks[0][1].provider, parks[p0] && parks[p0][1].provider] };
    const mm2 = stubbed(new MM({ dataDir: D, broadcast: () => {} }), { v: false });   // a RESTART: the park is on disk
    const restored2 = mm2.restore();
    const blockedAtBoot = !!mm2.pathBlocked(mm2.pathOf(mm2._state.mounts.find((x) => x.id === 'od')));   // before ANY await of the boot
    await restored2;
    out.restart = { mount: calls.mount, still: !!(mm2._state.mounts.find((x) => x.id === 'od') || {}).parked, blockedAtBoot };
    delete mm.unmount;
    // the cure (主开发's must): a PARKED mount's folder is refused with ITS words naming its doors — never «try again in a moment»
    const DOOR = require(path.join(REPO, 'src/mount-door.js'));
    const mpOd = mm.pathOf(rec());
    DOOR.register(mm);
    try {
      const eP = DOOR.refusal(DOOR.blocked(mpOd + '/Docs/a.txt'));
      out.refusal = { message: eP.message, sentence: DOOR.sentenceFor(mpOd + '/Docs/a.txt'), parked: eP.parked, at: mm.parkedAt(mpOd + '/Docs') && mm.parkedAt(mpOd + '/Docs').id, sibling: mm.parkedAt(mpOd + '-other') };
      listing.hung = false; listing.check = true;   // the storage answers now, and the connect runs its REAL first check
      const RC = await mm.reconnect('od');   // the person's Reconnect (the For-you door's route)
      out.reconnect = { state: RC.state, ok: RC.ok, mount: calls.mount, parked: !!rec().parked, unparks: unparks.filter((u) => u[1] !== 'boot'), error: mm.list().find((x) => x.id === 'od').error, blocked: !!mm.pathBlocked(mm.pathOf(rec())) };
      out.refusalAfter = mm.parkedAt(mpOd);
    } finally { DOOR.register(null); }
    // the other two answers: a connect that ran NO check of its own, and one whose listing still hangs — both 'checking'
    const PVx = L.livenessStep({ wedged: 1, silent: 0, slow: 1, unreachableSince: 0 }, W('ok', 'hung', 'ok'), cloud);
    mm._park(rec(), PVx, {}); mounted.v = false; listing.check = false;
    out.noCheck = (await mm.reconnect('od')).state;
    mm._park(rec(), PVx, {}); mounted.v = false; listing.check = true; listing.hung = true;
    const RH = await mm.reconnect('od'); out.stillHung = RH.state;
    listing.check = false;
    const PV = L.livenessStep({ wedged: 1, silent: 0, slow: 1, unreachableSince: 0 }, W('ok', 'hung', 'ok'), cloud);
    mm._park(rec(), PV, {}); mounted.v = false;
    await mm.unmount('od');   // the person's Unmount (the real road: its mount point is under the scratch dir)
    out.unmount = { parked: !!rec().parked, desired: rec().desired, last: unparks[unparks.length - 1] };
    mm._park(rec(), PV, {});
    await mm.remove('od');
    out.remove = { gone: !mm._state.mounts.some((x) => x.id === 'od'), last: unparks[unparks.length - 1], removedSaid: removedSaid.slice() };
    // an EDIT that moves a parked record's folder: the park is still found at the path it was blocked at, and ends there
    mm._state.mounts.push(scratchRec(D, { id: 'mv', name: 'Moved' }));
    const mv = mm._state.mounts.find((x) => x.id === 'mv'); const oldMp = mm.pathOf(mv);
    mm._park(mv, PV, {}); mv.customPath = path.join(D, 'mnt', 'moved-elsewhere');
    out.moved = { found: (mm.parkedAt(oldMp) || {}).id, blocked: !!mm.pathBlocked(oldMp) };
    mm._unpark(mv, 'reconnect'); out.moved.after = !!mm.pathBlocked(oldMp);
  } catch (e) { out.err = String(e && e.stack || e); }
  finally { console.warn = warn; fs.rmSync(D, { recursive: true, force: true }); }
  return out;
}
{
  const P = await parkLegs(mod.MountManager, 'real');
  ok(!P.err && gateOf(P.parked.parked) && P.parked.parked.verdict === 'wedged' && P.parked.parked.strikes === 2 && P.parked.internal === 1 && P.parked.backoff === 0 && JSON.stringify(P.parked.parks) === JSON.stringify([['od', 'wedged', 2]]),
    '⑦ the manager: two wedged sweeps ⇒ ONE internal teardown, the record PARKED on disk (no reconnect backoff armed), the producer told once', JSON.stringify(P.parked || P.err));
  ok(P.parked && P.parked.row && P.parked.row.parked && P.parked.row.parked.verdict === 'wedged' && /trying again by itself at \d\d:\d\d \(try 1\) — Connect it to try now/.test(P.parked.row.error || '') && P.parked.blocked, '⑦ list(): the row carries `parked` and says why, with its doors; its path is BLOCKED while parked (the hub\'s own doors answer — r1 #6)', JSON.stringify(P.parked && P.parked.row && { parked: P.parked.row.parked, error: P.parked.row.error, blocked: P.parked.blocked }));
  ok(P.noRemount && P.noRemount.mount === 0 && P.noRemount.still, '⑦ the sweep\'s dead-mount branch never reconnects a parked mount BEFORE its own try\'s time (B-edbe: 2 min), even with every block lifted (the flap loop is gone)', JSON.stringify(P.noRemount));
  ok(P.restore && P.restore.mount === 0 && P.restore.still && /trying again by itself at \d\d:\d\d \(try 1\) — Connect it to try now/.test(P.restore.error || '') && P.restore.refiled && P.restore.blocked, '⑦ restore() keeps it disconnected, says why, blocks its path and re-files its item (merged by its key — r1 #16)', JSON.stringify(P.restore));
  ok(P.restore && P.restore.provider[0] && P.restore.provider[0] === P.restore.provider[1], '⑦ the cure: the item names the SAME provider at the park and at every restore (kept on the record)', JSON.stringify(P.restore && P.restore.provider));
  { const DOOR = require(path.join(REPO, 'src/mount-door.js'));
    ok(P.refusal && /^“OneDrive” is reconnecting by itself \(its listing kept hanging\) — the next try is at \d\d:\d\d; press Connect on its row to try now\.$/.test(P.refusal.message) && P.refusal.sentence === P.refusal.message && P.refusal.message !== DOOR.SENTENCE && P.refusal.parked === 'od' && P.refusal.at === 'od' && P.refusal.sibling === null,
      '⑦ the cure (the must): a PARKED mount\'s folder is refused with ITS words — B-edbe: it reconnects by itself, its next try named, press Connect on its row to try now — never «try again in a moment»; a sibling path is not it', JSON.stringify(P.refusal)); }
  ok(P.restart && P.restart.mount === 0 && P.restart.still && P.restart.blockedAtBoot, '⑦ a RESTART keeps the park (persisted on the record; the new manager\'s restore connects nothing) and its path is blocked BEFORE any connect of the boot is awaited (cure r2)', JSON.stringify(P.restart));
  ok(P.reconnect && P.reconnect.mount === 1 && !P.reconnect.parked && JSON.stringify(P.reconnect.unparks) === JSON.stringify([['od', 'reconnect']]) && !P.reconnect.error && !P.reconnect.blocked && P.refusalAfter === null, '⑦ the person\'s Reconnect (any mount()) ends the park — the producer told, the words cleared, the path unblocked, no parked refusal left', JSON.stringify(P.reconnect));
  { const FA = require(path.join(REPO, 'src/foryou-actions.js'));
    ok(gateOf(P.reconnect) && P.reconnect.ok === true && P.reconnect.state === 'pass' && FA.ROW_OF['mount-reconnect'].checkSaid.done === 'Reconnected — the storage answers again',
      '⑦ the cure: Reconnect on a parked mount whose storage answers — through the REAL first check (_afterMounted) — answers «pass»: the client says «Reconnected — the storage answers again»', JSON.stringify({ state: P.reconnect && P.reconnect.state }));
    ok(P.noCheck === 'checking' && P.stillHung === 'checking', '⑦ …and only then: a connect that ran no check of its own, or whose listing still hangs, answers «checking» — never the success words (cure r2: a verdict from before the press is not this connect\'s answer)', JSON.stringify({ noCheck: P.noCheck, stillHung: P.stillHung })); }
  ok(gateOf(P.moved) && P.moved.found === 'mv' && gateOf(P.moved.blocked) && P.moved.after === false, '⑦ an edit that moves a parked record\'s folder: the park is still found at the path it was blocked at, and its end unblocks THAT path (cure r2)', JSON.stringify(P.moved));
  ok(gateOf(P.unmount) && !P.unmount.parked && P.unmount.desired === 'unmounted' && JSON.stringify(P.unmount.last) === JSON.stringify(['od', 'unmounted']), '⑦ the person\'s Unmount ends the park', JSON.stringify(P.unmount));
  ok(gateOf(P.remove) && gateOf(P.remove.gone) && JSON.stringify(P.remove.last) === JSON.stringify(['od', 'removed']) && JSON.stringify(P.remove.removedSaid) === JSON.stringify(['od']), '⑦ removing the record ends the park and tells the producer (every item of it resolves)', JSON.stringify(P.remove));
  const R = await parkLegs(mod.MountManager, 'race', { race: true });
  ok(!R.err && gateOf(R.parked) && !R.parked.parked && R.parked.parks.length === 0 && R.parked.backoff === 0, '⑦ the person\'s Unmount landing while the teardown was awaited wins: no park, no item, no backoff (r1 #10)', JSON.stringify(R.parked || R.err));
}
{ // the producer over the REAL For-you store: ONE item per mount (its itemKey), origin server, its door; resolved at the end
  const os = require('node:os');
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const MP = require(path.join(REPO, 'src/server/mount-for-you.js'));
  const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-mlive-fy-'));
  const u = new UserTodoManager({ dataDir: D, onChange: () => {}, expirySweepMs: 0 });
  try {
    const pk = MP.create({ getUserTodos: () => u });
    const m = { id: 'od', name: 'Work OneDrive' };
    const NEXT7 = Date.UTC(2026, 11, 1, 10, 7, 0), AT7 = require(path.join(REPO, 'src/mount-liveness.js')).clockOf(NEXT7, 'en');   // B-edbe: the item names its next try
    pk.park(m, { strikes: 2, provider: 'OneDrive', n: 1, nextAt: NEXT7 }); pk.park({ ...m, name: 'Work OneDrive (renamed)' }, { strikes: 3, provider: 'OneDrive', n: 1, nextAt: NEXT7 });
    const open = u.forSession([MP.ITEM_KEY]);
    const it = open[0] || {};
    ok(open.length === 1 && it.origin === 'server' && it.kind === 'action' && it.action && it.action.type === 'mount-reconnect' && it.action.mountId === 'od'
      && it.text === `Storage Work OneDrive (renamed) is disconnected: its listing hung 3 times in a row while OneDrive answered — VibeSpace tries again by itself at ${AT7} (try 1)` && it.i18n && it.i18n.text.key === MP.TEXT,
      '⑦ the producer: a re-park with OTHER words (a renamed mount, another count) updates the ONE open item — its itemKey (r1 #18) — origin server, action mount-reconnect {mountId}', JSON.stringify(open.map((x) => ({ origin: x.origin, kind: x.kind, action: x.action, text: x.text }))));
    const FA = require(path.join(REPO, 'src/foryou-actions.js'));
    const row = FA.ROW_OF['mount-reconnect'] || {};
    ok(row.checkRoute === '/api/mounts/{mountId}/reconnect' && row.checkLabel === 'Reconnect' && gateOf(FA.CHECK_AGAIN_TYPES.includes('mount-reconnect')) && FA.ACTION_IDENTITY['mount-reconnect'] === 'mountId', '⑦ its registry row declares the door (the route with {mountId}, the verb Reconnect) and the merge identity');
    const n = pk.unpark(m, 'reconnect');
    ok(n === 1 && u.forSession([MP.ITEM_KEY]).length === 0 && u.get(it.id).status === 'done', '⑦ the park ends ⇒ the item resolves itself');
    const noLabel = MP.itemOf({ id: 'od', name: 'X', type: 'onedrive' }, { strikes: 2 });
    ok(noLabel.i18n.text.key === MP.TEXT_NOPROV && !('provider' in noLabel.i18n.text.params) && !/onedrive/.test(noLabel.text), '⑦ the cure: no provider label ⇒ a WHOLE sentence of its own (translated as one) — never a protocol value or an English filler inside a zh / ja one', JSON.stringify(noLabel.i18n.text));
    pk.park(m, { strikes: 2, provider: 'OneDrive' }); pk.killed(m); pk.stranded(m, { dest: '/x/s', path: '/x' });
    const nR = pk.removed(m);
    ok(nR === 3 && u.forSession([MP.ITEM_KEY]).length === 0, '⑦ the record removed ⇒ every open item of it resolves (park, stopped process, stranded files — the cap counts live records)', JSON.stringify({ nR }));
    const capOf = (count) => { const D2 = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-mlive-cap-')); const u2 = new UserTodoManager({ dataDir: D2, onChange: () => {}, expirySweepMs: 0 }); try { const f2 = MP.create({ getUserTodos: () => u2, mountCount: () => count }); let filed = 0; for (let i = 0; i < 25; i++) { try { if (f2.park({ id: 'm' + i, name: 'S' + i }, { strikes: 2, provider: 'OneDrive' })) filed++; } catch { } } return filed; } finally { try { u2.stop(); } catch { } fs.rmSync(D2, { recursive: true, force: true }); } };
    const c25 = capOf(25), c0 = capOf(0);
    ok(c25 === 25 && c0 === 20, '⑦ the cure: the key\'s open cap is sized by the number of mounts (25 parked mounts ⇒ 25 items); with no count it is the store\'s 20 (the 21st refused as full — the control)', JSON.stringify({ c25, c0 }));
  } finally { try { u.stop(); } catch { } fs.rmSync(D, { recursive: true, force: true }); }
}
async function killedLegs(MM, tag) {   // the merged B-f230: a hung process stopped ⇒ the person knows it until the mount answers again
  const os = require('node:os');
  const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-mlive-kill-' + tag + '-'));
  const said = [], warn = console.warn; console.warn = () => {};
  const out = {};
  try {
    const mounted = { v: true }, attr = { v: 'hung' };
    const mm = noInstall(new MM({ dataDir: D, broadcast: () => {} }));
    mm._state.mounts.push(scratchRec(D));
    mm.isMounted = (m) => m.id === 'od' && mounted.v; mm._daemonAlive = () => mounted.v; mm._daemonPids = () => []; mm._kindOf = () => 'mount'; mm._cpuTicks = () => 0;
    mm._probeMountpoint = async (mp, ms, verb) => verb === 'attr' ? (attr.v === 'hung' ? { health: 'hung', ms } : { health: 'ok', ms: 4 }) : { health: 'ok', ms: 900 };
    mm._probeBackendAccess = async () => 'ok'; mm._killMountDaemon = () => {};
    mm._mountInner = async () => { mounted.v = true; return true; };
    mm.unmount = async (id, o) => { if (o && o.internal) mounted.v = false; };
    Object.assign(mm, { onKilled: (m) => said.push(['killed', m.id]), onAnswered: (m) => said.push(['answered', m.id]), onStranded: (m, i) => said.push(['stranded', m.id, i.dest, i.path]) });
    await mm._healthSweep(); await mm._healthSweep();   // the root check silent twice, no CPU progress ⇒ dead: stopped
    out.killed = said.slice();
    attr.v = 'ok'; mm._reconnects?.clear(); try { mm.unblockPath(mm.pathOf(mm._get('od'))); } catch { }
    await mm._healthSweep();   // the sweep reconnects it (not parked: a stopped process is no wedge)
    await mm._healthSweep();   // …and it answers
    out.answered = said.slice();
    mm._noteStranded(mm._get('od'), '/x/od.stranded-20261117T2340');
    out.stranded = said[said.length - 1];
  } catch (e) { out.err = String(e && e.stack || e); }
  finally { console.warn = warn; fs.rmSync(D, { recursive: true, force: true }); }
  return out;
}
{
  const K = await killedLegs(mod.MountManager, 'real');
  ok(!K.err && JSON.stringify(K.killed) === JSON.stringify([['killed', 'od']]), '⑦ (B-f230) its hung process stopped (the dead teardown) ⇒ ONE stopped-process notice', JSON.stringify(K.killed || K.err));
  ok(!K.err && JSON.stringify(K.answered) === JSON.stringify([['killed', 'od'], ['answered', 'od']]), '⑦ (B-f230) …reconnected by itself (no park), and the notice resolves at its next answer', JSON.stringify(K.answered || K.err));
  ok(!K.err && gateOf(K.stranded) && K.stranded[0] === 'stranded' && K.stranded[2] === '/x/od.stranded-20261117T2340' && typeof K.stranded[3] === 'string' && K.stranded[3].length > 0, '⑦ (B-f230) stranded files moved aside ⇒ the producer told where (kept in For-you, not a toast only)', JSON.stringify(K.stranded || K.err));
  const msrc = fs.readFileSync(MOUNTS, 'utf8');
  ok(gateOf(/console\.warn\(`\[mounts\] mount \$\{id\}: its \$\{r\} daemon \(never mounted\) — killed`\);\n\s*await this\._killMountDaemon\(mp\);\n\s*this\._noteReconnectBackoff\(id\);\n\s*\}\n/.test(msrc)) && gateOf(/if \(this\._authRefused\(m\)\) \{ [^\n]*\}\n\s*else if \(r !== 'died'\) this\._saidKilled\(m\);/.test(msrc))
    && gateOf(/if \(v\.verdict === 'dead' \|\| v\.verdict === 'unreachable'\) this\._saidKilled\(live\);/.test(msrc)) && verdictOf(/const dest = await this\._ensureMountpointDir\(mp, \{ quarantine: true, id \}\)\.catch\(\(e\) => \{ this\._strandedRefused\(m, e\); this\._errors\.set\(id, this\._sayE\(id, e\)\); this\._notify\(\); throw e; \}\);[^\n]*\n\s*if \(dest\) this\._noteStranded\(m, dest\);/.test(msrc)),
    '⑦ (B-f230) every road that stops a mount\'s process says it: the STARTING hung / ceiling kill (but where the sweep does not start it again, a sign-in that is over: r16266), the dead and the unreachable-ceiling teardowns; a CephFS mount\'s stranded files too (r1 #4, #19)');
  const os = require('node:os');
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const MP = require(path.join(REPO, 'src/server/mount-for-you.js'));
  const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-mlive-fyk-'));
  const u = new UserTodoManager({ dataDir: D, onChange: () => {}, expirySweepMs: 0 });
  try {
    const fy = MP.create({ getUserTodos: () => u });
    const m = { id: 'od', name: 'Work OneDrive' };
    fy.killed(m); fy.killed(m); fy.stranded(m, { dest: '/x/od.stranded-1', path: '/x/od' }); fy.stranded(m, { dest: '/x/od.stranded-2', path: '/x/od' });
    const open = u.forSession([MP.ITEM_KEY]);
    const k = open.filter((i) => i.facts && i.facts.why === 'killed'), st = open.filter((i) => i.facts && i.facts.why === 'stranded');
    ok(k.length === 1 && k[0].kind === 'notice' && k[0].origin === 'server' && gateOf(/^Storage Work OneDrive stopped answering and was disconnected/.test(k[0].text)) && st.length === 1 && st[0].text === 'Files written into /x/od while storage Work OneDrive was disconnected were moved to /x/od.stranded-2 — nothing was deleted',
      '⑦ (B-f230) the producer: ONE stopped-process notice per mount; ONE stranded notice per mount, naming the latest folder (r1 #15: the key\'s open items are capped)', JSON.stringify(open.map((i) => [i.kind, i.text])));
    ok(fy.answered(m) === 1 && u.forSession([MP.ITEM_KEY]).filter((i) => i.facts && i.facts.why === 'killed').length === 0 && verdictOf(u.forSession([MP.ITEM_KEY]).some((i) => i.facts && i.facts.why === 'stranded')), '⑦ (B-f230) the answer resolves the stopped-process notice only (the stranded one is the person\'s)');
  } finally { try { u.stop(); } catch { } fs.rmSync(D, { recursive: true, force: true }); }
  const KC = await withMut7('K', () => killedLegs(mut7().MountManager, 'noanswer'));
  ok(gateOf(KC) && JSON.stringify(KC.answered) === JSON.stringify([['killed', 'od']]), '⑦ CONTROL: the alive branch\'s resolve removed ⇒ the stopped-process notice outlives the answer (red)', JSON.stringify(KC && (KC.answered || KC.err)));
}
{ // the door on the page and the wiring: the route's {mountId} filled from the item, the verb named by the row, its words in zh / ja
  const dict = (f) => { const txt = fs.readFileSync(path.join(REPO, 'src/lib', f), 'utf8'); return new Proxy({}, { get: (_, k) => txt.includes('\n  ' + JSON.stringify(String(k)) + ': "') }); };
  const Z = dict('i18n-zh.js'), J = dict('i18n-ja.js');
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const MP = require(path.join(REPO, 'src/server/mount-for-you.js'));
  const row = FA.ROW_OF['mount-reconnect'] || { checkSaid: {} };
  const keys = [row.checkAgain, row.checkLabel, ...['done', 'started', 'none', 'failed'].map((k) => row.checkSaid[k]), MP.TEXT, MP.TEXT_NOPROV, MP.DETAIL, MP.KILLED, MP.STRANDED, MP.STRANDED_MAYBE, ...['PARKED_NEXT', 'PARKED_TRYING', 'PARKED_REFUSED'].map((k) => require(path.join(REPO, 'src/mount-door.js'))[k])];   // B-edbe: the door's three parked sentences
  const miss = keys.filter((k) => typeof k !== 'string' || !Z[k] || !J[k]);
  ok(miss.length === 0, '⑦ every word of the mounts\' items and the door is in the zh and ja dictionaries', miss.join(' | '));
  const UTA = fs.readFileSync(path.join(REPO, 'src/lib/user-todos-actions.js'), 'utf8');
  const FILL = "const route = checkRow.checkRoute.replace(/\\{(\\w+)\\}/g, (_, k) => encodeURIComponent(String((rec.action && rec.action[k]) || '')));";
  ok(gateOf(UTA.includes(FILL)) && verdictOf(/const r = await fetchJson\(route, \{ method: 'POST'/.test(UTA)), '⑦ the client posts the row\'s route with the item\'s own field filled in, encoded (a row for one mount among many)');
  const IW = fs.readFileSync(path.join(REPO, 'src/lib/inbox-window.js'), 'utf8'), IWL = fs.readFileSync(path.join(REPO, 'src/lib/inbox-window-layout.js'), 'utf8');
  ok(gateOf(IW.includes("FY_ROW[ty].checkLabel ? t(FY_ROW[ty].checkLabel) : t('Check again')")) && verdictOf(IWL.includes("i.action.type === 'mount-reconnect'")), '⑦ the For-you window draws the parked item\'s verb (Reconnect, the row\'s label) in the check-again family');
  const WIRE = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(/Object\.assign\(mounts, \{ onPark: \(m, info\) => fy\.park\(m, info\), onUnpark: \(m\) => fy\.unpark\(m\), onKilled: \(m, info\) => fy\.killed\(m, info\), onAnswered: \(m\) => fy\.answered\(m\), onStranded: \(m, info\) => fy\.stranded\(m, info\), onRemoved: \(m\) => fy\.removed\(m\), onClientSwaps: \(g, memos\) => fy\.clientSwaps\(g, memos\) \}\);/.test(WIRE)
    && /app\.post\('\/api\/mounts\/:id\/reconnect', async \(req, res\) => \{\n  try \{ res\.json\(await mounts\.reconnect\(req\.params\.id\)\); \}/.test(WIRE) && /mountCount: \(\) => mounts\._state\.mounts\.length/.test(WIRE)
    && /const pk = mounts\.parkedAt\?\.\(p\);\n\s*if \(pk\) return res\.status\(503\)\.json\(\{ error: require\('\.\.\/mount-door\.js'\)\.parkedSentence\(pk\.name, pk\)/.test(fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8')),
    '⑦ the wiring: the manager\'s hooks are the producer\'s (mounts-plugins-wiring); the Reconnect route is MountManager.reconnect; the files route answers a parked folder with its words (r1 #17)');
  // THE DOOR CENSUS (cure r2): no reader spells the blocked sentence itself — every one asks DOOR.sentenceFor / refusal, so a
  // parked mount's words reach it; the 503 catches keep the door's own words
  const { execFileSync } = require('node:child_process');
  const srcFiles = execFileSync('git', ['ls-files', 'src'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter((f) => f.endsWith('.js'));
  const SENT = require(path.join(REPO, 'src/mount-door.js')).SENTENCE;
  const spellsIt = (t) => t.includes('DOOR.SENTENCE') || t.includes(SENT);   // the name or the words themselves (the cure's readers: files.js wrote the words)
  const spells = srcFiles.filter((f) => f !== 'src/mount-door.js' && spellsIt(fs.readFileSync(path.join(REPO, f), 'utf8')));
  const DOORS = ['src/design-fs.js', 'src/server/agent-tool-generators.js', 'src/server/root-facts.js', 'src/server/frame-host.js', 'src/server/published-pages.js', 'src/server/vault-run-door.js', 'src/webdav.js'];   // B-ba47 shape H: the boot's own read of the hub's tree (root-facts.js) asks the door too; every conversation's root keeps the ORCH's own reader and its door (B-1425)
  const asks = DOORS.filter((f) => fs.readFileSync(path.join(REPO, f), 'utf8').includes('DOOR.sentenceFor('));
  const FH = fs.readFileSync(path.join(REPO, 'src/server/frame-host.js'), 'utf8'), FR = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8');
  const keeps = FH.includes("e.code === 'storage-blocked' && e.message ? e.message : 'Storage not responding — try again in a moment.'") && (FR.match(/e\.code === 'storage-blocked' && e\.message \? e\.message : 'Storage not responding — try again in a moment\.'/g) || []).length === 2;
  const filesAsks = FR.includes("return res.status(503).json({ error: require('../mount-door.js').sentenceFor(p) });");
  ok(spells.length === 0 && asks.length === DOORS.length && gateOf(keeps) && verdictOf(filesAsks), `⑦ the door census: no src file but mount-door.js spells the blocked sentence, by name or by its words (${spells.join(', ') || 'none'}); the ${DOORS.length} doors ask DOOR.sentenceFor, the files route's 503 sentenceFor; the 503 catches of frame-host and files keep the door's own words`, JSON.stringify({ spells, asks, filesAsks }));
  ok(verdictOf(spellsIt(FR.replace("require('../mount-door.js').sentenceFor(p)", JSON.stringify(SENT).replace(/"/g, "'")))), '⑦ CONTROL: the files route writing the words itself again (the release\'s 503) ⇒ the census names it (red)');
}
{ // ⑦ controls
  const PA = await withMut7('A', () => parkLegs(mut7().MountManager, 'nopark', { upTo: 'noRemount' }));
  ok(gateOf(PA.parked) && !PA.parked.parked && PA.parked.backoff === 1 && gateOf(PA.noRemount) && PA.noRemount.mount === 1, '⑦ CONTROL: the park removed ⇒ the wedged mount is reconnected by the sweep (the flap loop — red)', JSON.stringify({ parked: PA.parked && PA.parked.parked, backoff: PA.parked && PA.parked.backoff, noRemount: PA.noRemount, err: PA.err }));
  const PB = await withMut7('B', () => parkLegs(mut7().MountManager, 'remounts', { upTo: 'noRemount' }));
  ok(gateOf(PB.noRemount) && PB.noRemount.mount === 1 && !PB.noRemount.still, '⑦ CONTROL: the auto-remount\'s park check removed ⇒ the sweep reconnects it (red)', JSON.stringify(PB.noRemount || PB.err));
  const PF = await withMut7('F', () => parkLegs(mut7().MountManager, 'nofresh'));
  ok(PF.noCheck === 'pass', '⑦ CONTROL: the freshness rule removed (no verdict ⇒ pass, round 1\'s) ⇒ a connect that ran no check says the success words (red)', JSON.stringify({ noCheck: PF.noCheck, err: PF.err }));
  const lsrc = fs.readFileSync(path.join(REPO, 'src/mount-liveness.js'), 'utf8');
  const fromC = "  const still = !!(w && w.list && w.list.state === 'hung' && w.list.held);";
  ok(verdictOf(lsrc.includes(fromC)), '⑦ the held-chain anchor exists');
  const LC = require(MC.write('src/mount-liveness.js', editAnchor(lsrc, fromC, '  const still = false;', "src/mount-liveness.js"), 'noheld'));
  const hc = heldSeq(LC);
  ok(hc[1].state.wedged === 0 && hc[1].strikes.n === 0 && !hc[3].teardown, '⑦ CONTROL: the held chain removed ⇒ «hung (still)» resets to 0/0 and the wedge never parks (red)', JSON.stringify(hc.map((v) => [v.verdict, v.strikes])));
}

// ── ⑧ 主开发 r9711 / r9714 / r9718: a HUNG ROOT CHECK whose daemon's own DOOR (its control socket) answered the sweep's one ask (its
// profile) is NOT DEAD — the owner's OneDrive on 2.369.436: ONE `ls -d` child, still asleep in the kernel at the second sweep («hung
// (still)»), made both strikes 54 s apart and its «cpu +0» witnessed nothing ⇒ torn down while its daemon lived. Each RED is the RELEASE's
// road in a copy (the door's road out of the table), the release's own words quoted from 7a58503bd, or an untrue rule named in its leg.
console.log('⑧ r9711 / r9718: a hung root check whose door answered is not dead — every verdict on a clock, the path held, the words true');
{
  const T0 = 1e6, M = 60e3, BOTH = { waiter: true, sleeper: true }, NONE8 = { waiter: false, sleeper: false };
  const RH = (now, { held = false, door = 'answered', backend = 'skipped', pacer = null, paced = null, cpu = 0, win = null, cut = false } = {}) => ({ daemonAlive: true, now, cpuTicks: cpu, ...(win != null ? { cpuWindowMs: win } : {}),
    attr: { state: 'hung', ms: held ? 54000 : 6000, held }, list: { state: 'skipped', ms: 0 }, backend: { state: backend, ms: backend === 'skipped' ? 0 : 2000 }, door, pacer, paced, cut });
  const vs = (seq) => seq.map((x) => x.verdict + (x.teardown ? '+TEARDOWN' : '')).join(' · ');
  const lsrc8 = fs.readFileSync(path.join(REPO, 'src/mount-liveness.js'), 'utf8');
  const tableCopy = (from, to, tag) => require(MC.write('src/mount-liveness.js', editAnchor(lsrc8, from, to, 'src/mount-liveness.js'), tag));
  const REL = tableCopy("    if (w && w.door === 'answered') {", '    if (false) {', 'r9711-release');   // THE RELEASE's road: the door never read
  const HOLD = L.ROOT_HOLD.blockMs;
  const seqOf = (n, f) => Array.from({ length: n }, (_, k) => f(k));

  // (a) THE SCENE: the provider throttles; the root check hangs (fresh, then held four sweeps), the door's profile shows the pacer waiting —
  // «limited», ONE sentence wherever it is reached (r9718 M5: the release's, «it does not answer for now»), the path held (M3)
  const scene = [RH(T0, { pacer: BOTH }), ...[1, 2, 3, 4].map((k) => RH(T0 + 54e3 + (k - 1) * M, { held: true, pacer: BOTH }))];
  const a = run(L, scene), ar = run(REL, scene);
  ok(a.every((x) => x.verdict === 'limited' && !x.teardown && !x.park && x.blockMs === HOLD && x.strikes.n === 0 && x.words.key === 'limited') && a[4].state.limitedSince === T0 && a[4].state.rootSince === T0,
    `⑧ (a) the root check hung five sweeps (fresh, then held), the door answered with the pacer waiting ⇒ ${vs(a)} — no strike, no teardown, no park, the path held ${HOLD / M} min at each, ONE episode clock`);
  ok(vs(ar) === 'dead · dead+TEARDOWN · dead · dead+TEARDOWN · dead', `⑧ (a) RED (the release's road, a copy): ${vs(ar)} — the held check's second strike tore a live daemon down 54 s after the first`);

  // (b) «UNANSWERED» (M1 «answered»): the door answered, nothing waits, the provider ANSWERED a fresh check — its 15 min, then TODAY's
  // strike road past the bound: strike 1 («the next check»), the teardown naming its cause and minutes (M7); the row's minutes are the
  // ONE deadline the code acts on (M6): the first sweep says 16, and the teardown comes at the 16th minute
  const quiet = seqOf(17, (k) => RH(T0 + k * M, { held: k > 0, backend: 'ok', pacer: NONE8 }));
  const b = run(L, quiet), br = run(REL, quiet);
  const left = b.slice(0, 15).map((x) => x.words.vars.min);
  ok(b.slice(0, 15).every((x) => x.verdict === 'unanswered' && !x.teardown && x.strikes.n === 0 && x.blockMs === HOLD && x.words.key === 'unanswered') && left.join() === '16,15,14,13,12,11,10,9,8,7,6,5,4,3,2'
    && b[15].verdict === 'dead' && !b[15].teardown && b[15].strikes.n === 1 && b[15].words.key === 'unansweredNext' && b[15].blockMs === HOLD
    && b[16].teardown === true && !b[16].park && b[16].words.key === 'waitedOut' && b[16].words.vars.min === left[0] && /^the root check hung while the daemon's own door answered — the folder not answering 16 min, past «unanswered»'s 15 min bound, 2 sweeps past it$/.test(b[16].reason),
    `⑧ (b) unanswered (the row's minutes ${left.join(' ')}), «the next check», then torn down at minute ${b[16].words.vars.min} — the first row's number — never parked: «${b[16].reason}»`);
  ok(br[1].verdict === 'dead' && br[1].teardown === true, `⑧ (b) RED (the release's road, a copy): ${vs(br.slice(0, 3))} — torn down at the second sweep`);

  // (b2) r9718 M1: EVERY OUTCOME OF THE FRESH ASK has a verdict under a bound — refused and nothing proved (the fresh process throttled,
  // inconclusive, its starter silent) hold on «unanswered»'s clock like an answer, never dead, never unbounded; only SILENCE is «unreachable»
  const outcome = (backend) => run(L, seqOf(17, (k) => RH(T0 + k * M, { held: k > 0, backend, pacer: NONE8 })));
  const oe = outcome('error'), os = outcome('skipped'), oh = run(L, seqOf(3, (k) => RH(T0 + k * M, { held: k > 0, backend: 'hung', pacer: NONE8 })));
  const osr = run(REL, seqOf(3, (k) => RH(T0 + k * M, { held: k > 0, backend: 'skipped', pacer: NONE8 })));
  const held15 = (o) => o.slice(0, 15).every((x) => x.verdict === 'unanswered' && !x.teardown && x.blockMs === HOLD) && o[16].teardown === true && o[16].words.key === 'waitedOut';
  ok(held15(oe) && held15(os) && vs(oh) === 'unreachable · unreachable · unreachable' && oh[0].words.key === 'unreachableRoot' && oh.every((x) => x.strikes.n === 0 && x.blockMs === HOLD),
    `⑧ (b2) the fresh check REFUSED ⇒ ${oe[0].verdict} ×15 then the bound; it PROVED NOTHING ⇒ ${os[0].verdict} ×15 then the bound (never dead, never unbounded); it got NO ANSWER ⇒ ${vs(oh)}`);
  ok(osr[1].teardown === true, `⑧ (b2) RED (the release's road, a copy): the fresh check proved nothing ⇒ ${vs(osr)} — the provider's own «slow down» made a teardown`);

  // (c) ONE CLOCK: «limited» for 25 min, then nothing waits — «unanswered» never stretches the episode past LIMITED.boundMs (30 + 15 never);
  // the run waited on its provider, so its teardown says so (M7)
  const mixed = [0, 5, 10, 15, 20, 25].map((k) => RH(T0 + k * M, { held: k > 0, pacer: BOTH })).concat([26, 27, 28, 29, 30, 31].map((k) => RH(T0 + k * M, { held: true, backend: 'ok', pacer: NONE8 })));
  const c = run(L, mixed);
  const OWN = tableCopy('pastEpisode = now - episode >= LIMITED.boundMs;', 'pastEpisode = false;', 'r9711-ownclock');
  const cr = run(OWN, mixed);
  ok(c.slice(0, 6).every((x) => x.verdict === 'limited') && c[6].verdict === 'unanswered' && c[6].words.vars.min === 5 && c[10].verdict === 'dead' && !c[10].teardown && c[11].teardown === true
    && c[11].words.key === 'waitedProvider' && c[11].words.vars.min === 31 && c[11].reason.includes('and calls waited on its provider'),
    `⑧ (c) one episode, one clock: limited 25 min, unanswered with ${c[6].words.vars.min} min left, torn down at minute 31 — «${L.wordsFor('waitedProvider', 'en', c[11].words.vars)}»`);
  ok(cr[10].verdict === 'unanswered' && cr[11].verdict === 'unanswered', `⑧ (c) RED («unanswered» on its own clock only, a copy): ${vs(cr.slice(5))} — the episode believed past its ${L.LIMITED.boundMs / M} min`);

  // (d) THE DOOR SILENT in its bound (law 3): «dead» as today — the strike's second witness is this sweep's own silence, so the held check
  // counts it — THE RELEASE's OWN VERDICTS, quoted from 7a58503bd's livenessStep (its hung root check's two returns), the reason saying the door
  const RELEASE_ROOT = [['dead', false, 1, 'silent', "the mount's own process did not answer a root check (strike 1 of 2)"],
    ['dead', true, 2, 'dead', "the mount's own process did not answer a root check 2 sweeps in a row (no CPU progress)"]];
  const shape = (seq, tail = '') => JSON.stringify(seq.map((x) => [x.verdict, x.teardown, x.strikes.n, x.words.key, x.reason.endsWith(tail) ? x.reason.slice(0, x.reason.length - tail.length) : x.reason]));
  const silent = [RH(T0, { door: 'silent' }), RH(T0 + 54e3, { held: true, door: 'silent' })];
  const d = run(L, silent), SOCK = '; its control socket did not answer either';
  ok(shape(d, SOCK) === JSON.stringify(RELEASE_ROOT) && d.every((x) => x.reason.endsWith(SOCK)) && d[0].blockMs === HOLD,
    `⑧ (d) the door silent at both sweeps ⇒ ${vs(d)} — the RELEASE's verdicts word for word (quoted from 7a58503bd), the reason saying the door: «${d[1].reason}»`);

  // (e) THE HELD CHECK IS ONE CHECK: a door that answers between two silent sweeps breaks the chain — never a second strike from the held check
  const between = [RH(T0, { door: 'silent' }), RH(T0 + M, { held: true, pacer: NONE8 }), RH(T0 + 2 * M, { held: true, door: 'silent' })];
  const e = run(L, between), er = run(REL, between);
  ok(vs(e) === 'dead · unanswered · dead' && e[2].strikes.n === 1 && !e.some((x) => x.teardown), `⑧ (e) silent, answered, silent ⇒ ${vs(e)} (strike ${e[2].strikes.n} of ${e[2].strikes.N}) — the held check made no strike while the door answered`);
  ok(er[1].teardown === true, `⑧ (e) RED (the release's road, a copy): ${vs(er)}`);

  // (f) NO DOOR — a kernel mount (CephFS: no daemon, no control socket), or an rclone daemon whose socket is ABSENT (r9718: never read as
  // a silent door): TODAY's COUNT, KEPT ON PURPOSE (主开发 r9714 (4): no second witness exists; a hung kernel mount must still come down).
  // A LIMIT, named — its oracle the release's own words; the journal says which of the two it was
  const ceph = PROVIDERS.rowOf('cephfs');
  const f = run(L, [RH(T0, { door: null }), RH(T0 + 54e3, { held: true, door: null })], ceph);
  const NONE_TAIL = '; it has no control socket to ask';
  const fn = run(L, [RH(T0, { door: 'none' }), RH(T0 + 54e3, { held: true, door: 'none' })]);
  ok(shape(f) === JSON.stringify(RELEASE_ROOT) && shape(fn, NONE_TAIL) === JSON.stringify(RELEASE_ROOT) && fn.every((x) => x.reason.endsWith(NONE_TAIL)),
    `⑧ (f) NO door — CephFS's kernel mount ⇒ ${vs(f)}, an rclone daemon with no socket ⇒ ${vs(fn)} («${fn[0].reason}»): the RELEASE's verdicts word for word (a LIMIT, kept on purpose)`);

  // (g) r9718 M2 — THE CPU of a held check over the whole interval: the guard's bar is a RATE (30 ticks over the root check's own 6 s ⇒
  // 300 over a minute), and CPU buys patience ONLY INSIDE the episode's one clock: a daemon burning ticks with its door silent is «busy»
  // to the bound, then struck and torn down. RED (CPU progress before the clock, a copy): «busy» for ever — at minute 40 still
  const cpuSeq = (cpu) => run(L, [RH(T0, { door: 'silent' }), RH(T0 + M, { held: true, door: 'silent', cpu, win: M })]);
  const g1 = cpuSeq(400), g2 = cpuSeq(250), g3 = run(L, [RH(T0, { door: 'silent', cpu: 30 })]);
  ok(vs(g1) === 'dead · slow' && g1[1].words.key === 'busy' && g1[1].blockMs === HOLD && vs(g2) === 'dead · dead+TEARDOWN' && vs(g3) === 'slow',
    `⑧ (g) a held check's minute: +400 ticks ⇒ ${vs(g1)} (working), +250 ⇒ ${vs(g2)} (under the bar's 300); a fresh check's +30 over its own 6 s ⇒ ${vs(g3)}`);
  const burn = [RH(T0, { door: 'silent' }), ...seqOf(40, (k) => RH(T0 + (k + 1) * M, { held: true, door: 'silent', cpu: 400, win: M }))];
  const gb = run(L, burn), gbr = run(tableCopy('    if (progress && !pastEpisode) {', '    if (progress) {', 'r9711-busyforever'), burn);
  const firstDead = gb.findIndex((x, k) => k > 0 && x.verdict === 'dead');
  ok(gb.slice(1, 30).every((x) => x.verdict === 'slow') && firstDead === 30 && gb[31].teardown === true, `⑧ (g) burning ticks, the door silent: busy to the episode's ${L.LIMITED.boundMs / M} min, struck at minute ${firstDead}, torn down at ${firstDead + 1}`);
  ok(gbr[40].verdict === 'slow' && !gbr.some((x) => x.teardown), `⑧ (g) RED (CPU progress before the clock, a copy): ${gbr[40].verdict} at minute 40 — held for ever`);
  // and the DOOR's witness comes FIRST: a door that answered is never «busy», whatever the CPU
  const g4 = run(L, [RH(T0, { pacer: NONE8, cpu: 900 }), RH(T0 + M, { held: true, pacer: NONE8, cpu: 900, win: M })]);
  ok(vs(g4) === 'unanswered · unanswered', `⑧ (g) the door answered, the daemon burning ticks ⇒ ${vs(g4)} — the door's witness first, CPU never outranks it`);

  // (h) «paced» at a hung root check: calls waiting in the daemon's own rate limit and the provider answering ⇒ paced (its one sentence);
  // the provider silent ⇒ unreachable, never paced; the unreachable row's minutes the deadline acted on, «the next check» under a minute
  const pq = (backend) => run(L, [RH(T0, { backend, pacer: NONE8, paced: { waiting: 41, rate: 2 } }), RH(T0 + M, { held: true, backend, pacer: NONE8, paced: { waiting: 12, rate: 2 } })]);
  const h1 = pq('ok'), h2 = pq('hung');
  const h3 = run(L, [{ ...W('ok', 'hung', 'hung', 0, T0) }, RH(T0 + 29.5 * M, { pacer: NONE8, backend: 'hung' })]);
  ok(vs(h1) === 'paced · paced' && h1[0].words.key === 'paced' && JSON.stringify(h1[0].words.vars) === '{"r":2,"m":41}' && vs(h2) === 'unreachable · unreachable' && h2[0].words.key === 'unreachableRoot' && h2[0].words.vars.min === 30 && h2[1].words.vars.min === 29
    && h3[1].verdict === 'unreachable' && h3[1].words.key === 'unreachableRootNext' && h2.every((x) => x.strikes.n === 0),
    `⑧ (h) its own rate limit, the provider answering ⇒ ${vs(h1)}; the provider silent ⇒ ${vs(h2)} (${h2[0].words.vars.min}, ${h2[1].words.vars.min} min); under a minute to its ceiling ⇒ «${h3[1].words.key}»`);
  // its read 2's MUST: the provider silent from the first sweep — the ceiling and the episode's bound fall on ONE sweep; the ceiling is
  // judged FIRST: torn down at minute 30, as the row said, its cause the provider's silence («gone»). RED (the bound judged first, a copy)
  const silentRun = seqOf(31, (k) => RH(T0 + k * M, { held: k > 0, backend: 'hung', pacer: NONE8 }));
  const hs = run(L, silentRun), hsr = run(tableCopy("      if (backend === 'hung' && now >= ceilingAt) {", "      if (backend === 'hung' && now >= ceilingAt && !pastEpisode) {", 'r9711-boundfirst'), silentRun);
  ok(hs[0].words.vars.min === 30 && hs[29].words.key === 'unreachableRootNext' && hs[30].teardown === true && hs[30].words.key === 'gone' && hs[30].words.vars.min === 30 && hs.slice(0, 30).every((x) => !x.teardown),
    `⑧ (h) the provider silent throughout: the row says 30 min, «within a minute» at minute 29, torn down at minute 30 — «${L.wordsFor('gone', 'en', hs[30].words.vars)}»`);
  ok(hsr[30].verdict === 'dead' && !hsr[30].teardown, `⑧ (h) RED (the bound judged before the ceiling, a copy): minute 30 is a strike («${hsr[30].words.key}»), the teardown a minute later than the row said`);

  // (i) THE WORDS (r9718 M5–M8), en / zh / ja: every key, every var filled, every English sentence whole on the row (its 300-character cut);
  // no cause past the witness, no «by itself», no promised effect; «unanswered» names the row's OWN two controls in the reader's language
  // (src/lib/sidebar-mounts.js: a mounted row's tr('Disconnect'), then the row's tr('Connect'); the i18n tables' own words) WITH what they
  // do to the bare folder (M8); one sentence for «limited» wherever it is reached
  const label = (f, k) => { const m = new RegExp(`^\\s*"${k}":\\s*"([^"]*)"`, 'm').exec(fs.readFileSync(path.join(REPO, f), 'utf8')); return m ? m[1] : null; };
  const SBX = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8');
  const ctl = { en: ['Disconnect', 'Connect'], zh: [label('src/lib/i18n-zh.js', 'Disconnect'), label('src/lib/i18n-zh.js', 'Connect')], ja: [label('src/lib/i18n-ja.js', 'Disconnect'), label('src/lib/i18n-ja.js', 'Connect')] };
  const keys = { limited: {}, paced: { r: 2, m: 41 }, pacedQueue: { m: 41 }, busy: { s: 6 }, unanswered: { min: 16 }, unansweredNext: {}, unreachableRoot: { min: 30 }, unreachableRootNext: {}, waitedOut: { min: 16 }, waitedProvider: { min: 31 }, remountHeld: {} };
  const filled = Object.entries(keys).every(([k, v]) => ['en', 'zh', 'ja'].every((lang) => { const s = L.wordsFor(k, lang, v); return s.length > 20 && !/[{}]/.test(s) && (!v.min || s.includes(String(v.min))) && (lang !== 'en' || s.length <= 300); }));
  const promise = Object.keys(keys).filter((k) => /by itself|does not help|helps|lets it|catch up|goes on/.test(L.wordsFor(k, 'en', keys[k])));
  const caution = { en: ['stop programs working in it', 'stays on this machine', 'moved aside at the next connect'], zh: ['停止在其中工作的程序', zhSays('A reconnect usually hangs it again, so VibeSpace does not reconnect it by itself. Anything written into its folder meanwhile stays on this machine and is moved aside at the next connect. Press Reconnect when it should be tried again.').match(/留在[^，]+/)[0], '移到一旁'], ja: ['プログラムを止めて', 'このマシンに残り', '別の場所へ移されます'] };
  const U = (k, lang) => L.wordsFor(k, lang, { min: 16 });
  const named = ['unanswered', 'unansweredNext'].every((k) => U(k, 'en').includes('Disconnect and Connect') && ['zh', 'ja'].every((lang) => ctl[lang].every((x) => !!x && (lang === 'zh' ? zhQuoted(x).test(U(k, lang)) : U(k, lang).includes(`「${x}」`))))
    && ['en', 'zh', 'ja'].every((lang) => caution[lang].every((x) => U(k, lang).includes(x))));
  ok(filled && named && promise.length === 0 && SBX.includes("tr('Disconnect')") && SBX.includes("tr('Connect')") && !('limitedRoot' in L.WORDS) && L.wordsFor('limited', 'en', {}).includes('so it does not answer for now'),
    `⑧ (i) ${Object.keys(keys).length} sentences in en / zh / ja, every number filled, every English one whole on the row; none promises (${promise.join() || 'none'}); «unanswered» names the row's own controls (${['en', 'zh', 'ja'].map((l) => ctl[l].join('/')).join(' · ')}) and the bare folder's caution; «limited» one sentence: «${L.wordsFor('limited', 'en', {})}»`);

  // (j) WHY 15 MIN — a POLICY the coordinator rules: the hub's own argv for a cloud mount bounds ONE call's longest wait on a silent provider
  // (its low-level tries × (its connect bound + its idle bound)); the bound covers that one call (a listing of many pages can wait longer).
  // RED (an argv whose idle bound is 5 min, a copy): the bound no longer covers one call
  const ARGV = require(path.join(REPO, 'src/mount-argv.js'));
  const longest = (A) => { const av = A.rcloneMountArgs({ row: cloud, remote: 'VS:', mountpoint: '/m', cacheDir: '/c' }), val = (f) => av[av.indexOf(f) + 1];
    const sec = (x) => { const m = /^(\d+)(s|m)$/.exec(String(x)); return m ? Number(m[1]) * (m[2] === 'm' ? 60 : 1) : NaN; };
    return Number(val('--low-level-retries')) * (sec(val('--timeout')) + sec(val('--contimeout'))); };
  const asrc = fs.readFileSync(path.join(REPO, 'src/mount-argv.js'), 'utf8');
  const A5 = require(MC.write('src/mount-argv.js', editAnchor(asrc, "'--timeout', '60s', '--contimeout', '15s',", "'--timeout', '5m', '--contimeout', '15s',", 'src/mount-argv.js'), 'r9711-argv5m'));
  const l0 = longest(ARGV), l5 = longest(A5);
  ok(Number.isFinite(l0) && l0 > 0 && l0 * 1000 <= L.UNANSWERED.boundMs && !(l5 * 1000 <= L.UNANSWERED.boundMs),
    `⑧ (j) one call's longest wait by the hub's own argv: ${l0} s ≤ «unanswered»'s ${L.UNANSWERED.boundMs / 1000} s; RED (an idle bound of 5 min, a copy): ${l5} s — not covered`);

  // (k) ITS READ's MUST: an episode clock only the LISTING kept (limited 75 min ago, the listing slow since) never tears down at once — a
  // root check that hangs with the door answering, past the bound, takes TODAY's strike road: strike 1, and no CPU patience past the bound
  // (M2). RED (past the bound torn down at that sweep, the first form, a copy)
  const LL = (now) => ({ ...W('ok', 'hung', 'skipped', 0, now), pacer: BOTH });
  const stale = [LL(T0), { ...W('ok', 'hung', 'skipped', 0, T0 + 40 * M) }, RH(T0 + 75 * M, { pacer: NONE8 })];
  const k1 = run(L, stale), k2 = run(L, [stale[0], stale[1], RH(T0 + 75 * M, { pacer: NONE8, cpu: 900 })]);
  const FIRST = tableCopy('      if (n >= P.strikes && !soon) {', '      if (true) {', 'r9711-firstform');
  const kr = run(FIRST, stale);
  ok(vs(k1) === 'limited · slow · dead' && k1[2].strikes.n === 1 && k1[2].words.key === 'unansweredNext' && k2[2].verdict === 'dead' && k2[2].strikes.n === 1,
    `⑧ (k) a listing's episode 75 min old, then ONE hung root check with the door answering ⇒ ${vs(k1)} (strike ${k1[2].strikes.n}, «the next check»); burning CPU changes nothing past the bound (${k2[2].verdict})`);
  ok(vs(kr.slice(2)) === 'dead+TEARDOWN', `⑧ (k) RED (past the bound torn down at that sweep, the first form, a copy): ${vs(kr)} — an answering door punished harder than a silent one`);

  // (l) ITS READ's S2: «unanswered»'s quiet clock runs only across CONSECUTIVE sweeps of the root road — the listing's own verdicts end it.
  // RED (the quiet clock carried through them, a copy)
  const LH = (now) => ({ ...W('ok', 'hung', 'skipped', 0, now), pacer: BOTH });
  const ql = [RH(T0, { pacer: NONE8 }), ...seqOf(14, (k) => LH(T0 + (k + 1) * M)), RH(T0 + 15 * M, { pacer: NONE8 })];
  const l1 = run(L, ql), lr = run(tableCopy("verdict !== 'unanswered' && !r.keepQuiet", 'false', 'r9711-quietcarried'), ql);
  ok(l1[0].verdict === 'unanswered' && l1[15].verdict === 'unanswered' && l1[15].state.unansweredSince === T0 + 15 * M && lr[15].verdict === 'dead',
    `⑧ (l) unanswered, 14 sweeps of the listing's own «limited», unanswered again ⇒ its quiet clock starts anew (${l1[15].words.vars.min} min left); RED (the clock carried through, a copy): ${lr[15].verdict} at once`);

  // (m) ITS READ's S3: the root road holds no listing — the wedged chain is reset there, as the release's root strike reset it. RED (the
  // chain held through «unanswered», a copy): wedged and parked
  const wq = [W('ok', 'hung', 'ok', 0, T0), ...seqOf(14, (k) => RH(T0 + (k + 1) * M, { held: k > 0, backend: 'ok', pacer: NONE8 })), W('ok', 'hung', 'ok', 0, T0 + 15 * M)];
  const m1 = run(L, wq), mr = run(tableCopy("state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, unreachableSince: answered(backend) ? 0 : s.unreachableSince", "state: { ...s, silent: 0, slow: s.slow + 1, unreachableSince: answered(backend) ? 0 : s.unreachableSince", 'r9711-wedgeheld'), wq);
  ok(m1[0].verdict === 'slow' && m1[0].strikes.n === 1 && m1[15].verdict === 'slow' && m1[15].strikes.n === 1 && !m1[15].teardown && mr[15].verdict === 'wedged' && mr[15].park === true,
    `⑧ (m) a listing's strike, 14 min unanswered, the listing hung again ⇒ ${m1[15].verdict} (strike ${m1[15].strikes.n}); RED (the chain held, a copy): ${mr[15].verdict}, parked`);

  // (n) r9718 M3: every verdict that keeps a hung root holds its path ROOT_HOLD (longer than the episode's whole bound — no late sweep
  // outruns it), and the alive verdict after ANY of them lifts it
  const kept = [a[0], b[0], b[15], c[10], d[0], g1[1], h1[0], h2[0]];
  const after = (seq) => L.livenessStep(seq[seq.length - 1].state, W('ok', 'ok', 'skipped', 0, T0 + 99 * M), cloud);
  ok(kept.every((x) => x.blockMs === HOLD) && HOLD > L.LIMITED.boundMs && [a, b.slice(0, 16), d.slice(0, 1), g1, h1, h2].every((seq) => after(seq).unblock === true),
    `⑧ (n) every verdict keeping a hung root holds the path ${HOLD / M} min (renewed at each; past the episode's ${L.LIMITED.boundMs / M}); the alive verdict after each lifts it`);

  // (o) S (r9718): ABSENCE is claimed only from a WHOLE profile — a cut one keeps the episode's longer clock, never «unanswered»'s 15
  const cut = run(L, seqOf(18, (k) => RH(T0 + k * M, { held: k > 0, backend: 'ok', pacer: NONE8, cut: true })));
  ok(cut[0].words.vars.min === 31 && cut.slice(0, 18).every((x) => x.verdict === 'unanswered') && cut[0].reason.includes('its profile cut: absence not claimed'),
    `⑧ (o) a CUT profile with no call seen ⇒ ${cut[0].verdict} on the episode's clock (${cut[0].words.vars.min} min left), still unanswered at minute 17 — absence never read off a cut profile`);

  // (p) its read 2: TWO STRIKES NEVER CLOSER THAN ONE SWEEP — past the bound, a sweep out of turn (the fs canary's, at a stalled pool) 10 s
  // after strike 1 counts nothing; the next sweep a minute later tears down. RED (no gap, a copy): torn down 10 s after the strike
  const gapSeq = [...quiet.slice(0, 16), RH(T0 + 15 * M + 10e3, { held: true, backend: 'ok', pacer: NONE8 }), RH(T0 + 16 * M, { held: true, backend: 'ok', pacer: NONE8 })];
  const gp = run(L, gapSeq), gpr = run(tableCopy('const STRIKE_GAP_MS = 50e3;', 'const STRIKE_GAP_MS = 0;', 'r9711-nogap'), gapSeq);
  ok(gp[15].strikes.n === 1 && !gp[16].teardown && gp[16].strikes.n === 1 && gp[17].teardown === true, `⑧ (p) strike 1, a sweep out of turn 10 s later ⇒ ${vs([gp[16]])} (still strike ${gp[16].strikes.n}), the next sweep ⇒ ${vs([gp[17]])}`);
  ok(gpr[16].teardown === true, `⑧ (p) RED (no gap, a copy): ${vs([gpr[16]])} 10 s after the strike — sooner than the row said`);

  // (q) its read 2: «paced» at a hung root is calls in the daemon's OWN limit — no wait on the provider witnessed: a later teardown says
  // «while its process ran», never «while it waited on its provider». RED (paced marking the provider, a copy)
  const pqSeq = [...seqOf(3, (k) => RH(T0 + k * M, { held: k > 0, backend: 'ok', pacer: NONE8, paced: { waiting: 41, rate: 2 } })), ...seqOf(17, (k) => RH(T0 + (k + 3) * M, { held: true, backend: 'ok', pacer: NONE8 }))];
  const qp = run(L, pqSeq), qpr = run(tableCopy("unreachableSince: 0, ...run() } });   // its own limit: no wait on the provider witnessed", "unreachableSince: 0, ...run(true) } });", 'r9711-pacedwaited'), pqSeq);
  const qd = qp.find((x) => x.teardown), qdr = qpr.find((x) => x.teardown);
  ok(qp[0].verdict === 'paced' && !!qd && qd.words.key === 'waitedOut' && !!qdr && qdr.words.key === 'waitedProvider',
    `⑧ (q) paced, then unanswered past its bound ⇒ torn down «${qd && qd.words.key}» (its process ran); RED (paced marking the provider, a copy): «${qdr && qdr.words.key}»`);

  // ── 主开发 r9782's follow: the full round's two musts and its required smalls ──
  const tableCopyN = (edits, tag) => { let t = lsrc8; for (const [from, to] of edits) t = editAnchor(t, from, to, 'src/mount-liveness.js'); return require(MC.write('src/mount-liveness.js', t, tag)); };
  // (r) MUST TWO (M5, M7): the fresh check ANSWERS fifteen sweeps, then is silent twice — «unreachable» only for the silence the state
  // COUNTED, with its own minutes (1), the strike before it saying its own sweep's witness; the row says what the journal says. RED
  // (f3912ee4a's rule — any silent last check called «unreachable» for the run's minutes, a copy)
  const lateSilent = seqOf(17, (k) => RH(T0 + k * M, { held: k > 0, backend: k >= 15 ? 'hung' : 'ok', pacer: NONE8 }));
  const r1 = run(L, lateSilent), rr = run(tableCopy("words: counted ? { key: 'gone', vars: { min: quiet } } :", "words: backend === 'hung' ? { key: 'gone', vars: { min } } :", 'r9782-silentlate'), lateSilent);   // stale-pins: kept (the red rebuilds f3912ee4a's rule)
  ok(r1[15].words.key === 'unreachableRootNext' && r1[16].teardown === true && r1[16].words.key === 'gone' && r1[16].words.vars.min === 1 && /the folder not answering 16 min; the fresh checks silent 1 min, past/.test(r1[16].reason),
    `⑧ (r) answered 15 times, then silent twice ⇒ «${L.wordsFor(r1[16].words.key, 'en', r1[16].words.vars)}» — the journal: «${r1[16].reason}»`);
  ok(rr[16].words.key === 'gone' && rr[16].words.vars.min === 16, `⑧ (r) RED (f3912ee4a's rule, a copy): «${L.wordsFor('gone', 'en', rr[16].words.vars)}» — 16 min of a silence the witness showed for 2`);
  // (r2) its read's MUST — the round's own (b) scene: the fresh check answers to minute 9, then is silent; the episode's bound passes at
  // minute 30: the strike says the unreachable road's sentence (its rows before it), the teardown «gone» for the 21 min of silence the state
  // counted. RED (the follow's first rule — a silence counted only from the run's start, a copy): «its process ran», 31 min
  const answeredThenSilent = seqOf(32, (k) => RH(T0 + k * M, { held: k > 0, backend: k >= 10 ? 'hung' : 'ok', pacer: NONE8 }));
  const r2 = run(L, answeredThenSilent), r2r = run(tableCopy("counted = backend === 'hung' && s.unreachableSince > 0;", "counted = backend === 'hung' && s.unreachableSince > 0 && s.unreachableSince <= from;", 'r9782-fromstart'), answeredThenSilent);
  ok(r2[29].words.key === 'unreachableRoot' && r2[29].words.vars.min === 2 && r2[30].words.key === 'unreachableRootNext' && r2[31].teardown === true && r2[31].words.key === 'gone' && r2[31].words.vars.min === 21,
    `⑧ (r2) answered to minute 9, silent since: «disconnected in ${r2[29].words.vars.min} min», «${r2[30].words.key}», then «${L.wordsFor('gone', 'en', r2[31].words.vars)}»`);
  ok(r2r[31].words.key === 'waitedOut' && r2r[31].words.vars.min === 31, `⑧ (r2) RED (a silence counted only from the run's start, a copy): «${L.wordsFor('waitedOut', 'en', r2r[31].words.vars)}»`);
  // (s) r9782 (b): the strike past a bound on the road where the provider has been silent since the run began says THAT road's sentence —
  // the row's previous one and the teardown that follows («gone», the silence's own minutes). RED (the strike's sentence always «not
  // answering», the tip, a copy)
  const silentFirst = [...seqOf(5, (k) => RH(T0 + k * M, { held: k > 0, backend: 'hung', pacer: NONE8 })), ...seqOf(15, (k) => RH(T0 + (k + 5) * M, { held: true, backend: 'skipped', pacer: NONE8 })), RH(T0 + 20 * M, { held: true, backend: 'hung', pacer: NONE8 }), RH(T0 + 21 * M, { held: true, backend: 'hung', pacer: NONE8 })];
  const s1 = run(L, silentFirst), sr = run(tableCopy("words: { key: backend === 'hung' ? 'unreachableRootNext' : 'unansweredNext', vars: {} }", "words: { key: 'unansweredNext', vars: {} }", 'r9782-strikewords'), silentFirst);   // stale-pins: kept (the red rebuilds f3912ee4a's strike words)
  ok(s1[0].words.key === 'unreachableRoot' && s1[20].verdict === 'dead' && s1[20].words.key === 'unreachableRootNext' && s1[21].teardown === true && s1[21].words.key === 'gone' && s1[21].words.vars.min === 21,
    `⑧ (s) silent from the run's start, then nothing proved, then silent past the quiet bound: the strike says «${s1[20].words.key}», the teardown «${L.wordsFor('gone', 'en', s1[21].words.vars)}»`);
  ok(sr[20].words.key === 'unansweredNext' && sr[21].words.key === 'gone', `⑧ (s) RED (the strike's sentence the other road's, a copy): «${sr[20].words.key}» then «${sr[21].words.key}» — a row that contradicts the teardown after it`);
  // (t) r9782 (a): ONE CLOCK, ONE CHAIN past the episode's bound — a root check that hangs one sweep and a listing the next count together:
  // torn down at the second, naming the folder's cause. RED (each road resetting the other's strikes past the bound, the tip, a copy):
  // eight sweeps by turns, never torn down, the row promising a restart within a minute at every other one
  const turnsSeq = [...[0, 5, 10, 15, 20, 25].map((k) => RH(T0 + k * M, { held: k > 0, pacer: BOTH })),
    ...seqOf(8, (k) => (k % 2 === 0 ? RH(T0 + (31 + k) * M, { held: true, backend: 'ok', pacer: NONE8 }) : { ...W('ok', 'hung', 'ok', 0, T0 + (31 + k) * M) }))];
  const t1 = run(L, turnsSeq), tr = run(tableCopyN([['const chain = pastB && s.strikeDoor === 1 && Math.max(s.silent, s.wedged) > 0;', 'const chain = false;'], ['const prevN = pastEpisode && s.strikeList === 1 ? Math.max(s.silent, s.wedged) : s.silent;', 'const prevN = s.silent;']], 'r9782-twochains'), turnsSeq);
  ok(t1[6].verdict === 'dead' && t1[6].strikes.n === 1 && t1[7].teardown === true && t1[7].words.key === 'waitedProvider' && t1[7].words.vars.min === 32,
    `⑧ (t) past the bound, the root check then the listing ⇒ ${vs(t1.slice(6, 8))} — «${L.wordsFor('waitedProvider', 'en', t1[7].words.vars)}»`);
  ok(!tr.some((x) => x.teardown) && tr.filter((x) => x.words.key === 'unansweredNext').length >= 4, `⑧ (t) RED (two chains past the bound, the tip, a copy): ${vs(tr.slice(6))} — never torn down`);
  // (t2) its read: the other order — a listing's strike, then the root check's — is the same chain (the root road's half, with its own
  // red); and two strikes of the chain are never closer than one sweep, either way (a sweep out of turn, the fs canary's, 10 s later)
  const limited6 = [0, 5, 10, 15, 20, 25].map((k) => RH(T0 + k * M, { held: k > 0, pacer: BOTH }));
  const LS = (t) => ({ ...W('ok', 'hung', 'ok', 0, t) }), RS = (t) => RH(t, { held: true, backend: 'ok', pacer: NONE8 });
  const listFirst = [...limited6, LS(T0 + 31 * M), RS(T0 + 32 * M)];
  const lf = run(L, listFirst), lfr = run(tableCopy('const prevN = pastEpisode && s.strikeList === 1 ? Math.max(s.silent, s.wedged) : s.silent;', 'const prevN = s.silent;', 'r9782-roothalf'), listFirst);
  const gapA = run(L, [...limited6, RS(T0 + 31 * M), LS(T0 + 31 * M + 10e3), LS(T0 + 32 * M)]), gapB = run(L, [...limited6, LS(T0 + 31 * M), RS(T0 + 31 * M + 10e3), RS(T0 + 32 * M)]);
  const gapR = run(tableCopy('const STRIKE_GAP_MS = 50e3;', 'const STRIKE_GAP_MS = 0;', 'r9782-chaingap'), [...limited6, RS(T0 + 31 * M), LS(T0 + 31 * M + 10e3)]);
  ok(lf[6].verdict === 'slow' && lf[7].teardown === true && !lfr[7].teardown && !gapA[7].teardown && gapA[8].teardown === true && !gapB[7].teardown && gapB[8].teardown === true && gapR[7].teardown === true,
    `⑧ (t2) a listing's strike then the root check's ⇒ ${vs(lf.slice(6))} (RED, the root road's half out, a copy: ${vs(lfr.slice(6))}); 10 s apart either way ⇒ no teardown (${vs(gapA.slice(6))} · ${vs(gapB.slice(6))}); RED (no gap, a copy): ${vs(gapR.slice(6))}`);
  // (t3) r9865 (a), the short round's scene: a listing's strike made BEFORE the episode's bound never joins the chain past it — limited
  // from minute 0, the root check hung with the door answering at 28 («unanswered»), the listing hung at 29 (a strike inside the bound),
  // the root check again at 30 and 31: strike one at 30 (the first sweep past the bound), the teardown at 31, «2 sweeps past it» true.
  // RED (e036ade7d, a copy): torn down at 30, the first sweep past the bound, its journal saying «2 sweeps past it» after one
  const preBound = [...limited6, RS(T0 + 28 * M), LS(T0 + 29 * M), RH(T0 + 30 * M, { held: false, backend: 'ok', pacer: NONE8 }), RS(T0 + 31 * M)];
  const pb = run(L, preBound), pbr = run(tableCopy('const prevN = pastEpisode && s.strikeList === 1 ? Math.max(s.silent, s.wedged) : s.silent;', 'const prevN = pastEpisode ? Math.max(s.silent, s.wedged) : s.silent;', 'r9865-prebound'), preBound);   // stale-pins: kept (the red rebuilds e036ade7d's line)
  ok(pb[6].verdict === 'unanswered' && pb[7].verdict === 'slow' && pb[8].verdict === 'dead' && pb[8].strikes.n === 1 && !pb[8].teardown && pb[9].teardown === true && /, 2 sweeps past it$/.test(pb[9].reason) && pbr[8].teardown === true,
    `⑧ (t3) a listing's strike inside the bound, then the root check past it ⇒ ${vs(pb.slice(6))} — torn down at minute 31 (…${pb[9].reason.slice(-46)}); RED (e036ade7d, a copy): ${vs(pbr.slice(6))}`);
  // (u) r9782 (c): a HELD remount keeps the teardown's cause on the row — the cause's own sentence first, the wait beside it, in the
  // reader's language; with no teardown cause, the wait alone (the row still draws it under its failure head: a named limit)
  const heldOf = (cause, vars) => ['en', 'zh', 'ja'].map((lang) => [L.wordsFor('remountHeld', lang, { ...vars, cause }), L.wordsFor(cause, lang, vars), L.wordsFor('heldAfter', lang, {})]);
  const causes = { waitedOut: { min: 16 }, waitedProvider: { min: 31 }, gone: { min: 30 }, dead: { N: 2 }, wedgedRetry: { N: 2 }, parked: { N: 2, n: 3, at: Date.UTC(2026, 11, 7, 10, 42) } };
  const keeps = Object.entries(causes).every(([k, v]) => heldOf(k, v).every(([h, c, a]) => h.startsWith(c) && h.endsWith(a)) && ['en', 'zh', 'ja'].every((lang) => L.wordsFor('remountHeld', lang, { ...v, cause: k }).length <= 300));   // r9865: the bound in every language
  ok(keeps && L.wordsFor('remountHeld', 'en', {}) === L.WORDS.remountHeld.en && L.HELD_CAUSES.length === 6,
    `⑧ (u) a held remount says its teardown's cause first and the wait beside it, en / zh / ja, whole on the row — «${L.wordsFor('remountHeld', 'en', { min: 16, cause: 'waitedOut' })}»`);
}

console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed)`);
process.exit(fail ? 1 : 0);
