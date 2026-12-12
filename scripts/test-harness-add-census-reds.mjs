#!/usr/bin/env node
// test-harness-add-census-reds — test-harness-add-census's costly RED CONTROLS, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, 主开发
// r11353; lane bl-tests-a, 2026-12-12): §2 THE RED CONTROL (a planted descriptor in a FRESH registry ⇒ the census names exactly
// the fences that lack it), §3's mutants (b)–(g) and §5's MUTANT (the generated skeleton with its fence rows deleted ⇒ RED with the
// probe's checklist kinds): 3.6 of the fast file's 10.1 s in the never-lined section-clock probe fa38414eb (machine 2, run
// fa38414eb-20261211212813-box). It reads the registry, the scan set, §1's census, the mutant runner and §5's generator plan from the
// one world scripts/harness-add-census-world.mjs, as the fast file does; §3 (a) stays there as its cheap red.
// Run: node scripts/test-harness-add-census-reds.mjs
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { census, formatChecklist, FENCE_EXEMPT } from './harness-fences.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { REPO, pass, fail, ok, read, H, DESCS, BUILTIN, IDS, FILES, real, mutant, p, gen, run2 } from './harness-add-census-world.mjs';   // THE ONE WORLD of the suite and its heavy twin (B-7e49, 主开发 r11353)

// ── §2 the RED control: zz-probe in a child ─────────────────────────────────────────────────────────────────────────
console.log('§2 THE RED CONTROL: a planted descriptor in a FRESH registry — the checklist');
const PROBE = { id: 'zz-probe', label: 'ZZ Probe', kind: 'chat', wrapper: 'data/bin/zz-wrapper.js' };
const WRAPPER = '#!/usr/bin/env node\n// a fake chat wrapper: it reaches the agent API (VIBESPACE_API), as agy\'s does\nconst api = process.env.VIBESPACE_API;\n';
// r4363 (B-7e49; profiled alone: the child paid the census's scan COLD, 2.9 s, plus a node start, about 4 s of this suite's 12 s): the
// planted descriptor is register()ed in a FRESH registry IN THIS PROCESS — every src/ module dropped from the module cache, the
// registry and its adapter base loaded again, the same register() and the same census the child ran, then the cache put back EXACTLY
// (this process's own registry and caps are never touched: judged below). The census reuses the scan already made (its warm memo)
const requireF = createRequire(import.meta.url), SRC_DIR = path.join(REPO, 'src') + path.sep;
const inFreshSrc = (fn) => { const snap = { ...requireF.cache }; for (const k of Object.keys(requireF.cache)) if (k.startsWith(SRC_DIR)) delete requireF.cache[k]; try { return fn(); } finally { for (const k of Object.keys(requireF.cache)) if (!(k in snap)) delete requireF.cache[k]; Object.assign(requireF.cache, snap); } };
let P = null, freshErr = null;
try {
  P = inFreshSrc(() => {
    const H2 = requireF(path.join(REPO, 'src/harnesses/index.js'));
    const { BackendAdapter } = requireF(path.join(REPO, 'src/adapters/base.js'));
    class ZzAdapter extends BackendAdapter {}
    // the REQUIRED keys (id/label/kind/caps/Adapter/adapterConfig/wrapper) — and the quota contract register() demands of everyone (NULL_QUOTA: no limit signal)
    H2.register({ ...PROBE, caps: { pool: false }, Adapter: ZzAdapter, adapterConfig: (cfg) => ({ ptyWrapper: cfg.ptyWrapper }), quota: H2.NULL_QUOTA });
    const r = census({ repo: REPO, descriptors: H2.list(), builtin: H2.ids().filter((id) => H2.isBuiltin(id)), override: { [PROBE.wrapper]: WRAPPER } });
    return { ok: r.ok, ids: H2.ids(), sites: r.sites.length, missing: r.missing, rows: r.rows, dead: r.dead, rules: r.rules.map((x) => ({ suite: x.suite, alive: x.alive })), text: formatChecklist(r) };
  });
} catch (e) { freshErr = String((e && e.stack) || e).slice(0, 400); P = null; }
ok(!!P, 'the FRESH registry registered zz-probe beside the built-ins and ran the census', freshErr);
ok(!H.ids().includes(PROBE.id) && H.ids().join() === IDS.join() && H.list().length === DESCS.length, 'this process\'s own registry is untouched by it (the module cache put back as it was): no zz-probe here, the same ids and descriptors', H.ids());
if (P) {
  const mine = P.missing.filter((m) => m.id === PROBE.id), others = P.missing.filter((m) => m.id !== PROBE.id);
  ok(gateOf(P.ids.includes(PROBE.id)) && P.sites === real.sites.length, `the fresh registry's census saw the same ${P.sites} table sites and six harnesses`);
  ok(!P.ok && mine.length === P.sites && others.length === 0 && P.dead.length === 0, `RED: zz-probe is missing from EXACTLY every table site (${mine.length} of ${P.sites}); the built-ins stay green beside it; no exemption names it`, { others: others.slice(0, 3), dead: P.dead });
  const kinds = P.rows.filter((r) => r.id === PROBE.id).map((r) => r.kind);
  const expectKinds = ['cli-registry-excluded', 'peer-text-declared', 'brand-svg', 'i18n-category', 'i18n-category', 'backend-option', 'own-suite-ci-row', 'kb-features'];
  ok(gateOf(expectKinds.every((k) => kinds.includes(k))) && !kinds.includes('settings-group') && !kinds.includes('registry-require') && verdictOf(P.rows.every((r) => r.id === PROBE.id)), `the row kinds a chat harness owes are all named (${[...new Set(kinds)].join(', ')}); none for a settings table it has not declared, none for a built-in require (it is register()ed)`, kinds);
  ok(P.rows.filter((r) => r.kind === 'kb-features').length >= 3, 'kb-features: a row in each harness-keyed table + a feature entry naming the label');
  // THE ELEVEN (lane antigravity-harness report §7 «Traps hit») — every one is on the probe's checklist, by file
  const TRAPS = [
    ['scripts/test-cli-registry.mjs', 'the EXCLUDED row for the new data/bin wrapper'], ['scripts/test-peer-text-census.mjs', 'the DECLARED_CLIS row'],
    ['scripts/test-settings-view.mjs', 'the installed-CLI facts + the (h.acp || h.exe) pin + the advanced bound'], ['scripts/test-codex-pool.mjs', 'the .sort(rosterSort) count'],
    ['scripts/test-harness-spawn.mjs', 'the spawn-form leg'], ['scripts/test-quota-source.mjs', 'the registry roster + its count pin'], ['scripts/test-agent-env.mjs', 'the keyEnvVars strip (HOME guarded)'],
    ['scripts/ci.mjs', 'the fast row for the harness suite (and the real-program names)'], ['scripts/test-channels-egress.mjs', 'the host-literal rule'], ['scripts/test-record-clear-census-interp.mjs', 'the alias pass (§I, its heavy twin since B-e601 r2)'],
    ['scripts/test-ci-gate-scripts.mjs', 'the Date.now() rule'], ['scripts/test-changelog-style.mjs', 'the bullet caps'], [`public/brand/${PROBE.id}.svg`, 'the brand svg'], ['public/index.html', 'the backend option'],
    ['src/lib/i18n-zh.js', 'the zh label key'], ['src/lib/i18n-ja.js', 'the ja label key'], ['docs/kb-features.md', 'the Harnesses tables + entry'],
  ];
  const absent = TRAPS.filter(([f]) => !P.text.includes(f));
  ok(absent.length === 0, `THE ELEVEN TRAPS are all on the checklist, by file (${TRAPS.length} files named)`, absent.map(([f, w]) => `${f} (${w})`));
  ok(verdictOf(/test-quota-source\.mjs:\d+: add 'zz-probe'.*count pin .length === \d+ → \d+/.test(P.text)), 'the count pin beside the registry roster is named with its next value');
  ok(P.text.includes("'zz-probe' (or its program 'zz-probe')") === false && verdictOf(P.text.includes("add 'zz-probe' to REAL_PROGRAMS")), 'a chat harness with no exe/acp row is keyed by its id alone (the program IS the id); the gate\'s real-program alternation is on the list');
  console.log('    ── the checklist a zz-probe lane reads (verbatim) ──');
  for (const l of P.text.split('\n')) console.log('    ' + l);
}

console.log('§3 MUTANTS (b)–(g) (moved from test-harness-add-census; its (a) stays there): a row kind, a kb row, the §78 list, a dead exemption, a dead needle, an unregistered id');
{ // (b) a cli-registry EXCLUDED row (a row KIND)
  const rel = 'scripts/test-cli-registry.mjs', src = read(rel), cut = src.split('\n').filter((l) => !l.includes("'agy-wrapper.js':")).join('\n');
  ok(cut.length < src.length, '(b) the mutant text differs (the agy-wrapper EXCLUDED row is gone)');
  const m = mutant({ [rel]: cut });
  ok(!m.ok && m.missing.length === 0 && m.rows.length === 1 && m.rows[0].kind === 'cli-registry-excluded' && m.rows[0].id === 'antigravity' && verdictOf(m.rows[0].row.includes("'agy-wrapper.js':")), '(b) RED: the row kind names the file and the row text to add', m.rows);
}
{ // (c) a kb-features table row
  const rel = 'docs/kb-features.md', src = read(rel), lines = src.split('\n');
  const i = lines.findIndex((l) => /^\| antigravity /.test(l));
  ok(i > 0, '(c) the auto-resume table has an antigravity row to delete');
  const cut = [...lines.slice(0, i), ...lines.slice(i + 1)].join('\n');
  const m = mutant({ [rel]: cut });
  ok(!m.ok && m.rows.length === 1 && m.rows[0].kind === 'kb-features' && m.rows[0].id === 'antigravity' && gateOf(/^docs\/kb-features\.md:\d+$/.test(m.rows[0].file)) && verdictOf(m.rows[0].row.includes('a row for antigravity')), '(c) RED: the table (by line) and the missing row are named', m.rows);
}
{ // (d) the §78 family list — the fence nobody saw before this census
  const rel = 'scripts/id-branch-census.mjs', src = read(rel), cut = src.replace("'opencode', 'antigravity', 'acp', 'shell'", "'opencode', 'acp', 'shell'");
  ok(cut !== src, '(d) the mutant text differs (the harness family loses antigravity)');
  const m = mutant({ [rel]: cut });
  ok(!m.ok && m.missing.length === 1 && m.missing[0].file === rel && m.missing[0].id === 'antigravity', '(d) RED: the ratchet\'s own family list is a fence', m.checklist.slice(0, 1));
}
{ // (e) a dead exemption: a row that exempts nothing
  const m = mutant({}, [...FENCE_EXEMPT, { file: 'scripts/ci.mjs', needle: 'REAL_PROGRAMS', ids: ['codex'], why: 'a planted row — codex is present there' }]);
  ok(!m.ok && m.missing.length === 0 && m.dead.length === 1 && m.dead[0].ids[0] === 'codex' && verdictOf(m.checklist.some((l) => /DEAD exemption/.test(l))), '(e) RED: a dead exemption is named (an exemption that hides nothing would hide the next gap)', m.dead);
}
{ // (f) a rule whose needle died
  const rel = 'scripts/test-ci-gate-scripts.mjs', src = read(rel), cut = src.split('Date.now() delta').join('a renamed rule');
  const m = mutant({ [rel]: cut });
  const r = m.rules.find((x) => x.suite === rel);
  ok(!m.ok && gateOf(r) && !r.alive && verdictOf(m.checklist.some((l) => l.includes(rel) && /NEEDLE IS GONE/.test(l))), '(f) RED: a rule whose needle moved or died is named (the checklist never lists a rule that is no longer checked)', m.checklist.filter((l) => /NEEDLE/.test(l)));
}
{ // (g) a harness gone from the registry: the census is over the REGISTERED ids — a descriptor removed ⇒ nothing is asked of it
  const m = census({ repo: REPO, descriptors: DESCS.filter((d) => d.id !== 'antigravity'), builtin: BUILTIN.filter((id) => id !== 'antigravity'), files: FILES });
  ok(gateOf(m.missing.every((x) => x.id !== 'antigravity')) && verdictOf(m.rows.every((x) => x.id !== 'antigravity')), '(g) the ids come from the registry: an unregistered id is never demanded (the fences keep its rows; the exemptions naming it are not dead — they still match sites)');
}

console.log('§5 the generator: its MUTANT (moved from test-harness-add-census) — the rows deleted ⇒ RED with the probe\'s checklist');
{
  const kindsOf = (x) => [...new Set(x.rows.map((y) => y.kind))].sort();
  // the mutant: the skeleton files stay, every fence row the plan wrote is gone (the edits, the brand file)
  const { [`public/brand/${gen.id}.svg`]: _brand, ...skeleton } = p.writes;
  const m = run2(skeleton);
  const probeKinds = P ? kindsOf(P) : [];
  ok(!m.ok && m.rows.length > 0 && JSON.stringify(kindsOf(m)) === JSON.stringify([...probeKinds, 'registry-require'].sort()), `MUTANT: the generated skeleton with its fence rows deleted ⇒ RED with the probe's checklist kind for kind, plus the require line a BUILT-IN owes (${kindsOf(m).join(', ')})`, { mutant: kindsOf(m), probe: probeKinds });
}
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
