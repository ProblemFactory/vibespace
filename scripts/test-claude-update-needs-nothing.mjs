#!/usr/bin/env node
// test-claude-update-needs-nothing — THE DRILL (lane cli-update-needs-nothing, 2.369.390). The owner's founding requirement
// (2026-03-22, item 7): «使用原生claude code，确保claude code更新不需要重新更新本项目代码（除非claude code有breaking change）».
// A hub on THIS release is handed a Claude Code it has never seen — an unknown version, a new binary, a catalog with a model
// id and an alias target no table of ours names, a new family — and, with no release of ours:
//   §B the new model is pickable, in its 1M form; any catalog id resolves when typed, its [1m] form too;
//   §C it is priced from the CLI's own catalog, the source said where prices are shown, nothing written to pricing.json;
//   §D it lands in its family's quota lane (a NEW family gets its own);
//   §F no model-side sentence tells the person to wait for a release;
//   §H the maintainers hear first: one local event per new binary and per new id, said once (a restart says nothing);
//   §I a binary whose catalog cannot be read keeps the newest list an earlier build stated (the shipped rows when none did) + one
//      quiet line, never a broken menu; §N a build that carries NO SOURCE TEXT is a kind of its own (主开发 r15168): what each reader
//      says of it, whose list the menu stands on and says so, the aliases without a claim, the lock not judged; §O a new model such a
//      build only NAMES is offered by a proved join (its id twice, its family listed, its number above every list, its name there);
//      §P what the program ANSWERS of its models (step three): the rows alone, by strict patterns — nothing else of its reply goes on;
//      §Q its rows in the menus (r15580): above ONE dividing line, VibeSpace's own list as it was below it — nothing a person can pick leaves;
//   §J a catalog value out of bounds is refused BY NAME, never clamped; §K the person's own prices win;
//   (§L, the box's own installed claude read for real, is the HUB LEG's — a 340 MB read is heavy work)
//   §M the census: every model-keyed site in src/ has a row in scripts/fixtures/cli-update-census.json, every row says
//      «no release on an ordinary update» and by which road.
// Every assertion carries its RED CONTROL: the same scene with the ledger off — the shipped tables alone, i.e. what the
// .387 tree does — named and red. The scenes that need cli-self-measure (its probe core: the token-file accounts placed
// again; its quiet record line) and the model chip (fable-52's follow-up) join in a second commit after those lanes land.
// PURE + the stand-in: the fake `claude` is a /bin/sh stub whose bytes carry a catalog literal in the CLI's own minified
// shape (the reader never runs it). §L reads the box's real claude when one is installed (informational on the mirror).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { lit, writeStandIn, writeNoText, neverSeen } from './claude-catalog-stand-in.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { trackedFiles } from './tracked-files.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { execFileSync } from 'node:child_process';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CMC = require(path.join(ROOT, 'src/claude-model-catalog.js'));
const CP = require(path.join(ROOT, 'src/catalog-pricing.js'));
const CAT = require(path.join(ROOT, 'src/server/cli-model-catalog.js'));
const UHM = require(path.join(ROOT, 'src/usage-history.js'));
const FAM = require(path.join(ROOT, 'src/model-family.js'));
const MP = require(path.join(ROOT, 'src/model-providers.js'));
let pass = 0, fail = 0, skip = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? ' — ' + e : '')); } };
const red = (c, m, e) => ok(verdictOf(c), 'RED CONTROL (the shipped tables alone — today\'s tree): ' + m, e);
const dir = scratch('cunn');
const BASE = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/claude-model-catalog-2.1.321.json'), 'utf8'));

// ── the stand-in (scripts/claude-catalog-stand-in.mjs): a /bin/sh stub whose bytes carry the never-seen catalog ──
let nCli = 0;
const fakeCli = (o) => writeStandIn(path.join(dir, `claude-${++nCli}`), o);
const NEW = neverSeen(BASE);

const events = [];
const bcasts = [];
// the layer the PRODUCT hands (apply: every binary of the ledger in force), never the build in use alone: since §O a second readable build stands
// in the ledger, and under a layer without its ids the next save drops their price lines as «ended» — the next start said them again
const CATALOG_LAYER_OF = () => CMC.priceLayerOf(Object.values(CAT._load(path.join(dir, 'data')).binaries));
const ev = (n, d) => events.push({ n, d });
const note = (file, version) => CAT.noteBinary({ cmd: file, version, dataDir: path.join(dir, 'data'), which: (c) => c, event: ev, log: () => { } });
const env = require(path.join(ROOT, 'src/server/cli-env.js')).create({ rootDir: ROOT, CLAUDE_CMD_RAW: path.join(dir, 'no-claude'), CODEX_CMD_RAW: path.join(dir, 'no-codex'), resolveCmd: (c) => c, getOAuthToken: () => { }, usagePollingEnabled: () => false, refreshHarnessModels: () => { }, broadcast: (m) => bcasts.push(m), getTelemetry: () => null, getPlugins: () => null });
const ids = () => env.AVAILABLE_MODELS.claude.map((m) => m.id);
const SEED = CMC.menuRows(null, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS);
const sub = (catalog) => MP.withListed({ id: 'anthropic', kind: 'anthropic-subscription', modelsSource: 'listed', listedBy: 'harness-cache', models: [] }, catalog);
fs.mkdirSync(path.join(dir, 'uh', 'usage-history'), { recursive: true });
const uh = new UHM.UsageHistory({ dataDir: path.join(dir, 'uh'), homeDir: path.join(dir, 'uh') });
const ev1 = (model, t = {}) => ({ model, i: t.i || 0, o: t.o || 0, cw5: t.cw5 || 0, cw1: t.cw1 || 0, cr: t.cr || 0, ts: Date.now() });
const M = 1e6;

try {
  console.log('§0 the reader — a strict literal, never evaluated');
  {
    const text = 'var SOo=' + lit(BASE) + ';';
    const r = CMC.catalogIn(text, text.indexOf(CMC.ANCHOR));
    ok(gateOf(r.ok) && r.raw.models.length === 24 && r.raw.models.map((m) => m.id).join() === BASE.models.map((m) => m.id).join(), "2.1.321's catalog (the fixture, in the CLI's minified shape) parses to its 24 models", JSON.stringify({ ok: r.ok, code: r.code }));
    const v = CMC.validateCatalog(r.raw);
    const f52 = v.models.find((m) => m.id === 'claude-fable-5-2');
    ok(gateOf(f52) && f52.family === 'fable' && f52.label === 'Fable 5.2' && f52.window === 1000000 && f52.oneM === 'native' && f52.maxOutput === 128000 && f52.tier === 'tier_8_40_cache_read_0_20' && f52.price.input === 8 && f52.price.output === 40 && f52.price.cacheWrite5m === 10 && f52.price.cacheWrite1h === 16 && f52.price.cacheRead === 0.2 && v.aliases.fable === 'claude-fable-5-2', 'Fable 5.2 reads as the binary states it: family, «Fable 5.2», 1M native, 128k out, $8/$40, cw $10 / $16, hit $0.20, `fable` → it', JSON.stringify(f52));
    const h55 = v.models.find((m) => m.id === 'claude-haiku-5-5');
    ok(gateOf(h55) && gateOf(h55.price.long) && h55.price.long.above === 100000 && h55.price.long.input === 0.5 && h55.price.input === 0.1, "Haiku 5.5's long-prompt tier is its own block (never flattened over the top-level rates)", JSON.stringify(h55 && h55.price));
    const h45 = v.models.find((m) => m.id === 'claude-haiku-4-5');
    ok(gateOf(h45) && h45.oneM === null && h45.firstParty === 'claude-haiku-4-5-20251001', 'a 200k model with only `supports_1m_suffix` has no 1M form; its dated first-party id is kept', JSON.stringify(h45));
    globalThis.__cunnPwn = 0;
    for (const [bad, code] of [['{schema_version:1,pricing_tiers:{},models:[Ye()]}', 'not-a-literal'], ['{schema_version:1,pricing_tiers:{},models:[(()=>{globalThis.__cunnPwn=1})()]}', 'not-a-literal'], ['{__proto__:{x:1},schema_version:1,pricing_tiers:{},models:[]}', 'forbidden-key'], ['{schema_version:1,pricing_tiers:{},models:[`x`]}', 'not-a-literal'], ['{schema_version:1,pricing_tiers:{},models:[...a]}', 'not-a-literal']]) {
      const p = CMC.parseLiteral(bad, 0);
      ok(!p.ok && p.code === code, `refused by name: ${bad.slice(0, 60)} → ${code}`, JSON.stringify(p));
    }
    ok(globalThis.__cunnPwn === 0, 'nothing from a catalog is ever executed (a planted IIFE never ran)');
  }

  console.log('§1 an unseen binary: an unknown version, a new file, a catalog no table of ours names');
  const cli900 = fakeCli({ version: '2.1.900', builtAt: '2026-12-01T00:00:00Z', catalog: NEW });
  const e900 = await note(cli900, '2.1.900');
  ok(gateOf(e900) && e900.state === 'read' && e900.cli === '2.1.900' && e900.builtAt === '2026-12-01T00:00:00Z' && e900.models.length === 26 && e900.refused.length === 0, 'read once, never run: 2.1.900, built 2026-12-01, 26 models, nothing refused', JSON.stringify(e900 && { state: e900.state, cli: e900.cli, n: e900.models.length, refused: e900.refused, reason: e900.reason }));
  await CAT._landed(); const ledger = JSON.parse(fs.readFileSync(path.join(dir, 'data', CAT.LEDGER), 'utf8'));
  ok(ledger.schema === 1 && Object.keys(ledger.binaries).length === 1 && ledger.binaries[ledger.current].evidence.anchor === CMC.ANCHOR && ledger.binaries[ledger.current].evidence.versionAgrees === true, 'the ledger keeps it (keyed by version + the file identity) with the evidence: the anchor, its offset, the version string agreeing with --version', JSON.stringify(ledger.binaries[ledger.current].evidence));

  console.log('§B the new model is pickable — in its 1M form; any catalog id resolves when typed');
  {
    const want = ['fable', 'fable[1m]', 'quill', 'quill[1m]', 'claude-fable-6', 'claude-fable-6[1m]', 'claude-quill-1', 'claude-quill-1[1m]'];
    ok(verdictOf(want.every((id) => ids().includes(id))), 'the picker lists the new model, its 1M form, the new family and its aliases', JSON.stringify(ids()));
    red(!want.some((id) => SEED.some((r) => r.id === id && /6|quill/.test(id))), 'the shipped rows name neither claude-fable-6 nor quill');
    const row = (id) => env.AVAILABLE_MODELS.claude.find((r) => r.id === id);
    ok(row('fable').label === 'fable · Fable 6 · 1M' && row('fable').resolves === 'claude-fable-6' && row('quill[1m]').label === 'quill[1m] · Quill 1 · 1M' && row('quill').context === 200000, 'an alias says what it means on THIS CLI («fable · Fable 6 · 1M»; quill 200k, quill[1m] 1M)', JSON.stringify([row('fable'), row('quill'), row('quill[1m]')]));
    red(SEED.find((r) => r.id === 'fable').label === 'fable (latest, 200k)', "the shipped alias label says «fable (latest, 200k)» — and names no model");
    ok(row('claude-fable-6[1m]').context === 1000000 && row('claude-quill-1').context === 200000 && row('claude-fable-6').label === 'Fable 6', 'a full-id row carries the CLI\'s own label and window');
    const p = sub(env.AVAILABLE_MODELS.claude);
    ok(MP.resolveModel(p, 'claude-fable-6[1m]') === 'claude-fable-6[1m]' && MP.resolveModel(p, 'claude-quill-1[1m]') === 'claude-quill-1[1m]' && MP.resolveModel(p, 'quill') === 'quill', 'the new model and the new alias resolve as picked, the 1M form kept', JSON.stringify([MP.resolveModel(p, 'claude-fable-6[1m]'), MP.resolveModel(p, 'quill')]));
    ok(MP.resolveModel(p, 'claude-opus-4-6[1m]') === 'claude-opus-4-6[1m]' && MP.resolveModel(p, 'claude-sonnet-4-5') === 'claude-sonnet-4-5', 'a catalog id the dropdown does not feature resolves when typed — its [1m] form too (ruling R4)');
    red(!MP.ID_PATTERNS.anthropic.test('claude-quill-1[1m]') && MP.resolveModel(sub(SEED), 'quill') === null, "the .387 open branch tested the whole typed id against `^claude-[a-z0-9.-]*$`: a typed …[1m] and the alias `quill` were refused");
    ok(env.AVAILABLE_MODELS.claude.length <= 40, 'the dropdown stays short: per family the latest + the ids we ship, each with its 1M form (' + env.AVAILABLE_MODELS.claude.length + ' rows)');
    const lr = MP.listedRows(env.AVAILABLE_MODELS.claude).find((r) => r.id === 'claude-quill-1');
    ok(gateOf(lr) && lr.context === 200000, "listedRows keeps the harness row's own size (the badge says 200k for Quill 1)", JSON.stringify(lr));
  }

  console.log('§C priced from the CLI\'s own catalog; the source said where prices are shown');
  {
    const f6 = uh._cost(ev1('claude-fable-6', { i: M, o: M, cw5: M, cw1: M, cr: M }));
    ok(Math.abs(f6 - (6 + 30 + 7.5 + 12 + 0.6)) < 1e-9 && uh._tier('claude-fable-6[1m]') === 'fable-6', 'claude-fable-6 (and [1m]) costs the catalog tier\'s hand arithmetic ($56.10 for 1M of each class)', String(f6));
    const q1 = uh._cost(ev1('claude-quill-1', { i: M, o: M }));
    ok(Math.abs(q1 - 6) < 1e-9, 'claude-quill-1 — a family no table of ours names — costs $1 + $5', String(q1));
    const s = uh.pricingView().sources;
    ok(gateOf(s['fable-6']) && s['fable-6'].from === 'catalog' && s['fable-6'].cli === '2.1.900' && s.fable.from === 'shipped', "the price table says each row's source (the editor's Source column): fable-6 = Claude Code 2.1.900, fable = VibeSpace's", JSON.stringify([s['fable-6'], s.fable]));
    const disk = JSON.parse(fs.readFileSync(uh.pricingFile, 'utf8'));
    ok(!('fable-6' in disk.tiers) && !('quill-1' in disk.tiers), 'nothing catalog-derived is written to pricing.json');
    uh.setPricing({ tiers: { 'fable-6': { ...uh.pricingView().tiers['fable-6'] } } });
    ok(!('fable-6' in JSON.parse(fs.readFileSync(uh.pricingFile, 'utf8')).tiers), 'saving the editor with an UNCHANGED catalog row does not make it the person\'s');
    const file = uh._pricingFile;
    const t0 = CP.mergePricing(file, null, { shipped: UHM.DEFAULT_PRICING });
    const k = (id) => { const m = id.toLowerCase(); for (const key of Object.keys(t0.pricing.tiers).filter((x) => x !== '_default').sort((a, b) => b.length - a.length)) if (m.includes(key)) return key; return '_default'; };
    red(k('claude-fable-6') === 'fable' && k('claude-quill-1') === '_default', 'claude-fable-6 fell on Fable 5\'s `fable` row ($10/$50) and claude-quill-1 on `_default` ($3/$15)', `${k('claude-fable-6')} / ${k('claude-quill-1')}`);
    const page = fs.readFileSync(path.join(ROOT, 'src/lib/usage-window.js'), 'utf8');
    ok(gateOf(/<th>\$\{t\('Source'\)\}<\/th><\/tr>`/.test(page)) && gateOf(/t\('From Claude Code \{v\}', \{ v: src\.cli/.test(page)) && gateOf(/t\('Entered by you'\)/.test(page)) && verdictOf(/std\.textContent = /.test(page)), "the price editor draws a Source cell per row, by textContent (VibeSpace's table · From Claude Code {v} · Entered by you)");
  }

  console.log('§D the quota lane is a fact about ONE account\'s reading (acceptance r1 law C, r2 law C final)');
  {
    ok(FAM.familyOfModel('claude-quill-1') === 'quill' && FAM.familyOfModel('claude-fable-6') === 'fable' && FAM.familyOfModel('claude-mythos-5-2') === 'fable', 'the catalog\'s family per model (claude-quill-1 → quill, by id); claude-fable-6 → fable; Mythos stays in the Fable lane (the seed)');
    const X = { scopedWeekly: [{ name: 'Fable', usedPct: 100 }, { name: 'Opus', usedPct: 10 }] };   // a member whose OWN reading shows no Quill cap
    const Y = { scopedWeekly: [{ name: 'Fable', usedPct: 10 }, { name: 'Quill', usedPct: 5 }] };     // a member whose reading does
    const py = FAM.projectCacheForFamily(Y, 'quill'), px = FAM.projectCacheForFamily(X, 'quill');
    ok(py.scopedWeekly.map((b) => b.name).join() === 'Quill' && py.spareScoped.map((b) => b.name).join() === 'Fable', 'the member whose reading carries a «Quill» bucket has the Quill lane (its Fable cap set aside)', JSON.stringify(py));
    ok(px === X && FAM.projectCacheForFamily(X, 'quill') === X, 'the member whose reading does not is judged by EVERY scoped cap it has — its Fable cap at 100 % still walls a Quill conversation, after Y\'s reading as before it (no process-wide memory)');
    red(FAM.projectCacheForFamily({ scopedWeekly: [...X.scopedWeekly, { name: 'Quill' }] }, 'quill').spareScoped.some((b) => b.name === 'Fable'), 'a lane, where it exists, sets the Fable cap aside — r2\'s tip granted it to X from ANOTHER account\'s reading (one global observed set), so the pool preferred X\'s full Fable cap');
    FAM.setCatalogFamilies({ 'quill-1': 'quill', 'fable-5-2': 'claude', 'opus-5-5': 'model', 'sonnet-5-5': 'son', 'haiku-5-5': 'opu', 'x-1': 'included', 'quillx-1': 'quillx' });
    const real = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'].map((id) => FAM.familyOfModel(id));
    ok(real.join() === 'fable,opus,sonnet,haiku', 'the verifier\'s word table: the four real ids keep their lane under claude / model / son / opu / included', real.join());
    ok(FAM.familyOfScopedBucket('Model cap') === null && FAM.familyOfScopedBucket('Overage Included') === null, '«Model cap» and «Overage Included» stay family-less (only a bucket\'s WHOLE name can be a family)');
    ok(FAM.familyOfModel('claude-quill-1') === 'quill', 'claude-quill-1 stays in ITS family beside «claude» and «quillx» (read by id, never as a word)');
    FAM.setCatalogFamilies(CMC.familiesOf(CAT.view()));
    const before = FAM.familyOfModel('claude-quill-1');
    FAM.setCatalogFamilies({});
    red(before === 'quill' && FAM.familyOfModel('claude-quill-1') === null, 'the .388 rule: a family no word names has no family at all (no projection)');
    FAM.setCatalogFamilies(CMC.familiesOf(CAT.view()));
  }

  console.log('§E the alias guard (the lock and the chip hold an alias by its word)');
  {
    ok(CMC.aliasGuard(CAT.view()).length === 0, 'every alias of the new catalog names a model inside its word (fable → claude-fable-6, quill → claude-quill-1)');
    const bent = CMC.aliasGuard({ aliases: { fable: 'claude-quill-1' } });
    ok(bent.length === 1 && bent[0].alias === 'fable', 'a catalog whose alias leaves its word is named (the hub says it once: cli-unknown-model-alias)', JSON.stringify(bent));
  }

  console.log('§F no model-side sentence tells the person to wait for a release');
  {
    const WAIT = /\b(release|update vibespace|wait)\b|发布|发版|等待|リリース|待って/i;
    const zh = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8');
    const val = (src, key) => { const m = new RegExp('^  ' + JSON.stringify(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': "([^"]*)"', 'm').exec(src); return m ? m[1] : null; };
    const words = [...env.AVAILABLE_MODELS.claude.map((r) => r.label), ...events.map((e) => e.d), 'From Claude Code {v}', "VibeSpace's table", 'Entered by you', 'Source'];
    for (const k of ['From Claude Code {v}', "VibeSpace's table"]) words.push(val(zh, k), val(ja, k));
    ok(gateOf(words.every((w) => typeof w === 'string' && w.length)) && !words.some((w) => WAIT.test(w)), `none of the ${words.length} picker labels, price-source words (en / zh / ja) and Diagnostics lines says to wait for a release`, JSON.stringify(words.filter((w) => !w || WAIT.test(w))));
    red(WAIT.test('records may show as new fields until the next release') && WAIT.test('Until a release registers one'), 'the matcher is not vacuous: the .387 «until the next release» sentences are what it catches (cli-registration\'s — cli-self-measure rewords those)');
  }

  console.log('§H the maintainers hear first — once');
  {
    const read = events.filter((e) => e.n === 'cli-model-catalog-read'), unk = events.filter((e) => e.n === 'cli-unknown-model');
    ok(read.length === 1 && verdictOf(/claude 2\.1\.900 · built 2026-12-01 · 26 models · new: claude-fable-6, claude-quill-1/.test(read[0].d)), 'ONE `cli-model-catalog-read`: the version, the build date, the count, the new ids', JSON.stringify(read));
    ok(unk.map((e) => e.d).join(' | ') === 'claude-fable-6 · fable · Claude Code 2.1.900 | claude-quill-1 · quill · Claude Code 2.1.900', 'ONE `cli-unknown-model` per new id (Diagnostics\' Harness drift rows)', JSON.stringify(unk));
    ok(!events.some((e) => /\/|home|@|account/i.test(e.d.replace(/\$[\d.]+\/\$[\d.]+/g, ''))), 'no path, no account, no identifier in any detail');
    const n = events.length;
    await note(cli900, '2.1.900');
    CAT._reset();
    await note(cli900, '2.1.900');
    ok(events.length === n, 'the same binary again, and again after a restart (the ledger kept): nothing said twice', String(events.length - n));
  }

  console.log('§I a binary whose catalog cannot be read: the newest list an earlier build stated + ONE quiet line');
  {
    const n = events.length;
    const broken = fakeCli({ version: '2.1.901', builtAt: '2026-12-02T00:00:00Z', body: lit(NEW).replace('models:[', 'models:[Ye(),') });
    const e = await note(broken, '2.1.901');
    ok(e.state === 'unreadable' && e.reason.code === 'not-a-literal', 'refused by name: not-a-literal', JSON.stringify(e.reason));
    ok(gateOf(ids().includes('claude-fable-6')) && verdictOf(ids().includes('claude-quill-1[1m]')) && SEED.every((r) => ids().includes(r.id)) && CAT.view() === null, "the picker stands on 2.1.900's list (主开发 r15168: until then the shipped rows alone, the new models gone) — never empty, never broken; no reader that JUDGES by the build in use is handed it", ids().join());
    const said = events.slice(n);
    ok(said.length === 1 && said[0].n === 'cli-unknown-model-catalog' && verdictOf(/Claude Code 2\.1\.901: its own model list could not be read here \(not-a-literal at \+\d+\) — the list of 2\.1\.900 stands/.test(said[0].d)), 'ONE quiet Diagnostics line, no For-you item', JSON.stringify(said));
    ok(uh._tier('claude-fable-6') === 'fable-6', "an unreadable binary takes no price away: a conversation 2.1.900 served stays priced (the union of every catalog read)");
    await note(cli900, '2.1.900');
    ok(verdictOf(ids().includes('claude-fable-6')), 'back on the readable binary, its rows return at once (no re-read: the ledger)');
  }

  console.log('§N a build that carries NO SOURCE TEXT (主开发 r15168: 2.1.354 is the first)');
  {
    const N1 = { version: '2.1.954', builtAt: '2026-12-21T03:19:29Z' };
    const noText = (o) => writeNoText(path.join(dir, `claude-notext-${++nCli}`), o);
    const file = noText(N1);
    // (1) THE KIND: read whole, nothing found, and it says who it is ⇒ a verdict about the bytes, with no verdict on the signal
    const e = await CAT.readBinary(file, { version: N1.version });
    ok(e.state === 'unreadable' && e.reason.code === 'no-source-text' && e.retry !== true && e.level === null && e.cli === N1.version && e.builtAt === N1.builtAt && e.evidence.versionString === N1.version && e.evidence.versionAgrees === true && e.plans.anchor === false,
      'a kind of its own: `no-source-text` (never `no-anchor`), kept for good, its version and build time from its two sentences, no verdict on the background signal', JSON.stringify({ r: e.reason, l: e.level, c: e.cli, b: e.builtAt, v: e.evidence }));
    const own = await CAT.readBinary(file, {});
    ok(own.cli === N1.version, '…its version from the sentence when nobody told it', String(own.cli));
    // THE NEAR MISSES: one sentence alone, or two versions, is nobody; the constants say who it is but no catalog ⇒ the old kind, its signal judged
    const one = await CAT.readBinary(noText({ ...N1, lines: [`${N1.version} (Claude Code)`] }), { version: N1.version });
    const other = await CAT.readBinary(noText({ ...N1, lines: ['2.1.954 (Claude Code)', '1.3.9 (built 2026-12-21T03:19:29Z)'] }), { version: N1.version });
    const consts = await CAT.readBinary(noText({ ...N1, words: ['{VERSION:"2.1.954",X:"y",BUILD_TIME:"2026-12-21T03:19:29Z"}'] }), { version: N1.version });
    ok([one, other, consts].every((x) => x.reason.code === 'no-anchor' && x.level && x.level.declared === false), 'one sentence alone, two sentences of two versions, or a build that still holds its constants: `no-anchor`, as before', JSON.stringify([one, other, consts].map((x) => [x.reason, x.level])));
    const CSRC = fs.readFileSync(path.join(ROOT, 'src/server/cli-model-catalog.js'), 'utf8');
    const KIND = "      if (line && anchorAt < 0 && levelAt < 0 && !plans.found() && pos >= size) {   // no verdict on the signal\n";
    const NoKind = mutantCopies('notext-kind', ROOT).load('src/server/cli-model-catalog.js', anchored(CSRC, KIND, '      if (false) {\n', 'no-kind'), 'no-kind');
    const r1 = await NoKind.readBinary(file, { version: N1.version });
    red(r1.reason.code === 'no-anchor' && r1.level.declared === false && r1.level.whole === true, 'the kind not told apart: «no anchor» and the signal «not declared», read whole — a false verdict about this build', JSON.stringify([r1.reason, r1.level]));

    // (2) THE MENU stands on the newest list a build DID state, says whose, and an alias claims nothing
    const n = events.length;
    const wasAsked = CAT.noTextBuild();
    await note(file, N1.version);
    { const s1 = fs.statSync(file), nt = CAT.noTextBuild();   // 主开发 r15231: the one build whose program is asked for its models — named by the very file read
      ok(wasAsked === null && JSON.stringify(nt) === JSON.stringify({ cli: N1.version, stat: `${s1.dev}:${s1.ino}:${s1.size}:${Math.round(s1.mtimeMs)}` }), 'noTextBuild: null while the build in use states its list; then this build and its file', JSON.stringify([wasAsked, nt])); }
    const row = (id) => env.AVAILABLE_MODELS.claude.find((m) => m.id === id);
    const kept = CAT.keptLists.claude();
    ok(gateOf(row('claude-fable-6')) && row('claude-fable-6').label === 'Fable 6' && row('claude-fable-6').context === 1000000 && gateOf(row('claude-quill-1[1m]')) && JSON.stringify(kept) === JSON.stringify({ source: 'kept', by: 'Claude Code', listed: '2.1.900', installed: '2.1.954' }),
      "the picker keeps 2.1.900's rows (the newest list a build this hub read stated) and says whose list it is", JSON.stringify([kept, ids()]));
    const alias = env.AVAILABLE_MODELS.claude.filter((m) => m.id && !/^claude-/.test(m.id));
    ok(alias.length >= 9 && gateOf(row('quill')) && alias.every((m) => m.label === `${m.id} (latest)` && m.context === null && m.resolves === undefined), 'every alias stands by its name alone: no model, no window (which model it means is the build in use\'s to say)', JSON.stringify(alias));
    const told = CMC.menuRows({ ...CAT._load(path.join(dir, 'data')).binaries[Object.keys(CAT._load(path.join(dir, 'data')).binaries).find((k) => k.startsWith('2.1.900|'))] }, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS);
    red(/Fable 6 · 1M/.test(told.find((m) => m.id === 'fable').label), "the kept list taken for the build's own: «fable · Fable 6 · 1M» said of a build that never stated it");
    const said = events.slice(n).filter((x) => x.n === 'cli-unknown-model-catalog');
    ok(said.length === 1 && said[0].d === 'Claude Code 2.1.954 carries no source text: its models, prices, plans and background signal cannot be read from this build — the list of 2.1.900 stands', 'said ONCE, with what cannot be read by name and whose list stands', JSON.stringify(said));
    ok(uh._tier('claude-fable-6') === 'fable-6' && FAM.familyOfModel('claude-quill-1') === 'quill', 'a price and a family once stated stay with their model');
    // (3) THE JUDGES never take the kept list
    const LCX = require(path.join(ROOT, 'src/lock-context.js'));
    const judged = LCX.commandOf('claude-haiku-4-5', '1m', CAT.view());
    ok(CAT.view() === null && LCX.longContextOf(CAT.view(), 'claude-haiku-4-5') === null && judged.refused === false && judged.model === 'claude-haiku-4-5[1m]', "the lock's 1M verdict: nothing is judged, the person's 1M ask is sent as asked", JSON.stringify(judged));
    const byOld = LCX.commandOf('claude-haiku-4-5', '1m', { ...CMC.validateCatalog(NEW) });
    red(byOld.refused === true, "judged by the earlier build's list: the ask is cut to the standard window for a build that never said so", JSON.stringify(byOld));
    // (4) over a restart, and past the ledger's bound of 20: the list it stands on never leaves
    CAT._reset(); CAT.boot({ dataDir: path.join(dir, 'data'), event: ev, log: () => { } });
    ok(gateOf(ids().includes('claude-fable-6')) && CAT.keptLists.claude().listed === '2.1.900' && events.slice(n).length === said.length, 'after a restart the same list stands from the first answer, nothing said again');
    const crowd = async (Mod, name) => {
      const d = path.join(dir, name); fs.mkdirSync(d, { recursive: true });
      const at = (k) => new Date(Date.parse('2026-12-01T00:00:00Z') + k * 60000).toISOString();
      const good = { cli: '2.1.900', builtAt: '2026-12-01T00:00:00Z', state: 'read', reader: CMC.READER_VERSION, readAt: at(0), models: CMC.validateCatalog(NEW).models, aliases: {}, latestPerFamily: {}, best: null, refused: [], plans: null, level: null, evidence: {} };
      const bad = (k) => ({ ...good, cli: `2.1.${960 + k}`, builtAt: at(k), readAt: at(k), state: 'unreadable', models: [], reason: { code: 'no-source-text', at: 0 } });
      const binaries = { good }; for (let k = 1; k <= 25; k++) binaries[`k${k}`] = bad(k);
      fs.writeFileSync(path.join(d, CAT.LEDGER), JSON.stringify({ schema: 1, reader: CMC.READER_VERSION, current: 'k25', binaries, said: [] }));
      Mod._reset(); Mod.boot({ dataDir: d, event: () => { }, log: () => { } }); await Mod._saveNow();
      const out = { n: Object.keys(JSON.parse(fs.readFileSync(path.join(d, CAT.LEDGER), 'utf8')).binaries).length, listed: Mod.keptLists.claude().listed };
      Mod._reset(); return out;
    };
    const c1 = await crowd(CAT, 'crowd-a');
    const Drops = mutantCopies('notext-drops', ROOT).load('src/server/cli-model-catalog.js', anchored(CSRC, 'if (k !== st.ledger.current && k !== stands) delete b[k];', 'if (k !== st.ledger.current) delete b[k];', 'kept-list-dropped'), 'kept-list-dropped');
    const c2 = await crowd(Drops, 'crowd-b');
    ok(c1.listed === '2.1.900' && c1.n === 21, '25 builds with no list after it: the ledger keeps its 20 and the one the menu stands on', JSON.stringify(c1));
    red(c2.listed === null, 'the bound of 20 alone: the only list a build ever stated leaves, the menu falls to the shipped rows', JSON.stringify(c2));
    // (5) no build ever stated a list here: the shipped rows, and the line says so
    CAT._reset(); await CAT.noteBinary({ cmd: file, version: N1.version, dataDir: path.join(dir, 'data-none'), which: (c) => c, event: () => { }, log: () => { } });
    ok(ids().filter((i) => SEED.some((r) => r.id === i)).join() === SEED.map((r) => r.id).join() && !ids().includes('claude-fable-6') && CAT.keptLists.claude().listed === null, 'with no earlier list in the ledger: exactly the shipped rows', JSON.stringify([ids(), CAT.keptLists.claude()]));
    // (6) THE ANSWER a menu gets, and its line in three languages; no door to ask a CLI by
    CAT._reset(); CAT.boot({ dataDir: path.join(dir, 'data'), event: ev, log: () => { } });
    const routes = {};
    const app = { get: (p, h) => { routes[p] = h; }, post: () => { } };
    const closed = { id: 'pv-x', kind: 'openai-chat', label: 'X', modelsSource: 'configured', models: [{ id: 'x-1' }], defaultModel: 'x-1' };
    require(path.join(ROOT, 'src/routes/provider-models.js')).registerProviderModelRoutes(app, { accounts: { get: (id) => (id === 'pv-x' ? { id, backend: 'claude', type: 'provider', name: 'X' } : null) },
      providers: { forAccount: (a) => (a && a.id === 'pv-x' ? closed : sub(env.AVAILABLE_MODELS.claude)), get: () => closed }, activeSessions: new Map(), catalogOf: (b) => env.AVAILABLE_MODELS[b] || null, refresher: {},
      keptOf: (b, host) => (Object.prototype.hasOwnProperty.call(CAT.keptLists, b) ? CAT.keptLists[b](host) : null) });
    const get = async (query) => { let out = null; const res = { status: () => res, set: () => res, json: (x) => { out = x; return res; } }; await routes['/api/available-models']({ query }, res, () => { }); return JSON.parse(JSON.stringify(out)); };
    const mine = await get({ backend: 'claude', account: '' }), far = await get({ backend: 'claude', account: '', host: 'h-1' }), third = await get({ backend: 'claude', account: 'pv-x' }), codex = await get({ backend: 'codex', account: '' });
    ok(mine.report && mine.report.source === 'kept' && mine.report.listed === '2.1.900' && mine.report.installed === '2.1.954' && gateOf(mine.models.some((m) => m.id === 'claude-fable-6')), 'GET /api/available-models: the kept list with its report', JSON.stringify(mine.report));
    ok(JSON.stringify(far.report) === JSON.stringify({ source: 'shipped', by: 'Claude Code', host: 'h-1', asked: false }) && third.report === undefined && codex.report === undefined, "…another machine's menu says that its program was not asked (主开发 r15579 (4)), never this one's build; none for a provider's own rows, or for another harness", JSON.stringify([far.report, third.report, codex.report]));
    const W = await import(pathToFileURL(path.join(ROOT, 'src/lib/cli-models-words.js')).href);
    const zh = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8');
    const dict = (src) => (k, p = {}) => { const m = src === null ? null : src.split('\n').find((l) => l.startsWith('  ' + JSON.stringify(k) + ': ')); const s = src === null ? k : m ? JSON.parse(m.slice(m.indexOf('": "') + 3).replace(/,$/, '')) : '(no words)'; return s.replace(/\{(\w+)\}/g, (_, x) => (p[x] !== undefined ? p[x] : `{${x}}`)); };
    const lineOf = (t, rep) => W.reportLine(rep, { t, ago: () => '', harness: rep.by });
    const en1 = lineOf(dict(null), mine.report), zh1 = lineOf(dict(zh), mine.report), ja1 = lineOf(dict(ja), mine.report), none = { ...mine.report, listed: null };
    ok(en1.text === 'As listed by Claude Code 2.1.900 — the model list of the installed 2.1.954 cannot be read' && en1.tone === 'dim' && en1.door === null && [zh1, ja1].every((x) => x.text.includes('Claude Code 2.1.900') && x.text.includes('2.1.954') && x.text !== en1.text),
      'the line under both menus, in three languages: whose list it is, and that the installed one cannot be read', JSON.stringify([en1, zh1, ja1]));
    ok(lineOf(dict(null), none).text === 'VibeSpace’s list — the model list of the installed Claude Code 2.1.954 cannot be read' && [zh, ja].every((s) => /VibeSpace .*Claude Code 2\.1\.954/.test(lineOf(dict(s), none).text)), '…and with no earlier list: VibeSpace’s own, said as that', JSON.stringify([zh, ja].map((s) => lineOf(dict(s), none))));
    const APP = fs.readFileSync(path.join(ROOT, 'src/lib/app.js'), 'utf8'), BAR = fs.readFileSync(path.join(ROOT, 'src/lib/chat-status-bar.js'), 'utf8');
    ok(W.opensFor(mine.report) === false && gateOf(/\n    if \(opensFor\(ans\.report\)\) \{ \/\/ lane agy-models-report: the explicit row/.test(APP)) && gateOf(/\n        if \(opensFor\(rep\)\) \{ \/\/ the explicit row/.test(BAR)), 'nobody is asked for it: no «Refresh from …» row and no opening in either menu (no program is started for a menu)');
    await note(cli900, '2.1.900');
    ok(CAT.keptLists.claude() === null && row('fable').label === 'fable · Fable 6 · 1M', 'back on a build that states its list: its own rows, no line');
  }

  console.log('§O a model that build only NAMES (主开发 r15168, step two): offered by a proved join, no window, no price');
  {
    const N2 = { version: '2.1.955', builtAt: '2026-12-22T03:19:29Z' };
    // as such a file holds them: strings glued together. TRUE: Opus 5.6 (twice, one glued), Sonnet 5.6 (one with a road's tail)
    const TRUE = ['claude-opus-5-6claude-opus-4-8', 'us.anthropic.claude-opus-5-6-v1:0', 'Claude Opus 5.6 is', 'claude-sonnet-5-6', 'claude-sonnet-5-6', 'Sonnet 5.6Opus 4.1'];
    // NEAR MISSES, each wrong in one thing: a family no list names · an id once · a number under a list's (Fable 6 is listed) · a name missing ·
    // a dated id · an id glued to a digit (2.1.335 holds one such, «claude-haiku-3-55»)
    const MISS = ['claude-quartz-7', 'claude-quartz-7', 'Quartz 7', 'claude-haiku-5-6', 'Haiku 5.6', 'claude-fable-5-9', 'claude-fable-5-9', 'Fable 5.9', 'claude-mythos-5-9', 'claude-mythos-5-9', 'Mythos 5.95',
      'claude-opus-5-7-20261201', 'claude-opus-5-7-20261201', 'Opus 5.7', 'claude-opus-5-9001', 'claude-opus-5-9001', 'Opus 5.9'];
    const bin = writeNoText(path.join(dir, `claude-notext-${++nCli}`), { ...N2, words: [...TRUE, ...MISS] });
    const n = events.length;
    const e = await note(bin, N2.version);
    ok(JSON.stringify(e.named) === JSON.stringify([{ id: 'claude-opus-5-6', family: 'opus', label: 'Opus 5.6', ids: 2 }, { id: 'claude-sonnet-5-6', family: 'sonnet', label: 'Sonnet 5.6', ids: 2 }]), 'exactly the two the join proves; none of the six near misses', JSON.stringify(e.named));
    const row = (id) => env.AVAILABLE_MODELS.claude.find((m) => m.id === id);
    ok(JSON.stringify(row('claude-opus-5-6')) === JSON.stringify({ id: 'claude-opus-5-6', label: 'Opus 5.6', context: null, named: { by: 'Claude Code', cli: '2.1.955' } }) && !row('claude-opus-5-6[1m]') && gateOf(row('claude-fable-6')), 'offered beside the kept list, with no window claimed', JSON.stringify(row('claude-opus-5-6')));
    const V = await import(pathToFileURL(path.join(ROOT, 'src/lib/value-words.js')).href), t = (k, p = {}) => k.replace(/\{(\w+)\}/g, (_, x) => p[x]);
    const zh = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8');
    ok(V.modelLabelWords(row('claude-opus-5-6'), t) === 'Opus 5.6 — named by Claude Code 2.1.955' && [zh, ja].every((s) => s.includes('\n  "{name} — named by {harness} {cli}": "{name}')), 'its words in every menu say whose word it is: «Opus 5.6 — named by Claude Code 2.1.955» (en / zh / ja)', V.modelLabelWords(row('claude-opus-5-6'), t));
    ok(!('opus-5-6' in uh.pricingView().tiers), 'no price is made up for it');
    // round 422: A PICK GOES AS IT WAS MADE — a row this build only names is no row of the provider's list, so a typed window word is not lost to it
    const picks = (X) => ['claude-opus-5-6', 'claude-opus-5-6[1m]'].map((m) => { const p = X.withListed(sub([]), env.AVAILABLE_MODELS.claude); return X.resolvePick(p, m).model; }).join(' · ');
    const MPS = fs.readFileSync(path.join(ROOT, 'src/model-providers.js'), 'utf8');
    const asRow = mutantCopies('notext-named-row', ROOT).load('src/model-providers.js', anchored(MPS, '    if (inNoList(m)) continue;\n', '', 'named-is-listed'), 'named-is-listed');
    ok(picks(MP) === 'claude-opus-5-6 · claude-opus-5-6[1m]', 'a pick of it, and one typed with its window word, reach the CLI as they were made', picks(MP));
    red(picks(asRow) === 'claude-opus-5-6 · claude-opus-5-6', 'the named row taken for a listed one: a typed claude-opus-5-6[1m] loses its window word', picks(asRow));
    const said = events.slice(n).filter((x) => x.n === 'cli-unknown-model').map((x) => x.d);
    ok(said.join(' | ') === 'claude-opus-5-6 · opus · named by Claude Code 2.1.955, in no list read | claude-sonnet-5-6 · sonnet · named by Claude Code 2.1.955, in no list read', 'the maintainers hear of each once', JSON.stringify(said));
    CAT._reset(); CAT.boot({ dataDir: path.join(dir, 'data'), event: ev, log: () => { } });
    ok(gateOf(row('claude-sonnet-5-6')) && events.slice(n).filter((x) => x.n === 'cli-unknown-model').length === said.length, 'after a restart both stand from the first answer, nothing said again');
    // a hub that never read a list: the lists are the one this release read
    CAT._reset(); await CAT.noteBinary({ cmd: bin, version: N2.version, dataDir: path.join(dir, 'data-first'), which: (c) => c, event: () => { }, log: () => { } });
    ok(gateOf(row('claude-opus-5-6')) && gateOf(row('claude-fable-5-9')) && !row('claude-fable-6') && CAT.keptLists.claude().listed === null, "a hub whose first build this is: the list this release read stands for a read one (Fable 5.9 is above ITS Fable 5.2)", JSON.stringify(ids()));
    const CS0 = fs.readFileSync(path.join(ROOT, 'src/claude-model-catalog.js'), 'utf8'), far0 = (X) => X.remoteRows(env.AVAILABLE_MODELS.claude).map((r) => r.id);
    const farRed = mutantCopies('notext-far', ROOT).load('src/claude-model-catalog.js', anchored(CS0, 'const list = asListed(rows).filter((r) => !r.named);', 'const list = asListed(rows);', 'named-goes-far'), 'named-goes-far');
    ok(far0(CMC).length > 0 && far0(CMC).every((id) => id === '' || SEED.some((s) => s.id === id)), 'ANOTHER MACHINE (round 422): with no list ever read its menu is the shipped rows — never a model only this hub\'s build names', far0(CMC).join());
    red(far0(farRed).includes('claude-opus-5-6'), 'no row is marked as shipped in that scene, so the filter alone lets the named ones through', far0(farRed).join());
    // each condition holds the join: taken out, its own near miss walks in
    const CS = fs.readFileSync(path.join(ROOT, 'src/claude-model-catalog.js'), 'utf8'), SS = fs.readFileSync(path.join(ROOT, 'src/server/cli-model-catalog.js'), 'utf8');
    const lists = [...CMC.KNOWN_CATALOG_IDS, 'claude-fable-6'], counts = { 'claude-opus-5-6': 2, 'claude-haiku-5-6': 1, 'claude-fable-5-9': 2, 'claude-quartz-7': 2 };
    const take = (M, c = counts) => M.newerIds(c, lists).map((r) => r.id).join();
    const mO = mutantCopies('notext-named', ROOT), cut = (from, to, tag) => mO.load('src/claude-model-catalog.js', anchored(CS, from, to, tag), tag);
    ok(take(CMC) === 'claude-opus-5-6', 'the rule alone, on counts', take(CMC));
    red(take(cut('!(ids >= NAMED_MIN) || ', '', 'one-is-enough')) === 'claude-haiku-5-6,claude-opus-5-6', 'an id that stands once taken: a glued or a stray string becomes a model');
    red(take(cut(" || !(v.n > t.n || (v.n === t.n && v.m > t.m))) continue;", ') continue;', 'any-number')) === 'claude-fable-5-9,claude-opus-5-6', 'any number taken: a retired model comes back as a new one');
    red(take(cut("const v = numberOf(id), t = v ? top.get(v.family) : null;", "const v = numberOf(id), t = v ? top.get(v.family) || { n: 0, m: 0 } : null;", 'any-family')) === 'claude-opus-5-6,claude-quartz-7', 'any family taken: a word that merely looks like an id is offered');
    red(cut('(?!\\d)(?!-\\d)/;', '/;', 'any-tail').idAt('claude-opus-5-9001') === 'claude-opus-5-90', 'the tail not looked at: an id glued to a number reads as another model');
    const noName = mutantCopies('notext-noname', ROOT).load('src/server/cli-model-catalog.js', anchored(SS, '  return rows.filter((r) => names.has(r.label));', '  return rows;', 'name-not-asked'), 'name-not-asked');
    const rn = await noName.readBinary(bin, { version: N2.version, lists });
    red(rn.named.map((r) => r.id).join() === 'claude-mythos-5-9,claude-opus-5-6,claude-sonnet-5-6', 'the name not asked for: an id with no name in the file is offered', JSON.stringify(rn.named));
    // an id ACROSS the 8 MiB chunk edge is counted, once
    const edge = path.join(dir, `claude-notext-${++nCli}`), body = fs.readFileSync(writeNoText(edge, { ...N2, words: ['claude-opus-5-6', 'Opus 5.6'] }));
    const CH = 8 << 20, big = Buffer.alloc(CH + 4096, 46); body.copy(big, 0); big.write('claude-opus-5-6', CH - 7, 'latin1'); fs.writeFileSync(edge, big);
    const at = async (M) => (await M.readBinary(edge, { version: N2.version, lists })).named.map((r) => `${r.id} ${r.ids}`).join();
    const noCarry = mutantCopies('notext-nocarry', ROOT).load('src/server/cli-model-catalog.js', anchored(SS, 'upTo = pos + bytesRead >= size ? view.length : view.length - CMC.ID_LOOK;', 'upTo = view.length;', 'no-carry'), 'no-carry');
    const across = await at(CAT), lost = await at(noCarry);
    ok(across === 'claude-opus-5-6 2', 'an id across the chunk edge is counted, once', across);
    red(lost === '', 'no bytes carried over: the id across the edge is not seen, the model not offered', lost);
    // round 422: THE NAMES' PASS DOES NOT END (its reads stall, or fail) — the kind stands, the names are said absent, nothing is tried again for a verdict
    const held = (second) => async (f) => { const h = await fs.promises.open(f); let n = 0; return { stat: () => h.stat(), read: (...a) => (++n === 1 ? h.read(...a) : second()), close: () => h.close() }; };
    const BOUND = 987654, fails = held(() => Promise.reject(Object.assign(new Error('x'), { code: 'EIO' })));
    const read = (X, open) => X.readBinary(bin, { version: N2.version, lists, timeoutMs: BOUND, open });
    // the bound runs out AT the names' first read, by construction (its own timer held here and fired there) — no wait, nothing a loaded machine can cut elsewhere
    const cutAt = async (X) => {
      const real = globalThis.setTimeout; let fire = null;
      globalThis.setTimeout = (fn, ms, ...a) => (ms === BOUND ? ((fire = fn), real(() => { }, 0)) : real(fn, ms, ...a));
      let shut = null; const over = new Promise((r) => { shut = r; }), open = held(() => { fire(); return new Promise((res) => setImmediate(() => res({ bytesRead: 0 }))); });   // …and that read is home before the next one is asked (one read out a file)
      try { return await read(X, async (f) => { const h = await open(f); return { ...h, close: () => h.close().finally(() => setImmediate(shut)) }; }); } finally { globalThis.setTimeout = real; await over; }
    };
    const said1 = (x) => [x.reason && x.reason.code, x.retry === true, x.level, x.named, x.cli, x.evidence.namesCut || null];
    const cutT = await cutAt(CAT), cutE = await read(CAT, fails), whole = await read(CAT, null);
    ok(JSON.stringify([said1(cutT), said1(cutE)]) === JSON.stringify([['no-source-text', false, null, null, N2.version, 'timeout'], ['no-source-text', false, null, null, N2.version, 'EIO']]) && whole.evidence.namesCut === undefined && whole.named.length === 2, 'the names\' pass cut short: still «no source text», kept, the names absent and why (the bound, the read\'s own code); read whole, no such word', JSON.stringify([said1(cutT), said1(cutE), said1(whole)]));
    const KS = "  const kindStands = () => !!entry.reason && entry.reason.code === NO_TEXT;\n";
    const lostKind = mutantCopies('notext-kind-lost', ROOT).load('src/server/cli-model-catalog.js', anchored(SS, KS, '  const kindStands = () => false;\n', 'kind-lost'), 'kind-lost');
    const lostT = await cutAt(lostKind);
    red(lostT.reason.code === 'timeout' && lostT.retry === true, 'the kind not held: the whole answer is «timeout», read again at every tick, and the menu says nothing of the build', JSON.stringify(said1(lostT)));
    // the redraw's signature names the program too: the same model named by a newer build is worded anew
    const WS = await import(pathToFileURL(path.join(ROOT, 'src/lib/cli-models-words.js')).href), menuOf1 = (cli) => ({ open: true, models: [{ id: 'claude-opus-5-6', label: 'Opus 5.6', named: { by: 'Claude Code', cli } }] });
    ok(WS.rowsSig(menuOf1('2.1.955')) !== WS.rowsSig(menuOf1('2.1.957')) && WS.rowsSig({ open: true, models: [{ id: 'a', label: 'A' }] }) === '[true,false,[["a","A"]]]', 'a menu is drawn again when another build names the model (its words say which); a listed row is signed as before', WS.rowsSig(menuOf1('2.1.957')));
    // the automation keys' model picker says whose word it is
    const VA = fs.readFileSync(path.join(ROOT, 'src/lib/vault-automation.js'), 'utf8');
    ok(gateOf(/p\.node\.title = r\.named \? modelLabelWords\(\{ id: r\.value, label: r\.label, named: r\.named \}, t\) : t\(r\.label\);/.test(VA)) && gateOf(/backends: \[r\.backend\], \.\.\.\(r\.named \? \{ named: r\.named \} : \{\}\)/.test(VA)), 'a key\'s model limits word such a row as the menus do (test-conversation-ops ⑧ holds the choices themselves)');
    // a build read since that LISTS it: the list's own row, never «named by»
    const L2 = structuredClone(NEW); L2.models.push({ ...structuredClone(L2.models.find((m) => m.id === 'claude-opus-5-5')), id: 'claude-opus-5-6', display_name: 'Opus 5.6', provider_ids: { first_party: 'claude-opus-5-6' } }); L2.latest_per_family.opus = 'claude-opus-5-6';
    CAT._reset(); CAT.boot({ dataDir: path.join(dir, 'data'), event: ev, log: () => { } });
    await note(fakeCli({ version: '2.1.956', builtAt: '2026-12-23T00:00:00Z', catalog: L2 }), '2.1.956'); await note(bin, N2.version);
    ok(row('claude-opus-5-6').named === undefined && row('claude-opus-5-6').context === 1000000 && gateOf(row('claude-sonnet-5-6').named), 'a list read since states Opus 5.6: its own row, the window with it; Sonnet 5.6 stays named', JSON.stringify([row('claude-opus-5-6'), row('claude-sonnet-5-6')]));
    await note(cli900, '2.1.900');
    ok(!row('claude-sonnet-5-6') && !row('claude-opus-5-6'), 'back on a build that states its list: that list alone', ids().join());
  }

  console.log('§P what the PROGRAM answers of its models (主开发 r15178, step three): the rows alone, each field by a strict pattern; the rest of its reply stops here');
  {
    const WHO = ['made-up', 'example.com'].join('\u0040'), ORG = 'A made-up organization', long = 'x'.repeat(241);
    // the vendor's published form of the reply, with an account block and other keys around the list
    const reply = { commands: [{ name: 'review' }], output_style: 'default', account: { email: WHO, organization: ORG, subscriptionType: 'max' }, 'a key with spaces': 1, models: [
      { value: 'default', displayName: 'Default (recommended)', description: 'Opus 5.6 with 1M context · Most capable', supportsEffort: true, supportedEffortLevels: ['max', 'low', 'turbo', WHO], owner: WHO },
      { value: 'sonnet[1m]', displayName: 'Sonnet\n(1M context)', description: long }, { value: 'claude-opus-5-6', displayName: ORG.repeat(3), description: 7 },
      // no model word, a flag, a built-in name, a second «default», no row at all
      { value: 'a model' }, { value: '--dangerously' }, { value: 'constructor' }, { value: 'default', displayName: 'Again' }, null, 'opus', { value: ['haiku'] }] };
    const want = { ok: true, models: [{ value: 'default', name: 'Default (recommended)', about: 'Opus 5.6 with 1M context · Most capable', efforts: ['low', 'max'] }, { value: 'sonnet[1m]' }, { value: 'claude-opus-5-6' }],
      refused: 7, left: ['account', 'commands', 'output_style'], rowLeft: ['owner', 'supportsEffort'] };
    const got = CMC.answeredModels(reply), said = JSON.stringify(got);
    ok(said === JSON.stringify(want), 'three rows kept, seven refused by number; a name over two lines, a text too long and an unknown effort word left out of their rows', said);
    ok(![WHO, ORG, 'review', 'a key with spaces'].some((x) => said.includes(x)), 'nothing of the account, and no value of any other key: only the names of what was left', said);
    const many = CMC.answeredModels({ models: Array.from({ length: CMC.ANSWERED_MAX + 5 }, (_, i) => ({ value: `m${i}` })) });
    ok(many.models.length === CMC.ANSWERED_MAX && many.refused === 5, `at most ${CMC.ANSWERED_MAX} rows, the others counted`, JSON.stringify([many.models.length, many.refused]));
    ok(JSON.stringify([null, 'x', [], { account: { email: WHO } }, { models: {} }, { models: [null] }].map((r) => CMC.answeredModels(r))) === JSON.stringify([{ ok: false, why: 'no-reply', left: [] }, { ok: false, why: 'no-reply', left: [] }, { ok: false, why: 'no-reply', left: [] },
      { ok: false, why: 'no-models', left: ['account'] }, { ok: false, why: 'no-models', left: [] }, { ok: false, why: 'no-valid-model', left: [] }]), 'no reply, no list, no valid row: «no list», with its reason');
    const PS = fs.readFileSync(path.join(ROOT, 'src/claude-model-catalog.js'), 'utf8'), mP = mutantCopies('answered-models', ROOT), as = (from, to, tag) => mP.load('src/claude-model-catalog.js', anchored(PS, from, to, tag), tag).answeredModels(reply);
    red(JSON.stringify(as('  return models.length ? { ok: true, models, refused,', '  return models.length ? { ...reply, ok: true, models, refused,', 'answer-handed-on')).includes(WHO), 'the reply handed on whole: the account goes with it');
    red(as(' && ANSWERED_VALUE.test(m.value) && ', ' && ', 'any-value').models.some((m) => m.value === '--dangerously'), 'any text taken for a model: a flag stands in the list');
    red(as(" && !/[\\p{C}\\p{Zl}\\p{Zp}]/u.test(x)", '', 'any-words').models[1].name === 'Sonnet\n(1M context)', 'the words not looked at: a name over two lines is kept');
    // THE FORM AS IT WAS ANSWERED (主开发 r15369): the recorded rows and field names of 2.1.354; the ids below are made up (the record keeps none)
    const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/claude-models-answer-2.1.354.json'), 'utf8'));
    const real = { ...Object.fromEntries(F.left.map((k) => [k, WHO])), models: F.models.map((m) => ({ ...m, ...Object.fromEntries(F.rowLeft.map((k) => [k, true])), resolvedModel: `claude-made-up-${m.value}` })) };
    const rows = F.models.map((m) => ({ value: m.value, id: `claude-made-up-${m.value}`, name: m.displayName, about: m.description, efforts: m.supportedEffortLevels })), others = F.rowLeft.filter((k) => k !== 'resolvedModel');
    const g = CMC.answeredModels(real), gs = JSON.stringify(g);
    ok(F.models.map((m) => m.value).join() === 'default,opus,fable,sonnet,haiku' && gs === JSON.stringify({ ok: true, models: rows, refused: 0, left: F.left, rowLeft: others }) && !gs.includes(WHO), 'the reply 2.1.354 gave: its five rows are read whole, each alias with the model it means; of the other fields the names', gs);
    ok(JSON.stringify(CMC.answeredRows(rows)) === JSON.stringify(rows) && CMC.answeredRows([{ ...rows[0], id: 'not-an-id' }]) === null && CMC.answeredRows([{ ...rows[0], id: 7 }]) === null, 'kept rows are judged again with their id: one that is no Claude id is no row');
    // a provider's own resource name (it can hold an account's number) is no id: the row stays, the field is named among the left ones
    const odd = `arn:made-up:${ORG}`, ro = { models: [{ ...real.models[1], resolvedModel: odd }] }, o = CMC.answeredModels(ro);
    ok(o.models.length === 1 && !('id' in o.models[0]) && o.rowLeft.includes('resolvedModel') && !JSON.stringify(o).includes(odd), 'a resolved name that is no Claude id is not kept: the row stays without it, its field named', JSON.stringify(o));
    const mod = (from, to, tag) => mP.load('src/claude-model-catalog.js', anchored(PS, from, to, tag), tag);
    red(JSON.stringify(mod(' && ANSWERED_ID.test(m.resolvedModel) ? m.resolvedModel', ' ? m.resolvedModel', 'any-id').answeredModels(ro)).includes(odd), 'any text taken for an id: the resource name is kept');
    red(mod('    if (m.id !== undefined && !(typeof m.id === \'string\' && ANSWERED_ID.test(m.id))) return null;\n', '', 'kept-any-id').answeredRows([{ ...rows[0], id: 'not-an-id' }]) !== null, 'the kept id not judged again: any text stands as one');
    const wide = { ...Object.fromEntries(Array.from({ length: CMC.LEFT_MAX + 6 }, (_, i) => [`k${String(i).padStart(3, '0')}`, 1])), models: real.models };
    ok(CMC.LEFT_MAX > F.left.length && CMC.answeredModels(wide).left.length === CMC.LEFT_MAX, `at most ${CMC.LEFT_MAX} names are told, and the measured reply's stay under it`);
    red(as(' && !seen.has(m.value)', '', 'twice').models.filter((m) => m.value === 'default').length === 2, 'a value taken twice: two rows for one pick');
  }

  console.log('§Q THE DIVIDING LINE (主开发 r15579, r15580): what the program in use stated of its models stands above, VibeSpace\'s own list as it was below — nothing a person can pick leaves');
  {
    const SRC = fs.readFileSync(path.join(ROOT, 'src/server/cli-model-catalog.js'), 'utf8'), PURE = fs.readFileSync(path.join(ROOT, 'src/claude-model-catalog.js'), 'utf8');
    const mQ = mutantCopies('stated-models', ROOT), store = (from, to, tag) => mQ.load('src/server/cli-model-catalog.js', anchored(SRC, from, to, tag), tag), pure = (from, to, tag) => mQ.load('src/claude-model-catalog.js', anchored(PURE, from, to, tag), tag);
    // the recorded rows of 2.1.354 (what each alias means is made up: the record keeps no id), and one word no list has
    const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/claude-models-answer-2.1.354.json'), 'utf8')), MEANS = { default: 'claude-opus-5-6', opus: 'claude-opus-5-6', fable: 'claude-fable-5-2', sonnet: 'claude-sonnet-5-6', haiku: 'claude-haiku-5-5' };
    const SAID = [...F.models.map((m) => ({ value: m.value, id: MEANS[m.value], name: m.displayName, about: m.description, efforts: m.supportedEffortLevels })), { value: 'quartz', name: 'Quartz', about: 'a made-up row no list has' }];
    const built = (version) => writeNoText(path.join(dir, `claude-notext-${++nCli}`), { version, builtAt: '2026-12-21T03:19:29Z' });
    const now0 = built('2.1.954'), next0 = built('2.1.958'), back0 = built('2.1.953'), AT = 1766400000000;
    const fileOf = (f) => { const s = fs.statSync(f); return `${s.dev}:${s.ino}:${s.size}:${Math.round(s.mtimeMs)}:${Math.round(s.ctimeMs)}`; };   // the self check's identity: the ctime beside the stat's four
    const mine = { cli: '2.1.954', file: fileOf(now0), at: AT, rows: SAID }, rowsOf = (view, C = CMC) => C.menuRows(view, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS), idsOf = (rows) => rows.map((r) => r.id);
    // one hub's life: a build that states its list → the build with no source text → its answer → an update → an older build → back → a readable one
    const life = async (X, name) => {
      let view = null, told = 0; const off = X.onView((v) => { view = v; told++; });
      const use = (file, version) => X.noteBinary({ cmd: file, version, dataDir: path.join(dir, name), which: (c) => c, event: () => { }, log: () => { } }), shot = () => ({ view, rows: rowsOf(view), line: X.keptLists.claude(), judge: X.view(), told: X.keptReports() });
      try {
        X._reset(); await use(cli900, '2.1.900'); await use(now0, '2.1.954');
        const today = shot(); told = 0;
        const junk = X.noteAnswers([null, {}, { ...mine, rows: [{ value: '--no' }] }, { ...mine, cli: null }]), first = X.noteAnswers([mine]), again = X.noteAnswers([structuredClone(mine)]), o = { today, junk, first, again, told, now: shot() };
        await use(next0, '2.1.958'); o.next = shot();
        await use(back0, '2.1.953'); o.back = shot();
        await use(now0, '2.1.954'); o.home = shot();
        await use(cli900, '2.1.900'); o.read = shot();
        return o;
      } finally { off(); }
    };
    const L = await life(CAT, 'data-q'), today = L.today.rows, now = L.now.rows, at = (rows, id) => rows.find((r) => r.id === id), above = ['opus', 'fable', 'sonnet', 'haiku', 'quartz'];
    // (1) nothing leaves, nothing moves: the program's words are MARKS on the list's own rows; a word no list has stands last (the line is drawn by a menu: (8))
    ok(idsOf(today).length > 15 && idsOf(now).join() === [...idsOf(today), 'quartz'].join() && now.filter((r) => r.stated).sort((a, b) => a.stated.n - b.stated.n).map((r) => r.id).join() === above.join(), 'the list as it stood, in its order, each of the program\'s rows marked with its place in the answer; the one word no list has last', idsOf(now).join());
    ok(now.filter((r) => !r.stated).every((r) => JSON.stringify(r) === JSON.stringify(at(today, r.id))), 'every other row byte for byte as it was', idsOf(today).join());
    const lost = pure('return [...out, ...[...marks].map(', 'return [...out.filter((r) => r.stated), ...[...marks].map(', 'the-reply-alone').menuRows(L.now.view, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS);
    red(idsOf(today).some((i) => !idsOf(lost).includes(i)) && !idsOf(lost).includes('claude-fable-6'), 'the menu made of the program\'s rows alone: the pinned ids and the 1M rows leave', idsOf(lost).join());
    const twice = pure('    marks.delete(r.id);\n', '', 'twice').menuRows(L.now.view, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS);
    red(idsOf(twice).filter((i) => i === 'opus').length === 2, 'a row that stands in both drawn twice', idsOf(twice).join());
    // (2) AN ALIAS STAYS AN ALIAS (the owner's ruling): the word is what a pick saves, the id it means a fact beside it
    ok(at(now, 'opus').resolves === 'claude-opus-5-6' && at(now, 'opus').context === null && JSON.stringify(at(now, 'opus').stated) === JSON.stringify({ by: 'Claude Code', cli: '2.1.954', listed: '2.1.900', n: 0, name: 'Opus', about: 'Opus 5.6 · For complex work and everyday tasks' }) && !('resolves' in at(now, 'quartz')) && at(now, 'quartz').unlisted === true, 'each row: the word itself, the program\'s own words, whose they are, and — where it said so — the id the word means', JSON.stringify([at(now, 'opus'), at(now, 'quartz')]));
    const asId = pure('...(r.id ? { resolves: r.id } : {}),', '...(r.id ? { id: r.id } : {}),', 'the-id-in-its-place').menuRows(L.now.view, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS);
    red(!idsOf(asId).includes('opus'), 'the id put in the alias\'s place: a pick of «opus» would save claude-opus-5-6', idsOf(asId).join());
    const dflt = pure("(a && Array.isArray(a.rows) ? a.rows : []).filter((r) => r.value !== 'default');", '(a && Array.isArray(a.rows) ? a.rows : []);', 'default-row').menuRows(L.now.view, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS);
    ok(!idsOf(now).includes('default') && JSON.stringify(now[0]) === JSON.stringify(today[0]), 'the reply\'s «default» gets no row: the first row still means «no model named»');
    red(idsOf(dflt).includes('default'), 'its value taken for a model: «default» would be saved as one');
    // (3) the menus are told when what they show changed, and only then; what is no answer is nothing
    ok(L.junk === false && L.first === true && L.again === false && L.told === 1, 'an answer is told to the menus once; the same one again, or one with no valid row, is told to nobody', JSON.stringify([L.junk, L.first, L.again, L.told]));
    // (4) NO JUDGE READS IT
    const LM = MP.withListed(sub([]), now), LT = MP.withListed(sub([]), today), typed = [...idsOf(today), ...idsOf(today).filter((i) => i && !i.endsWith('[1m]')).map((i) => `${i}[1m]`), 'my-own-model'], picked = (p) => typed.map((m) => MP.resolvePick(p, m).model).join();
    ok([L.now, L.home].every((x) => x.judge === null) && picked(LM) === picked(LT), "the list the lock's 1M verdict reads stays «none», and every pick or typed word goes out as it did before the answer", picked(LM));
    const MPS = fs.readFileSync(path.join(ROOT, 'src/model-providers.js'), 'utf8'), listedToo = mQ.load('src/model-providers.js', anchored(MPS, 'const inNoList = (m) => !!(m && (m.named || m.unlisted));', 'const inNoList = (m) => !!(m && m.named);', 'stated-is-listed'), 'stated-is-listed');
    const q1m = (X) => X.resolvePick(X.withListed(sub([]), now), 'quartz[1m]').model;
    ok(q1m(MP) === 'quartz[1m]', 'a word only the program stated is no row of the provider\'s list: typed with its window word it goes out whole', q1m(MP));
    red(q1m(listedToo) === 'quartz', 'taken for a listed one: the typed window word is lost', q1m(listedToo));
    // …and a word the menu OFFERS beside the list goes out whole when a listed row spells the same model (where no build ever stated a list: the shipped rows hold «haiku» and no 1M form of it)
    const shipped = (rows) => CMC.menuRows({ models: [], aliases: {}, latestPerFamily: {}, kept: true, stated: { cli: '2.1.954', listed: null, rows } }, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS), wide = shipped([...SAID, { value: 'haiku[1m]', name: 'Haiku (1M context)' }]);
    const press = (X, m = 'haiku[1m]') => X.resolvePick(X.withListed(sub([]), wide), m).model, bare = mQ.load('src/model-providers.js', anchored(MPS, "  if (open && Array.isArray(p.offered) && p.offered.includes(want)) return want;   // offered, in no list: as it stands\n", '', 'offered-not-asked'), 'offered-not-asked');
    ok(gateOf(at(SEED, 'haiku')) && !at(SEED, 'haiku[1m]') && at(wide, 'haiku[1m]').unlisted === true && press(MP) === 'haiku[1m]' && press(MP, 'haiku') === 'haiku' && MP.withListed(sub([]), wide).offered.join() === 'quartz,haiku[1m]' && !('offered' in LT), 'a press on a stated «haiku[1m]», which no list has, sends just that; the bare word stays the bare word', press(MP));
    red(press(bare) === 'haiku', 'what the menu offers not asked: the press sends the listed «haiku», another window', press(bare));
    // (5) AN UPDATE: until the new build has answered, nothing it did not say is said of it — and still nothing leaves
    ok(L.next.rows.every((r) => !r.stated && !r.resolves) && idsOf(now).every((i) => idsOf(L.next.rows).includes(i)) && JSON.stringify(at(L.next.rows, 'opus')) === JSON.stringify(at(today, 'opus')) && JSON.stringify(at(L.next.rows, 'quartz')) === JSON.stringify({ id: 'quartz', label: 'quartz', context: null, named: { by: 'Claude Code', cli: '2.1.954', asked: true } }) && L.next.line.source === 'kept' && L.next.line.installed === '2.1.958',
      'an update: the last list that could be read stands, a word only the last program stated stays with that program\'s version, and the line says the new build\'s list cannot be read', JSON.stringify([at(L.next.rows, 'quartz'), L.next.line]));
    const anyFile = await life(store("const sameFile = (file, stat) => typeof file === 'string' && !!stat && (file === stat || file.startsWith(stat + ':'));", 'const sameFile = () => true;', 'any-file'), 'data-q-file');
    red(gateOf(at(anyFile.next.rows, 'opus').stated) && at(anyFile.next.rows, 'opus').stated.cli === '2.1.958', 'the file not compared: the last build\'s words are said to be the new one\'s', JSON.stringify(at(anyFile.next.rows, 'opus')));
    // a full id only an earlier program stated, which the kept list builds itself: the list's own row stands, with what that list said of it
    const shade = (C) => C.menuRows({ ...L.next.view, named: [{ id: 'claude-fable-6[1m]', label: 'claude-fable-6[1m]', by: '2.1.954' }, ...L.next.view.named] }, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS), shaded = shade(pure('named.filter((r) => !seen.has(r.id))', 'named', 'named-first'));
    ok(gateOf(at(L.next.rows, 'claude-fable-6[1m]')) && at(L.next.rows, 'claude-fable-6[1m]').context === 1000000 && JSON.stringify(shade(CMC)) === JSON.stringify(L.next.rows), 'a word an earlier program stated never stands in for a row the kept list has: its name and window stay', JSON.stringify(at(shade(CMC), 'claude-fable-6[1m]')));
    red(gateOf(at(shaded, 'claude-fable-6[1m]').named) && shaded.filter((r) => r.id === 'claude-fable-6[1m]').length === 2, 'the list\'s own rows not looked at: the id stands twice, the first with no window', JSON.stringify(shaded.filter((r) => r.id === 'claude-fable-6[1m]')));
    const drops = await life(store('const more = [...named, ...earlierWords(l, cur).filter((r) => !nowSaid.has(r.id))];', 'const more = named;', 'update-drops'), 'data-q-drop');
    red(!idsOf(drops.next.rows).includes('quartz'), 'nothing kept of it over the update: a model that could be picked yesterday is gone', idsOf(drops.next.rows).join());
    ok(!idsOf(L.back.rows).includes('quartz') && L.back.rows.every((r) => !r.stated) && L.back.line.source === 'kept', 'back on an OLDER build: nothing of the newer one\'s answer is said there', idsOf(L.back.rows).join());
    const newer = await life(store('.filter((x) => v(x.cli, cur.cli) <= 0)', '', 'any-order'), 'data-q-order');
    red(idsOf(newer.back.rows).includes('quartz'), 'the order not asked: the older build is offered a word the newer one brought');
    ok(JSON.stringify(L.home.rows) === JSON.stringify(now) && L.home.line.source === 'kept' && L.home.line.answered === AT && !('answered' in L.next.line) && L.read.rows.every((r) => !r.stated && !r.named) && L.read.line === null && JSON.stringify(L.read.told) === JSON.stringify({ claude: { source: 'listed', by: 'Claude Code' } }) && JSON.stringify(L.home.told) === JSON.stringify({ claude: L.home.line }), 'back on the answered build: its rows again, unasked; a build that states its own list: that list alone, no line');
    // (6) ANOTHER MACHINE: VibeSpace's list as it was, and nothing of this machine's program
    const V = await import(pathToFileURL(path.join(ROOT, 'src/lib/value-words.js')).href), W = await import(pathToFileURL(path.join(ROOT, 'src/lib/cli-models-words.js')).href);
    const page = async (rel, from, to, tag) => import(pathToFileURL(mQ.write(rel, anchored(fs.readFileSync(path.join(ROOT, rel), 'utf8'), from, to, tag), tag, { esm: true })).href);   // a page module with one edit
    // where no build ever stated a list no row is marked as shipped, so the marks alone would let the program's own word through
    const never = shipped(SAID);
    const farRed = pure('const list = asListed(rows).filter((r) => !r.named);', 'const list = (Array.isArray(rows) ? rows : []).filter((r) => r && !r.named);', 'stated-goes-far').remoteRows(never);
    ok(JSON.stringify(CMC.remoteRows(now)) === JSON.stringify(CMC.remoteRows(today)) && JSON.stringify(CMC.asListed(now)) === JSON.stringify(today) && at(never, 'quartz').unlisted === true && idsOf(CMC.remoteRows(never)).join() === idsOf(CMC.remoteRows(SEED)).join(), 'its rows are the ones it had, in their order — on a hub that never read a list too', idsOf(CMC.remoteRows(never)).join());
    red(idsOf(farRed).includes('quartz'), 'the answer not taken out first: the other machine is offered a word only this one\'s program said', idsOf(farRed).join());
    ok(JSON.stringify(idsOf(V.rowsElsewhere(now))) === JSON.stringify(idsOf(today)) && V.rowsElsewhere(now).every((r) => !r.stated && !r.resolves) && !!at(L.next.rows, 'quartz').named && JSON.stringify(idsOf(V.rowsElsewhere(L.next.rows))) === JSON.stringify(idsOf(L.next.rows).filter((i) => i !== 'quartz')) && ['opus', 'fable'].every((i) => at(V.rowsElsewhere(now), i).label === i) && gateOf(L.read.rows.some((r) => r.resolves && r.label !== r.id && r.context)) && L.read.rows.filter((r) => r.resolves).every((r) => JSON.stringify(at(V.rowsElsewhere(L.read.rows), r.id)) === JSON.stringify((({ resolves, ...m }) => ({ ...m, label: m.id, context: null }))(r))), 'a surface that holds this machine\'s whole list, for another machine: every row it had, without what this one\'s program stated — a word it alone stated is offered there neither while its answer stands nor after an update — and an alias by its name alone', idsOf(V.rowsElsewhere(L.next.rows)).join());
    // (7) a listing by key beside it
    const KEYED = [{ id: 'claude-fable-6', label: 'Fable 6 (1M)' }, { id: 'opus', label: 'x' }, { id: 'claude-made-up-9', label: 'Made Up 9 (200k)' }], keyed = CMC.withKeyRows(now, KEYED);
    ok(JSON.stringify(keyed) === JSON.stringify([...now.filter((r) => r.id !== 'claude-fable-6'), KEYED[0], KEYED[2]]) && gateOf(/AVAILABLE_MODELS\.claude = CMC\.withKeyRows\(base, models\);/.test(fs.readFileSync(path.join(ROOT, 'src/server/cli-env.js'), 'utf8'))), 'what a listing by key adds stands below the line, its own row for an id both have; a stated row keeps the program\'s words, once', idsOf(keyed).join());
    // …and a row from elsewhere waits behind one no list has, over every change of the view
    const Q2 = { id: 'quartz', label: 'Quartz (200k)' }, had = [...today, Q2, { id: 'served-1', label: 'Served 1' }], was = new Set(idsOf(today)), joins = (C) => { const a = C.rejoined(now, { prev: had, was, behind: [] }), b = C.rejoined(L.back.rows, { prev: a.rows, was: new Set(idsOf(now)), behind: a.behind }); return { a, b }; };
    const J = joins(CMC), Jred = joins(pure(', ...behind, ...told];', '];', 'none-waits'));
    ok(J.a.rows.filter((r) => r.id === 'quartz').length === 1 && !!at(J.a.rows, 'quartz').stated && !!at(J.a.rows, 'served-1') && JSON.stringify(at(J.b.rows, 'quartz')) === JSON.stringify(Q2) && !!at(J.b.rows, 'served-1') && J.b.behind.length === 0 && gateOf([/now = CMC\.rejoined\(base, \{ prev: AVAILABLE_MODELS\.claude, was: claudeBaseIds, behind: claudeBehind \}\);\n\s*claudeBehind = now\.behind;/, /claudeBehind = CMC\.behindOf\(base, models\);\n\s*AVAILABLE_MODELS\.claude = CMC\.withKeyRows\(base, models\);/].every((x) => x.test(fs.readFileSync(path.join(ROOT, 'src/server/cli-env.js'), 'utf8')))), 'a row from elsewhere whose word the program states too waits behind it, and stands again on a build that does not: no change of build takes it away', JSON.stringify([at(J.a.rows, 'quartz'), at(J.b.rows, 'quartz')]));
    red(!at(Jred.b.rows, 'quartz'), 'nothing waits: the row a listing brought is gone after the next change of build', idsOf(Jred.b.rows).join());
    // …whatever row it is: a model a build only NAMES stands the same before and after that change, and a listed id waits too
    const named9 = L.next.rows, byKey = (C) => C.withKeyRows(named9, [Q2]), gives = pure('k.stated || inNoList(k) || ', 'k.stated || ', 'named-gives-way');
    const kept9 = named9.map((r) => (r.id === 'quartz' ? { ...r, also: { label: Q2.label } } : r));   // the rows as they were; that one remembers that the listing has it too (another machine: below)
    ok(!!at(named9, 'quartz').named && JSON.stringify(byKey(CMC)) === JSON.stringify(kept9) && JSON.stringify(CMC.rejoined(named9, { prev: byKey(CMC), was: new Set(idsOf(named9)), behind: CMC.behindOf(named9, [Q2]) }).rows) === JSON.stringify(kept9), 'a listing by key that has a model a build only names: that row stands, once, with whose word it is — the same after the listing and after the next change of view', JSON.stringify(at(byKey(CMC), 'quartz')));
    red(!at(byKey(gives), 'quartz').named, 'the key\'s row in its place: the menu says otherwise until the next change of view, and a typed window word is lost to a listed row', JSON.stringify(at(byKey(gives), 'quartz')));
    const short = today.filter((r) => r.id !== 'claude-fable-6'), over = (C) => at(C.rejoined(short, { prev: C.withKeyRows(today, KEYED), was, behind: C.behindOf(today, KEYED) }).rows, 'claude-fable-6');
    ok(gateOf(at(today, 'claude-fable-6')) && JSON.stringify(over(CMC)) === JSON.stringify(KEYED[0]), 'a model the key lists and the build\'s own list has too stays when the next build\'s list lacks it', JSON.stringify(over(CMC)));
    red(over(pure('from.filter((r) => base.some((b) => b.id === r.id));', 'from.filter((r) => base.some((b) => b.id === r.id && inNoList(b)));', 'only-unlisted-wait')) === undefined, 'only what no list has made to wait: the model is gone until the next listing by key', idsOf(short).length);
    // …AND ON ANOTHER MACHINE (主开发 r15971): what a listing by key has is offered there, whoever names or states it here too — on a new hub and beside a kept list,
    // before an answer, after it and after an update; by the listing itself and by the next change of view
    const KEY7 = [{ id: 'claude-opus-5-6', label: 'Opus 5.6 (1M)' }, Q2, { id: 'claude-fable-6', label: 'Fable 6 (1M)' }, { id: 'claude-made-up-9', label: 'Made Up 9 (200k)' }], n7 = { id: 'claude-opus-5-6', label: 'Opus 5.6', by: '2.1.954' };
    const HUBS7 = Object.fromEntries(Object.entries({
      'a new hub': { models: [], aliases: {}, latestPerFamily: {}, kept: true, named: [n7], stated: { cli: '2.1.954', listed: null, rows: SAID } },
      'a kept list': { ...L.today.view, named: [n7] }, 'answered': { ...L.now.view, named: [n7] }, 'updated': { ...L.next.view, named: [...L.next.view.named, n7] },
    }).map(([k, view]) => [k, CMC.menuRows(view, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS)]));
    const JOIN7 = [(C, b) => C.withKeyRows(b, KEY7), (C, b) => C.rejoined(b, { prev: KEY7 }).rows];
    // per join: every row that machine had still there, each once, then what the listing added
    const adds7 = (C, b, j) => { const had7 = C.remoteRows(b), has = C.remoteRows(j(C, b)); return [had7.every((x) => has.some((y) => JSON.stringify(y) === JSON.stringify(x))) && new Set(idsOf(has)).size === has.length ? 'stands' : 'LOST', ...has.filter((x) => !had7.some((y) => y.id === x.id)).map((x) => `${x.id}=${x.label}`).sort()].join(' | '); }, far7 = (C, b) => JOIN7.map((j) => adds7(C, b, j));
    const ALL7 = 'stands | claude-fable-6=Fable 6 (1M) | claude-made-up-9=Made Up 9 (200k) | claude-opus-5-6=Opus 5.6 (1M) | quartz=quartz', said7 = (C) => JSON.stringify(Object.entries(HUBS7).map(([k, b]) => [k, ...far7(C, b)]));
    ok(Object.values(HUBS7).every((b) => !!at(b, 'claude-opus-5-6').named && far7(CMC, b).every((x) => x === ALL7)), 'another machine is offered the four models a listing by key has, in the listing\'s words, and every row it had: also the one a file here names, the one only a program here stated, the one the kept list draws', said7(CMC));
    const miss7 = (C) => Object.values(HUBS7).map((b) => far7(C, b).map((x) => KEY7.map((k) => k.id).filter((i) => !x.includes(`${i}=`)).join('+')).join(' / '));
    const unread7 = pure('(r && r.also ? { id: r.id, label: r.also.label } : r)', 'r', 'also-unread'), asRead7 = pure(' || (kept && r.seed === undefined)', '', 'kept-as-a-read-list'), forgets7 = pure('(inNoList(r) || r.seed === false)', 'inNoList(r)', 'a-kept-row-forgets');
    red(miss7(unread7).every((x) => x.split(' / ').every((y) => y.includes('claude-opus-5-6'))), 'what the standing row remembers not read: the model the key lists is gone there because a file here names it', said7(unread7));
    red(miss7(asRead7)[0] === ' / ' && miss7(asRead7).slice(1).every((x) => x.split(' / ').every((y) => y.includes('claude-made-up-9'))), 'a kept list judged as one the build in use states: every row of the listing leaves that machine\'s menu', said7(asRead7));
    red(miss7(forgets7).slice(1).every((x) => x === ' / claude-fable-6'), 'a row the kept list alone draws does not remember it: gone there at the next change of view', said7(forgets7));
    ok(JOIN7.every((j) => JSON.stringify(CMC.remoteRows(j(CMC, L.read.rows))) === JSON.stringify(CMC.remoteRows(L.read.rows))), 'a build that states its own list: that machine\'s menu is the shipped rows, as it was', idsOf(CMC.remoteRows(L.read.rows)).join());
    // …a shipped model the listing has too among them: the key's own row stands here, and is a shipped one still
    const KEY8 = [...KEY7, { id: 'claude-opus-5', label: 'Claude Opus 5 (1M)' }], ids8 = (C) => idsOf(C.remoteRows(C.withKeyRows(L.read.rows, KEY8))).sort().join(), all8 = idsOf(CMC.remoteRows(L.read.rows)).sort();
    ok(all8.includes('claude-opus-5') && ids8(CMC) === all8.join() && at(CMC.withKeyRows(L.read.rows, KEY8), 'claude-opus-5').label === 'Claude Opus 5 (1M)', 'a shipped model that a listing by key has too stays in that machine\'s menu', ids8(CMC));
    red(ids8(pure('k && k.seed ? { seed: k.seed } : {}', '{}', 'shipped-forgotten')) === all8.filter((i) => i !== 'claude-opus-5').join(), 'the key\'s row not marked as shipped: listing a model takes it off that machine\'s menu');
    // …AND A MODEL THIS HUB SERVED (the usage folder's pass over the served models, its own text run here on a placed list; its clock runs it again and again)
    const UR7 = fs.readFileSync(path.join(ROOT, 'src/usage-routes.js'), 'utf8'), SERVED7 = [{ id: 'claude-opus-5-6', label: 'Opus 5 6' }, { id: 'claude-fable-6' }, { id: 'claude-served-2', label: 'Served 2' }, { id: 'claude-opus-5', label: 'Opus 5' }, { label: 'no id' }];
    const pass7 = (C, rows) => { const i = UR7.indexOf('\nfunction ingestPassiveModels(fn) {'), j = UR7.indexOf('\n}\n', i), A = { claude: rows }; new Function('usageWrite', 'path', 'USAGE_CACHE_DIR', 'usageFolder', 'AVAILABLE_MODELS', 'claudeCatalog', `${UR7.slice(i + 1, j + 2)}\nreturn ingestPassiveModels;`)({ readCacheJson: () => SERVED7 }, path, dir, { via: null }, A, C)('__models__.json'); return A.claude; };   // eslint-disable-line no-new-func — the function's own text
    const next7 = (C, b) => C.rejoined(b, { prev: pass7(C, b), was: new Set(idsOf(b)), behind: [] }).rows, SERVES7 = 'stands | claude-fable-6=claude-fable-6 | claude-opus-5-6=Opus 5.6 | claude-served-2=Served 2', of7 = (C, j) => Object.values(HUBS7).map((b) => adds7(C, b, j));
    ok(of7(CMC, pass7).every((x) => x === SERVES7) && of7(CMC, next7).every((x) => x === SERVES7) && Object.values(HUBS7).every((b) => ((one) => pass7(CMC, one) === one)(pass7(CMC, b)) && idsOf(pass7(CMC, b)).filter((i) => i === 'claude-opus-5-6').length === 1 && !!at(pass7(CMC, b), 'claude-opus-5-6').named), 'a model a conversation here was served by is offered there too, also when a file here names it or the kept list draws it — after the next change of view as well; here its row stands once, and a second pass leaves the very list that stood', JSON.stringify([of7(CMC, pass7), of7(CMC, next7)]));
    red(of7(pure('label === inWords(bareId(id)) ? nameOfId(id) : label', 'label', 'an-older-name-stays'), pass7).every((x) => x === SERVES7.replace('Opus 5.6', 'Opus 5 6')), 'what an earlier hub wrote for such a model is shown as it stands: «Opus 5 6»');
    red(Object.values(HUBS7).every((b) => { const one = pass7(CMC, b), again = pass7(pure('? [...told, ...more] : rows;', '? [...told, ...more] : [...rows];', 'a-new-list-each-pass'), one); return again !== one && JSON.stringify(again) === JSON.stringify(one); }), 'a new list at every pass, though nothing in it is new');
    ok(Object.values(HUBS7).every((b) => at(CMC.remoteRows(pass7(CMC, CMC.withKeyRows(b, KEY7))), 'claude-opus-5-6').label === 'Opus 5.6 (1M)'), 'served and listed by a key: the listing\'s words stay', JSON.stringify(at(pass7(CMC, CMC.withKeyRows(HUBS7.updated, KEY7)), 'claude-opus-5-6')));
    const lost7 = ['stands | claude-fable-6=claude-fable-6 | claude-served-2=Served 2', ...Array(3).fill('stands | claude-served-2=Served 2')].join('\n');
    red(of7(pure('told = withAlso(rows, served), more', 'told = rows, more', 'served-untold'), pass7).join('\n') === lost7, 'a served model with a row here passed over: gone from that machine\'s menu once a file here names it');
    red(of7(pure(', ...behind, ...told];', ', ...behind];', 'told-forgotten'), next7).join('\n') === lost7, 'what a row remembered not carried over a change of view: gone there until the next pass');
    // …the page's own rule for a surface that holds the whole list says the same
    const with7 = CMC.withKeyRows(HUBS7.updated, KEY7), page7 = (X, rows, o) => ['quartz', 'claude-opus-5-6'].map((i) => JSON.stringify(at(X.rowsElsewhere(rows, o), i)) || 'gone').join(' '), [its7, keyQ7, keyO7] = [at(HUBS7.updated, 'claude-opus-5-6'), Q2, KEY7[0]].map((r) => JSON.stringify(r));
    ok(page7(V, HUBS7.updated) === `gone ${its7}` && page7(V, with7) === `${keyQ7} ${its7}` && page7(V, HUBS7.updated, { named: false }) === 'gone gone' && page7(V, with7, { named: false }) === `${keyQ7} ${keyO7}` && V.rowsElsewhere(with7).every((r) => !('also' in r)), 'a page that holds this hub\'s whole list: a word only an answer here brought is that listing\'s row there, and none without a listing; what a file here names likewise in the New Session field', JSON.stringify([page7(V, with7), page7(V, with7, { named: false })]));
    // …and where the installed build states no list the New Session field stands on that same rule until the hub has answered: its first rows are the rows of the answer
    const first7 = (X) => Object.values(HUBS7).flatMap((b) => [b, CMC.withKeyRows(b, KEY7), pass7(CMC, b)]).map((rows) => idsOf(X.rowsElsewhere(rows, { named: false })).join() === idsOf(CMC.remoteRows(rows)).join());
    ok(first7(V).every(Boolean) && !!at(V.rowsElsewhere(HUBS7.updated), 'claude-fable-6') && gateOf(/getElementById\('input-host'\)\?\.value \? rowsElsewhere\(seed, \{ named: false \}\) : seed\b/.test(fs.readFileSync(path.join(ROOT, 'src/lib/app.js'), 'utf8'))), 'the field\'s first rows for another machine are the ones the answer brings; the surfaces that hold the whole list keep what the kept list alone has', JSON.stringify(first7(V)));
    red(first7(await page('src/lib/value-words.js', ' || (m.seed === false && !named)', '', 'kept-only-shown')).join() === [...Array(3).fill(true), ...Array(9).fill(false)].join(), 'a row the kept list alone draws not left out: the field offers it until the answer takes it back');
    red(page7(await page('src/lib/value-words.js', '(m.also ? { id: m.id, label: m.also.label } : null)', 'null', 'also-unread-here'), with7, { named: false }) === 'gone gone', 'the page not reading it: both are gone until the hub has answered');
    // (8) THE WORDS, one wording for every menu, in three languages
    const zh = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8');
    const dict = (src) => (k, p = {}) => { const m = src === null ? null : src.split('\n').find((l) => l.startsWith('  ' + JSON.stringify(k) + ': ')); const s = src === null ? k : m ? JSON.parse(m.slice(m.indexOf('": "') + 3).replace(/,$/, '')) : '(no words)'; return s.replace(/\{(\w+)\}/g, (_, x) => (p[x] !== undefined ? p[x] : `{${x}}`)); };
    const en = dict(null), LANGS = [zh, ja].map(dict), word = (id) => V.modelLabelWords(at(now, id), en), long = 'x'.repeat(130);
    ok(word('opus') === 'opus · Opus 5.6 · For complex work and everyday tasks · claude-opus-5-6' && word('quartz') === 'quartz · a made-up row no list has' && V.modelLabelWords({ id: 'sonnet[1m]', stated: { name: 'Sonnet (1M context)', about: long } }, en) === `sonnet[1m] · Sonnet (1M context) · ${'x'.repeat(99)}…`, 'a stated row: the word a pick saves, the program\'s words as they came (a name that repeats the word left out, a long text cut), the id it means', JSON.stringify([word('opus'), word('quartz')]));
    const G = V.menuGroups(now, en), noList = now.map((r) => (r.stated ? { ...r, stated: { ...r.stated, listed: null } } : r)), headOf = (rows, t) => V.menuGroups(rows, t)[1].head;
    ok(G.length === 2 && G[0].head === '' && idsOf(G[0].rows).join() === ['', ...above].join() && now.filter((r) => r.stated).map((r) => r.id).join() !== above.join() && G[1].head === 'VibeSpace’s list, from Claude Code 2.1.900 — not among the choices 2.1.954 reported' && LANGS.every((t) => headOf(now, t).includes('Claude Code 2.1.900') && headOf(now, t).includes('2.1.954') && headOf(now, t) !== G[1].head), 'the line is one heading: above it «Default» and the program\'s rows in ITS order (the list has another); below it VibeSpace\'s list, of which version, and that these are not among the choices this program reported', JSON.stringify([G[1].head, ...LANGS.map((t) => headOf(now, t))]));
    ok(headOf(noList, en) === 'VibeSpace’s list — not among the choices Claude Code 2.1.954 reported' && LANGS.every((t) => /VibeSpace .*Claude Code 2\.1\.954/.test(headOf(noList, t))), '…and where no build ever stated a list here, no version is claimed for it', JSON.stringify(LANGS.map((t) => headOf(noList, t))));
    const NB = (cli) => ({ id: `named-${cli}`, label: 'Named', context: null, named: { by: 'Claude Code', cli } }), GN = V.menuGroups([now[0], NB('2.1.954'), NB('2.1.900'), ...now.slice(1)], en);
    ok(idsOf(GN[0].rows).join() === ['', ...above, 'named-2.1.954'].join() && idsOf(GN[1].rows).includes('named-2.1.900') && !idsOf(GN[1].rows).includes('named-2.1.954'), 'a model this same build only names stands above too, after its answer: the heading says nothing untrue of it; one an earlier build named stands below', idsOf(GN[0].rows).join());
    const opts = V.modelOptions(now, en), old = V.modelOptions(today, en);
    const SHORT = 'VibeSpace’s list · Claude Code 2.1.900', shortOf = (rows, t) => V.modelOptions(rows, t).find((o) => o.group).group;
    ok(shortOf(now, en) === SHORT && shortOf(noList, en) === 'VibeSpace’s own list' && LANGS.every((t) => /VibeSpace .*Claude Code 2\.1\.900$/.test(shortOf(now, t)) && !shortOf(now, t).includes('2.1.954') && /^VibeSpace /.test(shortOf(noList, t)) && !/\d/.test(shortOf(noList, t)) && [now, noList].every((rows) => shortOf(rows, t).length < headOf(rows, t).length)), 'a list the browser draws itself has one line for its heading: whose list, of which version, and no more; the full sentence stays in the menu the page draws', JSON.stringify([en, ...LANGS].map((t) => [shortOf(now, t), shortOf(noList, t)])));
    ok(opts.every((o) => (o.group === SHORT) === (o.value !== '' && !above.includes(o.value))) && idsOf(now).sort().join() === opts.map((o) => o.value).sort().join() && old.every((o) => !('group' in o)) && V.menuGroups(today, en).length === 1, 'a select\'s options carry the heading below the line alone; with no answer there is no line at all');
    ok(W.rowsSig({ open: true, models: now }) !== W.rowsSig({ open: true, models: now.map((r) => (r.id === 'opus' ? { ...r, resolves: 'claude-opus-5-7' } : r)) }) && W.rowsSig({ open: true, models: today }) === JSON.stringify([true, false, today.map((r) => [r.id, r.label])]), 'an open menu is drawn again when a word means another model; with no answer it is signed as before');
    // (8b) NO LATER BUILD TAKES A WORD AWAY (the full round): 2.1.955 names two models beyond every list and states words of its own; 2.1.956 names none and answers with the plain aliases;
    // 2.1.957 has not answered. `lone` = a model the kept list knows and draws no row for
    const lone = L.today.view.models.map((m) => m.id).find((i) => !idsOf(today).includes(i)), naming = writeNoText(path.join(dir, `claude-notext-${++nCli}`), { version: '2.1.955', builtAt: '2026-12-21T03:19:29Z', words: ['claude-opus-5-6', 'claude-opus-5-6', 'Opus 5.6', 'claude-sonnet-5-6', 'claude-sonnet-5-6', 'Sonnet 5.6'] }), later = [built('2.1.956'), built('2.1.957')];
    const chain = async (X, name, C = CMC) => {
      let view = null; const off = X.onView((v) => { view = v; }), use = (file, version) => X.noteBinary({ cmd: file, version, dataDir: path.join(dir, name), which: (c) => c, event: () => { }, log: () => { } }), rows = () => rowsOf(view, C);
      const a55 = { cli: '2.1.955', file: fileOf(naming), at: AT, rows: [...SAID, { value: 'beryl' }, { value: lone }, { value: 'claude-opus-5-6', name: 'Opus 5.6' }] }, a56 = { cli: '2.1.956', file: fileOf(later[0]), at: AT + 1, rows: [...SAID.slice(0, 5), { value: 'beryl' }] };
      try {
        X._reset(); await use(cli900, '2.1.900'); await use(naming, '2.1.955'); X.noteAnswers([a55]); const o = { said: rows() };
        await use(later[0], '2.1.956'); o.next = rows(); X.noteAnswers([a55, a56]); o.told = rows();
        await use(later[1], '2.1.957'); o.last = rows(); return o;
      } finally { off(); }
    };
    const K = await chain(CAT, 'data-q-chain'), byOf = (rows, i) => (at(rows, i) && at(rows, i).named ? at(rows, i).named.cli : at(rows, i) ? 'listed' : 'gone'), WORDS = ['quartz', 'beryl', lone, 'claude-opus-5-6', 'claude-sonnet-5-6'], who = (rows) => WORDS.map((i) => byOf(rows, i)).join();
    ok(gateOf(typeof lone === 'string') && who(K.next) === '2.1.955,2.1.955,2.1.955,2.1.955,2.1.955' && who(K.last) === '2.1.955,2.1.956,2.1.955,2.1.955,2.1.955' && [K.next, K.told, K.last].every((rows) => idsOf(K.said).every((i) => idsOf(rows).includes(i)) && new Set(idsOf(rows)).size === rows.length), 'two updates on: every word an earlier program stated and every model an earlier build\'s file named is still there, once, by the newest build that said it — a full id the kept list knows without drawing it too', JSON.stringify([lone, who(K.next), who(K.last)]));
    // …and for another machine: what a FILE named stays, as it was offered there before; what only an answer brought goes nowhere
    const farOf = (rows) => WORDS.filter((i) => idsOf(V.rowsElsewhere(rows)).includes(i)).join();
    ok([K.next, K.told, K.last].map(farOf).join(' | ') === 'claude-opus-5-6,claude-sonnet-5-6 | claude-opus-5-6,claude-sonnet-5-6 | claude-opus-5-6,claude-sonnet-5-6', 'a surface that holds this list for another machine: the two models a file named, also the one the same build stated; none of the words only an answer brought', JSON.stringify([K.next, K.told, K.last].map(farOf)));
    red(farOf((await chain(store('...(s.asked ? { asked: true } : {})', '', 'asked-unsaid'), 'data-q-asked')).next) === WORDS.join(), 'which word only an answer brought not marked: after an update the other machine is offered what this one\'s program alone said');
    const GK = V.menuGroups(K.told, en);
    ok(idsOf(GK[0].rows).join() === ['', 'opus', 'fable', 'sonnet', 'haiku', 'beryl'].join() && ['quartz', lone, 'claude-opus-5-6', 'claude-sonnet-5-6'].every((i) => idsOf(GK[1].rows).includes(i)) && ['quartz', lone].every((i) => V.modelLabelWords(at(K.told, i), en) === `${i} — reported by Claude Code 2.1.955`) && V.modelLabelWords(at(K.told, 'claude-sonnet-5-6'), en) === 'Sonnet 5.6 — named by Claude Code 2.1.955', 'the next build\'s own answer lacks them: below the line, each with the build that said it — «reported by» where its program answered with the word, «named by» where only its file holds the name', JSON.stringify([idsOf(GK[1].rows), ...['quartz', lone, 'claude-sonnet-5-6'].map((i) => V.modelLabelWords(at(K.told, i), en))]));
    const askedRow = at(K.told, 'quartz'), fileRow = { ...askedRow, named: { by: askedRow.named.by, cli: askedRow.named.cli } };
    ok(LANGS.every((t) => [askedRow, fileRow].every((r) => /^quartz.*Claude Code 2\.1\.955/.test(V.modelLabelWords(r, t))) && V.modelLabelWords(askedRow, t) !== V.modelLabelWords(fileRow, t)) && W.rowsSig({ open: true, models: [askedRow] }) !== W.rowsSig({ open: true, models: [fileRow] }), '…two sentences in every language, and an open menu is drawn again when one takes the other\'s place', JSON.stringify(LANGS.map((t) => V.modelLabelWords(askedRow, t))));
    red((await page('src/lib/value-words.js', "m.named.asked ? t('{name} — reported by {harness} {cli}', p) : ", '', 'one-word-for-both')).modelLabelWords(askedRow, en) === 'quartz — named by Claude Code 2.1.955', 'one sentence for both: a word no file ever held is said to be named in one');
    const lost9 = async (from, to, tag) => { const r = await chain(store(from, to, tag), `data-q-${tag}`); return [who(r.next), who(r.told), who(r.last)].join(' | '); };
    red((await lost9('.filter((r) => !nowSaid.has(r.id))]', '.filter((r) => !nowSaid.has(r.id) && !list.models.some((m) => m.id === r.id))]', 'known-is-drawn')).split(' | ')[0] === '2.1.955,2.1.955,gone,2.1.955,2.1.955', '«the kept list knows it» taken for «it has a row»: the full id is gone at the update');
    red((await lost9(',\n    ...Object.values(l.binaries).filter((e) => e !== cur && e.cli && Array.isArray(e.named)).map((e) => ({ cli: e.cli, at: 0, rows: namedOf(l, e) }))', '', 'names-forgotten')).split(' | ')[0] === '2.1.955,2.1.955,2.1.955,2.1.955,gone', 'what an earlier file named not kept: that model is gone for the life of the new build');
    red((await lost9('...earlierWords(l, cur)', '...(stated ? [] : earlierWords(l, cur))', 'answer-ends-them')).split(' | ')[1].startsWith('gone,listed,gone'), 'kept only until the new build answers: the words leave with its answer');
    // a model the same build both names and states: one row, its own words, above the line once
    const both5 = (C) => { const g = V.menuGroups(C.menuRows(K955, env.CLAUDE_MODEL_ALIASES, env.CLAUDE_KNOWN_MODELS), en); return idsOf(g[0].rows).filter((i) => i === 'claude-opus-5-6').length; };
    const K955 = { models: [], aliases: {}, latestPerFamily: {}, kept: true, named: [{ id: 'claude-opus-5-6', label: 'Opus 5.6', by: '2.1.955' }], stated: { cli: '2.1.955', listed: null, rows: [{ value: 'claude-opus-5-6', name: 'Opus 5.6' }] } };
    ok(both5(CMC) === 1 && !at(K.said, 'claude-opus-5-6').named && !!at(K.said, 'claude-opus-5-6').stated && at(K.said, 'claude-sonnet-5-6').named.cli === '2.1.955', 'a model the same build names AND states stands above once, with the program\'s words', JSON.stringify(at(K.said, 'claude-opus-5-6')));
    red(both5(pure('return { ...(r.named ? alone(r.id) : r), ...m };', 'return { ...r, ...m };', 'both-marks')) === 2, 'both marks kept: the model is drawn twice above the line');
    // (8c) A NEW HUB: no build ever stated a list here, and the program answered; then an update — and an answer of «default» alone, which names no model
    const hub = async (X, name, rows) => { let view = null; const off = X.onView((v) => { view = v; }), use = (file, version) => X.noteBinary({ cmd: file, version, dataDir: path.join(dir, name), which: (c) => c, event: () => { }, log: () => { } });
      try { X._reset(); await use(now0, '2.1.954'); X.noteAnswers([{ ...mine, rows }]); const o = { rows: rowsOf(view), line: X.keptLists.claude() }; await use(next0, '2.1.958'); return { ...o, next: rowsOf(view), after: X.keptLists.claude(), told: X.keptReports() }; } finally { off(); } };
    const N1 = await hub(CAT, 'data-q-new', SAID), GN1 = V.menuGroups(N1.rows, en), D1 = await hub(CAT, 'data-q-dflt', SAID.slice(0, 1)), D1r = await hub(store(" && a.rows.some((r) => r.value !== 'default')", '', 'default-is-a-list'), 'data-q-dflt-red', SAID.slice(0, 1));
    ok(idsOf(GN1[0].rows).join() === ['', ...above].join() && GN1[1].head === 'VibeSpace’s list — not among the choices Claude Code 2.1.954 reported' && idsOf(SEED).every((i) => idsOf(N1.rows).includes(i)) && JSON.stringify(N1.line) === JSON.stringify({ source: 'kept', by: 'Claude Code', listed: null, installed: '2.1.954', answered: AT }) && idsOf(N1.rows).every((i) => idsOf(N1.next).includes(i)) && N1.after.listed === null && !('answered' in N1.after) && JSON.stringify(N1.told) === JSON.stringify({ claude: N1.after }), 'a hub on which no build ever stated a list: the answered rows above, the shipped ones below and no version claimed for them; an update keeps every row', JSON.stringify([idsOf(GN1[0].rows), N1.line, N1.after]));
    ok(!('answered' in D1.line) && D1.rows.every((r) => !r.stated), 'an answer of «default» alone: the line says that the list cannot be read, never «As reported»', JSON.stringify(D1.line));
    red('answered' in D1r.line && D1r.rows.every((r) => !r.stated), 'it taken for a list: «As reported by …» over a list the program said nothing of', JSON.stringify(D1r.line));
    // the same bytes laid anew: the self check already names the new file, the hub still reads the old one (and the other way round) — the answer stands in both
    const moved = async (X, name, ans) => { let view = null; const off = X.onView((v) => { view = v; }); try { X._reset(); await X.noteBinary({ cmd: now0, version: '2.1.954', dataDir: path.join(dir, name), which: (c) => c, event: () => { }, log: () => { } }); X.noteAnswers([{ ...mine, ...ans }]); return 'answered' in X.keptLists.claude() && rowsOf(view).some((r) => r.stated); } finally { off(); } };
    ok(await moved(CAT, 'data-q-was', { file: '9:9:9:9:9', was: mine.file }) === true && await moved(CAT, 'data-q-was2', { file: '9:9:9:9:9' }) === false, 'an answer whose bytes moved to another file stands for the file before too, until this hub read the new one');
    // (8d) NOTHING LEAVES ANY MENU: every harness's list by its name, and a third party's closed one — no answer there, so no line, the rows as they came
    const two = (b) => [{ id: `${b}-one`, label: `${b}-one` }, { id: `${b}-two`, label: 'Two', context: 1000000, efforts: ['low', 'high'] }], rowsOfAll = Object.fromEntries(Object.keys(env.AVAILABLE_MODELS).map((b) => [b, b === 'claude' ? L.read.rows : [...env.AVAILABLE_MODELS[b], ...two(b)]]));
    const AGENTS8 = require(path.join(ROOT, 'src/harnesses')).list().map((h) => h.id).filter((b) => b !== 'shell');   // every registered harness that has models (a plain shell has none)
    const third = MP.menuOf({ id: 'pv-1', kind: 'anthropic-compatible', modelsSource: 'configured', models: two('own'), defaultModel: 'own-two' }, now), MENUS8 = { ...rowsOfAll, 'a third party': third.models, 'claude, the list kept': today };
    const lone8 = (X, rows) => { const g = X.menuGroups(rows, en), o = X.modelOptions(rows, en); return g.length === 1 && g[0].head === '' && g[0].rows.length === rows.length && g[0].rows.every((r, i) => r === rows[i]) && o.length === rows.length && o.every((x, i) => x.value === rows[i].id && !('group' in x) && typeof x.label === 'string' && x.label !== '') && idsOf(X.rowsElsewhere(rows)).join() === idsOf(rows).join(); };
    ok(AGENTS8.length >= 4 && AGENTS8.every((b) => gateOf(rowsOfAll[b])) && third.open === false && third.models.length === 2 && Object.values(MENUS8).every((rows) => rows.length >= 2 && lone8(V, rows)), 'every harness\'s list, by its name, and a third party\'s: each row once, in its order, no heading — here and on another machine', JSON.stringify(Object.entries(MENUS8).map(([k, rows]) => [k, rows.length, lone8(V, rows)])));
    const strict8 = await page('src/lib/value-words.js', "if (!s) return [{ head: '', rows }];", "if (!s) return [{ head: '', rows: rows.filter((m) => m.seed || m.id === '') }];", 'only-the-shipped');
    red(Object.entries(rowsOfAll).filter(([b]) => b !== 'claude').every(([, rows]) => !lone8(strict8, rows)), 'the line\'s rule asked of a list with no answer: the other harnesses\' models leave their menus', JSON.stringify(Object.keys(rowsOfAll)));
    // whose list it is, beside the whole list's rows (GET /api/available-models with no query: ⚙, a conversation's properties, a stopped conversation's menu)
    const RL = N1.told, away = W.wholeReport(RL, 'claude', 'h-1');
    ok(JSON.stringify(W.wholeReport(RL, 'claude')) === JSON.stringify(N1.after) && JSON.stringify(away) === JSON.stringify({ source: 'shipped', by: 'Claude Code', host: 'h-1', asked: false }) && W.wholeReport({ claude: { source: 'listed', by: 'Claude Code' } }, 'claude') === null && W.wholeReport({ claude: { source: 'listed', by: 'Claude Code' } }, 'claude', 'h-1').asked === false && [undefined, null, {}, { claude: 'x' }].every((r) => W.wholeReport(r, 'claude') === null) && W.wholeReport(RL, 'codex', 'h-1') === null && W.wholeReport(RL, 'constructor') === null, 'the whole list says whose it is: the earlier version here, that nobody asked on another machine, nothing where the installed program\'s own list stands or the harness states none', JSON.stringify([RL, away]));
    ok(gateOf(/res\.json\(\{ \.\.\.AVAILABLE_MODELS, reports: require\('\.\/src\/server\/cli-model-catalog\.js'\)\.keptReports\(\) \}\);/.test(fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8'))), '…and the hub\'s answer carries it');
    // (9) THE ROUTE and its line; nobody is asked for it
    const devices = [], homes = { handles: (b) => b === 'codex', ready: async () => { }, hostReady: async (b, h) => { devices.push(`${b} ${h}`); }, hostList: () => null };   // the one road by which a menu asks another machine
    CAT._reset(); const early = CAT.noteAnswers([mine]);   // handed over before this module's own ledger was read: held, told by the read itself
    CAT.boot({ dataDir: path.join(dir, 'data-q'), event: () => { }, log: () => { } }); await CAT.noteBinary({ cmd: now0, version: '2.1.954', dataDir: path.join(dir, 'data-q'), which: (c) => c, event: () => { }, log: () => { } });
    ok(early === false && JSON.stringify(env.AVAILABLE_MODELS.claude) === JSON.stringify(now), 'answers handed over before the first read of a hub\'s start are told to nobody then, and stand from that read on', idsOf(env.AVAILABLE_MODELS.claude).join());
    const routes = {}, app = { get: (p, h) => { routes[p] = h; }, post: () => { } };
    require(path.join(ROOT, 'src/routes/provider-models.js')).registerProviderModelRoutes(app, { accounts: { get: () => null }, providers: { forAccount: () => sub(env.AVAILABLE_MODELS.claude), get: () => null }, activeSessions: new Map(), catalogOf: (b) => env.AVAILABLE_MODELS[b] || null, refresher: {}, homes,
      keptOf: (b, host) => (Object.prototype.hasOwnProperty.call(CAT.keptLists, b) ? CAT.keptLists[b](host) : null) });
    const get = async (query) => { let out = null; const res = { status: () => res, set: () => res, json: (x) => { out = x; return res; } }; await routes['/api/available-models']({ query }, res, () => { }); return JSON.parse(JSON.stringify(out)); };
    const here = await get({ backend: 'claude', account: '' }), far = await get({ backend: 'claude', account: '', host: 'h-1' });
    ok(JSON.stringify(here.models) === JSON.stringify(now) && JSON.stringify(here.report) === JSON.stringify({ source: 'kept', by: 'Claude Code', listed: '2.1.900', installed: '2.1.954', answered: AT }) && here.provider.offered.join() === 'quartz', 'GET /api/available-models: the rows with their marks, the word offered beside the list, and the report of who answered and when', JSON.stringify([here.report, idsOf(here.models)]));
    ok(JSON.stringify(far.report) === JSON.stringify({ source: 'shipped', by: 'Claude Code', host: 'h-1', asked: false }) && JSON.stringify(far.models) === JSON.stringify(JSON.parse(JSON.stringify(CMC.remoteRows(today)))), '…another machine\'s menu: VibeSpace\'s list, and that its program was not asked', JSON.stringify([far.report, idsOf(far.models)]));
    const quietly = devices.length === 0; await get({ backend: 'codex', account: '', host: 'h-1' });
    ok(quietly && devices.join() === 'codex h-1', '…and no question went to that machine\'s agent (a harness that does read its list there goes by the same road, and is seen)', devices);
    const lineOf = (t, rep) => W.reportLine(rep, { t, ago: () => '5min ago', harness: rep.by, machine: 'box-2' }), l1 = lineOf(en, here.report), l2 = lineOf(en, far.report);
    ok(l1.text === 'As reported by Claude Code 2.1.954 5min ago' && l1.tone === 'dim' && l1.door === null && LANGS.every((t) => lineOf(t, here.report).text.includes('Claude Code 2.1.954') && lineOf(t, here.report).text !== l1.text), 'its line: the program and its version, and when it said so', JSON.stringify([l1.text, ...LANGS.map((t) => lineOf(t, here.report).text)]));
    ok(l2.text === 'On box-2: VibeSpace’s list — that machine’s Claude Code was not asked for its models' && LANGS.every((t) => /box-2.*VibeSpace.*Claude Code/.test(lineOf(t, far.report).text)), 'the other machine\'s line says that it was not asked', JSON.stringify([l2.text, ...LANGS.map((t) => lineOf(t, far.report).text)]));
    ok(W.opensFor(here.report) === false && W.opensFor(far.report) === false, 'no «Refresh from …» row and no opening for either: no program is started for a menu');
    // (10) A SAVED OR RUNNING MODEL that no row is stays shown, with its mark — or as itself where a row means it
    const held = (m, rep = here.report, rows = now, X = W) => X.heldChoice(rep, rows, m, { t: en, harness: 'Claude Code' });
    ok(held('opus') === null && held('') === null && held('claude-opus-5-6') === 'claude-opus-5-6' && held('claude-opus-5-6[1m]') === 'claude-opus-5-6[1m]' && held('my-own-model') === 'my-own-model — not in Claude Code’s report', 'a model some row is: nothing added; one a row means today: itself, with no mark; any other: its mark', JSON.stringify(['opus', '', 'claude-opus-5-6', 'my-own-model'].map((m) => held(m))));
    ok(held('my-own-model', L.next.line, L.next.rows) === 'my-own-model — not in this list' && held('my-own-model', far.report, far.models) === 'my-own-model — not in this list' && held('quartz', far.report, far.models) === 'quartz — not in this list' && held('my-own-model', null) === null && held('my-own-model', { ...far.report, asked: undefined }) === null && LANGS.every((t) => W.heldChoice(L.next.line, L.next.rows, 'my-own-model', { t, harness: 'Claude Code' }).startsWith('my-own-model')), '…under a list an earlier build stated, and on a machine whose program is not asked: «not in this list» (nobody reported it); a menu with no report keeps its own rule', held('my-own-model', L.next.line, L.next.rows));
    ok(held('default') === 'default' && held('default', L.next.line, L.next.rows) === 'default' && held('default', { source: 'reported', by: 'x' }) === 'default — not in Claude Code’s report', 'the program\'s own word «default», saved by hand: itself, with no mark — its answer does hold it', held('default'));
    // (11) WHAT THE NEW SESSION FIELD STANDS ON after an answer (the page's one rule; a real page: test-new-session-dialog D, test-agy-status-bar-chrome ⑨)
    const drawn = opts.map((o) => o.value), stands = (o, X = W) => { const r = X.fieldChoice({ report: here.report, ids: drawn, open: true, defaultId: '', ...o }); return `${r.value}${r.add ? ' +' : ''}${r.keep ? '' : ' (other list)'}`; };
    const fields = [stands({ want: 'opus' }), stands({ prev: 'my-own-model', want: 'opus' }), stands({ prev: '', touched: true, want: 'opus' }), stands({ prev: 'fable', touched: true, want: 'opus' }), stands({ prev: '__custom__', touched: true, want: 'opus' }), stands({ want: 'my-own-model' }), stands({ report: null, want: 'my-own-model' }), stands({ report: far.report, ids: idsOf(far.models), prev: 'quartz', touched: true })];
    ok(fields.join(' | ') === 'opus | my-own-model + |  | fable | __custom__ | my-own-model + | my-own-model + | quartz +', 'one list drawn again: the saved default; what stood there; a picked «Default»; a pick; «Custom…»; a saved model no row is, added — under a list the installed build states (no report) as well; a pick kept on a machine that lacks it', JSON.stringify(fields));
    const Fell = await import(pathToFileURL(mutantCopies('notext-field', ROOT).write('src/lib/cli-models-words.js', anchored(fs.readFileSync(path.join(ROOT, 'src/lib/cli-models-words.js'), 'utf8'), 'const held = !open && !holdsChoice(report)', 'const held = !holdsChoice(report)', 'field-fell'), 'field-fell')).href);
    const always = (m, rep = null) => W.heldChoice(rep, now, m, { t: en, harness: 'Claude Code', always: true });
    ok(always('my-own-model') === 'my-own-model — not in this list' && always('claude-opus-5-6') === 'claude-opus-5-6' && always('default') === 'default' && always('opus') === null && always('my-own-model', here.report) === 'my-own-model — not in Claude Code’s report', 'its words in the field where nothing is reported: not in this list; one a row means: itself', JSON.stringify([always('my-own-model'), always('claude-opus-5-6')]));
    red(Fell.fieldChoice({ report: null, ids: drawn, open: true, want: 'my-own-model' }).value === '', 'a copy that holds a choice only under a report: a default saved by hand falls to «Default» without a word, and the start names no model');
    // the account of ANOTHER PROVIDER: the model its list put there is no choice for this login
    const back2 = [stands({ prev: 'deepseek-reasoner', want: 'opus', same: false }), stands({ prev: 'deepseek-chat', touched: true, want: '', same: false }), stands({ prev: 'opus', touched: true, want: 'fable', same: false }), stands({ prev: '', touched: true, want: 'opus', same: false }), stands({ prev: 'opus', want: 'fable', same: false }), stands({ report: null, ids: ['deepseek-chat', 'deepseek-reasoner'], open: false, defaultId: 'deepseek-reasoner', prev: 'opus', touched: true, want: 'opus', same: false })];
    ok(back2.join(' | ') === 'opus (other list) |  (other list) | opus | opus (other list) | fable (other list) | deepseek-reasoner (other list)', 'from a third party\'s account back to this login: the saved default or «Default», never the third party\'s model — picked or not; a picked word both lists have stays, one its list put there does not; and the other way its own default', JSON.stringify(back2));
    red(stands({ prev: 'deepseek-reasoner', want: 'opus' }) === 'deepseek-reasoner +', 'whose list it was not asked: the third party\'s model stands there, added, and Create would send it to this login');
    // a third party's CLOSED list (主开发 r15971): the saved default is asked first there too, where that provider lists it
    const shut = (o, X) => stands({ report: null, ids: ['opus', 'own-large'], open: false, defaultId: 'own-large', prev: 'fable', want: '', same: false, ...o }, X), closed = [shut({ want: 'opus' }), shut({ want: 'my-own-model' }), shut({}), shut({ prev: 'opus' }), shut({ prev: 'opus', same: true }), shut({ defaultId: 'gone', want: 'fable' })];
    ok(closed.join(' | ') === 'opus (other list) | own-large (other list) | own-large (other list) | own-large (other list) | opus | opus (other list)', 'an account of a third party whose list is closed: the saved default where that provider lists it; its own default where it does not, or none is saved — never what another provider\'s list had put there; its own list drawn again keeps what stood', JSON.stringify(closed));
    red(shut({ want: 'opus' }, await page('src/lib/cli-models-words.js', "want && ids.includes(want) ? want : open ? '' : (", "open ? (ids.includes(want) ? want : '') : (", 'closed-never-asks')) === 'own-large (other list)', 'a closed list not asked for it: the saved model is set aside, though this provider lists it');
    // a picked model that is no row of a CLOSED list any more: the field falls to that list's own, and what stands there then is nobody's pick (it would go over to the next provider's list as one)
    const gone11 = (X) => [stands({ report: null, prev: 'gone-now', touched: true }, X), shut({ prev: 'gone-now', touched: true, same: true }, X)].join(' | ');
    ok(gone11() === 'gone-now + | own-large (other list)' && gateOf(/if \(!pick\.keep\) delete sel\.dataset\.touched;/.test(fs.readFileSync(path.join(ROOT, 'src/lib/app.js'), 'utf8'))), 'a picked model its list lost: held on a list of the harness\'s own; on a provider\'s closed one that list\'s default stands, and no longer as a pick', gone11());
    red(gone11(await page('src/lib/cli-models-words.js', 'add: false, keep: false };', 'add: false, keep };', 'a-gone-pick-stays')) === 'gone-now + | own-large', 'the pick outliving its model: the default stands there as if a person had picked it');
    // …and the line under the field says which model that list did not take, and what stands in its place (主开发 r16017); a list of the harness's own holds it itself
    const aside = (o, X = W) => X.asideModel({ open: false, ids: ['opus', 'own-large'], ...o }), says = (t) => W.asideLine(t, 'fable', 'Own large');
    ok(aside({ wanted: 'fable' }) === 'fable' && ['opus', '', 'default'].every((w) => aside({ wanted: w }) === '') && aside({ wanted: 'fable', open: true }) === '' && says(en) === 'fable is not in this account’s list — Own large is chosen' && LANGS.every((t) => says(t).includes('fable') && says(t).includes('Own large') && says(t) !== says(en)), 'a saved default, or a pick, that an account\'s closed list does not have: one line names both models; nothing is said where the list has it, nothing is saved (`default` names no model), or the list is the harness\'s own', JSON.stringify([en, ...LANGS].map(says)));
    red(aside({ wanted: 'fable', open: true }, await page('src/lib/cli-models-words.js', '(open || !wanted ||', '(!wanted ||', 'said-of-every-list')) === 'fable', 'said of the harness\'s own list too, where the very model stands in the field');
    // …a name the provider itself puts on one of its rows (an alias, another spelling) is that row, as a start with it would run it; a name it does not know, and a list of the harness's own: as it is
    const OWNP = { modelsSource: 'configured', models: [{ id: 'own-large' }, { id: 'own-small-20260101' }], aliases: { quick: 'own-large' }, defaultModel: 'own-large' }, named = (X) => ['quick', 'own-small', 'fable', ''].map((m) => X.rowNamed({ open: false, provider: OWNP }, m)).join('|');
    ok(named(W) === 'own-large|own-small-20260101|fable|' && W.rowNamed({ open: true, provider: OWNP }, 'quick') === 'quick' && W.rowNamed(null, 'quick') === 'quick', 'a provider\'s own word for a row of its list is that row: it is chosen, and nothing is said of a model that is there', named(W));
    red(named(await page('src/lib/cli-models-words.js', 'return r.ok ? r.model : model;', 'return model;', 'an-alias-not-asked')) === 'quick|own-small|fable|', 'the provider\'s own word taken for a model its list lacks: its default stands instead, and the line says so');
    CAT._reset(); CAT.boot({ dataDir: path.join(dir, 'data'), event: ev, log: () => { } }); await note(cli900, '2.1.900');
    ok(!ids().includes('quartz') && env.AVAILABLE_MODELS.claude.every((r) => !r.stated), 'the readable build again: its own list');
  }

  console.log('§J a value out of bounds is refused BY NAME — never clamped');
  {
    const bad = structuredClone(NEW);
    bad.pricing_tiers.tier_6_30 = { ...bad.pricing_tiers.tier_6_30, input: 5000 };
    bad.models.find((m) => m.id === 'claude-quill-1').context.window = 99000000;
    bad.models.find((m) => m.id === 'claude-quill-1').display_name = 'Q'.repeat(80);
    const v = CMC.validateCatalog(bad);
    const f6 = v.models.find((m) => m.id === 'claude-fable-6'), q1 = v.models.find((m) => m.id === 'claude-quill-1');
    const names = v.refused.map((r) => `${r.id} ${r.field} ${r.code}`);
    ok(f6.price === null && gateOf(names.includes('claude-fable-6 price.input price-range')) && gateOf(names.includes('claude-quill-1 context.window context-range')) && verdictOf(names.includes('claude-quill-1 display_name label-long')), 'refused by name: price.input 5000, window 99 M, an 80-char label', JSON.stringify(names));
    ok(q1.window === null && q1.label === 'claude-quill-1' && !CMC.priceLayerOf([{ state: 'read', cli: 'x', builtAt: 'x', models: v.models }]).rows['fable-6'], 'nothing is clamped: the refused price is no row at all (the id keeps the shipped answer), the window unknown, the label the id');
  }

  console.log('§K the person first — PER MODEL; an own shipped row vs the catalog by the newer source (ruling R3; acceptance r1, law B)');
  {
    const L321 = CMC.priceLayerOf([{ state: 'read', cli: '2.1.321', builtAt: '2026-11-09T15:53:28Z', models: CMC.validateCatalog(BASE).models }]);
    const opt = { shipped: UHM.DEFAULT_PRICING, checked: UHM.SHIPPED_PRICES_CHECKED };
    const tierOf = (pr, id) => { const m = id.toLowerCase(); for (const k of Object.keys(pr.tiers).filter((x) => x !== '_default').sort((x, y) => y.length - x.length)) if (m.includes(k)) return k; return '_default'; };
    const row = (i, o) => ({ input: i, output: o, cacheWrite5m: i, cacheWrite1h: i, cacheRead: i / 10 });
    // (1) the person edits the `opus` FAMILY row: Opus 4.8 (which falls on it) stays on theirs — no longer key slides under it
    const a = CP.mergePricing({ version: 2, tiers: { ...UHM.DEFAULT_PRICING, opus: row(4, 20) }, accounts: {} }, L321, opt);
    ok(tierOf(a.pricing, 'claude-opus-4-8') === 'opus' && !('opus-4-8' in a.pricing.tiers) && verdictOf(a.disagreements.some((d) => d.id === 'claude-opus-4-8' && d.used === 'you' && d.fellOn === 'opus')), "a person's `opus` row (4 / 20): claude-opus-4-8 stays on it — the catalog's 5 / 25 adds no key under it, and the disagreement names the person's row as the one in force", JSON.stringify(a.disagreements.filter((d) => /opus-4-8/.test(d.id))));
    // (2) the person edits `haiku`: Haiku 4.5 and Haiku 5.5 stay on their 0.5
    const b = CP.mergePricing({ version: 2, tiers: { ...UHM.DEFAULT_PRICING, haiku: row(0.5, 2.5) }, accounts: {} }, L321, opt);
    ok(tierOf(b.pricing, 'claude-haiku-4-5-20251001') === 'haiku' && tierOf(b.pricing, 'claude-haiku-5-5') === 'haiku' && !('haiku-4-5' in b.pricing.tiers) && !('haiku-5-5' in b.pricing.tiers), "a person's `haiku` row (0.5): Haiku 4.5 is not put back at the shipped $1, Haiku 5.5 not moved — their row stands for both");
    // (3) a CUSTOM key the person added
    const c = CP.mergePricing({ version: 2, tiers: { ...UHM.DEFAULT_PRICING, 'haiku-5': row(0.3, 1.5) }, accounts: {} }, L321, opt);
    ok(tierOf(c.pricing, 'claude-haiku-5-5') === 'haiku-5' && c.pricing.sources['haiku-5'].from === 'you', "a custom key the person added (`haiku-5`): claude-haiku-5-5 stays on it");
    // (4) two accounts: one account's override shields THAT account only
    fs.mkdirSync(path.join(dir, 'uh2', 'usage-history'), { recursive: true });
    const uh2 = new UHM.UsageHistory({ dataDir: path.join(dir, 'uh2'), homeDir: path.join(dir, 'uh2') });
    uh2.setPricing({ accounts: { acctA: { tiers: { haiku: row(9, 9) } } } });
    const e = (acct) => ({ model: 'claude-haiku-5-5', acct, i: 50000, o: 0, cw5: 0, cw1: 0, cr: 0, ts: Date.now() });
    const ca = uh2._cost(e('acctA')), cb = uh2._cost(e('acctB'));
    ok(Math.abs(ca - 0.45) < 1e-9 && Math.abs(cb - 0.005) < 1e-9, `two accounts: account A's own \`haiku\` override prices A's Haiku 5.5 ($${ca.toFixed(4)}), every other account gets the catalog's $0.10 ($${cb.toFixed(4)})`);
    // B1 (acceptance r2): a NEWER catalog that replaces a model's OWN shipped row never hands it to an account's FAMILY override
    const later = structuredClone(BASE);
    later.pricing_tiers.tier_7_35 = { input: 7, output: 35, cache_write_5m: 8.75, cache_write_1h: 14, cache_read: 0.7, web_search: 0.01 };
    later.pricing_tiers.tier_3_5_15 = { input: 3.5, output: 15, cache_write_5m: 4.375, cache_write_1h: 7, cache_read: 0.35, web_search: 0.01 };
    later.models.find((m) => m.id === 'claude-fable-5-2').pricing = 'tier_7_35';
    later.models.find((m) => m.id === 'claude-opus-5-5').pricing = 'tier_3_5_15';
    const Llater = CMC.priceLayerOf([{ state: 'read', cli: '2.1.950', builtAt: '2026-12-15T00:00:00Z', models: CMC.validateCatalog(later).models }]);
    fs.mkdirSync(path.join(dir, 'uh5', 'usage-history'), { recursive: true });
    const uh5 = new UHM.UsageHistory({ dataDir: path.join(dir, 'uh5'), homeDir: path.join(dir, 'uh5') });
    uh5.setPricing({ accounts: { acctF: { tiers: { fable: row(50, 50), opus: row(50, 50) } } } });
    const layerNow = CATALOG_LAYER_OF();
    UHM.setCatalogPricing(Llater);
    const c5 = (acct, model) => uh5._cost({ model, acct, i: 1e6, o: 0, cw5: 0, cw1: 0, cr: 0, ts: Date.now() });
    const fA = c5('acctF', 'claude-fable-5-2'), fB = c5('acctOther', 'claude-fable-5-2'), oA = c5('acctF', 'claude-opus-5-5'), oB = c5('acctOther', 'claude-opus-5-5');
    UHM.setCatalogPricing(layerNow);
    ok(fA === 7 && fB === 7 && oA === 3.5 && oB === 3.5, `a later build reprices fable-5-2 ($7) and opus-5-5 ($3.50), the shipped OWN rows it replaces: an account overriding only \`fable\` / \`opus\` at $50 pays the catalog's price like every account ($${fA} / $${oA}), never its family override`, JSON.stringify({ fA, fB, oA, oB }));
    red(CP.fileTierOf({ tiers: { ...UHM.DEFAULT_PRICING, 'fable-5-2': row(7, 35) }, sources: { 'fable-5-2': { from: 'catalog' } } }, 'claude-fable-5-2') === 'fable', "r2's fileTierOf filtered the MERGED table by the source word: the replaced own key vanished and fable-5-2 fell to `fable` — the account's $50");
    // B2: a disagreement is said when it comes to EXIST — here at the person's save, after the read
    const nB2 = events.length;
    uh.setPricing({ tiers: { opus: row(4, 20) } });
    const saidB2 = events.slice(nB2).filter((x) => x.n === 'cli-unknown-model-price' && /your «opus» row \$4\/\$20/.test(x.d));
    uh.setPricing({ tiers: { opus: row(4, 20) } });
    ok(saidB2.length >= 1 && events.slice(nB2).filter((x) => /your «opus» row/.test(x.d)).length === saidB2.length, `the person saves \`opus\` 4 / 20 after the read: ${saidB2.length} Opus id(s) on their row against the catalog are said at the save, once each (a second save says nothing)`, JSON.stringify(events.slice(nB2).map((x) => x.d)));
    uh.setPricing({ tiers: { opus: { ...UHM.DEFAULT_PRICING.opus } } });
    // B3: the export carries what a person entered, nothing else; an import never adopts a catalog row
    const exp = JSON.parse(JSON.stringify(uh.pricingTable()));
    ok(!('fable-6' in exp.tiers) && !('quill-1' in exp.tiers) && !exp.sources, 'the config export (pricingTable) holds the disk rows only: no catalog key, no `sources`');
    fs.mkdirSync(path.join(dir, 'uh6', 'usage-history'), { recursive: true });
    const layerKeep = CATALOG_LAYER_OF();
    UHM.setCatalogPricing(null); // a hub that has not read the catalog
    const uh6 = new UHM.UsageHistory({ dataDir: path.join(dir, 'uh6'), homeDir: path.join(dir, 'uh6') });
    uh6.setPricing(JSON.parse(JSON.stringify(uh.pricingView()))); // an export taken from r2's tip: the merged table + its sources
    const disk6 = JSON.parse(fs.readFileSync(uh6.pricingFile, 'utf8'));
    UHM.setCatalogPricing(layerKeep);
    ok(!('fable-6' in disk6.tiers) && !('quill-1' in disk6.tiers), "importing r2's merged export on a hub without the catalog writes NO catalog row as the person's (the exporter's `sources` said catalog)");
    red(CP.mergePricing({ version: 2, tiers: { ...UHM.DEFAULT_PRICING }, accounts: {} }, null, opt).pricing.tiers['haiku-5-5'] === undefined, 'the shipped table alone prices Haiku 5.5 on the Haiku 4.5 row (×10) for every account');
    // the own-row date rule (R3) and this release's two moves, as before
    const own = { version: 2, tiers: { ...UHM.DEFAULT_PRICING }, accounts: {} };
    const L = (builtAt) => ({ rows: { 'fable-5-2': { id: 'claude-fable-5-2', label: 'Fable 5.2', row: { input: 7, output: 35, cacheWrite5m: 8.75, cacheWrite1h: 14, cacheRead: 0.2 }, cli: '2.1.999', builtAt } } });
    const newer = CP.mergePricing(own, L('2026-11-10T00:00:01Z'), opt), tie = CP.mergePricing(own, L('2026-11-09T23:00:00Z'), opt);
    ok(newer.pricing.tiers['fable-5-2'].input === 7 && newer.disagreements[0].used === 'catalog' && tie.pricing.tiers['fable-5-2'].input === 8 && tie.disagreements[0].used === 'shipped', `an own shipped row vs the catalog: a CLI built after ${UHM.SHIPPED_PRICES_CHECKED} wins; one built that day ties to the shipped row — both said`);
    const moved = CP.mergePricing(own, L321, opt);
    const keys = Object.entries(moved.pricing.sources).filter(([, x]) => x.from === 'catalog').map(([k]) => k).sort();
    ok(keys.join() === 'haiku-5-5,sonnet-5-5', "on this release's table 2.1.321's catalog moves exactly Haiku 5.5 and Sonnet 5.5's cache hit", keys.join());
    const fileTable = { version: 2, tiers: { ...UHM.DEFAULT_PRICING, 'fable-6': row(1, 2) }, accounts: {} };
    const yours = CP.mergePricing(fileTable, CMC.priceLayerOf([{ state: 'read', ...CAT.view() }]), opt);
    ok(yours.pricing.tiers['fable-6'].input === 1 && yours.pricing.sources['fable-6'].from === 'you', "a row the person typed for the new model's own key wins over the catalog's, said as theirs");
  }

  console.log('§A what the hub read is in force from the FIRST answer after a restart — before any tick, no re-read (acceptance r1, law A)');
  {
    const ledgerFile = path.join(dir, 'data', CAT.LEDGER);
    await CAT._landed(); const ledgerBytes = fs.readFileSync(ledgerFile, 'utf8');
    const nEv = events.length;
    CAT._reset(); UHM.setCatalogPricing(null); FAM.setCatalogFamilies({});
    CAT.apply({ save: false }); // a fresh process: no ledger loaded yet ⇒ every reader on the shipped tables
    fs.mkdirSync(path.join(dir, 'uh3', 'usage-history'), { recursive: true });
    const uh3 = new UHM.UsageHistory({ dataDir: path.join(dir, 'uh3'), homeDir: path.join(dir, 'uh3') });
    red(!ids().includes('claude-fable-6') && uh3._tier('claude-fable-6') === 'fable', 'r1\'s tip: until the first tick (20 s, or never when --version gives no answer) the restarted hub served the shipped list and prices');
    fs.chmodSync(cli900, 0o000); // the binary cannot even be opened: boot must not need it
    const v = CAT.boot({ dataDir: path.join(dir, 'data'), event: ev, log: () => { } });
    fs.chmodSync(cli900, 0o755);
    ok(gateOf(v) && v.cli === '2.1.900' && gateOf(ids().includes('claude-fable-6')) && verdictOf(ids().includes('claude-quill-1[1m]')), 'boot (the server\'s cli-env create): the ledger\'s list is in force at once — no tick, no binary', JSON.stringify(v && v.cli));
    const uh4 = new UHM.UsageHistory({ dataDir: path.join(dir, 'uh3'), homeDir: path.join(dir, 'uh3') });
    ok(uh4._tier('claude-fable-6') === 'fable-6' && uh4.pricingView().sources['fable-6'].from === 'catalog' && uh3._tier('claude-fable-6') === 'fable-6', '…its prices too, for an instance made after boot AND one made before it (the Source column says «From Claude Code»)');
    ok(FAM.familyOfModel('claude-quill-1') === 'quill', '…and its families');
    ok(verdictOf(/\nconst CMCS = require\('\.\/cli-model-catalog\.js'\);[\s\S]*?try \{ CMCS\.boot\(\{ dataDir: path\.join\(rootDir, 'data'\) \}\); \} catch \{ \}\n/.test(fs.readFileSync(path.join(ROOT, 'src/server/cli-env.js'), 'utf8'))), 'the SERVER\'s boot call: cli-env create() boots the ledger from <root>/data (the drill\'s restart is that call; the hub leg proves it on a real second process)');
    await CAT._landed(); ok(events.length === nEv && fs.readFileSync(ledgerFile, 'utf8') === ledgerBytes, 'nothing re-read, nothing said again, the ledger untouched');
  }

  console.log('§D2 THE LOOP LAW on every file, and a read that never finishes bounds only itself (acceptance r1, law D)');
  {
    // the verifier's shape: eleven nested openings right before the anchor, then ~520 KB of an object that never closes —
    // every start parses the whole window (r1's tip: up to 64 starts × ~532 KB, 339–364 ms)
    const deep = '{a:'.repeat(10) + '{' + CMC.ANCHOR + 'q:1,'.repeat(130000); // depth 12 exactly: every start runs to the window's end
    const crafted = fakeCli({ version: '2.1.902', builtAt: '2026-12-03T00:00:00Z', body: deep });
    // THE WORK CENSUS (law D; no wall-clock bound in a fast suite — test-ci-gate): the same text the hub reads, asked of the
    // reader directly — how many starts it parsed and how many characters, against its constants
    const text = 'var SOo=' + deep;
    const ec = await CAT.readBinary(crafted, {});
    const w = { ok: ec.state === 'read', parsed: ec.evidence.parse.starts, candidates: ec.evidence.parse.of, spent: ec.evidence.parse.chars };
    ok(ec.state === 'unreadable' && !w.ok && w.parsed <= CMC.START_TRIES && w.spent <= CMC.PARSE_BUDGET + text.length, `a crafted file (11 nested openings before the anchor, ~520 KB never closing): refused (${ec.reason.code}) after ${w.parsed} of ${w.candidates} starts and ${w.spent} characters parsed (the bound: ≤ ${CMC.START_TRIES} starts, ${CMC.PARSE_BUDGET} characters + one window)`, JSON.stringify({ parsed: w.parsed, spent: w.spent }));
    const ai = text.indexOf(CMC.ANCHOR), opens = [...text.slice(Math.max(0, ai - 4096), ai)].filter((c) => c === '{').length;
    red(opens >= 11 && opens * (text.length - ai) > 4 * CMC.PARSE_BUDGET, `r1's tip parsed EVERY opening within 4 KB before the anchor (up to 64) to the window's end: ${opens} × ~${Math.round((text.length - ai) / 1000)} KB here (it held the loop 339–364 ms)`);
    // an open that gives no answer until this suite lets it (`home`); `opened`: how many stand or stood there
    let opened = 0, back = null; const never = () => { opened++; return new Promise((_, no) => { back = () => no(Object.assign(new Error('the disk is back'), { code: 'ESTALE' })); }); }, home = async () => { back(); for (let k = 0; k < 3; k++) await new Promise((r) => setImmediate(r)); };
    const en = await CAT.readBinary(cli900, { open: never, timeoutMs: 20 });
    ok(en.state === 'unreadable' && en.reason.code === 'timeout' && en.retry === true, 'a read whose open never returns (a FIFO swapped in): bounded by the read\'s own timeout (20 ms here, READ_TIMEOUT_MS in the hub) — `timeout`, marked to try again', JSON.stringify(en.reason));
    // 主开发 r18912: ONE READ OUT A FILE. The bound ends the wait, never the open: asked again while it stands there, a file is not opened a second time
    const twice = async (X) => { opened = 0; const l = []; for (let k = 0; k < 3; k++) l.push(await X.readBinary(cli900, { open: never, timeoutMs: 20 })); const n = opened; await home(); return { n, codes: l.map((e) => `${e.reason && e.reason.code} ${e.retry === true}`).join() }; };
    await home(); const tw = await twice(CAT), after900 = await CAT.readBinary(cli900, {}), twRed = await twice(mutantCopies('cunn-one-read', ROOT).load('src/server/cli-model-catalog.js', anchored(fs.readFileSync(path.join(ROOT, 'src/server/cli-model-catalog.js'), 'utf8'), 'if (lateReads.has(file)) {', 'if (false) {', 'one-read'), 'one-read'));
    ok(tw.n === 1 && tw.codes === 'timeout true,timeout true,timeout true' && after900.state === 'read', 'three ticks over a disk that does not answer: one open stands there, each tick says «not read, try again», and once it is home the file is read', JSON.stringify([tw.n, tw.codes, after900.state]));
    red(twRed.n === 3 && twRed.codes === tw.codes, 'the bound ends the wait alone: one more open, and one more of the hub\'s file threads, at each tick', JSON.stringify([twRed.n, twRed.codes]));
    const nd = path.join(dir, 'fifo-standin'); fs.mkdirSync(nd, { recursive: true });
    const ed = await CAT.readBinary(nd, {});
    ok(gateOf(ed.reason) && ed.reason.code === 'not-a-file' && ed.retry === true, 'a path that is not a regular file when opened: refused by name (not-a-file), never read');
    const cli903 = fakeCli({ version: '2.1.903', builtAt: '2026-12-04T00:00:00Z', catalog: NEW });
    const p1 = CAT.noteBinary({ cmd: cli903, version: '2.1.903', dataDir: path.join(dir, 'data'), which: (c) => c, open: never, timeoutMs: 20 });
    const r1 = await p1; // bounded by the read's own timeout: a stuck open never holds the chain
    const tick = () => CAT.noteBinary({ cmd: cli903, version: '2.1.903', dataDir: path.join(dir, 'data'), which: (c) => c });
    const rs = await tick(), ro = await CAT.noteBinary({ cmd: cli900, version: '2.1.900', dataDir: path.join(dir, 'data'), which: (c) => c }); await home(); const r2 = await tick();
    ok(gateOf(r1) && r1.retry === true && gateOf(rs) && rs.retry === true && gateOf(ro) && ro.state === 'read' && gateOf(r2) && r2.state === 'read', 'the stuck read blocks nothing after it: another binary is read at once, the same one at the first tick after its open came back', JSON.stringify([r1 && r1.reason, rs && rs.reason, ro && ro.state, r2 && r2.state]));
    await note(cli900, '2.1.900');
  }

  console.log('§E2 the ledger never makes the hub repeat itself (acceptance r1, law E)');
  {
    const d2 = path.join(dir, 'data-e'); fs.mkdirSync(d2, { recursive: true });
    fs.writeFileSync(path.join(d2, CAT.LEDGER), JSON.stringify({ schema: 1, binaries: { x: null, y: 5, z: { state: 'read' } }, said: ['a', 3] }));
    fs.writeFileSync(path.join(d2, CAT.LEDGER + '.tmp-99999'), 'a kill between write and rename');   // stale-pins: kept — a planted leftover temp's BYTES (an older build's), not an anchor
    const ne = events.length;
    CAT._reset();
    const e1 = await CAT.noteBinary({ cmd: cli900, version: '2.1.900', dataDir: d2, which: (c) => c, event: ev, log: () => { } });
    await CAT._landed(); const saved = JSON.parse(fs.readFileSync(path.join(d2, CAT.LEDGER), 'utf8'));
    ok(gateOf(e1) && e1.state === 'read' && !('x' in saved.binaries) && !('y' in saved.binaries) && !('z' in saved.binaries) && Object.keys(saved.binaries).length === 1, 'a ledger holding non-entries ({"x":null}, 5, a half entry): what the load accepts the save writes — dropped, read once, saved');
    ok(!fs.existsSync(path.join(d2, CAT.LEDGER + '.tmp-99999')), 'the tmp file a kill left between write and rename is removed at the next save');
    const ne2 = events.length;
    CAT._reset();
    await CAT.noteBinary({ cmd: cli900, version: '2.1.900', dataDir: d2, which: (c) => c, event: ev, log: () => { } });
    ok(events.length === ne2 && ne2 > ne, 'a restart over it re-reads nothing and says nothing again (the first read said its lines once)', String(events.length - ne2));
    const locked = fakeCli({ version: '2.1.904', builtAt: '2026-12-05T00:00:00Z', catalog: NEW });
    fs.chmodSync(locked, 0o000);
    const n3 = events.length;
    const l1 = await CAT.noteBinary({ cmd: locked, version: '2.1.904', dataDir: d2, which: (c) => c });
    fs.chmodSync(locked, 0o755);
    const l2 = await CAT.noteBinary({ cmd: locked, version: '2.1.904', dataDir: d2, which: (c) => c });
    ok(gateOf(l1) && gateOf(l1.reason) && l1.reason.code === 'EACCES' && l1.retry === true && gateOf(l2) && l2.state === 'read' && events.filter((x, i) => i >= n3 && x.n === 'cli-unknown-model-catalog').length === 1, 'an I/O failure (EACCES at first sight, chmod later — the same key) is tried again at a later tick and then read; said once', JSON.stringify([l1 && l1.reason, l2 && l2.state]));
    const bad = fakeCli({ version: '2.1.905', builtAt: '2026-12-06T00:00:00Z', body: lit(NEW).replace('models:[', 'models:[Ye(),') });
    const b1 = await CAT.noteBinary({ cmd: bad, version: '2.1.905', dataDir: d2, which: (c) => c });
    const b2 = await CAT.noteBinary({ cmd: bad, version: '2.1.905', dataDir: d2, which: (c) => c });
    ok(b1.reason.code === 'not-a-literal' && !b1.retry && b2 === b1, 'a CONTENT verdict (not a literal) stays stored: never read again on that binary');
    // small r2 (1): a catalog larger than the bound is refused under its own name, stored as a content verdict
    const big = structuredClone(NEW);
    for (let k = 0; k < 160; k++) big.models.push({ id: `claude-pad-${k}`, family: 'pad', display_name: 'P'.repeat(4000), provider_ids: { first_party: `claude-pad-${k}` } });
    const eb = await CAT.readBinary(fakeCli({ version: '2.1.907', builtAt: '2026-12-08T00:00:00Z', catalog: big }), {});
    ok(eb.state === 'unreadable' && eb.reason.code === 'literal-long' && !eb.retry, 'a catalog larger than the bound (~650 KB) is refused as `literal-long` — not unterminated-string / bad-key — and kept as a content verdict', JSON.stringify(eb.reason));
    // small r2 (2): realpath / stat inside the bound — one that never answers leaves no later tick pending
    let looked = 0, letGo = null; const hang = () => { looked++; return new Promise((_, no) => { letGo = () => no(new Error('the disk is back')); }); };
    const ask900 = () => CAT.noteBinary({ cmd: cli900, version: '2.1.900', dataDir: d2, which: (c) => c, fsx: { realpath: hang }, timeoutMs: 20 });
    const rp = await ask900(); await ask900(); const looks900 = looked;
    const after = await CAT.noteBinary({ cmd: locked, version: '2.1.904', dataDir: d2, which: (c) => c });
    letGo(); await new Promise((r) => setImmediate(r));
    ok(rp === null && looks900 === 1 && gateOf(after) && after.state === 'read', 'a realpath that never answers is bounded (null, nothing stored), asked once while it stands there, and the next tick for another binary proceeds', String(looks900));
    // small r2 (3): an entry the reader could not have produced is dropped at load — never a menu that throws for ever
    const d3 = path.join(dir, 'data-shape'); fs.mkdirSync(d3, { recursive: true });
    await CAT._landed(); const good = JSON.parse(fs.readFileSync(path.join(d2, CAT.LEDGER), 'utf8'));
    const k0 = Object.keys(good.binaries)[0];
    fs.writeFileSync(path.join(d3, CAT.LEDGER), JSON.stringify({ schema: 1, current: 'bad1', said: [], binaries: { bad1: { ...good.binaries[k0], models: [null] }, bad2: { ...good.binaries[k0], aliases: { fable: { toString: 1 } } } } }));
    CAT._reset();
    let threw = null; try { CAT.boot({ dataDir: d3, event: ev, log: () => { } }); } catch (e) { threw = e; }
    ok(!threw && CAT.view() === null && ids().join() === SEED.map((r) => r.id).join(), 'a ledger entry with models [null], one with an alias object for a name: dropped at load — boot does not throw, the list is the seed (and the binary is read again at the next tick)');
    CAT._reset();
    // TIDY (acceptance r3, 1): the «said» set forgets nothing still true — 10 000 padding lines after the current ones, two
    // restarts: 0 repeats; a save leaves only lines that are still true
    const dS = path.join(dir, 'data'); const lf = path.join(dS, CAT.LEDGER);
    await CAT._landed(); const ledger0 = JSON.parse(fs.readFileSync(lf, 'utf8'));
    const pad = []; for (let k = 0; k < 10000; k++) pad.push(k % 2 ? `cli-unknown-model-price|claude-pad-${k}|{}|{}|catalog` : `pad-${k}|x`);
    fs.writeFileSync(lf, JSON.stringify({ ...ledger0, said: [...ledger0.said, ...pad] }));
    const nS = events.length;
    for (let r = 0; r < 2; r++) { CAT._reset(); CAT.boot({ dataDir: dS, event: ev, log: () => { } }); new UHM.UsageHistory({ dataDir: path.join(dir, 'uh'), homeDir: path.join(dir, 'uh') }); await note(cli900, '2.1.900'); }
    ok(events.length === nS, `10 000 padding lines after the current ones, two restarts: ${events.length - nS} line(s) said again (r3's load kept only the newest 2 000 and said 7 price lines again)`, JSON.stringify(events.slice(nS).map((x) => x.n)));
    CAT.apply(); // a save
    await CAT._landed(); const saidNow = JSON.parse(fs.readFileSync(lf, 'utf8')).said;
    ok(saidNow.length < 100 && !saidNow.some((k) => k.startsWith('pad-') || k.includes('claude-pad-')) && verdictOf(ledger0.said.every((k) => saidNow.includes(k) || !k.startsWith('cli-model-catalog-read|'))), `a save keeps only what is still true (${saidNow.length} lines: the kept builds, their models, the current disagreements) — the file is bounded by that`, String(saidNow.length));
    // …and a save BEFORE any price table has recomputed keeps every price line (unknown is not «ended»): the ledger loaded with
    // no reader fed, a save, THEN a usage-history built ⇒ 0 lines said again (主开发's mutant 2: the clause removed ⇒ all said again)
    await CAT._landed(); const priced = JSON.parse(fs.readFileSync(lf, 'utf8')).said.filter((k) => k.startsWith('cli-unknown-model-price|'));
    CAT._reset(); CAT._load(dS); CAT._saveNow();
    await CAT._landed(); const keptP = JSON.parse(fs.readFileSync(lf, 'utf8')).said.filter((k) => k.startsWith('cli-unknown-model-price|'));
    const nP = events.length;
    CAT.boot({ dataDir: dS, event: ev, log: () => { } }); new UHM.UsageHistory({ dataDir: path.join(dir, 'uh'), homeDir: path.join(dir, 'uh') });
    ok(priced.length > 0 && keptP.length === priced.length && events.length === nP, `a save before any price table reported keeps all ${priced.length} price line(s); the first recomputation after it says ${events.length - nP} again`, JSON.stringify({ priced: priced.length, kept: keptP.length, said: events.slice(nP).map((x) => x.d) }));
    // TIDY (2): an import never drops a typed row in silence — the rows the export marked as the catalog's are named
    fs.mkdirSync(path.join(dir, 'uh7', 'usage-history'), { recursive: true });
    const uh7 = new UHM.UsageHistory({ dataDir: path.join(dir, 'uh7'), homeDir: path.join(dir, 'uh7') });
    const rowT = (i, o) => ({ input: i, output: o, cacheWrite5m: i, cacheWrite1h: i, cacheRead: i / 10 });
    uh7.setPricing({ tiers: { opus: rowT(4, 20), 'haiku-5-5': rowT(0.1, 0.5), sonnet: rowT(3, 15) }, sources: { opus: { from: 'catalog' }, 'haiku-5-5': { from: 'catalog' }, sonnet: { from: 'you' } } });
    const disk7 = JSON.parse(fs.readFileSync(uh7.pricingFile, 'utf8'));
    const persist = fs.readFileSync(path.join(ROOT, 'src/routes/persistence.js'), 'utf8');
    ok(uh7.lastCatalogSkips().join() === 'haiku-5-5,opus' && disk7.tiers.sonnet.input === 3 && gateOf(/pricingSkipped = uh\?\.lastCatalogSkips\?\.\(\) \|\| \[\];/.test(persist)) && verdictOf(/not imported as yours — the export marked these as Claude Code's own prices: \$\{pricingSkipped\.slice\(0, 20\)\.join\(', '\)\}/.test(persist)), "an import skips the rows the export marked as the catalog's (opus, haiku-5-5) and SAYS them by key in the import's own summary; the person's own row (sonnet) is written");
    await note(cli900, '2.1.900');
  }

  console.log('§S the smaller laws (acceptance r1)');
  {
    env.AVAILABLE_MODELS.claude.push({ id: 'claude-served-once', label: 'Served once' }); // the passive ingest of a served model
    const nb = bcasts.length;
    await note(fakeCli({ version: '2.1.906', builtAt: '2026-12-07T00:00:00Z', catalog: NEW }), '2.1.906');
    ok(verdictOf(ids().includes('claude-served-once')), '(1) a catalog read keeps the rows that came from elsewhere (the passive ingest, the /v1/models fetch)');
    ok(bcasts.length - nb === 1 && bcasts[bcasts.length - 1].type === 'available-models-dirty', '(2) THE NOTIFY LAW: one recomputation = one `available-models-dirty` signal', JSON.stringify(bcasts.slice(nb)));
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/lib/app.js'), 'utf8');
    ok(gateOf(/const refreshAvailableModels = \(\) => fetchJson\('\/api\/available-models', \{ byItself: true \}\)\.then\(applyAvailableModels\);/.test(appSrc)) && verdictOf(/msg\.type === 'available-models-dirty'\) refreshAvailableModels\(\)/.test(appSrc)), '(2) …and the client applies the boot fetch and every signal through ONE function (Settings › default model, the session options)');
    const remote = CMC.remoteRows(env.AVAILABLE_MODELS.claude);
    const rIds = remote.map((r) => r.id);
    ok(!rIds.includes('claude-fable-6') && !rIds.includes('quill') && remote.find((r) => r.id === 'fable').label === 'fable' && gateOf(rIds.includes('claude-fable-5-2')) && verdictOf(remote.every((r) => r.context === undefined && r.resolves === undefined)), '(3) ANOTHER MACHINE: the shipped rows only, aliases plain, no size or mapping claimed — nothing this hub\'s catalog alone knows', JSON.stringify(rIds));
    const pm = fs.readFileSync(path.join(ROOT, 'src/routes/provider-models.js'), 'utf8'), ap = fs.readFileSync(path.join(ROOT, 'src/lib/app.js'), 'utf8');
    ok(gateOf(/models: host && !own \? CMC\.remoteRows\(m\.models\) : m\.models/.test(pm)) && gateOf(/menu\(backend, accountOfSession\(s\) \|\| \{ backend \}, s\.host \|\| null, hk\)/.test(pm)) && gateOf(/menu\(backend, null, host, hk\)/.test(pm)) && gateOf(/menu\(backend, a, host, hk\)/.test(pm)) && !/if \(s\.host/.test(pm) && verdictOf(/\$\{hostId \? `&host=\$\{encodeURIComponent\(hostId\)\}` : ''\}/.test(ap)), '(3) …through ONE `host` parameter on every door: a running conversation\'s machine and the New Session dialog\'s machine (no branch)');
    const css = fs.readFileSync(path.join(ROOT, 'public/style.css'), 'utf8'), uw = fs.readFileSync(path.join(ROOT, 'src/lib/usage-window.js'), 'utf8');
    ok(gateOf(/\.usage-price-scroll \{ max-width: 100%; overflow-x: auto;/.test(css)) && gateOf(/\.usage-price-src \{ color: var\(--text-dim\)/.test(css)) && verdictOf(/scroll\.className = 'usage-price-scroll'; scroll\.appendChild\(tbl\)/.test(uw)), '(4) the price table scrolls sideways on a phone (every column, Source included, reachable); the Source cell has its own rule');
    const rv = CMC.validateCatalog({ models: [{ id: 'claude-x-1', family: 'constructor', display_name: 'X' }, { id: 'claude-y-1', family: 'yy1', display_name: '<img src=x>' }, { id: 'claude-z-1', family: 'zz1', display_name: 'Z'.repeat(80) }], pricing_tiers: {}, aliases: { tostring: { default: 'claude-y-1' }, toString: { default: 'claude-y-1' } }, latest_per_family: { hasOwnProperty: 'claude-y-1' } });
    const codes = rv.refused.map((r) => `${r.id}:${r.field}:${r.code}`);
    ok(gateOf(codes.includes('claude-x-1:family:reserved-name')) && gateOf(codes.includes('hasOwnProperty:latest_per_family:reserved-name')) && verdictOf(codes.some((c) => /^toString:aliases:/.test(c))), '(5) a family / alias / key that is a built-in property name is refused by name', JSON.stringify(codes));
    ok(gateOf(codes.includes('claude-y-1:display_name:label-chars')) && verdictOf(codes.includes('claude-z-1:display_name:label-long')), '(6) a refused display_name is named for what it is: label-chars (markup / control) vs label-long');
  }

  console.log('§M the census — every model-keyed site has a row; every row: no release on an ordinary update, and by which road');
  {
    const C0 = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/cli-update-census.json'), 'utf8'));
    // the file is shared (an append union with lane cli-self-measure's keyedOn 'version' rows, read by test-cli-self-measure §8): this leg reads the MODEL rows
    const C = { ...C0, rows: C0.rows.filter((r) => r.keyedOn === 'model') };
    const GREP_CANDIDATES = 'fable|opus|sonnet|haiku|mythos|claude-|\\[1m|familyOf|1000000|200000|1e6|2e5'; // one prefilter for git grep (ERE) and the scan
    const KINDS = {
      'family-word': /(?:includes|startsWith|test|match|===|==)\s*\(?\s*['"/`](?:\\b)?(?:fable|opus|sonnet|haiku|mythos)\b/,
      'model-id-literal': /['"`]claude-(?:fable|opus|sonnet|haiku|mythos|3|4)[-a-z0-9.\[\]]*['"`]/,
      'one-m-suffix': /\\\[1m\\\]|'\[1m\]'|"\[1m\]"|\[1m\]\$/,
      'family-of': /\bfamilyOf(?:Model|ScopedBucket)\s*\(/,
      'context-claim': /\b(?:1000000|200000|1e6|2e5)\b.*(?:context|window|ctx)|(?:context|window|ctx).*\b(?:1000000|200000|1e6|2e5)\b/i,
      'family-key': /['"`](?:fable|opus|sonnet|haiku|mythos)(?:[-.][0-9a-z.]+)*(?:\[1m\])?['"`]|(?:^\s*|[{,]\s*)(?:fable|opus|sonnet|haiku|mythos)\s*:/,
    };
    // a file that holds none of the kinds' key words cannot hold a site: skipped before any line is split (the census's cost)
    const MAYBE = new RegExp(GREP_CANDIDATES); // `\[1m` (no closing bracket): the plain [1m] AND the escaped regex form \[1m\]
    const scan = (files) => { const hits = new Map(); for (const [rel, text] of files) if (MAYBE.test(text)) text.split('\n').forEach((l) => { const s = l.trim(); if (s.startsWith('//') || s.startsWith('*') || s.startsWith('/*')) return; for (const [k, re] of Object.entries(KINDS)) if (re.test(l)) hits.set(rel + '|' + k, (hits.get(rel + '|' + k) || 0) + 1); }); return hits; };
    // what is SOURCE = what git tracks (scripts/tracked-files.mjs): a generated bundle (data/bin/vibespace-agentd.js) is out of scope by construction
    // the candidates: `git grep -l` over the TRACKED files (the same scope as trackedFiles — a generated bundle is out by
    // construction), git doing the scan; every candidate is then judged line by line below
    const cand = new Set(execFileSync('git', ['-C', ROOT, 'grep', '-lE', GREP_CANDIDATES, '--', 'src', 'data/bin', 'server.js'], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 26 }).split('\n').filter(Boolean));
    const files = trackedFiles(ROOT, 'src', 'data/bin', 'server.js').filter((rel) => cand.has(rel)).filter((rel) => (/\.(c|m)?js$/.test(rel) || rel.startsWith('data/bin/')) && !/\/i18n-[a-z]+\.js$/.test(rel) && !/\.min\.js$/.test(rel) && !/\/vendor\//.test(rel)).map((rel) => [rel, fs.readFileSync(path.join(ROOT, rel), 'utf8')]);
    const hits = scan(files);
    const rowKeys = new Set(C.rows.filter((r) => r.match).map((r) => r.file + '|' + r.match));
    const unrowed = [...hits.keys()].filter((k) => !rowKeys.has(k)), dead = [...rowKeys].filter((k) => !hits.has(k));
    console.log(`  (the grep: ${hits.size} model-keyed sites in ${files.length} candidate files)`);
    ok(!unrowed.length, 'every model-keyed site in src/ has a census row', unrowed.join(', '));
    ok(!dead.length, 'no census row is dead (its site still exists)', dead.join(', '));
    const shape = C.rows.every((r) => typeof r.id === 'string' && r.id && fs.existsSync(path.join(ROOT, r.file)) && r.keyedOn === 'model' && r.needsReleaseOnOrdinaryUpdate === false && typeof r.road === 'string' && r.road.length > 10 && typeof r.suite === 'string' && fs.existsSync(path.join(ROOT, 'scripts', r.suite + '.mjs')));
    ok(gateOf(shape) && new Set(C.rows.map((r) => r.id)).size === C.rows.length, `every one of the ${C.rows.length} rows: {id, file, keyedOn, needsReleaseOnOrdinaryUpdate: false, road, suite} — no release of ours on an ordinary update`);
    const counted = C.rows.filter((r) => r.match), moved = counted.filter((r) => hits.get(r.file + '|' + r.match) !== r.sites);
    ok(!moved.length && verdictOf(counted.every((r) => Number.isInteger(r.sites) && r.sites > 0)), `every row's site count is the tree's (${counted.reduce((n, r) => n + r.sites, 0)} sites): a new site in an already-rowed file is judged again`, moved.map((r) => `${r.id} ${r.sites} → ${hits.get(r.file + '|' + r.match)}`).join(', '));
    const planted = scan([['src/planted.js', "const T = { 'claude-fable-6': { input: 6 } };\nif (m.includes('sonnet')) x();\nconst M = new Map([['fable-6', { input: 6 }], ['quill', {}]]);\nswitch (fam) { case 'fable': a(); }\n"], ['src/planted-rate.js', "const RATE = { opus: { input: 1 }, sonnet: { input: 2 } };\n"]]);
    red(['model-id-literal', 'family-word', 'family-key'].every((k) => planted.has('src/planted.js|' + k) && !rowKeys.has('src/planted.js|' + k)) && planted.has('src/planted-rate.js|family-key'), 'a new model-keyed table planted in src/ (an id-keyed row, a family-word branch, a Map on short ids, a switch on a family, an unquoted `{ opus: …, sonnet: … }` on ONE line) is a site with no row');
    const escaped = 'const core = (m) => String(m).replace(/\\s*\\[1m\\]$/, \'\');\n';
    red(MAYBE.test(escaped) && new RegExp(GREP_CANDIDATES).test(escaped) && scan([['src/planted-1m.js', escaped]]).has('src/planted-1m.js|one-m-suffix'), 'a file whose only model site is the ESCAPED [1m] regex passes both prefilters (git grep and the scan) and is a site: r3\'s cheaper census missed it');
    const anchorsSrc = files.find(([r]) => r === 'src/usage-anchors.js')[1], uhSrc = files.find(([r]) => r === 'src/usage-history.js')[1];
    const grown = scan([['src/usage-anchors.js', anchorsSrc + "\nif (m.includes('opus')) y();\n"], ['src/usage-history.js', uhSrc.replace("  'fable-5-2': {", "  'fable-6': { input: 6, output: 30, cacheWrite5m: 7.5, cacheWrite1h: 12, cacheRead: 0.6 },\n  'fable-5-2': {")]]);
    const rowOf = (k) => C.rows.find((r) => r.file + '|' + r.match === k);
    red(grown.get('src/usage-anchors.js|family-word') !== rowOf('src/usage-anchors.js|family-word').sites && grown.get('src/usage-history.js|family-key') !== rowOf('src/usage-history.js|family-key').sites, 'a new site in an already-rowed file (an `includes(\'opus\')` in usage-anchors; a `fable-6` row in DEFAULT_PRICING) moves its row\'s count — red');
  }
  // B-9dd0 (主开发 r321): a hub a SUITE boots asks no vendor for its model list — under VS_NO_REAL_CLI=1 the refusal stands in
  // FRONT of the request (an inherited ANTHROPIC_API_KEY never sends it to the vendor). The same call with the switch off is the
  // RED CONTROL: its one request is made — to a recording stand-in of https.request, never sent
  {
    const https = require('https'), asked = [], real = https.request;
    const saved = { sw: process.env.VS_NO_REAL_CLI, key: process.env.ANTHROPIC_API_KEY };
    https.request = (u) => { asked.push(String(u)); const rq = new (require('events'))(); rq.end = () => { }; return rq; };
    try {
      process.env.ANTHROPIC_API_KEY = 'standin-api-key';
      process.env.VS_NO_REAL_CLI = '1'; env.refreshAvailableModels(); const under = asked.length;
      delete process.env.VS_NO_REAL_CLI; env.refreshAvailableModels(); const off = asked.length - under;
      console.log(`  (B-9dd0: model-list requests — under VS_NO_REAL_CLI=1: ${under}; the switch off: ${off} — ${asked.join(', ') || 'none'})`);   // stale-pins: kept — this leg's own words
      ok(under === 0, 'B-9dd0: under VS_NO_REAL_CLI=1 the model list asks no vendor, an API key set (the refusal stands in front of the request)', asked.join(', '));
      ok(off === 1 && verdictOf(/^https:\/\/api\.anthropic\.com\/v1\/models\?/.test(asked[under] || '')), 'B-9dd0 RED CONTROL: the same call with the switch off makes its one request (the stand-in sees it — the zero above is the refusal\'s)', asked.join(', '));
    } finally {
      https.request = real;
      if (saved.sw === undefined) delete process.env.VS_NO_REAL_CLI; else process.env.VS_NO_REAL_CLI = saved.sw;
      if (saved.key === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = saved.key;
    }
  }
  console.log('§W B-574d (主开发 r4764): the ledger through the STORE WRITER — its seam: the file, the bytes, the name; a failed landing said once, the old file whole');
  {
    const CAT_FILE = path.join(ROOT, 'src/server/cli-model-catalog.js');
    // a stand-in writer: it records each hand-over (file, name, producer) and answers every landing as FAILED (a placed EIO)
    const standIn = () => { const seen = []; return { seen, dirty(f, o) { seen.push({ f, name: o && o.name, o }); },
      durable(f) { const last = [...seen].reverse().find((x) => x.f === f); if (!last) return Promise.resolve(true);
        try { last.o.onWritten && last.o.onWritten(false, Object.assign(new Error('EIO: the write refused (placed)'), { code: 'EIO' })); } catch { } return Promise.resolve(false); } }; };
    const writerLeg = async (Mod, tag) => {
      const dW = path.join(dir, 'data-writer-' + tag); fs.mkdirSync(dW, { recursive: true });
      const fileW = path.join(dW, Mod.LEDGER), OLD = JSON.stringify({ schema: 1, current: null, said: [], binaries: {} });
      fs.writeFileSync(fileW, OLD);
      const said = [], w = standIn();
      Mod._reset(); Mod._writer(w); Mod.boot({ dataDir: dW, event: () => { }, log: (l) => said.push(String(l)) });
      const led = Mod._load(dW);
      const a1 = await Mod._saveNow(), a2 = await Mod._saveNow();   // a burst of saves, every landing refused
      const mine = w.seen.filter((x) => x.f === fileW), bytes = mine.map((x) => x.o.produce());
      const out = { mine: mine.length, names: [...new Set(mine.map((x) => x.name))].join(), latest: bytes.length > 0 && bytes.every((b) => b === JSON.stringify(led)), a1, a2,
        said: said.filter((l) => /the ledger could not be written \(EIO\)/.test(l)).length, whole: fs.readFileSync(fileW, 'utf8') === OLD };   // `whole` cannot fail here (the stand-in never touches disk): the answer and the saying decide the leg
      Mod._writer(null); Mod._reset();
      return out;
    };
    const g = await writerLeg(CAT, 'real');
    ok(g.mine >= 2 && g.names === 'cli-model-catalog.write' && gateOf(g.latest) && g.a1 === false && g.a2 === false && g.said === 1 && verdictOf(g.whole),
      `the ledger's saves go to the writer by name (${g.names}, ${g.mine} hand-overs), each hands the LATEST state (the bytes equal the ledger in memory; that a burst becomes ONE write is the real writer's own property, src/store-writer.js, not shown at this seam), a failed landing answers false and is SAID ONCE (${g.said}), the old file stands whole`, JSON.stringify(g));
    const RED = mutantCopies('cunn-writer', ROOT).load('src/server/cli-model-catalog.js', anchored(fs.readFileSync(CAT_FILE, 'utf8'),
      "      onWritten: (ok, e) => { if (ok) { st.saveSaid = false; return; } if (e && e.code === 'EDROPPED') return; if (!st.saveSaid) {", "      onWritten: (ok, e) => { if (ok) { st.saveSaid = false; return; } if (e && e.code === 'EDROPPED') return; if (false) {", 'catalog-fail-cut'), 'catalog-fail-cut');
    const r = await writerLeg(RED, 'red');
    ok(r.said === 0 && r.a1 === false, 'RED CONTROL: the failure branch taken out — the failed landing is said by nobody', JSON.stringify(r));
    // 主开发 r4992: the save's ANSWER is the writer's landing passed through — a second red cuts that pass-through to a constant true
    const ANS = mutantCopies('cunn-answer', ROOT).load('src/server/cli-model-catalog.js', anchored(fs.readFileSync(CAT_FILE, 'utf8'),
      'return st.dataDir ? Promise.resolve(writer().durable(path.join(st.dataDir, LEDGER))) : Promise.resolve(true); }', 'return st.dataDir ? Promise.resolve(true) : Promise.resolve(true); }', 'catalog-answer-cut'), 'catalog-answer-cut');
    const r2 = await writerLeg(ANS, 'answer');
    ok(r2.a1 === true && r2.a2 === true, 'RED CONTROL: the landing\'s answer not passed through (a constant true) — a refused landing answers true', JSON.stringify(r2));
  }
} catch (e) { fail++; console.log('  ✗ the drill threw: ' + ((e && e.stack) || e)); }
console.log(fail ? `\n${fail} FAILED (${pass} passed, ${skip} skipped)` : `\nALL PASS (${pass}${skip ? `, ${skip} skipped` : ''})`);
process.exit(fail ? 1 : 0);
