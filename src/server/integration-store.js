'use strict';
/**
 * THE INTEGRATION STORE — resolve, mask, broadcast
 * (docs/design-communication-panel.zh.md §14.3, §14.4, §14.6, §14.11).
 *
 * ORCH tier, one `create(deps)` factory. It is THE ONLY reader of the two
 * cluster env forms — `VIBESPACE_INTEGRATIONS` (JSON `[{id,key?,label?,values}]`,
 * the helm Secret) and `VIBESPACE_INTEGRATION_<ID>_<FIELD>` (the single-field
 * form for docker-compose / self-hosting; the JSON form WINS when both name
 * the same row, said once at boot). scripts/test-integration-registry.mjs's
 * env-NAME census fails those names anywhere else in the tree.
 *
 * THE RECORD HOLDS TWO THINGS AND NOTHING ELSE: `values` (what the user typed,
 * secret fields through src/secret-box.js) and `clusterKey` (which cluster
 * preset the user picked). `source` IS DERIVED AT READ TIME AND NEVER STORED:
 * a stored source would fight "a vanished cluster default answers `none`",
 * and a record that only picked a preset is NOT the user's own credentials.
 * A cluster default's VALUES are read from the env at the moment of the
 * question and NEVER copied into data/integrations.json — rotate the env
 * once and every consumer on every instance follows (the mounts rule,
 * src/mounts.js "a mount stores only the preset KEY"). Injecting a default,
 * then withdrawing it, leaves a row that answers `none` WITH THE REASON,
 * never one that quietly keeps serving the old value — by construction.
 *
 * TWO INTENTS, TWO FUNCTIONS (§14.3): `clearUserValues` ("drop my keys") is
 * ALWAYS allowed and lands wherever precedence lands; `useClusterDefault`
 * ("use the cluster's") is a NAMED REFUSAL when there is no cluster default.
 * Folding them would make one of the two outcomes unreachable.
 *
 * `test(id)` CONSTRUCTS NO VENDOR REQUEST. It runs the runner the row's
 * CONSUMER registered (`registerTest(id, fn)`), one in flight per id, bounded
 * by TEST_TIMEOUT_MS, and only ever from a human's click (§14.11.2: the suite
 * censuses that no scheduler/timer/ingest loop calls it). A row whose
 * consumer has not landed (`wiredIn`) answers a NAMED `not-wired` refusal.
 *
 * EVERY WRITE BROADCASTS `integrations-updated` carrying `publicView(id)` —
 * THE one masked view every route returns. Nothing else ever leaves this
 * module with a secret's plaintext except `resolveIntegration()`, which is the
 * consumers' call and is never handed to a route.
 *
 * A VALUE THE USER SET OUTRANKS THE CLUSTER EVEN WHEN IT CANNOT BE OPENED
 * (r3, 2026-09-15, the round-2 verifier): a stored ciphertext the CURRENT
 * key file cannot decrypt (a rotated / restored-from-elsewhere
 * `data/.integrations-key`) used to fall through to the cluster rung —
 * `source:'cluster'`, `why:null`, `hasOwnValues:false`, the Clear button
 * hidden, Test passing on the cluster's credential, zero log lines: the
 * user's own Lark tenant app silently replaced by the cluster's. While a row
 * holds ANY undecryptable field the cluster rung is NEVER consulted: the row
 * answers `none` with the decrypt reason naming the fields, `hasOwnValues`
 * is a fact about the RECORD (it holds values, so "Clear my keys" shows), the
 * view carries a typed `storeError {code:'values-undecryptable'}` with the
 * remedy, and the transition is logged once per row (never once per poll).
 * The env NAME the single-field form is read under is BUILT here and only
 * here (`envFieldName`) — a builder exported from the PURE registry was a
 * second resolver in disguise that the env-name census could not see.
 *
 * A `bindsPerAccount` ROW IS NOT A CARD (2.369.165, docs/design-integrations-
 * per-account.zh.md r4 §2.3/§2.4): its OAuth client is chosen per ACCOUNT
 * where the account is added, exactly like a storage mount's `OAuth client`
 * field. For such a row this store is only the PRESET READER (`presetsFor`:
 * `{key,label}`, the ONE env reader both features share — Google through
 * the injected `drivePresets`, Lark through `VIBESPACE_INTEGRATIONS`) and the
 * `cluster:<k>` rung: `list()` leaves it out, every card verb (`publicView`,
 * `setIntegration`, `setClusterKey`, `useClusterDefault`, `clearUserValues`,
 * `test`) refuses it `404 binds-per-account` BY NAME, the `own` rung answers
 * `own-retired`, `offeredCredentials` lists presets only, and the keyless
 * pick is the cluster's (`prefer` > the only one) — the values and the saved
 * `clusterKey` a pre-r4 card left in integrations.json stay in place with ONE
 * reader: `legacyOwnValues(id)`, the engine's one-shot copy of a legacy `own`
 * account's client onto its own record (the channels engine re-seals it
 * under `.channels-key`). The six browser key rows are untouched.
 *
 * A `bindsPerMachine` ROW IS NOT A CARD EITHER (lane remoteapp-r1b, design
 * q-024 r1 §1.3): ONE record per PAIRED MACHINE, keyed `<id>/<hostId>` in the
 * same file, its secret fields sealed by the same box. Its doors are the
 * per-machine verbs only — `resolveMachine(id, hostId)` (the consumer's call:
 * the plaintext, never handed to a route), `machineView(id, hostId)` (THE
 * masked view of such a record: non-secret values + which fields are SET —
 * no mask tail, a password's last characters are not shown) and
 * `setMachineValues(id, hostId, patch)` / `clearMachineValues(id, hostId)`.
 * Every card verb and `resolveIntegration` refuse it `404 binds-per-machine`
 * by name, `list()` leaves it out, no cluster rung is ever consulted. A write
 * broadcasts `integration-machine-updated` carrying the machine view (never
 * `integrations-updated`: the Integrations window would draw it as a card).
 */
const fs = require('fs');
const path = require('path');
const R = require('../integration-registry.js');
const PL = require('../preset-layers.js');
const { secretBox, SecretBoxError, holdsCiphertext, describeJsonError, BOX_CIPHERTEXT_RE } = require('../secret-box.js');
const FC = require('../fd-close.js');
// B-574d (主开发 r5834 — the row's next unit, a person's sign-ins first): THE STORE OF A PERSON's INTEGRATION CREDENTIALS IS A SYNCED
// REPLACE through the tree's one door (src/fd-close.js renameSynced) — the release renamed an UNSYNCED temp over it (channel-store.js
// writeJsonAtomic): after a power cut it could come back empty or torn (then archived aside: every credential gone from the cards).
// The bytes are the release's (`_`-prefixed keys dropped, one space), owner-only; a write, sync, close or rename that FAILS is thrown
// to the act (the route's answer names its code, as before), the temp removed, the OLD file standing — and THE MEMORY READS THAT FILE
// AGAIN (save() below: the release kept the refused change in memory, shown as saved until a restart dropped it); only a file system
// with no sync at all lands, said once a run. SYNCHRONOUS BY THE RATE RULE (r4758): every write is a person's act on a card (a value,
// a cluster key, a Test the person asks), a machine's values, or the start's one migration — never a cadence
const RUNTIME_KEYS = (k, v) => (k.startsWith('_') ? undefined : v);
function writeJsonAtomic(target, obj, say) {   // (not `file`: the sync-fs census reads a name as the module's own rooted `file`)
  FC.renameSynced(`${target}.tmp-${process.pid}`, target, JSON.stringify(obj, RUNTIME_KEYS, 1), { mode: 0o600, where: 'integrations.json', say });
}

const TEST_TIMEOUT_MS = 15000;          // a human-triggered probe, bounded
const FILE = 'integrations.json';
const KEY_FILE = '.integrations-key';
/** An ACCOUNT's credential key: `cluster:<presetKey>` (one env preset by key) or `own` (the user's saved values). */
const OWN_KEY = 'own';
const CLUSTER_PREFIX = 'cluster:';
/** `VIBESPACE_INTEGRATION_<ID>_<FIELD>`: id and field upper-cased, `-`/`:` → `_`.
 *  Lives in THE resolver (r3): the registry DECLARES a row's prefix, this
 *  module is the only thing that turns it into a name it reads. */
const envFieldName = (rowId, fieldKey) => `VIBESPACE_INTEGRATION_${String(rowId).toUpperCase().replace(/[-:]/g, '_')}_${String(fieldKey).toUpperCase().replace(/[-:]/g, '_')}`;

/** A row whose client each ACCOUNT picks (never a card). */
const bindsPer = (row) => !!(row && row.bindsPerAccount === true);
/** lane remoteapp-r1b: a row kept ONE record per paired machine (never a card, never resolved without its machine). */
const bindsMachine = (row) => !!(row && row.bindsPerMachine === true);
/** A paired machine's id as a record key's second half (the host table's ids; never this machine). */
const MACHINE_ID_RE = /^[\w.:-]{1,128}$/;

class IntegrationError extends Error {
  constructor(code, message, { status = 400, detail = null } = {}) {
    super(message);
    this.name = 'IntegrationError';
    this.code = code; this.status = status; this.detail = detail;
  }
}

function create(deps = {}) {
  const {
    dataDir,
    env = process.env,
    now = () => Date.now(),
    broadcast = () => {},
    drivePresets = () => [],      // MountManager.drivePresets — the EXISTING reader the gmail row delegates to
    // lane cluster-presets: the presets DIRECTORY's reader (src/server/cluster-presets.js) —
    // the FILE rung, asked before the env; `entries('integrations')` null = the env is the fallback
    presets = null,
    log = console,
  } = deps;
  if (!dataDir) throw new Error('integration-store: dataDir is required');

  const file = path.join(dataDir, FILE);
  // THE KEY-FILE LAW (lane key-file-law-stores): a key is minted only while integrations.json holds no ciphertext
  const box = secretBox(path.join(dataDir, KEY_FILE), { hasCiphertext: () => holdsCiphertext({ files: [file], values: [state] }) });
  const runners = new Map();          // id -> async ({resolved, row, signal}) => {ok, detail?}
  const testWaitsFns = new Map();     // B-3b8e (4b): id -> ({values}) => null (the Test can run) | {code, params} (when it will)
  const inflight = new Map();         // id -> Promise
  const listeners = new Set();
  let state = null;
  let keyError = null;                // a TYPED secret-box failure, surfaced never swallowed
  let loadError = null;               // a TYPED "the store file exists but cannot be read" — NEVER cached as an empty state
  let loadErrorSaid = null;           // the last such line logged (publicView is polled; one line per transition)
  const undecryptableSaid = new Map(); // row id -> the last "could not be decrypted" line logged (one per transition, per row)
  let envFormSaid = false;
  const legacySaid = new Set();       // row ids whose "the old spelling is set beside the new one" line was said (once each)

  // ── persistence ──────────────────────────────────────────────────────────
  // ONLY ENOENT MEANS "FRESH" (2026-09-14, the round-1 verifier's HIGH — the
  // §14.7 bare-catch class one file over from the key file this module was
  // built to fix): the former `try { parse(read) } catch { parsed = null }`
  // read EACCES / EMFILE / EIO / a half-mounted volume as "no store yet",
  // CACHED that empty state, and the next unrelated write replaced the file —
  // every stored credential silently gone. Measured: life 1 stores lark;
  // chmod 000; life 2 reads lark as `none` with no storeError, stores `fake`,
  // and the file holds only `fake`. So: an unreadable file is a TYPED
  // `store-unreadable` every reader surfaces (`storeError`) and every writer
  // REFUSES on, and it is not cached — the next call re-reads. A file that
  // reads but is not a store (not JSON / wrong shape) is ARCHIVED beside
  // itself before anything starts fresh (archive-never-destroy).
  const fresh = () => ({ version: 1, integrations: {} });
  function unreadable(why, e) {
    loadError = new IntegrationError('store-unreadable', `${FILE} ${why} (${(e && e.code) || (e && e.message) || e}) — every write is refused until it can be read`, { status: 500, detail: { code: (e && e.code) || null, file } });
    if (loadErrorSaid !== loadError.message) { loadErrorSaid = loadError.message; log.error('[integrations] ' + loadError.message); }
    return fresh();                   // a throwaway view for THIS read; never assigned to `state`
  }
  function load() {
    if (state) return state;
    let raw;
    try { raw = fs.readFileSync(file, 'utf-8'); }
    catch (e) {
      if (e && e.code === 'ENOENT') { loadError = null; loadErrorSaid = null; state = fresh(); return state; }
      return unreadable('exists but cannot be read', e);
    }
    let parsed;
    try { parsed = JSON.parse(raw); } catch { parsed = undefined; }
    const shaped = !!(parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.integrations && typeof parsed.integrations === 'object' && !Array.isArray(parsed.integrations));
    if (!shaped) {
      const corrupt = `${file}.corrupt-${new Date(now()).toISOString().replace(/[:.]/g, '-')}`;
      try { fs.renameSync(file, corrupt); }
      catch (e) { return unreadable('is not a valid store and could not be archived', e); }
      log.error(`[integrations] ${FILE} was not a valid store (${parsed === undefined ? 'not JSON' : 'wrong shape'}) — archived to ${corrupt}, starting fresh`);
    }
    loadError = null; loadErrorSaid = null;
    state = shaped ? parsed : fresh();
    if (!state.version) state.version = 1;
    return state;
  }
  /** Every write asks this first: a write may not start from a state that is not the file's. */
  function assertWritable() { load(); if (loadError) throw loadError; }
  function save() {
    assertWritable();                 // belt — every writer already asked
    fs.mkdirSync(dataDir, { recursive: true });
    // encrypted secrets inside: owner-only, like the key file. B-574d (r5834): synced; a refused write changes nothing — the memory
    // forgets the refused change and reads the file again at the next ask (the OLD one stands)
    try { writeJsonAtomic(file, state, (w) => log.warn(`[integrations] ${w}`)); } catch (e) { state = null; throw e; }
  }
  function rec(id, { create = false } = {}) {
    const s = load();
    if (create) { if (loadError) throw loadError; if (!s.integrations[id]) s.integrations[id] = { values: {}, clusterKey: null, updatedAt: null, testedAt: null, lastOk: null, lastError: null }; }
    return s.integrations[id] || null;
  }
  const storeErrorView = () => (loadError ? { code: loadError.code, message: loadError.message } : keyError ? { code: keyError.code, message: keyError.message, ...(keyError.reason ? { reason: keyError.reason, file: KEY_FILE } : {}) } : null); // reason = the key-file law's whole code (key-unreadable:EIO); file = its name (the card's words, key-file-law-fix L3)

  // ── secrets ──────────────────────────────────────────────────────────────
  function encField(row, key, plain) {
    const f = row.fields.find((x) => x.key === key);
    if (!f || !f.secret) return String(plain);
    try { keyError = null; return box.enc(plain); }
    catch (e) { keyError = e; throw new IntegrationError(e && e.code === 'key-missing' ? 'key-missing' : 'key-unreadable', `cannot encrypt: ${e.message}`, { status: 500 }); }
  }
  /** Plaintext of a stored field, or `undefined` when the key cannot decrypt it. */
  function decField(row, key, stored) {
    const f = row.fields.find((x) => x.key === key);
    if (stored == null || stored === '') return '';
    if (!f || !f.secret) return String(stored);
    const how = {}; try { const v = box.dec(stored, how); if (!how.kept) keyError = null; return v; }   // opened under the remembered key: that says nothing of the file, so a refusal's word stays
    catch (e) {
      if (e instanceof SecretBoxError && (e.code === 'key-unreadable' || e.code === 'key-malformed' || e.code === 'key-missing')) keyError = e;
      return undefined;
    }
  }
  /** The user's own values, decrypted. `undecryptable` names fields the key could not open.
   *  A `bindsPerAccount` row has NO user values any more (r4): its client
   *  lives on each account; the pre-r4 bytes are read only by
   *  `legacyOwnValues`. */
  function userValues(row) {
    if (bindsPer(row) || bindsMachine(row)) return { values: {}, undecryptable: [] };
    const r = rec(row.id);
    const out = {};
    const undecryptable = [];
    for (const [k, v] of Object.entries((r && r.values) || {})) {
      const p = decField(row, k, v);
      if (p === undefined) undecryptable.push(k);
      else if (p !== '') out[k] = p;
    }
    return { values: out, undecryptable };
  }

  // ── the cluster presets: the FILE rung, then the env (THE ONLY READER of both env forms) ──
  // lane cluster-presets (B-53fe): the JSON list a cluster provides now arrives
  // first from the presets DIRECTORY (one cluster Secret every pod mounts +
  // the release's override, merged per key, re-read live when the kubelet
  // swaps `..data`); the env below is the FALLBACK rung for an instance whose
  // presets directory says nothing about integrations (a release still on env).
  // Both go through ONE parser (src/preset-layers.js parseIntegrations).
  let envCache = { raw: undefined, parsed: [] };
  function envJsonEntries() {
    const raw = env.VIBESPACE_INTEGRATIONS;
    if (raw === envCache.raw) return envCache.parsed;
    let parsed = [];
    if (raw) {
      try { parsed = PL.parseIntegrations(JSON.parse(raw)); }
      catch (e) {
        // A mistyped values block must not take the pod down (§14.8) — and
        // the line about it must not carry the block's BYTES: V8's SyntaxError
        // message embeds a source snippet around the error position (a
        // trailing comma printed the last 6 characters of a 40-char secret,
        // where masking permits 4). `describeJsonError` keeps the class and
        // the position only.
        log.error('[integrations] VIBESPACE_INTEGRATIONS unparseable:', describeJsonError(e));
        parsed = [];
      }
    }
    envCache = { raw, parsed };
    return parsed;
  }
  /** The keyed JSON entries in effect: the presets directory's when it has an
   *  integrations file (cluster < release override, per key), else the env's;
   *  `rung` = 'file' | 'env'. */
  function clusterJsonEntries() {
    const fromFile = presets && typeof presets.entries === 'function' ? presets.entries('integrations') : null;
    return fromFile ? { entries: fromFile, rung: 'file' } : { entries: envJsonEntries(), rung: 'env' };
  }
  /** A renamed row's PRE-RENAME ids (lane llm-plugin-rename: the LLM row's id before it) — the fleet's presets still
   *  spell the row that way; the registry declares them (`clusterEnv.legacy`), this store reads them. */
  const legacyIdsOf = (row) => (row.clusterEnv && row.clusterEnv.legacy && Array.isArray(row.clusterEnv.legacy.jsonKeys) ? row.clusterEnv.legacy.jsonKeys : []);
  function legacySaidOnce(row, form) {
    if (legacySaid.has(row.id + form)) return;
    legacySaid.add(row.id + form);
    log.log(`[integrations] ${row.id}: both its own ${form} and the pre-rename one (${legacyIdsOf(row).join(', ')}) are set — the row's own is in effect`);
  }
  function envPrefixValues(row) {
    if (!row.clusterEnv || !row.clusterEnv.prefix) return null;
    // the card's fields + the preset values beyond them (`extras`: the LLM row's model, the plugin's judgeModel default)
    const names = [...row.fields.map((f) => f.key), ...(Array.isArray(row.clusterEnv.extras) ? row.clusterEnv.extras : [])];
    const read = (id) => {
      const out = {};
      for (const k of names) {
        const v = env[envFieldName(id, k)];
        if (v !== undefined && String(v).length) out[k] = String(v);
      }
      return Object.keys(out).length ? out : null;
    };
    const own = read(row.id);
    // a pre-rename prefix only when the row's own says nothing — both set ⇒ the new one wins (said once)
    for (const old of legacyIdsOf(row)) { const v = read(old); if (v && !own) return v; if (v) legacySaidOnce(row, 'single-field env form'); }
    return own;
  }
  /** THE PRESET LIST the environment offers this row RIGHT NOW, as
   *  `[{key,label,values}]` — the delegating row's through the injected
   *  `drivePresets`, every other row's from the keyed JSON entries or the
   *  single-field form as ONE preset named 'default'. `clusterDefaultFor`
   *  PICKS from it; the per-account rung (`cluster:<key>`) INDEXES it. */
  function clusterPresetsFor(row) {
    if (row.delegate) {
      // lane oauth-relay-road: + the client's relay page, when the entry names one (the Gmail row's `relayUrl` field)
      // lane oauth-setup-instructions: + the client's kind (web | desktop), when the entry says (the Gmail row's `clientType`)
      // lane gmail-connect-wall: + `instanceAddress: "listed"` (the app lists this instance's own https address)
      return (drivePresets() || []).map((p) => ({ key: String(p.key), label: String(p.label || p.key), values: { clientId: String(p.clientId || ''), clientSecret: String(p.clientSecret || ''), ...(typeof p.relayUrl === 'string' && p.relayUrl ? { relayUrl: p.relayUrl } : {}), ...(p.clientType === 'web' || p.clientType === 'desktop' ? { clientType: p.clientType } : {}), ...(p.instanceAddress === 'listed' ? { instanceAddress: 'listed' } : {}) } }));
    }
    const src = clusterJsonEntries();
    let json = src.entries.filter((e) => e.id === row.id);
    // a pre-rename id's entries only when none names the row by its own id — both ⇒ the row's own (said once)
    for (const old of legacyIdsOf(row)) {
      const was = src.entries.filter((e) => e.id === old);
      if (was.length && !json.length) json = was; else if (was.length && json[0].id === row.id) legacySaidOnce(row, 'JSON entries');
    }
    const fromPrefix = envPrefixValues(row);
    if (json.length && fromPrefix && !envFormSaid) {
      envFormSaid = true;
      const jsonForm = src.rung === 'file' ? 'the presets directory' : 'VIBESPACE_INTEGRATIONS';   // a word chosen here, never a read inside the journal line
      log.log(`[integrations] ${row.id}: both ${jsonForm} and VIBESPACE_INTEGRATION_${row.id.toUpperCase()}_* are set — the JSON form is in effect`);
    }
    return json.length
      ? json.map((e) => ({ key: e.key, label: e.label || row.label, values: e.values }))
      : (fromPrefix ? [{ key: 'default', label: row.label, values: fromPrefix }] : []);
  }
  /** lane gmail-connect-wall (law 5, the admin's door named): WHERE this row's company presets are stated — the presets
   *  DIRECTORY (`from: 'dir'`, watched: an edit takes effect without a restart) or the ENVIRONMENT (`from: 'env'`, read at
   *  boot: a restart) — `{from, dir, file, env}` (the file name in the directory, the env's name). Names only, never a value. */
  function presetSourceOf(id) {
    const row = R.rowById(id);
    if (!row || !(row.delegate || row.clusterEnv)) return null;
    // the directory and its file names are the READER's (src/server/cluster-presets.js `dir` / `FILES` — the one place that names them)
    const dir = presets && typeof presets.dir === 'string' && presets.dir ? presets.dir : null;
    const fileOf = (k) => (presets && presets.FILES && typeof presets.FILES[k] === 'string' ? presets.FILES[k] : null);
    if (row.delegate) {
      const f = presets && typeof presets.entries === 'function' ? presets.entries('gdrive') : null;
      return { from: f ? 'dir' : 'env', dir, file: fileOf('gdrive'), env: 'VIBESPACE_GDRIVE_CLIENTS' };
    }
    return { from: clusterJsonEntries().rung === 'file' ? 'dir' : 'env', dir, file: fileOf('integrations'), env: (row.clusterEnv && row.clusterEnv.json) || 'VIBESPACE_INTEGRATIONS' };
  }
  /** What the environment offers this row RIGHT NOW: `{key,label,values}` or null. */
  function clusterDefaultFor(row) {
    const presets = clusterPresetsFor(row);
    if (bindsPer(row)) {
      // THE KEYLESS PICK of an account-bound row (r4): the cluster's own —
      // `prefer` > the only one. A saved `clusterKey` from the retired card
      // is not read (nothing can write it any more; an account names its key).
      const pick = R.pickPreset(presets, { savedKey: null, prefer: (row.delegate && row.delegate.prefer) || null });
      return { def: pick.preset, why: pick.why, whyCode: pick.whyCode || null, whyParams: pick.whyParams || null, options: presets.map((p) => ({ key: p.key, label: p.label })) };
    }
    const r = rec(row.id);
    if (row.delegate) {
      const pick = R.pickPreset(presets, { savedKey: r && r.clusterKey, prefer: row.delegate.prefer });
      return { def: pick.preset, why: pick.why, whyCode: pick.whyCode || null, whyParams: pick.whyParams || null, options: presets.map((p) => ({ key: p.key, label: p.label })) };
    }
    // The env's offers for this row, as PRESETS: every JSON entry (keyed), or
    // the single-field form as one preset named 'default'. The same pick rule
    // as the delegating row — the user's saved choice > the only one — with
    // ONE difference the radio earns (2026-09-14, the round-1 verifier): on a
    // row without a preset PICKER the saved `clusterKey` was never the user's
    // choice of KEY, it was the implicit `'default'` the radio "Use cluster
    // default" stored as a BOOLEAN intent. When the admin later names that
    // same single default (`key: 'tenantA'`) the row answered `none`, the
    // radio greyed, `useClusterDefault` refused and nothing could reach a
    // default that exists. So a vanished saved key RE-BINDS to the env's ONLY
    // preset here (`rebindSingle`, reported in `why`); §14.2's "never a silent
    // swap" stays exactly where it was written — the delegating dropdown,
    // where a key names an OAuth client a refresh token is bound to.
    const options = presets.map((p) => ({ key: p.key, label: p.label }));
    if (!presets.length) {
      const why = r && r.clusterKey
        ? `the cluster default this row used (${r.clusterKey}) is no longer provided by this instance's environment`
        : 'the cluster provides no default for this integration';
      return { def: null, why, whyCode: r && r.clusterKey ? 'preset-gone' : 'no-preset', whyParams: r && r.clusterKey ? { key: r.clusterKey } : null, options };
    }
    const pick = R.pickPreset(presets, { savedKey: r && r.clusterKey, prefer: null, rebindSingle: true });
    return { def: pick.preset, why: pick.why, whyCode: pick.whyCode || null, whyParams: pick.whyParams || null, options, rebound: pick.rebound || null };
  }

  // ── resolution: THE ONE ANSWER every consumer asks ───────────────────────
  /** Why a row's stored values cannot be read: the key FILE's own failure when
   *  there is one, else the ciphertext does not belong to the current key. */
  const undecryptableWhy = (fields) => `stored values could not be decrypted (${fields.join(', ')}): ${keyError ? keyError.message : `the current key file (${KEY_FILE}) is not the one they were written with`}`;
  const UNDECRYPTABLE_REMEDY = `restore the ${KEY_FILE} this instance had when the keys were entered, or clear the keys and enter them again`;
  /** lane vault-e2e-password-fix-r2: the key is the vault's and the vault is LOCKED — the values are fine, merely closed: its own
   *  code (`vault-locked`, worded 「保险库已锁定——先解锁」), never "cannot be decrypted — restore / re-enter" */
  const vaultLockedNow = () => !!(keyError && keyError.reason === 'key-unreadable:vault_locked');
  const undecryptableCode = () => (vaultLockedNow() ? 'vault-locked' : 'undecryptable');
  /** Logged ONCE per row per transition (the view is polled); a row that decrypts again re-arms it. */
  function noteUndecryptable(row, fields) {
    if (!fields.length) { undecryptableSaid.delete(row.id); return; }
    const line = `[integrations] ${row.id}: ${undecryptableWhy(fields)} — the cluster default is NOT consulted while the user's own values cannot be read; ${vaultLockedNow() ? 'a person unlocks the vault on the page' : UNDECRYPTABLE_REMEDY}`;
    if (undecryptableSaid.get(row.id) === line) return;
    undecryptableSaid.set(row.id, line);
    log.error(line);
  }
  /** THE CREDENTIAL KEY an ACCOUNT is bound to (2026-09-22, the owner's
   *  "manage accounts like mounts — each one picks its OAuth client"):
   *  `cluster:<presetKey>` names ONE env preset by key, `own` names the
   *  user's saved values, `null` = the row's own pick (today's precedence).
   *  The keyed rungs NEVER fall through to another client — a refresh token
   *  is bound to the client it was minted under, so a key the env stopped
   *  offering answers `preset-gone` BY NAME rather than another preset
   *  (§14.2 "never a silent swap", now a property of the model itself). */
  const keyOf = (source, clusterKey) => (source === 'cluster' ? CLUSTER_PREFIX + clusterKey : source === 'user' ? OWN_KEY : null);
  function resolveByKey(row, r, key) {
    const base = {
      id: row.id, label: row.label, credentialKey: key,
      savedClusterKey: (r && r.clusterKey) || null,
      testedAt: (r && r.testedAt) || null, lastOk: r ? r.lastOk : null, lastError: (r && r.lastError) || null,
    };
    const none = (why, whyCode, whyParams = null) => ({ ...base, source: 'none', values: {}, whyCode, whyParams, clusterKey: null, clusterLabel: null, fromEnv: false, missing: R.missingFields(row, {}), why });
    if (key === OWN_KEY) {
      // RETIRED for an account-bound row (r4): the account carries its own
      // client (`custom`); a legacy `own` account is copied onto its record by
      // the channels engine through `legacyOwnValues`, never resolved here.
      if (bindsPer(row)) return none(`${row.label}'s client is chosen per account — the saved values are no longer an account's client`, 'own-retired');
      const { values: own, undecryptable } = userValues(row);
      noteUndecryptable(row, undecryptable);
      if (undecryptable.length) return none(undecryptableWhy(undecryptable), undecryptableCode(), { fields: undecryptable.slice() });
      if (loadError) return none(loadError.message, 'store-unreadable');
      const res = R.resolvePrecedence(own, null, {});
      if (res.source !== 'user') return none(`no keys of your own are saved for ${row.label}`, 'own-missing');
      return { ...base, source: 'user', values: res.values, whyCode: null, whyParams: null, clusterKey: null, clusterLabel: null, fromEnv: false, missing: R.missingFields(row, res.values), why: null };
    }
    if (key.startsWith(CLUSTER_PREFIX)) {
      const k = key.slice(CLUSTER_PREFIX.length);
      const hit = clusterPresetsFor(row).find((p) => p.key === k);
      if (!hit) return none(`credential ${k} is no longer provided by this instance`, 'preset-gone', { key: k });
      return { ...base, source: 'cluster', values: { ...hit.values }, whyCode: null, whyParams: null, clusterKey: k, clusterLabel: hit.label || null, fromEnv: true, missing: R.missingFields(row, hit.values), why: null };
    }
    return none(`unknown credential key '${key}' for ${row.label}`, 'unknown-credential', { key });
  }
  /** Every credential this row can bind a NEW account to right now:
   *  `[{key:'cluster:<k>', label, source:'cluster', presetKey}, …,
   *  {key:'own', label:null, source:'user'}]` — `own` only while the user's
   *  saved values are complete and readable (the client words it; a label
   *  here would be an English sentence on the wire). Key + label only. */
  function offeredCredentials(id) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    const out = clusterPresetsFor(row).map((p) => ({ key: CLUSTER_PREFIX + p.key, label: p.label || null, source: 'cluster', presetKey: p.key }));
    if (bindsPer(row)) return out;       // r4: presets only — `custom` lives on the account, `own` is retired
    const { values: own, undecryptable } = userValues(row);
    // `own` is ALWAYS offered (2.369.147 r3, owner: "为啥没有自定义选项"): available when the user's
    // values are complete, else listed with what is missing — the wizard draws it and sends
    // the user to the Integrations card; the engine refuses an unavailable key by name.
    const missing = (undecryptable.length || loadError) ? row.fields.filter((f) => f.required).map((f) => f.key) : R.missingFields(row, own);
    out.push({ key: OWN_KEY, label: null, source: 'user', presetKey: null, available: !missing.length, missing });
    return out;
  }
  /** THE PRESETS an account-bound row offers the account dialog RIGHT NOW —
   *  `[{key, label}]`, the wire shape (never a value). The same ONE reader
   *  the storage dialog's `drivePresets()` is for Google. */
  function presetsFor(id) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    return clusterPresetsFor(row).map((p) => ({ key: String(p.key), label: String(p.label || p.key), ...presetFactsOf(row, p.values) }));
  }
  /** lane pod-oauth-callback: the preset values its row DECLARES readable (`clusterEnv.facts` — Lark's brand) as
   *  `{facts}`; each a short word, never a field's value (checkRow: facts ⊆ extras); nothing named ⇒ nothing added. */
  function presetFactsOf(row, values) {
    // lane oauth-setup-instructions: a delegating row names its own (`delegate.facts` — Gmail's clientType)
    const names = row.clusterEnv && Array.isArray(row.clusterEnv.facts) ? row.clusterEnv.facts : row.delegate && Array.isArray(row.delegate.facts) ? row.delegate.facts : [];
    const facts = {};
    for (const k of names) { const v = values && values[k]; if (typeof v === 'string' && /^[A-Za-z0-9._-]{1,40}$/.test(v.trim())) facts[k] = v.trim(); }
    return Object.keys(facts).length ? { facts } : {};
  }
  /** THE ONE READER of a pre-r4 card's own values (r4 §2.6): the engine's
   *  one-shot copy of a legacy `own` account's client onto the account
   *  record. `{ok:true, values}` (plaintext — handed to the engine only,
   *  never a route, never a log) or `{ok:false, code, why, missing?}` BY NAME:
   *  `integration-key-missing` (the key file is gone — never minted here:
   *  a fresh key cannot open old ciphertext and would only hide that),
   *  `values-undecryptable`, `own-missing`, `store-unreadable`. */
  function legacyOwnValues(id) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    const r = rec(row.id);
    if (loadError) return { ok: false, code: 'store-unreadable', why: loadError.message };
    const stored = (r && r.values) || {};
    if (!Object.keys(stored).length) return { ok: false, code: 'own-missing', why: `no keys of your own were saved for ${row.label}`, missing: row.fields.filter((f) => f.required).map((f) => f.key) };
    if (row.fields.some((f) => f.secret && stored[f.key]) && !box.hasKey()) return { ok: false, code: 'integration-key-missing', why: `${KEY_FILE} is missing — the saved ${row.label} secret cannot be decrypted (restore the key file this instance had when it was entered)` };
    const values = {}; const undecryptable = [];
    for (const [k, v] of Object.entries(stored)) {
      const p = decField(row, k, v);
      if (p === undefined) undecryptable.push(k); else if (p !== '') values[k] = p;
    }
    if (undecryptable.length) return { ok: false, code: 'values-undecryptable', why: undecryptableWhy(undecryptable), fields: undecryptable };
    const missing = R.missingFields(row, values);
    if (missing.length) return { ok: false, code: 'own-missing', why: `the saved ${row.label} values lack ${missing.join(', ')}`, missing };
    return { ok: true, values };
  }
  /** Every card verb asks this first: an account-bound row is not a card — nor is a per-machine row (lane remoteapp-r1b). */
  function assertCard(row) {
    if (bindsMachine(row)) throw new IntegrationError('binds-per-machine', `${row.label} is kept per paired machine, on that machine's own settings card — it is not an Integrations card`, { status: 404, detail: { id: row.id } });
    if (bindsPer(row)) throw new IntegrationError('binds-per-account', `${row.label}'s OAuth client is chosen per account where the account is added (Communication panel → Connect an account) — it is not an Integrations card`, { status: 404, detail: { id: row.id } });
  }

  function resolveIntegration(id, { credentialKey = null } = {}) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    if (bindsMachine(row)) assertCard(row); // lane remoteapp-r1b: resolved per machine only (resolveMachine)
    const r = rec(row.id);
    const key = credentialKey == null || credentialKey === '' ? null : String(credentialKey);
    if (key) return resolveByKey(row, r, key);
    const { values: own, undecryptable } = userValues(row);
    const cluster = clusterDefaultFor(row);
    noteUndecryptable(row, undecryptable);
    // A VALUE THE USER SET OUTRANKS THE CLUSTER EVEN WHEN IT CANNOT BE OPENED
    // (r3): while any stored field is undecryptable the cluster rung is never
    // consulted — feeding the decrypted remainder (`{}`) to the precedence
    // rule handed the row to the cluster with no signal anywhere.
    const res = undecryptable.length
      ? { source: 'none', values: {}, clusterKey: null, label: null, why: undecryptableWhy(undecryptable), whyCode: undecryptableCode(), whyParams: { fields: undecryptable.slice() } }
      : R.resolvePrecedence(own, cluster.def, { clusterWhy: cluster.why, clusterWhyCode: cluster.whyCode, clusterWhyParams: cluster.whyParams });
    let why = res.why, whyCode = res.whyCode || null, whyParams = res.whyParams || null;
    // An unreadable store means the user's OWN values are UNKNOWN, not absent:
    // the cluster may still serve the row, but `none` must say the real reason.
    if (res.source === 'none' && loadError) { why = loadError.message; whyCode = 'store-unreadable'; whyParams = null; }
    // A re-bound single default names the re-bind (it is the only time a
    // `cluster` answer carries a `why`) so the card and the journal can say it.
    if (res.source === 'cluster' && cluster.rebound) { why = `the cluster default this row used (${cluster.rebound.from}) was re-keyed to ${cluster.rebound.to} — the only default this instance offers`; whyCode = 'rebound'; whyParams = { from: cluster.rebound.from, to: cluster.rebound.to }; }
    const missing = R.missingFields(row, res.values);
    return {
      id: row.id, label: row.label,
      source: res.source, values: res.values,
      credentialKey: keyOf(res.source, res.clusterKey),                   // the key a NEW account would be stamped with (the row's own pick)
      // `why` is the English contract sentence; `whyCode` + `whyParams` are the
      // same fact as STRUCTURE (the client words it, a3 i18n)
      whyCode, whyParams,
      clusterKey: res.source === 'cluster' ? res.clusterKey : null,      // the preset IN EFFECT
      savedClusterKey: (r && r.clusterKey) || null,                       // the selector the user saved
      clusterLabel: res.source === 'cluster' ? res.label : null,
      fromEnv: res.source === 'cluster', missing, why,
      testedAt: (r && r.testedAt) || null, lastOk: r ? r.lastOk : null, lastError: (r && r.lastError) || null,
    };
  }

  // ── the ONE masked view ──────────────────────────────────────────────────
  function publicView(id) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    assertCard(row);
    const r = rec(row.id);
    const res = resolveIntegration(id);
    const { undecryptable } = userValues(row);
    const set = {}, masked = {}, values = {};
    for (const f of row.fields) {
      const v = res.values[f.key];
      set[f.key] = !!(v && String(v).length);
      if (f.secret) masked[f.key] = set[f.key] ? R.maskValue(v) : null;
      else values[f.key] = set[f.key] ? String(v) : '';
    }
    const cluster = clusterDefaultFor(row);
    return {
      id: row.id, label: row.label,
      fields: R.fieldDecls(row),
      setup: row.setup ? { callbackUrl: row.setup.callbackUrl || null, callbackNote: row.setup.callbackNote || null, prerequisites: (row.setup.prerequisites || []).slice(), title: row.setup.title || null, ordered: row.setup.ordered === true } : null,
      choiceWords: row.choiceWords ? { cluster: row.choiceWords.cluster, own: row.choiceWords.own } : null,
      // lane dropline-connect-door: the OAuth tier's card block (declared routes + word keys; the card reads `status` itself)
      connect: row.connect ? { ...row.connect, words: { ...row.connect.words }, whys: { ...row.connect.whys } } : null,
      source: res.source, why: res.why, whyCode: res.whyCode || null, whyParams: res.whyParams || null, clusterKey: res.clusterKey, savedClusterKey: res.savedClusterKey, clusterLabel: res.clusterLabel,
      clusterAvailable: !!cluster.def, clusterWhy: cluster.def ? null : cluster.why, clusterWhyCode: cluster.def ? null : (cluster.whyCode || null), clusterWhyParams: cluster.def ? null : (cluster.whyParams || null),
      clusterOptions: cluster.options,           // key + label ONLY
      delegate: row.delegate ? { multi: !!row.delegate.multi, prefer: row.delegate.prefer || null } : null,
      fromEnv: res.fromEnv, set, masked, values, missing: res.missing,
      // A fact about the RECORD, not about decryptability: a row holding
      // ciphertext the key cannot open still holds values ("Clear my keys" must
      // be reachable — it is the only way to discard an orphaned ciphertext).
      hasOwnValues: Object.keys((r && r.values) || {}).length > 0,
      testedAt: res.testedAt, lastOk: res.lastOk, lastError: res.lastError,
      testKind: row.test.kind, testDescribe: row.test.describe || null, testCaveat: row.test.caveat || null,
      testWaits: testWaitsOf(row, res.values),   // B-3b8e (4b): non-null ⇒ no Test button yet; the card says when (the resolved values, as test() asks)
      testButton: R.TEST_BUTTON_LABEL[row.test.kind],
      consumers: row.consumers.slice(), usedBy: row.usedBy || null, wiredIn: row.wiredIn || null, docs: row.docs || null,
      // the store-level failures outrank; else THIS row's own typed one (the card says the remedy)
      storeError: storeErrorView() || (undecryptable.length ? { code: 'values-undecryptable', message: UNDECRYPTABLE_REMEDY, fields: undecryptable.slice() } : null),
    };
  }
  function list() {
    return { integrations: R.ROWS.filter((r) => !bindsPer(r) && !bindsMachine(r)).map((r) => publicView(r.id)), storeError: storeErrorView() };
  }

  // ── change notification (the cache-invalidation law: ONE entry point) ────
  function changed(id, why) {
    const view = publicView(id);
    try { broadcast({ type: 'integrations-updated', id, why, integration: view }); } catch (e) { log.warn('[integrations] broadcast failed:', e && e.message); }
    for (const fn of listeners) { try { fn(id, why); } catch (e) { log.warn('[integrations] listener failed:', e && e.message); } }
    return view;
  }
  const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

  /** THE PRESETS MOVED (lane cluster-presets): the cluster's offers changed
   *  under every row at once — a rotated Lark app, a withdrawn Google client.
   *  Nothing is stored (a preset's values are never copied), so re-deriving IS
   *  re-reading: every CARD row's recomputed view is broadcast (the 2.309.0
   *  rule — the entry point pushes the result), and the listeners run ONCE
   *  (`id` null — the channels engine re-asks every live adapter's
   *  `auth.state()` and re-pushes its digest, whose account dialogs read
   *  `presetsFor`). Returns the card ids it broadcast. */
  function presetsChanged(why = 'presets') {
    const ids = [];
    for (const row of R.ROWS) {
      if (bindsPer(row) || bindsMachine(row)) continue; // not a card: its presets reach the dialogs through the listeners (a per-machine row has none)
      try { broadcast({ type: 'integrations-updated', id: row.id, why, integration: publicView(row.id) }); ids.push(row.id); }
      catch (e) { log.warn(`[integrations] presets re-derive of ${row.id} failed:`, e && e.message); }
    }
    for (const fn of listeners) { try { fn(null, why); } catch (e) { log.warn('[integrations] listener failed:', e && e.message); } }
    return ids;
  }
  /** THE VAULT LOCKED OR OPENED (lane vault-e2e-password-fix-r2): every value this store seals became readable — or closed —
   *  at once; the same ONE re-derive as a presets move (every card's view re-broadcast, the listeners once: the channels
   *  engine re-asks every account's auth and re-pushes its digest — a locked account reads 「保险库已锁定」 by name). */
  const vaultChanged = () => presetsChanged('vault');
  /** THE FLEET'S SIGN-IN RELAY PAGE — ONE road (lane oauth-relay-one-source, 2026-10-23 — the owner: «你为啥搞了两套分发
   *  auth client 的方案»): the presets directory's fleet.json `relayUrl` (the release's override/ over the cluster's,
   *  hot-reloaded with the client rows — a Secret patch reaches every running pod within a minute); for ONE release the
   *  .344 chart's env VIBESPACE_OAUTH_RELAY_URL when the presets name none (said once at boot); else ''. A preset row's
   *  own `relayUrl` still outranks it (consent-road relayPick). The channels engine's `fleetRelayUrl()` asks this. */
  const relayEnv = String((env && env.VIBESPACE_OAUTH_RELAY_URL) || '').trim();
  if (relayEnv) log.warn('[integrations] VIBESPACE_OAUTH_RELAY_URL is read for the last time: move it to the presets\' fleet.json (the chart does)');
  function fleetRelayUrl() {
    let f = null;
    try { f = presets && typeof presets.fleet === 'function' ? presets.fleet() : null; } catch { f = null; }
    return f && typeof f.relayUrl === 'string' ? f.relayUrl : relayEnv;
  }
  /** Value-free counts of the integration presets IN EFFECT, by where they
   *  came from: the directory's layers (from the reader's own status) or the
   *  env — `[{kind: rowId, source, n}]` for the summary (P3). */
  function presetItems() {
    const src = clusterJsonEntries();
    const fileItems = src.rung === 'file' ? presets.status().items.filter((i) => i.kind !== 'gdrive') : [];
    const out = [];
    for (const row of R.ROWS) {
      if (row.delegate || !row.clusterEnv) continue;
      const mine = fileItems.filter((i) => i.kind === row.id || legacyIdsOf(row).includes(i.kind));
      if (mine.length) { out.push(...mine); continue; }
      const n = clusterPresetsFor(row).length;   // the env JSON, or the single-field form as one preset
      if (n) out.push({ kind: row.id, source: 'env', n });
    }
    return out;
  }

  // ── writes ───────────────────────────────────────────────────────────────
  /** Omitted = untouched · '' = cleared · else trimmed + validated FIRST. */
  function setIntegration(id, patch) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    assertCard(row);
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new IntegrationError('bad-request', 'values must be an object');
    assertWritable();
    const v = R.validateValues(row, patch);
    if (!v.ok) {
      const named = Object.entries(v.errors).map(([k, why]) => `${k}: ${why}`).join('; ');
      throw new IntegrationError('invalid-values', `invalid value — ${named}`, { detail: v.errors });
    }
    const r = rec(row.id, { create: true });
    let touched = 0;
    for (const [k, val] of Object.entries(v.values)) {
      if (val === '') { if (r.values[k] !== undefined) { delete r.values[k]; touched++; } continue; }
      r.values[k] = encField(row, k, val);
      touched++;
    }
    if (!touched) return publicView(id);
    r.updatedAt = now();
    save();
    return changed(id, 'set');
  }

  /** The delegating row's dropdown / a multi-default row's picker: store the
   *  SELECTOR only, and drop the user's own values — a preset and "my own" are
   *  the same choice made two ways. */
  function setClusterKey(id, key) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    assertCard(row);
    assertWritable();
    const cluster = clusterDefaultFor(row);
    const k = key == null ? null : String(key);
    if (k && !cluster.options.some((o) => o.key === k)) {
      throw new IntegrationError('no-such-preset', `the cluster provides no preset named '${k}' (available: ${cluster.options.map((o) => o.key).join(', ') || 'none'})`);
    }
    const r = rec(row.id, { create: true });
    r.clusterKey = k;
    // Picking a PRESET drops the user's own values (one pair, chosen two ways
    // is still one pair); picking "my own" (null) keeps them.
    if (k) r.values = {};
    r.updatedAt = now();
    save();
    return changed(id, 'cluster-key');
  }

  /** "Use the cluster default" — a NAMED refusal when there is none. */
  function useClusterDefault(id) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    assertCard(row);
    assertWritable();
    const r = rec(row.id, { create: true });
    // "Would the cluster serve this row?" — asked of the env, never of the record's values.
    const cluster = clusterDefaultFor(row);
    if (!cluster.def) throw new IntegrationError('no-cluster-default', `cannot use the cluster default for ${row.label}: ${cluster.why}`, { status: 409, detail: { why: cluster.why } });
    r.values = {};
    r.clusterKey = cluster.def.key;
    r.updatedAt = now();
    save();
    return changed(id, 'use-cluster');
  }

  /** "Drop my keys" — ALWAYS allowed; lands on cluster or none. */
  function clearUserValues(id) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    assertCard(row);
    assertWritable();                 // "nothing to clear" is a claim about the FILE, unanswerable while it cannot be read
    const r = rec(row.id);
    if (!r || !Object.keys(r.values || {}).length) return publicView(id);
    r.values = {};
    r.updatedAt = now();
    save();
    return changed(id, 'clear');
  }

  /** A RENAMED ROW'S RECORD (lane llm-plugin-rename, migration 2026-10-llm-rename — through this LIVE store: it holds
   *  integrations.json in memory and saves it whole). `plainOf(fromId, keys)` = the PLAINTEXT of values the old row
   *  declared NON-secret (a ciphertext-shaped one is never handed out); `renameRecord(fromId, toId, {drop})` moves the
   *  record whole — its values (a ciphertext stays as it is: the key file is the store's, not the row's), the
   *  cluster|own choice (`clusterKey`), the Test state — and removes `drop` (values the new row has no field for) from
   *  the record that survives. A record already under the new id WINS (a half-migrated store): the old one is removed,
   *  never merged. No broadcast (a boot step: nothing is drawn yet). → {moved, dropped}. */
  function plainOf(fromId, keys = []) {
    const r = rec(String(fromId));
    const out = {};
    for (const k of keys) { const v = r && r.values ? r.values[k] : undefined; if (typeof v === 'string' && v.trim() && !BOX_CIPHERTEXT_RE.test(v)) out[k] = v.trim(); }
    return out;
  }
  function renameRecord(fromId, toId, { drop = [] } = {}) {
    if (!R.rowById(toId)) throw new IntegrationError('unknown-integration', `unknown integration '${toId}'`, { status: 404 });
    assertWritable();
    const s = load();
    const old = s.integrations[fromId];
    const had = !!s.integrations[toId];
    if (!old && !had) return { moved: false, dropped: false };
    if (old && !had) s.integrations[toId] = old;
    if (old) delete s.integrations[fromId];
    const r = s.integrations[toId];
    for (const k of drop) if (r && r.values && k in r.values) delete r.values[k];
    save();
    return { moved: !!old && !had, dropped: !!old && had };
  }


  // ── PER-MACHINE RECORDS (lane remoteapp-r1b, design q-024 r1 §1.3): `<id>/<hostId>`, sealed like any card's values ──
  function machineRow(id, hostId) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    if (!bindsMachine(row)) throw new IntegrationError('not-per-machine', `${row.label} is not kept per machine`, { status: 400, detail: { id: row.id } });
    if (typeof hostId !== 'string' || hostId === 'local' || !MACHINE_ID_RE.test(hostId)) throw new IntegrationError('bad-request', `${row.label} is kept per PAIRED machine — name it by its host id`, { status: 400 });
    return { row, key: `${row.id}/${hostId}` };
  }
  /** The CONSUMER'S call (never a route's): the machine's values, decrypted — `{ id, hostId, values, missing, undecryptable, why }`. */
  function resolveMachine(id, hostId) {
    const { row, key } = machineRow(id, hostId);
    const r = rec(key);
    const values = {}, undecryptable = [];
    for (const [k, v] of Object.entries((r && r.values) || {})) {
      const plain = decField(row, k, v);
      if (plain === undefined) undecryptable.push(k);
      else if (plain !== '') values[k] = plain;
    }
    const why = loadError ? loadError.message : undecryptable.length ? undecryptableWhy(undecryptable) : null;
    return { id: row.id, hostId, values, missing: R.missingFields(row, values), undecryptable, why };
  }
  /** THE masked view of a machine's record: non-secret values, which fields are SET, what is missing — a secret's bytes
   *  and its tail never (`masked` is not part of this view: a short secret's last characters are most of it). */
  function machineView(id, hostId) {
    const { row, key } = machineRow(id, hostId);
    const res = resolveMachine(id, hostId);
    const r = rec(key);
    const set = {}, values = {};
    for (const f of row.fields) {
      const v = res.values[f.key];
      set[f.key] = !!(v && String(v).length);
      if (!f.secret) values[f.key] = set[f.key] ? String(v) : '';
    }
    return {
      id: row.id, hostId, label: row.label, fields: R.fieldDecls(row), set, values, missing: res.missing,
      hasValues: Object.keys((r && r.values) || {}).length > 0, updatedAt: (r && r.updatedAt) || null,
      storeError: storeErrorView() || (res.undecryptable.length ? { code: 'values-undecryptable', message: UNDECRYPTABLE_REMEDY, fields: res.undecryptable.slice() } : null),
    };
  }
  function changedMachine(id, hostId, why) {
    const view = machineView(id, hostId);
    try { broadcast({ type: 'integration-machine-updated', id, hostId, why, view }); } catch (e) { log.warn('[integrations] broadcast failed:', e && e.message); }
    for (const fn of listeners) { try { fn(`${id}/${hostId}`, why); } catch (e) { log.warn('[integrations] listener failed:', e && e.message); } }
    return view;
  }
  /** Omitted = untouched · '' = cleared · else trimmed + validated FIRST (the row's validators), secret fields sealed. */
  function setMachineValues(id, hostId, patch) {
    const { row, key } = machineRow(id, hostId);
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new IntegrationError('bad-request', 'values must be an object');
    assertWritable();
    const v = R.validateValues(row, patch);
    if (!v.ok) {
      const named = Object.entries(v.errors).map(([k, why]) => `${k}: ${why}`).join('; ');
      throw new IntegrationError('invalid-values', `invalid value — ${named}`, { detail: v.errors });
    }
    const r = rec(key, { create: true });
    let touched = 0;
    for (const [k, val] of Object.entries(v.values)) {
      if (val === '') { if (r.values[k] !== undefined) { delete r.values[k]; touched++; } continue; }
      r.values[k] = encField(row, k, val);
      touched++;
    }
    if (!touched) return machineView(id, hostId);
    r.updatedAt = now();
    save();
    return changedMachine(id, hostId, 'set');
  }
  /** Forget the machine's record whole (ALWAYS allowed). */
  function clearMachineValues(id, hostId) {
    const { key } = machineRow(id, hostId);
    assertWritable();
    const s = load();
    if (!s.integrations[key]) return machineView(id, hostId);
    delete s.integrations[key];
    save();
    return changedMachine(id, hostId, 'clear');
  }

  // ── lane vault-contents-window: THE VAULT WINDOW's rows of this store — every SECRET field a record holds (a card's own
  // values and each paired machine's `<id>/<hostId>` record), masked (the ciphertext rides only to the length class);
  // `vaultReveal` = ONE value through the same box — never handed to anything but the Vault window's reveal door ──
  // int317: a desktop sign-in lists ONE row per machine (the password) worded by its kind — the user name is neither a row nor
  // ever revealed here; `machineName(hostId)` words a per-machine row's machine (the wiring's hosts; the id without it)
  const UNLISTED = { 'desktop-signin': ['username'] };
  const KIND_DETAIL = { 'desktop-signin': (vals) => (vals && vals.auth === 'ard' ? 'Screen Sharing: name + password' : 'VNC password') };
  function vaultRows({ machineName = (h) => h } = {}) {
    const s = load(), out = [];
    for (const [key, r] of Object.entries((s && s.integrations) || {})) {
      const [id, hostId] = key.split('/');
      const row = R.rowById(id);
      if (!row || !r || !r.values) continue;
      const several = row.fields.filter((f) => f.secret).length > 1;   // the field's label only where a row seals more than one (an English key — the page words it)
      const machine = hostId ? (() => { try { return String(machineName(hostId) || hostId); } catch { return hostId; } })() : '';
      for (const f of row.fields) {
        const v = r.values[f.key];
        if (!f.secret || typeof v !== 'string' || !v || (UNLISTED[id] || []).includes(f.key)) continue;
        const detail = KIND_DETAIL[id] ? KIND_DETAIL[id](r.values) : several ? (f.label || f.key) : '';
        out.push({ entry: key, field: f.key, label: row.label + (hostId ? ` · ${machine}` : ''), detail, createdAt: r.updatedAt || null, cipher: v });
      }
    }
    return out;
  }
  function vaultReveal(key, fieldKey) {
    const s = load(), r = s && s.integrations && Object.prototype.hasOwnProperty.call(s.integrations, key) ? s.integrations[key] : null;
    const row = R.rowById(String(key).split('/')[0]);
    const f = row && row.fields.find((x) => x.key === fieldKey);
    if (!r || !r.values || !f || !f.secret || typeof r.values[fieldKey] !== 'string' || !r.values[fieldKey] || (UNLISTED[String(key).split('/')[0]] || []).includes(fieldKey)) return null;
    return box.dec(r.values[fieldKey]);
  }

  // ── test: human-triggered, bounded, one in flight per id ─────────────────
  function registerTest(id, fn, { waits = null } = {}) {
    if (!R.rowById(id)) throw new Error(`registerTest: unknown integration '${id}'`);
    if (typeof fn !== 'function') throw new Error(`registerTest(${id}): a runner function is required`);
    runners.set(id, fn);
    if (typeof waits === 'function') testWaitsFns.set(id, waits); else testWaitsFns.delete(id);
  }
  /** B-3b8e (4b — the coordinator's ruling: NO DOOR THAT CAN ONLY REFUSE): a Test its consumer says cannot run YET (the Plugin
   *  Git credential's, until a repository on its host is known) is not offered — the card says when it will be. → null | {code, params} */
  function testWaitsOf(row, values) {
    const w = testWaitsFns.get(row.id);
    if (!w) return null;
    try { const x = w({ values: values || {} }); return x && typeof x === 'object' && x.code ? { code: String(x.code), params: x.params && typeof x.params === 'object' ? { ...x.params } : {} } : null; } catch { return null; }
  }
  /** B-3b8e (4b) — what a Test waits for MOVED (the consumer says so: a repository installed / updated / uninstalled): the
   *  row's recomputed view is pushed, so an open Integrations window offers the Test — or says it waits — without a reopen.
   *  Nothing stored moved: no listener runs. → the view pushed | null (no such card, or it never waits) */
  function testWaitsMoved(id) {
    const row = R.rowById(id);
    if (!row || !testWaitsFns.has(id) || bindsPer(row) || bindsMachine(row)) return null;
    const integration = publicView(id);
    try { broadcast({ type: 'integrations-updated', id, why: 'test-waits', integration }); } catch (e) { log.warn('[integrations] broadcast failed:', e && e.message); }
    return integration;
  }
  async function test(id, { credentialKey = null } = {}) {
    const row = R.rowById(id);
    if (!row) throw new IntegrationError('unknown-integration', `unknown integration '${id}'`, { status: 404 });
    assertCard(row);                  // D7: no Test verb on an account-bound row
    const runner = runners.get(id);
    if (!runner) {
      if (row.wiredIn) throw new IntegrationError('not-wired', `${row.label}'s consumer is not wired until ${row.wiredIn} — nothing here can test it yet`, { status: 501, detail: { wiredIn: row.wiredIn } });
      throw new IntegrationError('no-test-runner', `${row.label} declares a test but no consumer registered a runner`, { status: 501 });
    }
    assertWritable();                 // the verdict is RECORDED; a probe whose record cannot land is refused before it runs
    const waits = testWaitsOf(row, resolveIntegration(id, { credentialKey }).values);   // B-3b8e (4b): after the store's own refusals
    if (waits) throw new IntegrationError('test-waits', `${row.label}'s Test cannot run yet (${waits.code}) — the card says when it will`, { status: 409, detail: waits });
    if (inflight.has(id)) return inflight.get(id);
    const p = (async () => {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), TEST_TIMEOUT_MS);
      let verdict;
      try {
        const resolved = resolveIntegration(id, { credentialKey });   // a per-ACCOUNT probe resolves THAT account's key; the card's button the row's pick
        const out = await Promise.race([
          runner({ resolved, row, signal: ac.signal }),
          new Promise((_, rej) => ac.signal.addEventListener('abort', () => rej(new Error(`test timed out after ${TEST_TIMEOUT_MS / 1000}s`)))),
        ]);
        verdict = out && out.ok === true ? { ok: true, error: null, detail: out.detail || null } : { ok: false, error: (out && (out.error || out.why)) || 'test failed', detail: (out && out.detail) || null };
      } catch (e) {
        verdict = { ok: false, error: String((e && e.message) || e), detail: null };
      } finally { clearTimeout(timer); }
      const r = rec(row.id, { create: true });
      r.testedAt = now(); r.lastOk = verdict.ok; r.lastError = verdict.ok ? null : verdict.error;
      save();
      changed(id, 'test');
      return { ...verdict, testedAt: r.testedAt, caveat: row.test.caveat || null, kind: row.test.kind };
    })();
    inflight.set(id, p);
    try { return await p; } finally { inflight.delete(id); }
  }

  return {
    resolveIntegration, offeredCredentials, presetsFor, presetSourceOf, legacyOwnValues, publicView, list,
    setIntegration, setClusterKey, useClusterDefault, clearUserValues, plainOf, renameRecord,
    resolveMachine, machineView, setMachineValues, clearMachineValues, // lane remoteapp-r1b: the per-machine rows' only doors
    vaultRows, vaultReveal, // lane vault-contents-window: the Vault window's masked rows + its one-value reveal
    test, registerTest, testWaitsMoved, hasTestRunner: (id) => runners.has(id),
    onChange, presetsChanged, vaultChanged, presetItems, fleetRelayUrl, file, keyFile: box.keyFile,
    /** a person's look at the list or a row: the key file is asked beside the loop first, for a time only (round 973: what is stored opens under the remembered key, and a file that is
     *  gone would not be said). A store that holds nothing sealed has no word of a key file */
    askKey: async () => { if (!holdsCiphertext({ values: [load()] })) { keyError = null; return; } const no = await box.keyFact(); if (no || no === null) keyError = no; },
    keyLocked: () => box.locked(), // lane desktop-vnc-remember: is the vault locked — its state alone, no file read; never throws
    IntegrationError, TEST_TIMEOUT_MS,
  };
}

module.exports = { create, IntegrationError, TEST_TIMEOUT_MS, FILE, KEY_FILE, OWN_KEY, CLUSTER_PREFIX, envFieldName };
