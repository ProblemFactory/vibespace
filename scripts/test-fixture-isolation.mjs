#!/usr/bin/env node
// THE STANDING SWEEP: no suite's synthetic transcript may live in the REAL
// ~/.claude/projects (2026-09-09).
//
// WHY. Two of the three synthetic-transcript suites spawned the worktree server
// with the INHERITED HOME and wrote their fixture into the developer's own
// `~/.claude/projects`, because the server can only discover a transcript that
// lives under the home it is running with. The machine's PRODUCTION VibeSpace
// instance polls that directory: it listed the fixture as a stopped
// "conversation", and its usage walk ingested every hand-written `usage` block
// into the permanent ledger. MEASURED on the author's instance:
//   · 79,533 ledger rows for the two synthetic session ids, claiming 982,140
//     tokens of `claude-fable-5` that were never spent
//   · 222 permanently dead cursor entries in data/usage-history/_cursors.json
//   · `acct: null` on every row ⇒ attributed to the machine login `__global__`
//     and counted into the `costSince` of its anchor pairs — i.e. into the
//     learned burn rate the quota estimator spends against.
// The owner saw a Fable conversation, and Fable usage, that never happened.
//
// WHAT THIS SUITE IS. The suites now isolate HOME and the production readers
// skip the convention, but neither is a MEASUREMENT. This is: it runs the PURE
// rule (src/fixture-guard.js `fixtureLitter`) over the real projects directory
// and goes red when a fixture entry is there. It PRINTS the rule, because a
// sweep whose rule lives only in its assert message teaches nobody what to do
// when it is red.
//
// SCOPE, STATED. It is a FAST-tier suite placed LAST in the table, so within
// the fast tier it truly runs after every suite that could litter. The heavy
// tier is detached and runs later — a heavy-tier leak is caught by the NEXT
// push's fast tier, not by this run. Naming that boundary is cheaper than
// pretending it does not exist.
//
// Run: node scripts/test-fixture-isolation.mjs
import { scratch, scratchHome, fixtureSid, handedHome, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code; its sweep reads the HANDED home through the one accessor (HOME_WATCHERS)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
// B-1279 (主开发 r9481, lane bl-ci): a PLANT's start is BUILT AT RUN TIME FROM PIECES, so this file's text holds no start
// (scripts/test-start-scrub-debt.mjs); every planted text passes plantText(), and their digest is printed at the end — the same
// before and after the rebuild (a plant that lost a character by it is seen)
const PLANT_SPAWN = ['sp', 'awn'].join('');
const PLANTED_TEXTS = [];
const plantText = (t) => { PLANTED_TEXTS.push(t); return t; };
const plantDigest = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const require = createRequire(import.meta.url);
const G = require('../src/fixture-guard.js');

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + String(e).slice(0, 400) : '')); } };

console.log('\nTHE RULE\n    ' + G.SWEEP_RULE + '\n');

// ── ① THE PURE RULE ────────────────────────────────────────────────────────
{
  const enc = (p) => p.replace(/[/._]/g, '-');
  ok(verdictOf(G.isFixtureProjectDir(enc('/tmp/vs-chatpage-test-4242'))), 'a scratch() cwd encodes to a fixture project dir');
  ok(verdictOf(G.isFixtureProjectDir(enc('/tmp/vs-chat-e2e-cwd-Q9oyO8'))), '…including mkdtemp-style suffixes with UPPERCASE random chars');
  ok(verdictOf(G.isFixtureProjectDir(enc('/var/tmp/vs-mmjump-test-9'))), '…and a /var/tmp TMPDIR');
  ok(!G.isFixtureProjectDir(enc('/home/u/workspace/vibespace')), 'a real project dir is NOT a fixture');
  ok(!G.isFixtureProjectDir(enc('/tmp/vsv-probe')), "a /tmp dir that does not carry the 'vs-' prefix is not the convention (an older one-off name is out of scope, and this suite says so rather than widening silently)");
  ok(!G.isFixtureProjectDir('-tmp-vs-'), 'the bare prefix with no tail is not a fixture dir');
  ok(gateOf(G.isFixtureSid(fixtureSid('1'))) && verdictOf(G.isFixtureSid('E2E00000-0000-4000-8000-00000000000A')),
    'the synthetic sid family is recognised, case-insensitively');
  ok(!G.isFixtureSid('c136a0b4-1111-4222-8333-444444444444'), 'a real conversation UUID is not a fixture sid');
  ok(gateOf(G.isFixtureCwd('/tmp/vs-deskresume-cwd-7')) && !G.isFixtureCwd('/home/u/work'),
    'isFixtureCwd answers the same question about a stored row’s cwd field');
  // scratch() and the guard must agree BY CONSTRUCTION — that is the whole
  // point of the shared constant.
  ok(verdictOf(G.isFixtureProjectDir(enc(scratch('sweep-selftest')))),
    'scratch() mints a path this rule recognises (the suites and the sweep read ONE constant)');
}

// ── ② THE SWEEP DECISION (pure, so the controls can drive it) ──────────────
{
  const now = 1_000_000_000_000;
  const old = now - G.FIXTURE_STALE_MS - 60_000;
  const young = now - 5_000;
  const r = G.fixtureLitter([
    { name: '-home-u-workspace-vibespace', mtimeMs: old },       // a real project
    { name: '-tmp-vs-chatpage-test-1', mtimeMs: old },           // LITTER
    { name: '-tmp-vs-wire-probe-abc', mtimeMs: young },          // declared, in flight
    { name: '-tmp-vs-wire-probe-def', mtimeMs: old },            // declared, but STALE
  ], { now });
  ok(verdictOf(r.offenders.some((o) => o.name === '-tmp-vs-chatpage-test-1')), 'an undeclared fixture dir is an offender');
  ok(!r.offenders.some((o) => o.name === '-home-u-workspace-vibespace'), 'a real project dir is never an offender');
  ok(verdictOf(r.spared.some((s) => s.name === '-tmp-vs-wire-probe-abc' && s.why)),
    'a DECLARED real-home fixture in flight is SPARED, with the declared reason');
  ok(verdictOf(r.offenders.some((o) => o.name === '-tmp-vs-wire-probe-def' && o.declared)),
    '…and the same declared prefix past the staleness threshold IS an offender (declared means "while running", not "for ever")');
  ok(typeof r.rule === 'string' && r.rule.length > 100, 'the decision carries the rule it applied');

  // ── ②b THE IN-FLIGHT GRACE (r3) ────────────────────────────────────────────
  // REPRODUCED before this was written: on this box, running the full fast
  // tier, a `-tmp-vs-chat-e2e-cwd-<mkdtemp>` dir 4 min old — created by a
  // CONCURRENT PRE-FIX checkout, a shape only master's test-chat-e2e can mint —
  // made `npm run ci` exit 1 here, in a worktree that could not have created
  // it, cannot remove it (every sweeper's floor is FIXTURE_STALE_MS) and is
  // provably unharmed by it (the walk ingests 0 events, discovery skips it).
  // The grace is OPT-IN so the per-suite censuses keep absolute strictness.
  {
    const nowMs = 2_000_000_000_000;
    const younger = nowMs - 4 * 60_000;          // the reproduced 4-min leftover
    const stale = nowMs - G.FIXTURE_STALE_MS - 1_000;
    const rows = [{ name: '-tmp-vs-chat-e2e-cwd-paw5IT', mtimeMs: younger }];
    const swept = G.fixtureLitter(rows, { now: nowMs, graceMs: G.FIXTURE_STALE_MS });
    const sp = swept.spared.find((s) => s.name === '-tmp-vs-chat-e2e-cwd-paw5IT');
    ok(swept.offenders.length === 0 && gateOf(sp) && sp.declared === false && verdictOf(/concurrent|running right now/i.test(sp.why)),
      'GRACE: the whole-directory sweep SPARES an undeclared fixture dir younger than the threshold, and NAMES it (undeclared ⇒ declared:false, with a reason that says why nothing may remove it yet)',
      JSON.stringify(swept));
    // NEGATIVE CONTROL ①: the grace expires. A grace that never expires is the
    // vacuous direction — it would delete the sweep.
    const stillSwept = G.fixtureLitter([{ name: '-tmp-vs-chat-e2e-cwd-paw5IT', mtimeMs: stale }],
      { now: nowMs, graceMs: G.FIXTURE_STALE_MS });
    ok(stillSwept.offenders.length === 1 && stillSwept.offenders[0].declared === false,
      'NEGATIVE CONTROL: the SAME dir past the threshold is still an offender (the grace expires; it is "not yet litter", never "not litter")',
      JSON.stringify(stillSwept));
    // NEGATIVE CONTROL ②: the grace is OPT-IN. The four per-suite censuses call
    // fixtureLitter(added) with no options, on entries they already know are
    // new — mtime ≈ now, so ageMs can be 0. `graceMs > 0` is what keeps
    // `0 <= 0` from silently sparing a suite's own litter.
    const perSuite = G.fixtureLitter([
      { name: '-tmp-vs-chatpage-test-1', mtimeMs: nowMs },        // ageMs === 0
      { name: '-tmp-vs-chat-e2e-cwd-paw5IT', mtimeMs: younger },
    ], { now: nowMs });
    ok(perSuite.offenders.length === 2 && perSuite.spared.length === 0,
      'NEGATIVE CONTROL: with NO graceMs (the per-suite censuses\' call shape) a brand-new fixture dir — ageMs === 0 included — is STILL an offender',
      JSON.stringify(perSuite));
    // …and the decision reports the grace it applied, so the printed line and
    // the assert text cannot drift from the rule.
    ok(swept.graceMs === G.FIXTURE_STALE_MS && perSuite.graceMs === 0,
      'the decision carries the grace it applied (0 unless the caller opted in)');
    // The DECLARED spare keeps its own shape: same field, different reason.
    const dec = G.fixtureLitter([{ name: '-tmp-vs-wire-probe-abc', mtimeMs: younger }], { now: nowMs, graceMs: G.FIXTURE_STALE_MS });
    ok(dec.spared.length === 1 && dec.spared[0].declared === true && dec.spared[0].why !== G.IN_FLIGHT_WHY,
      'a DECLARED prefix is still spared for its OWN declared reason, never absorbed into the in-flight grace (the two answers stay distinguishable)',
      JSON.stringify(dec.spared));
  }
}

// ── ③ THE CONTROL: plant one under a THROWAWAY home and prove it is caught ──
// The real home must never be written to by this suite — so the "can this rule
// go red" proof happens somewhere disposable, and the assertion below about the
// REAL home is a pure read.
{
  const home = scratchHome('fixiso-control', fs);
  const projects = path.join(home, '.claude', 'projects');
  const cwd = scratch('fixiso-planted');
  const planted = path.join(projects, cwd.replace(/[/._]/g, '-'));
  const innocent = path.join(projects, '-home-u-some-real-project');
  fs.mkdirSync(planted, { recursive: true });
  fs.mkdirSync(innocent, { recursive: true });
  fs.writeFileSync(path.join(planted, `${fixtureSid('1')}.jsonl`),
    JSON.stringify({ type: 'assistant', message: { id: 'msg_1', model: 'claude-fable-5', usage: { input_tokens: 10, output_tokens: 50 } } }) + '\n');
  // back-date it past the threshold so it is litter, not a run in flight
  const old = (Date.now() - G.FIXTURE_STALE_MS - 60_000) / 1000;
  fs.utimesSync(planted, old, old);

  const entries = fs.readdirSync(projects, { withFileTypes: true })
    .map((d) => ({ name: d.name, mtimeMs: fs.statSync(path.join(projects, d.name)).mtimeMs }));
  const r = G.fixtureLitter(entries);
  ok(r.offenders.length === 1 && r.offenders[0].name === path.basename(planted),
    'CONTROL: a planted fixture under a throwaway home IS caught (the rule can go red)', JSON.stringify(r.offenders));
  ok(!r.offenders.some((o) => o.name === path.basename(innocent)),
    'CONTROL: the innocent project dir beside it is left alone');

  // …and the PRODUCTION readers refuse it even while it sits there.
  const { runUsageWalk } = require('../src/usage-walker.js');
  const walk = runUsageWalk({ home, cursorFile: path.join(home, 'cursor.json') });
  ok(walk.events.length === 0, `the usage walk ingests NOTHING from it (${walk.events.length} events)`, JSON.stringify(walk.events.slice(0, 1)));
  // NEGATIVE CONTROL for the walk: the same record in a REAL project dir is
  // counted, so "0 events" above is the guard and not a broken fixture.
  fs.mkdirSync(path.join(innocent), { recursive: true });
  fs.writeFileSync(path.join(innocent, 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.jsonl'),
    JSON.stringify({ type: 'assistant', message: { id: 'msg_real', model: 'claude-fable-5', usage: { input_tokens: 10, output_tokens: 50 } } }) + '\n');
  const walk2 = runUsageWalk({ home, cursorFile: path.join(home, 'cursor2.json') });
  ok(walk2.events.length === 1, `NEGATIVE CONTROL: a real project dir still walks (${walk2.events.length} event)`, JSON.stringify(walk2.events.slice(0, 1)));

  fs.rmSync(home, { recursive: true, force: true });
  fs.rmSync(cwd, { recursive: true, force: true });
}

// ── ④ THE REAL HOME (read-only) ────────────────────────────────────────────
{
  // B-ba47 (主开发 17:06Z item C): THE WATCHER READS THE HANDED HOME — the person's, not the suite's re-homed one — through
  // scratch.mjs handedHome(), a HOME_WATCHERS row; the accessor refused ⇒ RED, never a skip
  let realHome = null;
  try { realHome = handedHome(); } catch (e) { ok(false, '④ the sweep reads the HANDED home through scratch.mjs handedHome() (a HOME_WATCHERS row)', e.message); }
  const projects = path.join(realHome || '/nonexistent-handed-home', '.claude', 'projects');
  let entries = null;
  try {
    entries = fs.readdirSync(projects, { withFileTypes: true }).filter((d) => d.isDirectory())
      .map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(projects, d.name)).mtimeMs; } catch { return 0; } })() }));
  } catch (e) {
    // No projects dir at all (a fresh box, a container) is not a failure — but
    // it must be SAID, or a green line would claim a measurement nobody took.
    console.log(`  ⚠ SKIP: cannot read ${projects} (${e.code || e.message}) — nothing measured here`);
  }
  if (entries) {
    // THE ONLY CALLER THAT PASSES `graceMs`. This is a shared directory other
    // checkouts on this box write to, and nothing in this tree may remove a
    // fixture dir younger than FIXTURE_STALE_MS (every sweeper's own floor), so
    // an in-flight entry is NAMED with its age instead of demanding a removal
    // that is not yet allowed. It becomes an offender the moment it goes stale.
    // The four per-suite censuses deliberately pass NO grace: their entries are
    // already diffed against a pre-run listing, so a grace there would spare
    // the suite's own litter. §2 controls both directions; §6 pins that no
    // other suite passes graceMs, and that this call still does.
    const r = G.fixtureLitter(entries, { graceMs: G.FIXTURE_STALE_MS });
    const declared = r.spared.filter((s) => s.declared), inFlight = r.spared.filter((s) => !s.declared);
    console.log(`  scanned ${entries.length} project dirs in ${projects}; spared ${declared.length} declared in-flight, ${inFlight.length} undeclared but younger than ${Math.round(r.graceMs / 60000)} min`);
    ok(r.offenders.length === 0,
      `the real ~/.claude/projects carries no STALE fixture project dir (${entries.length} entries scanned, grace ${Math.round(r.graceMs / 60000)} min)`,
      r.offenders.length
        ? `LITTER: ${JSON.stringify(r.offenders.slice(0, 5))}\n    A suite wrote a synthetic transcript into your real home. Isolate it\n    (scripts/scratch.mjs scratchHome) and remove the leftovers:\n    ${r.offenders.slice(0, 5).map((o) => 'rm -rf ' + JSON.stringify(path.join(projects, o.name))).join('\n    ')}`
        : '');
    for (const s of r.spared) console.log(`    spared ${s.name} (${Math.round(s.ageMs / 1000)}s old) — ${s.why}`);
  }
}


// ── ⑤ THE CENSUSES: derived by GREP over every suite, and PRINTED ─────────
// A hand-written list of "the suites that write fixtures" is the exact tool
// this class of defect has already defeated (kb: cli-identity r7 — a seven-file
// list missed 47 real signal paths). Both censuses below derive their file set
// from the sources, print what they walked, and are deliberately OVER-inclusive:
// a false positive widens enforcement, a false negative IS the defect.
{
  const here = path.dirname(new URL(import.meta.url).pathname);
  const suites = fs.readdirSync(here).filter((f) => /^test-.*\.mjs$/.test(f)).sort();
  const src = (f) => { try { return fs.readFileSync(path.join(here, f), 'utf-8'); } catch { return ''; } };

  // (a) NO SUITE MAY WRITE UNDER THE REAL ~/.claude. This is the defect itself,
  //     stated as a property of the source: bind anything to a path rooted at
  //     os.homedir()/.claude and then hand that binding to a write.
  //     READING the real home is fine (this suite does; test-codex-effort-meta
  //     measures the real corpus) — writing is not.
  const WRITES = ['mkdirSync', 'writeFileSync', 'appendFileSync', 'openSync', 'writeSync', 'rmSync', 'unlinkSync', 'copyFileSync', 'renameSync', 'symlinkSync', 'utimesSync', 'cpSync'];
  // THIS CENSUS HAS BEEN WIDENED TWICE, both times because it resolved exactly
  // the spellings its author had looked at. Recorded here because the SHAPE of
  // the two misses is the same and the next one will be too:
  //   ① the HOME spelling. The first version knew only `os.homedir()`, so the
  //      one suite that genuinely writes under the real home spelled it
  //      `process.env.HOME || os.homedir()` and the census printed a clean
  //      sheet while missing its only true subject.
  //   ② the TARGET spelling (this round). The write's first argument had to BE
  //      the bound name or `path.join(<bound name>, …)`, so ONE hop of
  //      aliasing defeated it: test-chat-e2e.mjs does
  //      `const p = path.join(REAL_PROJECTS, d.name)` and then `fs.rmSync(p)` —
  //      an `rm -rf` under the developer's real home that the census could not
  //      see, while the assert below said "no suite writes under the REAL
  //      ~/.claude". MEASURED before the fix: bound names ["REAL_PROJECTS"],
  //      hits [].
  // Both misses were "one more hop". So the resolver no longer stops at a hop
  // count: it takes the FIXPOINT of "a name derived from a name already known
  // to be rooted at the real home", and the write matcher asks whether the
  // call's FIRST ARGUMENT mentions such a name at all rather than whether it is
  // spelled one of two ways. Deliberately over-inclusive, and the cost was
  // measured rather than assumed: over all 197 suites the transitive rule flags
  // exactly one file the narrow one missed (test-chat-e2e, declared below) and
  // no others.
  const ESC = (n) => n.replace(/[.()$]/g, '\\$&');
  const realHomeWriters = (source) => {
    const roots = new Set(['os.homedir()', 'homedir()']);
    for (const m of source.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:process\.env\.HOME\s*\|\|\s*)?(?:os\.)?homedir\(\)/g)) roots.add(m[1]);
    const rootAlt = [...roots].map(ESC).join('|');
    // SEED: `const NAME = path.join(<a real home>, … '.claude' …)`.
    const names = new Set();
    for (const m of source.matchAll(new RegExp(String.raw`\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*path\.join\(\s*(?:` + rootAlt + String.raw`)[^;\n]*?['"` + '`' + String.raw`]\.claude['"` + '`' + String.raw`]`, 'g'))) names.add(m[1]);
    // FIXPOINT: a path derived from one of those names is one of those names.
    // Two derivation shapes cover what this repo actually writes: the known
    // name as the HEAD of the right-hand side (plain alias, `X + '/y'`,
    // `` `${X}/y` ``) and the known name ANYWHERE inside a path.join/resolve.
    for (let pass = 0; pass < 8; pass++) {
      const before = names.size;
      for (const n of [...names]) {
        const e = ESC(n);
        for (const m of source.matchAll(new RegExp(String.raw`\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\`\$\{\s*)?` + e + String.raw`\b`, 'g'))) names.add(m[1]);
        for (const m of source.matchAll(new RegExp(String.raw`\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*path\.(?:join|resolve)\([^;\n]{0,200}?\b` + e + String.raw`\b`, 'g'))) names.add(m[1]);
      }
      if (names.size === before) break;
    }
    const hits = [];
    for (const n of names) {
      const e = ESC(n);
      for (const w of WRITES) {
        // Does the call's FIRST argument mention the name? `[^,)]` cannot cross
        // into a later argument, so `fs.writeFileSync(elsewhere, X)` (X as the
        // CONTENT) is not a hit, while `fs.rmSync(X, …)`,
        // `fs.mkdirSync(path.join(X, …))` and ``fs.writeFileSync(`${X}/y`, …)``
        // all are.
        if (new RegExp(`\\.${w}\\(\\s*[^,)]{0,200}?\\b${e}\\b`).test(source)) hits.push(`${w}(${n})`);
      }
    }
    return hits;
  };
  /** The census re-run over a source with one region cut out — how a write
   *  exception is scoped to a BLOCK instead of to a whole file. */
  const realHomeWritersOutside = (source, startMark, endMark) => {
    const a = source.indexOf(startMark), b = source.indexOf(endMark);
    if (a < 0 || b <= a) return { ok: false, hits: [], region: 0 };
    return { ok: true, region: b - a, hits: realHomeWriters(source.slice(0, a) + source.slice(b + endMark.length)) };
  };
  // THE ONE EXEMPTION, with the property that replaces it. This suite's own
  // CONTROLS are synthetic sources spelled inline, so a text census finds the
  // forbidden shape in its own string literals — the same reason
  // test-architecture excludes itself from the NUL census. Instead of trusting
  // it, the exemption is paid for below: §4 (the only place this file touches
  // the real home) is extracted and asserted to contain NO write call at all.
  const CENSUS_SELF = 'test-fixture-isolation.mjs';
  // THE DECLARED WRITE EXCEPTIONS. Two suites really do touch the real
  // ~/.claude, and each must. Asserted LIVE and PAID FOR below — a dead
  // exemption fails, like every other allowlist in this repo — and each pays
  // with the property that actually bounds ITS damage, never with a note:
  //   · test-stdout-registry PLANTS directories (it tests the wire probe's
  //     residue contract, and the probe writes where the probe writes), so it
  //     pays with the DECLARED PREFIX + a cleanup that survives a signal.
  //   · test-chat-e2e DELETES, and only names it minted itself. It pays with a
  //     REGION SCOPE: the exemption covers the block between its sentinels and
  //     nothing else, and its three gates are pinned so a widened filter goes
  //     red. A file-scoped exemption would have silently blessed every future
  //     write in that file — the exemption is the dangerous half of a census,
  //     so it gets the tighter property the shape allows.
  const WRITE_EXEMPT = [
    { file: 'test-stdout-registry.mjs', why: "tests the wire probe's residue contract, so it must plant where the probe plants; every dir it creates carries the declared vs-wire-probe- prefix and is removed in a finally + an exit handler" },
    { file: 'test-chat-e2e.mjs', why: 'sweeps ITS OWN pre-fix leftovers out of the real home, exactly like the wire probe: a DELETE, gated on the declared fixture convention + this suite\'s own name + the shared staleness threshold, inside one sentinel-marked block that is the file\'s only real-home write' },
  ];
  const exemptWriters = new Set([CENSUS_SELF, ...WRITE_EXEMPT.map((e) => e.file)]);
  for (const e of WRITE_EXEMPT) {
    const t = src(e.file);
    ok(realHomeWriters(t).length > 0, `write exemption is LIVE: ${e.file} really writes under the real ~/.claude (${e.why})`);
  }
  {
    const t = src('test-stdout-registry.mjs');
    ok(gateOf(/vs-wire-probe-/.test(t)) && gateOf(/process\.on\('exit'/.test(t)) && verdictOf(/finally\s*\{[^}]*rmCtl/.test(t)),
      '…and it is PAID FOR: test-stdout-registry.mjs plants only DECLARED-prefix names and removes them in a finally + an exit handler');
  }
  {
    // PAYING FOR test-chat-e2e's exemption, in two halves.
    const t = src('test-chat-e2e.mjs');
    const START = '// >>> real-home sweep', END = '// <<< real-home sweep';
    // ① SCOPE. Cut the declared block out and re-run the census: what is left
    //    must be EMPTY. This is what keeps the exemption from covering the
    //    whole file — a second real-home write anywhere else in this suite goes
    //    red even though the suite is on the list.
    const outside = realHomeWritersOutside(t, START, END);
    ok(gateOf(outside.ok) && outside.hits.length === 0,
      `…and it is PAID FOR ①: test-chat-e2e.mjs's exemption is scoped to its sentinel-marked sweep (${outside.region} chars); the REST of the file writes nothing under the real home`,
      JSON.stringify({ found: outside.ok, hits: outside.hits }));
    // ② THE GATES. The block may only delete this suite's own stale fixtures,
    //    so all three filters must be in it. Widening any of them (dropping the
    //    convention check, the suite-name check, or the age check) is what would
    //    turn a self-sweep into an rm -rf of the developer's conversations.
    const region = outside.ok ? t.slice(t.indexOf(START), t.indexOf(END)) : '';
    const gates = {
      convention: /isFixtureProjectDir\(/.test(region),
      ownName: /includes\(\s*['"`]chat-e2e['"`]\s*\)/.test(region),
      staleness: /FIXTURE_STALE_MS/.test(region),
      deleteOnly: WRITES.filter((w) => new RegExp(`\\.${w}\\(`).test(region)).join(',') === 'rmSync',
    };
    ok(verdictOf(Object.values(gates).every(Boolean)),
      '…and it is PAID FOR ②: that sweep only DELETES, and only what passes the declared convention + its own suite name + the shared staleness threshold',
      JSON.stringify(gates));
  }
  const writerOffenders = suites.filter((f) => !exemptWriters.has(f))
    .map((f) => ({ f, hits: realHomeWriters(src(f)) })).filter((x) => x.hits.length);
  console.log(`  census (a): walked ${suites.length - exemptWriters.size} suites (+${exemptWriters.size} exempt: ${[...exemptWriters].join(', ')}) for a WRITE rooted at the real home's .claude`);
  ok(writerOffenders.length === 0,
    'no suite writes under the REAL ~/.claude (reading it is fine; writing is the defect)',
    JSON.stringify(writerOffenders));
  {
    // PAYING FOR THE EXEMPTION: this file's real-home section is READ-ONLY.
    const self = src(CENSUS_SELF);
    const a = self.indexOf('// \u2500\u2500 \u2463 THE REAL HOME');
    const b = self.indexOf('// \u2500\u2500 \u2464 THE CENSUSES');
    const region = a >= 0 && b > a ? self.slice(a, b) : '';
    const writesHere = WRITES.filter((w) => new RegExp(`\\.${w}\\(`).test(region));
    ok(region.length > 200 && writesHere.length === 0,
      `the exemption is PAID FOR: this suite's own real-home section is read-only (${region.length} chars, 0 write calls)`,
      JSON.stringify({ region: region.length, writesHere }));
    // …and the exemption is LIVE (it really would trip the census), so it can
    // never quietly become a dead entry nobody notices.
    ok(realHomeWriters(self).length > 0,
      `the exemption is LIVE: ${CENSUS_SELF} really carries the forbidden shape (in its CONTROL strings) — a dead exemption fails`);
  }
  // CONTROLS for (a): the rule must be able to go red, and must not fire on a
  // read. Synthetic sources, so nothing on disk has to be broken to prove it.
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nfs.mkdirSync(path.join(P, 'x'), { recursive: true });").length === 1,
    'CONTROL (a): a write rooted at the real ~/.claude IS caught');
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nconst n = fs.readdirSync(P).length;").length === 0,
    'CONTROL (a): a READ of the real ~/.claude is not (this suite and the corpus measurement do exactly that)');
  ok(realHomeWriters("const P = path.join(fakeHome, '.claude', 'projects');\nfs.mkdirSync(P, { recursive: true });").length === 0,
    'CONTROL (a): a write under an ISOLATED home is not flagged');
  ok(realHomeWriters("const home = process.env.HOME || os.homedir();\nconst P = path.join(home, '.claude', 'projects');\nfs.mkdirSync(P, { recursive: true });").length === 1,
    'CONTROL (a): the INDIRECT spelling (const home = process.env.HOME || os.homedir()) is caught too — the narrow first version missed the one suite that really writes there');
  // THE SECOND WIDENING'S CONTROLS. Each is the shape that defeated a previous
  // version, kept forever as a negative control the way this repo keeps retired
  // rules: the first is test-chat-e2e's own spelling, byte-for-byte.
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nconst p = path.join(P, d.name);\nfs.rmSync(p, { recursive: true, force: true });").length === 1,
    'CONTROL (a): ONE HOP of aliasing (const p = path.join(P, d)) is caught — this exact shape is an rm -rf under the real home that the shipped census reported as a clean sheet');
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nconst q = path.join(P, a);\nconst r = path.join(q, b);\nfs.writeFileSync(r, '');").length === 1,
    'CONTROL (a): TWO hops are caught as well — the resolver takes a fixpoint, so the rule is not "the author thought of one more level"');
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nconst p = `${P}/x`;\nfs.writeFileSync(p, '');").length === 1,
    'CONTROL (a): a TEMPLATE-LITERAL derivation is caught (path.join is not the only way to build a path)');
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nfs.writeFileSync(`${P}/x`, '');").length === 1,
    'CONTROL (a): …and the same spelling INLINE as the write target is caught');
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nconst p = path.join(P, d);\nconst n = fs.readdirSync(p).length;\nconst s = fs.statSync(p);").length === 0,
    'CONTROL (a): an aliased READ of the real ~/.claude is STILL not flagged — the widening did not turn every reader into an offender');
  ok(realHomeWriters("const P = path.join(os.homedir(), '.claude', 'projects');\nfs.writeFileSync(path.join(scratchDir, 'log'), P);").length === 0,
    'CONTROL (a): the real-home path used as CONTENT (a later argument) is not a write TO it — the matcher cannot cross into another argument');
  // CONTROLS for the REGION SCOPE: it must catch a write outside the sentinels
  // (that is its whole job) and must not be satisfiable by an absent block.
  {
    const inside = "const P = path.join(os.homedir(), '.claude', 'projects');\n// >>> real-home sweep\nconst p = path.join(P, d);\nfs.rmSync(p, {});\n// <<< real-home sweep\n";
    const alsoOutside = inside + "const q = path.join(P, other);\nfs.rmSync(q, {});\n";
    ok(realHomeWritersOutside(inside, '// >>> real-home sweep', '// <<< real-home sweep').hits.length === 0,
      'CONTROL: a real-home write INSIDE the declared sentinels is covered by the exemption');
    ok(realHomeWritersOutside(alsoOutside, '// >>> real-home sweep', '// <<< real-home sweep').hits.length === 1,
      'CONTROL: a SECOND real-home write outside them is NOT — the exemption is scoped to the block, not to the file');
    ok(realHomeWritersOutside(inside.replace('// <<< real-home sweep', ''), '// >>> real-home sweep', '// <<< real-home sweep').ok === false,
      'CONTROL: a missing sentinel is a FAILURE, not an empty region that passes vacuously');
  }

  // (a2) A PER-RUN NAME IN THE PERSON'S HOME (B-66d8, lane bl-scratch, 2026-11-17). test-group-admin named
  //      ~/.vs-test-ctx-<Date.now()> as a group's context folder on every run — the product made it, nothing removed it —
  //      and 205 of them sat in a person's home (2026-07..09). A path ROOTED at the real home (os.homedir(), a name bound
  //      to it, `process.env.HOME || os.homedir()`) that carries a per-run part (Date.now(), process.pid, a random value,
  //      hrtime), or a mkdtemp there, is a scratch folder in the wrong place, whoever writes it. A suite that sets HOME to a
  //      scratch folder of its own first spells that folder, and a fixed name under the real home (a read: the installed
  //      browsers, the corpus) is not a mint.
  const PER_RUN = String.raw`(?:Date\.now\(\)|new Date\(\)|toISOString\(\)|process\.pid\b|Math\.random\(\)|randomUUID\(|randomBytes\(|hrtime)`;
  const homeMints = (source) => {
    const roots = new Set(['os.homedir()', 'homedir()']);
    for (const m of source.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:process\.env\.HOME\s*\|\|\s*)?(?:os\.)?homedir\(\)/g)) roots.add(m[1]);
    const word = (r) => (r.endsWith(')') ? ESC(r) : String.raw`(?<![\w$.])` + ESC(r) + String.raw`(?![\w$])`);
    // THE FIXPOINT, as census (a) learned twice: a name derived from a name rooted at the real home is rooted there too
    // (`const base = path.join(os.homedir(), '.x')`, then `path.join(base, 'run-' + Date.now())` on another line)
    for (let pass = 0; pass < 8; pass++) {
      const before = roots.size;
      const alt = [...roots].map(word).join('|');
      for (const m of source.matchAll(new RegExp(String.raw`\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:path\.(?:join|resolve)\(\s*(?:` + alt + String.raw`)|\`\$\{\s*(?:` + alt + String.raw`)\s*\}|(?:` + alt + String.raw`)\s*\+)`, 'g'))) roots.add(m[1]);
      if (roots.size === before) break;
    }
    const alt = [...roots].map(word).join('|');
    const shapes = [
      new RegExp(String.raw`path\.(?:join|resolve)\(\s*(?:` + alt + String.raw`)[^;\n]*` + PER_RUN),
      new RegExp(String.raw`(?:\$\{\s*(?:` + alt + String.raw`)\s*\}|(?:` + alt + String.raw`)\s*\+)[^;\n]*` + PER_RUN),
      new RegExp(String.raw`mkdtempSync\(\s*(?:path\.(?:join|resolve)\(\s*)?(?:` + alt + ')'),
      // B-66d8's own mechanism: a `~/…` string the PRODUCT expands (the group-admin roots resolve `~` against the home)
      new RegExp(String.raw`(['"\x60])~\/[^'"\x60\n]*\1?[^;\n]*` + PER_RUN),
    ];
    return source.split('\n').filter((line) => !/^\s*(?:\/\/|\*|\/\*)/.test(line) && shapes.some((re) => re.test(line))).map((line) => line.trim().slice(0, 160));
  };
  {
    const mints = suites.filter((f) => f !== CENSUS_SELF).map((f) => ({ f, hits: homeMints(src(f)) })).filter((x) => x.hits.length);
    console.log(`  census (a2): walked ${suites.length - 1} suites (+ this one, whose controls carry the shape) for a per-run name minted under the real home`);
    ok(mints.length === 0, 'no suite names a per-run folder under the REAL home (a suite mints its scratch in a temp dir — HOME pointed there first when the product resolves ~)', JSON.stringify(mints));
    ok(homeMints("const ctxDir = path.join(os.homedir(), '.vs-test-ctx-' + Date.now());").length === 1,
      'CONTROL (a2): the B-66d8 line itself, byte for byte (test-group-admin on 2.369.407), is caught (red)');
    ok(homeMints("const base = path.join(os.homedir(), '.vs-x');\nconst run = path.join(base, 'run');\nconst d = path.join(run, 'r-' + new Date().toISOString());").length === 1
      && homeMints("const r = call({ create: { contextDir: '~/.vs-test-ctx-' + Date.now() } });").length === 1,
      'CONTROL (a2): two hops of aliasing (a fixpoint, as census (a) learned) with a date stamp, and a `~/…` string the product expands, are caught');
    ok(homeMints("const home = process.env.HOME || os.homedir();\nconst d = path.join(home, `.vs-x-${process.pid}`);").length === 1
      && homeMints('const d = `${os.homedir()}/.vs-x-${Math.random()}`;').length === 1 && homeMints("run(fs.mkdtempSync(path.join(os.homedir(), '.vs-x-')));").length === 1,
      'CONTROL (a2): the indirect home, a template literal and a mkdtemp under the home are caught');
    ok(homeMints("const BROWSERS = path.join(os.homedir(), '.agent-browser', 'browsers');").length === 0
      && homeMints("const ctxDir = path.join(HOME, '.vs-test-ctx-' + Date.now());").length === 0
      && homeMints("const d = path.join(os.tmpdir(), 'vs-x-' + Date.now()); const h = os.homedir();").length === 0
      && homeMints("const myhome = scratchHome('x');\nconst d = path.join(myhome, 'x-' + process.pid);").length === 0
      && homeMints("// a comment naming path.join(os.homedir(), '.x-' + Date.now())\nconst y = 1;").length === 0,
      'CONTROL (a2): a fixed name under the home (a read), a per-run name under a scratch HOME, a temp-dir mint beside a home read, a name ending in «home» and a comment are not');
  }

  // (b) THE ISOLATION CENSUS — THE DEFECT ITSELF, AS A PROPERTY OF THE SOURCE.
  //     Set = every suite that spawns `server.js` AND writes a transcript into
  //     a `.claude/projects` path. Such a server can only discover what lives
  //     under the home it is RUNNING with, so the suite must NAME a HOME in
  //     that spawn env; the two offenders named none and inherited the
  //     developer's. Derived, printed, and green for the five suites that were
  //     already doing it right — the point is that the class is covered, not
  //     that three files are listed somewhere.
  // The commit whose bytes carried the defect. `master` is the integration
  // branch this work is cut from; if it ever stops containing the pre-fix
  // shape the control SKIPs loudly rather than claiming a measurement.
  // A PINNED commit, never a branch name: `master` was pre-fix only until this
  // fix MERGED into it, after which the control read the FIXED bytes and went
  // red on the release gate that carried the fix (2.369.85's first push).
  // e87d9893 = 2.369.83, the last master commit whose copies of both suites
  // still spawn a server with no HOME in its env. Unreachable (shallow clone,
  // tarball) ⇒ the loud SKIP below, never a red.
  const PRE_FIX_REF = process.env.VIBESPACE_FIXTURE_PREFIX_REF || 'e87d9893';
  // `server.js` as the LAST argv element — `['server.js']` and a preloaded
  // `['-r', preload, 'server.js']` alike (perf chunk C: the storm harness's
  // loop-delay preload hid its server from this census for a whole chunk)
  // …and a spawn written through a NAMED CONSTANT (lane ledger-boot-load follow-up, 主开发 11:11Z — the census was blind to
  // `const SRV = 'server.js'` / `const SRV = path.join(REPO, 'server.js')` then `spawn(node, [SRV], { env })`): the constant is
  // followed into a spawn( call — a constant that only NAMES the file (a source read) is not a spawn
  const serverConsts = (t) => [...t.matchAll(/\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*(?:path\.(?:join|resolve)\([^;]*?)?['"`](?:[^'"`;]*\/)?server\.js['"`]\)?\s*;/g)].map((m) => m[1]);
  const spawnNames = (t) => ['[\'"`]server\\.js[\'"`]', ...serverConsts(t).map((c) => `\\b${c.replace(/\$/g, '\\$')}\\b`)];
  const spawnsThrough = (t) => serverConsts(t).some((c) => new RegExp(`spawn\\([^;]*?\\b${c.replace(/\$/g, '\\$')}\\b`, 's').test(t));
  // (a git argv that LISTS server.js — `execFileSync('git', ['ls-files', 'src', 'server.js'])`, test-helper-ask's source census — names
  // the file to git; it starts no server: such a list is read out before the shape is looked for)
  const GIT_ARGV = /\b(?:execFileSync|execFile|spawnSync|spawn)\(\s*['"`]git['"`]\s*,\s*\[[^\]]*\]/g;
  const spawnsServer = (t) => /['"`]server\.js['"`]\s*\]/.test(t.replace(GIT_ARGV, '')) || spawnsThrough(t);
  // THE SUITES' ONE HUB BOOT (lane boot-helper, 2026-11-17): a suite on scripts/hub-boot.mjs spawns no server.js itself — it
  // imports startHub and calls it. Its isolation is the helper's: startHub REFUSES an env without a HOME, or with a HOME outside
  // the root the helper minted; the root (the home and its transcripts in it) is ended at exit AND at SIGTERM / SIGINT / SIGHUP,
  // armed by the helper once, so the suite carries no signal line of its own.
  const onHelper = (t) => /import\s*\{[^}]*\bstartHub\b[^}]*\}\s*from\s*'\.\/hub-boot\.mjs'/.test(t) && /\bstartHub\(/.test(t);
  const helperHome = (t) => onHelper(t) && /\bstartHub\(\{[^;]*?\benv\s*:\s*\{[^;]*?\bHOME\s*:/s.test(t);
  // …or through THE SHARED GENERATOR (scripts/huge-transcript-fixture.mjs writeHugeTranscript: its stream write lives in the module, so
  // the suite's own text names only the call — test-chat-first-hold, test-chat-paging's §4h moved, 2026-11-25, writes nothing else)
  // …and E5's search plant (scripts/lib/history-search-plant.mjs plantHistorySearch: one maker for test-history-search-chrome and its fast
  // twin, lane bl-chat-c 2026-12-06 — its write lives in the module, as writeHugeTranscript's does)
  const writesTranscript = (t) => /['"`]\.claude['"`]\s*,\s*['"`]projects['"`]/.test(t) && /writeFileSync|writeSync|openSync|\bwriteHugeTranscript\(|\bplantHistorySearch\(/.test(t);
  const namesHome = (t) => {
    if (helperHome(t)) return true;   // the boot helper's start: the HOME in startHub's env (the helper refuses any other)
    // the HOME must be in the env of a server.js spawn, not merely mentioned (the literal, or a constant naming it)
    for (const n of spawnNames(t)) for (const m of t.matchAll(new RegExp(`spawn\\([^;]*?${n}[^;]*?\\{[^;]*?env\\s*:\\s*\\{([^}]*)\\}`, 'gs'))) {
      if (!/\bHOME\s*:/.test(m[1])) return false;
    }
    return spawnNames(t).some((n) => new RegExp(`spawn\\([^;]*?${n}`, 's').test(t));
  };
  // Excluded for the same reason as (a): the CONTROLS below spell the shape
  // inline. Paid for by a stronger property than any exemption note — this file
  // never imports child_process, so it structurally CANNOT spawn a server.
  const serverWriters = suites.filter((f) => f !== CENSUS_SELF && spawnsServer(src(f)) && writesTranscript(src(f)));
  {
    // PAYING FOR THE (b) EXEMPTION. This file DOES start a child — the
    // retired-bytes control runs `git show` — so "it never imports
    // child_process" would be a false claim (it was true for about ten
    // minutes, until that control was added; an exemption proof that quietly
    // stops being true is worse than no exemption). The honest, checkable
    // property is that every child it starts is `git`: it never runs
    // server.js, so it cannot be the defect it measures.
    const selfSrc = src(CENSUS_SELF);
    const spawns = [...selfSrc.matchAll(/\b(?:execFileSync|execSync|spawnSync|spawn)\(\s*(?:'([^']*)'|"([^"]*)"|`([^`]*)`)/g)]
      .map((m) => m[1] ?? m[2] ?? m[3]);
    ok(spawns.length > 0 && verdictOf(spawns.every((c) => c === 'git')),
      `the (b) exemption is PAID FOR: every child ${CENSUS_SELF} starts is git (${JSON.stringify(spawns)}) — it never runs server.js`);
  }
  ok(gateOf(spawnsServer(src(CENSUS_SELF))) && verdictOf(writesTranscript(src(CENSUS_SELF))),
    `the (b) exemption is LIVE: ${CENSUS_SELF} really carries the shape (in its CONTROL strings) — a dead exemption fails`);
  console.log(`  census (b): suites that spawn server.js AND write a transcript: ${serverWriters.join(', ') || '(none)'}`);
  ok(serverWriters.length >= 3, `the isolation census found the class (${serverWriters.length} suites)`, JSON.stringify(serverWriters));
  const unisolated = serverWriters.filter((f) => !namesHome(src(f)));
  ok(unisolated.length === 0,
    'every one of them NAMES a HOME in the server spawn env (the defect was naming none and inheriting the developer\'s)',
    JSON.stringify(unisolated));
  // CONTROLS for (b), synthetic sources so nothing on disk must be broken.
  {
    const bad = plantText(`fs.writeFileSync(path.join(h, '.claude', 'projects', d, 'x.jsonl'), '');\nconst srv = ${PLANT_SPAWN}(process.execPath, ['server.js'], { cwd: wt, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });`);
    const good = bad.replace('PORT: String(PORT)', 'PORT: String(PORT), HOME: fakeHome');
    ok(gateOf(spawnsServer(bad)) && gateOf(writesTranscript(bad)) && !namesHome(bad), 'CONTROL (b): the PRE-FIX shape (no HOME in the spawn env) IS caught');
    ok(verdictOf(namesHome(good)), 'CONTROL (b): adding HOME to that same spawn env is the whole fix');
    const viaHelper = "import { mintRoot, startHub } from './hub-boot.mjs';\nfs.writeFileSync(path.join(h, '.claude', 'projects', d, 'x.jsonl'), '');\nfor (const f of ['src', 'server.js']) cp(f);\nconst hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), HOME: fakeHome } });";
    ok(gateOf(namesHome(viaHelper)) && !namesHome(viaHelper.replace(', HOME: fakeHome', '')), 'CONTROL (b): a suite on the boot helper names its HOME in startHub\'s env — without it, it IS caught');
    // a transcript written through the shared generator is a write too; the same lines with no write are not
    const viaGenerator = "const PROJ = path.join(fakeHome, '.claude', 'projects', d);\nawait writeHugeTranscript({ file: path.join(PROJ, 'x.jsonl'), sid, cwd });";
    ok(gateOf(writesTranscript(viaGenerator)) && gateOf(writesTranscript(viaGenerator.replace('writeHugeTranscript(', 'plantHistorySearch('))) && !writesTranscript(viaGenerator.replace('writeHugeTranscript(', 'readHugeTranscript(')),
      'CONTROL (b): a transcript written through a shared generator (writeHugeTranscript, E5\'s plantHistorySearch) is a write — the same lines calling no writer are not');
    // the constant shape (the follow-up): the census follows the constant into the spawn — and a constant that only names the
    // file (a source read, test-ledger-boot-load's SERVER_SOURCE) is not a spawn
    const viaConst = "fs.writeFileSync(path.join(h, '.claude', 'projects', d, 'x.jsonl'), '');\nconst SRV = path.join(wt, 'server.js');\nconst srv = spawn(process.execPath, [SRV], { cwd: wt, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });";
    const readOnly = "fs.writeFileSync(path.join(h, '.claude', 'projects', d, 'x.jsonl'), '');\nconst SERVER_SOURCE = 'server.js';\nconst files = list.concat([SERVER_SOURCE]);";
    ok(gateOf(spawnsServer(viaConst)) && gateOf(writesTranscript(viaConst)) && !namesHome(viaConst) && gateOf(namesHome(viaConst.replace('PORT: String(PORT)', 'PORT: String(PORT), HOME: fakeHome'))) && !spawnsServer(readOnly),
      'CONTROL (b): a server spawn through a NAMED CONSTANT (`const SRV = path.join(wt, \'server.js\')`, `spawn(node, [SRV], …)`) is caught, HOME is its fix; a constant that only names the file is not a spawn');
    // a git argv listing server.js (a source census) is no server spawn — and a real spawn beside it is still caught
    const gitList = "fs.writeFileSync(path.join(h, '.claude', 'projects', d, 'x.jsonl'), '');\nconst files = execFileSync('git', ['ls-files', 'src', 'server.js'], { cwd: REPO, encoding: 'utf8' });";
    ok(!spawnsServer(gitList) && verdictOf(spawnsServer(gitList + plantText(`\nconst srv = ${PLANT_SPAWN}(process.execPath, ['server.js'], { cwd: wt, env: { ...process.env } });`))),
      'CONTROL (b): `git ls-files … server.js` names the file to git — not a server spawn (test-helper-ask); a real spawn beside it is still caught');
  }
  // THE STRONGEST CONTROL: the RETIRED BYTES, not a paraphrase of them. The two
  // offenders exist verbatim in git history, so the census is run against what
  // actually shipped rather than against what this file remembers of it. A
  // paraphrased control is a control for the paraphrase (kb: "negative controls
  // must be the real module's patched copy"). git is asked through the SHARED
  // sanitized environment — this suite runs inside `npm run ci`, i.e. inside a
  // pre-push hook that exports GIT_DIR/GIT_INDEX_FILE — and a tree git cannot
  // read (a tarball, an export, no git on PATH) is a LOUD SKIP, never a red.
  {
    let skip = null, caught = [];
    try {
      const { execFileSync } = await import('node:child_process');
      const { gitEnvFrom } = await import('./git-env.mjs');
      const env = gitEnvFrom(process.env);
      const repoRoot = path.join(here, '..');
      for (const f of ['scripts/test-chat-paging.mjs', 'scripts/test-minimap-jump.mjs']) {
        let t = '';
        try { t = execFileSync('git', ['-C', repoRoot, 'show', `${PRE_FIX_REF}:${f}`], { env, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }); }
        catch (e) { skip = `git show ${PRE_FIX_REF}:${f} failed: ${String(e.stderr || e.message).trim().slice(0, 160)}`; break; }
        caught.push({ f, inScope: spawnsServer(t) && writesTranscript(t), caught: spawnsServer(t) && writesTranscript(t) && !namesHome(t) });
      }
    } catch (e) { skip = `cannot ask git: ${e.message}`; }
    if (skip) console.log(`  ⚠ SKIP: the retired-bytes control could not run — ${skip}`);
    else {
      ok(caught.length === 2 && verdictOf(caught.every((c) => c.inScope && c.caught)),
        `RETIRED-BYTES CONTROL: the census catches BOTH offenders as they actually shipped at ${PRE_FIX_REF} (${JSON.stringify(caught)})`);
    }
  }

  // (c) THE SUITES THAT CARRY A SYNTHETIC SESSION ID must mint it, clean up on
  //     signals, and census the real home themselves. Set derived from whoever
  //     calls fixtureSid(). Scoped to THEM on purpose: a suite that hands the
  //     family to the code under test IN-PROCESS (test-usage-walk-parity's
  //     parity table, test-migrations' disk-shaped fixture) must be able to
  //     SPELL what the guard refuses, and a drifted literal there fails that
  //     suite's own assertion immediately — no silent coverage gap.
  const carriers = suites.filter((f) => /fixtureSid\(/.test(src(f)) && f !== CENSUS_SELF);
  console.log(`  census (c): suites carrying a synthetic session id into a server's home: ${carriers.join(', ') || '(none)'}`);
  ok(carriers.length >= 3, `the census found the fixture-carrying suites (${carriers.length})`, JSON.stringify(carriers));
  // An IN-PROCESS carrier (no server: the code under test is required into the
  // suite itself — test-jsonl-incremental) isolates ITS OWN process instead: HOME
  // and os.homedir are re-pointed at a scratchHome before the code loads.
  const inProcessHome = (t) => !spawnsServer(t) && /process\.env\.HOME\s*=/.test(t) && /os\.homedir\s*=/.test(t);
  ok(verdictOf(carriers.every((f) => serverWriters.includes(f) || inProcessHome(src(f)))),
    'every fixture carrier is in the isolation census too, or re-homes its OWN process (the two sets are about one class of suite)',
    JSON.stringify(carriers.filter((f) => !serverWriters.includes(f) && !inProcessHome(src(f)))));
  const SID_LITERAL = /['"`]e2e00000-0000-4000-8000-/i;
  for (const f of carriers) {
    const t = src(f);
    ok((gateOf(/scratchHome\(/.test(t)) && (verdictOf(/HOME:\s*fakeHome/.test(t)) || verdictOf(inProcessHome(t)))) || verdictOf(helperHome(t)),
      `${f} runs its server under an ISOLATED home (scratchHome + HOME: fakeHome, its own process re-homed, or the boot helper's root)`);
    ok(!SID_LITERAL.test(t), `${f} MINTS its session id (fixtureSid), never a hand-spelled literal that could drift from the guard`);
    ok((gateOf(/for \(const sig of \[/.test(t)) && gateOf(/SIGTERM/.test(t)) && verdictOf(/SIGINT/.test(t))) || verdictOf(onHelper(t)),
      `${f} cleans up on SIGNALS too ('exit' does not fire for a default-terminated SIGINT/SIGTERM — or the boot helper armed them)`);
    ok(verdictOf(/fixtureLitter\(/.test(t)),
      `${f} asserts the real ~/.claude/projects gained no fixture entry (its own per-suite census)`);
  }

  // (d) scratch.mjs is the ONE minter, and it reads the ONE constant.
  const scratchSrc = src('scratch.mjs') || (() => { try { return fs.readFileSync(path.join(here, 'scratch.mjs'), 'utf-8'); } catch { return ''; } })();
  ok(gateOf(/fixture-guard\.js/.test(scratchSrc)) && verdictOf(/FIXTURE_CWD_PREFIX/.test(scratchSrc)),
    'scratch.mjs mints paths from src/fixture-guard.js, never from its own literals');
  // Comments may SAY `/tmp/vs-<name>-<pid>` (that is the documentation); code
  // may not spell it. Whole-line comments blanked, like every census here.
  const scratchCode = scratchSrc.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  ok(!/['"`]\/tmp\/vs-/.test(scratchCode), 'scratch.mjs CODE carries no hand-spelled /tmp/vs- literal (comments may document the shape)');

  // (e) test-chat-e2e runs a REAL turn; it gets the same isolation + an
  //     unconditional cleanup (its old one sat past four early exits).
  const e2e = src('test-chat-e2e.mjs');
  ok(((gateOf(/scratchHome\(/.test(e2e)) && gateOf(/HOME:\s*fakeHome/.test(e2e))) || gateOf(helperHome(e2e))) && verdictOf(/HOME:\s*fakeHome/.test(e2e)),
    'test-chat-e2e runs its real haiku turn under an ISOLATED home (measured viable: the CLI serves a turn on the oat alone) — since the boot helper, a HOME in the root startHub checks');
  ok((gateOf(/process\.on\('exit', cleanup\)/.test(e2e)) && verdictOf(/for \(const sig of \[/.test(e2e))) || verdictOf(onHelper(e2e)),
    'test-chat-e2e cleans up unconditionally (exit + signals), not at the end of the happy path — since the boot helper, its root ends at exit and at the signals the helper armed');
  {   // CONTROLS for the boot helper's road: an import with no call, or a call with no HOME, is no isolation
    const imp = "import { mintRoot, startHub } from './hub-boot.mjs';\n";
    ok(!onHelper(imp + 'const x = 1;') && gateOf(onHelper(imp + 'startHub({ root });')) && !helperHome(imp + 'startHub({ root, env: { PATH } });') && verdictOf(helperHome(imp + 'startHub({ root, env: { PATH, HOME: fakeHome } });')),
      'CONTROL (e): the boot helper counts only when startHub is CALLED, and as an isolated home only with a HOME in its env');
  }

  // (f) The PRODUCTION readers ask the shared rule — the half that survives a
  //     leftover no cleanup ever reached.
  for (const [rel, why] of [['../src/usage-walker.js', 'the usage walk'], ['../src/session-store.js', 'session discovery']]) {
    const t = (() => { try { return fs.readFileSync(path.join(here, rel), 'utf-8'); } catch { return ''; } })();
    ok(gateOf(/require\(['"]\.\/fixture-guard\.js['"]\)/.test(t)) && gateOf(/isFixtureProjectDir\(/.test(t)) && verdictOf(/isFixtureSid\(/.test(t)),
      `${why} asks src/fixture-guard.js (a leftover can never become usage or a conversation)`);
  }
  // …and the shipped single-file scanner carries the INLINE copy (a
  // checkout-less ssh host cannot require src/), behaviourally pinned by
  // test-usage-walk-parity.
  const scan = (() => { try { return fs.readFileSync(path.join(here, '..', 'data', 'bin', 'vibespace-usage-scan'), 'utf-8'); } catch { return ''; } })();
  ok(gateOf(/isFixtureProjectDir/.test(scan)) && gateOf(/isFixtureSid/.test(scan)) && verdictOf(/FIXTURE_SID_PREFIX/.test(scan)),
    'the shipped scanner carries the inline copy of the convention (parity-pinned by test-usage-walk-parity)');
}

// ── ⑥ THE GRACE IS WIRED TO EXACTLY ONE CALLER (r3 WIRING PIN) ─────────────
// The in-flight grace is a RELAXATION, so its blast radius is the thing to
// pin: it belongs to the whole-directory sweep, which looks at a shared
// resource, and to nothing else. The four per-suite censuses hand
// fixtureLitter() entries they already diffed against a pre-run listing — a
// grace there would spare the suite's OWN litter, which is the whole defect
// this suite exists to catch. Derived by grep over every suite and PRINTED,
// like the censuses above: a pure-function relaxation with no wiring pin is
// the "unstaged wiring" class (2.355.0) waiting to happen in reverse.
{
  const here = path.dirname(new URL(import.meta.url).pathname);
  const suites = fs.readdirSync(here).filter((f) => /^test-.*\.mjs$/.test(f)).sort();
  const src = (f) => { try { return fs.readFileSync(path.join(here, f), 'utf-8'); } catch { return ''; } };
  const SELF = 'test-fixture-isolation.mjs';
  // A call site = `fixtureLitter(` plus its argument text up to the statement
  // end; `[^;\n]` cannot cross into the next statement, so a later mention of
  // graceMs is not attributed to this call.
  const graceCallers = [];
  const callers = [];
  for (const f of suites) {
    const t = src(f);
    for (const m of t.matchAll(/fixtureLitter\(([^;]{0,300})/g)) {
      callers.push(f);
      if (/graceMs/.test(m[1])) graceCallers.push(f);
    }
  }
  const others = [...new Set(graceCallers.filter((f) => f !== SELF))];
  console.log(`  census (g): ${callers.length} fixtureLitter() call sites across ${new Set(callers).size} suites; graceMs passed by: ${[...new Set(graceCallers)].join(', ') || '(none)'}`);
  ok(others.length === 0,
    'ONLY the standing sweep may pass graceMs — no per-suite census relaxes its own measurement',
    JSON.stringify(others));
  // …and the sweep really does pass it: a relaxation nobody wired is the
  // reproduced defect still shipping (that is what the OTHER half of a wiring
  // pin is for — this assert goes red if §4 loses the option).
  {
    const self = src(SELF);
    const a = self.indexOf('// ── ④ THE REAL HOME');
    const b = self.indexOf('// ── ⑤ THE CENSUSES');
    const region = a >= 0 && b > a ? self.slice(a, b) : '';
    ok(region.length > 200 && verdictOf(/fixtureLitter\([^;]{0,300}graceMs:\s*G\.FIXTURE_STALE_MS/.test(region)),
      '…and §4 (the whole-directory sweep) DOES pass it, at the shared FIXTURE_STALE_MS — the floor every sweeper in this tree already refuses to delete below',
      JSON.stringify({ region: region.length }));
  }
  // CONTROLS: the census can go red, and it does not fire on a plain call.
  const scan = (t) => { const out = []; for (const m of t.matchAll(/fixtureLitter\(([^;]{0,300})/g)) if (/graceMs/.test(m[1])) out.push(1); return out.length; };
  ok(scan('const lit = fixtureLitter(added, { graceMs: G.FIXTURE_STALE_MS });') === 1,
    'CONTROL (g): a per-suite census that relaxed itself WOULD be caught');
  ok(scan('const lit = fixtureLitter(added);\nconst graceMs = 0;') === 0,
    'CONTROL (g): a plain call is not flagged by a later mention of graceMs (the matcher cannot cross the statement end)');
}

// ── ⑦ NO MADE-UP HUB'S DATA FOLDER IS THE TEMP FOLDER (row B-fc0d) ─────────
// src/ws-create.js names its hub's data folder by ONE STEP UP from the buffers folder it is handed, and twenty seconds after a start what
// hangs on that folder lists and clears `<data>/browser-env` and `<data>/browser-profiles`. A suite whose buffers folder lay straight
// under the temp folder made the machine's shared temp folder its hub's data: its own loop stood for as long as everybody's leavings took,
// and it cleared them. scripts/lib/hub-data.mjs makes the folder with one above it. Read here: every BUFFERS_DIR handed in a script that
// reaches a create or a socket handler (its own text names one, or a script it imports does), by what the text says it is. A folder that
// is the temp folder or lies straight under it is red; one the text does not say is red too, unless it is named with its reason. BOUND: a
// step under a folder handed in as a parameter is taken for a step under that suite's own folder; one a shared world exports is taken for
// the one that world hands, and read there.
{
  const acorn = require('acorn'), here = path.dirname(new URL(import.meta.url).pathname), TEMPS = G.TMP_ROOTS.map(String);
  const FAR = 90, THERE = 70, UNDER = 50;   // FAR: a fixed place outside the temp folder, or none; THERE: a shared world's own, read where that world hands it; UNDER: a step under a folder the text does not say
  const kids = (n) => { const out = []; for (const k of Object.keys(n)) { const v = n[k]; for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x.type === 'string') out.push(x); } return out; };
  const DOOR = /^(?:registerWsHandler|createWsCreateHandler)$/, isFn = (n) => /Function/.test(n.type), steps = (s) => s.split('/').filter((x) => x && x !== '.').reduce((a, x) => a + (x === '..' ? -1 : 1), 0);
  /** PURE: a script's text → each BUFFERS_DIR it hands, with how many folders below the temp folder it lies (0 the temp folder itself; null: the text does not say) */
  const handedIn = (text, helpers = {}, world = () => false) => {
    const ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true }), binds = [], props = new Map(), sets = [], uses = []; let door = false;
    const names = (p) => (!p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'AssignmentPattern' ? names(p.left) : p.type === 'RestElement' ? names(p.argument) : p.type === 'ArrayPattern' ? p.elements.flatMap(names) : p.type === 'ObjectPattern' ? p.properties.flatMap((x) => names(x.value || x)) : []);
    const prop = (k, v) => { if (!props.has(k)) props.set(k, []); props.get(k).push(v); if (k === 'BUFFERS_DIR') uses.push(v); };
    (function go(n, scope) {
      if (n.type === 'Identifier' && DOOR.test(n.name)) door = true;
      const inner = isFn(n) || /^(?:Program|BlockStatement|For\w*Statement|CatchClause)$/.test(n.type) ? n : scope;
      if (isFn(n)) { if (n.id) binds.push({ name: n.id.name, value: n, in: n.type === 'FunctionDeclaration' ? scope : n }); for (const p of n.params) for (const name of names(p)) binds.push({ name, value: null, in: n }); }
      if (n.type === 'ImportDeclaration') for (const s of n.specifiers) binds.push({ name: s.local.name, value: null, from: n.source.value, in: scope });
      if (n.type === 'VariableDeclarator') { if (n.id.type === 'Identifier') binds.push({ name: n.id.name, value: n.init, in: scope }); else for (const name of names(n.id)) binds.push({ name, value: null, in: scope }); }
      if (n.type === 'AssignmentExpression' && n.operator === '=') { if (n.left.type === 'Identifier') sets.push(n); else if (n.left.type === 'MemberExpression' && !n.left.computed) prop(n.left.property.name, n.right); }
      if (n.type === 'ObjectExpression') for (const p of n.properties) if (p.type === 'Property' && !p.computed) prop(p.key.name || String(p.key.value), p.value);
      for (const k of kids(n)) go(k, inner);
    })(ast, ast);
    const nearest = (id) => binds.filter((b) => b.name === id.name && b.in.start <= id.start && id.end <= b.in.end).sort((a, b) => (a.in.end - a.in.start) - (b.in.end - b.in.start))[0] || null;
    const least = (l) => { const low = l.filter((x) => x !== null && x <= 1); return low.length ? Math.min(...low) : !l.length || l.includes(null) ? null : Math.min(...l); };
    const fixed = (s) => { if (!s.startsWith('/')) return null; const t = TEMPS.find((r) => s === r || s.startsWith(r + '/')); return t ? steps(s.slice(t.length)) : FAR; };
    const open = new Set(), below = (n) => { if (!n || open.has(n)) return null; open.add(n); try { return look(n); } finally { open.delete(n); } };
    const stepsOn = (base, more) => (more === 0 ? base : base === null ? (more > 0 ? UNDER + more : null) : base >= UNDER ? base : base + more);
    const answers = (f) => { if (f.body.type !== 'BlockStatement') return below(f.body); const back = []; (function go(n) { if (n.type === 'ReturnStatement' && n.argument) back.push(n.argument); for (const k of kids(n)) if (!isFn(k)) go(k); })(f.body); return least(back.map(below)); };
    const look = (n) => {
      if (n.type === 'Literal') return typeof n.value === 'string' ? fixed(n.value) : FAR;
      if (n.type === 'AwaitExpression') return below(n.argument);
      if (n.type === 'AssignmentExpression') return below(n.right);
      if (n.type === 'ConditionalExpression') return least([below(n.consequent), below(n.alternate)]);
      if (n.type === 'LogicalExpression') return least([below(n.left), below(n.right)]);
      if (n.type === 'TemplateLiteral') { const q = n.quasis.map((x) => x.value.cooked); return q[0] ? fixed(q.join('x')) : stepsOn(below(n.expressions[0]), steps(q.slice(1).join('x').replace(/^[^/]*/, ''))); }
      if (n.type === 'BinaryExpression' && n.operator === '+') { const more = n.right.type === 'Literal' ? steps(String(n.right.value).replace(/^[^/]*/, '')) : 0; return stepsOn(below(n.left), more); }
      if (n.type === 'Identifier') { const b = nearest(n); if (!b || (b.value && isFn(b.value))) return null; if (b.from) return world(b.from) ? THERE : null; const later = sets.filter((s) => nearest(s.left) === b).map((s) => s.right); return least([...(b.value ? [b.value] : []), ...later].map(below)); }
      if (n.type === 'MemberExpression' && !n.computed) { const b = n.object.type === 'Identifier' ? nearest(n.object) : null; if (b && b.from) return world(b.from) ? THERE : null; if (n.property.name === 'HOME' && n.object.type === 'MemberExpression' && n.object.property.name === 'env') return 1; return least((props.get(n.property.name) || []).filter((v) => v !== n).map(below)); }
      if (n.type !== 'CallExpression') return null;
      const c = n.callee, name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : '', own = c.type === 'Identifier' ? nearest(c) : null;
      if (own && !own.from) return own.value && isFn(own.value) ? answers(own.value) : null;
      if (name === 'tmpdir') return 0;
      if (/^(?:homedir|scratch|scratchDir|scratchHome)$/.test(name)) return 1;   // a suite's home is a scratch folder too (scratch.mjs)
      if (/^(?:mkdtempSync|mkdtemp|realpathSync|String)$/.test(name)) return below(n.arguments[0]);
      if (/^(?:join|resolve)$/.test(name)) return stepsOn(below(n.arguments[0]), n.arguments.slice(1).reduce((a, x) => a + (x.type === 'Literal' ? steps(String(x.value)) : 1), 0));
      return Object.hasOwn(helpers, name) ? helpers[name] : null;
    };
    return { door, uses: () => uses.map((v) => ({ line: text.slice(0, v.start).split('\n').length, text: text.slice(v.start, v.end).slice(0, 80), below: below(v) })), answerOf: (id) => { const b = binds.find((x) => x.name === id && x.value && isFn(x.value)); return b ? answers(b.value) : null; } };
  };
  const HELPER = fs.readFileSync(path.join(here, 'lib/hub-data.mjs'), 'utf8'), helpersOf = (t) => ({ buffersOf: handedIn(t).answerOf('buffersOf') }), helpers = helpersOf(HELPER);
  const bad = (uses) => uses.filter((u) => u.below !== null && u.below <= 1), unsaid = (uses) => uses.filter((u) => u.below === null);
  // THE FILES, by reading: a script that hands a BUFFERS_DIR and reaches one of the two doors, named in its code (a word in a text or a pattern is none)
  const dirs = ['', 'lib'].map((d) => path.join(here, d)), texts = new Map(), scans = new Map(), reach = new Map();
  const textOf = (f) => { if (!texts.has(f)) { let t = ''; try { t = fs.readFileSync(f, 'utf8'); } catch { } texts.set(f, t); } return texts.get(f); };
  const scan = (f) => { if (!scans.has(f)) scans.set(f, handedIn(textOf(f), helpers, (spec) => { const to = path.resolve(path.dirname(f), spec); return dirs.includes(path.dirname(to)) && reaches(to); })); return scans.get(f); };
  const reaches = (f, on = []) => { if (reach.has(f)) return reach.get(f); if (on.includes(f)) return false; const t = textOf(f);
    const r = (/registerWsHandler|createWsCreateHandler/.test(t) && scan(f).door) || [...t.matchAll(/\b(?:from|import|require)\s*\(?\s*['"](\.\.?\/[^'"]+)['"]/g)].some((m) => { const to = path.resolve(path.dirname(f), m[1]); return dirs.includes(path.dirname(to)) && reaches(to, [...on, f]); }); reach.set(f, r); return r; };
  const SELF7 = path.join(here, 'test-fixture-isolation.mjs'), rel = (f) => path.relative(here, f), handing = [];
  for (const d of dirs) for (const n of fs.readdirSync(d).filter((x) => /\.(?:mjs|cjs|js)$/.test(x)).sort()) { const f = path.join(d, n); if (f === SELF7) continue; let b = null; try { b = fs.readFileSync(f); } catch { continue; } if (!b.includes('BUFFERS_DIR')) continue; texts.set(f, b.toString('utf8')); if (reaches(f)) handing.push(f); }
  const read = handing.map((f) => ({ file: rel(f), uses: scan(f).uses() })), all = read.flatMap((r) => r.uses.map((u) => ({ ...u, at: `${r.file}:${u.line} ${u.text}` })));
  /** too near, or not said by the text, and still no hub's data: each by its script and its words, with the reason; the list is exact both ways */
  const NAMED7 = { 'test-writer-sweep.mjs kdir': 'handed to the sessions routes (src/routes/sessions.js), which read files in it and take no step up; the one create of that script is handed no buffers folder' };
  const keyOf = (u) => u.at.replace(/:\d+ /, ' '), reds7 = bad(all).filter((u) => !NAMED7[keyOf(u)]).map((u) => `${u.at} (${u.below} below)`), dark = unsaid(all).filter((u) => !NAMED7[keyOf(u)]).map((u) => u.at), dead7 = Object.keys(NAMED7).filter((k) => ![...bad(all), ...unsaid(all)].some((u) => keyOf(u) === k));
  console.log(`  · ⑦ ${read.length} scripts that reach a create or a socket handler hand ${all.length} buffers folders: ${all.filter((u) => u.below > 1 && u.below < UNDER).length} said by the text, ${all.filter((u) => u.below > UNDER && u.below < THERE).length} a step under a folder handed in, ${all.filter((u) => u.below === THERE).length} a shared world's own, ${all.filter((u) => u.below === FAR).length} a fixed place outside the temp folder, ${Object.keys(NAMED7).length} named with a reason`);
  ok(reds7.length === 0, '⑦ no made-up hub\'s data folder is the temp folder: every buffers folder handed to a create or a socket handler lies in a folder of that suite\'s own', reds7.join('\n    '));
  ok(dark.length === 0, '⑦ …and each one is said by the text, or named with its reason', dark.join('\n    '));
  ok(dead7.length === 0, '⑦ …and every name on that list still stands for one', dead7.join('\n    '));
  const lives = read.find((r) => r.file === 'live-run-world.mjs');
  ok(helpers.buffersOf === 2 && !!lives && lives.uses.length === 2 && lives.uses.every((u) => u.below === 2), '⑦ the shared run\'s world hands both its doors a folder two steps below the temp folder, by the one helper', JSON.stringify({ helpers, lives: lives && lives.uses }));
  // RED CONTROLS: the world as it stood, the helper without its inner folder, and the forms by themselves
  const LIVE7 = textOf(path.join(here, 'live-run-world.mjs')), asItStood = handedIn(anchored(LIVE7, "BUF = buffersOf(tag + '-hubdata')", "BUF = scratchDir(tag + '-buf')", 'the shared world as it stood'), helpers).uses();
  ok(bad(asItStood).length === 2, 'RED ⑦ (the shared world as it stood, its buffers straight under the temp folder): both its doors are named', JSON.stringify(asItStood));
  const bare = helpersOf(anchored(HELPER, "path.join(scratchDir(name), 'buffers')", 'scratchDir(name)', 'the helper without its inner folder'));
  ok(bare.buffersOf === 1 && bad(handedIn(LIVE7, bare).uses()).length === 2, 'RED ⑦ (the helper without its inner folder): every world that takes it is named', JSON.stringify(bare));
  const one = (t) => handedIn(t, helpers, (spec) => spec === './a-world.mjs').uses().map((u) => u.below).join();
  const near = { "const d = fs.mkdtempSync(path.join(os.tmpdir(), 'x-')); go({ BUFFERS_DIR: d });": '1', 'go({ BUFFERS_DIR: os.tmpdir() });': '0', "const H = scratch('a'); go({ BUFFERS_DIR: H, SOCKETS_DIR: H });": '1', "const mk = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'x-')); return d; }; go({ BUFFERS_DIR: given || mk() });": '1',
    "const W = { BUF: scratchDir('a') }; go({ BUFFERS_DIR: W.BUF });": '1', "let b; b = scratchDir('a'); go({ BUFFERS_DIR: b });": '1', "{ const b = path.join(scratchDir('a'), 'in'); use(b); } const b = scratchDir('b'); go({ BUFFERS_DIR: b });": '1', "const ctx = {}; ctx.BUFFERS_DIR = `${os.tmpdir()}/x`;": '1' };
  const deep = { "const b = path.join(scratchDir('a'), 'in'); go({ BUFFERS_DIR: b });": '2', "const BUFFERS_DIR = fs.mkdtempSync(path.join(scratchDir('a'), 'b-')); go({ BUFFERS_DIR });": '2', "go({ BUFFERS_DIR: buffersOf('a') });": '2', "const b = scratchDir('b'); { const b = path.join(scratchDir('a'), 'in'); go({ BUFFERS_DIR: b }); } use(b);": '2', "go({ BUFFERS_DIR: '/no/such/place' });": String(FAR), "import { W } from './a-world.mjs'; go({ BUFFERS_DIR: W.BUF });": String(THERE), "let d = null; const at = () => d || (d = fs.mkdtempSync(path.join(scratchDir('a'), 'b-'))); go({ BUFFERS_DIR: at() });": '2', "const at = (d) => go({ BUFFERS_DIR: path.join(d, 'in') });": String(UNDER + 1) };
  const wrong = [...Object.entries(near), ...Object.entries(deep)].filter(([t, want]) => one(t) !== want).map(([t, want]) => `${one(t)} where ${want}: ${t}`);
  ok(wrong.length === 0, `CONTROL ⑦: ${Object.keys(near).length} forms of a folder too near are read as such, ${Object.keys(deep).length} of one far enough are not, and the nearest name of two is the one that counts`, wrong.join('\n    '));
  ok(unsaid(handedIn('const at = (d) => go({ BUFFERS_DIR: d });').uses()).length === 1 && unsaid(handedIn("import { BUF } from './no-world.mjs'; go({ BUFFERS_DIR: BUF });").uses()).length === 1, 'CONTROL ⑦: a folder the text does not say, a parameter or a name out of a script that reaches no hub, is never passed over in silence');
}

console.log(`  · B-1279 (主开发 r9481): the planted texts this run read — ${PLANTED_TEXTS.length}, ${PLANTED_TEXTS.reduce((a, t) => a + t.length, 0)} chars in all, fnv-1a ${plantDigest(PLANTED_TEXTS.join('\u0000'))} (the same before and after their starts were built from pieces)`);
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
