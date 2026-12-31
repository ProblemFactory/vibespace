#!/usr/bin/env node
// HARNESS CONFORMANCE (S1 of docs/design-harness-plugins.md §2, 2.369.18):
// every registered harness runs the SAME assertions — descriptor shape,
// adapter interface (base methods + buildSessionArgs), normalizer duck
// contract, wrapper file + capability advert, store/locator, client META
// row + settings keys. This is the "twin-sets = 0 is a metric" law made
// mechanical: a third harness that misses a member fails HERE, not in a
// fleet incident. Unknown ids must fail loudly (never a claude fallback).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
// The mutation control's copy of src/ws-create.js is written OUTSIDE the tree
// (scripts/mutant-copy.mjs, `require` re-bound on line 1 to the real module's
// path). It used to be an un-ignored sibling (src/.ws-create-negctl-<pid>.js).
const MUTH = mutantCopies('harness-contract', REPO);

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

const { HARNESSES, harnessOf, harnessIds, chatHarnessIds, REQUIRED_DESCRIPTOR_KEYS } = require(path.join(REPO, 'src/harnesses/index.js'));
const { CREATE_RULES } = require(path.join(REPO, 'src/harness-config.js')); // the create rule's closed set (false | 'dir-exists' — lane hooks-create)
const { BackendAdapter } = require(path.join(REPO, 'src/adapters/base.js'));
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const { NORMALIZERS, createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const { capsOf, BACKEND_CAPS, worktreeCaps, worktreeRefusal, worktreeSpawnArgs, worktreePick, worktreeLatchWrite, NO_WORKTREE } = require(path.join(REPO, 'src/backend-caps.js'));
const { hasConsumer, PROTOCOLS } = require(path.join(REPO, 'src/server/stdout/index.js')); // S5: protocol → stdout consumer registry
const { BACKEND_META, backendFeatureCaps, worktreeCapsFor, worktreePick: clientWorktreePick, worktreeLatchWrite: clientWorktreeLatchWrite } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
const { HARNESS_SETTINGS, rowOf, rowsOfKind, checkTable } = require(path.join(REPO, 'src/harness-settings.js')); // PURE: the declared tables (design-harness-settings §8)

ok(harnessIds().length >= 3 && verdictOf(['claude', 'codex', 'shell'].every((id) => HARNESSES[id])), `registry carries the three built-in harnesses (${harnessIds().join(', ')})`);
let threw = false; try { harnessOf('gemini'); } catch { threw = true; }
ok(verdictOf(threw), 'an unknown harness id THROWS (never a claude fallback)');
ok(gateOf(createMessageManager('claude', 'x')) && verdictOf((() => { try { createMessageManager('gemini', 'x'); return false; } catch { return true; } })()), 'normalizer registry: known id works, unknown id throws');

const BASE_METHODS = ['formatChatInput', 'formatInterrupt', 'formatPermissionResponse', 'formatSetPermissionMode', 'formatSetModel', 'formatSetEffort', 'postInterrupt'];
const NORM_METHODS = ['onOp', 'processLive', 'convertHistory', 'convertHistoryAsync', 'tail', 'tailWindow', 'slice', 'turnMap']; // tailWindow = the attach slab (src/text-window.js, perf lane A)
const registry = createAdapterRegistry({ claudeCmd: 'claude', codexCmd: 'codex', codexSandboxSupported: true, chatWrapper: '/w/chat', codexChatWrapper: '/w/codex', acpWrapper: '/w/acp', acpCommands: { opencode: '/usr/bin/opencode' }, ptyWrapper: '/w/pty', buffersDir: '/b' });

for (const id of harnessIds()) {
  const h = HARNESSES[id];
  console.log(`— ${id}`);
  ok(verdictOf(REQUIRED_DESCRIPTOR_KEYS.every((k) => k in h)), `${id}: descriptor declares ${REQUIRED_DESCRIPTOR_KEYS.join('/')}`);
  ok(h.caps === capsOf(id) && h.caps === BACKEND_CAPS[id], `${id}: caps ARE the backend-caps row (one source)`);
  // lane artifacts-model: THE DELIVERABLE HOOK — a reader (record → [{path, op, bytes, id}]) or null (= never produces);
  // a reader answers every record shape with an array (a foreign / empty record → []), never a throw
  {
    const of = h.artifactsOf;
    const FOREIGN = [null, {}, { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: {} }] } }, { type: 'response_item', payload: { name: 'apply_patch', type: 'function_call', arguments: '{' } }, { kind: 'update', update: { sessionUpdate: 'tool_call', content: [{ type: 'diff' }] } }];
    ok('artifactsOf' in h && (of === null || (typeof of === 'function' && verdictOf(FOREIGN.every((r) => { try { const o = of(r); return Array.isArray(o) && o.length === 0; } catch { return false; } })))), `${id}: declares artifactsOf (${of === null ? 'null — never produces' : 'a reader: [] on a foreign record, never a throw'})`);
    if (of === null) { const reg = require(path.join(REPO, "src/server/artifact-registry.js")); const N2 = require(path.join(REPO, "src/normalizers.js")); const s = { backend: id, _historyLoaded: true }; ok(reg.observe(s, { type: 'assistant', message: { content: [{ type: 'tool_use', id: 't', name: 'Write', input: { file_path: '/x.md' } }] } }) === 0 && !s._artifacts && N2.artifactDeriveOpts({ backend: id }) === null, `${id}: a null hook is PROVEN never to produce (the live consumer and the rebuild both skip it)`); }
  }
  // B-e243 (lane lg-providers, 主开发 r12733): THE VENDOR's REFUSAL OF A MODEL — each built-in DECLARES its measured reader or null (NOT
  // MEASURED); a reader answers every foreign record with none, never a throw (src/harnesses/model-refusals.js; the core src/model-refusal.js)
  {
    const rf = h.refusalOf;
    const FOREIGN = [null, {}, { type: 'result', is_error: true, result: 'API Error: 500' }, { error: 'unexpected status 500' }, 'model_not_found'];
    ok('refusalOf' in h && (rf === null || (typeof rf === 'function' && verdictOf(FOREIGN.every((r) => { try { return rf(r) === null; } catch { return false; } })))), `${id}: declares refusalOf (${rf === null ? 'null — NOT MEASURED' : 'a reader: none on a foreign record'})`);
  }
  // row B-c19d: HOW ITS PROGRAM SAYS THAT A COMPACTION ENDED: each declares its reader ({words, of}) or null (it says none, or another road hears it); a reader answers every foreign record with none, never a throw
  {
    const cs = h.compactionSaid, FOREIGN = [null, {}, { type: 'event_msg' }, { type: 'event_msg', payload: { type: 'context_compacted', source: 'rpc', item_id: 'x' } }, { type: 'control_response' }, { type: 'control_response', response: { subtype: 'success', request_id: 'vsf-1', response: { rewound: true } } }, { type: 'event_msg', payload: { type: 'rewind_answer', request_id: 'x', refused: 'queued' } }, { type: 'acp', kind: 'update' }, { type: 'acp', kind: 'update', update: { sessionUpdate: 'compaction_update', status: 'in_progress', compactionId: 'x' } }];
    ok('compactionSaid' in h && (cs === null || (cs.words.length > 0 && typeof cs.of === 'function' && verdictOf(FOREIGN.every((r) => { try { return cs.of(r) === null; } catch { return false; } })))), `${id}: declares compactionSaid (${cs === null ? 'null' : 'a reader: none on a foreign record'})`);
  }
  const ad = registry.get(id);
  ok(ad instanceof BackendAdapter && ad instanceof h.Adapter, `${id}: adapter registry instantiates the descriptor's Adapter`);
  if (h.kind === 'chat') {
    for (const m of BASE_METHODS) ok(typeof ad[m] === 'function', `${id}: adapter implements ${m}`);
    ok(typeof ad.buildSessionArgs === 'function', `${id}: adapter implements buildSessionArgs (required by ws-create, undeclared in base.js)`);
    const spec = ad.buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: 'default' });
    ok(gateOf(spec) && typeof spec.cmd === 'string' && gateOf(Array.isArray(spec.args)) && typeof spec.wrapper === 'string' && spec.mode === 'chat' && gateOf(spec.env) && typeof spec.env === 'object', `${id}: buildSessionArgs({mode:'chat'}) → {cmd,args,wrapper,cwd,mode,env}`);
    const mm = new h.Normalizer('contract');
    for (const m of NORM_METHODS) ok(typeof mm[m] === 'function', `${id}: normalizer implements ${m}`);
    ok(gateOf(Array.isArray(mm.listeners)) && typeof mm.total === 'number' && verdictOf(Array.isArray(mm.messages)), `${id}: normalizer exposes listeners/total/messages`);
    ok(typeof mm.injectPeerCard === 'function', `${id}: normalizer renders peer/notification cards (injectPeerCard)`);
    ok(NORMALIZERS[id] === h.Normalizer, `${id}: normalizer registry row is the descriptor's Normalizer`);
    ok(verdictOf(fs.existsSync(path.join(REPO, h.wrapper))), `${id}: wrapper file exists (${h.wrapper})`);
    const w = fs.readFileSync(path.join(REPO, h.wrapper), 'utf8');
    ok(verdictOf(/caps\s*[:=]\s*\{/.test(w)), `${id}: wrapper adverts a caps object in its sidecar meta`);
    ok(gateOf(h.store) && typeof h.store.locate === 'function', `${id}: store declares locate (where the conversation lives; transcript-service / incident read it)`);
    // SETTINGS TABLE (design-harness-settings §8): the descriptor's `settings` IS
    // the PURE table by identity (like caps), and the two knobs every chat
    // harness needs are ROWS of it — the schema DERIVES its section from this
    // object, so a source-text grep (the old pin) would have let a register()ed
    // harness through with no rows at all.
    ok(typeof h.settingsPrefix === 'string' && h.settings === HARNESS_SETTINGS[h.settingsPrefix], `${id}: settings ARE the PURE table HARNESS_SETTINGS.${h.settingsPrefix} (identity)`);
    ok(!!rowOf(h.settings, 'defaultModel') && !!rowOf(h.settings, 'defaultPermissionMode'), `${id}: table declares defaultModel + defaultPermissionMode rows`);
    ok(gateOf(h.inject) && gateOf(['hooks', 'wrapper', 'acp'].includes(h.inject.kind)) && typeof h.inject.sessionStartHonoured === 'boolean' && verdictOf(Array.isArray(h.inject.hookEvents)), `${id}: declares its context-injection strategy (${h.inject?.kind}, sessionStartHonoured=${h.inject?.sessionStartHonoured})`);
    if (h.inject?.hookFile) ok(typeof h.inject.hookFile.file === 'function' && typeof h.inject.hookFile.file() === 'string' && verdictOf(CREATE_RULES.includes(h.inject.hookFile.createIfMissing)), `${id}: hook file declaration is well-formed (${h.inject.hookFile.file()}, create rule ${JSON.stringify(h.inject.hookFile.createIfMissing)})`);
    ok(typeof h.caps.streamProtocol === 'string', `${id}: caps name a stream protocol (${h.caps.streamProtocol})`);
    ok(verdictOf(hasConsumer(h.caps.streamProtocol)), `${id}: its stream protocol has a registered stdout consumer (src/server/stdout/index.js: ${h.caps.streamProtocol}) — the descriptor NAMES it, the registry RESOLVES it (S5)`);
    ok(!('stdout' in h) && !('stream' in h), `${id}: no stdout/stream twin on the descriptor — caps.streamProtocol is the ONE source of truth`);
  }
  const meta = BACKEND_META[id];
  ok(gateOf(meta) && meta.id === id && gateOf(meta.label) && verdictOf(meta.badgeClass), `${id}: client BACKEND_META row exists`);
  if (h.kind === 'chat') ok(gateOf(Array.isArray(meta.fallbackModels)) && (meta.fallbackModels.length > 0 || meta.modelsFromAgent === true) && verdictOf(meta.caps), `${id}: client META carries fallbackModels (or modelsFromAgent) + feature caps`);
}
ok(verdictOf(Object.keys(BACKEND_META).every((id) => HARNESSES[id])), 'every client META row has a server harness (no client-only backend)');
// lane antigravity-harness (its RED row): a descriptor that drops ONE required row is refused — by the registry's own
// validate() (what loading a built-in runs) AND by this suite's per-harness check above.
{
  const { validate } = require(path.join(REPO, 'src/harnesses/index.js'));
  const g = HARNESSES.antigravity;
  for (const k of REQUIRED_DESCRIPTOR_KEYS) {
    const copy = { ...g }; delete copy[k];
    let msg = ''; try { validate(copy); } catch (e) { msg = e.message; }
    ok(!REQUIRED_DESCRIPTOR_KEYS.every((r) => r in copy) && verdictOf(/is missing|lowercase slug/.test(msg)), `RED control: antigravity without its "${k}" row is refused (${msg.slice(0, 90)})`);
  }
  let whole = ''; try { validate({ ...g }); } catch (e) { whole = e.message; }
  ok(!whole, 'POSITIVE control: the whole antigravity descriptor validates', whole);
  const o = HARNESSES.opencode, says = (compactionSaid) => { try { validate({ ...o, compactionSaid }); return ''; } catch (e) { return e.message; } }, shapes = [() => null, { of: () => null }, { words: [], of: () => null }, { words: ['x'] }, 'x'].map(says);
  ok(gateOf(!says(o.compactionSaid) && !says(null)) && verdictOf(shapes.every((m) => /compactionSaid must be/.test(m))), 'a reader of its compactions in any other shape than {words, of} is refused as it registers (live it would throw on every record), and its own and null are taken', shapes);
}
// ── THE PREDICTION ADAPTER (lane usage-predict pick 3, 2026-11-15; the owner: «把预测系统做成通用的adapter接在不同的账号来源上»): every
// harness declares `quota.predict` — its adapter's NAME, or `{ none: '<why>' }`. The registry checks the name's shape (it runs on
// the device agent too, which carries no prediction code — 主开发 2026-11-17); the hub resolves each name in ONE module,
// src/harnesses/predict-adapters.js (checkRegistry at the hub's boot), which the estimator's core reaches WITHOUT the registry.
{
  const UP = require(path.join(REPO, 'src/usage-predict.js'));
  const PA = require(path.join(REPO, 'src/harnesses/predict-adapters.js'));
  const { validate } = require(path.join(REPO, 'src/harnesses/index.js'));
  const ids = harnessIds();
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  const rows = ids.map((id) => { const p = HARNESSES[id]?.quota?.predict; return { id, p, errs: [...H.predictShapeErrs(p), ...PA.checkRegistry([HARNESSES[id]])] }; });
  ok(verdictOf(rows.every((r) => !r.errs.length)), `predict: every harness declares it — an adapter's name, resolved and checked on the hub, or { none } (${rows.map((r) => r.id + '=' + (typeof r.p === 'string' ? r.p : 'none')).join(' · ')})`, JSON.stringify(rows.filter((r) => r.errs.length)));
  const pr = (id) => { const p = HARNESSES[id]?.quota?.predict; return typeof p === 'string' ? PA.adapterOf(p)?.prior : undefined; };
  ok(gateOf(pr('claude')) && pr('claude').sevenDay > 0 && pr('claude').fiveHour > 0 && verdictOf(pr('claude').classes5h), 'predict: Claude states its measured prior (5h, 7d, its caps) and its 5h class priors');
  ok(verdictOf(['codex', 'antigravity'].every((id) => pr(id) && typeof pr(id).none === 'string' && pr(id).none.length > 10)), 'predict: codex and Antigravity declare NO prior, and say why (learn first)');
  ok(gateOf(rows.filter((r) => r.p && r.p.none).every((r) => !(r.id in PA.ADAPTERS))) && verdictOf(rows.filter((r) => typeof r.p === 'string').every((r) => r.p === r.id && PA.adapterOf(r.p) !== null)),
    'predict: every source that predicts NAMES its own adapter (the core\'s binding, predict-adapters, by the same name); a source that states no quota has no row', JSON.stringify(rows.map((r) => [r.id, r.p])));
  const g = HARNESSES.claude;
  const bad = [[{ ...g, quota: { ...g.quota, predict: undefined } }, 'no predict'], [{ ...g, quota: { ...g.quota, predict: 'Claude adapter!' } }, 'a name that is no name'],
    [{ ...g, quota: { ...g.quota, predict: { unit: 'usd-api', prior: { sevenDay: 5 } } } }, 'the adapter object itself (the shape before: it would carry its code into the device bundle)'], [{ ...g, quota: { ...g.quota, predict: { none: '' } } }, 'a none that says no why']];
  for (const [copy, what] of bad) { let msg = ''; try { validate(copy); } catch (e) { msg = e.message; } ok(verdictOf(/quota\.predict/.test(msg)), `RED control: a descriptor with ${what} is refused at registration (${msg.slice(0, 90)})`); }
  // the HUB's check: a well-shaped name no hub adapter answers passes the registry (the device cannot know) and is said by checkRegistry
  let unk = ''; try { validate({ ...g, quota: { ...g.quota, predict: 'nosuch' } }); } catch (e) { unk = e.message; }
  const unkHub = PA.checkRegistry([{ id: 'claude', quota: { ...g.quota, predict: 'nosuch' } }]);
  ok(!unk && unkHub.length === 1 && gateOf(/names 'nosuch', which no hub adapter answers/.test(unkHub[0])) && PA.checkRegistry(ids.map((id) => HARNESSES[id])).length === 0,
    'predict: a name no hub adapter answers passes the registry (the device checks the shape) and the hub\'s check says it by name; the built-ins all resolve', JSON.stringify([unk.slice(0, 80), unkHub]));
  // the hub's boot: harness-config-sync is created once by server.js with the registry — a built-in naming no adapter stops it by name
  const HCS = require(path.join(REPO, 'src/server/harness-config-sync.js'));
  const mkHcs = (harnesses) => { try { HCS.create({ serverSetting: () => undefined, harnesses, adapterRegistry: null, activeSessions: new Map(), log: () => { }, warn: () => { } }); return ''; } catch (e) { return e.message; } };
  const realH = require(path.join(REPO, 'src/harnesses/index.js'));
  const wrongH = { ...realH, list: () => realH.list().map((h) => (h.id === 'claude' ? { ...h, quota: { ...h.quota, predict: 'nosuch' } } : h)) };
  const okBoot = mkHcs(realH), badBoot = mkHcs(wrongH);
  ok(!okBoot && verdictOf(/^prediction adapters: claude: quota\.predict names 'nosuch', which no hub adapter answers/.test(badBoot)),
    'predict: the hub checks every built-in name at its boot (harness-config-sync, created by server.js) — the built-ins pass; a built-in naming no adapter stops it by name', JSON.stringify([okBoot.slice(0, 80), badBoot.slice(0, 120)]));
  // a CONTRIBUTED harness (a plugin written before the member) may omit it — read as none; one it declares is checked
  let cOmit = ''; try { validate({ id: 'made-plugin', quota: { ...g.quota, predict: undefined } }, { full: false }); } catch (e) { cOmit = e.message; }
  let cBad = ''; try { validate({ id: 'made-plugin', quota: { ...g.quota, predict: { unit: 'credits', prior: { none: 'x y' } } } }, { full: false }); } catch (e) { cBad = e.message; }
  ok(!cOmit && verdictOf(/quota\.predict — missing — name the adapter/.test(cBad)), 'predict: a contributed harness that omits it registers (read as none); a malformed one is refused all the same', JSON.stringify([cOmit.slice(0, 80), cBad.slice(0, 80)]));
  // CONFORMANCE per source: the same made pair, learned under each source's own prior — Claude's rate leans on its prior;
  // a source with none learns only from its own pairs (no rate under $1 of cost)
  const E = require(path.join(REPO, 'src/usage-estimator.js'));
  const T = 4102444800000, a0 = { fetchedAt: T, source: 'statusline', sevenDay: { u: 0.10, resetsAt: T / 1000 + 5 * 86400 } };
  const a1 = { fetchedAt: T + 3600e3, prevFetchedAt: T, source: 'statusline', sevenDay: { u: 0.101, resetsAt: T / 1000 + 5 * 86400 }, costSince: { total: 0.5, byFamily: {} } };
  const conf = Object.keys(PA.ADAPTERS).map((src) => { const key = src === 'claude' ? 'org:made' : src + ':acct:made'; const pri = UP.priorsForIdentity(key); const r = E.learnRates([a0, a1], { priors: pri }); return { src, prior: pri ? pri.sevenDay : null, rate: r.sevenDay ? r.sevenDay.priorFullUsd : 'none' }; });
  ok(verdictOf(conf.every((c) => (c.src === 'claude' ? c.prior === pr('claude').sevenDay && c.rate === pr('claude').sevenDay : c.prior === null && c.rate === 'none'))),
    `predict CONFORMANCE: one made pair per source — Claude learns beside its own prior, codex and Antigravity learn from nothing but their pairs (${JSON.stringify(conf)})`);
}
// ── the caps MIRROR (design-harness-features §6 landing discipline): a caps row
// the client also carries must be BYTE-IDENTICAL to the server's, and a row the
// client carries ALONE is how §2.13's `review` drifted (client had it, server
// never did, so nothing could disagree). Deep-compared per row, per backend.
{
  const MIRRORED = ['permissionRules', 'responseStyle', 'inputModes'];  // rows both tiers carry
  const norm = (v) => JSON.stringify(v, Object.keys(v || {}).sort());
  // A caps-LESS client row is deliberate for a backend with no agent (`shell`
  // carries no caps object at all, so every chrome gate reads the all-false
  // fallback). Those are asserted through the fallback below, not row by row.
  const mirroredIds = Object.keys(BACKEND_META).filter((id) => BACKEND_META[id].caps);
  for (const row of MIRRORED) {
    for (const id of mirroredIds) {
      const server = capsOf(id)[row], client = BACKEND_META[id].caps[row];
      ok(server !== undefined && client !== undefined && norm(server) === norm(client),
        `${id}: client META caps.${row} mirrors the server backend-caps row exactly`,
        `server=${JSON.stringify(server)} client=${JSON.stringify(client)}`);
    }
    // …and the row cannot be a client-only invention (the §2.13 drift shape)
    ok(verdictOf(Object.keys(BACKEND_CAPS).every((id) => BACKEND_CAPS[id][row] !== undefined)),
      `every SERVER harness row declares ${row} (a client-only caps row is how \`review\` drifted)`);
  }
  const { backendFeatureCaps } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  // shell / an unknown id: both tiers must land on the SAME all-false row, or a
  // surface would offer a no-agent session something no server rung can answer.
  for (const id of ['shell', 'nope-not-a-backend']) {
    ok(norm(backendFeatureCaps(id).permissionRules) === norm(capsOf(id).permissionRules) && capsOf(id).permissionRules.source === null,
      `${id}: the all-false permissionRules row reads identically on both tiers (chrome shows nothing it cannot do)`,
      `server=${JSON.stringify(capsOf(id).permissionRules)} client=${JSON.stringify(backendFeatureCaps(id).permissionRules)}`);
  }
  ok(!BACKEND_META.shell.caps, 'shell carries NO client caps object on purpose — its chrome resolves through the all-false fallback');
}
// ── THE QUEUE IS A CLAIM, SO IT MUST BE RE-STATABLE (2026-09-09) ───────────
// A queue publication is a stdout record and every wrapper that owns a queue
// keeps its stdout in a RING (MAX_BUFFER, head-dropped), so a server that
// restarts rebuilds a normalizer that has never seen one: its `queue: []` is a
// GUESS, byte-identical whether the wrapper's queue is empty or holds 25 items.
// Every harness that declares a queue therefore owes THREE things — the ask
// (adapter), the answer (wrapper verb) and the per-PROCESS advert the server
// gates the ask on. This is the conformance row, so a FOURTH harness that
// declares queueVerbs and forgets one fails HERE, not in a fleet report.
for (const id of chatHarnessIds()) {
  const verbs = capsOf(id).inputModes?.queueVerbs || [];
  const ad = registry.get(id);
  const w = fs.readFileSync(path.join(REPO, HARNESSES[id].wrapper), 'utf8');
  if (!verbs.length) {
    // a harness with no queue of its own publishes nothing, so there is
    // nothing to re-state — and the adapter must REFUSE rather than format a
    // frame its wrapper would drop (the accept-and-ignore failure of 2.361.4).
    let threw = '';
    try { ad.formatQueueResync(); } catch (e) { threw = e.message; }
    ok(!!threw, `${id}: declares NO queue verbs ⇒ formatQueueResync REFUSES with a reason (${threw})`);
    continue;
  }
  let frame = null, err = '';
  try { frame = JSON.parse(ad.formatQueueResync()); } catch (e) { err = e.message; }
  ok(gateOf(frame) && frame.type === 'queue-resync' && Object.keys(frame).length === 1,
    `${id}: adapter formats the resync ASK as a bare {type:'queue-resync'} frame (no id, no text ⇒ no size gate to get wrong)`, err || JSON.stringify(frame));
  ok(verdictOf(/(?:msg|parsed)\.type === 'queue-resync'|case 'queue-resync'/.test(w)),
    `${id}: its wrapper SERVES the verb (${path.basename(HARNESSES[id].wrapper)})`);
  ok(verdictOf(/queueResync:\s*true/.test(w)),
    `${id}: …and ADVERTS it in the sidecar it writes — the per-PROCESS gate, because a wrapper spawned before the verb either drops the frame silently (codex) or answers it with a VISIBLE error card (ACP)`);
  // STOP PUTS THE DROPPED QUEUE BACK (owner 2026-10-24, lane stop-refills-composer): a harness that owns a queue drops it
  // on Stop — so its wrapper owes the ONE `queue_dropped` record (the person's rows, through the byte-identical twin)
  // the server's door writes back into the composer. Claude too since 2.369.354 (lane claude-wrapper-queue): MEASURED on
  // 2.1.308 the CLI's own queue RAN a queued frame right after the interrupt, so its wrapper now holds the frame itself.
  // (claude since 2.369.361: `{ ...droppedRecordFor(…), kept }` — the twin's payload plus the count of frames handed to
  // the stopped turn, lane claude-steer-inject; acceptance r2: `kept, keptIds, landed, landedIds` — EACH handed frame's
  // fate, the literal spread over its own lines)
  ok(gateOf(/function droppedRecordFor\(rows, \{ dropId, turnId \} = \{\}\) \{/.test(w)) && verdictOf(/(record|emitTaskEvent)\('queue_dropped', (?:\{\s*\.\.\.)?droppedRecordFor\(/.test(w)),
    `${id}: a queue harness's wrapper emits ONE queue_dropped record on Stop (the put-back) through its droppedRecordFor twin (${path.basename(HARNESSES[id].wrapper)})`);
}
// …and the server READS that advert (wrapperCaps is the ONE reader of a
// wrapper's own file; a caps flag nothing surfaces is a fix that never landed).
{
  const { wrapperCaps } = require(path.join(REPO, 'src/server/wrapper-files.js'));
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-hc-qr-'));
  fs.writeFileSync(path.join(d, 'sess-new.json'), JSON.stringify({ caps: { inputQueue: true, queueResync: true } }));
  fs.writeFileSync(path.join(d, 'sess-old.json'), JSON.stringify({ caps: { inputQueue: true } }));
  // a socket NO live process carries (ci358-reds): the fixture's '/x' sat inside 62 live wrappers' paths on the lanes' box, and
  // the /proc fallback read one of THEIR sidecars as the missing session's — the check was red on every tree there
  const none = path.join(d, 'no-such.sock');
  ok(wrapperCaps(d, 'sess-new', none).queueResync === true, 'wrapperCaps surfaces queueResync from a REAL sidecar file');
  ok(wrapperCaps(d, 'sess-old', none).queueResync === false, '…and a wrapper predating the verb reads FALSE (never inherited from inputQueue)');
  ok(wrapperCaps(d, 'sess-missing', none).queueResync === false, '…and an unreadable sidecar (a REMOTE wrapper: its file is on ITS machine) is FALSE — unknown is never "yes"');
  // THE SOCKET IS A WORD (ci358-reds): a fake /proc holding ONE stranger — a dtach master whose cmdline CONTAINS '/x' (its
  // socket <d>/x/cw-other) and whose sidecar adverts queueResync — never answers for another session's socket
  const proc = path.join(d, 'proc'), other = path.join(d, 'x');
  fs.mkdirSync(path.join(proc, '4242'), { recursive: true }); fs.mkdirSync(other, { recursive: true });
  fs.writeFileSync(path.join(other, 'cw-other.json'), JSON.stringify({ caps: { inputQueue: true, queueResync: true } }));
  fs.writeFileSync(path.join(proc, '4242', 'comm'), 'dtach\n'); fs.writeFileSync(path.join(proc, '4242', 'stat'), '4242 (dtach) S 1 4242 4242 0 -1 0\n');   // its name and its state are asked first (B-6bb9)
  fs.writeFileSync(path.join(proc, '4242', 'cmdline'), ['dtach', '-c', path.join(other, 'cw-other'), '-E', '-r', 'none', process.execPath, path.join(REPO, 'data/bin/chat-wrapper.js'), path.join(other, 'cw-other.buf'), path.join(other, 'cw-other.json'), ''].join('\0'));
  ok(wrapperCaps(d, 'sess-missing', '/x', { procDir: proc }).queueResync === false, '…and a dtach master whose cmdline merely CONTAINS the socket path is a stranger: its sidecar is never read (the socket is the word after `dtach -c`)');
  ok(wrapperCaps(d, 'sess-missing', path.join(other, 'cw-other'), { procDir: proc }).queueResync === true, '…while the master whose socket word IS the path is found (the 2.339.2 counter-collision road still reads its sidecar)');
  { // RED CONTROL: the substring match put back in a copy reads the stranger's sidecar for '/x'
    const src = fs.readFileSync(path.join(REPO, 'src/server/wrapper-files.js'), 'utf8');
    const NEW = "c >= 0 && argv[c + 1] === sockPath && /(chat|acp)-wrapper\\.js/.test(cmd) ?";
    const OLD = "cmd.includes(sockPath) && cmd.includes('dtach\\0-c\\0') && /(chat|acp)-wrapper\\.js/.test(cmd) ?";
    const mut = editAnchor(editAnchor(editAnchor(editAnchor(editAnchor(src, NEW, OLD, "src/server/wrapper-files.js"), "require('../turn-state.js')", `require(${JSON.stringify(path.join(REPO, 'src/turn-state.js'))})`, "src/server/wrapper-files.js"), "require('../backend-caps.js')", `require(${JSON.stringify(path.join(REPO, 'src/backend-caps.js'))})`, "src/server/wrapper-files.js"), "require('../channel-groups.js')", `require(${JSON.stringify(path.join(REPO, 'src/channel-groups.js'))})`, "src/server/wrapper-files.js"), "require('../cli-identity.js')", `require(${JSON.stringify(path.join(REPO, 'src/cli-identity.js'))})`, "src/server/wrapper-files.js");   // B-60a0 U2: the jump's levels' one list
    const file = path.join(d, 'wrapper-files-substring.js');
    fs.writeFileSync(file, editAnchor(mut, "require('./browser-env-line.js')", `require(${JSON.stringify(path.join(REPO, 'src/server/browser-env-line.js'))})`, "src/server/wrapper-files.js"));
    const red = mut.includes(OLD) && !mut.includes(NEW) ? require(file).wrapperCaps(d, 'sess-missing', '/x', { procDir: proc }) : null;
    ok(!!red && red.queueResync === true, 'CONTROL: the substring match put back in a copy reads the STRANGER\'s sidecar for \'/x\' (queueResync true from cw-other.json)', red ? red.reason : 'the swap anchor moved');
  }
  fs.rmSync(d, { recursive: true, force: true });
}
ok(chatHarnessIds().join(',') === 'claude,codex,opencode,antigravity', `chat-capable harnesses: ${chatHarnessIds().join(',')}`);

// ── HARNESS SETTINGS TABLES (docs/design-harness-settings.zh.md §8, 2026-09-20) ──
// The table is DATA joined to the descriptor by identity; what makes it TRUE
// is (a) the validator passing WITH the descriptor's context, (b) the file
// objects being one spelling (inject.hookFile ∈ configFiles by identity, and
// every configFiles.<id>.rel being the table's own array), and (c) SPAWN
// CONFORMANCE: every `apply.kind==='spawn'` row, driven into the adapter with
// a non-default value, must CHANGE the spawn (args/env — inline --settings
// JSON rides args). A declared row nobody consumes is red here, and the
// synthetic negative control proves the checker can say no.
console.log('— settings tables');
{
  const probeValue = (row) => {
    if (row.type === 'boolean') return !row.default;
    if (row.type === 'number') return (row.default || 0) + 1;
    if (row.type === 'enum') { const o = (row.options || []).find((x) => x.value !== row.default && x.value !== ''); return o ? o.value : 'probe-value'; }
    return 'probe-value';
  };
  const viaProbe = (row) => (row.apply.via === 'extraArgs' ? ['--vs-probe-flag'] : row.apply.via === 'model' && probeValue(row) === 'probe-value' ? 'probe-model' : probeValue(row));
  const spawnOf = (ad, opts) => { const s = ad.buildSessionArgs(opts); return JSON.stringify({ args: s.args, env: s.env || {} }); };
  const spawnRowConsumed = (ad, row) => {
    const modes = row.apply.mode ? [row.apply.mode] : ['chat', 'terminal'];
    return modes.some((mode) => {
      const base = { cwd: '/tmp', mode, permissionMode: 'default', settings: {} };
      const probe = row.apply.via ? { ...base, [row.apply.via]: viaProbe(row) } : { ...base, settings: { [row.key]: probeValue(row) } };
      return spawnOf(ad, base) !== spawnOf(ad, probe);
    });
  };
  for (const id of harnessIds()) {
    const h = HARNESSES[id];
    if (!h.settingsPrefix) { ok(h.settings === null && gateOf(h.configFiles) && Object.keys(h.configFiles).length === 0, `${id}: no settings prefix ⇒ settings null, no config files`); continue; }
    const adapterHas = (verb) => typeof h.Adapter.prototype[verb] === 'function';
    const errs = checkTable(h.settings, { settingsPrefix: h.settingsPrefix, configFiles: h.configFiles, adapterHas, wordsApart: true });   // B-82b8: a built-in table's words live apart (judged by the census below)
    ok(errs.length === 0, `${id}: checkTable passes with the descriptor's context`, errs.join('; '));
    for (const [fid, spec] of Object.entries(h.configFiles || {})) ok(spec.rel === h.settings.files[fid].rel && typeof spec.file === 'function' && verdictOf(CREATE_RULES.includes(spec.createIfMissing)), `${id}: configFiles.${fid}.rel IS the table's rel array (one spelling) + file()/createIfMissing ∈ ${JSON.stringify(CREATE_RULES)}`);
    if (h.inject && h.inject.hookFile) ok(verdictOf(Object.values(h.configFiles).includes(h.inject.hookFile)), `${id}: inject.hookFile IS one of configFiles (identity — the hook entries and the managed keys share the file object)`);
    for (const row of rowsOfKind(h.settings, 'cli-config')) ok(!!h.configFiles[row.apply.file] && h.configFiles[row.apply.file].writable !== false, `${id}: cli-config row ${row.key} targets a declared writable file (${row.apply.file})`);
    const ad = registry.get(id);
    for (const row of rowsOfKind(h.settings, 'spawn')) ok(verdictOf(spawnRowConsumed(ad, row)), `${id}: spawn row ${row.key} CHANGES the spawn when set (${row.apply.via || 'opts.settings.' + row.key})`);
    for (const row of rowsOfKind(h.settings, 'spawn').filter((r) => r.apply.live)) ok(typeof ad[row.apply.live] === 'function', `${id}: live verb ${row.apply.live} (row ${row.key}) is an adapter method`);
  }
  ok(!spawnRowConsumed(registry.get('claude'), { key: 'nobodyReadsMe', type: 'boolean', default: false, apply: { kind: 'spawn', how: 'nothing' } }), 'NEGATIVE CONTROL: a synthetic spawn row nobody consumes is caught (the checker can say no)');
  ok(verdictOf(spawnRowConsumed(registry.get('claude'), rowOf(HARNESS_SETTINGS.claude, 'brief'))), 'POSITIVE CONTROL: claude.brief flips --brief');
  ok(verdictOf(HARNESS_SETTINGS.codex.rows.some((r) => r.key === 'historyPersistence' && r.apply.kind === 'cli-config' && r.apply.path.join('.') === 'history.persistence' && r.default === 'save-all')), 'codex declares ONE managed config.toml row: historyPersistence → [history] persistence (default save-all, 0.154.0 evidence in the row comment)');
  ok(!rowOf(HARNESS_SETTINGS.claude, 'autoResumeOnLimit'), 'autoResumeOnLimit is NOT a claude row (generic feature; legacy key spelling lives in GENERIC_LEGACY_KEYS)');
  // THE CODEX WINDOW (row B-e670, 主开发 r15151, r15169): codex.contextWindow, off by default — the start's arguments in both modes; each RED
  // is a copy with one named edit (the product file, loaded outside the tree; the words, one of them put back)
  console.log('— the Codex window (codex.contextWindow)');
  {
    const J = JSON.stringify, CX = 'src/adapters/codex.js', HSF = 'src/harness-settings.js';
    const { splitExtraArgs } = require(path.join(REPO, 'src/spawn/line.js'));
    const { accessorsFor } = require(path.join(REPO, 'src/server/harness-config-sync.js'));
    const cxSrc = fs.readFileSync(path.join(REPO, CX), 'utf8'), hsSrc = fs.readFileSync(path.join(REPO, HSF), 'utf8');
    const real = registry.get('codex'), row = rowOf(HARNESS_SETTINGS.codex, 'contextWindow');
    const copyOf = (tag, ...edits) => new (MUTH.load(CX, edits.reduce((s, [from, to]) => editAnchor(s, from, to, CX), cxSrc), tag).CodexAdapter)({ codexCmd: 'codex', codexSandboxSupported: true, chatWrapper: '/w/codex' });
    const argsOf = (ad, mode, settings, { extra = '', resumeId = '', accountKind = null } = {}) => ad.buildSessionArgs({ cwd: '/tmp', mode, permissionMode: 'default', extraArgs: splitExtraArgs(extra), resumeId, settings, accountKind }).args;
    const windowsOf = (args) => args.flatMap((a, i) => (/^model_context_window=/.test(a) && args[i - 1] === '-c' ? [a.slice(21)] : []));   // every window the start names, in codex's own order
    const READ = 'codexWindowTokens(options.settings && options.settings.contextWindow)';
    // the bag ws-create hands the adapter: every declared spawn row through the typed reader, over this table and this store
    const bagOf = (table, stored) => accessorsFor({ serverSetting: (p) => stored[p], harnesses: { get: () => ({ id: 'codex', settings: table }) } }).harnessSpawnSettings('codex');
    ok(!!row && row.default === '' && row.combobox === true && row.tier === 'advanced' && row.fact === 'codex-window' && J(row.options.map((o) => o.value)) === '["","500k","872k"]', 'the row: off by default, 500k, 872k, or a typed number', J(row));
    // (1) set
    const set = { contextWindow: '872k' }, term = argsOf(real, 'terminal', set), again = argsOf(real, 'terminal', set, { resumeId: 'zz-thread-1' });
    ok(J(argsOf(real, 'chat', set)) === '["app-server","-c","model_context_window=872000"]' && J(windowsOf(term)) === '["872000"]' && J(windowsOf(again)) === '["872000"]' && again[0] === 'resume' && again[again.length - 1] === 'zz-thread-1',
      'set to 872k: a chat, a terminal and a terminal\'s resume each ask for model_context_window=872000, the number bare', J({ term, again }));
    const quoted = copyOf('window-quoted', ["windowTokens === null ? [] : ['-c', `model_context_window=${windowTokens}`]", "((a) => { pushCodexConfigOverride(a, 'model_context_window', windowTokens); return a; })([])"]);
    ok(J(windowsOf(argsOf(quoted, 'chat', set))) === J(['"872000"']) && J(windowsOf(argsOf(quoted, 'terminal', set))) === J(['"872000"']), 'RED: a copy on pushCodexConfigOverride quotes the number (a string, not this key\'s type)');
    // (2) off: nothing changes
    const off = bagOf(HARNESS_SETTINGS.codex, {}), shapes = [['chat', {}], ['terminal', {}], ['chat', { extra: '--zz one' }], ['terminal', { extra: '--zz one' }], ['terminal', { resumeId: 'zz-thread-1' }]];
    const same = (bag) => shapes.every(([mode, o]) => J(argsOf(real, mode, bag, o)) === J(argsOf(real, mode, {}, o)));
    ok(off.contextWindow === '' && same(off) && J(argsOf(real, 'chat', off)) === '["app-server"]' && windowsOf(argsOf(real, 'terminal', off)).length === 0 && J(argsOf(real, 'chat', undefined)) === '["app-server"]',
      'nobody set it, or the settings could not be read: the arguments are the same as with no settings at all, and name no window', J(off));
    const loud = MUTH.load(HSF, editAnchor(hsSrc, '      key: "contextWindow",\n      type: "enum", default: "",', '      key: "contextWindow",\n      type: "enum", default: "872k",', HSF), 'window-on').HARNESS_SETTINGS.codex;
    const loudBag = bagOf(loud, {}), moved = shapes.filter(([mode, o]) => J(argsOf(real, mode, loudBag, o)) !== J(argsOf(real, mode, {}, o)));
    ok(moved.length === shapes.length && same(loudBag) === false, `RED: a table copy whose default is 872k changes every one of the ${shapes.length} starts`, J(moved));
    // (3) the person's own window comes after, so codex takes it
    const own = { extra: '-c model_context_window=300000' }, both = J(['872000', '300000']);
    ok(J(windowsOf(argsOf(real, 'chat', set, own))) === both && J(windowsOf(argsOf(real, 'terminal', set, own))) === both, 'a window typed in the extra arguments stands after the setting\'s, in both modes (codex applies them in order)');
    const last = copyOf('window-last', ["args: ['app-server', ...accountArgs, ...windowArgs, ...extraArgs],", "args: ['app-server', ...accountArgs, ...extraArgs, ...windowArgs],"], ['    commonArgs.push(...windowArgs);\n', ''], ['commonArgs), ...extraArgs];', 'commonArgs), ...extraArgs, ...windowArgs];']);
    ok(J(windowsOf(argsOf(last, 'chat', set, own))) === J(['300000', '872000']) && J(windowsOf(argsOf(last, 'terminal', set, own))) === J(['300000', '872000']), 'RED: a copy that appends the setting last overrules what the person typed');
    // (4) what is not a number of tokens in range passes nothing
    const taken = { '500k': '500000', '872K': '872000', ' 600k ': '600000', '600000': '600000', '100k': '100000', '100000': '100000', '1000k': '1000000' };
    const refused = ['872', '99k', '99999', '1001k', '8720000', '-1', '1e6', '1.2m', '600 k', '600,000', '0x186a0', 'auto', '272k default', '600000"', '500k -c x=1'];
    const wrong = [...Object.entries(taken).filter(([v, n]) => J(windowsOf(argsOf(real, 'chat', { contextWindow: v }))) !== J([n])).map(([v]) => v),
      ...refused.filter((v) => J(argsOf(real, 'chat', { contextWindow: v })) !== '["app-server"]' || windowsOf(argsOf(real, 'terminal', { contextWindow: v })).length !== 0)];
    ok(wrong.length === 0, `a typed value is a whole number of tokens from 100k to 1000k (${Object.keys(taken).length} taken); ${refused.length} other texts pass nothing`, J(wrong));
    // …as the hub reads them: a STORED typed value comes through the typed read as it was typed, and the adapter's rule judges it there
    const storedOf = (v) => { const bag = bagOf(HARNESS_SETTINGS.codex, { 'codex.contextWindow': v }); return [bag.contextWindow, ...['chat', 'terminal'].map((mode) => windowsOf(argsOf(real, mode, bag)).join())]; };
    ok(J(['600k', '872k', '872'].map(storedOf)) === J([['600k', '600000', '600000'], ['872k', '872000', '872000'], ['872', '', '']]), 'a value typed and stored rides the hub\'s own read to both starts: 600k asks for 600000; a stored 872 asks for nothing', J(['600k', '872k', '872'].map(storedOf)));
    const open = copyOf('window-unread', [READ, '((options.settings && options.settings.contextWindow) || null)']);
    ok(refused.every((v) => J(windowsOf(argsOf(open, 'chat', { contextWindow: v }))) === J([v])), 'RED: a copy without the check hands every one of those texts to codex');
    // (5) the row is consumed
    const deaf = copyOf('window-deaf', [READ, 'null']);
    ok(spawnRowConsumed(real, row) === true && spawnRowConsumed(deaf, row) === false, 'the row changes the start; RED: a copy of the adapter that does not read it is caught by the consumption check above');
    // (6) a third-party provider's conversation (主开发 r15169): no window of ours; what the person typed stays
    const PV = "options.accountKind === 'provider' ? null : ", ways = [['chat', {}], ['terminal', {}], ['terminal', { resumeId: 'zz-thread-1' }]];
    const kindsOf = (ad, accountKind) => ways.map(([mode, o]) => windowsOf(argsOf(ad, mode, set, { ...o, accountKind })).join());
    ok(J(kindsOf(real, 'provider')) === '["","",""]' && ['subscription', 'api', null].every((k) => J(kindsOf(real, k)) === '["872000","872000","872000"]') && J(windowsOf(argsOf(real, 'chat', set, { ...own, accountKind: 'provider' }))) === '["300000"]',
      'on a third-party provider\'s account no start carries the setting\'s window (a chat, a terminal, a resume), every other account\'s does; a window the person typed stays', J([kindsOf(real, 'provider'), kindsOf(real, null)]));
    ok(J(kindsOf(copyOf('window-provider', [PV, '']), 'provider')) === '["872000","872000","872000"]', 'RED: a copy that does not ask the account\'s kind hands a provider\'s conversation the window');
    // (6b) THE ACCOUNT'S OWN ITEMS (主开发 r15180): every harness whose provider plan carries command-line items hands them FIRST after its
    // subcommand — in each start its adapter builds and in the person's Test: a line that leaves them out starts the program without its provider
    {
      const PVR = { id: 'pv-zz1', kind: 'self-hosted', label: 'Zz', baseUrl: 'http://127.0.0.1:9/v1', auth: 'bearer', wire: 'openai-responses', models: [{ id: 'zz-m' }], defaultModel: 'zz-m' };
      const withItems = Object.values(HARNESSES).filter((h) => h.creds && typeof h.creds.providerSpawn === 'function')
        .map((h) => ({ id: h.id, h, items: h.creds.providerSpawn({ provider: PVR, key: 'zz', home: '/h' }).argv || [] })).filter((x) => x.items.length);
      const firstAfter = (args, items) => { const at = args.indexOf(items[0]); return at >= 0 && at <= 1 && !(at === 1 && String(args[0]).startsWith('-')) && J(args.slice(at, at + items.length)) === J(items); };
      const strays = (ad, x) => [...ways.map(([mode, o]) => [`${mode}${o.resumeId ? ' (a resume)' : ''}`, ad.buildSessionArgs({ cwd: '/tmp', mode, permissionMode: 'default', extraArgs: ['-c', 'zz.own=1'], resumeId: o.resumeId || '', settings: set, accountKind: 'provider', accountArgs: x.items }).args]),
        ['the Test', x.h.creds.providerTest.argv('zz-m', x.items)]].filter(([, args]) => !firstAfter(args, x.items)).map(([n]) => `${x.id}: ${n}`);
      const cx = withItems.find((x) => x.id === 'codex');
      ok(!!cx && J(withItems.map((x) => x.id)) === '["codex"]' && withItems.every((x) => strays(registry.get(x.id), x).length === 0), 'a provider\'s own command-line items stand first after the subcommand in a chat, a terminal, a resume and the Test (codex: the one harness whose plan has any)', withItems.map((x) => strays(registry.get(x.id), x)));
      const NOITEMS = copyOf('no-account-items', ['const accountArgs = Array.isArray(options.accountArgs) ? options.accountArgs : [];', 'const accountArgs = [];']);
      ok(!!cx && strays(NOITEMS, cx).length === 3, 'RED: an adapter copy that does not place them is named for all three starts', cx && strays(NOITEMS, cx));
    }
    // (7) the page says what the next start asks for, by the same rule, in three languages
    const VW = await import(pathToFileURL(path.join(REPO, 'src/lib/value-words.js')).href);
    const said = {}, faces = {};
    for (const lang of ['en', 'zh', 'ja']) {
      const dict = lang === 'en' ? {} : (await import(pathToFileURL(path.join(REPO, `src/lib/i18n-${lang}.js`)).href)).default;
      const t = (k, prm) => String(Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : k).replace(/\{(\w+)\}/g, (all, n) => (prm && n in prm ? String(prm[n]) : all));
      said[lang] = ['', '872k', '872'].map((v) => VW.codexWindowWords(v, t));
      const w = require(path.join(REPO, 'src/harness-settings-words.js')).HARNESS_SETTINGS_WORDS.codex.rows.contextWindow;
      faces[lang] = [w.label, w.description, ...w.details, w.placeholder, w.options['']].map((k) => t(k));
    }
    ok(['en', 'zh', 'ja'].every((l) => said[l][1].includes('872,000') && said[l][2].includes('872') && said[l][2].includes('100,000') && said[l][2].includes('1,000,000') && new Set(said[l]).size === 3) && [0, 1, 2].every((i) => new Set(['en', 'zh', 'ja'].map((l) => said[l][i])).size === 3),
      'the line under the row: nothing asked for, 872,000 tokens, or the typed text that is not used with the range — three languages', J(said));
    // the face: the two models OpenAI names, and that the number goes to EVERY model (never «only these two»); each word in each language
    const EVERY = { en: /asked for on every model, and Codex caps it at each model's own maximum/, zh: /无论用哪个模型都会要求这个数字，Codex 会把它限制在每个模型自己的上限以内/, ja: /どのモデルにも求め、Codex が各モデル自身の上限までに抑えます/ };
    const faceHolds = (F) => ['en', 'zh', 'ja'].every((l) => F[l][1].includes('GPT-6.3 Astra') && F[l][1].includes('GPT-6.2 Sol') && EVERY[l].test(F[l][1])) && F.en.every((s, i) => s !== F.zh[i] && s !== F.ja[i] && F.zh[i] !== F.ja[i]);
    ok(faceHolds(faces), 'the row\'s words: OpenAI names two models, the number is asked for on every model and capped at each one\'s maximum; every word is worded in Chinese and Japanese', J(faces));
    const withFace = (l, i, s) => ({ ...faces, [l]: faces[l].map((x, k) => (k === i ? s : x)) });
    ok(faceHolds(withFace('en', 1, 'Only GPT-6.3 Astra and GPT-6.2 Sol have the large window today. Codex caps the number at each model\'s own maximum.')) === false && faces.en.every((s, i) => faceHolds(withFace('zh', i, s)) === false && faceHolds(withFace('ja', i, s)) === false),
      `RED: the older sentence («only» those two), and any one of the ${faces.en.length} words left in English on a Chinese or Japanese page`);
    ok(fs.readFileSync(path.join(REPO, 'src/lib/settings-ui.js'), 'utf8').includes("if (schema.fact === 'codex-window') this._renderCodexWindowFact(info, row, path);"), 'the Settings window draws that line under the row (fact «codex-window»)');
  }
  // THE AUTO-COMPACT WINDOW (row B-8a5c, the owner 2026-12-22, 主开发 r15289): two more sizes, and one table field for the door from the chat
  console.log('— the auto-compact window (claude.autocompact) and the row a chip has a door to');
  {
    const J = JSON.stringify, CC = 'src/adapters/claude-code.js', ccSrc = fs.readFileSync(path.join(REPO, CC), 'utf8');
    const row = rowOf(HARNESS_SETTINGS.claude, 'autocompact'), real = registry.get('claude');
    const sizeOf = (ad, mode, v, resumeId = '') => { const a = ad.buildSessionArgs({ cwd: '/tmp', mode, permissionMode: 'default', resumeId, settings: { autocompact: v } }).args; return a.flatMap((x, i) => (x === '--autocompact' ? [a[i + 1]] : [])); };
    ok(!!row && row.default === '' && row.combobox === true && J(row.options.map((o) => o.value)) === '["","auto","100k","200k","400k","500k","1m"]', 'the row: the CLI decides by default; the sizes stand in the order of size, 400k and 1m among them', J(row));
    const ways = [['chat', ''], ['chat', '11111111-1111-4111-8111-111111111111'], ['terminal', ''], ['terminal', '11111111-1111-4111-8111-111111111111']];
    const taken = (ad) => row.options.map((o) => o.value).filter(Boolean).filter((v) => !ways.every(([m, r]) => J(sizeOf(ad, m, v, r)) === J([v])));
    ok(taken(real).length === 0 && ways.every(([m, r]) => sizeOf(real, m, '', r).length === 0), 'every size of the row reaches --autocompact as it is written, at a start and at a resume, chat and terminal; blank passes none', J(taken(real)));
    const narrow = new (MUTH.load(CC, editAnchor(ccSrc, 'return (tokens >= 1e5 && tokens <= 1e6) ? s : null;', 'return (tokens >= 1e5 && tokens < 1e6) ? s : null;', CC), 'autocompact-narrow').ClaudeCodeAdapter)({ claudeCmd: 'claude', chatWrapper: '/w/claude', ptyWrapper: '/w/pty' });
    ok(J(taken(narrow)) === '["1m"]', 'RED: a copy whose check stops under a million drops 1M, and only 1M', J(taken(narrow)));
    const chipRows = Object.entries(HARNESS_SETTINGS).flatMap(([id, t]) => t.rows.filter((r) => r.chip !== undefined).map((r) => `${id}.${r.key}:${r.chip}`));
    ok(J(chipRows.sort()) === '["claude.autocompact:context","codex.contextWindow:context"]', 'the rows a chip of the chat has a door to: Claude\'s compact window and Codex\'s context window', J(chipRows));
    const errsOf = (rows) => checkTable({ ...HARNESS_SETTINGS.claude, rows }, { wordsApart: true }).filter((e) => /chip/.test(e)), rows = HARNESS_SETTINGS.claude.rows;
    ok(errsOf(rows).length === 0 && /chip must be one of context \(got "clock"\)/.test(errsOf(rows.map((r) => (r === row ? { ...r, chip: 'clock' } : r))).join()) && /a second row for the chip "context"/.test(errsOf(rows.map((r) => (r.key === 'brief' ? { ...r, chip: 'context' } : r))).join()),
      'checkTable refuses a chip it does not know, and a second row for one chip, by name');
    // the words a person reads: what the program does by itself (since which version, about how much), what 1M costs, when it counts;
    // no flag in them, the wall folded, and each one worded in Chinese and Japanese (the panel's two sentences too)
    const w = require(path.join(REPO, 'src/harness-settings-words.js')).HARNESS_SETTINGS_WORDS.claude.rows.autocompact, F = {};
    const keys = [w.label, w.description, ...w.details, 'Setting: {value}', 'The setting\'s value: it counts at a conversation\'s next start or Restart. A press opens the setting.'];
    for (const l of ['en', 'zh', 'ja']) { const dict = l === 'en' ? {} : (await import(pathToFileURL(path.join(REPO, `src/lib/i18n-${l}.js`)).href)).default; F[l] = keys.map((k) => (Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : k)); }
    const SAID = { en: [/next start or Restart/, /[Ss]ince 2\.1\.334\b.*about 400K.*about 367K/, /1M.*nearly full.*costs more/], zh: [/下次启动或重启时生效/, /2\.1\.334 起.*约 400K.*约 367K/, /1M.*快满.*花费更高/], ja: [/次の開始または再起動から適用/, /2\.1\.334 以降.*約 400K.*約 367K/, /1M.*ほぼいっぱい.*費用が高く/] };
    const wordsHold = (G) => ['en', 'zh', 'ja'].every((l) => SAID[l].every((re) => G[l].some((s) => re.test(s))) && !G[l].some((s) => /--[a-z]/.test(s))) && G.en.every((s, i) => s !== G.zh[i] && s !== G.ja[i]) && w.description.length <= 240;
    ok(wordsHold(F), 'the row\'s words in three languages: since which version, about 400K and 367K, what 1M costs, when a change counts; no flag among them', J(F));
    ok(F.en.every((s, i) => !wordsHold({ ...F, zh: F.zh.map((x, k) => (k === i ? s : x)) }) && !wordsHold({ ...F, ja: F.ja.map((x, k) => (k === i ? s : x)) })) && !wordsHold({ ...F, en: F.en.map((s) => s.replace(/about /g, '')) }),
      `RED: any one of the ${F.en.length} words left in English on a Chinese or Japanese page, or the vendor's numbers said without «about»`);
  }
}
// S5 pins: the stdout registry covers exactly the declared protocols; an unknown one has no consumer (never a stream-json fallback)
ok(verdictOf(PROTOCOLS.every((p) => chatHarnessIds().some((id) => HARNESSES[id].caps.streamProtocol === p))), `no dead stdout consumer row: every registered protocol is declared by a chat harness (${PROTOCOLS.join(',')})`);
ok(!hasConsumer('gemini-events') && !hasConsumer(null) && !hasConsumer(capsOf('shell').streamProtocol), 'an unregistered / null protocol has NO stdout consumer (session-stdout reports it loudly; nothing defaults to stream-json)');
ok(BACKEND_META.codex.fallbackModels[0] === 'gpt-6-astra', 'codex fallback model list leads with gpt-6-astra (0.153.4 catalog default)');
// S7 pins: client settings-prefix / account-surface collapses are gone
const libSrc = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(REPO, 'src/lib', f), 'utf8')).join('\n');
ok(!/=== 'codex' \? 'codex' : 'claude'/.test(libSrc) && !/codex \? 'codex' : 'claude'/.test(libSrc), "no `codex ? 'codex' : 'claude'` collapse left in src/lib (a third backend would inherit claude's settings)");
ok(!/backend !== 'claude' && backend !== 'codex'/.test(libSrc) && !/\(backend === 'claude' \|\| backend === 'codex'\) && acctList/.test(libSrc), 'account surfaces gate on META caps.accounts, not an id list');
for (const id of chatHarnessIds()) ok(BACKEND_META[id].settingsPrefix === HARNESSES[id].settingsPrefix, `${id}: client settingsPrefix matches the server descriptor (${HARNESSES[id].settingsPrefix})`);
// lane dc-client-billing (2026-10-04): the descriptor's `ui` row (billing words / account fields / usage bucket / effort+lock facts / legacy ids) is mirrored into the client META key for key, and its billing half agrees with the creds descriptor
for (const id of chatHarnessIds()) ok(!!HARNESSES[id].ui && JSON.stringify(BACKEND_META[id].ui ?? null) === JSON.stringify(HARNESSES[id].ui), `${id}: client META ui row deep-equals the descriptor's ui row (no drift)`, JSON.stringify({ client: BACKEND_META[id].ui, server: HARNESSES[id].ui }));
for (const id of chatHarnessIds()) { const b = HARNESSES[id].ui?.billing, c = HARNESSES[id].creds; ok(!b === !c && (!b || (b.defaultIdField === c.defaultIdField && b.longLivedToken === c.longLivedToken && b.apiKeys === c.supportsApiKeys)), `${id}: ui.billing ${b ? 'agrees with the creds descriptor (defaultIdField / longLivedToken / apiKeys)' : 'absent exactly where creds are (no account roster)'}`); }
// S2 pins: credential mechanics live on the descriptor; accounts.js reads them
for (const id of chatHarnessIds()) {
  const c = HARNESSES[id].creds;
  if (!c) { ok(BACKEND_META[id].caps?.accounts === false && HARNESSES[id].caps.pool === false, `${id}: no credential mechanics ⇒ client META caps.accounts false + no pool (the agent holds its own login)`); continue; }
  // the spawn form: ONE env var pointed at the account dir (codex CODEX_HOME), or a spawnEnv(dir) answer (antigravity:
  // HOME = the account's root + the bus disabled — a name no *EnvVar field may carry, see THE EVERY-PROCESS CENSUS)
  ok(gateOf(c) && typeof c.subsDirName === 'string' && typeof c.authFile === 'string' && (typeof c.spawnEnvVar === 'string' || typeof c.spawnEnv === 'function') && typeof c.loginLabel === 'string' && typeof c.defaultIdField === 'string' && typeof c.keychainSensitive === 'boolean' && typeof c.parseAuth === 'function', `${id}: creds descriptor complete (${c?.subsDirName}, ${c?.spawnEnvVar || (typeof c?.spawnEnv === 'function' ? 'spawnEnv()' : undefined)})`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-creds-'));
  ok(c.parseAuth(tmp).loggedIn === false, `${id}: parseAuth on an empty dir = not logged in (never throws)`);
  if (id === 'claude') { fs.writeFileSync(path.join(tmp, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', subscriptionType: 'max', expiresAt: Date.now() + 3600000 } })); fs.writeFileSync(path.join(tmp, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'a@b.c', organizationName: 'Org' } })); const r = c.parseAuth(tmp); ok(gateOf(r.loggedIn) && r.subscriptionType === 'max' && r.email === 'a@b.c' && r.org === 'Org' && r.accessToken === 'tok', 'claude parseAuth reads creds + identity from the dir'); }
  if (id === 'antigravity') {
    // the login is a SECRET AT REST we never read: "signed in" is a STAT — an unreadable file still answers
    const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
    const f = path.join(tmp, H8.TOKEN_REL); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'opaque'); fs.chmodSync(f, 0o000);
    ok(c.parseAuth(tmp).loggedIn === true && c.parseAuth(tmp).email === null, `${id}: parseAuth = a stat of ${H8.TOKEN_REL} (mode 000 — never opened), no identity claimed`);
    const env = c.spawnEnv(tmp);
    ok(env.HOME === tmp && env.DBUS_SESSION_BUS_ADDRESS === 'disabled:' && Object.keys(env).length === 2, `${id}: spawnEnv = HOME the account root + the bus disabled (agy dials any findable bus — measured)`, env);
    fs.chmodSync(f, 0o600);
  }
  if (id === 'codex') { const claims = Buffer.from(JSON.stringify({ email: 'x@y.z', 'https://api.openai.com/auth': { chatgpt_plan_type: 'pro' } })).toString('base64url'); fs.writeFileSync(path.join(tmp, 'auth.json'), JSON.stringify({ tokens: { access_token: 'a', id_token: `h.${claims}.s` } })); const r = c.parseAuth(tmp); ok(gateOf(r.loggedIn) && r.email === 'x@y.z' && r.plan === 'pro' && r.subscriptionType === 'pro' && r.authMode === 'chatgpt', 'codex parseAuth reads identity from the id_token (subscriptionType mirrors plan)'); }
  fs.rmSync(tmp, { recursive: true, force: true });
}
const acc = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
// S2 remainder (2.369.27): ship files / seeders / remote-creds shape / host-facts key / swap bump ride the descriptor too
for (const id of chatHarnessIds()) {
  const c = HARNESSES[id].creds;
  if (!c) continue;
  // a shipped login lists its file + the remote probe; a localOnly row (antigravity) ships NOTHING and probes nothing
  const ships = c.localOnly === true ? (c.files.length === 0 && c.probe == null && c.heldLook == null) : (c.files.includes(c.authFile) && c.probe && typeof c.probe.file === 'string' && typeof c.probe.marker === 'string'
    && !!c.heldLook && typeof c.heldLook.script === 'string' && typeof c.heldLook.who === 'function' && c.heldLook.who('') === null && c.heldLook.who('\nnone\n').none === true);   // B-9f45: …and says whose sign-in a folder there holds, asked before anything is sent into it
  ok(gateOf(Array.isArray(c.files)) && gateOf(ships) && typeof c.hostFactsKey === 'string' && typeof c.longLivedToken === 'boolean' && typeof c.supportsApiKeys === 'boolean' && typeof c.seedDir === 'function' && ('bumpFile' in c) && typeof c.remoteSymlinks === 'object' && verdictOf(Array.isArray(c.ensureTargets)), `${id}: creds remainder complete (files ${c.files?.join('+')}, hostFactsKey ${c.hostFactsKey}, bumpFile ${c.bumpFile})`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-seed-'));
  const prevHome = process.env.CODEX_HOME; process.env.CODEX_HOME = path.join(tmp, 'shared'); // keep the codex seeder off the real ~/.codex
  const prevH = process.env.HOME; process.env.HOME = path.join(tmp, 'machine-home'); fs.mkdirSync(process.env.HOME); // …and the antigravity farm off the real HOME
  const acctDir = path.join(tmp, 'acct'); fs.mkdirSync(acctDir);
  try { c.seedDir(acctDir); ok(fs.readdirSync(acctDir).length >= 1, `${id}: seedDir populates a fresh account dir (${fs.readdirSync(acctDir).join(',')})`); } finally { if (prevHome === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevHome; process.env.HOME = prevH; }
  fs.rmSync(tmp, { recursive: true, force: true });
}
ok((acc.match(/this\._remoteCreds\(/g) || []).length >= 2 && !/CODEX_SUB_FILES|CLAUDE_SUB_FILES/.test(acc) && !/hostFacts\.codex\?\.email/.test(acc) && !/const isCodex = rec\.backend === 'codex'/.test(acc) && !/_seedCodexDir\(dir\) \{\n    const shared/.test(acc) && !/localEnv: \{ CODEX_HOME:/.test(acc) && !/localEnv: \{ CLAUDE_SECURESTORAGE_CONFIG_DIR:/.test(acc), 'accounts.js export/import/delete/verdict/spawn-env/remote-creds read the descriptor (S2 remainder)');
ok((acc.match(/this\._readAuthFor\(/g) || []).length >= 4 && (acc.match(/this\._acctDir\(/g) || []).length >= 3 && !/codexSubDir\(a\.id\) : this\.subDir\(a\.id\)/.test(acc) && !/\? this\.readCodexSubAuth\(/.test(acc), 'accounts.js reads dirs/auth/labels/default-field through the descriptor (mechanical codex-or-claude ternaries gone)');
// S6 wiring pins: injection topology decided by the strategy, never a backend id
const ar = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
ok(!/s\.backend !== 'codex'/.test(ar) && (ar.match(/honoursSessionStart\(s\)/g) || []).length === 7 && gateOf(/if \(!honoursSessionStart\(s\)\) return res\.json\(\{ success: true, context: '' \}\);/.test(ar)) && verdictOf(/getHarness\(b\)\.inject\?\.kind === 'wrapper'/.test(ar)), 'agent-routes: the four SessionStart seen-gates, the mark of a place in a team that is told again (row B-5418) + the r7 door (a harness that ignores SessionStart output gets an empty task-context — nothing drained) + what a start of no name forgets (startCameIn: such a harness was given nothing back) consult inject.sessionStartHonoured, and the hook-call door, and what a compaction or a clear forgets (heard of a harness that throws the answer away too), read inject.kind (no backend-id gate left)');
const atg = fs.readFileSync(path.join(REPO, 'src/server/agent-tool-generators.js'), 'utf8');
// B-ddf3 unit 2 line 1: the removal runs the SHIPPED helper's --uninstall (harness-config-sync applyThisMachine, strip), whose SHARED applier strips our entries under EVERY event of the file
ok(gateOf(/applyThisMachine\(\{ reason: ifOptedOut \? 'hooks removed \(a start: still opted out\)' : 'hooks removed', strip: true,/.test(atg)) && gateOf(/if \(uninstall\) \{ if \(stripHookEntries\(root\)\)/.test(fs.readFileSync(path.join(REPO, 'src/harness-config.js'), 'utf8'))) && !/\[\.\.\.HOOK_EVENTS, 'Stop'\]/.test(atg), 'the hook REMOVAL path strips every event (the shipped helper\'s --uninstall, through the SHARED mutator with no event list; the old literal was a lost binding after S6)');
ok(gateOf(/HOOK_FILES = Object\.fromEntries\(listHarnesses\(\)/.test(atg)) && gateOf(/HOOK_EVENTS_FOR = \(harness\) => \{ const h = listHarnesses\(\)/.test(atg)) && !/harness === 'claude' \? \[/.test(atg), 'agent-tool-generators: hook files + events come from the registry (no per-harness literals)');
ok(gateOf(HARNESSES.claude.inject.hookEvents.includes('Stop')) && !HARNESSES.codex.inject.hookEvents.includes('Stop') && HARNESSES.codex.inject.sessionStartHonoured === false, 'claude registers Stop, codex does not and ignores SessionStart (zero behaviour change)');

// ── turnState / inProgressTools (design-harness-features §2.5 + §3.5) ──
// Where "is a turn running" comes from, declared per harness and MIRRORED on
// the client. §6's landing rule: a caps row the server does not have must not
// exist on the client either — that is exactly how `review` drifted.
console.log('— turnState');
{
  for (const id of Object.keys(BACKEND_CAPS)) {
    const row = BACKEND_CAPS[id];
    ok(gateOf([null, 'authoritative', 'derived'].includes(row.turnState)) && typeof row.inProgressTools === 'boolean',
      `${id}: declares turnState + inProgressTools (${row.turnState} / ${row.inProgressTools})`);
  }
  ok(capsOf('claude').turnState === 'authoritative' && capsOf('claude').inProgressTools === false,
    "claude publishes system/session_state_changed (idle|running|requires_action) — VERIFIED on our stdout; inProgressTools stays FALSE because set_in_progress_tool_use_ids never leaves the CLI's own host callback (test-stdout-registry re-measures the wire)");
  // NO harness may claim a tool-granular run set today. This is the assert that
  // FAILS if someone flips a row back on the strength of a record existing in a
  // schema — the wire leg in test-stdout-registry is the only thing that may
  // justify flipping it, and it says so in its own failure message.
  ok(verdictOf(Object.values(BACKEND_CAPS).every((r) => r.inProgressTools === false)),
    'no harness claims inProgressTools — a cap is a promise to a surface, and no surface can currently draw an "executing" dot from any harness',
    JSON.stringify(Object.fromEntries(Object.entries(BACKEND_CAPS).map(([k, v]) => [k, v.inProgressTools]))));
  ok(capsOf('codex').turnState === 'authoritative' && capsOf('codex').inProgressTools === false,
    'codex: turn/started + turn/completed are its own turn boundaries; no run-set record exists');
  ok(capsOf('opencode').turnState === 'authoritative' && capsOf('opencode').inProgressTools === false,
    "opencode (ACP v1): prompt_end's stop reason is the agent's own statement that the prompt is over");
  ok(capsOf('shell').turnState === null && capsOf('shell').inProgressTools === false, 'shell declares no turn concept at all (terminal-only)');
  ok(capsOf('gemini').turnState === null && capsOf('gemini').inProgressTools === false, "an unknown backend gets the no-turn row (never claude's by accident)");
  // The declaration must be TRUE of the consumer: each authoritative harness's
  // stdout consumer flips _isStreaming from its own protocol records.
  const consumers = { claude: 'claude-stream-json', codex: 'codex-events', opencode: 'acp-events', antigravity: 'acp-events' };
  for (const [id, mod] of Object.entries(consumers)) {
    const src = fs.readFileSync(path.join(REPO, `src/server/stdout/${mod}.js`), 'utf8');
    ok(capsOf(id).turnState !== 'authoritative' || verdictOf(/session\._isStreaming = /.test(src)),
      `${id}: the 'authoritative' claim is backed by its consumer actually driving _isStreaming (${mod}.js)`);
  }
  // …and the CLIENT mirror deep-equals it, key by key, in both directions.
  for (const id of Object.keys(BACKEND_META)) {
    const caps = BACKEND_META[id].caps;
    if (!caps) continue; // shell carries no caps object
    ok(caps.turnState === capsOf(id).turnState && caps.inProgressTools === capsOf(id).inProgressTools,
      `${id}: client META mirrors turnState/inProgressTools exactly (no drift)`, JSON.stringify({ client: [caps.turnState, caps.inProgressTools], server: [capsOf(id).turnState, capsOf(id).inProgressTools] }));
    for (const k of ['turnState', 'inProgressTools']) {
      ok(k in capsOf(id), `${id}: the client's ${k} row EXISTS on the server (a client-only caps row is forbidden — the 'review' drift)`);
    }
  }
  // The client gates on the ROW, never on a backend id.
  const sb = fs.readFileSync(path.join(REPO, 'src/lib/chat-status-bar.js'), 'utf8');
  ok(!/_backend === 'claude'[^\n]*turnState|turnState[^\n]*_backend === 'claude'/.test(sb),
    'the status bar never asks "is this claude?" to decide whether to draw the turn state');
}

// ── §2.13 caps收口: server↔client DEEP COMPARE + no backend-id gate left ──
// The drift this exists to stop is REAL: the client carried `caps.review` for
// releases while src/backend-caps.js had no such row at all, so the mirror had
// nothing to be checked against and four call sites kept gating on a backend
// id instead. Two assertions: (a) every client caps key is either the server
// row's value (deep) or a named chrome-only flag, (b) the four call sites read
// caps — proven by a checker that is itself proven on a planted gate.
console.log('— caps mirror (§2.13)');
const deepEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Client-only FEATURE flags: pure chrome with no server behaviour behind them.
// A NEW client-only key fails here — that is the law ("a client-only row is
// forbidden"), with today's four grandfathered BY NAME.
// 2026-09-08: 'autoResume' LEFT this list — it is a real server row now
// (deriveAutoResume, written by the registry from the descriptor), so the deep
// compare below enforces the mirror instead of grandfathering it. That is the
// law working: a client-only flag is allowed only while nothing on the server
// answers for it.
const CLIENT_ONLY_OK = new Set(['accounts', 'quotaRefresh']); // 'effort' LEFT (lane effort-menu-per-harness): the declared ui.effortLevels answers it (hasEffortMenu) — one fact, not a chrome flag
for (const id of chatHarnessIds()) {
  const srv = capsOf(id), cli = BACKEND_META[id].caps || {};
  const drift = Object.keys(cli).filter((k) => (k in srv ? !deepEq(srv[k], cli[k]) : !CLIENT_ONLY_OK.has(k)));
  ok(drift.length === 0, `${id}: client caps mirror the server row (or are named chrome-only flags)`, drift.map((k) => `${k}: server=${JSON.stringify(srv[k])} client=${JSON.stringify(cli[k])}`).join(' | '));
  ok(verdictOf(['review', 'renameWriteback', 'forkAtMessage'].every((k) => typeof srv[k] === 'boolean' && typeof cli[k] === 'boolean')),
    `${id}: review / renameWriteback / forkAtMessage exist on BOTH sides (review=${srv.review} renameWriteback=${srv.renameWriteback} forkAtMessage=${srv.forkAtMessage})`);
}
ok(capsOf('claude').forkAtMessage === true && capsOf('claude').fork === true && capsOf('codex').forkAtMessage === false && capsOf('codex').fork === true,
  'forkAtMessage is NOT fork: claude can fork at a message (--resume-session-at <uuid> --fork-session), codex forks the whole thread only');
ok(capsOf('codex').review === true && capsOf('claude').review === false && capsOf('codex').renameWriteback === true && capsOf('claude').renameWriteback === false,
  'review + renameWriteback are codex-side today (the values the four call sites used to hardcode)');

// The checker: a backend-id gate anywhere in a named block. Proven on a
// PLANTED gate before it is trusted to report a clean tree (a grep pin that
// can only ever pass is not a pin).
// Both spellings of the literal id test: the bare `backend === 'codex'` and
// the DEFAULTED `(s.backend || 'claude') === 'codex'` (the codex ⟳ trigger's
// spelling — the bare-only regex read it as clean).
const hasBackendIdGate = (text) => /backend(?:\s*(?:\|\||\?\?)\s*'[a-z-]+'\s*\))?\s*[!=]==\s*'(?:codex|claude|opencode|antigravity|shell)'/.test(text);
const blockOf = (src, marker, lines) => {
  const i = src.indexOf(marker);
  return i < 0 ? null : src.slice(i).split('\n').slice(0, lines).join('\n');
};
const SITES = [
  ['src/ws-handler.js', "case 'review-start': {", 12, 'ws review-start'],
  ['src/server/conversation-ops.js', 'if (trimmedName) session.name = trimmedName;', 8, 'ws rename writeback'], // design q-046: the ws case's body moved whole to the conversations' ops (the automation door renames through it too)
  ['src/lib/chat-view.js', '_syncReviewAvailability() {', 8, 'client review availability'],
  ['src/lib/chat-view.js', '_startReadOnlyPolling() {', 8, 'client detached-review poll'],
  ['src/lib/chat-renderers.js', 'addForkBtn(el, msg) {', 8, 'per-message fork button'],
  // The ACTION half of the same capability. Round 1 gated only the button, so
  // the first harness whose row said forkAtMessage:true would have shown a
  // control whose click returned silently on a `backend !== 'claude'` branch.
  ['src/lib/chat-view.js', '_forkFromMessage(uuid, msg) {', 8, 'per-message fork handler'],
  // The TRIGGER half of renameWriteback (round 3). The pin above covers the ws
  // case that DOES the writeback; this is the only site that decides whether
  // the `rename-session` frame is produced at all, and it read
  // `sessionOrKey?.backend === 'codex'`. Same latent shape as the fork defect
  // with the halves swapped: the first harness whose row flips to true would
  // have had a server ready to write and a client that never asks.
  ['src/lib/sidebar-state.js', 'proto.renameSession = async function', 28, 'client rename-writeback trigger'],
  // The manual codex quota verbs (2.369.151): the ws case read
  // `session.backend === 'codex'`; it now reads quotaProbe. (The reset-credit
  // verb left the ws switch in design-reset-credits r2 — it bypassed the
  // engine's ONE writer; test-reset-credit-ui §4 censuses every writer.)
  ['src/ws-handler.js', "case 'codex-read-limits':", 10, 'ws codex quota verb (read limits)'],
  // …and its CLIENT half (the rename lesson: a server ready to serve and a
  // client that never asks). The ⟳ picked its session by the literal id; it
  // now picks through the client mirror row `quotaRefresh === 'session-rpc'`.
  ['src/lib/usage-meter.js', '_refreshCodexQuota(btn, { key: asked = null } = {}) {', 6, 'client codex ⟳ trigger'],
];
ok(verdictOf(hasBackendIdGate("const live = all.find((s) => (s.backend || 'claude') === 'codex' && s.status === 'live');")), 'NEGATIVE CONTROL: the checker catches the DEFAULTED spelling `(s.backend || \'claude\') === \'codex\'` (the pre-fix codex ⟳ trigger)');
ok(!hasBackendIdGate("const live = all.find((s) => backendFeatureCaps(s.backend || 'claude').quotaRefresh === 'session-rpc');"), '…and reads a caps read with a defaulted id as clean');
for (const [file, marker, lines, label] of SITES) {
  const block = blockOf(fs.readFileSync(path.join(REPO, file), 'utf8'), marker, lines);
  ok(block !== null, `${label}: the call site is still where the pin looks (${file} :: ${marker})`);
  ok(block !== null && !hasBackendIdGate(block), `${label}: gated on caps, no backend-id branch left`, block ? block.split('\n').filter((l) => hasBackendIdGate(l)).join(' / ') : 'marker gone');
  ok(verdictOf(hasBackendIdGate(`${block}\n  if (backend !== 'claude') return;`)), `${label}: NEGATIVE CONTROL — the checker DOES catch a planted backend-id gate`);
}

// The quota verbs are pinned POSITIVELY too (deleting the gate would write a
// codex stdin verb into a claude wrapper): each verb reads ITS capability.
{
  const qBlock = blockOf(fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'), "case 'codex-read-limits':", 10) || '';
  const READS_QUOTA_CAPS = /capsOf\(session\?\.backend\)[\s\S]*quotaProbe === 'rpc-rate-limits'[\s\S]*&& served\)/;
  ok(verdictOf(READS_QUOTA_CAPS.test(qBlock)), 'ws codex quota verb: read limits reads caps.quotaProbe === rpc-rate-limits, and the write is gated on that verdict');
  ok(!READS_QUOTA_CAPS.test("if (session?.pty && session.mode === 'chat' && session.backend === 'codex') {"), '…NEGATIVE CONTROL: that checker reads FALSE on the pre-fix backend-id line');
  ok(capsOf('codex').resetCredit === true && capsOf('codex').quotaProbe === 'rpc-rate-limits' && capsOf('claude').resetCredit === false && capsOf('claude').quotaProbe !== 'rpc-rate-limits' && capsOf('shell').resetCredit === false && capsOf('shell').quotaProbe === null && capsOf('gemini-unknown').resetCredit === false && capsOf('gemini-unknown').quotaProbe === null,
    '…and the verdict is unchanged: codex is served both verbs, claude / shell / an unknown id refuse both');
}

// The client ⟳ trigger is pinned POSITIVELY as well (deleting the filter
// would send the verb to a claude session the server then refuses).
{
  const READS_QUOTA_MIRROR = /backendFeatureCaps\(s\.backend \|\| 'claude'\)\.quotaRefresh === 'session-rpc'/;
  const cBlock = blockOf(fs.readFileSync(path.join(REPO, 'src/lib/usage-meter.js'), 'utf8'), '_refreshCodexQuota(btn, { key: asked = null } = {}) {', 6) || '';
  ok(verdictOf(READS_QUOTA_MIRROR.test(cBlock)), 'client codex ⟳ trigger: picks its session by the mirror row quotaRefresh === session-rpc');
  ok(!READS_QUOTA_MIRROR.test("const live = (this.sidebar?._allSessions || []).find((s) => (s.backend || 'claude') === 'codex' && s.status === 'live' && s.webuiId && !s.host);"), '…NEGATIVE CONTROL: that checker reads FALSE on the pre-fix id line');
  ok(backendFeatureCaps('codex').quotaRefresh === 'session-rpc' && backendFeatureCaps('claude').quotaRefresh === undefined && backendFeatureCaps('shell').quotaRefresh === undefined && backendFeatureCaps('nope').quotaRefresh === undefined,
    '…and the pick is unchanged: codex sessions qualify, claude / shell / an unknown id never do');
}

// "No backend-id branch left" is an ABSENCE test, and deleting the gate
// outright also passes it — which for the rename trigger is a real behaviour
// change (the ws case writes session.name + session-meta and broadcasts, so
// sending the frame for claude is not a no-op). So the trigger is ALSO pinned
// positively: it must read the capability row.
const READS_RENAME_CAP = /backendFeatureCaps\(sessionOrKey\?\.backend\)\.renameWriteback/;
const renameTrigger = blockOf(fs.readFileSync(path.join(REPO, 'src/lib/sidebar-state.js'), 'utf8'), 'proto.renameSession = async function', 28);
ok(verdictOf(READS_RENAME_CAP.test(renameTrigger || '')), 'client rename-writeback trigger: reads caps.renameWriteback (the mirror row test-harness-contract deep-compares), so it cannot be silently DELETED either');
ok(!READS_RENAME_CAP.test("if (sessionOrKey?.backend === 'codex' && name.trim()) this.app.renameBackendSession?.(sessionOrKey, name.trim());"),
  '…NEGATIVE CONTROL: that checker reads FALSE on the pre-fix backend-id line');
ok(verdictOf(/import \{ getSessionKey, backendFeatureCaps \} from '\.\/agent-meta\.js';/.test(fs.readFileSync(path.join(REPO, 'src/lib/sidebar-state.js'), 'utf8'))),
  '…and the predicate is the SHARED one (agent-meta), not a local caps twin');
// ZERO BEHAVIOUR CHANGE TODAY (the reason this is a drift fix, not a feature):
// the predicate the trigger now reads answers exactly what the deleted id test
// answered, for every backend that ships — and for the two falsy shapes the
// call site really passes (a bare string session key, and an unknown backend),
// where `sessionOrKey?.backend` is undefined.
for (const id of [...Object.keys(BACKEND_META), 'gemini', undefined])
  ok(backendFeatureCaps(id).renameWriteback === (id === 'codex'), `renameWriteback(${String(id)}) === (id==='codex') — the trigger's verdict is unchanged for every shipped backend`);
ok(backendFeatureCaps(undefined).renameWriteback === false && backendFeatureCaps('gemini').renameWriteback === false,
  '…and an unknown/absent backend gets the all-false row (chrome never asks for something the harness cannot do)');


// ── PER-SESSION GIT WORKTREE (owner ruling 9) ──
// The caps row is the ONE gate every surface reads, so the client mirror is
// deep-compared here: a drifted mirror would offer a checkbox for a flag the
// spawn refuses (exactly the §2.13 `review` drift this suite exists to stop).
console.log('— worktree caps (owner ruling 9)');
{
  for (const id of Object.keys(BACKEND_META)) {
    const server = capsOf(id).worktree, client = BACKEND_META[id].caps?.worktree;
    ok(!!server && typeof server.supported === 'boolean', `${id}: server backend-caps declares a worktree row`);
    // A META row that declares `caps` at all MUST carry the mirror; a row with
    // no caps object (shell — terminal-only, no feature chrome) reads the
    // all-false NO_WORKTREE default, which is what the server row says too.
    // Both spellings are asserted, so neither side can drift alone.
    if (BACKEND_META[id].caps) ok(JSON.stringify(client) === JSON.stringify(server), `${id}: client META caps.worktree deep-equals the server row (no drift)`, JSON.stringify({ client, server }));
    else ok(client === undefined && server.supported === false, `${id}: no client caps row at all ⇒ the server row must be the all-false one`, JSON.stringify(server));
    ok(JSON.stringify(worktreeCapsFor(id)) === JSON.stringify(worktreeCaps(id)), `${id}: the two readers (client worktreeCapsFor / server worktreeCaps) agree`);
  }
  // The FACTS, dumped from `claude --help` on 2.1.257 and measured on a real
  // repo (see the caps-row comment): only claude has the flag, it is spelled
  // --worktree, and it needs a git repository.
  ok(gateOf(capsOf('claude').worktree.supported) && capsOf('claude').worktree.flag === '--worktree' && capsOf('claude').worktree.requiresGitRepo === true
    && verdictOf(['codex', 'shell', 'opencode', 'antigravity'].every((id) => capsOf(id).worktree.supported === false)),
    'claude is the only harness with the flag, spelled exactly --worktree, needing a git repo');
  ok(worktreeCaps('gemini') === NO_WORKTREE, "an unknown backend gets the all-false NO_WORKTREE row (never claude's by accident)");
  // NEVER --tmux (its own help: "Create a tmux session for the worktree
  // (requires --worktree)") — dtach is the persistence layer.
  const capsSrc = fs.readFileSync(path.join(REPO, 'src/backend-caps.js'), 'utf8');
  const adapterSrc = fs.readFileSync(path.join(REPO, 'src/adapters/claude-code.js'), 'utf8');
  ok(!/flag:\s*'--tmux'/.test(capsSrc) && !/args\.push\('--tmux'/.test(adapterSrc) && verdictOf(/--tmux must never be spawned/.test(adapterSrc)),
    'no harness declares --tmux and the claude adapter never pushes it');
  // REFUSAL is a tri-state read: only a DEFINITIVE "not a repo" refuses.
  ok(!worktreeRefusal({ backend: 'claude', want: false, isGitRepo: false }), 'worktreeRefusal: not asked ⇒ no refusal, whatever the probe said');
  ok(worktreeRefusal({ backend: 'codex', want: true, isGitRepo: true })?.reason === 'unsupported', 'worktreeRefusal: a harness without the flag refuses with `unsupported`');
  ok(worktreeRefusal({ backend: 'claude', want: true, isGitRepo: false })?.reason === 'not-a-git-repo', 'worktreeRefusal: a definitive non-repo refuses with `not-a-git-repo`');
  ok(worktreeRefusal({ backend: 'claude', want: true, isGitRepo: null }) === null, 'worktreeRefusal: an UNANSWERABLE probe (null) is NOT a refusal — the CLI speaks for itself');
  // THE HOOK ESCAPE — the CLI's gate is `WorktreeCreate hook OR git repo`
  // (2.1.257: `if(!pX() && !await rh())`, pX = fB("WorktreeCreate").length>0).
  // Mirroring only the repo half is a FALSE REFUSAL of exactly the setup the
  // CLI's own error text recommends ("Configure a WorktreeCreate hook in
  // settings.json to use --worktree with other VCS systems").
  ok(capsOf('claude').worktree.hookEscape === 'WorktreeCreate', 'the caps row NAMES the hook event that makes a non-repo legal');
  ok(worktreeRefusal({ backend: 'claude', want: true, isGitRepo: false, hasWorktreeHook: true }) === null,
    'worktreeRefusal: a definite WorktreeCreate hook RESCUES a definite non-repo (the CLI would have accepted it)');
  ok(worktreeRefusal({ backend: 'claude', want: true, isGitRepo: false, hasWorktreeHook: null })?.reason === 'not-a-git-repo',
    'worktreeRefusal: an UNKNOWN hook still refuses a KNOWN non-repo (the alternative is the instantly-dead window)');
  ok(worktreeRefusal({ backend: 'claude', want: true, isGitRepo: false, hasWorktreeHook: false })?.hookEscape === 'WorktreeCreate',
    'worktreeRefusal: the refusal CARRIES the escape hatch so the message can name it (no dead end for a non-git VCS)');
  // NEGATIVE CONTROL: the hook may only ever RESCUE — it can never itself
  // cause, or suppress, an `unsupported` refusal on a harness without the flag.
  ok(worktreeRefusal({ backend: 'codex', want: true, isGitRepo: true, hasWorktreeHook: true })?.reason === 'unsupported'
    && worktreeRefusal({ backend: 'claude', want: true, isGitRepo: true, hasWorktreeHook: false }) === null,
    'NEGATIVE CONTROL: the hook never creates a refusal and never overrides `unsupported`');
  // WIRING PIN (2.355.0's law: a pure fix with no staged call site is a fix
  // that ships dead) — ws-create must actually probe the hook and hand it to
  // the rule, on BOTH transports.
  const wsCreateSrc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  ok(gateOf(/claudeWorktreeHookConfigured/.test(wsCreateSrc)) && gateOf(/hooks\.WorktreeCreate/.test(wsCreateSrc))
    && gateOf(/worktreeRefusal\(\{[^}]*hasWorktreeHook\b/.test(wsCreateSrc)) && verdictOf(/__VS_WTHOOK_YES__/.test(wsCreateSrc)),
    'WIRING: ws-create probes the hook locally AND over the host shell, and passes it to worktreeRefusal');
  ok(verdictOf(/refusal\.hookEscape/.test(wsCreateSrc)), 'WIRING: the refusal message names the hook escape hatch from the caps row');
  // WHICH SPAWNS PASS THE FLAG (2.1.257 decompiled): a resume RE-ENTERS the
  // recorded worktree by itself (y6(host, se.worktreeSession)), a fork STRIPS
  // the binding (Une(se,{stripWorktreeSession:true})).
  const wt = (o) => worktreeSpawnArgs({ backend: 'claude', ...o });
  ok(JSON.stringify(wt({ want: true }).args) === '["--worktree"]' && wt({ want: true }).why === 'new', 'worktreeSpawnArgs: a NEW session passes --worktree with NO name (the CLI mints a unique one)');
  ok(wt({ want: true, resume: true }).pass === false && wt({ want: true, resume: true }).why === 'resume-rebinds', 'worktreeSpawnArgs: a plain RESUME passes NOTHING (the CLI re-enters its own recorded worktree; a second flag = a SECOND worktree)');
  ok(JSON.stringify(wt({ want: true, resume: true, fork: true }).args) === '["--worktree"]' && wt({ want: true, resume: true, fork: true }).why === 'fork', 'worktreeSpawnArgs: a FORK passes it again (--fork-session strips the binding)');
  ok(wt({ want: false }).args.length === 0 && worktreeSpawnArgs({ backend: 'codex', want: true }).args.length === 0, 'worktreeSpawnArgs: not asked / unsupported harness ⇒ no args');
  // The client surfaces gate on the CAPS ROW, never on a backend id.
  const appSrc = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8');
  const propsSrc = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  ok(gateOf(/worktreeCapsFor\(backend\)\.supported/.test(appSrc)) && gateOf(/worktreeCapsFor\(s\.backend \|\| 'claude'\)/.test(propsSrc))
    && !/backend === 'claude'[^\n]*worktree/.test(appSrc) && !/worktree[^\n]*backend === 'claude'/.test(propsSrc),
    'the New Session row + the Session Properties row gate on worktreeCapsFor(backend).supported (no backend-id branch)');
  // BOTH surfaces are a real CHECKBOX writing the same per-session key, so the
  // pick a user makes in the dialog and the one they change later are ONE
  // fact (`cfg.worktree`), which resumeSession/fork read back.
  const lifeSrc = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
  const sideSrc = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-state.js'), 'utf8');
  ok(gateOf(/id="input-worktree"/.test(fs.readFileSync(path.join(REPO, 'public/index.html'), 'utf8')))
    && gateOf(/getElementById\('input-worktree'\)\?\.checked/.test(appSrc))
    && verdictOf(/setSessionConfig\?\.\(s, \{ \.\.\.\(sidebar\.getSessionConfig\?\.\(s\) \|\| \{\}\), worktree: cb\.checked \}\)/.test(propsSrc)),
    'the tick is a CHECKBOX in both places, writing the one per-session key (dialog → create, properties → cfg.worktree)');
  ok(gateOf(/if \(config\?\.worktree === true \|\| config\?\.worktree === false\) clean\.worktree = config\.worktree;/.test(sideSrc))
    && !/'outputStyle', 'worktree'\]/.test(sideSrc)
    && verdictOf(/worktree: worktree !== undefined \? worktree : savedCfg\.worktree/.test(lifeSrc)),
    "…and the saved pick SURVIVES as a TRI-STATE (sidebar-state persists an explicit false like autoResume — the truthy list would erase an untick; resumeSession reads it back)");
}

// ── THE 「可用工具」 ROW (lane new-session-form): `toolAllowlist` = the harness's OWN per-session tool switch — a flag
// on its command line, never a VibeSpace rule. Re-derived per descriptor: the row's shape, the descriptor's caps IS the
// row, the client mirror deep-equals it, and the adapter CONSUMES a pick exactly when the row exists (driven, never
// grepped); then the PURE rule (closed vocabularies; a ✗ Bash never reaches argv) and each adapter's spelling.
console.log('— toolAllowlist caps (the New Session form\'s 可用工具 row)');
{
  const { toolAllowlistCaps, toolAllowlistArgs } = require(path.join(REPO, 'src/backend-caps.js'));
  const { toolAllowlistFor, toolAllowlistArgs: clientToolArgs } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const shapeOk = (r) => r === null || (!!r && (r.kind === 'tools'
    ? Array.isArray(r.tools) && r.tools.length > 0 && Array.isArray(r.keep) && r.keep.every((k) => r.tools.includes(k)) && /^--/.test(r.allow) && /^--/.test(r.deny)
    : r.kind === 'sandbox' && Array.isArray(r.sandbox) && r.sandbox.length > 0 && Array.isArray(r.approval) && r.approval.length > 0 && /^--/.test(r.sandboxFlag) && /^--/.test(r.approvalFlag)));
  const pickFor = (r) => (!r ? { allow: ['Read'] } : r.kind === 'tools' ? { allow: [r.tools[0]], deny: [r.tools.find((x) => !r.keep.includes(x) && x !== r.tools[0])] } : { sandbox: r.sandbox[0], approval: r.approval[0] });
  for (const id of harnessIds()) {
    const h = harnessOf(id); const row = capsOf(id).toolAllowlist;
    ok(gateOf(Object.prototype.hasOwnProperty.call(capsOf(id), 'toolAllowlist')) && verdictOf(shapeOk(row)), `${id}: caps declares a toolAllowlist row of a known shape (${row ? row.kind : 'none'})`, JSON.stringify(row));
    ok(verdictOf(same(h.caps?.toolAllowlist ?? null, row ?? null)), `${id}: the descriptor's caps row IS the row capsOf answers`);
    if (BACKEND_META[id]?.caps) ok(verdictOf(same(BACKEND_META[id].caps.toolAllowlist ?? null, row ?? null)), `${id}: the client META mirror deep-equals the server row (no drift)`, JSON.stringify({ client: BACKEND_META[id].caps.toolAllowlist, server: row }));
    ok(verdictOf(same(toolAllowlistFor(id), toolAllowlistCaps(id))), `${id}: the two readers agree (client toolAllowlistFor / server toolAllowlistCaps)`);
    if (h.kind !== 'chat') continue;
    const ad = registry.get(id);
    const spawnOf = (o) => { const s = ad.buildSessionArgs(o); return JSON.stringify({ args: s.args, env: s.env || {} }); };
    const consumed = ['chat', 'terminal'].some((mode) => { const base = { cwd: '/tmp', mode, permissionMode: 'default', settings: {} }; try { return spawnOf(base) !== spawnOf({ ...base, tools: pickFor(row) }); } catch { return false; } });
    ok(consumed === !!row, `${id}: the adapter ${row ? 'CONSUMES a pick of its row' : 'never forwards a pick (it declares no row)'} — driven through buildSessionArgs`);
  }
  const TOOL_ROW_KIND = { claude: 'tools', codex: 'sandbox', shell: null, opencode: null, antigravity: null };   // every harness: its row's kind (null = no row)
  ok(verdictOf(harnessIds().every((id) => id in TOOL_ROW_KIND && (capsOf(id).toolAllowlist?.kind ?? null) === TOOL_ROW_KIND[id])),
    'claude: --allowedTools / --disallowedTools · codex: sandbox + approval · a plain shell, opencode, antigravity: no row', JSON.stringify(Object.fromEntries(harnessIds().map((id) => [id, capsOf(id).toolAllowlist?.kind ?? null]))));
  ok(toolAllowlistCaps('gemini') === null && toolAllowlistFor('gemini') === null, 'an unknown backend has no row (never claude\'s by accident)');
  ok(verdictOf(capsOf('claude').toolAllowlist.keep.includes('Bash')), 'the claude row KEEPS Bash: its ✗ is refused');
  const A = (pick) => toolAllowlistArgs({ backend: 'claude', pick });
  ok(verdictOf(same(A({ allow: ['Edit', 'Read'], deny: ['WebFetch'] }).args, ['--allowedTools', 'Read,Edit', '--disallowedTools', 'WebFetch'])), 'claude: one comma list per flag, in the row\'s order');
  const bash = A({ deny: ['Bash'] });
  ok(bash.args.length === 0 && gateOf(bash.dropped.includes('Bash')) && bash.dirty === false && bash.pick === null, 'a ✗ Bash NEVER reaches argv — deny beats allow, it would block the Bash(vibespace-…:*) allow rules the reporting CLIs ride (named in `dropped`)');
  ok(verdictOf(same(A({ allow: ['Bash'] }).args, ['--allowedTools', 'Bash'])), 'a ✓ Bash is passed (it narrows nothing)');
  const forged = A({ allow: ['Read', 'Bash(rm:*)', '--dangerously-skip-permissions'], deny: ['Read', 'Write'] });
  ok(gateOf(same(forged.allow, ['Read'])) && gateOf(same(forged.deny, ['Write'])) && gateOf(forged.dropped.includes('Bash(rm:*)')) && gateOf(forged.dropped.includes('--dangerously-skip-permissions')) && verdictOf(forged.dropped.includes('Read')),
    'outside the closed list ⇒ DROPPED (never a flag, never a rule pattern on argv); a tool both ✓ and ✗ stays ✓');
  const C = (pick) => toolAllowlistArgs({ backend: 'codex', pick });
  ok(gateOf(same(C({ sandbox: 'read-only', approval: 'never' }).args, ['--ask-for-approval', 'never', '--sandbox', 'read-only'])) && gateOf(same(C({ sandbox: 'nope', approval: '' }).dropped, ['nope'])) && C({}).dirty === false,
    'codex: the closed words only (an empty half is no pick)');
  ok(toolAllowlistArgs({ backend: 'shell', pick: { allow: ['Read'] } }).args.length === 0 && toolAllowlistArgs({ backend: 'shell', pick: { allow: ['Read'] } }).dropped[0] === 'unsupported', 'a harness without the row: nothing, said `unsupported`');
  ok(clientToolArgs === toolAllowlistArgs, 'the form\'s command-line preview IS the function the spawn runs (re-exported through agent-meta)');
  // the claude adapter's spelling — chat AND terminal; the flags sit before every later flag (a dash ends the variadic list)
  const claude = registry.get('claude');
  for (const mode of ['chat', 'terminal']) {
    const a = claude.buildSessionArgs({ cwd: '/tmp', mode, permissionMode: 'bypassPermissions', effort: 'high', settings: {}, tools: { allow: ['Read'], deny: ['WebFetch', 'Bash'] } }).args;
    const i = a.indexOf('--allowedTools'), j = a.indexOf('--disallowedTools');
    ok(i > a.indexOf('--permission-mode') && a[i + 1] === 'Read' && j === i + 2 && a[j + 1] === 'WebFetch' && a.indexOf('--effort') === j + 2, `claude ${mode}: --allowedTools Read --disallowedTools WebFetch, right after the mode and before --effort (the ✗ Bash dropped)`, a.join(' '));
  }
  ok(!claude.buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: 'default', settings: {} }).args.some((x) => /Tools$/.test(x)), 'claude: no pick ⇒ neither flag (the harness\'s own settings stand)');
  const allowRules = (() => { const s = claude.buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: 'default', settings: {}, tools: { deny: ['Bash', 'WebFetch'] } }).args; const k = s.indexOf('--settings'); try { return JSON.parse(s[k + 1]).permissions.allow; } catch { return []; } })();
  ok(verdictOf(allowRules.some((r) => /^Bash\(vibespace-/.test(r))), 'with a ✗ attempted on Bash the spawn still carries the Bash(vibespace-…) allow rules');
  // the codex adapter: terminal argv, chat env (the wrapper's withToolsPick), the degraded machine keeps its forced sandbox
  const codex = registry.get('codex');
  const ct = codex.buildSessionArgs({ cwd: '/tmp', mode: 'terminal', permissionMode: 'safe-yolo', settings: {}, tools: { sandbox: 'read-only' } });
  ok(ct.args[ct.args.indexOf('--sandbox') + 1] === 'read-only' && ct.args[ct.args.indexOf('--ask-for-approval') + 1] === 'on-failure', 'codex terminal: the sandbox pick replaces the mode\'s, the approval half stays the mode\'s', ct.args.join(' '));
  const cc = codex.buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: '', settings: {}, tools: { approval: 'never' } });
  ok(cc.env.CODEX_WEBUI_APPROVAL_POLICY === 'never' && cc.env.CODEX_WEBUI_SANDBOX === 'workspace-write' && verdictOf(same(JSON.parse(cc.env.CODEX_WEBUI_TOOLS_PICK || 'null'), { approval: 'never' })), 'codex chat: the pick rides CODEX_WEBUI_TOOLS_PICK (one JSON row) beside the resolved policy');
  ok(codex.buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: '', settings: {} }).env.CODEX_WEBUI_TOOLS_PICK === '', 'codex chat: no pick ⇒ the env is empty (the wrapper keeps the mode\'s own answer)');
  const { CodexAdapter } = require(path.join(REPO, 'src/adapters/codex.js'));
  const degraded = new CodexAdapter({ codexCmd: 'codex', codexSandboxSupported: false, ptyWrapper: '/w/pty', chatWrapper: '/w/codex' }).buildSessionArgs({ cwd: '/tmp', mode: 'terminal', permissionMode: '', settings: {}, tools: { sandbox: 'read-only', approval: 'never' } });
  ok(degraded.args[degraded.args.indexOf('--sandbox') + 1] === 'danger-full-access' && degraded.args[degraded.args.indexOf('--ask-for-approval') + 1] === 'never', 'a machine without codex-linux-sandbox keeps its forced danger-full-access (a sandbox pick there would promise what it cannot enforce); the approval half still applies');
  const wrap = fs.readFileSync(path.join(REPO, 'data/bin/codex-chat-wrapper.js'), 'utf8');
  ok(gateOf(/let currentPermission = asItRuns \? NOT_READ : withToolsPick\(resolvePermissionMode\(permissionMode\), process\.env\.CODEX_WEBUI_TOOLS_PICK \|\| ''\);/.test(wrap))
    && gateOf(/CP\.CODEX_APPROVALS\.includes\(p\.approval\)/.test(wrap)) && verdictOf(same(capsOf('codex').toolAllowlist.approval, require(path.join(REPO, 'src/codex-permission-table.js')).CODEX_APPROVALS)),
    'the codex chat wrapper applies the pick at start, re-checked against the row\'s own approval words');
  // what the form draws as a mode's own (the one table, src/codex-permission-table.js) = what the adapter really resolves for every mode the dialog offers
  for (const mode of ['', 'read-only', 'safe-yolo', 'yolo']) {
    const p = codex.buildSessionArgs({ cwd: '/tmp', mode: 'terminal', permissionMode: mode, settings: {} }).permission;
    ok(verdictOf(same(require(path.join(REPO, 'src/codex-permission-table.js')).codexPermissionOf(mode), { approval: p.approvalPolicy, sandbox: p.sandbox })), `the form's codex default for mode «${mode || 'default'}» is resolveCodexPermissionMode's (${p.sandbox} · ${p.approvalPolicy})`);
  }
  // the client row gates on the CAPS ROW, never an id
  const formSrc = fs.readFileSync(path.join(REPO, 'src/lib/new-session-form.js'), 'utf8');
  ok(gateOf(/const row = terminalOnly\(be\) \? null : toolAllowlistFor\(be\);/.test(formSrc)) && !/backend === 'claude'|be === 'claude'|be === 'codex'/.test(formSrc), 'the 可用工具 row exists exactly when toolAllowlistFor(backend) answers a row (no backend-id branch)');
}

const wsCreateSrc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');

// ── THE PICK vs THE LIVE FACT (round-2 verifier, MAJOR + the untick it exposed)
// Two different things, and every surface that asks "would the NEXT run of this
// conversation be isolated?" must answer with ONE function.
{
  const pick = (saved, live) => worktreePick({ saved, live });
  ok(pick(true, false) === true && pick(true, true) === true, 'worktreePick: an explicit tick wins, whatever this run turned out to be');
  ok(pick(false, true) === false && pick(false, false) === false,
    'worktreePick: an explicit UNTICK is a DECISION — a live isolated run never resurrects it (the accept-and-ignore the truthy-only key used to produce)');
  ok(pick(undefined, true) === true && pick(undefined, false) === false,
    'worktreePick: no pick on record ⇒ this RUN answers (the normal state right after a New Session tick — the conversation has no id yet)');
  // NEGATIVE CONTROL: the rule is not "any falsy saved value defers to live" —
  // that is precisely the shape that made the untick unrepresentable.
  ok(pick(false, true) !== pick(undefined, true),
    'NEGATIVE CONTROL: `false` and `undefined` are DIFFERENT answers under the same live fact (a truthy test collapses them and the untick disappears)');
  ok(worktreeLatchWrite({ saved: undefined, live: true }) === true, 'worktreeLatchWrite: an ABSENT pick records what this run turned out to be');
  ok(worktreeLatchWrite({ saved: undefined, live: false }) === null
    && worktreeLatchWrite({ saved: true, live: false }) === null
    && worktreeLatchWrite({ saved: true, live: true }) === null,
    'worktreeLatchWrite: ONE-WAY — it never writes OFF, and never rewrites a pick that already exists');
  ok(worktreeLatchWrite({ saved: false, live: true }) === null,
    'NEGATIVE CONTROL: an explicit `false` is never overruled by a live isolated run (a fact we were wrong about is not a preference the user changed — and neither is one they revoked)');
  ok(clientWorktreePick === worktreePick && clientWorktreeLatchWrite === worktreeLatchWrite,
    'the CLIENT surfaces import the SAME function objects through agent-meta (no paraphrase — the fork lost the pick entirely by having none)');
}

// ── WIRING: who actually PRODUCES each branch of worktreeSpawnArgs ──────────
{
  const propsSrc2 = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  const lifeSrc2 = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
  const viewSrc = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  ok(gateOf(/cb\.checked = worktreePick\(\{ saved: cfg\.worktree, live \}\);/.test(propsSrc2))
    && gateOf(/worktree: cb\.checked \}\)/.test(propsSrc2)) && !/worktree: cb\.checked \|\| undefined/.test(propsSrc2),
    'WIRING: the Session Properties checkbox READS worktreePick and WRITES a boolean (so unticking sticks)');
  // The fork call site — the round-2 MAJOR. `fork ⇒ pass` had no producer at
  // all: `_doForkSession`'s createSession carried no `worktree` key, so the
  // branch was pinned by a call no site could make.
  const forkBlock = lifeSrc2.slice(lifeSrc2.indexOf('async _doForkSession('), lifeSrc2.indexOf('// Open a stopped session as view-only'));
  ok(forkBlock.length > 200 && gateOf(/worktreePick\(\{ saved: forkCfg\.worktree, live: sessionInfo\.worktree \}\)/.test(forkBlock))
    && verdictOf(/worktree: forkWorktree \|\| undefined,/.test(forkBlock)),
    'WIRING: _doForkSession RESOLVES the pick and passes it on the create (a fork is the other spawn that emits --worktree)');
  ok(gateOf(/const wtWillPass = worktreeSpawnArgs\(\{/.test(wsCreateSrc)) && gateOf(/if \(wtWillPass\) \{/.test(wsCreateSrc))
    && gateOf(/resume: !!\(data\.resume && data\.resumeId\)/.test(wsCreateSrc)) && verdictOf(/fork: !!data\.fork/.test(wsCreateSrc)),
    'WIRING: the ws-create repo preflight gates on the EMITTED decision, not on the tick (a resume never sends the flag)');
  // BOTH entry points reach the one latch, and BOTH bodies are prototype
  // methods — scripts/test-worktree-userchan-ui.mjs drives them for real. The
  // ws branch is now a one-line delegation precisely because a body that lives
  // only inside the live-view constructor closure can be pinned by grep and by
  // nothing else (which is how the pre-fix dead write stayed green).
  ok(gateOf(/msg\.type === 'worktree-path'[\s\S]{0,2000}this\._onWorktreePath\(msg\);/.test(viewSrc))
    && gateOf(/_onWorktreePath\(msg\) \{[\s\S]{0,240}this\._latchWorktreePick\(\);/.test(viewSrc))
    && gateOf(/if \('worktree' in meta\) \{[\s\S]{0,80}this\._latchWorktreePick\(\);/.test(viewSrc))
    && verdictOf(/worktreeLatchWrite\(\{ saved: cfg\.worktree, live: this\._worktree \}\) === true/.test(viewSrc)),
    'WIRING: BOTH chat-view entry points run the one latch, and both bodies are drivable prototype methods (the worktree-path branch used to write a field nobody read)');
  // The swap bookkeeping (round-2 verifier, MAJOR): six sites, one helper (the
  // 4th since 2.369.118: a live Workflow card re-rendered on its taskInfo edit; the 5th
  // since 2.369.209: a pending Bash call re-drawn as its machine card on the live exitCard edit; the 6th, row B-1b6a: a card
  // that ended without a result, drawn whole on news of its request, which its head speaks of too).
  ok((viewSrc.match(/this\._swapMessageEl\(/g) || []).length === 6
    && gateOf(/_swapMessageEl\(oldEl, newEl, id\) \{/.test(viewSrc))
    && !/if \(next\) el\.replaceWith\(next\);/.test(viewSrc),
    'WIRING: every in-place message re-render goes through _swapMessageEl (the tool-card swap was a bare replaceWith)');
}

// ── THE PREFLIGHT, DRIVEN THROUGH THE REAL ws-create HANDLER ────────────────
// Not a grep: the handler is constructed with stub deps and a `buildSessionArgs`
// that THROWS a sentinel, so execution stops exactly where the spawn would
// start — every refusal above it is real, and nothing is ever spawned.
{
  const SENTINEL = Symbol('spawn');
  const drive = async (mod, data) => {
    const sent = [], built = [];
    const adapter = { installed: true, buildSessionArgs(o) { built.push(o); const e = new Error('probe'); e[SENTINEL] = true; throw e; } };
    const handler = mod.createWsCreateHandler({
      ctx: {
        activeSessions: new Map(), WS_OPEN: 1, adapterRegistry: { get: () => adapter },
        sessionCounterRef: { value: 0 }, hosts: null, accounts: null, os, fs, path,
        serverSetting: () => '', SOCKETS_DIR: scratch('wtprobe-sockets'), BUFFERS_DIR: path.join(scratch('wtprobe-hub'), 'buffers'),
        ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),   // unit «billing pick alive»: the spec is built after the account block — the dirs are made before it
        broadcastActiveSessions() { }, broadcastToSession() { },
      },
      agentEnv: () => ({}), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
      execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null,
      getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p,
    });
    try { await handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, data, new Set()); }
    catch (e) { if (!e[SENTINEL]) throw e; }
    return { codes: sent.map((m) => m.code || m.type), built };
  };
  const NOREPO = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-notarepo-'));
  const RID = '11111111-2222-3333-4444-555555555555';
  const base = { backend: 'claude', mode: 'chat', cwd: NOREPO, worktree: true, reqId: 'r' };
  const wsCreate = require(path.join(REPO, 'src/ws-create.js'));

  const newSess = await drive(wsCreate, { ...base });
  ok(newSess.codes.join() === 'worktree-not-a-git-repo' && newSess.built.length === 0,
    'PREFLIGHT: a NEW session in a non-repo is refused BEFORE the spawn (the instantly-dead window this exists to prevent)', JSON.stringify(newSess.codes));
  const resumed = await drive(wsCreate, { ...base, resume: true, resumeId: RID, ignoreNoConvo: true });
  ok(resumed.codes.length === 0 && resumed.built.length === 1 && resumed.built[0].worktree === true && resumed.built[0].fork === false,
    'PREFLIGHT: a plain RESUME of the same conversation in the same non-repo folder is NOT refused — the spawn would not send the flag at all (round-2 verifier)', JSON.stringify(resumed.codes));
  ok(worktreeSpawnArgs({ backend: 'claude', want: true, resume: true, fork: false }).args.length === 0,
    '…and the adapter proves it: the same options emit no --worktree (the refusal would have been for a flag nobody sends)');
  const forked = await drive(wsCreate, { ...base, resume: true, fork: true, resumeId: RID, ignoreNoConvo: true });
  ok(forked.codes.join() === 'worktree-not-a-git-repo' && forked.built.length === 0,
    'NEGATIVE CONTROL: a FORK in that same non-repo IS still refused — it really does emit --worktree, so the gate is the decision and not a blanket skip', JSON.stringify(forked.codes));
  const codexResume = await drive(wsCreate, { ...base, backend: 'codex', resume: true, resumeId: 'th_x', ignoreNoConvo: true });
  ok(codexResume.codes.join() === 'worktree-unsupported' && codexResume.built.length === 0,
    'NEGATIVE CONTROL: `unsupported` stays UNCONDITIONAL — a harness with no such flag refuses on a resume too (accept-and-ignore is the 2.361.4 failure)', JSON.stringify(codexResume.codes));

  // MUTATION CONTROL: the pre-fix gate, reproduced from the product source. The
  // copy's `require` is re-bound to the real path (MUTH), so its relative
  // requires resolve exactly as the original's.
  const mutSrc = editAnchor(wsCreateSrc, 'if (wtWillPass) {', 'if (data.worktree) {', "src/ws-create.js");
  ok(mutSrc !== wsCreateSrc, 'MUTATION CONTROL: the gate is one identifiable line');
  const mutPath = MUTH.write('src/ws-create.js', mutSrc, 'negctl');
  try {
    const mutResume = await drive(require(mutPath), { ...base, resume: true, resumeId: RID, ignoreNoConvo: true });
    ok(mutResume.codes.join() === 'worktree-not-a-git-repo' && mutResume.built.length === 0,
      '…and with it the RESUME is refused again — the pre-fix behaviour, reproduced from the product source (so the leg above measures the fix)', JSON.stringify(mutResume.codes));
  } finally { /* MUTH's scratch dir is removed at exit */ }
  try { fs.rmSync(NOREPO, { recursive: true, force: true }); } catch { }
}


// ── AUTO-RESUME CONFORMANCE (owner ruling 2026-09-08: "auto resume 应该是通用的,
// 只要支持 hook/注入的 harness 都支持, 形式可以不一样") ──────────────────────
// The feature is VibeSpace's own and harness-neutral; only TWO facts differ per
// harness and both are on the descriptor — quota.signalFromStream (how a LIMIT
// shows up) and resume {form, deliver} (how a TURN is restarted). So every
// registered harness gets the SAME conformance run: the caps row is re-derived
// from the descriptor in both directions, a harness that can be continued
// proves it CAN be (arm → fire, delivered through its OWN verb into a stub of
// its own channel), and a harness that cannot is never armed and never offered.
console.log('— auto-resume conformance (owner ruling 2026-09-08)');
{
  const { deriveAutoResume, AUTO_RESUME_FORMS, NO_AUTO_RESUME } = require(path.join(REPO, 'src/backend-caps.js'));
  const reg = require(path.join(REPO, 'src/harnesses'));
  const { NULL_QUOTA } = require(path.join(REPO, 'src/harnesses/null-quota.js'));
  const arMod = require(path.join(REPO, 'src/server/auto-resume.js'));

  // (a) THE ROW IS DERIVED, NOT DECLARED — recompute it from the descriptor and
  // compare, so a hand-edited caps literal (or a stale placeholder the registry
  // failed to overwrite) is red rather than a silent capability claim.
  for (const id of reg.ids()) {
    const h = reg.get(id);
    const want = deriveAutoResume({
      hasLimitSignal: !!h.quota && h.quota !== NULL_QUOTA && h.quota.signalFromStream !== NULL_QUOTA.signalFromStream,
      resumeForm: h.resume ? h.resume.form : null, resumeOnly: h.resume ? h.resume.only : null,
    });
    ok(JSON.stringify(capsOf(id).autoResume) === JSON.stringify(want),
      `${id}: caps.autoResume is DERIVED from the descriptor (${JSON.stringify(want)})`, JSON.stringify(capsOf(id).autoResume));
    ok(want.resume === null || verdictOf(AUTO_RESUME_FORMS.includes(want.resume)), `${id}: its resume form is in the closed set`);
    ok(want.supported === (want.signal && want.resume !== null), `${id}: 'supported' is exactly signal AND a verb — never hand-set`);
  }
  ok(JSON.stringify(capsOf('gemini').autoResume) === JSON.stringify(NO_AUTO_RESUME), 'an UNREGISTERED backend answers the honest nothing (no fallthrough to claude)');
  // the four measured rows, named, so a silent flip is visible in the diff
  ok(capsOf('claude').autoResume.resume === 'message' && capsOf('codex').autoResume.resume === 'turn-start'
    && capsOf('opencode').autoResume.resume === 'prompt' && capsOf('shell').autoResume.resume === null,
    'the four harnesses each declare their OWN verb form (message / turn-start / prompt / none)');
  ok(capsOf('opencode').autoResume.supported === false && capsOf('opencode').autoResume.resume === 'prompt',
    'opencode CAN be continued but has no limit signal (ACP v1 exposes no subscription window) ⇒ not offered, honestly');
  // lane agy-wall-signal: antigravity READS a limit (the wall its stream names, quota.signalFromStream); since r15151 it declares a resume verb
  // for ONE occasion — its pool moved the conversation at a limit — and the (b) loop below proves no other wait arms it
  ok(JSON.stringify(capsOf('antigravity').autoResume) === JSON.stringify({ signal: true, resume: 'prompt', supported: true, only: 'bound-move' }) && reg.resumeVerb('antigravity').only === 'bound-move' && typeof reg.resumeVerb('antigravity').stopReached === 'function'
    && reg.get('antigravity').quota.signalFromStream !== NULL_QUOTA.signalFromStream,
    'antigravity: a limit signal and a verb for its pool\'s move alone, with the proof asked before that continue');

  // B-4373 UNIT A (the coordinator's memo, law (1)): «MEMBER-BOUND» IS DERIVED — caps.pool AND accountBound (the descriptor's
  // store.accountBound), never a hand-set row: re-derived here both ways (every registered row; a contributed row that hand-sets it
  // against its own pool row is derived over; the literal table carries it nowhere but the honest default)
  {
    const BC = require(path.join(REPO, 'src/backend-caps.js'));
    for (const id of reg.ids()) {
      const h = reg.get(id), c = capsOf(id), want = c.pool === true && !!(h.store && h.store.accountBound === true);
      ok(c.memberBound === want && BC.deriveMemberBound(c) === want && (c.accountBound === true) === !!(h.store && h.store.accountBound === true),
        `${id}: caps.memberBound is DERIVED — pool (${c.pool}) AND its store's accountBound (${!!(h.store && h.store.accountBound)}) = ${want}`, String(c.memberBound));
    }
    BC.contributeCaps('mb-derive-a', { pool: true, accountBound: true });
    BC.contributeCaps('mb-derive-b', { pool: false, accountBound: true, memberBound: true });
    BC.contributeCaps('mb-derive-c', { pool: true, accountBound: false, memberBound: true });
    ok(capsOf('mb-derive-a').memberBound === true && capsOf('mb-derive-b').memberBound === false && capsOf('mb-derive-c').memberBound === false,
      'a contributed row is derived too: pool AND account-bound ⇒ member-bound; a hand-set true against either half is derived over (false)');
    for (const x of ['mb-derive-a', 'mb-derive-b', 'mb-derive-c']) BC.contributeCaps(x, null);
    const bcSrc = fs.readFileSync(path.join(REPO, 'src/backend-caps.js'), 'utf8');
    ok((bcSrc.match(/\bmemberBound\s*:/g) || []).length === 1 && verdictOf(/NO_CAPS = Object\.freeze\(\{ memberBound: false,/.test(bcSrc)),
      'no shipped caps literal hand-sets memberBound (only the unknown row\'s honest false)');
    ok(capsOf('nope-not-a-backend').memberBound === false, 'an unknown backend is never member-bound');
    // the limit a model spends: an OPTIONAL quota hook the registry checks (a declared non-function is refused by name)
    let refused = null;
    try { reg.validate({ ...reg.get('opencode'), id: 'mb-limit-bad', quota: { ...NULL_QUOTA, predict: { none: 'x' }, limitIdOf: 'G models' } }, { full: false }); } catch (e) { refused = e; }
    ok(!!refused && verdictOf(/quota\.limitIdOf must be a function/.test(refused.message)), 'quota.limitIdOf: a declared non-function is refused at registration', refused && refused.message);
    // B-574d U2b (主开发 r18262): whether its program states paid overage at all — an account that waits for a word its program never says would wait for good
    const states = (o, full) => { try { reg.validate({ ...reg.get('opencode'), id: 'mb-states', quota: { ...NULL_QUOTA, predict: { none: 'x' }, ...o } }, { full }); return ''; } catch (e) { return e.message; } }, wants = /quota\.statesOverage must be true or false/;
    ok(wants.test(states({ statesOverage: undefined }, true)) && wants.test(states({ statesOverage: 'yes' }, false)) && !wants.test(states({ statesOverage: false }, true)) && reg.list().every((h) => typeof h.quota.statesOverage === 'boolean'), 'quota.statesOverage: true or false on every harness; left out, or another word, it is refused at registration', { out: states({ statesOverage: undefined }, true), word: states({ statesOverage: 'yes' }, false) });
    const agyQ = reg.get('antigravity').quota, AW = require(path.join(REPO, 'src/harnesses/antigravity-wall.js'));
    ok(typeof agyQ.limitIdOf === 'function' && gateOf(['gemini-3-pro-high', 'claude-sonnet-4-6', 'gpt-5', 'mystery-model', null].every((x) => agyQ.limitIdOf(x) === AW.modelGroupOf(x)))
      && agyQ.limitIdOf('gemini-3-pro-high') === AW.GEMINI_GROUP && agyQ.limitIdOf('claude-sonnet-4-6') === AW.CLAUDE_GPT_GROUP && agyQ.limitIdOf('mystery-model') === null,
      'antigravity: quota.limitIdOf IS the wall\'s modelGroupOf (one rule) — a model of no known group answers null, never a guess');
  }
  // THE ON-DEMAND READ ON A WALL IS A DECLARED CAPABILITY (lane agy-wall-signal, the owner's ruling «A»): the door
  // (src/server/cli-usage-door.js) runs a harness's on-demand argv on a wall ONLY where its descriptor declares
  // `quota.onDemand.onWallSignal` — every registered harness asked through the REAL door with a counting spawn stub
  {
    const { EventEmitter } = require('events');
    const DOOR = require(path.join(REPO, 'src/server/cli-usage-door.js'));
    const spawned = [];
    const child = () => { const c = new EventEmitter(); c.stdin = { end() { } }; c.stdout = new EventEmitter(); c.stderr = new EventEmitter(); c.kill = () => { }; setImmediate(() => c.emit('close', 1, null)); return c; };
    const wallDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-wallcap-'));
    for (const id of reg.ids()) {
      const decl = reg.get(id).quota?.onDemand?.onWallSignal === true;
      const door = DOOR.createCliUsageDoor({ accounts: { get: (k) => ({ id: k, backend: id }), resolveForSpawn: () => ({ localEnv: { HOME: path.join(wallDir, 'h') } }) },
        harnessOf: (x) => reg.get(x), cliCmds: { check: async () => '/bin/false' }, cacheDir: wallDir, setting: () => 'manual', agentEnv: () => ({}),
        spawnImpl: () => { spawned.push(id); return child(); }, log: () => { } });
      const n0 = spawned.length;
      const r = await door.read('acct-' + id, { wall: true });
      ok(decl ? spawned.length === n0 + 1 : (spawned.length === n0 && r.ok === false),
        `${id}: ${decl ? 'DECLARES onDemand.onWallSignal ⇒ a wall read runs its on-demand argv once' : `declares no wall read ⇒ a wall read spawns NOTHING (${r.code})`}`, JSON.stringify(r));
    }
    ok(reg.ids().filter((id) => reg.get(id).quota?.onDemand?.onWallSignal === true).join(',') === 'antigravity', 'only antigravity declares the wall read (the owner\'s ruling names it)');
    try { fs.rmSync(wallDir, { recursive: true, force: true }); } catch { }
  }

  // (b) A DECLARED VERB REALLY WORKS: arm → fire, delivered through the
  // harness's OWN deliver() into a stub of its OWN channel. Driven through the
  // real module (its breaker, its gate, its persistence), never a paraphrase.
  const mkAr = (backend, extra = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-arconf-'));
    const sent = [];
    const sessions = new Map();
    const ar = arMod.create({
      dataDir: dir, activeSessions: sessions, serverSetting: () => true, log: () => { },
      // THE STUB CHANNEL: whatever the harness's verb decides to do, it reaches
      // the wire through exactly this one ORCH function (claude's chat stdin,
      // the codex wrapper's rpc lane, the ACP wrapper's prompt) — so a verb
      // that forgot to use it, or used something else, cannot pass.
      sendToSession: (id, s, text) => { sent.push({ id, text, backend: s.backend }); return true; },
      ...extra,
    });
    const s = { mode: 'chat', backend, pty: {}, _isStreaming: false, _autoResume: true };
    sessions.set('s1', s);
    return { ar, s, sent, dir, sessions };
  };
  for (const id of reg.ids()) {
    const verb = reg.resumeVerb(id);
    const w = mkAr(id);
    const rec = w.ar.armIfEnabled('s1', w.s, Date.now() + 60000, 'usage limit', { lane: null, bucket: 'fiveHour' });
    if (!verb) {
      ok(rec === null && w.ar.statusFor('s1').armed === false, `${id}: declares NO resume verb ⇒ never armed (a promise nobody can keep is not made)`);
      ok(w.ar.tick(Date.now() + 3600e3) === 0 && w.sent.length === 0, `${id}: …and nothing is ever fired at it`);
      ok(w.ar.statusFor('s1').resume === null, `${id}: …and the status says so, so no surface offers the toggle`);
    } else if (verb.only) {   // r15151: a verb for ONE occasion — a limit's own wait arms nothing; the occasion itself does, never on the clock
      const s1 = w.sent.length, no = rec === null && w.ar.statusFor('s1').armed === false && w.ar.tick(Date.now() + 3600e3) === 0;
      ok(no && w.sent.length === s1, `${id}: continues on '${verb.only}' alone ⇒ a limit's own wait is never armed, nothing is fired at it`);
      const arm = w.ar.armIfEnabled('s1', w.s, Date.now() + 60000, 'switched to a usable account (B)', { cause: { kind: verb.only } });
      ok(!!arm && w.ar.tick(Date.now() + 3600e3) === 0 && w.sent.length === 0, `${id}: …its own occasion arms it, and the clock never sends it (asked once, by whoever made the occasion)`);
      const went = w.ar.fireNow('s1', 'its own occasion', { cause: verb.only });
      await w.ar.whenSettled();
      ok(went !== false && w.sent.length === 1 && w.sent[0].backend === id && w.ar.statusFor('s1').armed === false, `${id}: …asked, the continue is DELIVERED through its own '${verb.form}' verb, once`, JSON.stringify(w.sent));
      const refusedBy = (resume) => { try { reg.validate({ ...reg.get(id), id: 'only-bad', resume }, { full: false }); return null; } catch (e) { return e.message; } };
      ok(verdictOf(/resume\.only must be one of/.test(refusedBy({ ...verb, only: 'whenever' }))) && verdictOf(/must bring resume\.stopReached/.test(refusedBy({ ...verb, stopReached: undefined }))), `${id}: an occasion of no known name, or that one without its proof, is refused at registration`);
    } else {
      ok(!!rec, `${id}: declares the '${verb.form}' verb ⇒ the wait is armed`);
      const fired = w.ar.tick(Date.now() + 60000 + 60000);
      await w.ar.whenSettled();   // r11645: the continue follows its record's landing (the writer's reply road)
      ok(fired === 1 && w.sent.length === 1 && w.sent[0].backend === id,
        `${id}: …and the continue is DELIVERED through its own '${verb.form}' verb into that harness's channel`, JSON.stringify(w.sent));
      // lane resume-words: the words that reach the channel ARE continuePromptFor's — the wall lifted on this account,
      // the facts about the CLI's reset time, the CLI's own sentence — unchanged by the harness's deliver road
      const want = typeof arMod.continuePromptFor === 'function' ? arMod.continuePromptFor({ cls: 'reset' }, null) : null;
      ok(!!want && !!w.sent[0] && w.sent[0].text === want && gateOf(/THIS message is the continue/.test(w.sent[0].text)) && verdictOf(/un-park it now/.test(w.sent[0].text)),
        `${id}: …the CONTINUE WORDS reach that channel unchanged (what the reset time was and was not, un-park, the CLI's continue)`, w.sent[0] && w.sent[0].text);
      ok(w.ar.statusFor('s1').armed === false, `${id}: …exactly once (the wait is spent)`);
      ok(w.ar.statusFor('s1').resume === verb.form, `${id}: …and the status names the form the surfaces gate on`);
    }
    try { fs.rmSync(w.dir, { recursive: true, force: true }); } catch { }
  }

  // (c) A VERB THAT REFUSES IS NOT A DELIVERY. The fire path must believe the
  // harness, not its own optimism: a deliver() that returns false leaves the
  // wait armed for the next tick rather than reporting a continue nobody sent.
  {
    const tried = [], charged = [], told = [];
    const w = mkAr('claude', { sendToSession: (id) => { tried.push(id); return false; }, noteSpend: (...a) => { charged.push(a); }, noteDelivered: (id, ok2) => { told.push(ok2); } });
    w.ar.armIfEnabled('s1', w.s, Date.now() + 1000, 'usage limit', { bucket: 'fiveHour' });
    const n0 = w.ar.tick(Date.now() + 60000);
    await w.ar.whenSettled();   // r11645: its record lands, the verb refuses, the wait is put back
    // r11891 T1: EXACT — the tick counts its ONE fire (its record went out), the verb was asked once and refused, NOTHING delivered or charged
    ok(n0 === 1 && tried.length === 1 && told.join() === 'false' && charged.length === 0 && w.ar.statusFor('s1').armed === true, 'a verb that could not deliver: ONE fire counted, the verb asked once and refusing, NOTHING delivered or charged — the promise left standing (never a phantom continue)', { n0, tried: tried.length, told, charged: charged.length });
    try { fs.rmSync(w.dir, { recursive: true, force: true }); } catch { }
  }

  // (d) NO SURFACE MAY BRANCH ON A BACKEND ID around auto-resume. The census is
  // derived from the source, not from a list somebody remembered to update, and
  // it is proven on a PLANTED gate before it is trusted to report a clean tree.
  {
    // THE FILE SET IS DERIVED, NOT ENUMERATED (the cli-identity r7 law: a
    // standing sweep is worth exactly the set it walked, and a hand-written
    // list only ever polices the files its author already read — it missed 47
    // real ones there). Every .js/.mjs under src/, server.js and data/bin/ that
    // MENTIONS auto-resume is censused; the set is printed so the scope is
    // visible, and it is pinned to still cover the four sites that carry the
    // decision.
    const MARK = /autoResume|auto-resume|armIfEnabled|noteQuotaReading|windowOpened|resumeVerb|autoResumeCapsFor/;
    const ID_GATE = /backend\s*[!=]==\s*'(?:codex|claude|opencode|antigravity|shell)'/;
    const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (!/node_modules|\.git/.test(f)) walk(f, out); } else if (/\.(js|mjs)$/.test(e.name)) out.push(f); } return out; };
    // BUILD OUTPUTS ARE NOT SOURCES: data/bin/vibespace-agentd*.js is esbuild's
    // bundle of the very src/ files censused below (gitignored since 2.369.75),
    // so censusing it would police the same code twice and make the verdict
    // depend on whether this tree has been built.
    const GENERATED = /^data\/bin\/vibespace-agentd(-attach)?\.js$/;
    const allFiles = [...walk(path.join(REPO, 'src')), path.join(REPO, 'server.js'), ...walk(path.join(REPO, 'data/bin'))];
    const SITES = allFiles.map((f) => path.relative(REPO, f)).filter((f) => !GENERATED.test(f) && MARK.test(fs.readFileSync(path.join(REPO, f), 'utf8')));
    // A gate that is NEAR an auto-resume mention but is not ABOUT it needs a
    // reason, and a reason that stops matching is itself a failure (the dead
    // allowlist rule from test-architecture).
    // (2026-09-20: the one allowed entry — session-lifecycle's `backend === 'claude'`
    // tuiRenderer read beside the autoResume field — is GONE: the instance default
    // now rides the server's harnessSpawnSettings bag, so the list is empty.)
    const ALLOW = [];
    const offenders = [], allowHit = new Set();
    for (const f of SITES) {
      const txt = fs.readFileSync(path.join(REPO, f), 'utf8');
      for (const m of txt.matchAll(new RegExp(MARK.source, 'g'))) {
        const win = txt.slice(Math.max(0, m.index - 600), m.index + 600);
        const g = ID_GATE.exec(win);
        if (!g) continue;
        const a = ALLOW.find((x) => x.file === f && x.gate === g[0]);
        if (a) { allowHit.add(a.why); continue; }
        offenders.push(`${f} :: ${g[0]}`);
      }
    }
    console.log(`  · census scope: ${SITES.length} files mention auto-resume (${SITES.slice(0, 6).join(', ')}${SITES.length > 6 ? ', …' : ''})`);
    ok(offenders.length === 0, 'CENSUS: no auto-resume site gates on a backend id (every one reads the caps row / the descriptor)', [...new Set(offenders)].join(' ; '));
    for (const f of ['src/server/auto-resume.js', 'src/server/usage-pool-engine.js', 'src/lib/chat-status-bar.js', 'src/auto-resume-signal.js'])
      ok(verdictOf(SITES.includes(f)), `CENSUS scope covers ${f} (a sweep that can miss the deciding file is not a sweep)`);
    ok(SITES.length >= 10, `CENSUS scope is non-vacuous (${SITES.length} files)`);
    for (const a of ALLOW) ok(verdictOf(allowHit.has(a.why)), `CENSUS allowlist entry still matches something (dead reason = red): ${a.file} — ${a.why}`);
    ok(verdictOf(ID_GATE.test("if (session.backend === 'codex') return null;")), '…and the census can go red (proven on a planted gate, never a check that only ever passes)');
    // WIRING PINS (2.355.0 law: a fix nobody calls is not a fix). Each names the
    // ONE reader, so a surface that grows a private copy of the question — or
    // reads the row back as a boolean, which it was until this release — is red.
    const sb = fs.readFileSync(path.join(REPO, 'src/lib/chat-status-bar.js'), 'utf8');
    ok(verdictOf(/autoResumeCapsFor\(this\._backend\)\.supported/.test(sb)), 'WIRING: the status-bar chip is drawn from the DERIVED caps row, through the shared reader');
    const arSrc = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8');
    ok(verdictOf(/if \(!verbFor\(session\)\) \{ log\(/.test(arSrc)), 'WIRING: armIfEnabled refuses a harness with no resume verb (never a promise nobody can keep)');
    // lane auto-resume-bulk: the ONE `verb.deliver(` now lives in `deliverContinue`, which the single continue AND the
    // bulk resume both call — each under its own gate (test-spend-paths' census reads every `sendToSession(` site)
    ok(verdictOf(/recordBeforeDelivery\(id, key2, kind, origin, tick, \(putBack, refusal\) => \{[\s\S]{0,3500}deliverContinue\(session, verb, continuePromptFor\(note, label2, freshRun\(id, a2\)\), \(s2, text\) => sentNoted\(s2, text, sendToSession\(id, s2, text, \{ \.\.\.carried, byPress: !!pressPaid \|\| !!a2\.ofPress \}\)\)\)/.test(arSrc)), 'WIRING: the ONE fire choke point runs the DESCRIPTOR\'s verb, handing it the ORCH channel');
    ok((arSrc.match(/verb\.deliver\(/g) || []).length === 1 && verdictOf(/function deliverContinue\(session, verb, prompt, sendChatInput\) \{ return !!verb\.deliver\(session, prompt, \{ sendChatInput \}\); \}/.test(arSrc)), 'WIRING: …and there is exactly ONE of them (a second fire path is how the loop breaker — and the spend authorizer — get bypassed)');
    ok((arSrc.match(/\bdeliverContinue\(/g) || []).length === 3, 'WIRING: …called from exactly TWO gated places — attemptFire (one continue, spendOk) and resumeBatch (the bulk resume, ONE batch authorization) — never a third');
    // lg-recovery U1 cure: THE OVERLOAD LIST IS A CONFORMANCE ROW — every registered harness either DECLARES quota.overloadErrors
    // (and each declared value marks a stop through the PURE verdict) or declares none (and no error marks it)
    { const SBc = require(path.join(REPO, 'src/stopped-by.js')); const Hc = require(path.join(REPO, 'src/harnesses')); const rows = Hc.ids().map((id) => { const d = Hc.overloadErrorsOf(id); return { id, d, marks: d.every((e) => !!SBc.stopVerdict({ lastError: e, overloadErrors: d })), none: d.length || ['overloaded', 'serverOverloaded', 'server_error', 'rate_limit'].every((e) => !SBc.stopVerdict({ lastError: e, overloadErrors: d })) }; });
      ok(rows.length >= 3 && gateOf(rows.every((r) => r.marks && r.none)) && verdictOf(rows.some((r) => r.d.length)), 'CONFORMANCE: every harness\'s declared overload list marks a stop, a harness that declares none is never marked', rows.map((r) => `${r.id}:${r.d.join('|') || '-'}`).join(' ')); }
    const engSrc2 = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
    ok((engSrc2.match(/noteQuotaReadingForResume\(/g) || []).length === 3, 'WIRING: ONE shared reading edge with exactly its two producers (claude + codex), never a per-harness answer', String((engSrc2.match(/noteQuotaReadingForResume\(/g) || []).length));
  }
}


// ── store: EVERY declared store field has a reader; a fake harness drives the
// resume hooks through the generic code (dc-harness-store, 2.369.213) ──
// The census is DERIVED from the descriptors (every key any harness's `store`
// declares) and the code outside src/harnesses (tracked + untracked, comments
// stripped): a field nobody reads is RED — the S3 fields forkAncestry /
// conversationIdField / transcriptDirs / locateTranscript / Reader /
// listThreads were declared with zero production readers for months.
console.log('\nstore: every declared field is read outside src/harnesses; a fake harness rides the generic resume hooks');
{
  const { execFileSync } = require('node:child_process');
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '--', 'src', 'server.js', 'data/bin'], { cwd: REPO, encoding: 'utf8' })
    .split('\n').filter((f) => f && !f.startsWith('src/harnesses/') && /(\.c?js|\.mjs|^server\.js|^data\/bin\/[^.]+)$/.test(f));
  const code = files.map((f) => { let t = ''; try { t = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { }
    return [f, t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.replace(/\s\/\/.*$/, '')).join('\n')]; });
  const fields = new Set(); for (const h of Object.values(HARNESSES)) for (const k of Object.keys(h.store || {})) fields.add(k);
  ok(fields.size >= 10, `store census covers every declared field (${fields.size})`);
  for (const k of [...fields].sort()) {
    const re = new RegExp(`\\.${k}\\b|\\[['"]${k}['"]\\]`);
    const readers = code.filter(([, t]) => re.test(t)).map(([f]) => f);
    ok(readers.length > 0, `store.${k}: read outside src/harnesses (${readers.slice(0, 3).join(', ') || 'NONE — wire a consumer or delete the field'})`);
  }
  for (const k of ['forkAncestry', 'conversationIdField', 'transcriptDirs', 'locateTranscript', 'Reader', 'listThreads']) ok(!fields.has(k), `store.${k} stays deleted (declared, never read)`);

  // THE FAKE HARNESS: its own store hooks, registered through the one line; the
  // generic resume code (src/resume-store.js → writer-sweep.js sweepWriters)
  // reaches them with no id branch anywhere.
  const harnesses = require(path.join(REPO, 'src/harnesses/index.js'));
  const { writerSweepOpts, forkChainEnv, hasWriterSweep } = require(path.join(REPO, 'src/resume-store.js'));
  const { sweepWriters } = require(path.join(REPO, 'src/writer-sweep.js'));
  const calls = [];
  const acmeSweep = (rid, shq, o) => { calls.push({ rid, protectSids: o.protectSids }); return `echo SWEPT:4242 # ${shq(rid)}`; };
  harnesses.register({ id: 'acme-store', label: 'Acme', quota: harnesses.NULL_QUOTA,
    store: { writerSweep: acmeSweep, forkChain: (id) => (id === 'r2' ? ['r0', 'r1'] : []), forkChainEnv: 'ACME_FORKED_FROM', locate: (id) => `/acme/${id}.log` } }, { replace: true });
  try {
    const live = new Map([['s-acme', { backend: 'acme-store', host: null }], ['s-acme-remote', { backend: 'acme-store', host: 'h1' }], ['s-claude', { backend: 'claude', host: null }]]);
    const so = writerSweepOpts('acme-store', live, null);
    ok(gateOf(hasWriterSweep('acme-store')) && so.sweep === acmeSweep && JSON.stringify(so.protectSids) === '["s-acme"]',
      'fake harness: writerSweepOpts hands ITS store.writerSweep + the protect list of ITS live sessions on the TARGET machine', JSON.stringify(so.protectSids));
    const ran = [];
    const hosts = { deviceBounded: async () => ({ runCmd: async (cmd, args) => { ran.push(args[1]); return { stdout: 'SWEPT:4242\n__VS_SWEEP_END__\n' }; } }) };
    const r = await sweepWriters(hosts, null, 'rid-acme', { shq: (s) => `'${s}'`, ...so });
    ok(r.swept.join() === '4242' && ran[0] === "echo SWEPT:4242 # 'rid-acme'\necho __VS_SWEEP_END__\n" && calls[0].rid === 'rid-acme',
      'fake harness: sweepWriters runs the hook\'s script on the device and parses its SWEPT lines', JSON.stringify(r));
    ok(JSON.stringify(forkChainEnv('acme-store', 'r2')) === '{"ACME_FORKED_FROM":"r0,r1,r2"}' && JSON.stringify(forkChainEnv('claude', 'r2')) === '{}',
      'fake harness: forkChainEnv = its chain + the resumed id under ITS declared env name; a harness with no chain gets nothing');
    ok(harnesses.get('acme-store').store.locate('x') === '/acme/x.log' && !hasWriterSweep('shell'), 'fake harness: locate is its own; a harness with no sweep is not gated in');
    // PATCHED-COPY CONTROL: the old id branch back in resume-store ⇒ the fake
    // harness's hook is never reached (this proof measures the generic path).
    const rsSrc = fs.readFileSync(path.join(REPO, 'src/resume-store.js'), 'utf8');
    const mut = editAnchor(rsSrc, 'const sweep = storeOf(backend).writerSweep;', "const sweep = storeOf(backend === 'codex' ? 'codex' : 'claude').writerSweep;", "src/resume-store.js");
    ok(mut !== rsSrc, 'PATCHED-COPY CONTROL: the sweep lookup is one identifiable line');
    const mutSo = require(MUTH.write('src/resume-store.js', mut, 'idbranch')).writerSweepOpts('acme-store', live, null);
    ok(mutSo.sweep !== acmeSweep, '…and with the id branch back the fake harness gets claude\'s legs, not its own — RED for the proof above');
    // B-fb3d (主开发 r15172): a window that met a held program again (a paired machine's terminal) has one born under an EARLIER window's id —
    // both names are protected, else the sweep of another Resume ends the program that window holds
    const twoIds = new Map([['s-new', { backend: 'acme-store', host: 'h1', keeperSid: 's-earlier' }], ['s-own', { backend: 'acme-store', host: 'h1', keeperSid: 's-own' }], ['s-else', { backend: 'acme-store', host: null, keeperSid: 's-k' }]]);
    const protectedOf = (lib) => lib.writerSweepOpts('acme-store', twoIds, 'h1').protectSids.join();
    const ownOnly = protectedOf(require(MUTH.write('src/resume-store.js', editAnchor(rsSrc, '[eid, String(es.keeperSid)]', '[eid]', 'src/resume-store.js'), 'keepersid')));
    ok(protectedOf({ writerSweepOpts }) === 's-new,s-earlier,s-own' && ownOnly === 's-new,s-own', 'the sweep protects a held program under its holder\'s id as well as its window\'s, each once, on the target machine only; RED (the holder\'s id left out, a copy): it is not protected', { is: protectedOf({ writerSweepOpts }), red: ownOnly });
  } finally { harnesses.unregister('acme-store'); }
  // the claude home-rename hook + chat transport args: harness-owned, read generically
  const claude = harnessOf('claude');
  ok(typeof claude.store.homeRename?.staleUsers === 'function' && typeof claude.store.homeRename?.moveUser === 'function' && typeof claude.store.homeRename?.relinkLegacy === 'function',
    'claude: store.homeRename (staleUsers / moveUser / relinkLegacy) is the ONE ~/.claude/projects re-encoding (server.js + boot-restore call it)');
  const reg = createAdapterRegistry({ claudeCmd: 'claude', chatWrapper: '/x', ptyWrapper: '/y', codexCmd: 'codex', acpCommands: {} });
  const ca = reg.get('claude');
  ok(gateOf(ca) && JSON.stringify(ca.chatTransportArgs()) === JSON.stringify([['--output-format', 'stream-json'], ['--input-format', 'stream-json'], ['--verbose'], ['--permission-prompt-tool', 'stdio']]),
    'claude adapter: chatTransportArgs() = the ONE stream-json spelling (data/bin/chat-wrapper.js requires the same module)');
  const wsc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), wrap = fs.readFileSync(path.join(REPO, 'data/bin/chat-wrapper.js'), 'utf8');
  ok(!/'--output-format'/.test(wsc) && !/'--output-format'/.test(wrap) && verdictOf(/claude-transport\.js/.test(wrap)), 'the stream-json flags are spelled in neither ws-create nor chat-wrapper');
}

// ── THE RESUMABLE ID (lane dead-socket-keeps-chat-meta, the owner's 2026-10-30 incident) ──
// boot-restore keeps a dead LOCAL session STOPPED when its harness names a conversation it can resume, and deletes it only
// when there is nothing to resume. That question is a HOOK every harness answers (store.resumeIdOf) or is PROVEN to have
// none (no store: a terminal-only row) — never one generic claudeSessionId || backendSessionId. And «no transcript here»
// is believed only from a locate that is PROOF (store.locateIsProof): agy's and ACP's locate answer null for every id.
console.log('\n— the resumable id: every harness answers it or has none; locate is proof only where declared');
{
  const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
  const harnesses = require(path.join(REPO, 'src/harnesses/index.js'));
  const U = 'a9e10000-0000-4000-8000-00000000000a';
  for (const id of harnessIds()) {
    const h = harnessOf(id);
    if (!h.store) { ok(h.kind === 'terminal' && BR.resumeIdOf({ backend: id, backendSessionId: U, claudeSessionId: U }) === null, `${id}: no store ⇒ PROVEN to have nothing to resume (kind ${h.kind}; a dead socket deletes its meta)`); continue; }
    ok(typeof h.store.resumeIdOf === 'function', `${id}: store.resumeIdOf is declared (the conversation a stopped meta resumes by)`);
    const field = h.spawn && h.spawn.conversationIdField;
    ok(BR.resumeIdOf({ backend: id, backendSessionId: U }) === U && BR.resumeIdOf({ backend: id }) === null && (!field || BR.resumeIdOf({ backend: id, [field]: 'f-1', backendSessionId: U }) === 'f-1'),
      `${id}: it answers its own id (${field ? field + ' first, then ' : ''}backendSessionId) and null for a meta that names none`);
    ok(h.store.locateIsProof === undefined || h.store.locateIsProof === true, `${id}: store.locateIsProof is true or absent (${h.store.locateIsProof})`);
  }
  ok(JSON.stringify(harnessIds().filter((id) => harnessOf(id).store?.locateIsProof === true).sort()) === JSON.stringify(['claude', 'codex']),
    'locate is PROOF of «no transcript» for claude (the .jsonl) and codex (the rollout) only — agy\'s sqlite store and ACP agents answer null for every id');
  // a FAKE harness through register() alone: boot-restore reaches ITS hook (no id branch anywhere)
  harnesses.register({ id: 'acme-resume', label: 'Acme', quota: harnesses.NULL_QUOTA, store: { resumeIdOf: (m) => (m && m.acmeConv) || null } }, { replace: true });
  try {
    ok(BR.resumeIdOf({ backend: 'acme-resume', acmeConv: 'ac-1', backendSessionId: 'generic' }) === 'ac-1' && BR.resumeIdOf({ backend: 'acme-resume', backendSessionId: 'generic' }) === null,
      'fake harness: the resumable id is ITS hook\'s answer — its own field, and none when its hook says none (the generic id is not used)');
  } finally { harnesses.unregister('acme-resume'); }
}

// ── THE LONG TAIL'S DECLARED ROWS (lane dc-harness-tail, 2026-10-05) ──
// terminalOnly / oauthUsage / globalUsageKey replaced 21 `=== 'shell'` / `=== 'claude'` / `=== 'codex'` spellings in the
// window reach, the browser pickers, the New Session path, the usage ledger and the account roster. Conformance: every
// descriptor re-derives its row (a row missing or drifted ⇒ red). Proof: a FAKE harness added through register() alone
// drives the real consumers; two patched copies with the old branch restored cannot tell the fake apart.
console.log('\n— the long tail\'s declared rows (terminalOnly / oauthUsage / globalUsageKey)');
{
  const ROWS = ['terminalOnly', 'oauthUsage', 'globalUsageKey'];
  for (const id of Object.keys(BACKEND_CAPS)) ok(verdictOf(ROWS.every((r) => r in BACKEND_CAPS[id])), `${id}: the shipped caps row declares ${ROWS.join(' / ')}`);
  for (const id of harnessIds()) {
    const h = harnessOf(id), c = capsOf(id), b = h.ui?.billing || null;
    ok(c.terminalOnly === (h.kind === 'terminal'), `${id}: caps.terminalOnly === (kind === 'terminal') (${c.terminalOnly})`);
    ok(c.globalUsageKey === (b ? b.globalUsageKey : null), `${id}: caps.globalUsageKey is the descriptor's ui.billing.globalUsageKey (${c.globalUsageKey})`);
    ok(c.oauthUsage === (!!b && b.usage === 'accounts' && !!h.creds), `${id}: caps.oauthUsage === (its named accounts' quota lands in the 'accounts' usage map) (${c.oauthUsage})`);
  }
  const { globalUsageKeyOf, oauthUsageAccount } = require(path.join(REPO, 'src/backend-caps.js'));
  const { terminalOnly } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  ok(gateOf(Object.keys(BACKEND_META).every((id) => terminalOnly(id) === capsOf(id).terminalOnly)) && terminalOnly(undefined) === false && terminalOnly('nope') === false,
    'client terminalOnly() reads the SAME caps row (every META id; absent = claude = false; unknown = false)');
  ok(globalUsageKeyOf(undefined) === '__global__' && globalUsageKeyOf('codex') === '__global_codex__' && globalUsageKeyOf('opencode') === '__global__' && globalUsageKeyOf('nope') === '__global__',
    'globalUsageKeyOf: legacy / claude / codex / opencode / unknown answer what the old ternary did');
  ok(gateOf(oauthUsageAccount({ type: 'subscription' })) && gateOf(oauthUsageAccount({ type: 'subscription', backend: 'claude' })) && !oauthUsageAccount({ type: 'subscription', backend: 'codex' }) && !oauthUsageAccount({ type: 'api', backend: 'claude' }) && !oauthUsageAccount(null),
    'oauthUsageAccount: a legacy / claude subscription yes; codex, an API key, nothing — no');

  // THE PROOF: two fakes through register() alone (zero consumer edits)
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  H.register({ id: 'acme-term', label: 'Acme Term', kind: 'terminal', quota: H.NULL_QUOTA });
  H.register({ id: 'acme-chat', label: 'Acme', kind: 'chat', quota: H.NULL_QUOTA, ui: { billing: { globalUsageKey: '__global_acme__', usage: 'accounts' } }, caps: { oauthUsage: true } });
  try {
    const WR = require(path.join(REPO, 'src/window-reach.js'));
    const sessions = [{ id: 'sess-acme-term-1', backend: 'acme-term', name: 'acme' }, { id: 'sess-claude-1', backend: 'claude', name: 'cl' }];
    const seen = (M) => JSON.stringify(M.pickerModel({ sessions }));
    const real = seen(WR);
    ok(!real.includes('sess-acme-term-1') && verdictOf(real.includes('sess-claude-1')), 'PROOF: window reach drops a register()ed TERMINAL harness\'s session (its kind alone) and keeps a chat one', real.slice(0, 300));
    const UIM = require(path.join(REPO, 'src/usage-index-model.js'));
    ok(UIM.keysOf({ be: 'acme-chat' }).account === '__global_acme__' && UIM.keysOf({ be: 'codex' }).account === '__global_codex__' && UIM.keysOf({}).account === '__global__'
      && UIM.keysOf({ be: 'acme-chat', acct: 'host-9', atype: 'host' }).account === 'host-9.acme-chat' && UIM.keysOf({ be: 'claude', acct: 'host-9', atype: 'host' }).account === 'host-9' && UIM.keysOf({ be: 'acme-chat', acct: 'sub-9', atype: 'subscription' }).account === 'sub-9',
      'PROOF: the usage index books a register()ed harness\'s machine login under ITS declared key (claude / codex unchanged), and its own sign-in on another machine under its own name there');
    ok(verdictOf(oauthUsageAccount({ type: 'subscription', backend: 'acme-chat' })), 'PROOF: a register()ed harness that declares oauthUsage joins the OAuth usage-poll accounts');
    // CONTROLS: the old branch restored in a patched copy cannot see the fakes
    const wrSrc = fs.readFileSync(path.join(REPO, 'src/window-reach.js'), 'utf8');
    const wrMut = editAnchor(wrSrc, 'capsOf(s.backend).terminalOnly', "s.backend === 'shell'", "src/window-reach.js", 'join');
    ok(wrMut !== wrSrc && verdictOf(seen(MUTH.load('src/window-reach.js', wrMut, 'tail-shell')).includes('sess-acme-term-1')),
      'CONTROL: window-reach with `s.backend === \'shell\'` restored offers the fake terminal session (the declared row is what drops it)');
    const uimSrc = fs.readFileSync(path.join(REPO, 'src/usage-index-model.js'), 'utf8');
    const uimMut = editAnchor(uimSrc, 'ledgerKeyOf(r)', "r.acct || (r.be === 'codex' ? '__global_codex__' : '__global__')", "src/usage-index-model.js");
    ok(uimMut !== uimSrc && MUTH.load('src/usage-index-model.js', uimMut, 'tail-key').keysOf({ be: 'acme-chat' }).account === '__global__',
      'CONTROL: usage-index-model with the codex ternary restored books the fake under __global__ (the declared key is what routes it)');
  } finally { H.unregister('acme-term'); H.unregister('acme-chat'); }
  ok(!H.has('acme-term') && capsOf('acme-term').terminalOnly === false, 'the fakes are gone after the proof (unregister drops the contributed row)');
}

// ── THE SUBAGENT ROW (lane agy-subagent-cards, 2026-10-21 — the owner: «子代理细节不在你设计的harness框架里吗？») ──
// What a harness can SHOW of the subagents its agent starts is a DECLARED row: the descriptor's ui.subagents ('virtual' a
// live virtual session · 'threads' the sub's own conversation · 'cards' a card from the agent's store opening its timeline ·
// 'none' the row says so), mirrored as caps.subagents, read by both tiers through subagentView. Conformance: every row
// re-derived from its descriptor; a chat descriptor or a caps row WITHOUT it is red; a register()ed harness gets it from
// its descriptor alone.
console.log('\n— the subagent row (ui.subagents ⇄ caps.subagents)');
{
  const { SUBAGENT_VIEWS, subagentView } = require(path.join(REPO, 'src/backend-caps.js'));
  const conforms = (h, row) => !!row && SUBAGENT_VIEWS.includes(row.subagents) && row.subagents === (h.ui?.subagents || 'none') && (h.kind !== 'chat' || !!(h.ui && SUBAGENT_VIEWS.includes(h.ui.subagents)));
  for (const id of Object.keys(BACKEND_CAPS)) ok(verdictOf(SUBAGENT_VIEWS.includes(BACKEND_CAPS[id].subagents)), `${id}: the shipped caps row declares subagents (${BACKEND_CAPS[id].subagents})`);
  for (const id of harnessIds()) ok(verdictOf(conforms(harnessOf(id), capsOf(id))), `${id}: caps.subagents is the descriptor's ui.subagents (${capsOf(id).subagents}); a chat harness declares it`, { ui: harnessOf(id).ui?.subagents, caps: capsOf(id).subagents });
  ok(capsOf('antigravity').subagents === 'cards' && capsOf('claude').subagents === 'virtual' && capsOf('codex').subagents === 'threads' && capsOf('opencode').subagents === 'none' && capsOf('shell').subagents === 'none',
    'the shipped values: claude virtual (its sidechain), codex threads (the child thread), antigravity cards (agy\'s store, this lane), opencode / shell none');
  ok(subagentView(undefined) === 'virtual' && subagentView('nope') === 'none' && verdictOf(Object.keys(BACKEND_CAPS).every((id) => subagentView(id) === BACKEND_CAPS[id].subagents)), 'subagentView: the row (absent = claude; an unknown harness = none)');
  const agy = harnessOf('antigravity');
  const noUi = { ...agy, ui: { ...agy.ui } }; delete noUi.ui.subagents;
  const noCaps = { ...BACKEND_CAPS.antigravity }; delete noCaps.subagents;
  ok(!conforms(noUi, BACKEND_CAPS.antigravity) && !conforms(agy, noCaps) && !conforms({ ...agy, ui: { ...agy.ui, subagents: 'cards-ish' } }, { ...noCaps, subagents: 'cards-ish' }),
    'RED: a chat descriptor without ui.subagents, a caps row without subagents, an unknown value — each fails the conformance row');
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  H.register({ id: 'acme-subs', label: 'Acme Subs', kind: 'chat', quota: H.NULL_QUOTA, ui: { subagents: 'cards' } });
  H.register({ id: 'acme-nosubs', label: 'Acme', kind: 'chat', quota: H.NULL_QUOTA });
  try {
    ok(capsOf('acme-subs').subagents === 'cards' && subagentView('acme-subs') === 'cards' && capsOf('acme-nosubs').subagents === 'none',
      'PROOF: a register()ed harness gets its row from its descriptor alone (declared ⇒ that view; none declared ⇒ none, never another harness\'s)');
  } finally { H.unregister('acme-subs'); H.unregister('acme-nosubs'); }
  const { subagentView: clientView } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  ok(verdictOf(Object.keys(BACKEND_META).every((id) => clientView(id) === subagentView(id))), 'the client reads the SAME row (agent-meta subagentView over the bundled backend-caps)');
  const rend = fs.readFileSync(path.join(REPO, 'src/lib/chat-renderers.js'), 'utf8');
  ok(gateOf(/subagentView\(this\.backend\) === 'none' && isSubagentToolRow\(block, msg\)/.test(rend)) && verdictOf(/This harness shows no subagent details/.test(rend)), 'a \'none\' harness\'s subagent row SAYS it shows no details (the renderer gates on the row, never the name)');
}

// ── lane artifacts-prompt-hint: THE ARTIFACTS SENTENCE names the descriptor's own file tools ──
// Files written through a shell are not Artifacts (only the harness's own write tools are witnessed), so the tools intro +
// the task context's tools section say so ONCE per session, naming the tools the session's descriptor declares
// (`artifactTools`) — never a spelled harness id; a harness with no `artifactsOf` reader is promised nothing.
console.log('\n— the Artifacts sentence (lane artifacts-prompt-hint)');
{
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  const AO = require(path.join(REPO, 'src/harnesses/artifacts-of.js'));
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const T = { status: true, ask: true, task: true, jobs: true };
  const MARK = 'for files the user should see — they become this conversation\'s Artifacts';
  for (const id of harnessIds()) {
    const h = harnessOf(id);
    const ft = AR.fileToolsOf({ backend: id });
    const line = AO.artifactsIntroLine(ft);
    if (typeof h.artifactsOf === 'function') {
      ok(gateOf(Array.isArray(h.artifactTools)) && gateOf(h.artifactTools.every((n) => typeof n === 'string' && n)) && gateOf(line.includes(MARK)) && Buffer.byteLength(line) <= 300,
        `${id}: declares artifactTools [${(h.artifactTools || []).join(', ')}] → one sentence of ${Buffer.byteLength(line)} B (≤ 300)`);
      ok(gateOf(h.artifactTools.every((n) => line.includes(n))) && !line.includes(`'${id}'`), `${id}: the sentence names exactly the declared tools, no harness id`);
    } else ok(ft === null && line === '', `${id}: no artifactsOf reader ⇒ no Artifacts sentence (never promise a collection)`);
  }
  // the claude row IS the reader's own table: a record per declared name yields a row (the names cannot drift from what is witnessed)
  const rec = (name) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't-' + name, name, input: { file_path: '/w/a.md', notebook_path: '/w/a.ipynb', content: 'x' } }] } });
  const cl = harnessIds().map(harnessOf).find((h) => h.artifactsOf === AO.claude);
  ok(gateOf(cl) && cl.artifactTools.length === 4 && gateOf(cl.artifactTools.every((n) => AO.claude(rec(n)).length === 1)) && AO.claude(rec('Bash')).length === 0,
    'the declared names are exactly the tools the reader witnesses (each yields a row; Bash yields none)');
  // THE PROOF: a register()ed fake declaring X / Y renders "X / Y" with zero core edits; a fake without a reader renders nothing
  H.register({ id: 'acme-files', label: 'Acme Files', kind: 'chat', quota: H.NULL_QUOTA, artifactsOf: () => [], artifactTools: ['X', 'Y'] });
  H.register({ id: 'acme-noart', label: 'Acme NoArt', kind: 'chat', quota: H.NULL_QUOTA, artifactsOf: null, artifactTools: ['Z'] });
  try {
    const intro = AR.sessionToolsIntro(T, { fileTools: AR.fileToolsOf({ backend: 'acme-files' }) });
    ok(gateOf(intro.includes('Use your file tools (X / Y) for files')) && intro.split(MARK).length === 2, 'PROOF: a register()ed harness declaring X / Y is taught "(X / Y)" — once in the intro');
    const none = AR.sessionToolsIntro(T, { fileTools: AR.fileToolsOf({ backend: 'acme-noart' }) });
    ok(!none.includes(MARK) && !none.includes('(Z)'), 'CONTROL: a register()ed harness with no reader gets no sentence (its declared names are ignored)');
    ok(verdictOf(AR.sessionToolsIntro(T, { fileTools: AR.fileToolsOf({}) }).includes('Use your file tools for files')), 'a session with no backend gets the unnamed sentence (never a guessed harness)');
  } finally { H.unregister('acme-files'); H.unregister('acme-noart'); }
  const fn = AR.fileToolsOf.toString();
  ok(!/['"](?:claude|codex|opencode|antigravity|shell)['"]/.test(fn) && verdictOf(/artifactTools/.test(fn)), 'fileToolsOf reads the descriptor and spells no harness id (§46 spirit)');
  // the task context's tools section carries it too, after the absolute-paths line, once (single + multi)
  const { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js'));
  const proto = TaskGroupManager.prototype;
  const one = proto._toolsSectionParts.call({}, '', false, null, ['X', 'Y']).join('\n');
  const multi = proto._toolsSectionParts.call({}, '--group <id> ', true, null, ['X', 'Y']).join('\n');
  ok(one.split(MARK).length === 2 && multi.split(MARK).length === 2 && one.indexOf(MARK) > one.indexOf('ABSOLUTE file paths'), 'the task context\'s tools section carries the sentence once, after the absolute-paths line');
  ok(!proto._toolsSectionParts.call({}, '', false, null, null).join('\n').includes(MARK), '…and none for a reader-less harness (fileTools null)');
  // THE ROUTE: a no-task claude-descriptor session gets the sentence ONCE (the tools intro), never in the per-turn reminder
  const { SessionStatusManager } = require(path.join(REPO, 'src/session-status.js'));
  const ROOT = scratch('harness-contract-art');
  fs.mkdirSync(path.join(ROOT, 'st'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'work'), { recursive: true });
  const tasks = new TaskGroupManager({ dataDir: ROOT, onChange: () => { } });
  const sessionStatus = new SessionStatusManager({ dataDir: path.join(ROOT, 'st'), onChange: () => { } });
  const routes = {};
  const backend = harnessIds().find((id) => harnessOf(id) === cl);
  const session = { agentToken: 'vsst_art', backend, cwd: path.join(ROOT, 'work'), name: 'art' };
  AR.setupAgentRoutes({
    app: { get: (p, h) => { routes[`GET ${p}`] = h; }, post: (p, h) => { routes[`POST ${p}`] = h; } }, activeSessions: new Map([['sessA', session]]), tasks, sessionStatus, SessionStatusManager,
    userTodos: { rekey: () => { }, forSession: () => [], resolveByAgent: () => null, add: () => ({}) },
    sessionStatusKey: (s, id) => `${s.backend}:${id}`, serverSetting: () => undefined, scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null,
  });
  const call = (r) => { let out; const req = { headers: { authorization: 'Bearer vsst_art' }, query: {}, body: {} }; const res = { json: (o) => { out = o; }, status: () => res }; routes[`GET /api/agent/${r}`](req, res); return (out && out.context) || ''; };
  const start = call('task-context');
  const turns = [call('prompt-context'), call('prompt-context'), call('prompt-context')];
  const all = [start, ...turns].join('\n');
  ok(gateOf(start.includes('Use your file tools (' + cl.artifactTools.join(' / ') + ') for files')) && all.split(MARK).length === 2,
    `the REAL routes: SessionStart's tools intro carries the sentence and a whole session sees it exactly once (${all.split(MARK).length - 1})`);
  ok(turns.filter(Boolean).length >= 1 && verdictOf(turns.every((t) => !t.includes(MARK))), `…and the per-turn reminder never carries it (${turns.filter(Boolean).length} non-empty turn contexts read)`);
}

// ── credential env: ONE derived list, TWO doors (B-6be2, lane jobenv-strip-census, 2.369.270) ──
// A Background Work job inherited codex's CODEX_HOME because src/jobs.js typed its strip by hand
// (ANTHROPIC_API_KEY + CLAUDE_SECURESTORAGE_CONFIG_DIR). src/harness-env.js derives the list from
// the descriptors: the job door strips it whole; the agent door strips every declared name but a
// harness's homeEnvVar (the machine login a no-account spawn rides). Each judge runs on the live
// door AND on the base's shape (the hand list / the drop-less filter), which must be RED.
console.log('\ncredential env: one derived list (src/harness-env.js), two doors');
{
  const HE = require(path.join(REPO, 'src/harness-env.js'));
  const { list: harnessList } = require(path.join(REPO, 'src/harnesses/index.js'));
  const { jobEnv } = require(path.join(REPO, 'src/jobs.js'));
  const { agentEnv } = require(path.join(REPO, 'src/ws-handler.js'));
  const AE = require(path.join(REPO, 'src/agent-env.js'));
  const live = () => harnessList();
  const all = () => HE.credentialEnvNames(live());
  const agentNames = () => HE.agentCredentialEnvNames(live());
  const homes = () => new Set(live().flatMap((d) => HE.declaredEnvOf(d).filter((x) => x.field === 'homeEnvVar').map((x) => x.name)));
  // 1. the descriptor contract: every harness with an account roster says its home and its keys
  for (const id of chatHarnessIds()) {
    const c = HARNESSES[id].creds;
    if (!c) continue;
    // a spawnEnv row's home is HOME itself — everyone's — so it declares no homeEnvVar (THE EVERY-PROCESS CENSUS below)
    ok((typeof c.homeEnvVar === 'string' || (typeof c.spawnEnv === 'function' && c.homeEnvVar === undefined)) && gateOf(Array.isArray(c.keyEnvVars)) && verdictOf(c.keyEnvVars.every((k) => typeof k === 'string')), `${id}: creds declares homeEnvVar + keyEnvVars (${c.homeEnvVar ?? (typeof c.spawnEnv === 'function' ? 'HOME via spawnEnv' : undefined)}; [${(c.keyEnvVars || []).join(', ')}])`);
    const declared = [...new Set(HE.declaredEnvOf(HARNESSES[id]).map((x) => x.name))];
    const missing = declared.filter((n) => !all().includes(n));
    ok(declared.length >= 1 && !missing.length, `${id}: every creds.*EnvVar(s) is in the one list (${declared.join(', ')})`, missing.join(','));
  }
  // THE EVERY-PROCESS CENSUS (lane antigravity-harness): a creds.*EnvVar(s) name joins BOTH strip lists, so a name
  // every process needs there would strip it from every agent and every job — antigravity's HOME root therefore rides
  // creds.spawnEnv, never spawnEnvVar. RED control: a planted spawnEnvVar 'HOME' reaches both lists.
  const EVERY_PROCESS = ['HOME', 'PATH', 'USER', 'LOGNAME', 'SHELL', 'TMPDIR', 'LANG', 'TERM', 'XDG_RUNTIME_DIR', 'DBUS_SESSION_BUS_ADDRESS'];
  ok(!all().some((n) => EVERY_PROCESS.includes(n)), `no creds.*EnvVar(s) names an env every process needs (${EVERY_PROCESS.length} names) — the strip lists never take one`, all().filter((n) => EVERY_PROCESS.includes(n)));
  { const planted = live().map((d) => (d.id === 'antigravity' ? { ...d, creds: { ...d.creds, spawnEnvVar: 'HOME' } } : d));
    ok(gateOf(HE.credentialEnvNames(planted).includes('HOME')) && verdictOf(HE.agentCredentialEnvNames(planted).includes('HOME')), 'RED control: a planted creds.spawnEnvVar HOME lands in BOTH strip lists (every agent and job would lose HOME) — the census above can go red'); }
  ok(gateOf(HE.VENDOR_CREDENTIAL_ENV.every((n) => all().includes(n))) && verdictOf(['CODEX_HOME', 'CLAUDE_SECURESTORAGE_CONFIG_DIR', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'CLAUDE_CONFIG_DIR'].every((n) => all().includes(n))), `the one list = vendor names ∪ descriptor names (${all().length}: ${all().join(' ')})`);
  // 2. the judges — a door over a base env holding every name of the list + bystanders
  const baseOf = (names) => ({ PATH: '/usr/bin', HOME: '/home/u', SOME_FUTURE_TOOL_TOKEN: 'ft', ...Object.fromEntries(names.map((n) => [n, 'ambient-' + n])) });
  const judgeJob = (door, names = all()) => {
    const out = door({}, baseOf(names));
    const leaked = names.filter((n) => n in out);
    return { pass: !leaked.length && out.PATH === '/usr/bin' && out.SOME_FUTURE_TOOL_TOKEN === 'ft', leaked };
  };
  const judgeAgent = (door, names = all()) => {
    const out = door(baseOf(names));
    const leaked = agentNames().filter((n) => n in out);
    const lostHome = [...homes()].filter((n) => names.includes(n) && out[n] !== 'ambient-' + n);
    return { pass: !leaked.length && !lostHome.length && out.SOME_FUTURE_TOOL_TOKEN === 'ft', leaked, lostHome };
  };
  const trio = ['CODEX_HOME', 'CLAUDE_SECURESTORAGE_CONFIG_DIR', 'ANTHROPIC_API_KEY'];
  const j3 = jobEnv({}, baseOf(trio));
  ok(gateOf(trio.every((n) => !(n in j3))) && j3.PATH === '/usr/bin', 'job door: CODEX_HOME / CLAUDE_SECURESTORAGE_CONFIG_DIR / ANTHROPIC_API_KEY — none survive (B-6be2)', JSON.stringify(j3));
  const jl = judgeJob(jobEnv);
  ok(verdictOf(jl.pass), `job door: every name of the one list stripped (${all().length}), bystanders pass`, jl.leaked.join(','));
  ok(jobEnv({ OPENAI_API_KEY: 'the-jobs-own' }, baseOf(all())).OPENAI_API_KEY === 'the-jobs-own', "job door: a job's OWN env / secret is laid on after the strip and wins");
  const al = judgeAgent(agentEnv);
  ok(verdictOf(al.pass), `agent door (ws-handler agentEnv): strips ${agentNames().join(' ')}; keeps every homeEnvVar (${[...homes()].join(' ')})`, JSON.stringify(al));
  ok(agentEnv(baseOf(all())).OPENAI_API_KEY === 'ambient-OPENAI_API_KEY', 'agent door: a vendor name no descriptor writes (OPENAI_API_KEY) stays — an OpenCode/ACP agent may hold its own login that way');
  const dl = judgeAgent((b) => AE.daemonEnv(b, { drop: agentNames() }));
  ok(verdictOf(dl.pass), 'daemon door (daemonEnv + the derived drop): the same agent rule', JSON.stringify(dl));
  // 3. RED controls — the base's shapes
  const jobsSrc = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
  const derivedLine = "['PORT', 'HOST', 'NODE_ENV', 'NODE_OPTIONS'].includes(k) || credentials.has(k)";
  const handLine = "['PORT', 'HOST', 'NODE_ENV', 'NODE_OPTIONS', 'ANTHROPIC_API_KEY', 'CLAUDE_SECURESTORAGE_CONFIG_DIR'].includes(k)";
  const handJobs = jobsSrc.includes(derivedLine) ? MUTH.load('src/jobs.js', editAnchor(jobsSrc, derivedLine, handLine, "src/jobs.js"), 'hand-list').jobEnv : null;
  const jh = handJobs ? judgeJob(handJobs) : { pass: true, leaked: [] };
  ok(gateOf(handJobs) && !jh.pass && verdictOf(jh.leaked.includes('CODEX_HOME')), `RED control: the base's hand list fails the job judge (leaks ${jh.leaked.join(' ')})`);
  const ab = judgeAgent((b) => AE.agentEnv(b));
  ok(!ab.pass && verdictOf(ab.leaked.includes('CLAUDE_SECURESTORAGE_CONFIG_DIR')), `RED control: the base's drop-less agentEnv fails the agent judge (leaks ${ab.leaked.join(' ')})`);
  // 4. the plant: a descriptor GAINING a creds.*EnvVar joins both doors with no edit anywhere else
  const pc = HARNESSES.codex.creds;
  pc.plantEnvVar = 'VS_PLANT_CRED'; pc.plantEnvVars = ['VS_PLANT_LIST'];
  try {
    const plants = ['VS_PLANT_CRED', 'VS_PLANT_LIST'];
    ok(verdictOf(plants.every((n) => all().includes(n) && agentNames().includes(n))), 'plant: creds.plantEnvVar + creds.plantEnvVars auto-join the one list and the agent share');
    const jp = judgeJob(jobEnv, plants), ap = judgeAgent(agentEnv, plants);
    ok(gateOf(jp.pass) && verdictOf(ap.pass), 'plant: the live job door and agent door both drop the planted names', JSON.stringify({ jp, ap }));
    const hp = handJobs ? judgeJob(handJobs, plants) : { pass: true };
    ok(gateOf(handJobs) && !hp.pass, 'plant RED control: the hand list lets the planted names through');
  } finally { delete pc.plantEnvVar; delete pc.plantEnvVars; }
  ok(!all().includes('VS_PLANT_CRED'), 'plant removed: the registry answers without it again');
  // 5. the account resolver writes nothing the agent door does not know (localEnv / secret.var literals)
  const accSrc = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const written = [...new Set([...accSrc.matchAll(/localEnv: \{ ([A-Z][A-Z0-9_]+):/g), ...accSrc.matchAll(/\bvar: '([A-Z][A-Z0-9_]+)'/g)].map((m) => m[1]))];
  const unknownWrites = written.filter((n) => !agentNames().includes(n));
  ok(written.length >= 2 && !unknownWrites.length, `accounts.js: every literal localEnv / secret.var name is an agent-door name (${written.join(', ')})`, unknownWrites.join(','));
  // 6. no hand list regrows in jobEnv
  const jobBody = (/function jobEnv\([\s\S]*?\n\}/.exec(jobsSrc) || [''])[0];
  const typed = all().filter((n) => jobBody.includes(n));
  ok(gateOf(jobBody) && gateOf(/credentialEnvNames\(harnessList\(\)\)/.test(jobBody)) && !typed.length, 'jobEnv derives its credential strip (credentialEnvNames over the registry) and types no credential name', typed.join(','));
  // 7. wiring census: every src/ module that requires agent-env.js hands the derived drop to every call
  //    (a new importer is RED until it does or is classified here with its reason)
  const EXEMPT = {
    'src/agentd/agentd.js': 'the daemon bundle: no registry inside; it is BORN without the names (src/agentd/client.js), and its children merge over that env',
    'src/server/oat-mint.js': 'MINT_ENV_ALLOW is an allowlist laid over it (checked below: no credential name in it)',
    'src/server/claude-signin.js': 'the SAME mintEnvOf allowlist (MINT_ENV_ALLOW) laid over it (lane door-signin-card — the subscription sign-in is the oat mint\'s sibling; the allowlist check below covers it)',
  };
  const srcFiles = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.js')) srcFiles.push(p); } };
  walk(path.join(REPO, 'src'));
  const callsOf = (s) => {
    const m = /const \{([^}]*)\} = require\('[./]*agent-env\.js'\)/.exec(s);
    if (!m) return null;
    const aliases = m[1].split(',').map((x) => x.trim()).filter((x) => /^(agentEnv|daemonEnv)\b/.test(x)).map((x) => (x.split(':')[1] || x).trim());
    if (!aliases.length) return null;   // serviceEnv alone (lane spawn-env-census): an ALLOWLIST — no credential name can pass, no drop to hand
    const calls = [];
    for (const a of aliases) {
      const re = new RegExp('(?<![\\w$])' + a + '\\(', 'g');
      let c;
      while ((c = re.exec(s))) {
        const before = s.slice(Math.max(0, c.index - 9), c.index);
        if (/function\s+$/.test(before) || /(^|[^.])\.$/.test(before)) continue; // a definition / a method `x.name(` — a spread `...name(` is a call
        let i = c.index + a.length, depth = 0;
        for (; i < s.length; i++) { if (s[i] === '(') depth++; else if (s[i] === ')' && --depth === 0) break; }
        calls.push(s.slice(c.index, i + 1));
      }
    }
    return calls;
  };
  const bareOf = (calls) => calls.filter((c) => !/\bdrop:\s*agentCredentialEnvNames\(/.test(c) && !/\bdrop:\s*require\('\.\.\/harness-env\.js'\)\.agentCredentialEnvNames\(/.test(c));
  const importers = [];
  for (const f of srcFiles) {
    const calls = callsOf(fs.readFileSync(f, 'utf8'));
    if (calls) importers.push({ rel: path.relative(REPO, f), calls });
  }
  ok(importers.length >= 5, `wiring: agent-env.js importers found (${importers.map((x) => x.rel).join(', ')})`);
  for (const { rel, calls } of importers) {
    if (EXEMPT[rel]) { ok(true, `wiring: ${rel} — exempt: ${EXEMPT[rel]}`); continue; }
    const bare = bareOf(calls);
    ok(calls.length >= 1 && !bare.length, `wiring: ${rel} — every agentEnv/daemonEnv call hands the derived drop (${calls.length})`, bare.join(' | ').slice(0, 300));
  }
  const baseShape = "const { agentEnv: sanitizedSpawnEnv } = require('../agent-env.js');\n  const env = { ...sanitizedSpawnEnv(process.env), [h.envVar]: h.home };";
  ok(bareOf(callsOf(baseShape)).length === 1, "wiring RED control: the base's usage-pool helper call (no drop) is caught");
  const { MINT_ENV_ALLOW } = require(path.join(REPO, 'src/oat-mint-model.js'));
  ok(gateOf(Array.isArray(MINT_ENV_ALLOW)) && !MINT_ENV_ALLOW.some((n) => all().includes(n)), 'wiring: oat-mint allowlist holds no credential name');
}

// ── statusBar: THE STATUS-BAR FACTS ROW (lane agy-status-bar-facts, 2026-10-21) ──
// The owner, on an Antigravity conversation: «agy 的 chatview 缺少很多信息啊 什么 context 啊，cache rate，产物啊啥的下面都没有了».
// What a chat harness's status bar shows is its DESCRIPTOR ROW ui.statusBar (src/status-bar-facts.js): every chat harness
// declares one with every key (a missing one is RED here), the client META carries the same row, a harness without one
// (a shell, a register()ed harness that declares none) reports nothing — and the bar says so, never a blank.
console.log('\nstatusBar: every harness declares what its status bar shows');
{
  const SB = require(path.join(REPO, 'src/status-bar-facts.js'));
  const { statusBarRow } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  // the rows each harness's stream really feeds (its normalizer's usage meta): claude = the last message's usage + the
  // window its result names; codex = token_count last + total + model_context_window; opencode = ACP usage_update
  // used/size only (no cache field); antigravity = agy-wrapper's `usage` record + the descriptor's window table
  const EXPECT = {
    claude: { context: 'reported', cache: true, odometer: false, model: true, duration: false },
    codex: { context: 'reported', cache: true, odometer: true, model: true, duration: false },
    opencode: { context: 'reported', cache: false, odometer: false, model: true, duration: false },
    antigravity: { context: 'table', cache: true, odometer: true, model: true, duration: true },
    shell: { context: null, cache: false, odometer: false, model: false, duration: false }, // terminal-only: no row, nothing reported
  };
  for (const id of chatHarnessIds()) {
    const row = HARNESSES[id].ui && HARNESSES[id].ui.statusBar;
    ok(!!row && SB.statusBarErrors(row).length === 0, `${id}: declares ui.statusBar with every key (${SB.STATUS_BAR_ROWS.join(' / ')} / windows)`, JSON.stringify(SB.statusBarErrors(row)));
    ok(!!EXPECT[id] && verdictOf(SB.STATUS_BAR_ROWS.every((k) => row && row[k] === EXPECT[id][k])), `${id}: the row is what its stream feeds the bar (${JSON.stringify(EXPECT[id])})`, JSON.stringify(row));
    ok(JSON.stringify(statusBarRow(id)) === JSON.stringify(row), `${id}: the client's statusBarRow() is the descriptor's row`);
  }
  ok(JSON.stringify(SB.statusBarOf(harnessOf('shell').ui)) === JSON.stringify(SB.NO_STATUS_BAR) && gateOf(SB.STATUS_BAR_ROWS.every((k) => statusBarRow('shell')[k] === EXPECT.shell[k])) && SB.unreportedRows(statusBarRow('shell')).length === 5,
    'shell (terminal-only, no chat): no row ⇒ nothing reported — every fact says «not reported», server and client alike');
  ok(JSON.stringify(SB.unreportedRows(statusBarRow('claude'))) === '["odometer","duration"]' && JSON.stringify(SB.unreportedRows(statusBarRow('opencode'))) === '["cache","odometer","duration"]' && SB.unreportedRows(statusBarRow('antigravity')).length === 0,
    'what each lacks is what its bar says «not reported» for: claude the token total + the turn time, opencode also the cache rate, antigravity nothing');
  // RED rows: the checker can say no
  const good = { context: 'reported', cache: true, odometer: false, model: true, duration: false, windows: null };
  const bad = [[{ ...good, cache: undefined }, 'a non-boolean cache'], [(() => { const r = { ...good }; delete r.duration; return r; })(), 'a missing key'], [{ ...good, context: 'guessed' }, 'an unknown context source'],
    [{ ...good, context: 'table' }, "context 'table' without a window table"], [{ ...good, windows: [{ prefix: 'm', tokens: 1 }] }, "a window table without context 'table'"], [{ ...good, context: 'table', windows: [{ prefix: 'm', tokens: 0 }] }, 'a window of 0 tokens'], [null, 'no row at all']];
  for (const [row, why] of bad) ok(SB.statusBarErrors(row).length > 0, `RED row: ${why} is refused`, JSON.stringify(row));
  // a contributed harness that declares no row reports nothing (the bar says so); one that declares a row gets it
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  H.register({ id: 'acme-facts', label: 'Acme Facts', kind: 'chat', quota: H.NULL_QUOTA, ui: { billing: null } });
  H.register({ id: 'acme-facts2', label: 'Acme Facts 2', kind: 'chat', quota: H.NULL_QUOTA, ui: { billing: null, statusBar: { ...good } } });
  try {
    ok(SB.unreportedRows(SB.statusBarOf(H.harnessOf('acme-facts').ui)).length === 5 && SB.unreportedRows(SB.statusBarOf(H.harnessOf('acme-facts2').ui)).join() === 'odometer,duration',
      'a register()ed harness: no ui.statusBar ⇒ every fact «not reported»; a declared row ⇒ exactly its own gaps');
  } finally { H.unregister('acme-facts'); H.unregister('acme-facts2'); }
  // the antigravity window table: every model the descriptor offers resolves (the docs' windows), an unknown slug does not
  const ag = HARNESSES.antigravity, agRow = ag.ui.statusBar;
  ok(gateOf(ag.models().filter((m) => m.id).every((m) => SB.windowOf(agRow, m.id) === 1048576)) && SB.windowOf(agRow, 'claude-opus-5-5-max') === 0 && SB.windowOf(agRow, 'gemini-4-argonaut') === 0 && agRow.windows === ag.AGY_CONTEXT_WINDOWS,
    "antigravity: every slug it offers has a documented window (1,048,576 — Google's model pages, named in the descriptor); an unknown slug ⇒ 0 = «window unknown», never a guess");
  // Gemini 4 Carbon (agy 1.5.5, 2026-11-10, generally available that day): offered first in agy's own order, its window from
  // Google's model page; Argon and 3.8 Flash gain «low». RED CONTROL: the Carbon window row removed ⇒ «window unknown»
  ok(ag.models().map((m) => m.id).slice(1, 4).join() === 'gemini-4-carbon-medium,gemini-4-carbon-high,gemini-4-carbon-low' && SB.windowOf(agRow, 'gemini-4-carbon-low') === 1048576 && verdictOf(['gemini-4-argon-low', 'gemini-3.8-flash-low'].every((id) => ag.models().some((m) => m.id === id))),
    "antigravity: Gemini 4 Carbon (medium, high, low — agy 1.5.5's own order) leads the picker with its 1,048,576 window; Argon and 3.8 Flash gain «low»");
  ok(SB.windowOf({ ...agRow, windows: agRow.windows.filter((w) => w.prefix !== 'gemini-4-carbon') }, 'gemini-4-carbon-medium') === 0,
    'RED CONTROL: the Carbon window row removed ⇒ a Carbon chat\'s bar says «window unknown» (0) — the leg above names the row it needs');
  // gated on the row, never the name: the bar reads the facts row for every fact chip
  const bar = fs.readFileSync(path.join(REPO, 'src/lib/chat-status-bar.js'), 'utf8');
  ok(gateOf(/const facts = statusBarRow\(this\._backend\);/.test(bar)) && gateOf(['facts.context && !ctxWindow', 'facts.context && ctxWindow', 'facts.cache &&', 'facts.odometer &&', 'facts.duration &&'].every((n) => bar.includes(n))) && verdictOf(/unreportedRows\(facts\)/.test(bar)),
    'the bar draws context / cache / odometer / turn time from the facts row and says what it lacks (unreportedRows) — no harness id');
}

// ── tree: THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──
// Measured HERE, while every patched copy this run made still exists (the exit
// handlers remove them — a census taken after exit passes on the pre-fix
// placement too). The copies used to be SIBLINGS inside src/ (gitignored, so
// a plain `git status` never saw them) and any suite scanning src/ beside this
// one counted them as product code; they are written to this process's scratch
// dir now (scripts/mutant-copy.mjs).
// ── A FRAME QUEUED BEHIND A TURN (lane queued-is-not-woke, law 1 — B-580f, the 2026-11-11 incident) ──
// Every row's DECLARED peer lane decides what a frame written into a RUNNING turn is — never a backend id. Driven through
// the REAL delivery ladder with a session of that row in a turn: an rpc-queue wrapper QUEUES it (said waiting, owed, not
// charged until a turn carries it); a cli-inbox CLI takes it INTO its running turn (a wake, charged as master — ruled
// 2026-11-12); a stash-only row refuses the wake (not billed). A row whose lane has no verdict here is red by name.
console.log('\n— a frame queued behind a turn: every row\'s peer lane says what the addressee did (law 1)');
{
  const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
  const WANT = { 'rpc-queue': 'queued', 'cli-inbox': 'into-turn', 'stash-only': 'refused' };
  const CID = 'cccccccc-0000-4000-8000-00000000000c';
  for (const id of Object.keys(BACKEND_CAPS)) {
    const lane = capsOf(id).peerDelivery;
    const want = WANT[lane] || null;
    if (!want) { ok(false, `${id}: its peer lane '${lane}' has a law-1 verdict (a frame into a running turn)`); continue; }
    const dir = scratch('hc-queued-' + id);   // ended at exit (scratch.mjs)
    fs.mkdirSync(path.join(dir, 'session-buffers'), { recursive: true });
    const wid = 'w-' + id;
    const S = { backend: id, mode: 'chat', name: 'n', host: null, socketPath: path.join(dir, 'cw-' + wid), _isStreaming: true, _turnStateSeen: true, _turnOpenedAt: 1, pty: { write() { } } };
    if (id === 'claude') S.claudeSessionId = CID; else S.backendSessionId = CID;
    if (lane === 'rpc-queue') fs.writeFileSync(path.join(dir, 'session-buffers', wid + '.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: id, caps: { peerMessage: true } }));
    const money = { auth: 0, note: 0 };
    const D = DELIVER.create({
      dataDir: dir, activeSessions: new Map([[wid, S]]), serverSetting: () => undefined, getHosts: () => null, getConvIndex: () => null,
      peerMsg: { findPeer: (cid) => (lane === 'cli-inbox' && cid === CID ? { name: 'n', socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async () => ({ ok: true }), postChannelEvent: async () => ({ ok: false }) },
      emitPeerCard: () => true, authorizeSpend: () => { money.auth++; return { ok: true, identity: { key: 'k' }, hold: 'h' }; }, noteSpend: () => { money.note++; }, releaseSpend: () => { }, log: () => { },
    });
    const r = await D.deliverToConversation(CID, 'a frame behind a running turn', { kind: 'peer', spendReason: 'peer-message' });
    const got = r.ok && r.queued ? 'queued' : r.ok && r.intoTurn ? 'into-turn' : !r.ok ? 'refused' : 'woke';
    const moneyOk = want === 'queued' ? money.auth === 1 && money.note === 1 : want === 'into-turn' ? money.note === 1 : money.note === 0;   // queued: the unit RESERVED at the send (round 2)
    ok(got === want && verdictOf(moneyOk), `${id} (${lane}): a frame into a running turn is «${want}» — ${want === 'queued' ? 'waiting — its unit reserved at the send, the carrying turn that same unit' : want === 'into-turn' ? 'a wake into the running turn, charged once (master, ruled)' : 'the wake refused, not billed'}`, JSON.stringify({ r, money }));
  }
}

console.log('\ntree: the patched copies never touch the tree');
for (const r of copiesCensus(MUTH.files, MUTH.dir, REPO, { minCopies: 1 })) ok(verdictOf(r.pass), 'tree: ' + r.name, r.pass ? undefined : r.detail);

// B-82b8 (主开发 r654): THE SETTINGS WORDS LEAVE THE DEVICE BUNDLE — every word a person reads about a built-in row lives in
// src/harness-settings-words.js, keyed by the row's own name; the device's table keeps its machine facts. ONE TABLE OWNS EACH FACT:
// a row with no words, or words with no row, or a word left in the device's table, is RED by name (wordsCensus) — never a blank
// on the Settings screen. And the eight apply notes that were engineers' English are a person's words, in zh and ja.
console.log('B-82b8 the settings words live apart from the device\'s table');
{
  const okP = (c, n, facts) => { ok(verdictOf(c), n, JSON.stringify(facts)); if (c) console.log('      ' + JSON.stringify(facts)); };
  const HSW = require(path.join(REPO, 'src/harness-settings-words.js'));
  const census = HSW.wordsCensus(HARNESS_SETTINGS);
  const rows = Object.values(HARNESS_SETTINGS).reduce((n, t) => n + t.rows.length, 0), opts = Object.values(HARNESS_SETTINGS).reduce((n, t) => n + t.rows.reduce((m, r) => m + (r.options || []).length, 0), 0);
  okP(census.length === 0, 'B-82b8 CENSUS: every built-in row has its words (label, description, every option\'s label, the apply note), every word has its row, and the device\'s table keeps no word of a person\'s', { tables: Object.keys(HARNESS_SETTINGS), rows, options: opts, red: census });
  const joined = Object.entries(HARNESS_SETTINGS).map(([id, t]) => [id, checkTable(HSW.withWords(t), {})]), bare = Object.entries(HARNESS_SETTINGS).map(([id, t]) => [id, checkTable(t, { wordsApart: true }).length, checkTable(t, {}).length]);
  okP(joined.every(([, e]) => e.length === 0) && bare.every(([, apart, whole]) => apart === 0 && whole > 0), 'B-82b8: each table JOINED to its words is whole by checkTable; the bare table is whole with its words apart and NOT without them (it carries none)', { joinedErrors: joined.map(([id, e]) => [id, e.length]), bare });
  // RED CONTROLS: a planted row with no words, words with no row, a word left in the device's table — each named
  const planted = { ...HARNESS_SETTINGS, claude: { ...HARNESS_SETTINGS.claude, rows: [...HARNESS_SETTINGS.claude.rows, { key: 'plantedRow', type: 'boolean', default: false, apply: { kind: 'server' } }] } };
  const extraWords = { ...HSW.HARNESS_SETTINGS_WORDS, codex: { ...HSW.HARNESS_SETTINGS_WORDS.codex, rows: { ...HSW.HARNESS_SETTINGS_WORDS.codex.rows, plantedWords: { label: 'x', description: 'y' } } } };
  const leftWord = { ...HARNESS_SETTINGS, opencode: { ...HARNESS_SETTINGS.opencode, rows: HARNESS_SETTINGS.opencode.rows.map((r, i) => (i === 0 ? { ...r, label: 'a word left behind' } : r)) } };
  const c1 = HSW.wordsCensus(planted), c2 = HSW.wordsCensus(HARNESS_SETTINGS, extraWords), c3 = HSW.wordsCensus(leftWord);
  okP(c1.includes('claude.plantedRow: a row with no words') && c2.includes('codex.plantedWords: words with no row') && c3.some((x) => /^opencode\.\w+: «label» is still in the device's table$/.test(x)),
    'B-82b8 RED CONTROLS: a planted row with no words, words with no row, and a word left in the device\'s table are each named', { rowNoWords: c1, wordsNoRow: c2, leftWord: c3 });
  // THE EIGHT NOTES (主开发 2026-11-17 03:25Z): a person's words, each a dictionary entry with zh and ja; no engineers' phrase remains
  const zh = new Set(Object.keys(require(path.join(REPO, 'src/lib/i18n-zh.js')).default || {})), ja = new Set(Object.keys(require(path.join(REPO, 'src/lib/i18n-ja.js')).default || {}));
  // THE RULE THAT DECIDES WHICH NOTES ARE PROSE. A note is the machine's own name, shown as it is and never translated, when it
  // STARTS with a flag (`--model`, `--settings outputStyle`) or holds no two words in a row (`CLAUDE_CODE_NO_FLICKER / …`). Every
  // other note is prose a person reads and needs its zh and ja entry — a prose note that also names a flag or an environment name
  // is still prose, and judged. The one way past: a prose note that starts with `--` — never write one (the name goes in the
  // row's description). RED CONTROL below: a planted prose note with no entry is named.
  const notesOf = (W) => Object.entries(W).flatMap(([id, w]) => Object.entries(w.rows).filter(([, r]) => typeof r.how === 'string').map(([k, r]) => [`${id}.${k}`, r.how]));
  const allNotes = notesOf(HSW.HARNESS_SETTINGS_WORDS);
  const machineName = (h) => /^--/.test(h) || !/[a-z]{3,} [a-z]{3,}/.test(h);
  const notes = allNotes.filter(([, h]) => !machineName(h)), names = allNotes.filter(([, h]) => machineName(h));
  // the engineers' phrases, and the round's MUST 2 (r835): the reset-credit note once claimed a credit waits for the whole pool —
  // a warm conversation spends one before it switches (src/reset-credit.js, THE LADDER FORKS BY WARMTH)
  const OLD = /appended argv|\(while off\)|the wrapper's thread personality|pool engine|exhaustion ladder|rung|every Codex account in the pool/;   // stale-pins: kept (an absence check: the engineers' phrases must be gone)
  okP(notes.length >= 8 && notes.every(([, h]) => zh.has(h) && ja.has(h)) && allNotes.every(([, h]) => !OLD.test(h)), 'B-82b8 THE EIGHT NOTES (and every other note in prose): each is a person\'s words with a zh AND a ja entry — none of the engineers\' phrases («appended argv», «(while off)», «pool engine — … rung …») is left', { notes, missing: notes.filter(([, h]) => !zh.has(h) || !ja.has(h)), oldPhrase: allNotes.filter(([, h]) => OLD.test(h)), machineNames: names.length, machineNameNotes: names.map(([k]) => k) });
  const plantedNote = { ...HSW.HARNESS_SETTINGS_WORDS, codex: { ...HSW.HARNESS_SETTINGS_WORDS.codex, rows: { ...HSW.HARNESS_SETTINGS_WORDS.codex.rows, limitResetCredit: { ...HSW.HARNESS_SETTINGS_WORDS.codex.rows.limitResetCredit, how: 'a note in plain words nobody translated' } } } };
  const plantedMissing = notesOf(plantedNote).filter(([, h]) => !machineName(h) && !(zh.has(h) && ja.has(h)));
  okP(plantedMissing.length === 1 && plantedMissing[0][0] === 'codex.limitResetCredit' && machineName('--model') && machineName('SOME_AGENT_FLAG / OTHER_AGENT_FLAG') && !machineName('runs CLAUDE_CODE_X when this is on'),
    'B-82b8 RED CONTROL: a planted prose note with no zh or ja entry is named; a flag or a bare environment name is a name, a sentence that names one is prose', { planted: plantedMissing });
  // EVERY OPTION LABEL is a name shown as it is (the label IS its value: «Concise», a model id) or a person's words with a zh AND a
  // ja entry. The words module keeps the labels as a value → label map, no `label:` field, so test-ui-language's ① does not see
  // them there: this leg does. RED CONTROL: a planted label in English words of its own is named.
  const optionFaults = (W) => Object.entries(W).flatMap(([id, w]) => Object.entries(w.rows).flatMap(([k, r]) => Object.entries(r.options || {}).map(([v, l]) => [`${id}.${k}`, v, l])))
    .filter(([, v, l]) => l !== v && !(zh.has(l) && ja.has(l)));
  const optionLabels = Object.values(HSW.HARNESS_SETTINGS_WORDS).flatMap((w) => Object.values(w.rows).flatMap((r) => Object.entries(r.options || {})));
  const plantedLabel = { ...HSW.HARNESS_SETTINGS_WORDS, codex: { ...HSW.HARNESS_SETTINGS_WORDS.codex, rows: { ...HSW.HARNESS_SETTINGS_WORDS.codex.rows, outputStyle: { ...HSW.HARNESS_SETTINGS_WORDS.codex.rows.outputStyle, options: { ...HSW.HARNESS_SETTINGS_WORDS.codex.rows.outputStyle.options, plantedValue: 'Words of its own nobody translated' } } } } };
  const realFaults = optionFaults(HSW.HARNESS_SETTINGS_WORDS), plantedFaults = optionFaults(plantedLabel);
  okP(optionLabels.length >= 81 && realFaults.length === 0 && plantedFaults.length === 1 && plantedFaults[0][0] === 'codex.outputStyle' && plantedFaults[0][1] === 'plantedValue',
    `B-82b8 every option label (${optionLabels.length}) is its own value (a name: ${optionLabels.filter(([v, l]) => l === v).length}) or a person's words with a zh AND a ja entry; a planted label in words of its own is named`, { faults: realFaults, planted: plantedFaults });
  // THE TYPED FIELD'S HINT (主开发 r15388, the owner 2026-12-22): the field that asks for a size showed a model's name, because the
  // Settings window put one in the place of every hint a row did not state. Each row with a typed field (Custom…) says what the
  // field takes, in three languages; a model's name stands on the model rows only, each naming a model of its own agent.
  const typed = Object.values(HARNESS_SETTINGS).flatMap((tbl) => tbl.rows.filter((r) => r.combobox).map((r) => [tbl.prefix, r.key]));
  const hintsOf = (W) => typed.map(([p, k]) => [`${p}.${k}`, W[p].rows[k].placeholder]);
  const withHint = (p, k, hint) => { const { placeholder, ...bareWords } = HSW.HARNESS_SETTINGS_WORDS[p].rows[k]; return { ...HSW.HARNESS_SETTINGS_WORDS, [p]: { ...HSW.HARNESS_SETTINGS_WORDS[p], rows: { ...HSW.HARNESS_SETTINGS_WORDS[p].rows, [k]: hint === undefined ? bareWords : { ...bareWords, placeholder: hint } } } }; };
  // a model row's own: the hint's model is one of the row's choices, or the one its description names (no table of agents here)
  const ownModel = (p, k, h) => { const m = /^e\.g\. (\S+)$/.exec(h), r = HARNESS_SETTINGS[p].rows.find((x) => x.key === k); return !!m && (r.options.some((o) => o.value === m[1]) || HSW.HARNESS_SETTINGS_WORDS[p].rows[k].description.includes(m[1])); }, NAMES_A_MODEL = /claude-|gpt-|gemini-|\w\/\w/;
  const hintFaults = (W) => hintsOf(W).filter(([at, h]) => { const [p, k] = at.split('.'); return typeof h !== 'string' || !zh.has(h) || !ja.has(h) || (k === 'defaultModel' ? !ownModel(p, k, h) : NAMES_A_MODEL.test(h)); }).map(([at]) => at);
  const realHints = Object.fromEntries(hintsOf(HSW.HARNESS_SETTINGS_WORDS));
  okP(typed.length >= 8 && hintFaults(HSW.HARNESS_SETTINGS_WORDS).length === 0 && /^tokens, /.test(realHints['claude.autocompact']) && /^a level, /.test(realHints['claude.defaultEffort']),
    'r15388 every row with a typed field says what the field takes, with a zh AND a ja entry: tokens for the size, a level for the effort, a model\'s name on the model rows only', realHints);
  const noHint = typed.map(([p, k]) => [`${p}.${k}`, HSW.wordsCensus(HARNESS_SETTINGS, withHint(p, k))]);
  okP(noHint.every(([at, red]) => red.length === 1 && red[0] === `${at}: a typed field with no hint of its own (placeholder)`), 'r15388 RED CONTROLS: the hint taken from any one of those rows is named by the words check, and nothing else is', noHint.map(([, red]) => red));
  const askedSize = hintFaults(withHint('claude', 'autocompact', realHints['claude.defaultModel'])), otherAgent = hintFaults(withHint('codex', 'defaultModel', realHints['claude.defaultModel'])), untold = hintFaults(withHint('claude', 'defaultEffort', 'a hint nobody translated'));
  okP(askedSize.join() === 'claude.autocompact' && otherAgent.join() === 'codex.defaultModel' && untold.join() === 'claude.defaultEffort', 'r15388 RED CONTROLS: a model\'s name on the size row, another agent\'s model on a model row, and a hint with no zh or ja entry are each named', { askedSize, otherAgent, untold });
  // the window draws the row's hint and has no word of its own to put there (a contributed row without one shows an empty field)
  const drawn = (src) => (src.match(/^\s*input\.placeholder = schema\.placeholder.*$/gm) || []).map((l) => l.replace(/\s*\/\/.*$/, '').trim());
  const uiSrc = fs.readFileSync(path.join(REPO, 'src/lib/settings-ui.js'), 'utf8'), ONLY_THE_ROWS = "input.placeholder = schema.placeholder || '';";
  const oldFallback = uiSrc.replace(ONLY_THE_ROWS, "input.placeholder = schema.placeholder || 'e.g. a-model';");
  okP(drawn(uiSrc).join() === ONLY_THE_ROWS && oldFallback !== uiSrc && drawn(oldFallback).join() !== ONLY_THE_ROWS, 'r15388 the Settings window draws the row\'s own hint and puts no other word in its place (RED: a fallback word is seen)', { drawn: drawn(uiSrc), planted: drawn(oldFallback) });
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
