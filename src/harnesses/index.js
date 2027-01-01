'use strict';
// HARNESS REGISTRY (S1 + S4 of docs/design-harness-plugins.md §2, 2.369.18).
// ONE object per agent harness = everything "a backend" means, declared in one
// place: identity, capabilities, the adapter class + its config mapping, the
// normalizer class, the chat wrapper file, the store/locator functions and the
// QuotaSignalSource. Consumers (adapter registry, normalizer registry, the
// pool/quota engine, the conformance suite) read THIS; a new harness adds a
// descriptor file (built-in) or calls register() (plugin tier-5), never an
// if-chain. Unknown ids fail LOUDLY — the gemini-as-claude fallthrough class
// is a bug we already paid for once; nothing here ever defaults to claude.
// The live stdout PARSE for a chat harness is NOT on the descriptor (it needs
// orchestrator deps a daemon lacks): caps.streamProtocol NAMES it and
// src/server/stdout/index.js RESOLVES it (S5) — test-harness-contract pins that
// every chat harness's protocol has a registered consumer and that no
// stdout/stream twin of caps.streamProtocol exists here.
const { NULL_QUOTA } = require('./null-quota');
const { AUTO_RESUME_FORMS, AUTO_RESUME_OCCASIONS, NO_AUTO_RESUME, deriveAutoResume, contributeCaps } = require('../backend-caps');
const { checkTable } = require('../harness-settings'); // PURE: the settings-table validator (design-harness-settings §2/§7)

const QUOTA_PROBE_RUNGS = Object.freeze(['cli-usage', 'rpc-rate-limits', null]);
const REQUIRED = ['id', 'label', 'kind', 'caps', 'Adapter', 'adapterConfig', 'wrapper', 'nowFrom'];   // `nowFrom`: how each state of a conversation is known (./now-from.js)

/** Can this harness's QuotaSignalSource ever CLASSIFY a limit? NULL_QUOTA is
 *  the frozen, shared "honest nothing" (shell, and every ACP agent), so a
 *  source that IS it — or that merely re-uses its classifier — has no limit
 *  signal. Asked by identity rather than by a declared boolean on purpose: a
 *  capability a harness could hand-set is a capability it can lie about, and
 *  this one gates unattended spending. */
function hasLimitSignal(quota) {
  if (!quota || typeof quota.signalFromStream !== 'function') return false;
  if (quota === NULL_QUOTA) return false;
  return quota.signalFromStream !== NULL_QUOTA.signalFromStream;
}

/** AUTO-RESUME'S RESUME VERB (owner ruling 2026-09-08). `null` is a valid
 *  DECLARATION ("there is no way to restart a turn here" — shell). Anything
 *  else must be a real `{form, deliver}`; an undeclared form or a missing
 *  deliver THROWS at registration, so a harness cannot inherit a verb it has
 *  not implemented and no surface can offer a control nothing serves. */
function assertResumeContract(id, resume) {
  if (resume == null) return null;
  if (typeof resume !== 'object') throw new Error(`harness '${id}': resume must be {form, deliver} or null`);
  if (!AUTO_RESUME_FORMS.includes(resume.form)) throw new Error(`harness '${id}': resume.form must be one of ${AUTO_RESUME_FORMS.join('|')} (got ${JSON.stringify(resume.form)})`);
  if (typeof resume.deliver !== 'function') throw new Error(`harness '${id}': resume.deliver(session, text, deps) must be a function`);
  // r15151: a verb that serves ONE occasion names it (`only`), and brings the proof asked before that continue (`stopReached`)
  if (resume.only !== undefined && !AUTO_RESUME_OCCASIONS.includes(resume.only)) throw new Error(`harness '${id}': resume.only must be one of ${AUTO_RESUME_OCCASIONS.join('|')} when declared (got ${JSON.stringify(resume.only)})`);
  if (resume.only === 'bound-move' && typeof resume.stopReached !== 'function') throw new Error(`harness '${id}': a resume verb for 'bound-move' must bring resume.stopReached(stop, opts) — no proof, no continue`);
  return resume;
}

/** The quota contract every harness carries (S4): the engine reaches quota
 *  behaviour through this object, never through a backend-id branch. */
/** `quota.predict`'s shape → the errors (empty = good): an adapter's NAME, or `{ none: '<why>' }`. */
const PREDICT_NAME_RE = /^[a-z][a-z0-9-]{0,39}$/;
function predictShapeErrs(p) {
  if (typeof p === 'string') return PREDICT_NAME_RE.test(p) ? [] : [`a name must match ${PREDICT_NAME_RE} (got ${JSON.stringify(p)})`];
  if (p && typeof p === 'object' && !Array.isArray(p) && 'none' in p) return typeof p.none === 'string' && p.none.trim() ? [] : ['`none` must say why'];
  return ["missing — name the adapter ('<source>', resolved on the hub) or declare { none: '<why>' }"];
}
function assertQuotaContract(id, quota, { full = true } = {}) {
  if (!quota || typeof quota !== 'object') throw new Error(`harness '${id}': quota contract missing (use NULL_QUOTA for a harness without quota)`);
  for (const fn of ['normalize', 'signalFromStream', 'classifyAuthFailure']) {
    if (typeof quota[fn] !== 'function') throw new Error(`harness '${id}': quota.${fn} must be a function`);
  }
  for (const fn of ['readLive', 'settleLive', 'classifyServeFailure', 'limitIdOf', 'signInWord']) { // signInWord (row B-8764): what a turn's END says of its sign-in, by the vendor's typed word: 'refused' | 'served' | null; absent = this harness says nothing that way; limitIdOf: the limit id a model spends (B-4373 unit A — the member-bound pool's pick), optional; classifyServeFailure: a LAPSED subscription's closed census (2026-10-08) — optional, the engine asks with ?.
    if (quota[fn] !== undefined && typeof quota[fn] !== 'function') throw new Error(`harness '${id}': quota.${fn} must be a function when declared`);
  }
  // THE PREDICTION ADAPTER (lane usage-predict pick 3): every harness declares `quota.predict` — its adapter's NAME (data), or
  // `{ none: '<why>' }`. This registry runs on the device agent too, which never predicts and carries no prediction code
  // (主开发 2026-11-17: the device agent carries no code it never runs; test-architecture §107 holds the bundle's inputs), so it
  // checks the name's SHAPE only; the hub checks that every built-in name resolves to an adapter that keeps its contract
  // (src/harnesses/predict-adapters.js checkRegistry, at the hub's boot: src/server/harness-config-sync.js). A CONTRIBUTED harness (a plugin written before the
  // member) may omit it — read as none, the safe default; a name it declares that no hub adapter answers is read as none too
  // (the core reaches adapters only through predict-adapters.js: the three built-in sources — the said limit; the safe direction)
  const predictErrs = (!full && quota.predict === undefined) ? [] : predictShapeErrs(quota.predict);
  if (predictErrs.length) throw new Error(`harness '${id}': quota.predict — ${predictErrs.join('; ')}`);
  // B-574d U2b (主开发 r18262): DOES ITS PROGRAM STATE PAID OVERAGE AT ALL — true or false, no harness left out: after a kill of the hub an account waits for that
  // word before its automatic turns go side by side again (src/readings-proof.js), and nobody may wait for a word that cannot come
  if (typeof quota.statesOverage !== 'boolean' && (full || quota.statesOverage !== undefined)) throw new Error(`harness '${id}': quota.statesOverage must be true or false (does its program state paid overage?)`);
  // lane auto-resume-bulk: the harness's typed "the model was overloaded" values (optional; absent = it reports none)
  if (quota.overloadErrors !== undefined && !(Array.isArray(quota.overloadErrors) && quota.overloadErrors.every((x) => typeof x === 'string' && x))) throw new Error(`harness '${id}': quota.overloadErrors must be a list of non-empty strings when declared`);
  if (!QUOTA_PROBE_RUNGS.includes(quota.probe)) throw new Error(`harness '${id}': quota.probe must be one of ${QUOTA_PROBE_RUNGS.map(String).join('|')} (got ${String(quota.probe)})`);
}

/** THE SETTINGS TABLE CONTRACT (design-harness-settings §2 + §7). A harness
 *  may declare `settings` (a PURE table) and `configFiles` (the files it lets
 *  VibeSpace write). Both are validated HERE so the schema, the server
 *  accessor and the config plan can trust them: the table's prefix is the
 *  descriptor's, every cli-config row names a declared writable file with the
 *  table's own `rel` object, every `live` verb is a method of the Adapter. A
 *  CONTRIBUTED harness (register) may only own its OWN namespace — never a
 *  built-in prefix (`claude.*` is not up for grabs), never `plugin.<id>.*`
 *  (that is the plugin's non-harness settings home). No `settings` = fine
 *  (shell); a declared table that fails validation THROWS at registration. */
function assertSettingsContract(h, { full }) {
  if (h.settings === undefined || h.settings === null) return;
  const adapterHas = (verb) => !!(h.Adapter && h.Adapter.prototype && typeof h.Adapter.prototype[verb] === 'function');
  // B-82b8: a BUILT-IN descriptor's table keeps its words apart (src/harness-settings-words.js, never in the device bundle) —
  // judged here without them; a contributed table brings its words and is judged whole
  const errs = checkTable(h.settings, { settingsPrefix: h.settingsPrefix, configFiles: h.configFiles || {}, adapterHas, contributed: full ? null : { id: h.id }, wordsApart: !!full });
  if (errs.length) throw new Error(`harness '${h.id}': settings table invalid — ${errs.join('; ')}`);
}

/** THE SPAWN CONTRACT (lane dc-ws-create): everything src/ws-create.js
 *  used to ask as `backend === '<id>'` is a ROW (boolean) or a HOOK (function)
 *  on the descriptor's optional `spawn` object. An absent key is "no" for every
 *  harness; an UNKNOWN key throws (a misspelt row must not silently read as
 *  "no"), and so does a row of the wrong type. */
const SPAWN_ROWS = Object.freeze({
  hostHeldLogin: 'boolean',          // a remote spawn on an account only the HOST holds is rescued through evaluateOnHost
  resumeMayFork: 'boolean',          // a resume may mint a NEW conversation id the stdout parser adopts
  localPipe: 'boolean',              // agentd.localPipeSessions may route a local CHAT spawn through the device-#0 pipe session
  otelExport: 'boolean',             // a local spawn exports api_request telemetry to the loopback OTLP receiver (its accounts are the ones OTel names)
  homeFallback: 'boolean',           // a missing explicit cwd falls back to $HOME instead of refusing
  loginShell: 'boolean',             // the spawn IS the user's login shell (a device resolves its own $SHELL, argv -l)
  strictestPermission: 'string',     // the narrowest permission mode the harness still RUNS in (it asks before it acts) — what a restart takes when the ending run's mode is not known (主开发 r15027); absent: nothing is stated, the harness's own default
  permissionOrder: 'string',         // THE ORDER of its permission modes, «a < b = c < d», from the least leave to the most: its capability row's `modeOrder`, the one place it is written (the page reads that row too). src/fork-keeps.js: a branch starts no wider than its source (row B-a545); src/mode-args.js: a stricter mode picked by hand holds (row B-4492)
  ownModes: 'boolean',               // a person's own config may add modes to the program's: one that is not in the order may give less leave than its first or more than its last (src/waits-as-typed.js `byName`)
  conversationIdField: 'string',     // the session field carrying this harness's conversation id BESIDE backendSessionId (claude: claudeSessionId)
  isLocalConversation: 'function',   // (id, {cwd}) → (a promise of) is the transcript on THIS machine? (absent: no remote-cache host inference)
  authAtSpawn: 'function',           // ({hostId, accounts}) → the global-login guess for a spawn with no account
  sameIdArgs: 'function',            // (the words of a resume, its conversation's id) → the words of its start under that same id, or null: for one in which nothing was ever said, whose program writes no file before the first message (row B-853f). Absent: a resume is a resume
  statusline: 'function',            // (args, command) → args carrying the usage statusline (terminal sessions)
  threadBaseline: 'function',        // ({activeSessions}) → Set of the conversation ids before the spawn; present ⇒ the CLI mints its id AFTER the spawn and the create captures it
  deviceChatRefusal: 'function',     // (hostName) → the refusal text: CHAT on a paired device is not wired for this harness
});
function assertSpawnContract(h) {
  const sp = h.spawn;
  if (sp === undefined || sp === null) return;
  if (typeof sp !== 'object') throw new Error(`harness '${h.id}': spawn must be an object of rows/hooks`);
  for (const [k, v] of Object.entries(sp)) {
    if (!(k in SPAWN_ROWS)) throw new Error(`harness '${h.id}': spawn.${k} is not a declared spawn row (${Object.keys(SPAWN_ROWS).join('|')})`);
    if (typeof v !== SPAWN_ROWS[k]) throw new Error(`harness '${h.id}': spawn.${k} must be a ${SPAWN_ROWS[k]} (got ${typeof v})`);
  }
}
/** The spawn rows of one harness id — {} for an unknown id or a harness that declares none. */
function spawnOf(id) {
  try { return get(id).spawn || {}; } catch { return {}; }
}

/** Built-ins must declare every key (null is a valid declaration for a
 *  terminal-only harness: wrapper/Normalizer/store); chat-capable ones must
 *  fill them. Contributed harnesses (register) need id + quota at minimum —
 *  the plugin loader validates the rest against the tier it grants. */
function validate(h, { full = true } = {}) {
  if (!h || typeof h !== 'object') throw new Error('harness descriptor must be an object');
  if (typeof h.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(h.id)) throw new Error(`harness id must be a lowercase slug (got ${JSON.stringify(h.id)})`);
  if (full) {
    const missing = REQUIRED.filter((k) => !(k in h));
    if (missing.length) throw new Error(`harness "${h.id}" descriptor is missing: ${missing.join(', ')}`);
    if (h.kind === 'chat') {
      for (const k of ['wrapper', 'Normalizer', 'store']) if (!h[k]) throw new Error(`harness "${h.id}" is chat-capable but declares no ${k}`);
    }
    require('./now-from.js').assertNowFrom(h);
  }
  assertQuotaContract(h.id, h.quota, { full });
  assertResumeContract(h.id, h.resume);
  assertRewindContract(h);
  assertSettingsContract(h, { full });
  assertSpawnContract(h);
  // B-e243 (lane lg-providers, 主开发 r12733): `refusalOf` — the harness's own measured reader of «the vendor refused this conversation's
  // model» (src/harnesses/model-refusals.js; the core src/model-refusal.js marks the failed turn's message). OPTIONAL: absent or null =
  // NOT MEASURED (no card, the raw words as today); declared, it must be a reader
  if (h.refusalOf !== undefined && h.refusalOf !== null && typeof h.refusalOf !== 'function') throw new Error(`harness '${h.id}': refusalOf must be a function or null (NOT MEASURED) when declared`);
  // row B-c19d: `compactionSaid` — how its program says that a compaction ended, or that a rewind took messages back (row B-74ae): what it was told may have gone with them. The words to look for in its wrapper's file (with more than one, each such record bears its time), and a reader of one record. Absent or null = it says none
  const cs = h.compactionSaid;
  if (cs !== undefined && cs !== null && !(Array.isArray(cs.words) && cs.words.length && typeof cs.of === 'function')) throw new Error(`harness '${h.id}': compactionSaid must be {words: [...], of(record)} or null when declared`);
  // THE AUTO-RESUME CAPS ROW IS DERIVED HERE, from what the descriptor really
  // implements — never hand-set on the caps literal (which carries the honest
  // NO_AUTO_RESUME placeholder so an unregistered id still answers). `h.caps`
  // IS the BACKEND_CAPS row object (test-harness-contract pins that identity),
  // so `capsOf(id).autoResume` and the client mirror see this the moment the
  // registry loads. A contributed harness gets the same treatment.
  if (h.caps && typeof h.caps === 'object') {
    h.caps.autoResume = deriveAutoResume({
      hasLimitSignal: hasLimitSignal(h.quota),
      resumeForm: h.resume ? h.resume.form : null,
      resumeOnly: h.resume ? h.resume.only : null,
    });
  }
  return h;
}

const REGISTRY = new Map();
const BUILTIN = new Set();
// opencode = the first ACP v1 harness (S8): acpHarness({...}) in ./opencode.js —
// the generic wrapper/adapter/normalizer are shared by every ACP agent.
// antigravity (lane antigravity-harness) is NOT ACP: its own chat wrapper journals the same 'acp-events' records.
for (const h of [require('./claude'), require('./codex'), require('./shell'), require('./opencode'), require('./antigravity')]) {
  REGISTRY.set(validate(h).id, h);
  BUILTIN.add(h.id);
}
/** The built-in descriptors (frozen view; registries that build at load time — adapters, normalizers — iterate this). */
const HARNESSES = Object.freeze(Object.fromEntries([...REGISTRY].filter(([id]) => BUILTIN.has(id))));

/** Look a harness up. Unknown/empty id THROWS — callers that can tolerate
 *  absence use has() first. */
function get(id) {
  if (!id) throw new Error('harness id required (a session/account without a backend is a bug, not a claude)');
  const h = REGISTRY.get(id);
  if (!h) throw new Error(`unknown harness '${id}' — register it in src/harnesses/ (built-in descriptor) or via register() (plugin); core never falls through to claude`);
  return h;
}
const harnessOf = get;
function has(id) { return !!id && REGISTRY.has(id); }
/** Is this id one of the shipped descriptors (vs a register()ed one)? */
function isBuiltin(id) { return BUILTIN.has(id); }
function list() { return [...REGISTRY.values()]; }
function ids() { return [...REGISTRY.keys()]; }
const harnessIds = ids;
/** Chat-capable harnesses only (shell is terminal-only). */
function chatHarnessIds() { return ids().filter((id) => REGISTRY.get(id).kind === 'chat'); }

/** Register a contributed harness (plugin tier-5 in the design; tests). A
 *  built-in id can never be replaced; a duplicate contributed id needs
 *  {replace:true} — silent shadowing is how twins are born. */
function register(h, { replace = false } = {}) {
  validate(h, { full: false });
  if (BUILTIN.has(h.id)) throw new Error(`harness '${h.id}' is built-in and cannot be replaced`);
  if (REGISTRY.has(h.id) && !replace) throw new Error(`harness '${h.id}' already registered (pass {replace:true} to override)`);
  REGISTRY.set(h.id, h);
  // capsOf(id) answers the DECLARED row, over the rows the descriptor itself implies (lane dc-harness-tail)
  contributeCaps(h.id, { terminalOnly: h.kind === 'terminal', globalUsageKey: h.ui?.billing?.globalUsageKey ?? null, subagents: h.ui?.subagents || 'none', ...(h.caps && typeof h.caps === 'object' ? h.caps : {}) });
  return h;
}
function unregister(id) {
  if (BUILTIN.has(id)) throw new Error(`harness '${id}' is built-in and cannot be unregistered`);
  contributeCaps(id, null);
  return REGISTRY.delete(id);
}

/** The auto-resume caps row for one harness id — the ONE reader every surface
 *  and the engine use, so "can this session be armed / continued" is never a
 *  backend-id branch. Unknown id = the honest nothing (never a throw: this is
 *  asked about live sessions whose backend may predate the registry). */
/** The harness's own resume verb `{form, deliver}` — null when it has none.
 *  auto-resume's fire path calls THIS; the ORCH channel arrives in `deps`. */
function resumeVerb(id) {
  try { return get(id).resume || null; } catch { return null; }
}
/** The harness's declared overload enum (quota.overloadErrors) — [] when it declares none or the id is unknown. The stop
 *  verdict (src/stopped-by.js) reads THIS, never a backend id (lane auto-resume-bulk). */
function overloadErrorsOf(id) {
  try { const q = get(id).quota; return q && Array.isArray(q.overloadErrors) ? q.overloadErrors : []; } catch { return []; }
}

/** THE REWIND ROAD (B-437e): the harness's own `rewind.request(plan) → {line, requestId}` — null when it has none. The
 *  server's door (src/server/rewind-requests.js) asks THIS, never the row's granularity word: a contributed harness's
 *  «message» row is never sent another vendor's request. */
function rewindRoad(id) {
  try { const r = get(id).rewind; return r && typeof r.request === 'function' ? r : null; } catch { return null; }
}
/** B-437e files tier: the harness's road for its FILES rewind (claude: rewind_files) — null where it names none (the door
 *  offers no files choice there) */
function rewindFilesRoad(id) {
  try { const r = get(id).rewind; return r && typeof r.files === 'function' ? r.files : null; } catch { return null; }
}
/** A harness whose `checkpoints` row says it rewinds the conversation names its road — a door with no road is refused. */
function assertRewindContract(h) {
  const row = h && h.caps && h.caps.checkpoints;
  if (row && row.conversation === true && !(h.rewind && typeof h.rewind.request === 'function')) {
    throw new Error(`harness "${h.id}" declares a conversation rewind (caps.checkpoints) but no rewind.request road`);
  }
}

module.exports = { HARNESSES, harnessOf, harnessIds, chatHarnessIds, REQUIRED_DESCRIPTOR_KEYS: REQUIRED, validate, get, has, isBuiltin, list, ids, register, unregister, assertSettingsContract, assertQuotaContract, predictShapeErrs, QUOTA_PROBE_RUNGS, NULL_QUOTA,
  hasLimitSignal, assertResumeContract, resumeVerb, overloadErrorsOf, rewindRoad, rewindFilesRoad, assertRewindContract, AUTO_RESUME_FORMS, NO_AUTO_RESUME, SPAWN_ROWS, assertSpawnContract, spawnOf };
