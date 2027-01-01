/**
 * AccountManager — Anthropic account switching for Claude sessions.
 *
 * Two billing identities exist for the Claude CLI:
 *  - Subscription: the CLI's global OAuth login (~/.claude/.credentials.json).
 *  - API / Console: an org API key. The CLI's own console login MINTS one and
 *    stores it as `primaryApiKey` in ~/.claude.json — but /login is mutually
 *    exclusive (switching wipes the other), so VibeSpace keeps console keys in
 *    its OWN store and injects ANTHROPIC_API_KEY into a session's spawn env
 *    (process-env channel, never argv). Per-session choice, no global switch.
 *
 * Keys are AES-256-GCM encrypted at rest under a server-local key
 * (data/.accounts-key), same pattern as mounts.js. list() never returns
 * secrets — only the key tail (last 8 chars) for identification; that matches
 * how the CLI's own trust list (customApiKeyResponses) fingerprints keys.
 */
const fs = require('fs');
const SR = require('./store-read.js');           // the B-f276 family (lane bl-windows, 主开发 r2947 / r3043): accounts.json under THE STORE READ
const HOLD = require('./store-read-hold.js');    // …on the family's helper (bl-jobs, r3019): the hold, its read again, the torn bytes' copy
const i18nKey = (k) => k;   // the extraction marker (scripts/i18n-extract.mjs): the client words a For-you item with t(key)
// NOTHING STARTS ON AN ACCOUNT THAT IS ON ITS WAY (row B-574d, 主开发 r18304: `_leaving`): its removal waits for the disk, or its folder holds the sign-in of another account, whose own row does, or one that nobody could be asked about (r18361). Said by this name, never «signed out»
const LEAVING = Object.freeze({
  removed: i18nKey('Nothing was started: this account is being removed. Pick another one.'),
  elsewhere: i18nKey('Nothing was started: the sign-in just made on this account belongs to another account, which gets a row of its own. Try again in a moment; if that does not help, sign in again on this one in Manage Agents.'),
  unproven: i18nKey('Nothing was started: the newest sign-in on this account could not be matched to it, and the question whose it is could not be asked. Sign in again on this account in Manage Agents.'),
  pool: i18nKey('Nothing was started: the account this pool would use is being removed, or its newest sign-in is not known to be its own. Try again in a moment, or sign in again on an account of the pool.'),
});
const leavingRefusal = (how) => Object.assign(new Error(LEAVING[how]), { code: 'account_leaving', how });
const pressed = (am, id, what) => !!(am._going && am._going.has(`${what} ${id}`));   // (`going`, below)
const leavingHow = (am, id) => { if (pressed(am, id, 'row')) return 'removed'; const v = am._leaving && am._leaving.get(id); return v ? v.how : null; };
const holdsToken = (am, a) => !!(a && a.oatEnc) && !pressed(am, a.id, 'token');   // its long-lived token, till somebody presses to take it away
const ACCOUNTS_TORN_TEXT = 'The accounts file is damaged — its bytes are kept beside it. Nothing is changed and no conversation starts on another login until it is mended or removed and VibeSpace restarted.';   // r3129 (5): torn bytes never mend by themselves — their own words
const ACCOUNTS_HELD_TEXT = 'The accounts could not be read — none is shown as gone. Nothing is changed and no conversation starts on another login until they read; VibeSpace reads them again by itself.';   // r3046: ONE notice while the list is unread
const { tokenTieOf, signInPrint } = require('./login-tie.js'); // the refresh token's fingerprint, kept in MEMORY only (row B-87fd identity unit 3, r2779) + the one of the piece that tells a sign-in from the next one (row B-8764)
const SET = require('./set-by.js'); // row B-6631: who set a value, and when, beside the value itself
const reloginKnown = require('./relogin-known.js'); // .468: who a row's own sign-in is, as it was proved (one writer, one reader)
const accountIdentity = require('./account-identity.js'); // PURE (row B-87fd unit 2): the ONE identity record + the ONE «same account?» comparison
const START_WAIT_MS = 30e3;   // B-04b2: how long a start waits for the disk to say who pays it (resolveForStart), as long as for its own record
const MOVES_AT_ONCE = 4;   // B-f8f8: the moves of pools' links that are out at once (moveLink)
const LAID_BESIDE = /\.swap-[0-9a-f]+$/;   // the name a link has beside the one it goes over, until its rename (src/account-material.js): nobody's link. While a move is with the disk it stands there for as long as that takes
const LINKS = require('./pool-links-kept.js');   // B-54e3 U1c: the pools' links as this hub knows them, each with its age
const AGE = require('./kept-age.js');
const PICTURE = require('./known-picture.js');
const DISPLAY = require('./account-display-facts.js'); // B-360d (lane chrome-157): the list's sign-in facts, read OFF the loop and kept a folder
// slice 1b (主开发 r11393 (a), lane bl-accounts): THE STORAGE FACT — whether this machine's own Antigravity login and the named
// accounts' homes stand on ONE storage (a conversation moves between two stores only by rename, never a copy: memo unit 7). The
// verdict is a PURE function of the two readings (each the device of the nearest folder that stands — the move's child judges by
// the same climb, data/bin/agy-handover.js devOf); a reading not had is NOT READ, never «other».
const STORAGE_MAX_AGE_MS = 10 * 60 * 1000;   // a kept reading is read again by the first list that finds it older than this
const STORAGE_RETRY_MS = 60 * 1000;          // …and a reading not had, after a minute
const STORAGE_TIMEOUT_MS = 5000;             // each stat's deadline at the file door
/** the two readings → 'same' | 'other' | 'unread' (a reading that is not a device number is not read) */
function storageVerdictOf(named, machine) {
  const ok = (d) => typeof d === 'number' && Number.isFinite(d);
  if (!ok(named) || !ok(machine)) return 'unread';
  return named === machine ? 'same' : 'other';
}
// B-360d, THE DECISION ROAD's bound (主开发 r1221): a DECIDER counts a folder's kept sign-in facts only while the snapshot that read
// or confirmed them (each sign-in file's stamp: size + time) started within this — a sign-in changed under the hub from a terminal is
// seen by a decider within it; a confirmation is asked behind the ask at half of it
const DECIDE_WITHIN_MS = 10000;
// …and a person's act waits for the folders it compares at most this long (a stalled unrelated share never holds a press)
const PERSON_BOUND_MS = 6000;
// THE RELOGIN's BEFORE (row B-87fd identity unit 3): kept in memory from the «sign in again» press until its resolve — a sign-in
// that takes longer reads as a LOST before (the row then asks, unless its own word settles it); the held sign-in's folder
const RELOGIN_BEFORE_TTL_MS = 30 * 60e3;
const RELOGIN_HELD = '.vibespace-relogin-held';
const RELOGIN_LATE = '.vibespace-relogin-late';   // a second sign-in, made while the row asked about the first: out of the row's folder while the answer to the first is carried out (_judgingLate)
const RELOGIN_SAID_MS = 24 * 3600e3;   // how long a row says what was answered, with the press that takes it back
/** the row's own WORD for its address: the typed one, else a name that is an address (the release's knownEmail) — or null */
const reloginSidesOf = (q) => { const side = (x) => ({ address: (x && x.address) || null, org: (x && x.org) || null }); return { at: q.at, ...(q.lost ? { lost: true } : {}), ...(q.typed ? { typed: q.typed } : {}), was: side(q.was), now: side(q.now) }; };   // a question's own words (one asked before 2.369.468 names no side); `typed`: the row's own word, where it says another address than its sign-in had
const reloginWordOf = (a) => { const w = (a && (a.email || (String(a.name || '').includes('@') ? a.name : ''))) || ''; return String(w).trim() || null; };
const RR = require('./run-reads.js'); // B-403e: one ask per file of the mount per synchronous run
const { get: harnessOf, list: listHarnesses } = require('./harnesses'); // S2: per-harness credential mechanics live on the descriptor (creds)
const path = require('path');
const PinRecord = require('./pool-pin-record.js'); // lane lg-group-parents B-526c unit 2: the person's pin records leave with the links' boot sweep
const { presetOf: builtInProviderOf, fitsHarness: providerFitsHarness, accountProviderId, servesHarness: providerServesHarness } = require('./model-providers.js'); // PURE: a built-in record's id (pv-anthropic-…) is never a third-party account (lane lg-providers U2); a pool's fallback provider serves its harness (B-d578)
const os = require('os');
const crypto = require('crypto');
const { capsOf } = require('./backend-caps.js'); // PURE registry: per-backend hot-switch verdict rides list() so the UI never offers a dead toggle
const { loginRank, loginUsable, withOat, oatFileOf, oatFileOurs, usageBearerOk, credsRestOf, oatFileMerge, oatFileCurrent, oatShapeOf, storedShapeOf, oatFileBody, materializeVerdict } = require('./login-expiry.js'); // PURE: which login is the WORST of a pool's members; the materialized long-lived token's verdict
const { identityRowState } = require('./oat-identity-model.js'); // PURE: what the roster says of a row's token identity (lane oat-identity-fix)
const { probeEligibility, probeRecordOf } = require('./auto-cli-model.js'); // PURE: may the quota panel probe PROVE this row; its last failed probe, bounded (lane auto-cli-oat-unprobeable)
const cliCaps = require('./cli-caps.js'); // PURE: oatInFile(version, fixture) — a measured CLI version gates the materialized token
const { ckptSwitchOf, resumeOf, RESUME_VERDICTS } = require('./ckpt-switch.js'); // PURE (row B-437e U1): the checkpoint switch's measured answer for ONE build
const { lawfulKey, reopened, factOf } = require('./secret-box.js'); // THE KEY-FILE LAW (src/key-file.js, lane key-file-law-stores): mint only when ABSENT with no ciphertext (tmp + link(2)); else a named refusal
// why a row's long-lived token is NOT in its folder — the row's door names each (pool-oat-materialize + verify r1)
const OAT_FILE_REFUSALS = Object.freeze(['cli-unmeasured', 'no-scopes', 'write-failed', 'read-failed', 'dir-symlink', 'oat-unreadable', 'key-missing', 'key-unreadable']);
// THE KEY-FILE LAW's two refusals (lane oat-census-closure, pool-oat verify r2 O1): `key-missing` (absent while the store
// holds ciphertext — restore the backup) and `key-unreadable:<code>` (EIO / EACCES / EMFILE / a bad length …) — never a new key
function keyRefusal(reason, file) {
  const [kind, code] = String(reason).split(':');
  const words = code === 'vault_locked'
    ? 'the vault is locked — the stored keys open after the owner unlocks it with the second password on this instance\'s page; the owner has already been told (For you names what is waiting on it) — nothing was written'
    : kind === 'key-missing'
    ? 'the key file is missing but this store holds encrypted secrets — restore it from a backup (no new key was made: it could never decrypt them)'
    : `the key file could not be read (${code || 'error'}) — nothing was written and no new key was made`;
  return Object.assign(new Error(`${file}: ${words}`), { code: String(reason) });
}
const isKeyRefusal = (e) => !!e && /^key-(missing|unreadable(:.*)?)$/.test(String(e.code || ''));
// two shapes say the same plan to a person: the same TYPE and TIER (a sign-in's wider scopes are no change of plan — acceptance r1)
const sameWordOf = (x, y) => !!x && !!y && (x.subscriptionType || null) === (y.subscriptionType || null) && (x.rateLimitTier || null) === (y.rateLimitTier || null);
const planNames = require('./plan-names.js'); // PURE (lane oat-add-door): the guided door's choices
// "no claim" — the shape every non-declaring harness / non-subscription record
// answers with. Never 'ok': an unreadable deadline is ignorance, not health.
const LOGIN_UNKNOWN = () => ({ state: 'unknown', refreshExpiresAt: null, accessExpiresAt: null, msLeft: null });
// THE SLOT-TRANSITION LEDGER (2026-09-07). A symlink has no history, so nothing
// that arrives LATE could ask "which member was this conversation on THEN" —
// and every late consumer (readings, ledger bakes, the repair migration) filled
// that gap with the org the CLI cached at SPAWN, which is the misattribution
// this records away. THIS FILE IS THE SINGLE WRITER: `ensureSessionPoolLink`
// and `setPoolTarget` are the only two functions that move a credential link
// (spawn, engine, manual route, signed-out self-heal, account removal all go
// through them), so no caller can create a hole by forgetting to record one.
const { SlotTransitions } = require('./slot-transitions.js');
const { isLedgerHeld } = require('./slot-transitions.js');   // B-f276 slot-ledger-gap: the held ledger's one answer
// THE PROVIDER OF A POOL MEMBER (q-053 P0b, lane pool-provider-aware): every account answers ONE provider — the record
// the provider store answers for it (the lookup that store registers: setProviderLookup(account → record)), else
// its harness's FIRST-PARTY subscription, read off the harness's own creds row (`loginLabel` — "Claude subscription",
// "ChatGPT subscription"; the CLI's own login, every pool member today). A LABEL on the member, never a member:
// readings and rejections stay the credential SLOT's. `models` is absent on it: a member of the conversation's OWN
// provider serves its model by construction (account-pool-auto, THE PROVIDER rule 1).
// SEAM (P0a, lane provider-record, cbbbe0e6): the lookup = `(acct) => providers.forAccount(acct)` (src/server/provider-store.js
// — accountProviderId + the rows filled from the harness's catalog); its presets then answer every account and this
// fallback only covers a harness with no preset.
const CROSS_PROVIDER_VALUES = Object.freeze(['never', 'allow']); // a pool's crossProvider (absent = 'never', the owner's default)
/** a pool's members as a caller hands them in (B-6f71, r17233): null is the ONE word for «all of them»; an empty list, or what is no list, is refused by
 *  name, never kept as «all» */
const refuseNoMembers = (members) => { if (members !== undefined && members !== null && !(Array.isArray(members) && members.length)) throw new Error('members must be a list of at least one account id, or null for all of them'); };
/** WHO A POOL'S LIST NAMES (row B-6631, the owner 2026-12-30: a new pool begins empty) → null: no list, every account of its program, those to come too · the ids, `[]` where nobody is in it yet.
 *  THE ONE READER of a pool's `members` (asked through the store's `_listedOf`, which leaves out an account that is gone): on the record «nobody» stands as a name that is no account's, never as an empty list. An empty list has read as «all» in every release, and may stand in a file from then: a hub that reads one, or one that
 *  is taken back to an older release, would let every subscription pay. */
const NOBODY = 'nobody', listedOf = (a) => (a && Array.isArray(a.members) && a.members.length ? a.members.filter((m) => m !== NOBODY) : null);
const EMPTY_POOL = i18nKey('Nobody is in the pool “{pool}” yet, so nothing can run on it. Put an account into it in Manage agents.');
const emptyPool = (a) => { const pool = publicNameOf(a); return Object.assign(new Error(EMPTY_POOL.replace('{pool}', () => pool)), { code: 'pool_empty', i18n: { key: EMPTY_POOL, params: { pool } } }); };
// row B-6631: a third party's key as a program's default
const isThirdParty = (id) => /^pv-[a-z0-9][a-z0-9-]{0,63}$/.test(String(id || '')) && !builtInProviderOf(String(id)), harnessExists = (be) => { try { return !!harnessOf(be); } catch { return false; } };
const NOT_ITS_KEY = i18nKey('“{key}” cannot be used by {program}, so new conversations of {program} cannot start on it. Nothing was changed.'), NO_KEY = i18nKey('That key is not in the list any more. Nothing was changed.');
const byUseRefusal = (key, program, gone) => { const k = gone ? NO_KEY : NOT_ITS_KEY, params = gone ? {} : { key, program }; return Object.assign(new Error(k.replace(/\{(\w+)\}/g, (m, w) => params[w])), { code: gone ? 'provider-unknown' : 'default_unfit', i18n: { key: k, params } }); };
// B-87fd item (1), THE OWNER's SETTING (主开发 r5465 / r5472, «甲，但是这个行为应该是可以调整的»): a pool's billedLastResort — 'allow' (absent: the
// built behaviour, a member that bills is the last resort) or 'never' (the pool never lands on a member that bills by itself; it waits)
const BILLED_LAST_RESORT_VALUES = Object.freeze(['allow', 'never']);
// B-4373 step 2 (主开发 r13915, the owner's decision of 2026-11-30): a MEMBER-BOUND pool's boundMove — 'ask' (absent: a card asks each time
// a conversation meets its wall) or 'allow' (the pool moves it by itself, each move counted in the hourly limit); the twin of crossProvider
const BOUND_MOVE_VALUES = Object.freeze(['ask', 'allow']);
const FALLBACK_PROVIDERS_MAX = 8; // a pool's fallbackProviders (B-d578, the fallback member): at most 8 third-party providers
// The long-lived-token lifetime has ONE definition (2026-09-07 r2): the panel
// and the readings repair must date an oat's death exactly the way the spawn
// resolver does, and they read it from src/login-state.js (no AccountManager
// to construct at migration time). Same number, one place.
const { OAT_TTL_MS: OAT_TTL_MS_SHARED } = require('./login-state.js');

// THE LOCAL FACET (lane cli-self-measure): the hub's own check of the CLI it spawns, as the words read it — elapsed minutes and
// «late» computed HERE (the store owns the clock), so every sentence is a pure function of the answer
function localFacetOf(caps, now = Date.now()) {
  const l = caps && caps.local;
  if (!l || typeof l.state !== 'string') return {};
  const startedAt = Number(l.startedAt) || null;
  return { local: { state: l.state, ...(startedAt ? { elapsedMin: Math.max(0, Math.floor((now - startedAt) / 60e3)) } : {}), ...(l.state === 'checking' && Number(l.lateAt) && now >= Number(l.lateAt) ? { late: true } : {}), typicalMin: Math.max(1, Math.round((Number(l.typicalMs) || 300e3) / 60e3)), ...(Number(l.killAt) && startedAt ? { boundMin: Math.round((Number(l.killAt) - startedAt) / 60e3) } : {}), ...(l.reason && l.reason.code ? { reason: String(l.reason.code), observation: String(l.reason.observation || ''), ...(l.reason.version ? { reasonVersion: String(l.reason.version).slice(0, 20) } : {}), ...(l.reason.machine ? { reasonMachine: String(l.reason.machine) } : {}) } : {}) } };
}

// (B-ba7d) the name an account is SHOWN by, and a stored name's mask — ONE function each (src/key-names.js; usage-history asks it too)
const { publicNameOf, maskDefaultKeyName } = require('./key-names.js');

// B-574d unit 1 (a) cure (主开发 r3763, the should): THE SAVES OF ONE REQUEST — the /api/accounts door runs each write request inside a
// context, and every save made in its async chain counts there: the reply waits only for ITS act's saves (a pool tick or a reading's
// save in the same window is no reason to hold it, nor to answer «not on disk» for an act that saved nothing)
const SAVES = new (require('async_hooks').AsyncLocalStorage)();
/** run `fn` with `ctx` ({ saves: 0 }) as the saves' context — the count of the saves made in fn's async chain lands in ctx.saves */
function countingSaves(ctx, fn) { return SAVES.run(ctx, fn); }
/** a sign-in's save that is not in the file, by name. r14791 (A): the message (any reader may print it) holds the writer's closed words; a person's door reads `forPerson`, the same sentence with the writer's
 *  message (bounded) where the writer gave one */
const notInFile = (why, miss) => {
  const missWords = (w) => `accounts.json could not be written (${w || 'the write failed'}) — ${why} was not saved`;
  return Object.assign(new Error(missWords(miss.why)), { code: 'not-durable', status: 503, signInSave: true, ...(miss.forPerson ? { forPerson: missWords(miss.forPerson) } : {}) });
};
/** the writer's word on a save that a door waited for (whyNotDurable), as the thread's own wait says it */
const missOf = (w) => ({ why: !w ? 'the store writer did not answer' : w.why === 'failed' ? `the write failed (${w.code || 'an error'})` : w.why === 'held' ? `the list is held (${w.code})` : 'the storage had not written it in time', ...(w && w.forPerson ? { forPerson: w.forPerson } : {}) });
/** an account's row in a list (memory's, or the one the file's bytes are made of) */
const rowIn = (list, id) => list.accounts.find((x) => x.id === id) || null;
/** 主开发 r3977 (2): an act with no undo that FINISHED while its save did not land: `landingOwed`, never «not saved» (it stays in memory and the writer writes it again). r14809 (4) / r14810: the second wrap
 *  carries the field on, built as the first wraps it */
const doneHere = (why, e) => {
  const finishWords = (m) => `${why[0].toUpperCase()}${why.slice(1)} was done here, but accounts.json could not be written (${String(m || '').replace(/^accounts\.json could not be written \((.*?)\).*$/, '$1') || 'the write failed'}) — VibeSpace keeps it in memory and writes it again`;
  return Object.assign(new Error(finishWords(e.message)), { code: 'not-durable', status: 503, landingOwed: true, ...(e.forPerson ? { forPerson: finishWords(e.forPerson) } : {}) });
};
/** B-54e3 U1c: an answer of the links' keeper that names no member. Reading one off it throws: neither «nobody» nor «not known» can pass for a name */
const noMember = (o) => Object.freeze(Object.defineProperty(o, 'member', { get() { throw new Error(`this answer names no member (${o.nobody || o.unknown})`); } }));
const notThere = () => Object.assign(new Error('not there'), { code: 'ENOENT' });   // a kept link that is not there, as the disk says it
/** a member that may not carry a pool's link: the words for who asked, the code for the journal (a message may name a person) */
const refused = (code, text) => Object.assign(new Error(text), { code });
/** THE MACHINE'S OWN SIGN-IN, as its two files under the person's home say it (row B-e5ba: one reading for the read on the thread and the one beside it).
 *  `json(path)` reads one and throws as a read does. `keyOf` → the console key's tail and its organisation; null for a torn or unreadable file, which is no sight of a key */
const homeFiles = () => [path.join(os.homedir(), '.claude', '.credentials.json'), path.join(os.homedir(), '.claude.json')];
const homeJson = (p) => JSON.parse(fs.readFileSync(p, 'utf-8'));
const signInOf = (json) => {
  const [creds, own] = homeFiles(); let loggedIn = false, who = null;
  try { loggedIn = !!json(creds)?.claudeAiOauth?.accessToken; } catch { }
  if (loggedIn) { try { who = json(own)?.oauthAccount || null; } catch { } }
  return { loggedIn, email: who?.emailAddress || null, org: who?.organizationName || null };
};
const keyOf = (json) => {
  try { const own = json(homeFiles()[1]), k = own?.primaryApiKey, is = typeof k === 'string' && /^sk-ant-/.test(k); return { tail: is ? k.slice(-8) : null, org: is ? own.oauthAccount?.organizationName || null : null }; }
  catch (e) { return e && e.code === 'ENOENT' ? { tail: null, org: null } : null; }
};
const DEFAULT_FIRST = new Error('the pool\'s default is set first'), SIGN_IN_WORDS = new Set(['signed-out', 'not-a-subscription']), SLOW_WORDS = new Set(['timeout', 'ETIMEDOUT', 'ENOTREAD', 'path-hung', 'path-trying', 'no-worker', 'no-idle-worker']);   // B-04b2: what ends a start's step that must set the default first (_defaultFor); a member that went away meanwhile; a sign-in that did not come in its own bound
/** …and whom that step's answer runs on, where no link of its own says it: {poolId, member} */
const whoStarts = (v) => ({ poolId: v.pool ? v.pool.id : v.onMember || v.pinnedMember ? v.id : null, member: v.pinnedMember || v.onMember || v.id });
/** B-b189: a link reader's «nobody», with its reason for a caller that asks why (see poolCurrentFor's `told`) */
const nobodyFor = (told, why, e = null, own = false) => { if (told) { told.why = why; told.code = (e && (e.code || e.name)) || null; told.own = own; } return null; };
class AccountManager {
  constructor({ dataDir, onChange, onSessionLinks, platform = process.platform, oatFixture = null, mintFixture = null, ckptFixture = null, safeFs = null, displayMaxAgeMs = 60000, storeWriter = null, linkClocks = null }) {
    this.dataDir = dataDir;
    this._storeWriter = storeWriter;   // B-574d unit 1: the store writer accounts.json is written through (a suite hands its own; else the hub's one)
    this._file = path.join(dataDir, 'accounts.json');
    this._keyFile = path.join(dataDir, '.accounts-key'); this._keyGone = null;   // what the last look said of that file (_lookAtKey)
    this._platform = platform;
    // Per-SUBSCRIPTION credential dirs. A subscription account is a real dir
    // holding ONLY that account's .credentials.json; the CLI reads it via
    // CLAUDE_SECURESTORAGE_CONFIG_DIR (relocates the SECRET store only —
    // projects/sessions/settings stay in ~/.claude, so transcripts + discovery
    // stay shared). Verified vs claude 2.1.205 (Wde() = env ?? sn()). This is
    // how we hold MANY subscription logins at once.
    this._dataDir = dataDir;
    this._subsDir = path.join(dataDir, 'subs');
    // Per-CODEX-account homes. Codex has NO auth-only relocation env (CODEX_HOME
    // moves the WHOLE config dir), so we isolate auth by giving each account its
    // own CODEX_HOME whose `sessions/` + `config.toml` are SYMLINKS to the
    // shared ~/.codex — auth.json stays real per-account, threads land in the
    // shared sessions dir (unified discovery), settings stay shared. Verified vs
    // codex 0.142.5 (symlinks survive a run; rollout written to shared dir).
    this._codexSubsDir = path.join(dataDir, 'codex-subs');
    // B-403e: the folders whose files a pool pass, a record and a broadcast ask — one ask per file per synchronous run (a
    // write this process makes under them drops the run's answers whole)
    for (const d of [this._subsDir, this._codexSubsDir, path.join(dataDir, 'agy-subs'), path.join(dataDir, 'pool-links')]) RR.watch(d);
    this._onChange = onChange || (() => {});
    this._onSessionLinks = onSessionLinks || (() => {}); // a per-session link moved (see _notifyLinks)
    this.slotTransitions = new SlotTransitions({ dataDir });
    // B-54e3 U1c: WHAT THIS HUB KNOWS OF THE POOLS' LINKS, AND SINCE WHEN (src/pool-links-kept.js): asked by linkShown (a list) and linkKnown (an answer
    // with its age), fed by this store's own writes, by what a reader that decides has read, and by the beat (src/server/pool-links-beat.js, setLinkReader).
    // `linkClocks`: a suite's; its steady clock starts far ahead of the process's own, so that a reader's landing here never passes for a newer one
    this._links = LINKS.create(linkClocks ? { clocks: linkClocks } : {}); this._linkReader = null;
    this._moves = new Map(); this._movesOut = 0; this._movesWait = [];   // «pool|link» → the move that is out and the one that waits (moveLink); how many are out; who waits for a place
    this.startWaitMs = START_WAIT_MS; this._startReads = RR.lane('a start asks who pays', { waitMs: START_WAIT_MS, places: 3 }); this._startAsksOf = null; this._startHand = 0;   // B-04b2 (resolveForStart); `_startAsksOf`: what the pools' chooser will ask (setStartAsks); `_startHand`: how often a pool was moved while starts were on their way (startsAskAgain)
    this._linkAsks = new Map();    // «pool|link» → the read a device's word asked for, while it is out (linkSettled)
    this._linkRowed = new Map();   // «pool|link» → the target last compared with the slot record (linkLanded)
    // THE MATERIALIZED LONG-LIVED TOKEN (lane pool-oat-materialize): the hub's CLI
    // version (src/server/oat-file-sync.js learns it the way backend-status does —
    // `claude --version`) and the measurement that grants that version (the
    // fixture) gate every write. Unknown version ⇒ nothing is written.
    this._oatCli = null;
    this._oatCliBin = null;    // lane cli-self-measure: {path, cmd, sha256, identity} of the binary that answered (oat-file-sync)
    this._cliMeasured = null;  // …and the hub's OWN measurement of it (src/server/cli-self-measure.js hands it in: noteCliMeasured)
    this._ckptMeasured = null; // B-437e U1: the hub's OWN measured checkpoint pair of the binary in use ({cli, sha256, verdict} — noteCkptMeasured)
    this._ckptAsk = null;      // …and the hand that asks the hub's own check to measure it (setCkptAsk — only a person's switch reaches it)
    this._ckptRefresh = null;  // …and the hand that brings its view up to NOW before it is read (setCkptRefresh — r6024: a setting just turned on, a retry bound just passed)
    this._cliNoteHook = null;  // …which is told synchronously at every version note (it decides checking / pass from its ledger)
    this._cliRecheck = null;   // the version clock's tick (oat-file-sync registers it; the 60 s binary-identity check asks it)
    this._oatFixturePath = oatFixture || path.join(__dirname, '..', 'scripts', 'fixtures', 'oat-in-file.json');
    // the scopes each measured CLI version's mint asks for (lane oat-add-door: way ② of the guided door — cli-caps mintScopesOf)
    this._mintFixturePath = mintFixture || path.join(__dirname, '..', 'scripts', 'fixtures', 'oat-mint-scopes.json');
    // the checkpoint switch's measured answer per CLI version (row B-437e U1: the release road's record, src/ckpt-switch.js ckptSwitchOf)
    this._ckptFixturePath = ckptFixture || path.join(__dirname, '..', 'scripts', 'fixtures', 'claude-checkpoint-switch.json');
    this._oatFileFacts = new Map(); // id → the last verdict (the row's door)
    this._oatChain = Promise.resolve(); // THE ONE QUEUE of the oat's acts on member credential files (verify r1 F13 / F7)
    this._oatSweeps = new Set();       // sweeps in flight (oatFileSettled waits for them too)
    // B-360d (lane chrome-157; 主开发 r1201 / r1217): THE LIST READS NO FILE ON THE LOOP. Each account folder's DISPLAY facts (who it
    // is, its sign-in state) are read OFF the loop through the tree's file door (SafeFs: a worker, a deadline a call) and KEPT a
    // folder; list(), rowOf() and their broadcast answer from what is kept, a row in one of three honest states (read with its age,
    // not read yet, could not be read by name). The DECISION readers (_placeable, evaluateOnHost, the finalizes) read fresh.
    this._displayMaxAgeMs = displayMaxAgeMs;
    // the file door: the hub hands its own (server.js); a store built with none (a tool, a suite) makes its OWN — the same door, a
    // worker thread with its deadline (one, unref'd: it never holds a process open), built at the first read. ONE road either way.
    const door = safeFs != null ? (typeof safeFs === 'function' ? safeFs : () => safeFs)
      : () => this._ownDoor || (this._ownDoor = new (require('./safe-fs.js').SafeFs)({ poolSize: 1, name: 'accounts-door' }));
    this._display = DISPLAY.create({ safeFs: door, onLanded: (folder) => { this._landedN = (this._landedN || 0) + 1; this._firstSeen(folder); this._notifyRowsSoon(); } });
    this._door = door;   // slice 1b: the storage fact reads through the same door
    // B-54e3 c3a: a look on what the hub knows asks this store of the pools' links and of the sign-in folders (_linkAnswer, _signinAnswer)
    const links = path.join(dataDir, 'pool-links'), signins = listHarnesses().map((h) => h.creds && h.creds.subsDirName).filter(Boolean).map((d) => path.join(dataDir, d));
    this._keepsOff = [PICTURE.keeps(links, 'link', (kind, p) => this._linkAnswer(links, kind, p)), ...signins.map((dir) => PICTURE.keeps(dir, 'signIn', (kind, p) => this._signinAnswer(dir, kind, p)))];
    this._storage = new Map();   // slice 1b: per account-bound harness → { read, at, named, machine, inflight }
    this._state = { version: 1, defaultAccountId: null, defaultCodexAccountId: null, accounts: [] };
    this._load();
    this._finishHeldMoves();   // r4177 (1): an asking row whose sign-in never reached the hold — set aside before anything starts on it
    this._sidesOfOldAsks(); this._saidEnds({ tell: false });
    // Console-login scratch dirs (con-*) are transient; drop any abandoned by a
    // login that never completed before a prior restart.
    try { for (const d of fs.readdirSync(this._subsDir)) if (/^con-/.test(d)) fs.rmSync(path.join(this._subsDir, d), { recursive: true, force: true }); } catch { }
    this._displayAll();   // B-360d: the start — every account folder read once, off the loop (each row «not read yet» until it lands)
  }

  _acctType(a) { return a.type || 'api'; } // legacy records (no type) = API key
  _acctBackend(a) { return a.backend || 'claude'; } // legacy records = Claude
  _localOnlyClaudeSub(a) {
    return this._platform === 'darwin'
      && !!this._credsOf(this._acctBackend(a))?.keychainSensitive
      && this._acctType(a) === 'subscription';
  }
  subDir(id) { return path.join(this._subsDir, id); }
  // ── S2 generic credential helpers (read the harness descriptor, never a backend-id branch) ──
  _credsOf(be) { return harnessOf(be || 'claude').creds; }
  _acctDir(be, id) { return path.join(this._dataDir, this._credsOf(be).subsDirName, id); }
  _readAuthFor(be, id) { return this._signInAnswer(this.get(id), () => (PICTURE.running() ? this._authKnown(be, id) : this._credsOf(be).parseAuth(this._acctDir(be, id)))); }
  /** …inside a look on what is known (src/known-picture.js): what the harness's own parse answered at the folder's last landing, no token in it. One that is not
   *  known answers as a file that cannot be read does; the look has it written down. A decision on what is known (`acting`) reads the folder then */
  _authKnown(be, id) {
    const dir = this._acctDir(be, id);
    try { return { ...PICTURE.ask('auth', dir) }; } catch (e) { return PICTURE.acting() && e && e.code === 'EUNKNOWN' ? this._credsOf(be).parseAuth(dir) : { loggedIn: false }; }
  }
  /** 主开发 r4177 (1) / r4200 (1)(2) — THE ONE CHOKE POINT: every read of a row's sign-in folder that decides «signed in» (readSubCreds,
   *  the pool's placement, the remote ship, the pool-to-subscription link, the engine's read) and the list's display rows answer through
   *  this rule: while a row ASKS, the signed-out shape ONLY — no token, no identity of the sign-in in question, whatever its folder
   *  holds (its move into the hold could not finish). `read` runs only for a row that does not ask */
  _signInAnswer(a, read) { return a && a.reloginAsk ? { loggedIn: false } : read(); }
  /** An isolated-home account's spawn env: the descriptor's `creds.spawnEnv(dir)` when it declares one (antigravity:
   *  HOME = the account's root + the bus disabled — a name no `*EnvVar` field may carry, those are stripped from
   *  every agent), else its one `spawnEnvVar` pointed at the dir (codex's CODEX_HOME). */
  _homeSpawnEnv(be, dir, aside = null) {   // `aside`: a start that waits (resolveForStart) makes the home beside the loop, before it goes on
    const c = this._credsOf(be);
    if (aside && typeof c.spawnEnvBeside === 'function') { const x = c.spawnEnvBeside(dir); aside.home = () => x.home().finally(() => this._homeOfNobody(be, dir)); return x.env; }
    return typeof c.spawnEnv === 'function' ? c.spawnEnv(dir) : { [c.spawnEnvVar]: dir };
  }
  /** (row B-04b2) an account removed while its home was being made beside the loop: the walk has laid the wiped folder again, and it goes, as the removal's own wipe took it.
   *  One whose folder the removal KEPT (keptSignIns: a pool's link still reads it) keeps it */
  _homeOfNobody(be, dir) {
    const id = path.basename(dir); if (this.held() || this.get(id) || !(this._gone && this._gone.has(id)) || this._acctDir(be, id) !== dir || (this._state.keptSignIns || []).some((r) => r && r.id === id)) return null;   // removed by this hub, and known to be: a list that could not be read removes nothing
    return fs.promises.rm(dir, { recursive: true, force: true }).catch((e) => { console.warn('[accounts] the home of an account that was removed while it was made could not be taken away:', (e && e.code) || 'error'); });
  }
  /** B-0444 (主开发 r11531 / r11539 — a NAMED EXCEPTION, lane lg-providers' one public reader in this file): THE CLI HOMES of a harness
   *  whose CLI writes its own files into the home it runs under (codex: one CODEX_HOME an account, the descriptor's `sharedHome()` with no
   *  account) — named by THIS module's rule, the spawn's (`_acctDir`). `cliHomes(backend)` → every such home, [{ key, dir }] (key «machine» =
   *  the CLI's own default home, else the account's id; a pool has none of its own — its members are listed); `cliHomes(backend, id)` → the
   *  home a spawn of that account runs under ({ key, dir }; «machine» / «subscription» / '' = the default home; a pool = its current
   *  member's; a member-bound pool, an unknown id, another harness's account: null). A path is the caller's to read, never to show. */
  cliHomes(backend, id) {
    let c = null;
    try { c = this._credsOf(backend); } catch { c = null; }
    if (!c || !c.subsDirName || typeof c.sharedHome !== 'function') return id === undefined ? [] : null;
    const machine = { key: 'machine', dir: c.sharedHome() };
    const own = (aid) => ({ key: String(aid), dir: this._acctDir(backend, aid) });
    if (id !== undefined) {
      if (!id || id === 'machine' || id === 'subscription') return machine;
      const a = this.get(id);
      if (!a || this._acctBackend(a) !== backend) return null;
      if (this._acctType(a) === 'pooled') { const m = this.poolCurrent(a.id); return m ? own(m) : null; }
      return this._acctType(a) === 'subscription' ? own(a.id) : null;
    }
    const out = [machine];
    if (this.held()) return out;   // the accounts could not be read: only the home that needs none
    for (const a of this._state.accounts || []) if (a && this._acctBackend(a) === backend && this._acctType(a) === 'subscription') out.push(own(a.id));
    return out;
  }
  /** Every harness's default-account field (creds.defaultIdField — claude's, codex's, antigravity's …): the store's
   *  list / remove / export / import walk THESE, so a harness with a roster needs no edit here (lane antigravity-harness). */
  _defaultIdFields() {
    const out = [];
    for (const h of listHarnesses()) { const f = h.creds && h.creds.defaultIdField; if (typeof f === 'string' && f && !out.includes(f)) out.push(f); }
    return out;
  }
  /** WHAT NEW CONVERSATIONS OF `backend` START ON → an account's id, a third party's key's, or null: the machine's own login. THE ONE READER for a start and for a list.
   *  A KEY PAID BY USE STANDS IN A FIELD OF ITS OWN (`defaultsByUse`, by program), and that program's own field is then not there at all: a hub taken back to a release that knows no such default reads «none» and starts on the machine's own
   *  login. In its old field that release would have sent conversations there that exist, unasked. Whatever is chosen on the older hub, «none» too, writes the old field: it is the later press, and it holds here again */
  defaultOf(backend) { return this._defaultIn(this._state, backend); }
  _defaultIn(list, backend) {
    const f = (this._credsOf(backend) || {}).defaultIdField; if (!f) return null;
    return list[f] === undefined ? this._byUse(list)[backend] || null : list[f] || null;
  }
  _byUse(list = this._state) { const x = list.defaultsByUse; return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  /** the fields of the programs whose default is such a key now */
  _keyedFields(list = this._state) { return listHarnesses().filter((h) => h.creds && h.creds.defaultIdField && list[h.creds.defaultIdField] === undefined && this._byUse(list)[h.id]).map((h) => h.creds.defaultIdField); }
  /** …and its one writer (`list`: the list a removal is about to land) */
  _setDefaultOf(backend, id, list = this._state, by = null, undo = false) {
    const f = this._credsOf(backend).defaultIdField, { [backend]: key, ...rest } = this._byUse(list), was = this._defaultIn(list, backend); void key;
    if (isThirdParty(id)) { delete list[f]; list.defaultsByUse = { ...rest, [backend]: id }; }
    else { list[f] = id || null; if (Object.keys(rest).length) list.defaultsByUse = rest; else delete list.defaultsByUse; }
    this._markDefault(list, backend, was, by, undo);
  }
  /** WHO CHOSE IT, AND WHEN (src/set-by.js), by program: bound to the value, so a hub that writes the one and not the other (an older release) leaves «not known». `by` null: whoever set it did not say · `undo`: a press that is taken back, so whoever chose what stood before it chose it still */
  _markDefault(list, backend, was, by, undo = false) {
    const all = list.defaultsSetBy && typeof list.defaultsSetBy === 'object' && !Array.isArray(list.defaultsSetBy) ? list.defaultsSetBy : {};
    list.defaultsSetBy = { ...all, [backend]: (undo ? SET.back : SET.after)(all[backend], SET.keyOf(was), SET.keyOf(this._defaultIn(list, backend)), by, Date.now()) };
  }
  /** a default that ends with what it named, or goes along with it: VibeSpace's own act, by one of its rules */
  _defaultGoes(list, field, to, rule) { for (const h of listHarnesses()) if (h.creds && h.creds.defaultIdField === field) { const was = this._defaultIn(list, h.id); list[field] = to; this._markDefault(list, h.id, was, SET.hub(rule)); } }
  /** who chose a pool's members, and who their order (none: the pool picks by itself), and when → { members, priority } for a page, each null where nobody knows */
  _poolSaid(a) { const m = a.setBy || {}, order = Array.isArray(a.priority) ? a.priority : []; return { members: SET.told(m.members, SET.setKey(a.members)), ...(order.length || SET.markOf(m.priority) ? { priority: SET.told(m.priority, SET.keyOf(order)) } : {}) }; }
  /** …as a page reads it, by the same field as the value → { <field>: { kind, rule?, name?, at } | null: not known }; a program whose default nobody ever set is not in it */
  _defaultsSaid() {
    const out = {}, all = this._state.defaultsSetBy || {};
    for (const h of listHarnesses()) { const f = h.creds && h.creds.defaultIdField; if (typeof f !== 'string' || !f || f in out) continue; const is = this.defaultOf(h.id), m = all[h.id]; if (is || SET.markOf(m)) out[f] = SET.told(m, SET.keyOf(is)); }
    return out;
  }
  /** every program's, by the field a page reads it under */
  _defaultsShown() { const out = {}; for (const h of listHarnesses()) { const f = h.creds && h.creds.defaultIdField; if (typeof f === 'string' && f && !(f in out)) out[f] = this.defaultOf(h.id); } return out; }
  /** LOGIN LIFETIME of an account (2026-09-07, src/login-expiry.js): when does
   *  the LOGIN SESSION itself end, as opposed to "is there a token right now".
   *  The verdict comes from the harness descriptor's optional creds.loginState
   *  — a harness whose credential format carries no deadline simply does not
   *  declare it and gets 'unknown', i.e. NO CLAIM (never 'ok': claiming health
   *  we cannot read is what made the old behaviour surprise people). */
  //  THE ROW, NOT THE SLOT (2026-10-13, owner: "都绑定长期token了，怎么还提示过期"):
  //  login and long-lived token are two facts and a row lives by the better
  //  one, so a dead login with a VALID token reads 'oat-only' (its own
  //  sessions spawn on the token — resolveForSpawn). `opts.slot` asks the
  //  credential FILE alone: a POOLED session reads the file through its
  //  symlink and can never be handed the token, so every pool reader passes it.
  loginStateOf(id, now = Date.now(), opts = {}) {
    try {
      const a = this.get(id);
      if (!a) return LOGIN_UNKNOWN(now);
      const be = this._acctBackend(a);
      const type = this._acctType(a);
      // A pool has no login of its own — it is exactly its members' worst.
      if (type === 'pooled') return this.poolLoginState(id, now);
      if (type !== 'subscription') return LOGIN_UNKNOWN(now); // API keys / oat records have no OAuth login session
      const fn = this._credsOf(be)?.loginState;
      if (typeof fn !== 'function') return LOGIN_UNKNOWN(now);
      const info = fn(this._acctDir(be, id), now);
      return opts && opts.slot ? info : withOat(info, this._oatFact(a), now);
    } catch { return LOGIN_UNKNOWN(now); }
  }
  /** The long-lived token as a LOGIN-VERDICT input ({ present, validUntil }) —
   *  no decryption: only the mint time matters. null = none / not this harness. */
  _oatFact(a) {
    if (!a || !a.oatEnc || !this._credsOf(this._acctBackend(a))?.longLivedToken) return null;
    return { present: true, validUntil: (Number(a.oatMintedAt) || 0) + this.OAT_TTL_MS };
  }
  /** A pool's row summarises its MEMBERS: the worst state among the candidate
   *  members (the accounts it can actually route to), plus the member that
   *  earned it — one dead login inside a pool is the user-actionable fact even
   *  while the pool as a whole still works. */
  poolLoginState(poolId, now = Date.now()) {
    const out = { ...LOGIN_UNKNOWN(now), members: [] };
    let members = [];
    try { members = this._poolLoginCandidates(poolId); } catch { return out; }
    if (!members.length) return out;
    let worst = null;
    for (const m of members) {
      // the SLOT's verdict: a pooled session reads the member's credential file
      // (the token cannot reach it), so the pool's row tells the slot truth —
      // and names the member's token, so the chip can say why it does not help
      const st = this.loginStateOf(m.id, now, { slot: true });
      const oat = !loginUsable(st) ? this._oatFact(this.get(m.id)) : null;
      if (oat && oat.validUntil > now) {
        st.oatValidUntil = oat.validUntil;
        // why the token is not in its folder (lane pool-oat-materialize): this CLI unmeasured / no subscription shape
        const f = this._oatFileFacts.get(m.id);
        const why = f && (f.reason || f.verdict);
        if (why && OAT_FILE_REFUSALS.includes(why)) st.oatFileRefused = why;
        if (why === 'no-scopes') st.oatChoose = this.oatShapeOffer().choices.length > 0;   // lane oat-add-door: the guided door's way ② — offered here or not
      }
      out.members.push({ id: m.id, name: m.name, state: st.state, refreshExpiresAt: st.refreshExpiresAt, msLeft: st.msLeft });
      if (!worst || loginRank(st) > loginRank(worst.st) || (loginRank(st) === loginRank(worst.st) && (st.msLeft ?? Infinity) < (worst.st.msLeft ?? Infinity))) worst = { m, st };
    }
    if (!worst) return out;
    // worstOatValidUntil = THE ESCAPE (a dead slot whose row holds a valid token); a materialized
    // slot carries its own oatValidUntil but serves, so it is never the escape
    return { ...worst.st, worstId: worst.m.id, worstName: worst.m.name, ...(worst.st.oatValidUntil && !loginUsable(worst.st) ? { worstOatValidUntil: worst.st.oatValidUntil } : {}), ...(worst.st.oatFileRefused ? { worstOatFileRefused: worst.st.oatFileRefused, oatFileCli: this.oatFileCaps().cli } : {}), members: out.members };
  }
  /** poolLoginState's display twin (B-360d): the members' kept facts, never a file */
  poolLoginStateShown(poolId, now = Date.now()) {
    const out = { ...LOGIN_UNKNOWN(now), members: [] };
    let members = [];
    try { members = this._poolLoginCandidatesShown(poolId); } catch { return out; }
    if (!members.length) return out;
    let worst = null;
    for (const m of members) {
      // the SLOT's verdict: a pooled session reads the member's credential file
      // (the token cannot reach it), so the pool's row tells the slot truth —
      // and names the member's token, so the chip can say why it does not help
      const st = this._loginStateShown(this.get(m.id), now, { slot: true });
      const oat = !loginUsable(st) ? this._oatFact(this.get(m.id)) : null;
      if (oat && oat.validUntil > now) {
        st.oatValidUntil = oat.validUntil;
        // why the token is not in its folder (lane pool-oat-materialize): this CLI unmeasured / no subscription shape
        const f = this._oatFileFacts.get(m.id);
        const why = f && (f.reason || f.verdict);
        if (why && OAT_FILE_REFUSALS.includes(why)) st.oatFileRefused = why;
        if (why === 'no-scopes') st.oatChoose = this.oatShapeOffer().choices.length > 0;   // lane oat-add-door: the guided door's way ② — offered here or not
      }
      out.members.push({ id: m.id, name: m.name, state: st.state, refreshExpiresAt: st.refreshExpiresAt, msLeft: st.msLeft });
      if (!worst || loginRank(st) > loginRank(worst.st) || (loginRank(st) === loginRank(worst.st) && (st.msLeft ?? Infinity) < (worst.st.msLeft ?? Infinity))) worst = { m, st };
    }
    if (!worst) return out;
    // worstOatValidUntil = THE ESCAPE (a dead slot whose row holds a valid token); a materialized
    // slot carries its own oatValidUntil but serves, so it is never the escape
    return { ...worst.st, worstId: worst.m.id, worstName: worst.m.name, ...(worst.st.oatValidUntil && !loginUsable(worst.st) ? { worstOatValidUntil: worst.st.oatValidUntil } : {}), ...(worst.st.oatFileRefused ? { worstOatFileRefused: worst.st.oatFileRefused, oatFileCli: this.oatFileCaps().cli } : {}), members: out.members };
  }
  /** Pool members for the LOGIN summary — MEMBERSHIP IS NOT ONE QUESTION
   *  (round-2 verifier, reproduced against this instance's own store):
   *
   *  · EXPLICIT list (`members: [...]`): the user NAMED these accounts, so a
   *    signed-out one IS the pool's finding — it is a member the pool was told
   *    to route to and cannot. Include it, exactly as round 1 did.
   *  · IMPLICIT pool (`members: null` — the default, and the shape of the only
   *    pool on the measured instance): membership is DEFINED as "every
   *    logged-in same-backend subscription" (poolMembers). An account that is
   *    signed out was therefore never a member, and summarising the pool over
   *    it made a fully healthy pool read `logged-out` forever, offered to
   *    re-login an account the pool never routes to, and — because worst-of
   *    ranks 'logged-out' above 'expiring' — MASKED the one warning that
   *    matters: the CURRENT target's login dying in 16 h.
   *
   *  The current link target is always in the set even if it has since died:
   *  the pool is pointed AT it, so its login is the pool's problem no matter
   *  which definition of membership brought it there. */
  _poolLoginCandidates(poolId) {
    const a = this.get(poolId);
    const explicit = this._listedOf(a);
    const out = new Map();
    if (explicit) {
      const be = this._acctBackend(a);
      for (const x of this._state.accounts) {
        if (this._acctBackend(x) !== be || this._acctType(x) !== 'subscription') continue;
        if (explicit.includes(x.id)) out.set(x.id, { id: x.id, name: x.name });
      }
    } else {
      for (const m of this.poolMembers(poolId)) out.set(m.id, { id: m.id, name: m.name });
    }
    const cur = this.poolCurrent(poolId);
    if (cur && !out.has(cur)) {
      const c = this.get(cur);
      if (c && this._acctType(c) === 'subscription') out.set(cur, { id: cur, name: c.name });
    }
    return [...out.values()];
  }
  /** remoteCreds for resolveForSpawn — the ONE shape ws-create ships to a host
   *  (tar of `files` from srcDir → $HOME/.vibespace/<dirName>, env var pointed
   *  at it, shared subdirs symlinked, poison-heal probe); every field is the
   *  harness descriptor's. `shippable` only exists for keychain-sensitive
   *  harnesses (macOS Keychain-primary dirs must never be copied). */
  _remoteCreds(be, id, a) {
    const c = this._credsOf(be);
    return {
      srcDir: this._acctDir(be, id), dirName: c.subsDirName + '/' + id, envVar: c.spawnEnvVar,
      files: c.files.slice(), symlinks: { ...(c.remoteSymlinks || {}) }, ensureTargets: [...(c.ensureTargets || [])], ready: c.remoteReady || null,   // (`ready`: what its harness does to that home there behind the links, row B-449d)
      probe: c.probe ? { ...c.probe } : null,
      look: c.heldLook || null, who: () => this._shippedAs(be, id),   // B-9f45: whose sign-in is there, and whose this one is
      ...(c.keychainSensitive ? { shippable: !this._localOnlyClaudeSub(a) } : {}),
    };
  }
  /** WHOSE SIGN-IN A SHIP SENDS (row B-9f45) → { email, seat, orgId } or null: its folder's own identity by the harness's one rule. A typed
   *  address, or a name that is one, is never answered: src/account-identity.js's word — it decides nothing until a folder confirms it (a
   *  typo refused every start there, and no sign-in could end that) */
  _shippedAs(be, id) {
    const c = this._credsOf(be);
    try { return (typeof c.folderIdentityOf === 'function' && c.folderIdentityOf(this._acctDir(be, id), RR, { tied: this._tiedFn(id) })) || null; } catch { return null; }
  }
  subCredsPath(id) { return path.join(this.subDir(id), '.credentials.json'); }
  codexSubDir(id) { return path.join(this._codexSubsDir, id); }

  // Pre-seed an isolated login dir's .claude.json with the onboarding-complete
  // flags (hasCompletedOnboarding/hasTrustDialogAccepted) so the login (run with
  // CLAUDE_CONFIG_DIR=dir) does NOT show the first-run onboarding screen. Setting
  // CLAUDE_CONFIG_DIR isolates the identity (oauthAccount) INTO the dir, so the
  // GLOBAL ~/.claude.json is never clobbered — the whole point.
  _seedConfigDir(dir) { return this._credsOf('claude').seedDir(dir); } // S2: the seeder lives on the claude descriptor

  // THE B-f276 FAMILY'S GRAVEST STORE (lane bl-windows, 主开发 r2947 / r3043): accounts.json under THE STORE READ, on the family's helper
  // (src/store-read-hold.js). The release read ANY failure — a read that failed or bytes that do not parse — as a fresh install, and the
  // first adding save wrote its one row over the file: every other account, every pool and their order gone. Now «not there» alone is a
  // fresh list; a failed read HOLDS it: ONE read-only fact every consumer asks (`held()`), nothing written over the file (the save's
  // guard, every site), every adding and changing act refused by name (accounts_unread, 503), NOTHING starts or resumes on another login
  // by a guess (the spawn door refuses), and the helper reads it again off the loop; a lift ADOPTS the file. A restart while held reads
  // the same file again: held again.
  _accountsValid(v) { return !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.accounts); }
  _load() {
    this._hold = HOLD.create({
      file: this._file, valid: (v) => this._accountsValid(v), code: 'accounts_unread', aside: (mark) => `${this._file}.corrupt-${mark}`,
      words: (h) => (h && h.code === 'torn bytes' ? this._tornWords(null)
        : `the accounts could not be read (${h ? h.code : 'unreadable'}) — nothing was changed and nothing starts on another login until they read; VibeSpace reads them again by itself`),
      // the helper's journal says «then it starts empty» for torn bytes: here they stay HELD (r3043) — its lines said true
      log: (line) => { if (/kept aside as .* — it starts empty/.test(line)) return; console.warn('[accounts] ' + String(line).replace(' — held while its bytes are copied aside; then it starts empty', ' — held while its bytes are copied aside; the accounts stay held (never «none») until the file is mended or removed')); },
      onLift: (v, facts) => this._lifted(v, facts),
    });
    let read; try { read = { text: fs.readFileSync(this._file, 'utf-8') }; } catch (error) { read = { error }; }   // the manager's own start
    const a = SR.storeAnswer(read, { valid: (v) => this._accountsValid(v) });
    if (this._hold.start(a) === 'data') this._state = a.value;
  }
  /** the torn hold's words (r3104 / r3129 (5)): WHERE the damaged bytes are kept (by base name, once the copy exists), and what the
   *  person can do — never «restore that copy» (it is the damaged bytes); they do not mend by themselves */
  _tornWords(aside) {
    return `the accounts file is damaged — ${aside ? `its damaged bytes are kept beside it as ${aside}` : 'its damaged bytes are being copied beside it'}; nothing is changed and nothing starts on another login meanwhile. It does not mend by itself: mend the file by hand and restart VibeSpace, or remove it and restart to start with no accounts (the old sign-ins stay on disk unused, and each account is signed in again)`;
  }
  /** the hub's For-you tray (server.js, once it exists): the held list is TOLD ONCE (r3046) — and a start that READS closes any item of
   *  that kind a held life left open (r3129 (1): its id lived in memory only; «mend and restart» must end the notice) */
  setUserTodos(todos) { this._todos = todos || null; if (this.held()) this._fileHeldNotice(); else this._closeHeldNotice(); }
  /** the open For-you items of the held kinds (this life's, or one an earlier life left) — never another filer's under the same key */
  _openHeldItems() {
    const todos = this._todos;
    try { return todos && typeof todos.forSession === 'function' ? todos.forSession('accounts').filter((i) => i && i.origin === 'login' && (i.text === ACCOUNTS_HELD_TEXT || i.text === ACCOUNTS_TORN_TEXT)) : []; } catch { return []; }
  }
  /** r3173 (2): the held items the PERSON hid (✕) — never filed again while that hold lasts (a restart while still held included) */
  _hiddenHeldItems() {
    const todos = this._todos;
    try { return todos && typeof todos.hiddenFor === 'function' ? todos.hiddenFor('accounts').filter((i) => i && i.origin === 'login' && (i.text === ACCOUNTS_HELD_TEXT || i.text === ACCOUNTS_TORN_TEXT)) : []; } catch { return []; }
  }
  _fileHeldNotice() {
    const todos = this._todos, h = this.held();
    if (!todos || typeof todos.add !== 'function' || !h) return;
    if (h.code === 'torn bytes' && !this._torn) return;   // r3129 (5): the torn notice is filed once its copy exists (it names it)
    const text = this._torn ? ACCOUNTS_TORN_TEXT : ACCOUNTS_HELD_TEXT;
    const open = this._openHeldItems();
    for (const i of open) if (i.text !== text) { try { todos.setStatus(i.id, 'done', 'system'); } catch (e) { console.warn('[accounts] the other cause\'s notice could not be closed (it stays until the next start reads):', e && e.message); } }   // the other cause's item: its fact ended
    if (this._hiddenHeldItems().some((i) => i.text === text)) return;   // r3173 (2): the person hid this notice — it is not filed again for this hold
    const same = open.find((i) => i.text === text);
    if (same) { this._heldTodoId = same.id; return; }   // r3129 (1): an item a restart while still held left open IS this hold's — adopted, never a second
    try {
      const item = todos.add('accounts', {
        origin: 'login', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Manage Agents', text,
        detail: `${h.why}. No account is added, changed or removed and nothing is written over the list meanwhile; this notice closes ${this._torn ? 'at the next start of VibeSpace that reads the file (once it is mended or removed)' : 'when the accounts read'}.`,   // r3173 (5)
        i18n: { text: { key: this._torn ? i18nKey('The accounts file is damaged — its bytes are kept beside it. Nothing is changed and no conversation starts on another login until it is mended or removed and VibeSpace restarted.') : i18nKey('The accounts could not be read — none is shown as gone. Nothing is changed and no conversation starts on another login until they read; VibeSpace reads them again by itself.'), params: {} }, source: { key: i18nKey('Manage agents') } },
      });
      this._heldTodoId = (item && item.id) || null;
    } catch (e) { console.warn('[accounts] could not file the For-you notice about the accounts:', e && e.message); }
  }
  _closeHeldNotice() {
    this._heldTodoId = null;
    const todos = this._todos;
    if (!todos || typeof todos.setStatus !== 'function') return;
    for (const i of [...this._openHeldItems(), ...this._hiddenHeldItems()]) { try { todos.setStatus(i.id, 'done', 'system'); } catch (e) { console.warn('[accounts] the accounts\' notice could not be closed:', e && e.message); } }   // r3173 (2): a hidden one too — the next hold says it afresh
  }
  /** the hold LIFTED (src/store-read-hold.js): the file read (its value, or null: «not there» twice in a row — a fresh list) */
  _lifted(v, facts = {}) {
    if (facts && facts.setAside) {
      // r3019 / r3043 — «EMPTY» IS NOT SAFE WHERE A REMOVER READS THE STORE: the sign-in expiry sweep and the account migrations read
      // this list's silence. Torn bytes, once the helper made their copy, stay HELD for this life — never lifted as empty, and (r3129 (4))
      // NOT put back on the helper's ladder: bytes that do not parse do not mend by themselves — no read and no journal line every
      // 30 s, the first «since» kept, said once. The hold ends at a start that reads the file (mended) or finds it «not there» (removed)
      const since = (this._torn && this._torn.since) || (facts.was && facts.was.since) || Date.now();
      if (!this._torn) console.warn(`[accounts] accounts.json did not parse — its damaged bytes are kept beside it as ${facts.setAside}; the accounts stay HELD (never «none») until the file is mended or removed and VibeSpace restarted`);
      this._torn = { since, aside: facts.setAside };
      this._fileHeldNotice();   // the torn notice — now that its copy exists (it names it)
      this._notify();           // every page learns the hold's true words
      return;
    }
    this._torn = null;
    this._state = v && this._accountsValid(v) ? v : { version: 1, defaultAccountId: null, defaultCodexAccountId: null, accounts: [] };   // a lift ADOPTS the file
    this._finishHeldMoves();   // r4177 (1): the list's first read of this life — as at the start
    this._sidesOfOldAsks(); this._saidEnds();
    try { this._displayAll(); } catch { }   // the start's folder reads, now over the list (off the loop)
    this._closeHeldNotice();
    this._notify();
  }
  /** THE ONE READ-ONLY FACT «the list is unread» (主开发 r3043) — {code, at, why} while held (a failed read, or torn bytes kept aside),
   *  else null. Every consumer that must not act on an EMPTY list asks it (never «unknown account», never «no limit», never «gone») */
  held() {
    if (this._torn) return { code: 'torn bytes', at: this._torn.since, why: this._tornWords(this._torn.aside) };
    const h = this._hold && this._hold.held();
    return h ? { code: h.code, at: h.since, why: this._hold.words() } : null;
  }
  /** THE REFUSAL BY NAME while held (accounts_unread, 503): what was refused, then the hold's words */
  _heldRefusal(what) { const h = this.held(); return Object.assign(new Error(`${what}: ${h ? h.why : 'the accounts could not be read'}`), { code: 'accounts_unread', status: 503 }); }
  /** a person's adding or changing act while held: refused BY NAME (accounts_unread, 503) before anything moves */
  _refuseWhileHeld(what = 'changing the accounts') { if (this.held()) throw this._heldRefusal(what); }

  _save({ now = false, why = 'the change' } = {}) {
    if (this._torn) { if (!this._tornSaveSaid) { this._tornSaveSaid = true; console.warn('[accounts] an accounts change was refused: the file is damaged, and nothing is written over it until it is mended or removed'); } return; }   // THE GUARD for torn bytes held (r3043)
    if (this._hold && !this._hold.writable('an accounts change')) return;   // THE GUARD (r2947 (1)): every one of the 35 sites — nothing written over a file that could not be read
    // B-574d unit 1 (主开发 r3450 / r3455): accounts.json goes through THE STORE WRITER — its thread writes the temp, SYNCS it, renames
    // it, so a power loss never leaves an empty or torn list (which the store-read law would then hold); the hub's loop never waits on
    // the data folder for it (before: writeFileSync + renameSync on the loop at every one of ~40 saves, unsynced). The bytes are made
    // AT the write (a burst of saves is one write) and the write is urgent (`durable`), as the old write was immediate. A write
    // queued before a hold never lands the held list: the producer refuses (EHELD) and the writer keeps it owed. A person's act
    // answers after its landing (account-usage-routes.js's /api/accounts door, the config import, the mint's save: `persisted()`)
    this._saveSeq = (this._saveSeq || 0) + 1;
    this._saidOver();
    { const c = SAVES.getStore(); if (c) c.saves++; }   // this request's own save (the door's count)
    const W = this._writer();
    W.dirty(this._file, { name: 'accounts.write', mode: 0o600, produce: () => {
      if (this._torn || (this._hold && this._hold.held())) throw Object.assign(new Error('accounts.json is held (it could not be read, or its bytes are damaged) — nothing is written over it until it reads'), { code: 'EHELD' });
      return JSON.stringify(this._withComing(), null, 2);
    } });
    // `now`: the thread waits for the landing (the store writer's flushSync) and a landing that fails throws `not-durable` by name. A START's own reshape alone (the two boot migrations, before the listen) and
    // `_atOnce` (a suite's act); the hub's acts wait beside the loop (`landed`, below). Every other save (the pool's ticks, the display, the billing marks: the many) rides the writer and nobody waits here
    if (now) {
      let r = null; try { r = W.flushSync([this._file], { waitedBy: `accounts.json: ${why}` }); } catch (e) { r = { left: [{ file: this._file, why: `the writer threw (${(e && (e.code || e.name)) || 'an error'})`, ...(e && e.message && !e.code ? { forPerson: String(e.message).slice(0, 240) } : {}) }] }; }   // r14810: the field for an error with no code alone
      const miss = !r ? { why: 'the store writer did not answer' } : r.deferred ? { why: 'the hub is stopping' } : (r.left || []).find((x) => x && x.file === this._file);
      if (miss) throw notInFile(why, miss);
      return true;
    }
    W.durable(this._file).catch(() => { });
    return true;
  }
  // ── A SIGN-IN ACT AND ITS LANDING (主开发 r3782 the law, r18248 off the loop) ──
  // THE LAW, as it was: A SAVE THAT CARRIES A SIGN-IN IS IN THE FILE BEFORE THE PERSON HEARS THAT IT IS SAVED; a landing that fails is said as a refusal, and memory never keeps what the file does not hold: nobody
  // is handed a sign-in out of memory, the member's own file is written after the list, and a kill loses nothing that was said to be saved. What changed is who waits: the act alone. Before, the loop stood
  // for the whole landing, and with it everybody (up to 30 s under systemd, 10 s in a pod). An act now waits up to the writer's own bound (60 s), the removal of a member that holds a token for two landings, and the acts behind it
  // wait for their turn: one that waits has not begun, but what a removal takes away is refused from its press on (`going`).
  // SO AN ACT IS WRITTEN IN STEPS (a generator: `*adding`, `*settingOat`, `*removing`, …): it yields each save it waits for and goes on behind it.
  //   { why, change(list) }  what the act does to a list. The file's bytes have it at once; the list in memory takes it in the very step in which its landing is heard. A landing that fails is thrown into the
  //                          act where it stands, and there is nothing to take back: memory never had it, and the file is written again without it.
  //   { why }                memory has it already (a question on a row, a token taken away): the act's own `catch` says what becomes of it.
  //   …, goesOn: true        an act with no undo (r3977 (2): remove, merge, clear) does not stop in the middle: the failure is handed back instead of thrown, for its end to say (`landingOwed`), and the
  //                          change stands in memory, owed to the file.
  /** the bytes' list: memory's, with what acts on their way will have done to it */
  _withComing() {
    if (!this._coming || !this._coming.length) return this._state;
    const list = JSON.parse(JSON.stringify(this._state)); for (const change of this._coming) change(list);
    return list;
  }
  /** a step's landing is heard (`miss`: why it did not land) → what goes into the act: null, the refusal, or what an act that goes on says at its end */
  _heard(step, miss) {
    if (step.change) {
      this._coming.splice(this._coming.indexOf(step.change), 1);
      if (!miss || step.goesOn) step.change(this._state);
      if (miss) this._save();   // the next write holds what memory holds, also where the refused one lands late
    }
    return miss && step.goesOn ? doneHere(step.why, miss) : miss;
  }
  /** THE ACCOUNTS ON THEIR WAY, in memory alone: id → { how, before }: 'elsewhere' (its folder holds another account's fresh sign-in, till that one has its row)
   *  | 'unproven' (its folder holds a sign-in nobody proved, and the question about it could not be saved or set aside: r18361); `before`: what this row was at the press that brought that sign-in (null: not known). (Rows of the Claude form alone: no other one has a sign-in judged.)
   *  A third way is 'removed' (`going`: off the file first; the row stands whole till then). The pool's list, a start, a fold and a usage read all leave such a row alone (`leavingOf`); what runs on it already runs on */
  _leaves(id, how, before = null) { (this._leaving ||= new Map()).set(id, { how, before }); }
  _stays(id) { if (this._leaving) this._leaving.delete(id); }
  leavingOf(id) { return leavingHow(this, id); }
  /** …and what the list says of it on that row (B-f892): `leaving` = 'elsewhere' | 'unproven', the two a person ends by signing in again. Never 'removed': that ends by itself, and the row goes with it. Where a mark stays behind an act that
   *  was refused, every page is told (`_notify` in resolvingRelogin); its end is told by the act that ends it */
  _leavingShown(id) { const how = leavingHow(this, id); return how === 'elsewhere' || how === 'unproven' ? { leaving: how } : {}; }
  /** WHAT IS PRESSED AND NOT DONE (主开发 r18363): a removal ('row'), or the taking away of a long-lived token ('token'), counts from its press: its door calls this before the act, which may stand behind another one's
   *  landing. → the way back, for the act's end, whatever that is (one that was refused leaves the row as it was) */
  going(id, what = 'row') {
    const g = this._going ||= new Map(), k = `${what} ${id}`; g.set(k, (g.get(k) || 0) + 1);
    return () => { const n = (g.get(k) || 1) - 1; if (n > 0) g.set(k, n); else g.delete(k); };
  }
  /** THE HUB'S ROAD of an act: `accounts.landed(accounts.settingOat(id, token))`. The act waits for its landing (within the writer's bound) and the loop turns. One act after the other: the second judges the list
   *  that the first one left (the same key pressed twice is one row). `answer(error, value)`: the reply's road, in the landing's own step, so that it goes out inside the hub's exit flush too (r3763 required 3);
   *  without it the promise says both → a promise of the act's value */
  landed(act, answer = null) {
    const run = () => new Promise((resolve, reject) => {
      const end = (error, value) => { if (!answer) { if (error) reject(error); else resolve(value); return; } try { answer(error || null, value); } finally { resolve(value); } };
      const go = (how, word) => {
        let r; try { r = act[how](word); } catch (e) { end(e); return; }
        if (r.done) { end(null, r.value); return; }
        const step = r.value, hear = (miss) => { let e; try { e = this._heard(step, miss); } catch (x) { end(x); return; } if (e && !step.goesOn) go('throw', e); else go('next', e || null); };
        if (step.change) (this._coming ||= []).push(step.change);
        let not = 'the list is held'; try { if (this._save() === true) not = null; } catch (e) { not = `the writer threw (${(e && (e.code || e.name)) || 'an error'})`; }
        if (not) { hear(notInFile(step.why, { why: not })); return; }
        this.persisted((ok) => hear(ok ? null : notInFile(step.why, missOf(this.whyNotDurable()))));
      };
      go('next');
    });
    const p = this._actOut ? this._actOut.then(run) : run(), over = p.then(() => { }, () => { }).then(() => { if (this._actOut === over) this._actOut = null; });
    this._actOut = over;
    return p;
  }
  /** THE SAME ACT WITH THE THREAD WAITED FOR: a suite's (the acts' old names at the class's end: add, setOat, remove, …). No other file of the hub calls one; test-accounts-store-writer reads src for it */
  _atOnce(act) {
    let r = act.next();
    while (!r.done) {
      const step = r.value; let miss = null;
      if (step.change) (this._coming ||= []).push(step.change);
      try { this._save({ now: true, why: step.why }); } catch (e) { if (!e || !e.signInSave) { if (step.change) this._coming.splice(this._coming.indexOf(step.change), 1); throw e; } miss = e; }
      const e = this._heard(step, miss);
      r = e && !step.goesOn ? act.throw(e) : act.next(e || null);
    }
    return r.value;
  }
  _writer() { return this._storeWriter || require('./store-writer.js').storeWriter(); }
  /** how many saves this manager has asked for — a door compares it before and after a person's act (B-574d unit 1) */
  saveSeq() { return this._saveSeq || 0; }
  /** accounts.json holds every change saved so far (a HELD or damaged list is never «on disk»: its saves are refused) */
  persisted(answer = null, { press = false } = {}) {   // `press`: a reply that nobody can lose anything by hearing early (src/store-writer.js); a sign-in act's own landings (`landed`) keep the whole bound: the vendor's code works once
    // (r3763 required 3) `answer(ok)` rides the store writer's OWN answer road (durable's synchronous one): an answer made there goes out
    // even inside the hub's exit flush — a reply made from a promise's then is never sent at a stop (the exit's flush and the exit run in
    // one synchronous run)
    if (this.held()) { if (typeof answer === 'function') { try { answer(false); } catch { } } return Promise.resolve(false); }
    return this._writer().durable(this._file, { press, ...(typeof answer === 'function' ? { answer } : {}) });
  }
  /** why the last save is not on disk yet (the writer's own words) — null when it is */
  whyNotDurable() { const h = this.held(); if (h) return { why: 'held', code: h.code }; const W = this._writer(); return (typeof W.whyNotDurable === 'function' && W.whyNotDurable(this._file)) || null; }

  _notify() { this._tailsN = (this._tailsN || 0) + 1; try { this._onChange(this.list()); } catch { } }   // every store change moves the tails generation (B-ee0a)
  /** THE TAILS GENERATION (B-ee0a smalls — its reader's MUST: «never a wrong tail»): a word that changes whenever a tail the person's
   *  read answers MAY have changed — every store change (_notify: a key added, replaced or removed, a provider re-keyed) and the CLI's
   *  own key seen different on a read of ~/.claude.json (which nothing watches: that read pushes the list then). Unique per hub boot.
   *  The list (so its push), GET /api/accounts and the person's read carry it; the page reuses a read only for the SAME word. */
  tailsGen() { return `${this._tailsBoot || (this._tailsBoot = crypto.randomBytes(6).toString('hex'))}:${this._tailsN || 0}`; }
  /** the CLI's own key's tail as just read: a different one than last seen moves the generation and pushes the list (the first sight
   *  only remembers) */
  _noteCliTail(tail) { const t = tail || null; const was = this._cliTailSeen; this._cliTailSeen = t; if (was !== undefined && was !== t) this._notify(); }
  /** A PER-SESSION credential link moved (lane badge-stale, 2026-09-30 — the owner's window said
   *  "全部 → Mat Max" 30+ minutes after the pool engine had moved the conversation to UCI Max).
   *  The link's target IS a fact every client caches: the `active-sessions` payload's
   *  `auth.poolTarget` shows it (server.js poolAuth → poolMemberOfSession {shown} → linkShown, what
   *  is kept of the link — never a readlink), and that frame is the page's ONLY source of `auth` (/api/sessions carries none).
   *  `setPoolTarget` notifies through `_notify`; the per-session writer said nothing, so the page
   *  kept the member of the last frame until some unrelated broadcast happened to go out (a
   *  running turn publishes none). THE entry point notifies — never a call site (the engine's
   *  per-session switch, a pin, a partial gather, an auth-failure move, a removed-member
   *  eviction all write through here). ONE notification per burst: a pool pass re-pointing N
   *  conversations in one tick sends one frame (setImmediate after the synchronous pass). */
  _notifyLinks() {
    if (this._linksNotifyArmed) return;
    this._linksNotifyArmed = true;
    setImmediate(() => { this._linksNotifyArmed = false; try { this._onSessionLinks(); } catch { } }).unref?.();
  }

  // THE KEY-FILE LAW (lane oat-census-closure, pool-oat verify r2 O1): `.accounts-key` is the one byte string every
  // stored API key and long-lived token needs. A key is MINTED only when the file is ABSENT (ENOENT) and the store
  // holds NO ciphertext — through src/secret-box.js (tmp + link(2): never over a key another writer landed). Absent
  // while ciphertext exists ⇒ `key-missing`; any other failure (EIO, EACCES, EMFILE, a truncated / bad-length file) ⇒
  // `key-unreadable:<code>` for THIS call. A refusal writes nothing: the reader treats the secrets as unreadable for
  // now (the oat row: F4's rung, nothing moves) and the next call reads again. (The old bare catch minted a new key
  // on ANY read error — one EIO during a sweep, which reads it once per row, orphaned every stored secret.)
  _key(how = null) { // routed through THE ONE helper (lane key-file-law-stores): src/key-file.js via secret-box lawfulKey (tmp + link(2) mint) · `how`: an opening's (src/secret-box.js reopened)
    const r = lawfulKey(this._keyFile, { hasCiphertext: () => this._holdsCiphertext(), ...(how && !how.fresh ? { open: true } : {}) });
    if (how) how.kept = r.kept === true;
    if (r.ok && !r.kept) this._keyGone = null;   // the file was read, and it is there: what the sweep's look said of it is over
    if (!r.ok) throw keyRefusal(r.code === 'key-malformed' ? 'key-unreadable:malformed' : r.code, this._keyFile);
    return r.key;
  }
  /** Ciphertext anywhere in the store — in memory, or in accounts.json on disk (a file this process could not load
   *  still holds what it holds: unreadable = assume it does). */
  _holdsCiphertext() {
    if (this._state.accounts.some((a) => a && (a.keyEnc || a.oatEnc))) return true;
    try { return /"(keyEnc|oatEnc)"\s*:/.test(fs.readFileSync(this._file, 'utf-8')); } catch (e) { return !(e && e.code === 'ENOENT'); }
  }

  _enc(text) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', this._key(), iv);
    const enc = Buffer.concat([c.update(text, 'utf-8'), c.final()]);
    return iv.toString('hex') + ':' + c.getAuthTag().toString('hex') + ':' + enc.toString('hex');
  }

  _dec(blob) { return reopened({}, (how) => this._decUnder(blob, how)); }
  _decUnder(blob, how) {
    const [iv, tag, data] = String(blob).split(':').map((s) => Buffer.from(s, 'hex'));
    const d = crypto.createDecipheriv('aes-256-gcm', this._key(how), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(data), d.final()]).toString('utf-8');
  }

  // Sanitized — NEVER includes key material. Subscription accounts add a
  // read-only identity probe (email/plan/loggedIn) from their creds dir.
  list() {
    let providerRows = [];
    let providersNotFor = [];
    try { providerRows = this._providerRows ? this._providerRows() || [] : []; } catch { providerRows = []; }
    try { providersNotFor = this._providersNotFor ? this._providersNotFor() || [] : []; } catch { providersNotFor = []; }
    return {
      providerRows,   // lane lg-providers U5: BESIDE `accounts`, never in it (the hub's account readers see records only)
      providersNotFor,   // row B-6631: the agents that could use such a key and may not, by the person's choice: a conversation saved with it is told why it cannot start
      keptSignIns: this.keptSignIns(),   // B-e381 (r4680): the kept sign-in folders still owed a wipe (id, harness, since, pools — no name)
      ...this._providersLockOf(),   // (r3886 (B), r3908 (2)) providersUnread (the store's words while HELD) or providersDamaged ({copy}: lifted EMPTY over torn bytes) — from the SAME fact the hub's refusal reads
      ...this._defaultsShown(), // defaultAccountId, defaultCodexAccountId, defaultAntigravityAccountId …
      defaultsSetBy: this._defaultsSaid(), // …and who chose each, and when (row B-6631)
      accounts: this._rowsOf(this._state.accounts),
      homeStorage: this.homeStorage(),   // slice 1b (r11393 (a)): per account-bound harness, one storage for the machine's own login and the named homes?
      tailsGen: this.tailsGen(),   // B-ee0a: the page reuses its read of the tails only for the same word
      ...(this.held() ? { held: this.held() } : {}),   // r2947 (3) / r3043: the accounts could not be read — never an empty list as a fact
    };
  }
  /** THE LIST'S ROWS for `accs`, from the kept display facts only (B-360d): no file is opened here */
  _rowsOf(accs) {
    let offerOnce = null;   // the guided door's offer, read once per roster (lane oat-add-door: oatShapeOffer)
    return accs.map((a) => {
        const type = this._acctType(a);
        const backend = this._acctBackend(a);
        const base = { id: a.id, name: publicNameOf(a), type, backend, source: a.source, originHost: a.originHost || null, note: a.note || null, hostLogins: a.hostLogins || null, createdAt: a.createdAt, localOnly: this._localOnlyClaudeSub(a), ...(/^pv-[a-z0-9][a-z0-9-]{0,63}$/.test(String(a.providerId || '')) && !builtInProviderOf(a.providerId) ? { providerId: a.providerId } : {}) /* this login is a third party's (model-providers accountProviderId): New Session never sends it the harness's own model */, ...(this._credsOf(backend)?.localOnly ? { hereOnly: true } : {}) /* its harness never sends a sign-in to another machine (antigravity): every list that names a machine says «this machine only» */, ...(a.serve ? { serve: { ...a.serve }, inPools: this.poolsWithMember(a.id).length > 0 } : {}) }; // inPools: a lapse's words differ for an account no pool lists (verify r2 ③)
        // POOLED FIRST, for every backend (2.369.18): the codex branch used to
        // run before this one, so a codex pool listed as a bare ChatGPT login
        // — no `pooled`/`current`/`memberOptions`/`auto` — and every client
        // surface (roster menu, switcher, New Session) plus the engine's
        // `type==='pooled' && a.auto` tick enumeration saw a pool with no
        // pool fields. Identity reads THROUGH the symlink via the member's
        // own auth reader; hot-switch support is the capability registry's
        // verdict (codex: 'impossible' — the client hides the toggle).
        if (type === 'pooled' && this.memberBoundPool(a)) {
          // B-4373 unit A: a member-bound pool has no folder and no current member — its row says whether any member is signed in
          const signed = (this.poolMembers(a.id) || []).length > 0;
          return { ...base, pooled: true, memberBound: true, facts: null, loggedIn: signed, email: null, subscriptionType: null, current: null, currentName: null, members: this._listedOf(a), memberOptions: this.poolMembersShown(a.id), setBy: this._poolSaid(a), auto: true, priority: [], hot: false, boundMove: a.boundMove === 'allow' ? 'allow' : 'ask' };   // B-4373 step 2 R1 (r13962): the row carries the pool's «When a conversation reaches its limit», so the dialog opens on it
        }
        if (type === 'pooled') {
          // B-360d: the KEPT facts of the pool's folder (its link and its current member's files, read off the loop) — no file here
          const d = this._displayOf(a);
          const cur = this._poolCurrentShown(a.id);
          const info = (d.state === 'read' && d.auth) || {};
          const curAcct = cur ? this.get(cur) : null;
          // loginState on a pool = its MEMBERS' worst (a pool has no login of
          // its own); the row names the member that earned it so the user can
          // act without opening the pool's Members dialog.
          return { ...base, pooled: true, facts: this._factsOf(d), loggedIn: d.state === 'read' ? !!info.loggedIn : null, email: info.email || null, subscriptionType: info.subscriptionType || null, current: cur, currentName: curAcct?.name || null, members: this._listedOf(a), memberOptions: this.poolMembersShown(a.id), auto: true, priority: Array.isArray(a.priority) ? a.priority.slice() : [], setBy: this._poolSaid(a), placement: Array.isArray(a.priority) && a.priority.length ? 'priority' : 'automatic', hot: !!a.hot, crossProvider: a.crossProvider === 'allow' ? 'allow' : 'never', billedLastResort: a.billedLastResort === 'never' ? 'never' : 'allow', fallbackProviders: this.fallbackListRowsOf(a.id), fallbackStatus: (() => { try { const r = this._fallbackStatusOf ? this._fallbackStatusOf(a.id) : null; return Array.isArray(r) && r.length ? r : null; } catch { return null; } })(), currentProvider: cur ? this._providerBrief(this.memberProviderOf(cur)) : null, hotSupported: capsOf(backend).hotSwitch === 'verified', supported: !this._credsOf(backend).keychainSensitive || this.poolSupported(), loginState: this.poolLoginStateShown(a.id) };
        }
        if (type === 'subscription') {
          // ONE branch for every harness (S2): the descriptor's parseAuth reads
          // the account dir; authMode rides only where the reader reports it
          // (codex), long-lived-token meta only where the harness has one.
          // a.email = manual backfill (setEmail) for dirs whose login never
          // wrote the identity file; the dir's own identity wins when present.
          const d = this._displayOf(a);   // B-360d: the folder's KEPT facts — no file is opened here
          const info = this._signInAnswer(a, () => (d.state === 'read' && d.auth) || {});   // r4200: an asking row's line reads signed out, as every read does
          // loginState (2026-09-07): the LOGIN SESSION's own deadline, so every
          // surface can warn BEFORE the refresh fails instead of after a dead
          // turn. 'unknown' where the harness declares no reader.
          const row = { ...base, facts: this._factsOf(d), loggedIn: d.state === 'read' ? !!info.loggedIn : null, email: info.email || a.email || null, emailDeclared: !info.email && !!a.email, subscriptionType: info.subscriptionType, ...(info.rateLimitTier ? { rateLimitTier: info.rateLimitTier } : {}), loginState: this._loginStateShown(a), ...(info.authMode !== undefined ? { authMode: info.authMode } : {}), ...(this._credsOf(backend).longLivedToken ? this._oatMeta(a) : {}), ...(a.reloginAsk ? { reloginAsk: reloginSidesOf(a.reloginAsk) } : {}), ...this._reloginDoneShown(a), ...this._leavingShown(a.id) };   // the held sign-in's question (row B-87fd identity unit 3): the two addresses a line of the list shows anyhow, never an id
          if (row.oat) { const door = this._oatFileDoor(a, row.loginState); if (door) row.oatFile = door; }
          // THE QUOTA PROBE (lane auto-cli-oat-unprobeable): the SAME verdict the auto-cli loop and the probe door read, off
          // the row's own facts — an oat-only row is probed through the token in its folder when the token carries
          // user:profile (`oatScopes`, the recorded shape — no secret) and the hub's CLI is measured with it (`oatCli`,
          // oatFileCaps); else the row names the fact that failed and says it refreshes when a session uses it — + the
          // last failed probe's reason
          if (row.oat) {
            row.oatScopes = a.oatShape && Array.isArray(a.oatShape.scopes) ? a.oatShape.scopes.filter((x) => typeof x === 'string').slice(0, 20) : [];
            // THE SHAPE'S PROVENANCE (lane oat-add-door): whose word the row's subscription type is — a sign-in's or the person's
            // (typeless = «先不选») — and a choice a sign-in replaced (its words for 7 days); no secret in any of it
            const sh = storedShapeOf(a.oatShape);
            if (sh) row.oatShape = { source: a.oatShapeSource === 'person' ? 'person' : 'login', at: Number(a.oatShapeAt) || null, type: sh.subscriptionType || null, tier: sh.rateLimitTier || null, typeless: !!sh.typeless };
            // NO TYPE YET (acceptance r1 MUST 1): the roster's words name the guided door — `oatChoose`: way ② offered on this hub
            const nf = this._oatFileFacts.get(a.id);
            if (nf && (nf.reason || nf.verdict) === 'no-scopes') { if (offerOnce === null) offerOnce = this.oatShapeOffer().choices.length > 0; row.oatChoose = offerOnce; row.loginState = { ...(row.loginState || {}), oatNoType: true, oatChoose: offerOnce }; }
            const rp = a.oatShapeReplaced;
            if (rp && Number(rp.at) > Date.now() - 7 * 86400e3) row.oatShapeReplaced = { at: Number(rp.at), type: (rp.was && rp.was.subscriptionType) || null, tier: (rp.was && rp.was.rateLimitTier) || null, typeless: !!(rp.was && rp.was.typeless) };
            const caps = this.oatFileCaps();
            row.oatCli = { cli: caps.cli, measured: !!caps.ok };
          }
          const refusedAt = this._signInRefusedAt ? this._signInRefusedAt(a.id) : null; if (refusedAt) row.signInRefused = { at: refusedAt };   // row B-8764
          if (a.neverSignedIn === true && row.loggedIn === false) row.neverSignedIn = true;   // row B-6631: its menu goes on with its first sign-in
          const pe = probeEligibility(row, { quotaProbe: capsOf(backend).quotaProbe });
          if (pe) row.probeEligibility = pe;
          const pr = probeRecordOf(a.probe);
          if (pr) row.probe = pr;
          return row;
        }
        if (this._keyGone && a.keyEnc) base.keyFile = { code: this._keyGone.code.replace('unreadable:malformed', 'malformed'), file: path.basename(this._keyFile) };
        return base;   // NO key tail (B-ba7d, the owner's decision 2026-11-18): this list and its push reach every client and every agent-readable mirror — the person's read is keyTails() (POST /api/accounts/tails)
    });
  }
  /** …and what was answered, while it is said (2.369.468): the answer, the new sign-in's address, the row that was made */
  _reloginDoneShown(a) { const d = this._reloginDoneOf(a), into = d && d.into ? this.get(d.into) : null; return d ? { reloginDone: { ...reloginSidesOf(d.asked || {}), at: d.at, answer: d.answer, ...(into ? { into: { id: into.id, name: publicNameOf(into) } } : {}) } } : {}; }
  /** ONE row by its id (B-360d: the callers that built a whole list for one row) — null = no such account */
  rowOf(id) { const a = this.get(id); return a ? this._rowsOf([a])[0] : null; }
  // ── B-360d: the display facts (src/account-display-facts.js) ─────────────
  /** account `a`'s folder's kept facts — a folder not read yet, or read longer ago than the stated age, is asked of the keeper
   *  (off the loop) and the caller goes on with what is kept: { state: 'read', at, auth, target, rd } | { state: 'unread' } |
   *  { state: 'unreadable', at, reason } */
  _displayOf(a) {
    if (this._decideSince != null) return this._factsSince(a, this._decideSince);   // the decision road's rows (decisionList / decisionRowOf)
    const dir = this._acctDir(this._acctBackend(a), a.id);
    if (this._display.stale(dir, this._displayMaxAgeMs)) this._displayRead(a);
    return this._display.get(dir);
  }
  _displayFilesOf(a) { const be = this._acctBackend(a), creds = this._credsOf(be), dir = this._acctDir(be, a.id); return { creds, dir, files: typeof creds.displayFiles === 'function' ? creds.displayFiles(dir) : [], keep: typeof creds.displayKeep === 'function' ? creds.displayKeep : null, ident: typeof creds.folderIdentityOf === 'function' ? creds.folderIdentityOf : null }; }
  /** what a keeper parses of a folder: the harness's own parse, and beside it the piece that tells this sign-in from another one (`creds.signInMark`, row B-8764: Codex's too), under the
   *  name of which only a fingerprint is ever kept (src/account-display-facts.js `land`, `anotherSince`) */
  _displayParse(creds, dir) {
    if (typeof creds.signInMark !== 'function') return (rd) => creds.parseAuth(dir, rd);
    return (rd) => { const said = creds.parseAuth(dir, rd); let is = null; try { is = creds.signInMark(rd.json(path.join(dir, creds.authFile))); } catch { is = null; } return { ...said, accessToken: is }; };
  }
  _displayRead(a, { after = 0, ensure = false, urgent = false } = {}) {
    try {
      const { creds, dir, files, keep, ident } = this._displayFilesOf(a);
      const p = this._display[ensure ? 'ensure' : 'refresh'](dir, files, this._displayParse(creds, dir), { link: this._acctType(a) === 'pooled', after, keep, urgent, identity: ident ? (rd) => ident(dir, rd, { tied: this._tiedFn(a.id, { seed: this._acctType(a) === 'subscription' }) }) : null });
      p.catch(() => { });
      return p;
    } catch { return Promise.resolve(null); }
  }
  _displayAll() { for (const a of this._state.accounts) { const ty = this._acctType(a); if (ty === 'subscription' || ty === 'pooled') this._displayRead(a); } }
  /** A WRITER THAT KNOWS THE FACTS SETS THEM IN ITS OWN STEP (主开发 r1217): a person's own sign-in or re-authorisation has just
   *  parsed this folder through run-reads — the same run's answers seed the kept facts, so the next list shows the row at once;
   *  an off-loop read then only confirms */
  _displaySeed(a) {
    // the confirming read starts AFTER the seed (a read already in flight began before the act: it never overwrites the seed)
    try { const { creds, dir, files, keep, ident } = this._displayFilesOf(a); this._display.seed(dir, files, this._displayParse(creds, dir), RR, { keep, identity: ident ? (rd) => ident(dir, rd, { tied: this._tiedFn(a.id, { seed: this._acctType(a) === 'subscription' }) }) : null }); this._displayRead(a, { after: this._display.clock() }); } catch { }
  }
  /** the switch: the pool's folder now shows `subId`'s files — seeded from the member the switch has just checked, target set */
  _displaySeedPool(pool, subId) {
    try {
      const m = this.get(subId); if (!m) return;
      const { creds, dir: mdir, files, keep, ident } = this._displayFilesOf(m);
      this._display.seed(this._acctDir(this._acctBackend(pool), pool.id), files, this._displayParse(creds, mdir), RR, { target: subId, keep, identity: ident ? (rd) => ident(mdir, rd, { tied: this._tiedFn(m.id) }) : null });
      this._displayRead(pool, { after: this._display.clock() });
    } catch { }
  }
  /** a removal: the folder's kept facts go with it */
  _displayForget(a) { try { this._display.drop(this._acctDir(this._acctBackend(a), a.id)); } catch { } }
  /** every display read in flight landed (the suites' ONE seam; a clean shutdown) */
  displaySettled() { return this._display.settled(); }
  /** row B-6631: a look found a sign-in in the folder of an account whose record says that nobody ever signed in on it (another hand did, not the press): it is somebody's from here on */
  _firstSeen(folder) {
    const a = (this._state.accounts || []).find((x) => x.neverSignedIn === true && this._acctDir(this._acctBackend(x), x.id) === folder); if (!a) return;
    const d = this._display.get(folder); if (d && d.auth && d.auth.loggedIn === true) { delete a.neverSignedIn; this._save(); }
  }
  /** how many times a folder's kept facts LANDED changed (read or found unreadable) in this run — a memo built over the kept facts
   *  (the pool engine's identity groups, 主开发 r3680) is dropped when it moves */
  landedEpoch() { return this._landedN || 0; }
  /** the store's OWN file door (built only when none was handed: a suite, a tool) is ended — its worker goes (round wldn7whag) */
  close() { for (const off of this._keepsOff || []) off(); const d = this._ownDoor; this._ownDoor = null; try { if (d && typeof d.close === 'function') d.close(); } catch { } try { this._hold && this._hold.stop(); } catch { } }
  /** ask a folder again now — a suite that wrote a sign-in file itself (the ONE seam, then displaySettled) */
  displayRefresh(id) { const a = this.get(id); if (a) this._displayRead(a, { after: this._display.clock() }); return this._display.settled(); }   // a read that started before the suite's own write is chained once
  /** a landed read that changed what is kept: ONE broadcast for the landings of 100 ms (a start lands many folders together) */
  // ── slice 1b (主开发 r11393 (a)): THE STORAGE FACT, per ACCOUNT-BOUND harness (its accounts are HOME roots under the hub — the
  // creds name their folder — and its machine's own login is the hub's home): read OFF the loop through the file door (a stat
  // with its deadline a call, the nearest folder that stands, up), KEPT, and read again by ONE rule: the first list that finds no
  // reading, or one older than STORAGE_MAX_AGE_MS (a reading not had: STORAGE_RETRY_MS), starts ONE read and answers from what is
  // kept — it never waits on it. Only while the store holds an account of that harness (none: no move to offer). A reading that
  // failed or passed its deadline is NOT READ ('unread'): the page offers the targets as before and the judge refuses by name at
  // a press. → { [harness]: 'same' | 'other' | 'unread' }
  homeStorage() {
    const out = {};
    for (const h of listHarnesses()) {
      const sub = h && h.store && h.store.accountBound === true && h.creds && h.creds.subsDirName;
      const home = sub && typeof h.creds.sharedHome === 'function' && typeof h.creds.authFile === 'string' ? h.creds.sharedHome() : null;
      if (!home || !(this._state.accounts || []).some((a) => this._acctBackend(a) === h.id)) continue;
      let s = this._storage.get(h.id);
      if (!s) this._storage.set(h.id, (s = { read: false, at: 0, named: null, machine: null, inflight: false }));
      const v = s.read ? storageVerdictOf(s.named, s.machine) : 'unread';
      if (!s.inflight && (!s.read || Date.now() - s.at > (v === 'unread' ? STORAGE_RETRY_MS : STORAGE_MAX_AGE_MS))) this._readHomeStorage(s, path.join(this._dataDir, sub), path.dirname(path.join(home, h.creds.authFile)), v);   // the store's FOLDER (its sign-in file never touched)
      out[h.id] = v;
    }
    return out;
  }
  _readHomeStorage(s, namedDir, machineStore, before) {
    s.inflight = true;
    const devUp = async (p) => {   // the device of the nearest folder that stands, up from p — null: a failure or a deadline
      const sf = this._door();
      if (!sf) return null;
      for (let d = p; ; d = path.dirname(d)) {
        try { const st = await sf.call('stat', { path: d }, { timeoutMs: STORAGE_TIMEOUT_MS }); return st && Number.isFinite(st.dev) ? st.dev : null; }
        catch (e) { if (!e || (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') || d === path.dirname(d)) return null; }
      }
    };
    const land = (named, machine) => {
      Object.assign(s, { read: true, at: Date.now(), named, machine, inflight: false });
      if (storageVerdictOf(named, machine) !== before) this._notifyRowsSoon();   // the push carries the new word
    };
    Promise.all([devUp(namedDir), devUp(machineStore)]).then(([n, m]) => land(n, m), () => land(null, null));
  }
  _notifyRowsSoon() {
    if (this._rowsSoon) return;
    this._rowsSoon = true;
    const t = setTimeout(() => { this._rowsSoon = false; try { this._onChange(this.list()); } catch { } }, 100);   // a start's landings, ~100 ms apart at most, ride one push
    if (t.unref) t.unref();
  }
  // ── B-360d: THE DECISION ROAD over the kept facts (主开发 r1221 / r1231) ──────────────────────────────────────────────────────
  // DISPLAY reads list() / rowOf() (kept facts, three states). A DECIDER reads these: the facts count only when the snapshot
  // that read or confirmed them started at or after its bound — a timer decider awaits signinFactsSettled first, a person's act
  // asks it with withinMs 0 (read now), a per-record one asks signinFacts without a wait. «unknown» DECIDES NOTHING.
  _decideSinceOf(opts) { return opts && Number.isFinite(opts.since) ? opts.since : Date.now() - (opts && Number.isFinite(opts.withinMs) ? opts.withinMs : DECIDE_WITHIN_MS); }
  /** account `a`'s kept facts as a decider may use them (read or unreadable since `since`, else «unread»); a confirmation is asked
   *  behind once the kept one is older than half the bound (the next ask finds it) */
  _factsSince(a, since) {
    const dir = this._acctDir(this._acctBackend(a), a.id), half = (Date.now() + since) / 2;
    if (!this._display.askedSince(dir, half)) this._displayRead(a, { after: half, ensure: true });
    const d = this._display.get(dir);
    return (d.state === 'read' || d.state === 'unreadable') && d.from >= since ? d : { state: 'unread' };
  }
  /** THE DECISION ACCESSOR (sync): { state: 'read', auth, at, from, target } when confirmed within the bound (`opts.since`, an
   *  instant, or `opts.withinMs`, default DECIDE_WITHIN_MS) — else { state: 'unknown', why: 'not-read-yet' | 'unreadable', reason }.
   *  `since: 0` = the KEPT facts at ANY age: 'not-read-yet' only for a folder this run has never landed (the engine's identity
   *  groups ask it so — «landed» is landed once, 主开发 r3311 MUST 1); it asks no confirmation of its own */
  signinFacts(id, opts = {}) {
    const a = this.get(id), ty = a ? this._acctType(a) : null;
    if (ty !== 'subscription' && ty !== 'pooled') return { state: 'unknown', why: a ? 'no-sign-in' : 'no-account' };
    const d = this._factsSince(a, this._decideSinceOf(opts));
    if (d.state === 'read') return { state: 'read', auth: d.auth || {}, at: d.at, from: d.from, target: d.target || null };
    return { state: 'unknown', why: d.state === 'unreadable' ? 'unreadable' : 'not-read-yet', ...(d.reason ? { reason: d.reason } : {}) };
  }
  /** THE DECISION ACCESSOR (async): the named accounts' folders (default every sign-in account) confirmed OFF the loop — a snapshot
   *  started at or after (the ask − withinMs; 0 = a person's act: read now), awaited, each ask bounded by the file door's deadline
   *  and the whole by `boundMs` when given (a person's act) — → { since, facts: Map(id → signinFacts) }; pass `since` on to
   *  decisionList / decisionRowOf / decisionLoginStateOf */
  async signinFactsSettled(ids = null, { withinMs = DECIDE_WITHIN_MS, boundMs = 0, urgent = false } = {}) {
    // withinMs 0 = a read that starts AFTER this ask: the keeper's strictly increasing stamp (a write and the ask can share a ms)
    const since = withinMs > 0 ? Date.now() - withinMs : this._display.clock();
    const accs = (Array.isArray(ids) ? ids.map((id) => this.get(id)) : this._state.accounts)
      .filter((a) => a && (this._acctType(a) === 'subscription' || this._acctType(a) === 'pooled'));
    const all = Promise.all(accs.map((a) => this._displayRead(a, { after: since, ensure: true, urgent })));
    // A PERSON'S ACT WAITS ON WHAT IT NEEDS, BOUNDED (round wldn7whag): `boundMs` — the folders not landed by then answer
    // «unknown» (the act says what it could not compare); a timer's settle has no bound but the door's own deadlines
    if (boundMs > 0) { let t = null; await Promise.race([all, new Promise((r) => { t = setTimeout(r, boundMs); if (t.unref) t.unref(); })]); clearTimeout(t); }
    else await all;
    const facts = new Map();
    for (const a of accs) facts.set(a.id, this.signinFacts(a.id, { since }));
    return { since, facts };
  }
  /** A PERSON'S ACT: the named folders read NOW (a read that starts after the ask), the wait bounded by PERSON_BOUND_MS — what did
   *  not land by then answers «unknown» and the act says it could not compare (round wldn7whag) */
  signinFactsNow(ids) { return this.signinFactsSettled(ids, { withinMs: 0, boundMs: PERSON_BOUND_MS, urgent: true }); }
  /** the list's rows as a DECIDER reads them: the same rows over the decision road's facts (a row not confirmed since the bound
   *  carries facts { state: 'unread' } and no sign-in field) */
  decisionList(opts = {}) { const was = this._decideSince; this._decideSince = this._decideSinceOf(opts); try { return this.list(); } finally { this._decideSince = was; } }
  decisionRowOf(id, opts = {}) { const was = this._decideSince; this._decideSince = this._decideSinceOf(opts); try { return this.rowOf(id); } finally { this._decideSince = was; } }
  /** loginStateOf on the decision road — null = unknown (decides nothing: no notice, no retraction) */
  decisionLoginStateOf(id, now = Date.now(), opts = {}) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription') return null;
    const was = this._decideSince; this._decideSince = this._decideSinceOf(opts);
    try { return this._displayOf(a).state === 'read' ? this._loginStateShown(a, now, opts) : null; } finally { this._decideSince = was; }
  }
  /** the kept facts' reader of account `id`'s folder (run-reads' shape, scrubbed) — null = not read yet / unreadable: no claim */
  displayReaderOf(id) { const a = this.get(id); if (!a) return null; const d = this._displayOf(a); return d.state === 'read' ? d.rd : null; }
  /** THE IDENTITY RECORD of row `id` (row B-87fd unit 2, src/account-identity.js): its harness, the address the person declared
   *  (setEmail) and WHO its folder is signed in as (the harness's folderIdentityOf, read off the loop with the kept facts), on the
   *  DECISION ROAD — confirmed within the bound like signinFacts (`opts.since` / `opts.withinMs`) — or null: no sign-in folder of
   *  its own (a pool, an API key, a gone row), not read within the bound, unreadable — no claim (sameAccount answers «unproven»).
   *  Built at each ask, held by nobody: a seat's or an organisation's id stays in memory — never in a row, a push or a journal
   *  line (r1477) */
  identityRecordOf(id, opts = {}) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription' || this.signinFacts(id, opts).state !== 'read') return null;
    const be = this._acctBackend(a);
    const rec = accountIdentity.identityRecordOf({ harness: be, declared: a.email || null, auth: this._display.identityOf(this._acctDir(be, a.id)) });
    return rec ? { ...rec, tie: this._tieKindOf(id) } : rec;   // r3022 (2)(d): a SEEDED tie is told apart from a proven one
  }
  /** WHOSE ROW IT IS, as far as anybody knows (.469) → { rec, here, unread }. `here` = signed in here: then the row is the account of the sign-in it holds, `rec` = who that names, or null where it names nobody (a pasted
   *  token, a lost config); what was proved completes it only while it is that very sign-in (a /login inside a conversation puts another one there, beside the old config and the old proof), or where our own long-lived token, which was made for this row, stands in its place. Not signed in here: what the
   *  config beside its ended sign-in names, what is remembered of it, and who its folder on a paired computer is (`there`: a record), where they agree. `unread` = its folder was not read: nothing is known of it */
  _whoseRow(id, { there = null, ...opts } = {}) {
    const a = this.get(id), f = this.signinFacts(id, opts); if (!a || f.state !== 'read') return { rec: null, here: true, unread: true };
    const here = !!(f.auth && f.auth.loggedIn), be = this._acctBackend(a), own = here ? this.identityRecordOf(id, opts) : null;
    if (here) return { rec: accountIdentity.agreedRecord([own && own.address ? own : null, a.loginTie && (f.auth.oatFile || this._loginOf(this.subDir(id)) === a.loginTie.rte) ? this._rememberedOf(id) : null]), here };
    const last = typeof this._credsOf(be).folderLastLoginOf === 'function' ? this._folderNames(id) : null;
    return { rec: accountIdentity.agreedRecord([there, last && accountIdentity.identityRecordOf({ harness: be, declared: a.email || null, auth: last }), this._rememberedOf(id)]), here };
  }
  /** ARE TWO ROWS THAT BEAR ONE ADDRESS ONE ACCOUNT (a door that found them by it: a new account that is added, a folder on a paired computer)? One address may stand in two organizations, and a row made of two
   *  accounts loses the sign-in of one and bills the other. Asked of whose each row is (`_whoseRow`), by the ONE comparison → 'same' | 'different' | 'may' | 'unknown':
   *    'may'      nobody can tell, and nothing speaks against it: one of them is not signed in here (it goes by its word, as ever), or `loose` and both sign-ins name the address and neither an organization
   *    'unknown'  nobody can tell, and something does: both are signed in here, a row's word vouches for nobody (`wordShared`), its witnesses differ, a folder was not read, or a row asks about a new sign-in: that is
   *               the person's to say. `there`: { row id → the record of its folder on a paired computer }. `opts`: as identityRecordOf */
  rowsAreOne(x, y, { loose = false, there = null, ...opts } = {}) {
    const a = this.get(x), b = this.get(y); if (!a || !b || a.reloginAsk || b.reloginAsk) return 'unknown';
    const p = this._whoseRow(x, { ...opts, there: there && there[x] }), q = this._whoseRow(y, { ...opts, there: there && there[y] }), v = p.unread || q.unread ? null : accountIdentity.sameAccount(p.rec, q.rec);
    if (v === 'same' || v === 'different') return v;
    if (!v || a.wordShared || b.wordShared || (p.rec && p.rec.conflict) || (q.rec && q.rec.conflict)) return 'unknown';
    return !p.here || !q.here || (loose && p.rec && q.rec && !p.rec.org && !q.rec.org) ? 'may' : 'unknown';
  }
  /** …and WHICH of `rows` is row `id`'s account → { one, sure, apart }: the one that surely is, else the one that may be where there is no other row of that address at all (of two nobody can tell which, and one that
   *  is surely another shows that the address has more than one: a wrong guess moves money, a row too many costs a press). `apart`: where it is none of them, each with the reason, `why`: 'different' | 'unknown' */
  rowOfAccount(id, rows, opts = {}) {
    const says = rows.map((x) => [x, this.rowsAreOne(id, x.id, opts)]), sure = says.find(([, v]) => v === 'same') || null, one = sure || (says.length === 1 && says[0][1] === 'may' ? says[0] : null);
    return { one: one ? one[0] : null, sure: !!sure, apart: one ? [] : says.map(([x, v]) => ({ id: x.id, name: x.name, why: v === 'different' ? v : 'unknown' })) };
  }
  /** whose row `id` is, as a start reads it → the record | null (a folder not read since the hub started is read now) */
  _whoHere(id, opts = { withinMs: RELOGIN_BEFORE_TTL_MS }) { const a = this.get(id), be = this._acctBackend(a), who = this._whoseRow(id, opts); return who.unread ? accountIdentity.identityRecordOf({ harness: be, declared: a.email || null, auth: this._shippedAs(be, id) }) : who.rec; }
  /** …and a sign-in on a paired computer, by what that computer says of it, against it → sameAccount's word */
  _isWho(id, { address, org = null }, opts) { return accountIdentity.sameAccount(this._whoHere(id, opts), accountIdentity.identityRecordOf({ harness: this._acctBackend(this.get(id)), auth: { email: address, orgId: org } })); }
  /** IS THE LOGIN OF A PAIRED COMPUTER, which bears row `id`'s address, that row's account (.469)? Where that computer names its organization and the row's is known, the comparison says so; else by the address, as
   *  ever, and never where another row here bears it too that is not surely this account: one of the two would run, and be counted, on the other's sign-in; nor where the person said once that a sign-in of that address
   *  is another account, or the hub saw it (`addressShared`: a «no» about somebody else's address says nothing of this one), whether or not its row stands still. `opts`: as identityRecordOf, by the facts kept lately */
  _isLoginThere(id, { address, org = null }, opts = { withinMs: RELOGIN_BEFORE_TTL_MS }) {
    const a = this.get(id); if (!a || a.reloginAsk) return false;   // (a row that asks starts nothing, there neither)
    const be = this._acctBackend(a), v = this._isWho(id, { address, org }, opts);
    if (v !== 'unproven') return v === 'same';
    if (a.addressShared) return false;
    const bears = (x) => { const d = this._display.get(this._acctDir(be, x.id)), said = d.state === 'read' && d.auth && !d.auth.oatFile && d.auth.email; return String(said || reloginWordOf(x) || '').trim().toLowerCase() === address; };
    return !this._state.accounts.some((x) => x.id !== id && this._acctType(x) === 'subscription' && this._acctBackend(x) === be && bears(x) && this.rowsAreOne(id, x.id, opts) !== 'same');
  }
  /** the facts a row carries: { state: 'read', at } | { state: 'unread' } | { state: 'unreadable', at, reason } */
  _factsOf(d) { return d.state === 'read' ? { state: 'read', at: d.at } : d.state === 'unreadable' ? { state: 'unreadable', at: d.at, reason: d.reason } : { state: 'unread' }; }
  /** loginStateOf's display twin: the harness's own reader over the KEPT, scrubbed snapshot, its clock the caller's; a folder
   *  not read (or unreadable) is LOGIN_UNKNOWN — «no claim», which every consumer treats as «do not block», never «expired» */
  _loginStateShown(a, now = Date.now(), opts = {}) {
    try {
      if (!a) return LOGIN_UNKNOWN(now);
      const type = this._acctType(a);
      if (type === 'pooled') return this.poolLoginStateShown(a.id, now);
      if (type !== 'subscription') return LOGIN_UNKNOWN(now);
      const fn = this._credsOf(this._acctBackend(a))?.loginState;
      if (typeof fn !== 'function') return LOGIN_UNKNOWN(now);
      const d = this._displayOf(a);
      if (d.state !== 'read') return { ...LOGIN_UNKNOWN(now), facts: d.state, ...(d.reason ? { factsReason: d.reason } : {}) };
      const info = fn(this._acctDir(this._acctBackend(a), a.id), now, d.rd);
      return opts && opts.slot ? info : withOat(info, this._oatFact(a), now);
    } catch { return LOGIN_UNKNOWN(now); }
  }
  /** _placeable's display twin (the member a pool's dialog offers): the same rule over the kept facts; a member not read yet is
   *  offered, its row saying so — never dropped as «signed out» */
  _placeableShown(x) {
    if (leavingHow(this, x.id)) return false;
    const d = this._displayOf(x);
    if (d.state !== 'read') return true;
    const info = d.auth || {};
    if (!info.loggedIn) return false;
    if (!info.oatFile) return true;
    if (this.oatCheckOf(x.id)?.state === 'mismatch' || !holdsToken(this, x)) return false;
    const c = this.oatFileCaps();
    return !c.known || c.ok;   // the same rule as _placeable's, its own spelling (that line is a mutant anchor of test-oat-materialize)
  }
  /** poolMembers' display twin */
  poolMembersShown(id) {
    const a = this.get(id);
    const be = this._acctBackend(a) || 'claude';
    const all = this._state.accounts.filter((x) => this._acctBackend(x) === be && this._acctType(x) === 'subscription');
    const own = this._listedOf(a), wanted = own ? all.filter((x) => own.includes(x.id)) : all;
    return wanted.filter((x) => this._placeableShown(x)).map((x) => ({ id: x.id, name: x.name, provider: this._providerBrief(this.memberProviderOf(x.id)), facts: this._factsOf(this._displayOf(x)) }));
  }
  /** poolCurrent's display twin: the pool's default link as this hub knows it (the links' keeper), before anything told it the pool folder's kept facts */
  _poolCurrentShown(id) {
    const a = this.get(id); if (!a) return null;
    if (this.memberBoundPool(a)) return null;   // B-4373: no link, no current member to show
    const kept = this._decideSince == null ? this._links.shown(id, '') : undefined;   // B-54e3 U1c: ONE keeper of a pool's default link; the decision road's rows go on asking the folder read for them
    if (kept !== undefined) return kept && this.get(kept) ? kept : null;
    const d = this._displayOf(a);
    return d.state === 'read' && d.target && this.get(d.target) ? d.target : null;
  }
  /** _poolLoginCandidates' display twin */
  _poolLoginCandidatesShown(poolId) {
    const a = this.get(poolId);
    const explicit = this._listedOf(a);
    const out = new Map();
    if (explicit) {
      const be = this._acctBackend(a);
      for (const x of this._state.accounts) {
        if (this._acctBackend(x) !== be || this._acctType(x) !== 'subscription') continue;
        if (explicit.includes(x.id)) out.set(x.id, { id: x.id, name: x.name });
      }
    } else {
      for (const m of this.poolMembersShown(poolId)) out.set(m.id, { id: m.id, name: m.name });
    }
    const cur = this._poolCurrentShown(poolId);
    if (cur && !out.has(cur)) {
      const c = this.get(cur);
      if (c && this._acctType(c) === 'subscription') out.set(cur, { id: cur, name: c.name });
    }
    return [...out.values()];
  }
  /** (B-ba7d) the name an account is SHOWN by (publicNameOf) — null for an unknown id */
  nameShownOf(id) { const a = this.get(id); return a ? publicNameOf(a) : null; }
  /** THE KEY TAILS — THE PERSON'S READ ONLY (B-ba7d, the owner's decision 2026-11-18 14:48 PT): every API-key account's tail and the
   *  CLI's own primary key's, answered ONLY through POST /api/accounts/tails behind the person verdict (src/routes/account-tails.js);
   *  list(), cliPrimaryKey() and the accounts-updated push carry none. A provider's tail is the provider list's (POST
   *  /api/providers/list, the same verdict). → { accounts: { [id]: tail }, cliKey: tail | null } */
  keyTails() {
    const accounts = {};
    for (const a of this._state.accounts) if (a && a.tail && this._acctType(a) === 'api') accounts[a.id] = String(a.tail);
    return { accounts, cliKey: this._cliPrimaryTail() };
  }
  /** the CLI's own primary API key's tail (~/.claude.json primaryApiKey) — null when none; never answered beside the list */
  _cliPrimaryTail() {
    let tail = null;
    try {
      const pk = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude.json'), 'utf-8'))?.primaryApiKey;
      tail = typeof pk === 'string' && /^sk-ant-/.test(pk) ? pk.slice(-8) : null;
      this._noteCliTail(tail);
    } catch (e) { tail = null; if (e && e.code === 'ENOENT') this._noteCliTail(null); }   // a torn or unreadable file is no sight (moves nothing)
    return tail;
  }

  // ── Subscription accounts (each = its own securestorage creds dir) ──

  // Allocate an empty account + dir. The OAuth login happens in an interactive
  // terminal through vibespace-claude-subscription-login.mjs; the caller
  // watches for the creds/status file, then calls finalizeSubscription.
  *creating({ name, signinPending = false } = {}, also = null) {   // `also(list)`: what lands with the row, or not at all
    this._refuseWhileHeld();   // r2947 (2) / r3043: an adding or changing act over a list that could not be read is refused by name
    const id = 'sub-' + crypto.randomBytes(6).toString('hex');
    fs.mkdirSync(this.subDir(id), { recursive: true, mode: 0o700 });
    this._seedConfigDir(this.subDir(id));
    const a = { id, name: String(name || '').trim().slice(0, 60) || 'Subscription', type: 'subscription', source: 'login', createdAt: Date.now(), ...(signinPending ? { signinPending: Date.now() } : {}) };
    // 主开发 r3977 (3): A NEW MEMBER's ROW is on disk before its folder can receive a login (the login's split road moves a real login
    // into it right after); a landing that fails leaves no row, and its empty folder goes, said by name
    try { yield { why: 'the new account', change: (list) => { list.accounts.push({ ...a }); if (also) also(list); } }; }
    catch (e) { try { fs.rmSync(this.subDir(id), { recursive: true, force: true }); } catch { } throw e; }
    this._displaySeed(this.get(id));   // B-360d: the writer made this folder — its facts set in the same step (the row says «not signed in», never «not read yet»)
    this._notify();
    return { id, dir: this.subDir(id) };
  }

  // THE SIGN-IN CARD'S ROW (lane door-signin-fixes, the verify's debris): every
  // «Sign in with Claude» / «Try again» used to push a NEW «Subscription» row, so
  // each failed attempt left one that never logged in. The card's row is MARKED
  // `signinPending` (cleared by finalize once it logs in); the next attempt
  // REUSES an idle marked row (`busy` = a sign-in is running on it), and
  // src/server/claude-signin.js sweeps a marked row past the sign-in TTL.
  // lane signin-card-real-screen (the fleet pods: 2–3 presses on a card stuck at «starting» left 2–3 rows): a row
  // whose sign-in is RUNNING (`busy`) is JOINED by the next press — one login run per account, never a second row
  *signingIn({ busy = () => false } = {}) {
    // B-403e LOOK-AGAIN reads: a row handed to a sign-in is still not signed in — asked of the mount itself, never the run's answer
    const running = this._state.accounts.find((a) => a.signinPending && this._acctType(a) === 'subscription' && busy(a.id) && !this._lookAgain(a.id).loggedIn);
    if (running) return { id: running.id, dir: this.subDir(running.id), reused: true, joined: true };
    const idle = this._state.accounts.find((a) => a.signinPending && this._acctType(a) === 'subscription' && !busy(a.id) && !this._lookAgain(a.id).loggedIn);
    if (idle) return { id: idle.id, dir: this.subDir(idle.id), reused: true };
    return yield* this.creating({ signinPending: true });
  }
  pendingSignins() { return this._state.accounts.filter((a) => a.signinPending && this._acctType(a) === 'subscription').map((a) => ({ id: a.id, signinPending: a.signinPending })); }
  /** Remove a marked row that never logged in — never one that did, a pool lists by name, or a harness default. */
  discardPendingSignin(id) {
    const a = this.get(id);
    if (!a || !a.signinPending || this._acctType(a) !== 'subscription' || this._lookAgain(id).loggedIn) return false;   // B-403e: look again before the row's folder goes
    if (a.keyEnc || a.oatEnc) return false;   // a row that holds a sign-in is a person's to remove (and this sweep waits for no landing)
    if (this._state.accounts.some((p) => this._acctType(p) === 'pooled' && Array.isArray(p.members) && p.members.includes(id))) return false;
    if (this._defaultIdFields().some((f) => this._state[f] === id)) return false;
    this._atOnce(this.removing(id));   // (a row with no sign-in: no landing is waited for)
    return true;
  }

  // Read-only parse of a subscription account's creds. NEVER writes/refreshes
  // (rotation would break the account, issue #20). Returns loggedIn + identity
  // + the access token IF currently valid (for the usage poll).
  readSubCreds(id) { return this._signInAnswer(this.get(id), () => this._credsOf('claude').parseAuth(this.subDir(id))); }   // the parser lives on the claude harness descriptor (S2); WHILE A ROW ASKS IT READS SIGNED OUT (_signInAnswer, the one rule: a spawn refuses «not logged in», the pool places nothing on it)
  /** A LOOK-AGAIN READ (B-403e): the member's sign-in folder asked of the mount ITSELF — never the synchronous run's earlier
   *  answer (src/run-reads.js) — for a check whose purpose is «look again before I write»; its answer is the run's from then on.
   *  The callers, each before a write: pendingSignin and discardPendingSignin (a row handed to a sign-in or removed),
   *  reloginResolve (the login moved out of a row); the two slot writers (ensureSessionPoolLink, setPoolTarget) look again
   *  through LOOK_AGAIN_SLOT_WRITERS below, outside their text (THE SLOT LAW keeps them byte-identical) — each folder named in its
   *  own try, and a folder that cannot be named drops the whole run's memo (dropRun). */
  _lookAgain(id) { RR.forget(this.subDir(id)); return this.readSubCreds(id); }

  /** THE TIE between a row's credentials and its config (主开发 r2779): the login session the product's OWN sign-in saw — recorded at
   *  each sign-in it completes (finalize; a relogin's move into another row). Its deadline (refreshTokenExpiresAt: a refresh keeps it,
   *  a new sign-in replaces it — src/login-expiry.js) is kept on the row (a deadline, no identity); the refresh token it saw, by its
   *  fingerprint (src/login-tie.js) kept in MEMORY only (never written, never logged, never answered). The record names a seat only
   *  from a config tied so */
  _noteLoginTie(id, { fresh = false, seeded = false, proves = !seeded } = {}) {
    const a = this.get(id);
    if (!a) return;
    if (!this._tieSeeded) this._tieSeeded = new Set();
    if (seeded) this._tieSeeded.add(id); else this._tieSeeded.delete(id);   // r3022 (2)(d): a sign-in through the product replaces a seeded tie by a proven one
    if (a.loginTieDropped) { delete a.loginTieDropped; this._save(); }
    if (fresh) { try { RR.forget(this.subDir(id)); } catch { } }   // a file this run just moved or wrote: read it again
    let o = null;
    try { o = JSON.parse(RR.facts(this.subCredsPath(id)).text)?.claudeAiOauth || null; } catch { o = null; }
    if (!this._loginTies) this._loginTies = new Map();
    const rt = o && typeof o.refreshToken === 'string' && o.refreshToken ? o.refreshToken : null;
    if (rt) this._loginTies.set(id, tokenTieOf(rt)); else this._loginTies.delete(id);
    const rte = o && Number.isFinite(o.refreshTokenExpiresAt) ? o.refreshTokenExpiresAt : null;
    const was = a.loginTie && a.loginTie.rte, wasSeeded = !!(a.loginTie && a.loginTie.seeded);
    if (rte) { if (was !== rte || wasSeeded !== seeded) { a.loginTie = seeded ? { rte, seeded: true } : { rte }; this._save(); } }   // a live sign-in's deadline — or the CLI's blanked residue's, its login's
    else if (a.loginTie) { delete a.loginTie; this._save(); }
    if (rte && proves) { const who = this._folderNames(id); if (who) this._noteProved(id, { login: rte, ...who }); }   // …and WHO it is, proved (.468): its two files were written together (src/relogin-known.js). A seed proves nobody, nor does a fold (it carries the proof there is)
  }
  /** who row `id`'s folder names, its config beside its credentials whether or not anything ties the two (.468): { email, orgId, seat, org } or null. For a sign-in that is known to be tied, or to gainsay */
  _folderNames(id) {
    const a = this.get(id), creds = this._credsOf(this._acctBackend(a)), dir = this.subDir(id); let who = null;
    try { who = (creds.folderIdentityOf && creds.folderIdentityOf(dir, RR)) || (creds.folderLastLoginOf && creds.folderLastLoginOf(dir, RR)) || null; } catch { who = null; }
    let org = null; try { org = this.readSubCreds(id).org || null; } catch { org = null; }
    return who ? { email: who.email, orgId: who.orgId, seat: who.seat, org } : null;
  }
  _noteProved(id, word) { try { reloginKnown.noteProved(this.dataDir, id, word); } catch { } }   // not kept: the next «sign in again» asks
  /** what is proved of the sign-in that row `id`'s tie names, or null */
  _provedOf(id) { const a = this.get(id); return a && a.loginTie ? reloginKnown.provedOf(this.dataDir, id, a.loginTie.rte) : null; }
  /** …and what is known of it, proved or not: who the row was as that sign-in left it (`_noteLeft`) */
  _knownOf(id) { const a = this.get(id); return a && a.loginTie ? reloginKnown.knownOf(this.dataDir, id, a.loginTie.rte) : null; }
  /** WHOSE ROW IT IS THOUGH ITS FOLDER NAMES NOBODY: the record a new sign-in is compared with (src/account-identity.js rememberedBefore), or null */
  _rememberedOf(id) { const a = this.get(id); return a ? accountIdentity.rememberedBefore({ harness: this._acctBackend(a), known: this._knownOf(id), login: a.loginTie ? a.loginTie.rte : null, word: reloginWordOf(a) }).record : null; }
  /** row `id`'s own sign-in has left it (another account's took its place and went to a row of its own): who the row was, as its folder named it at that press, kept for the next press. `who`: { email, orgId?, seat?, org? } */
  _noteLeft(id, who) { const a = this.get(id); if (a && a.loginTie && who && who.email) { try { reloginKnown.noteLeft(this.dataDir, id, { login: a.loginTie.rte, ...who }); } catch { } } }
  /** THE VENDOR's WORD (.468): a person's ⟳ is about to send `token`, row `id`'s own (src/usage-routes.js hands the row whose sign-in is SENT, never the one that was pressed) → a function that takes what the
   *  vendor says of it, `{ email, orgId, org }`, and keeps it as proved of that sign-in; null where the token is not the one in the row's folder, or the row's tie names another sign-in. The vendor names an
   *  address for a personal organisation alone; for a Team's the address is the one this sign-in's own config names */
  vendorNames(id, token) {
    const a = this.get(id); let o = null;
    if (!a || this._acctType(a) !== 'subscription' || !capsOf(this._acctBackend(a)).oauthUsage) return null;
    try { o = JSON.parse(RR.facts(this.subCredsPath(id)).text)?.claudeAiOauth || null; } catch { o = null; }
    if (!o || !token || o.accessToken !== token || !Number.isFinite(o.refreshTokenExpiresAt) || !(a.loginTie && a.loginTie.rte === o.refreshTokenExpiresAt)) return null;
    const who = this._folderNames(id) || {}, same = (x, y) => String(x).trim().toLowerCase() === String(y).trim().toLowerCase();
    const login = o.refreshTokenExpiresAt, two = (said) => !!(said.email && who.email && !same(said.email, who.email));
    return (said) => {
      if (!said || !said.orgId) return;
      // the vendor and the config beside this very token name two addresses: nothing new is proved, and what was proved of it in another organisation than the vendor's was false
      if (two(said)) { const had = reloginKnown.provedOf(this.dataDir, id, login); if (had && had.orgId !== said.orgId) { try { reloginKnown.disprove(this.dataDir, id, login); } catch { } } return; }
      this._noteProved(id, { login, email: said.email || who.email, orgId: said.orgId, org: said.org || null, seat: who.orgId === said.orgId ? who.seat : null });
    };
  }
  /** the row's tie DROPPED (r2972 1): after an unvouched outcome the folder holds a sign-in nothing tied — the next press seeds from it */
  _dropLoginTie(id) {
    const a = this.get(id); if (this._loginTies) this._loginTies.delete(id); if (this._tieSeeded) this._tieSeeded.delete(id);
    // …and the row is marked DROPPED (r3022 (2)(a): seeded once): its next landing never seeds it — the next press does (r2972 1)
    if (a && (a.loginTie || !a.loginTieDropped)) { delete a.loginTie; a.loginTieDropped = true; this._save(); }
  }
  /** THE SEED AT A ROW's FIRST LANDING (主开发 r3022 (2)): a row with NO tie on record — signed in before the tie existed — takes its
   *  tie from THAT landing's own snapshot (`o`: the credentials the keeper has just parsed — no read of its own, no new writer, no
   *  vendor call, no timer), so the update never splits an account that spans two rows. Never over a tie, never on a row whose tie
   *  was dropped (the next press seeds it), nothing from credentials naming no login session. MARKED SEEDED — its folder trusted
   *  as the release trusted it — and a later sign-in through the product replaces it by a proven one (_noteLoginTie).
   *  SEEDED ONCE, a restart included (主开发 r3311 (1)): the row keeps the MARK itself (`loginTieSeeded`, no value of the sign-in).
   *  A seed whose credentials carry no deadline (refreshTokenExpiresAt) has its tie in memory only, so after a restart that row is
   *  UNTIED — its record names no seat, «unproven» beside its twin, apart (the safe side) — until a sign-in through the product
   *  ties it again; never seeded again from whatever its folder then holds (another account after a sign-in inside a conversation) */
  _seedTieAt(id, o) {
    const a = this.get(id);
    if (!a || a.loginTieDropped || a.loginTieSeeded || this._hasTie(id) || !o || typeof o !== 'object') return;
    const rt = typeof o.refreshToken === 'string' && o.refreshToken ? o.refreshToken : null;
    const rte = Number.isFinite(o.refreshTokenExpiresAt) ? o.refreshTokenExpiresAt : null;
    if (!rt && !rte) return;
    if (!this._loginTies) this._loginTies = new Map();
    if (!this._tieSeeded) this._tieSeeded = new Set();
    if (rt) this._loginTies.set(id, tokenTieOf(rt));
    this._tieSeeded.add(id);
    a.loginTieSeeded = true;   // the mark on the row (r3311 (1)): never a second seed
    if (rte) a.loginTie = { rte, seeded: true };
    // ONE MANAGER A DATA FOLDER (r4262): this save writes this manager's WHOLE state at a row's first display landing — a second
    // AccountManager on the same folder (a hub builds one: server.js) would write its own, older state over the first one's file here
    this._save();
  }
  /** the tie's kind for row `id`: 'proven' (a sign-in through the product), 'seeded' (its folder trusted: r3022 (2)(d)) or null */
  _tieKindOf(id) {
    if (!this._hasTie(id)) return null;
    const a = this.get(id);
    return (a && a.loginTie && a.loginTie.seeded) || (this._tieSeeded && this._tieSeeded.has(id)) ? 'seeded' : 'proven';
  }
  /** a tie on record for row `id` (its deadline on the row, or its refresh token's fingerprint this process saw) */
  _hasTie(id) { const a = this.get(id); return !!((a && a.loginTie) || (this._loginTies && this._loginTies.has(id))); }
  /** → (claudeAiOauth) ⇒ tied to the login session the product's own sign-in saw for row `id` (its deadline, or its refresh token's hash) */
  _tiedFn(id, { seed = false } = {}) {
    return (o) => {
      if (!o || typeof o !== 'object') return false;
      if (seed) { try { this._seedTieAt(id, o); } catch { } }   // a row's own landing seeds a row with no tie (r3022 (2))
      const a = this.get(id), rte = Number.isFinite(o.refreshTokenExpiresAt) ? o.refreshTokenExpiresAt : null;
      if (rte && a && a.loginTie && a.loginTie.rte === rte) return true;
      const fp = this._loginTies && this._loginTies.get(id);
      return !!(fp && tokenTieOf(o.refreshToken) === fp);
    };
  }
  /** the sign-in helper's own status file of this row — { state: 'running' | 'success' | 'error', attempt?, code? } | null (its ONE read) */
  _loginStatusRaw(id) {
    try { const s = JSON.parse(fs.readFileSync(path.join(this.subDir(id), '.vibespace-login-status.json'), 'utf-8')); return s && typeof s === 'object' ? s : null; } catch { return null; }
  }
  _subscriptionLoginStatus(id) {
    const status = this._loginStatusRaw(id);
    if (status?.state !== 'error' || !/^[a-z0-9-]{1,40}$/.test(status.code || '')) return null;
    return { state: 'error', code: status.code };
  }

  // After the login terminal wrote creds: pull identity, default the name to
  // the email/plan if the user didn't set one. Returns loggedIn.

  // Re-login IDENTITY GUARD (2.333.0, owner directive "orgid不对得自动变成新条
  // 目"): after a re-login into an EXISTING record's dir, the fresh login may
  // belong to a DIFFERENT Anthropic account (wrong browser profile, shared
  // machine). Silently rebranding the record would splice two accounts' ledger
  // history and pool identity together — so a mismatched login MOVES OUT:
  //   · fresh identity matches ANOTHER existing record → its creds move into
  //     that record's dir (fresh login wins there); this record reverts to
  //     signed-out untouched
  //   · fresh identity matches NO record → a NEW record is minted around it;
  //     this record reverts to signed-out untouched
  // The dir's .claude.json rides along with the creds — it carries the fresh
  // identity and belongs with the login, not with the old record.
  // THE FIRST DOOR ON THE ONE COMPARISON (row B-87fd identity unit 3, 主开发 r2533 / r2536): BEFORE is what the row's folder named
  // at the «sign in again» press (reloginBegin, kept in memory), AFTER what it names now; src/account-identity.js
  // beforeAfterVerdict decides — R1 nothing to disagree with ⇒ in place; R2 read facts ⇒ sameAccount (same in place, different
  // moved / a new row, unproven ⇒ ASK); R3 the row's own word checks AFTER's read address (equal in place, else ASK — never a split
  // on a word alone). «ASK»: the sign-in is HELD in the row's folder (its RELOGIN_HELD subfolder: the CLI never reads it, nothing
  // spawns on it), not adopted, until the person answers on the row (reloginAnswer) — no dialog, no clock. Law (5) holds on both
  // sides: both are read through the harness's folderIdentityOf (a long-lived token names no seat; a config naming another login
  // names none); BEFORE in a folder the CLI itself signed out reads its LAST login (folderLastLoginOf: the config beside the CLI's
  // blanked residue, by its exact shape), and the row's own word outranks that config alone (a disagreeing word is a conflict ⇒ ask).
  /** THE BEFORE, at the person's «sign in again» press: the folder read now (one fresh ask a file, B-403e), kept in memory for
   *  RELOGIN_BEFORE_TTL_MS with the press's ATTEMPT id (the login command carries it; the helper writes it with its states) — never
   *  stored, never sent. → { attempt } when kept; 'ask-open' when the row is ASKING (one open question: no press moves on it —
   *  主开发 r2734 MUST 2); null when the row has no sign-in folder of this kind */
  *beginningRelogin(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription' || !capsOf(this._acctBackend(a)).oauthUsage) return null;   // the declared capability the relogin route asks (never a harness id: test-architecture §78)
    if (a.reloginAsk) return 'ask-open';
    // A SECOND PRESS JOINS THE RUN STILL OUT (主开发 r2915 (a)): its BEFORE and attempt stand (the same command again) — never a
    // replaced attempt that leaves the first run's sign-in unjudged; only an errored run or a BEFORE past its time starts afresh
    const was = this._reloginBefore && this._reloginBefore.get(id);
    if (was && Date.now() - was.at <= RELOGIN_BEFORE_TTL_MS) {
      const st0 = this._loginStatusRaw(id);
      // r2972 3: the run's SUCCESS already sits unjudged (the tab closed, the watch stopped): judged FIRST, then this press begins
      // afresh — never a second command whose later sign-in lands with no watcher
      if (st0 && st0.attempt === was.attempt && st0.state === 'success') { try { yield* this.resolvingRelogin(id); } catch { } if (this._reloginBefore) this._reloginBefore.delete(id); return yield* this.beginningRelogin(id); }
      if (!(st0 && st0.attempt === was.attempt && st0.state === 'error')) return { attempt: was.attempt, joined: true };
    }
    const be = this._acctBackend(a), creds = this._credsOf(be), dir = this.subDir(id), word = reloginWordOf(a);
    let look = {}; try { look = this._lookAgain(id) || {}; } catch { }
    // r18304 / r18361: a sign-in that is another account's, or that nobody proved, is still in this folder: it is no BEFORE of this row, whose own one stands for this press too, however late it comes. Where that
    // one is not known (`unknown`), the sign-in this press brings is asked about as one whose BEFORE is lost. Nor does such a sign-in ever tie the row
    const mark = this._leaving && this._leaving.get(id), own = mark ? mark.before || { record: null, unknown: true } : null;
    // A ROW WITH NO TIE ON RECORD (signed in before the tie existed, or a merge's survivor before r2915) takes its tie from the
    // credentials in its folder NOW — its own folder trusted as the release trusted it (主开发 r2915): a wrong seed names the config's
    // older seat, and the fresh sign-in of any other account then reads DIFFERENT (a move or a new row) — never a silent adoption
    if (!own && !this._hasTie(id)) this._noteLoginTie(id, { seeded: true });
    let live = null, last = null;
    const tied = this._tiedFn(id);   // a config untied to the credentials beside it names no seat (r2779: a /login inside one of the row's sessions)
    try { live = typeof creds.folderIdentityOf === 'function' ? creds.folderIdentityOf(dir, RR, { tied }) : null; } catch { live = null; }
    if (!live) { try { last = typeof creds.folderLastLoginOf === 'function' ? creds.folderLastLoginOf(dir, RR, { tied }) : null; } catch { last = null; } }
    // the row's own word, read ONE way on both roads: its typed address, or a name that is an address
    const record = live || last ? accountIdentity.identityRecordOf({ harness: be, declared: word, auth: live || last }) : null;
    const attempt = 'rl-' + crypto.randomBytes(8).toString('hex'), now = Date.now();
    // WHAT IS KNOWN IS USED (2.369.468): what is proved of the sign-in that the row's tie names completes a BEFORE that names an address alone; the table of when it may is src/account-identity.js completedBefore.
    // `was`: who the row was, for the words of a question (in memory till one is asked)
    let known = null, side = null;
    if (own) { known = own.known || null; side = own.was || null; }
    else {
      const folder = this._folderNames(id), said = accountIdentity.completedBefore({ before: record, own: this._provedOf(id), login: a.loginTie ? a.loginTie.rte : null, folder, token: !!look.loggedIn && !look.refreshable, pressedAt: now });
      known = said.record || (record || folder ? null : this._rememberedOf(id));   // …or the folder names nobody, and whose row it is is known all the same
      side = this._reloginSideOf(id, record && record.address, folder && folder.org);
    }
    if (!this._reloginBefore) this._reloginBefore = new Map();
    this._reloginBefore.set(id, { record: own ? own.record : record, ...(own && own.unknown ? { unknown: true } : {}), known, not: (own ? own.record : record) ? null : (own && own.not) || this._answeredNot(id), was: side, word, attempt, at: now });
    return { attempt };
  }
  /** WHO ROW `id` WAS, for a question's words (.468): the sign-in its tie names where that is proved, else the address its folder names (`address`, `org`), else its own word. `typed`: that word, where it says
   *  another address — then it is the reason to ask, and a question that hid it said something false («both are …») */
  _reloginSideOf(id, address = null, org = null) {
    const a = this.get(id), low = (v) => String(v || '').trim().toLowerCase() || null, word = reloginWordOf(a), own = this._knownOf(id);
    const side = own ? { address: low(own.email), org: own.org || null } : address ? { address: low(address), org: org || null } : { address: low(word), org: null };
    return { ...side, ...(word && side.address && low(word) !== side.address ? { typed: word } : {}) };
  }
  /** MOVE A SIGN-IN between folders: its credentials first — none to move ⇒ 0 and NOTHING at the destination is touched; then its
   *  config — one that did not come along (the sign-in lacks it, or its rename failed for ANY reason: r2734 (b)) is REMOVED at the
   *  destination, never left naming the old login beside new credentials (law (5)'s class). A row folder's .claude.json holds the
   *  login-time config only — the first-run seed (onboarding, trust) and the account block; a person's own settings and projects
   *  live in the machine's config, not here. → the number of files moved */
  _moveLogin(srcDir, destDir) {
    fs.mkdirSync(destDir, { recursive: true, mode: 0o700 });
    let moved = 0;
    for (const f of ['.credentials.json', '.claude.json']) {
      try { fs.renameSync(path.join(srcDir, f), path.join(destDir, f)); moved++; }
      catch (e) { if (!moved) return 0; try { fs.unlinkSync(path.join(destDir, f)); } catch { } }
    }
    return moved;
  }
  /** 主开发 r4177 (1) — THE MOVE FINISHED: a row that ASKS whose hold is empty while its own folder holds a sign-in (a stop of the hub
   *  between the question's landing and the move: r2734 (c)) sets that sign-in aside now, at its first read after a start — the store's
   *  start, a held list's lift, a reply — before anything can start on it. Our own long-lived-token file is never moved (it is not the
   *  question's sign-in). → the number of files moved (0: nothing to finish) */
  _finishHeldMove(id) {
    const a = this.get(id);
    if (!a || !a.reloginAsk || this._acctType(a) !== 'subscription') return 0;
    const where = this._heldSignInAt(id);
    if (where !== 'row') return 0;
    let moved = 0;
    try { moved = this._moveLogin(this.subDir(id), path.join(this.subDir(id), RELOGIN_HELD)); } catch { moved = 0; }
    try { RR.forget(this.subDir(id)); } catch { }
    if (moved) console.warn('[accounts] a row that asks about its new sign-in still held it in its own folder (the hub stopped before the move): set aside now, before anything starts on it');
    else console.warn('[accounts] a row that asks about its new sign-in still holds it in its own folder and it could not be set aside — the row reads signed out until the question is answered');
    return moved;
  }
  _finishHeldMoves() { for (const a of this._state.accounts || []) if (a && a.reloginAsk) { try { this._finishHeldMove(a.id); } catch { } } }
  /** where an asking row's sign-in sits: 'hold' (set aside), 'row' (still in its own folder), or null (neither) — read fresh */
  _heldSignInAt(id) {
    const dir = this.subDir(id), hold = path.join(dir, RELOGIN_HELD), parse = (d) => { try { return this._credsOf('claude').parseAuth(d) || {}; } catch { return {}; } };
    try { RR.forget(dir); } catch { }
    if (parse(hold).loggedIn) return 'hold';
    return this._secondSignIn(id) ? 'row' : null;   // (the row's own, named by its tie, is never the one in question)
  }
  *resolvingRelogin(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription') throw new Error('not a subscription account');
    // A ROW THAT ASKS HAS ONE OPEN QUESTION AND NOTHING ELSE MOVES ON IT (主开发 r2734 MUST 2): the answer is its two presses
    // (…but a terminal that was open as the question came back is another sign-in's: its page goes on watching till it ends, for what it brings behind the answer is judged like any other)
    if (a.reloginAsk && this._pressOut(id)) return { outcome: 'pending' };
    if (a.reloginAsk) return { outcome: 'ask', keptName: a.name, ...(a.reloginAsk.lost ? { lost: true } : {}) };
    const fresh = this._lookAgain(id);   // B-403e: look again before the login is moved
    if (!fresh.loggedIn || fresh.oatFile) return { outcome: 'pending' }; // our long-lived-token file is not the login being completed
    const kept = this._reloginBefore ? this._reloginBefore.get(id) : null;
    // (what the row was before does not grow old while its mark stands: the sign-in in question is still the one in this folder, and judged by the row's word alone it could read as the row's own)
    const lost = !kept || (Date.now() - kept.at > RELOGIN_BEFORE_TTL_MS && ((this._leaving && this._leaving.get(id)) || {}).before !== kept);
    // THE RESOLVE JUDGES ONLY A SIGN-IN NEW SINCE THE PRESS (主开发 r2734 MUST 1): the helper says «success» for THIS press's attempt —
    // written after the vendor's program wrote BOTH files — else «pending», BEFORE kept and the page still watching (an expired
    // sign-in reads as signed in, so the first poll would judge the untouched folder). A lost before: pending while a helper run
    // is still going; with no helper road at all (a sign-in another process wrote), judged as before
    const st = this._loginStatusRaw(id);
    if (!lost ? !(st && st.state === 'success' && st.attempt === kept.attempt) : !!(st && st.state === 'running')) return { outcome: 'pending' };
    if (this._reloginBefore) this._reloginBefore.delete(id);
    const be = this._acctBackend(a), creds = this._credsOf(be), src = this.subDir(id);
    let afterAuth = null;
    // AFTER: the helper's success for this sign-in vouches that its credentials and config were written together (tied); without it
    // (a lost before with no helper road) the row's own tie decides
    // r2915 (b): on the LOST road only a success that names THIS attempt vouches (a BEFORE past its time still knows it); after a
    // restart, a status naming some attempt is not known to be this one — only a helper road with no attempt at all vouches
    const vouched = !lost ? true : kept ? !!(st && st.state === 'success' && st.attempt === kept.attempt) : !(st && st.attempt);
    try { afterAuth = typeof creds.folderIdentityOf === 'function' ? creds.folderIdentityOf(src, RR, { tied: vouched ? () => true : this._tiedFn(id) }) : null; } catch { afterAuth = null; }
    const after = accountIdentity.identityRecordOf({ harness: be, declared: null, auth: afterAuth });
    const unsaid = lost || !!kept.unknown;   // what the row was before is not known: past its time, or never told to this press
    const verdict = accountIdentity.beforeAfterVerdict({ before: lost ? null : kept.record, after, word: lost ? reloginWordOf(a) : kept.word, lost: unsaid, known: lost ? this._rememberedOf(id) : kept.known || null, not: (kept && kept.not) || null, shared: !!a.wordShared });
    if (verdict === 'same' && kept && kept.known && kept.record && !kept.record.org) console.log(`[accounts] ${id}: its new sign-in is kept without a question: the folder named the address alone, and the row's own sign-in is known to be the same account`);
    if (a.reloginDone) { delete a.reloginDone; this._save(); }   // a newer sign-in: what was answered about the one before it is over
    // r2972 1: an unvouched sign-in ties nothing AND unties the row — the next press seeds from its folder. Never on an ASK: its sign-in
    // is held out of the folder and the answer ties it, and a hold that FAILS leaves an unproven sign-in live that must never be a seed
    if (!vouched && verdict !== 'ask') this._dropLoginTie(id);
    if (verdict === 'same') this._stays(id);   // (a mark of an earlier sign-in leaves with that sign-in alone, or here: this one is the row's own)
    if (verdict === 'same') return { outcome: 'same', account: this.finalizeSubscription(id, { tie: vouched }) };   // a stale success ties nothing
    if (verdict === 'ask') {
      // HELD, not adopted: the row stays signed out until the person answers on it (reloginAnswer). The MARK goes on disk BEFORE the
      // move (a crash between leaves a question that can be answered — r2734 (c)); a sign-in that could not be moved is never left
      // live in a row that asks: the mark comes off and the resolve refuses by name (r2734 (a))
      // …and it names BOTH SIDES (2.369.468: «is it the same account?» named neither, so nobody could answer it): the row's address as known and the new sign-in's own, as the row's line showed them
      // before; never a seat's or an organisation's id. The organisations' names are said only where the two addresses are one (relogin-words.js)
      const was = (kept && kept.was) || this._reloginSideOf(id);
      a.reloginAsk = { at: Date.now(), ...(unsaid ? { lost: true } : {}), ...(was.typed ? { typed: was.typed } : {}), was: { address: was.address, org: was.org }, now: { address: after ? after.address : null, org: fresh.org || null } };
      // 主开发 r18361: THE QUESTION THAT COULD NOT BE ASKED (not saved, or its sign-in not set aside) leaves that sign-in in this row's folder, proved by nobody: marked before the question comes off, so that no start falls
      // between. The mark leaves as the other one does (`_stays`); what the row was before stays with it, and for the next press, which judges this same sign-in first and asks again
      const unasked = () => { const m = this._leaving && this._leaving.get(id); this._leaves(id, 'unproven', kept || (m && m.before) || null); if (kept) (this._reloginBefore ||= new Map()).set(id, kept); };
      // B-574d (line 832 on the 2.369.418 train, r2734 (c)): THE MARK IS ON DISK BEFORE THE MOVE. It stands in memory from here on: the row asks, so nothing starts on the sign-in while the act waits.
      // A mark that cannot land moves nothing: it comes off (queued behind the write that carries it — never a second wait of the writer's bound), and the resolve refuses as when the move fails (the
      // page's own sentence), its cause by name
      try { yield { why: 'the question about the new sign-in' }; }
      catch (e) { if (!e || e.code !== 'not-durable') throw e; unasked(); delete a.reloginAsk; this._save(); this._notify(); return { outcome: 'refused', code: 'not-durable', notOnDisk: true, notKept: true, error: `${e.forPerson || e.message}, so the new sign-in was not set aside and this row was not asked — sign in again` }; }   // r14809 (4) / r14810: the field, else the code
      let moved = 0;
      try { moved = this._moveLogin(src, path.join(src, RELOGIN_HELD)); } catch { moved = 0; }
      // r2915 (c): the refusal REACHES THE PERSON — an answer the page shows (and stops on), never a throw it polls into every 3 s;
      // r4048: the question comes off ON DISK before the call returns — a kill after it never leaves a row that asks while the sign-in
      // that could not be moved is live in its folder (r2734 (a)); a landing that fails stays owed (written again)
      if (!moved) unasked();
      if (!moved) { delete a.reloginAsk; yield { why: 'the question taken back', goesOn: true }; this._notify(); return { outcome: 'refused', code: 'relogin_hold_failed', error: 'the new sign-in could not be set aside to ask about it, so this row was not asked — sign in again' }; }
      this._stays(id);
      this._displaySeed(a);   // B-360d: this folder just changed — its facts set in this step
      this._notify();
      return { outcome: 'ask', keptName: a.name, ...(unsaid ? { lost: true } : {}) };
    }
    // ── different: the row whose record is «same» as the sign-in, else a NEW row ── (and who this row was is kept: its folder names nobody from here on)
    if (kept && kept.record) this._noteLeft(id, { email: kept.record.address, orgId: kept.record.org, seat: kept.record.seat, org: (kept.was && kept.was.org) || null });
    if (kept && kept.record && after.address && kept.record.address === after.address && !a.addressShared) { a.wordShared = a.addressShared = true; this._save(); }   // one address in two organizations, as the hub sees by itself: the word vouches for neither from here on, as after the person's «another account» (what is kept of the sign-in may be nothing: it had no deadline to be kept by)
    const vouchesNot = (x) => { if (x && !x.addressShared && kept && kept.record && after.address && kept.record.address === after.address) { x.wordShared = x.addressShared = true; this._save(); } };   // (.469) …nor for the row that sign-in goes to: its name is that address too
    const other = this._state.accounts.find((x) => {
      if (x.id === id || leavingHow(this, x.id) || !capsOf(this._acctBackend(x)).oauthUsage || this._acctType(x) !== 'subscription') return false;
      let rec = this.identityRecordOf(x.id, { withinMs: RELOGIN_BEFORE_TTL_MS });
      if (!this._hasTie(x.id)) {   // r2915: another account's row with NO tie on record is seeded from its own credentials and read now (it takes the move)
        this._noteLoginTie(x.id, { seeded: true });
        let auth = null;
        try { auth = typeof creds.folderIdentityOf === 'function' ? creds.folderIdentityOf(this.subDir(x.id), RR, { tied: this._tiedFn(x.id) }) : null; } catch { auth = null; }
        rec = auth ? accountIdentity.identityRecordOf({ harness: be, declared: x.email || null, auth }) : null;
      }
      return accountIdentity.sameAccount(rec, after) === 'same';
    });
    if (other) {
      // a move that moved nothing leaves the other account's sign-in here: marked, said, and judged again by the next press
      if (!this._moveLogin(src, this.subDir(other.id))) { this._leaves(id, 'elsewhere', kept); if (kept) (this._reloginBefore ||= new Map()).set(id, kept); this._notify(); return { outcome: 'refused', code: 'relogin_not_moved', error: `the new sign-in is another account's and could not be moved to it — sign in again`, movedTo: { id: other.id, name: other.name }, keptName: a.name }; }
      this._stays(id);
      if (vouched) this._noteLoginTie(other.id, { fresh: true });   // the moved sign-in is the product's own: its tie goes with it (a stale success ties nothing)
      vouchesNot(this.get(other.id));
      this._displaySeed(this.get(other.id)); this._displaySeed(a);   // B-360d: both folders just changed — their facts set in this step
      this._notify();
      return { outcome: 'moved', movedTo: { id: other.id, name: other.name }, freshEmail: fresh.email, keptName: a.name };
    }
    // r18304: till the new row has landed the other account's sign-in sits in this row's folder, so nothing starts on this one. Where that landing is refused it stays there, and so does the mark, till that sign-in leaves or one made here is this row's own
    this._leaves(id, 'elsewhere', kept);
    let created;
    try { created = yield* this.creating({ name: (fresh.email || 'Subscription').slice(0, 60) }); }
    catch (e) { if (kept) (this._reloginBefore ||= new Map()).set(id, kept); this._notify(); throw e; }   // …and so does what the row was before it: the next poll judges the same sign-in by the same facts, never as one whose BEFORE is lost
    if (this._moveLogin(src, this.subDir(created.id))) this._stays(id);
    this._displaySeed(a);   // B-360d: this record's folder lost its login in this step (the created one is seeded by its finalize)
    const finalized = this.finalizeSubscription(created.id, { tie: vouched }); vouchesNot(this.get(created.id));
    this._notify();
    return { outcome: 'split', account: finalized, freshEmail: fresh.email, keptName: a.name };
  }
  /** THE PERSON's ANSWER to a held sign-in («ask»), on the row: 'same' ⇒ the sign-in returns into this row (in place); 'another' ⇒ a
   *  NEW row is made around it. → { outcome: 'same' | 'split' | 'none' (nothing asked) | 'gone' (nothing held any more) } */
  /** 主开发 r4200 (3) — AN ANSWER's MOVE THAT MOVED NOTHING: while the sign-in still sits in the row or in the hold, the question is PUT
   *  BACK (on disk, as its removal was; a landing that fails stays owed) and the answer is refused BY NAME; «gone»
   *  is said only when the sign-in sits nowhere. (A move that moved the credentials and not the config counts as moved: r2734 (b)
   *  removes the destination's config, so both reads then say signed in, with no address until the CLI writes its config again.) */
  *_reloginMoveFailed(id, asked, where) {
    const a = this.get(id);
    if (a && a.reloginDone) { delete a.reloginDone; this._save(); }   // nothing was done: the row says nothing of it
    if (!a || !this._heldSignInAt(id)) { this._notify(); return { outcome: 'gone' }; }
    a.reloginAsk = asked;
    yield { why: 'the question put back', goesOn: true };
    this._displaySeed(a); this._notify();
    return { outcome: 'refused', code: 'relogin_move_failed', error: `the new sign-in could not be moved ${where}, so this row still asks about it — answer again, or sign in again` };
  }
  *answeringRelogin(id, answer, { at: asks = null } = {}) {   // `asks`: which question was answered (its `at`, as the page or the tray showed it)
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription') throw new Error('not a subscription account');
    if (answer !== 'same' && answer !== 'another') throw new Error('answer must be «same» or «another»');
    if (!a.reloginAsk) { this._notify(); return { outcome: 'none' }; }   // …and who still shows the question (a page, an item opened again in For you) hears that it is over
    // the answer is to THE QUESTION THAT WAS SHOWN (.468): one from a page that still shows an earlier question never decides about a sign-in it did not name
    if (asks != null && Number(asks) !== Number(a.reloginAsk.at)) return { outcome: 'refused', code: 'relogin_ask_changed', error: 'the question on this row is another one by now — read it again', keptName: a.name };
    // 主开发 r4177: a reply is a first read — a sign-in that never reached the hold is set aside first (1); one whose move cannot finish
    // is found in the row's own folder (2): «another account» takes it from there, never «gone» while it sits in this row
    this._finishHeldMove(id);
    const at = this._heldSignInAt(id);
    const held = path.join(this.subDir(id), RELOGIN_HELD);
    // A SECOND SIGN-IN (.468: a terminal that was open as the question came back ended while the row asked) lies in the row's own folder, judged by nobody: «another account» left it live there, «the same
    // account» wrote over it. It is set aside before the answer is carried out, and judged behind it (_judgingLate); an answer that was not carried out finds it where it lay, and the row asks on
    const late = at === 'hold' && this._secondSignIn(id) ? path.join(this.subDir(id), RELOGIN_LATE) : null;
    if (late && !this._moveLogin(this.subDir(id), late)) return { outcome: 'refused', code: 'relogin_move_failed', error: 'a newer sign-in on this row could not be set aside, so nothing was done: answer again', keptName: a.name };
    let r = null; const carried = () => !!r && (r.outcome === 'same' || r.outcome === 'split');
    try { r = yield* this._carryingOut(id, answer, at, held); } finally { if (late && !carried()) this._moveLogin(late, this.subDir(id)); }
    if (carried()) this._saidEnds();
    if (late && carried()) { yield* this._judgingLate(id, late); if (r.outcome === 'same') r.account = { ...r.account, loggedIn: !!this.readSubCreds(id).loggedIn }; }
    else if (carried()) this._pressAnew(id);
    return r;
  }
  *_carryingOut(id, answer, at, held) {
    const a = this.get(id);
    // WHAT WAS ANSWERED STAYS ON THE ROW (2.369.468: pressed by chance, the question went, and nobody could say what had been done): written with the answer, for a day, with the question it answered —
    // takingBackRelogin asks it again. With it: `login`, the mark of the sign-in that was answered about (a deadline, no identity: the way back never takes another one), and `tie`, the row's own before it
    const login = this._loginOf(at === 'row' ? this.subDir(id) : held), tie = a.loginTie || null, beside = answer === 'another' && at === 'hold' && this._ownSignIn(id) ? this._loginOf(this.subDir(id)) : null;   // `beside`: the row's own one, where «the same account» about an earlier one had left it: no newer sign-in
    // AFTER «ANOTHER ACCOUNT» THE ROW's OWN WORD (its typed address, or its name) VOUCHES FOR NOBODY (account-identity.js R3): where the refused account bears it, it would take that very one in at the next press,
    // without a question; and where it bears another word, or none, it can be given that address any day. A mark with no identity in it, in the same write as the answer. It outlives the day of `reloginDone`, the
    // row that was made, a new name and a restart, and nothing takes it off, the way back neither: all it ever does is ask
    // …and where the two bear one address, so does the row that is made (.469): its name is that address, which says of neither whose it is
    const asked = a.reloginAsk, low = (v) => String(v || '').trim().toLowerCase(), its = low(asked && asked.now && asked.now.address), bothBearIt = !!its && (its === low(asked.was && asked.was.address) || its === low(reloginWordOf(a)));
    const answered = (list) => { const row = rowIn(list, id); if (row) { row.reloginDone = { at: Date.now(), answer, ...(login ? { login } : {}), ...(tie ? { tie } : {}), ...(beside ? { beside } : {}), asked: { ...asked }, ...(answer === 'another' && list.accounts.length ? { into: list.accounts[list.accounts.length - 1].id } : {}) }; if (answer === 'another') row.wordShared = true; if (answer === 'another' && bothBearIt && list.accounts.length) list.accounts[list.accounts.length - 1].wordShared = true; if (answer === 'another' && bothBearIt) for (const x of [row, list.accounts[list.accounts.length - 1]]) if (x) x.addressShared = true; delete row.reloginAsk; } };
    if (answer === 'same') {
      // r3782 (主开发 r4177): the question comes off ON DISK before the sign-in moves back — a stop after the move never finds the
      // question again and sets the answered sign-in aside once more; a landing that fails keeps the question, said by name
      yield { why: 'the answer to the question about the new sign-in', change: answered };
      if (at === 'row') return { outcome: 'same', account: this.finalizeSubscription(id) };   // already in place (its move never finished)
      if (!this._moveLogin(held, this.subDir(id))) return yield* this._reloginMoveFailed(id, asked, 'back into this row');
      const name = a.name, account = this.finalizeSubscription(id);
      if (a.name !== name && a.reloginDone) { a.reloginDone.renamed = [name, a.name]; this._save(); }   // a row nobody had named took this sign-in's address for its name, which is then its word: it goes with the answer
      return { outcome: 'same', account };
    }
    // «another»: the new row's landing carries the question's removal with it (both land, or neither).
    // 主开发 r4168 (MUST 2): WHILE A SIGN-IN SITS IN THE HOLD ITS ROW ASKS — also while that landing is waited for, and where it fails
    const created = yield* this.creating({ name: 'Subscription' }, answered);
    if (!this._moveLogin(at === 'row' ? this.subDir(id) : held, this.subDir(created.id))) { yield* this.removing(created.id); return yield* this._reloginMoveFailed(id, asked, 'into a new row'); }
    this._noteLeft(id, { email: asked.was && asked.was.address, org: asked.was && asked.was.org });   // the row's folder names nobody now: who it was is kept for its next press
    const finalized = this.finalizeSubscription(created.id);
    if (a.reloginDone) { a.reloginDone.named = finalized.name; this._save(); }   // the name the hub gave it: another one by then is the person's
    this._notify();
    return { outcome: 'split', account: finalized, keptName: a.name };
  }
  /** is a «sign in again» of this row still out: pressed, its time not over, its terminal not ended either way */
  _pressOut(id) { const out = this._reloginBefore && this._reloginBefore.get(id), st = out ? this._loginStatusRaw(id) : null; return !!out && Date.now() - out.at <= RELOGIN_BEFORE_TTL_MS && !(st && st.attempt === out.attempt && (st.state === 'success' || st.state === 'error')); }
  /** the live sign-in in row `id`'s own folder, read now, or null: never our long-lived-token file */
  _ownSignIn(id) { try { RR.forget(this.subDir(id)); const p = this._credsOf('claude').parseAuth(this.subDir(id)); return p.loggedIn && !p.oatFile ? JSON.parse(RR.facts(this.subCredsPath(id)).text).claudeAiOauth : null; } catch { return null; } }
  /** …and, on a row that asks, is it one that nobody judged? The row's own is named by its tie, and so is one that was folded into it meanwhile: those stay where they are */
  _secondSignIn(id) { const o = this._ownSignIn(id); return !!o && !this._tiedFn(id)(o); }
  /** …the answer is carried out, and that second one, set aside in `late`, is judged now, by who the row is NOW. One whose press is known, its two files written together, and that is shown to be the row's own account
   *  goes on in the row; any other is asked about, as the next question of this row: whatever the answer left in the row's folder stands there meanwhile */
  *_judgingLate(id, late) {
    const a = this.get(id), be = this._acctBackend(a), creds = this._credsOf(be), out = this._reloginBefore && this._reloginBefore.get(id), st = this._loginStatusRaw(id), whole = !!(out && st && st.state === 'success' && st.attempt === out.attempt);
    const before = this._beforeAnew(id, out || {}); if (out) this._reloginBefore.delete(id);
    let auth = null, org = null; try { auth = creds.folderIdentityOf(late, RR, { tied: () => whole }); org = creds.parseAuth(late).org || null; } catch { auth = null; }
    const after = accountIdentity.identityRecordOf({ harness: be, declared: null, auth });
    if (whole && accountIdentity.beforeAfterVerdict({ before: before.record, after, word: before.word, known: before.known, not: before.not, shared: !!a.wordShared }) === 'same') {
      if (this._moveLogin(late, this.subDir(id))) { delete a.reloginDone; this._save(); this.finalizeSubscription(id); }
      return;
    }
    if (!this._moveLogin(late, path.join(this.subDir(id), RELOGIN_HELD))) return;
    const { typed, address, org: wasOrg } = before.was; delete a.reloginDone;   // a newer sign-in: what was answered about the one before it is over
    a.reloginAsk = { at: Date.now(), ...(typed ? { typed } : {}), was: { address, org: wasOrg }, now: { address: after ? after.address : null, org } };
    yield { why: 'the question about a second new sign-in', goesOn: true };   // (set aside first: it was never live, and the row's folder may hold a sign-in of its own, which no start may take for the one in question)
    this._displaySeed(a); this._notify();
  }
  /** …of this row, if one is out */
  _pressAnew(id) { const out = this._reloginBefore && this._reloginBefore.get(id); if (out) this._reloginBefore.set(id, this._beforeAnew(id, out)); }
  /** WHAT A PRESS THAT IS STILL OUT IS JUDGED BY once an answer, or its way back, has changed who the row is: the sign-in its folder holds now, else whose row it is known to be. Its attempt stands, for its terminal is open */
  _beforeAnew(id, was) {
    const a = this.get(id), be = this._acctBackend(a), creds = this._credsOf(be), dir = this.subDir(id), word = reloginWordOf(a); let auth = null;
    try { RR.forget(dir); auth = typeof creds.folderIdentityOf === 'function' ? creds.folderIdentityOf(dir, RR, { tied: this._tiedFn(id) }) : null; } catch { auth = null; }
    const record = auth ? accountIdentity.identityRecordOf({ harness: be, declared: word, auth }) : null, folder = auth ? this._folderNames(id) : null;
    const known = record ? null : this._rememberedOf(id);
    return { record, known, not: record ? null : this._answeredNot(id), was: this._reloginSideOf(id, record && record.address, folder && folder.org), word, attempt: was.attempt, at: was.at };
  }
  /** …and whose it is NOT, by the person's own answer «another account» (as long as the row says it), asked wherever its folder names nobody, whatever else is known: the record of the row that was made for
   *  that one, or null (its folder not read since a start, the row gone, the day over: then `wordShared` still stands) */
  _answeredNot(id) { const d = this._reloginDoneOf(this.get(id)); return d && d.answer === 'another' ? this.identityRecordOf(d.into, { withinMs: RELOGIN_BEFORE_TTL_MS }) : null; }
  /** WHAT WAS ANSWERED IS SAID FOR ITS DAY AND NOT KEPT LONGER (.468: it names two people's addresses): gone from every list that is written past it, and one clock a store ends the first that is due */
  _saidOver() { let n = 0; for (const a of (this._state && this._state.accounts) || []) if (a && a.reloginDone && !(Number(a.reloginDone.at) > Date.now() - RELOGIN_SAID_MS)) { delete a.reloginDone; n++; } return n; }
  _saidEnds({ tell = true } = {}) {
    if (this._saidClock) clearTimeout(this._saidClock); this._saidClock = null;
    if (this._saidOver()) { this._save(); if (tell) this._notify(); }
    const at = this._state.accounts.map((a) => a && a.reloginDone && Number(a.reloginDone.at)).filter(Boolean); if (!at.length) return;
    this._saidClock = setTimeout(() => this._saidEnds(), Math.max(1000, Math.min(...at) + RELOGIN_SAID_MS + 1000 - Date.now())); if (this._saidClock.unref) this._saidClock.unref();
  }
  /** A QUESTION ASKED BEFORE 2.369.468 NAMES NO SIDE, and nobody can answer it so: at the start each is told what the hub has, the held sign-in's own address and organisation, and the row's own word (or what is known of it) */
  _sidesOfOldAsks() {
    let n = 0;
    for (const a of this._state.accounts || []) {
      const q = a && a.reloginAsk; if (!q || q.was || q.now || this._acctType(a) !== 'subscription') continue;
      try {
        const creds = this._credsOf(this._acctBackend(a)), dir = this._heldSignInAt(a.id) === 'hold' ? path.join(this.subDir(a.id), RELOGIN_HELD) : this.subDir(a.id), who = creds.folderIdentityOf(dir, RR) || {}, side = this._reloginSideOf(a.id);
        a.reloginAsk = { ...q, ...(side.typed ? { typed: side.typed } : {}), was: { address: side.address, org: side.org }, now: { address: who.email ? who.email.trim().toLowerCase() : null, org: creds.parseAuth(dir).org || null } }; n++;
      } catch { /* it is asked as it was */ }
    }
    if (n) this._save();
  }
  /** the mark of the sign-in that lies in folder `dir`, its deadline, or null */
  _loginOf(dir) { try { const o = JSON.parse(RR.facts(path.join(dir, '.credentials.json')).text).claudeAiOauth; return Number.isFinite(o.refreshTokenExpiresAt) ? o.refreshTokenExpiresAt : null; } catch { return null; } }
  /** what was answered about this row's last new sign-in, while it is still said and can be taken back: { at, answer, asked, into? } or null */
  _reloginDoneOf(a) { const d = a && a.reloginDone; return d && typeof d === 'object' && !a.reloginAsk && Number(d.at) > Date.now() - RELOGIN_SAID_MS && (d.answer !== 'another' || this.get(d.into)) ? d : null; }
  /** THE ANSWER TAKEN BACK (2.369.468), a person's press on the row: the question stands again as it was asked and its sign-in goes back into the hold, out of this row («same») or out of the row that was
   *  made for it («another»: that row goes with it). Refused by name, and nothing moves:
   *    relogin_back_changed the answer that the press stood on (`at`) is not the last one any more: a page that still showed an earlier one undid a later one, and removed the row that one had made
   *    relogin_back_live    a conversation runs on that account, or on this row (which asks again, so nothing runs on it), itself or by a pool that has nobody else for it (`runs(id)` says so: a pool that can
   *                         moves its own, and goes on beside a row that asks)
   *    relogin_back_newer   after «another account» this row was signed in again: that sign-in would be put out of use by a question about an older one
   *    relogin_back_used    the row that was made is a pool's, a default or holds a long-lived token by now
   *    relogin_back_named   …or bears a name, a note or an address the person gave it: `drop` (its id) is the person's word that it may go
   *    relogin_back_moved   THE SIGN-IN THAT WAS ANSWERED ABOUT is not the one that stands there: told by its own mark, never by the address its config names (a /login inside a conversation puts another
   *                         person's credentials beside that config, and one address may stand in two organisations). Taken all the same, it went into the hold under this question, and by «another» into a
   *                         row proven to be somebody it is not
   *  → { outcome: 'ask', gone? (the row that was made, by its name) | 'none' | 'refused', code? } */
  *takingBackRelogin(id, { at: asks = null, runs = null, drop = null, ...going } = {}) {   // (`going`: the removal's own choosers, for a pool that took the row that was made)
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription') throw new Error('not a subscription account');
    if (a.reloginAsk) return { outcome: 'ask', keptName: a.name };
    const done = this._reloginDoneOf(a);
    if (!done) return { outcome: 'none' };
    const made = done.answer === 'another' ? this.get(done.into) : null, from = made ? made.id : id;
    const no = (code, error, { ofRow = false } = {}) => ({ outcome: 'refused', code, error, keptName: a.name, ...(made && !ofRow ? { into: { id: made.id, name: made.name } } : {}) });   // `ofRow`: it is this row that the refusal speaks of, not the one that was made
    if (asks != null && Number(asks) !== Number(done.at)) return no('relogin_back_changed', 'what was answered on this row is another answer by now — read it again', { ofRow: true });
    const on = typeof runs === 'function' ? [from, id].find((x) => runs(x)) : null;
    if (on) return no('relogin_back_live', 'a conversation is running on that account now — end it first, then take the answer back', { ofRow: on === id });
    if (made && this._ownSignIn(id) && !(done.beside && this._loginOf(this.subDir(id)) === done.beside)) return no('relogin_back_newer', 'this row has been signed in again since, so the answer stays', { ofRow: true });
    if (made && (made.keyEnc || made.oatEnc || this._defaultIdFields().some((f) => this._state[f] === made.id) || this._state.accounts.some((p) => this._acctType(p) === 'pooled' && Array.isArray(p.members) && p.members.includes(made.id)))) return no('relogin_back_used', 'the row that was made is in use by now: it is a default, a pool lists it or it holds a long-lived token');
    const look = this._lookAgain(from), its = ((done.asked && done.asked.now) || {}).address;
    let tied = false; try { tied = this._tiedFn(from)(JSON.parse(RR.facts(this.subCredsPath(from)).text).claudeAiOauth); } catch { tied = false; }
    const itself = done.login ? this._loginOf(this.subDir(from)) === done.login : tied && !(its && look.email && look.email.trim().toLowerCase() !== its);   // (one with no deadline: by the token the hub saw, until it is renewed)
    if (!look.loggedIn || look.oatFile || !itself) return no('relogin_back_moved', 'the sign-in that stands there is not the one this answer was about, or cannot be shown to be it');
    if (made && drop !== made.id && ((done.named && made.name !== done.named) || made.note || made.email)) return no('relogin_back_named', 'the row that was made bears a name, a note or an address you gave it — taking the answer back removes it');
    // the order of the question itself (r2734 (c)): on disk before the sign-in moves. A stop between the two leaves this row asking with its sign-in in its own folder, which its next start sets aside
    // (_finishHeldMove), or in the row that was made, which stands. THE ROW IS WHO IT WAS BEFORE THE ANSWER in that same write: the tie the answer gave it goes with that sign-in, else the next press would read
    // the row as the account that has just left it (a stop between two writes left it so)
    const tieNow = a.loginTie || null, untie = !made && !!tieNow && tieNow.rte === done.login, tied0 = (row, tie) => { if (tie) row.loginTie = tie; else delete row.loginTie; };
    // …and nothing starts on either row from the check above until the move is made (r18363's mark, as at a removal): the act waits for its landing
    const offs = [...new Set([from, id])].map((x) => this.going(x)), free = () => { for (const off of offs.splice(0)) off(); };
    try {
      yield { why: 'the question asked again', change: (list) => { const row = rowIn(list, id); if (row) { row.reloginAsk = { ...done.asked, at: Date.now() }; delete row.reloginDone; if (untie) tied0(row, done.tie); if (done.renamed && row.name === done.renamed[1]) row.name = done.renamed[0]; } } };
      if (!this._moveLogin(this.subDir(from), path.join(this.subDir(id), RELOGIN_HELD))) {
        delete a.reloginAsk; a.reloginDone = done; if (untie) tied0(a, tieNow); if (done.renamed && a.name === done.renamed[0]) a.name = done.renamed[1]; yield { why: 'the question taken back', goesOn: true }; free(); this._displaySeed(a); this._notify();
        return no('relogin_back_failed', 'the sign-in could not be set aside again, so nothing was changed');
      }
      if (untie) { if (this._loginTies) this._loginTies.delete(id); if (this._tieSeeded) this._tieSeeded.delete(id); }
      try { RR.forget(this.subDir(from)); } catch { }
      // a «sign in again» whose terminal is still open began on the row as the answer had left it: it is judged by who the row is now
      this._pressAnew(id);
      const gone = made ? made.name : null;
      if (made) yield* this.removing(made.id, going);
      free(); this._displaySeed(a); this._notify();
      return { outcome: 'ask', keptName: a.name, ...(gone ? { gone } : {}) };
    } finally { free(); }
  }

  finalizeSubscription(id, { tie = true } = {}) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription') throw new Error('not a subscription account');
    const info = this.readSubCreds(id);
    if (tie) this._noteLoginTie(id);   // the product's own sign-in: the tie between its credentials and its config (r2779); a stale success ties nothing (r2915 (b))
    const loginStatus = this._subscriptionLoginStatus(id);
    if (info.loggedIn && (!a.name || a.name === 'Subscription')) {
      a.name = (info.email || (info.subscriptionType ? info.subscriptionType[0].toUpperCase() + info.subscriptionType.slice(1) : 'Subscription')).slice(0, 60);
      this._save();
    }
    if (info.loggedIn && a.signinPending) { delete a.signinPending; this._save(); } // the card's row logged in: an account now, never swept
    this._displaySeed(a);   // B-360d: the person's own sign-in — the row right at once
    this._notify();
    const { accessToken: _accessToken, ...publicInfo } = info;
    return {
      id, ...publicInfo, name: a.name,
      localOnly: this._localOnlyClaudeSub(a),
      loginFailed: !info.loggedIn && loginStatus?.state === 'error',
      loginErrorCode: !info.loggedIn ? loginStatus?.code || null : null,
    };
  }

  // ── Codex subscription accounts (each = its own CODEX_HOME, auth isolated) ──

  // The shared ~/.codex the per-account homes symlink into. Ensure the symlink
  // TARGETS exist (sessions dir + config.toml) so codex reads/writes go there.
  _codexSharedHome() { return this._credsOf('codex').sharedHome(); } // S2: lives on the codex descriptor
  _seedCodexDir(dir) { return this._credsOf('codex').seedDir(dir); } // S2: the seeder lives on the codex descriptor

  *creatingCodex({ name } = {}) {
    this._refuseWhileHeld();   // r2947 (2) / r3043: an adding or changing act over a list that could not be read is refused by name
    const id = 'cxs-' + crypto.randomBytes(6).toString('hex');
    fs.mkdirSync(this.codexSubDir(id), { recursive: true, mode: 0o700 });
    this._seedCodexDir(this.codexSubDir(id));
    const a = { id, name: String(name || '').trim().slice(0, 60) || 'ChatGPT', type: 'subscription', backend: 'codex', source: 'login', createdAt: Date.now(), neverSignedIn: true };   // row B-6631: until its first sign-in is there; nobody's name stands on it before, so whoever finishes it is right (src/server/signin-again.js)
    // 主开发 r3977 (3): A NEW MEMBER's ROW is on disk before its folder can receive a login (the login's split road moves a real login
    // into it right after); a landing that fails leaves no row, and its empty folder goes, said by name
    try { yield { why: 'the new account', change: (list) => { list.accounts.push({ ...a }); } }; }
    catch (e) { try { fs.rmSync(this.codexSubDir(id), { recursive: true, force: true }); } catch { } throw e; }
    this._displaySeed(this.get(id));   // B-360d: the writer made this folder — its facts set in the same step (the row says «not signed in», never «not read yet»)
    this._notify();
    return { id, dir: this.codexSubDir(id) };
  }

  // ── Isolated-home logins of any harness that declares one (lane antigravity-harness): creds.spawnForm
  // 'isolated-home' + creds.idPrefix + creds.loginCommand(dir) — antigravity's Google accounts. The CLI's OWN
  // login runs in a terminal against the account's dir; the store never sees a token. (codex keeps the
  // createCodexSubscription pair above, which predates this.)
  *creatingHome(backend, { name } = {}) {
    this._refuseWhileHeld();   // r2947 (2) / r3043: an adding or changing act over a list that could not be read is refused by name
    const c = this._credsOf(backend);
    if (!c || c.spawnForm !== 'isolated-home' || typeof c.loginCommand !== 'function' || !/^[a-z]{2,6}$/.test(c.idPrefix || '')) throw new Error(`${harnessOf(backend).label} has no login VibeSpace can run here`);
    const id = c.idPrefix + '-' + crypto.randomBytes(6).toString('hex');
    const dir = this._acctDir(backend, id);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    c.seedDir(dir);
    const a = { id, name: String(name || '').trim().slice(0, 60) || c.loginLabel, type: 'subscription', backend, source: 'login', createdAt: Date.now() };
    // 主开发 r3977 (3): A NEW MEMBER's ROW is on disk before its folder can receive a login (the login's split road moves a real login
    // into it right after); a landing that fails leaves no row, and its empty folder goes, said by name
    try { yield { why: 'the new account', change: (list) => { list.accounts.push({ ...a }); } }; }
    catch (e) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } throw e; }
    this._displaySeed(this.get(id));   // B-360d: the writer made this folder — its facts set in the same step (the row says «not signed in», never «not read yet»)
    this._notify();
    return { id, dir, loginCmd: c.loginCommand(dir) };
  }

  /** "Sign in again" on an existing isolated-home account (its login lapsed, or never landed): the dir is refreshed
   *  (creds.seedDir — idempotent) and the CLI's own login command on it is answered; finalize then re-checks. */
  homeLoginCommand(id) {
    const a = this.get(id);
    const be = a ? this._acctBackend(a) : null;
    const c = be ? this._credsOf(be) : null;
    if (!a || this._acctType(a) !== 'subscription' || c?.spawnForm !== 'isolated-home' || typeof c.loginCommand !== 'function') throw new Error('not an account VibeSpace can sign in here');
    const dir = this._acctDir(be, id);
    c.seedDir(dir);
    return { id, loginCmd: c.loginCommand(dir) };
  }

  /** After the login terminal wrote the account's creds: identity → the name (when the user set none). */
  finalizeHomeSubscription(id) {
    const a = this.get(id);
    const be = a ? this._acctBackend(a) : null;
    if (!a || this._acctType(a) !== 'subscription' || this._credsOf(be)?.spawnForm !== 'isolated-home') throw new Error('not an isolated-login account');
    const info = this._readAuthFor(be, id);
    if (info.loggedIn && info.email && (!a.name || a.name === this._credsOf(be).loginLabel)) { a.name = String(info.email).slice(0, 60); this._save(); }
    this._displaySeed(a);   // B-360d: the person's own sign-in — the row right at once
    this._notify();
    return { id, ...info, name: a.name };
  }

  // Decode a JWT payload without verifying (identity display only — never trust
  // for auth). Returns {} on any malformation.
  _jwtPayload(tok) {
    try {
      const seg = String(tok).split('.')[1];
      return JSON.parse(Buffer.from(seg.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8')) || {};
    } catch { return {}; }
  }

  // Read-only parse of a codex auth.json (never refreshes). Reports loggedIn +
  // auth mode + identity (email/plan) from the id_token claims.
  _parseCodexAuthFile(file) { return this._credsOf('codex').parseAuthFile(file); } // parser lives on the codex harness descriptor (S2)
  readCodexSubAuth(id) { return this._credsOf('codex').parseAuth(this.codexSubDir(id)); }
  // The machine's OWN codex login (~/.codex/auth.json) — the codex counterpart
  // of subscriptionStatus(); identity feeds the codex global↔named-account link.
  // Asked by the pass that links it, every 30 s and at every GET /api/usage: read beside the loop before it (codexLoginNow), as machineLogin's is (row B-e5ba); nobody asked yet: on the thread, once, at a start
  codexGlobalStatus() {
    if (this._codexLogin === undefined) this._codexLogin = this._parseCodexAuthFile(this._codexHomeFile());
    return { ...(this._codexLogin || { loggedIn: false }) };
  }
  _codexHomeFile() { return path.join(this._codexSharedHome(), 'auth.json'); }
  async codexLoginNow({ mostMs = 1000 } = {}) {
    const file = this._codexHomeFile(), d = await this._homeSeen([file], (rd) => this._credsOf('codex').parseAuthFile(file, rd), mostMs);
    this._codexLogin = this._homeKnown(d, d.state === 'read' ? d.auth : null, this._codexLogin);
    return this.codexGlobalStatus();
  }

  finalizeCodexSubscription(id) {
    const a = this.get(id);
    if (!a || this._acctBackend(a) !== 'codex') throw new Error('not a codex account');
    const info = this.readCodexSubAuth(id);
    const first = info.loggedIn && a.neverSignedIn === true, unnamed = info.loggedIn && (!a.name || a.name === 'ChatGPT');
    if (unnamed) a.name = (info.email || (info.plan ? 'ChatGPT ' + info.plan : 'ChatGPT')).slice(0, 60);
    if (first) delete a.neverSignedIn;   // somebody's now: only a sign-in that names the same one may take its place
    if (first || unnamed) this._save();
    this._displaySeed(this.get(id));   // B-360d: the person's own sign-in — the row right at once
    this._notify();
    return { id, ...info, name: a.name };
  }

  // ── Config export / import (Backup & migrate, 2.100.0) ──
  // Returns PLAINTEXT secrets — the caller MUST put this inside the export's
  // passphrase-encrypted sensitive blob. API keys are decrypted out of the
  // machine-local .accounts-key store (the key file itself never travels);
  // subscription creds ride as whitelisted dir files. Import re-encrypts under
  // the TARGET machine's own key and recreates the dirs.
  exportBundle() {
    const readFiles = (dir, names) => {
      const out = {};
      for (const n of names) {
        try { out[n] = fs.readFileSync(path.join(dir, n), 'utf-8'); } catch { }
      }
      return out;
    };
    const accounts = this._state.accounts.map((a) => {
      const backend = this._acctBackend(a);
      const type = this._acctType(a);
      const rec = { id: a.id, name: a.name, backend, type, source: a.source, createdAt: a.createdAt };
      if (a.email) rec.email = a.email;
      if (a.wordShared) rec.wordShared = true;   // (.468: its word vouches for nobody, there neither)
      if (a.addressShared) rec.addressShared = true;
      if (a.tail) rec.tail = a.tail;
      if (a.neverSignedIn === true) rec.neverSignedIn = true;   // row B-6631: its first sign-in is still to be finished, there too
      if (a.keyEnc) { try { rec.key = this._dec(a.keyEnc); } catch { } }
      // Long-lived token travels like an API key (decrypted into the
      // passphrase blob; re-encrypted under the TARGET's key on import) — an
      // oat-ONLY account would otherwise import as a dead record (B-211a)
      if (a.oatEnc) { try { rec.oat = this._dec(a.oatEnc); rec.oatMintedAt = a.oatMintedAt || null; } catch { } }
      if (a.oatEnc && a.oatShape) { rec.oatShape = a.oatShape; rec.oatShapeSource = a.oatShapeSource === 'person' ? 'person' : 'login'; if (a.oatShapeAt) rec.oatShapeAt = a.oatShapeAt; } // the subscription SHAPE the target re-derives our file with (no secret in it) + whose word it is (lane oat-add-door)
      if (type === 'subscription') {
        // macOS secure storage is Keychain-primary. The local fallback is a
        // same-machine compatibility shadow for launchd and can diverge after
        // refresh-token rotation, so never treat it as a portable backup.
        const c = this._credsOf(backend);
        rec.files = readFiles(this._acctDir(backend, a.id), this._localOnlyClaudeSub(a) ? c.files.filter((x) => x !== c.authFile) : c.files);
        // OUR materialized file is never exported (verify r1 F11: the token rides once, as rec.oat) — the
        // CLI's other keys in it travel; the target re-derives ours from rec.oat
        if (rec.files['.credentials.json'] && a.oatEnc) {
          let f = null; try { f = JSON.parse(rec.files['.credentials.json']); } catch { }
          if (oatFileOurs(f, a.id)) { const rest = credsRestOf(f); if (Object.keys(rest).length) rec.files['.credentials.json'] = JSON.stringify(rest); else delete rec.files['.credentials.json']; }
        }
      }
      return rec;
    });
    return {
      version: 1,
      ...Object.fromEntries(this._defaultIdFields().map((f) => [f, this._state[f] || null])),
      accounts,
    };
  }

  *importing(bundle) {
    this._refuseWhileHeld();   // r2947 (2) / r3043: an adding or changing act over a list that could not be read is refused by name
    if (!bundle || !Array.isArray(bundle.accounts)) return { imported: 0, skipped: 0 };
    const rows = [];   // the list takes them once the file has them
    const FILE_OK = /^[.\w][\w.-]*$/; // whitelist shape — no separators, no traversal
    let imported = 0, skipped = 0;
    for (const rec of bundle.accounts) {
      if (!rec || typeof rec.id !== 'string' || !/^(acct|sub|cxs|agy)-[a-f0-9]{6,}$/.test(rec.id)) { skipped++; continue; }
      if (this._state.accounts.some((a) => a.id === rec.id) || rows.some((a) => a.id === rec.id)) { skipped++; continue; } // never clobber an existing account
      const a = {
        id: rec.id,
        name: maskDefaultKeyName(String(rec.name || '').slice(0, 60)) || rec.id,   // B-ba7d: an export made before the rename brings back no «API key …<tail>»
        source: rec.source || 'import',
        createdAt: rec.createdAt || Date.now(),
      };
      if (rec.email) a.email = String(rec.email).slice(0, 120);
      if (rec.wordShared === true) a.wordShared = true;
      if (rec.addressShared === true) a.addressShared = true;
      // backend = any registered harness with credential mechanics (an unknown
      // id falls back to claude exactly like a legacy record with no backend);
      // harnesses without API keys only ever hold subscription-type records.
      const be = (() => { try { return rec.backend && harnessOf(rec.backend).creds ? rec.backend : 'claude'; } catch { return 'claude'; } })();
      if (!this._credsOf(be).legacyGlobalKey) a.backend = be; // the pre-registry harness's records omit `backend`
      if (rec.type === 'subscription' || !this._credsOf(be).supportsApiKeys) a.type = 'subscription';
      if (rec.key && /^sk-ant-/.test(rec.key)) { a.keyEnc = this._enc(String(rec.key)); a.tail = String(rec.key).slice(-8); }
      else if (rec.tail) a.tail = rec.tail;
      // an imported token is CHECKED like a saved one (lane oat-identity-fix-r3, verify r3 L-R2): its post-check armed with
      // its generation (the mint instant spawns carry), this instance's first-token instant = the import
      if (rec.oat && /^sk-ant-oat\d{2}-/.test(String(rec.oat))) { this._oatSaveIdentity(a, Date.now()); a.oatEnc = this._enc(String(rec.oat)); a.oatMintedAt = Number(rec.oatMintedAt) || Date.now(); const sh = storedShapeOf(rec.oatShape); if (sh) { a.oatShape = sh; a.oatShapeSource = rec.oatShapeSource === 'person' ? 'person' : 'login'; if (Number(rec.oatShapeAt)) a.oatShapeAt = Number(rec.oatShapeAt); } a.oatCheck = { state: 'pending', since: Date.now(), gen: a.oatMintedAt }; }
      if (rec.files && typeof rec.files === 'object' && a.type === 'subscription') {
        const dir = this._acctDir(be, a.id);
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        this._credsOf(be).seedDir(dir); // claude: onboarding-complete .claude.json; codex: sessions/config.toml symlinks into the shared ~/.codex
        for (const [n, content] of Object.entries(rec.files)) {
          if (!FILE_OK.test(n) || typeof content !== 'string') continue;
          require('./account-material.js').writePrivateFile(path.join(dir, n), content); // the one 0600 atomic writer of account-dir material
        }
      }
      // row B-6631: nobody ever signed in on it; never of one whose own file came along with a sign-in in it: that is somebody's
      const door = this._credsOf(be), own = (rec.files || {})[door.authFile]; if (rec.neverSignedIn === true && a.type === 'subscription' && door.signInAgain && !(typeof own === 'string' && this._signInLies(be, door.authFile, own))) a.neverSignedIn = true;
      rows.push(a);
      imported++;
    }
    if (imported) {
      // r3782: in the file before the person hears it; refused, the list never had them (the imported folders' files stay: said by the answer, and the next import writes them again)
      yield { why: 'the imported accounts', change: (list) => {
        for (const a of rows) list.accounts.push({ ...a });
        // Defaults only when the referenced account actually landed and none is set
        // locally — an import must not silently re-route existing sessions' billing.
        for (const [k, v] of this._defaultIdFields().map((f) => [f, bundle[f]])) if (v && !list[k] && !this._keyedFields(list).includes(k) && list.accounts.some((a) => a.id === v)) this._defaultGoes(list, k, v, 'import');   // (`_keyedFields`: a key paid by use is set there)
      } };
      for (const { id } of rows) {
        const a = this.get(id); if (!a) continue;
        if (this._acctType(a) === 'subscription') this._displaySeed(a);   // B-360d: the import wrote this folder — its facts set in this step
        if (a.oatEnc) this.syncOatFile(id).catch(() => { }); // ours is re-derived here (the export never carries it)
      }
      this._notify();
    }
    return { imported, skipped };
  }

  /** Identity email of a claude subscription record: the dir's own identity
   *  wins, then the declared email, then an email-shaped name. */
  identityEmailOf(a) {
    let dirEmail = null;
    try { if (this._acctType(a) === 'subscription' && capsOf(a.backend).oauthUsage) dirEmail = this.readSubCreds(a.id).email; } catch { }
    const v = dirEmail || a.email || (String(a.name || '').includes('@') ? a.name : '');
    return String(v || '').trim().toLowerCase();
  }

  /** Merge duplicate records of the SAME real account (same identity email —
   *  2.205.0, real report: a host add-flow login minted a second record of an
   *  account the user already had; "can't it auto-recognize?"). `fromId` (the
   *  newer dup) folds into `intoId` (the survivor): fresh local creds win
   *  when asked, hostLogins union, metadata kept on the survivor, the dup
   *  record spliced WITHOUT the delete-path host cleanup (its host dirs are
   *  renamed to the survivor by the caller first). */
  *merging(fromId, intoId, { preferFromCreds = false, liveAccountIds = null, facts = null } = {}) {   // facts: {stood} filled for the login route's reply (r2928 (4))
    const from = this._state.accounts.find((x) => x.id === fromId);
    const into = this._state.accounts.find((x) => x.id === intoId);
    if (!from || !into || fromId === intoId) throw new Error('bad merge pair');
    // r18363: a row on its way is one with nobody, asked at the act's own turn: a marked folder's sign-in is not known to be that row's, and a fold would take it for its own (or put it into the other row)
    if (leavingHow(this, fromId) || leavingHow(this, intoId)) throw Object.assign(new Error('one of these accounts is being removed, or its newest sign-in is not known to be its own: they stay two'), { code: 'merge-account-leaving' });
    // B-3f8a: NEVER rewrite creds while a session of EITHER side is running.
    // The CLI re-reads .credentials.json per HTTP request (verified vs 2.1.222,
    // SharedContext/devices-and-access.md) — so copying over intoDir/.credentials.json
    // would silently re-bill the survivor's live sessions MID-TURN, and the
    // rmSync(fromDir) would yank creds out from under the merged-away side's
    // live sessions. The caller (server.js, which holds activeSessions) passes
    // the set of account ids with a running session; refuse loudly if hit.
    const liveIds = typeof liveAccountIds === 'function' ? liveAccountIds() : liveAccountIds;   // (a function: as they are at the act's own turn, not at the press)
    if (liveIds && (liveIds.has?.(fromId) || liveIds.has?.(intoId))) {
      const e = new Error('cannot merge these accounts while a session using either is running — stop those sessions first');
      e.code = 'merge-account-live';
      throw e;
    }
    // Claude's macOS Keychain service is hashed from the config-dir path
    // (PR #23). Moving fresh fallback bytes to another id does NOT
    // move that Keychain item, so the survivor can keep reading its old token
    // and the new item is orphaned. Keep both records instead of claiming a
    // safe file-only merge.
    if (this._localOnlyClaudeSub(from) || this._localOnlyClaudeSub(into)) {
      throw new Error('macOS Keychain-backed subscriptions cannot be merged across config directories');
    }
    // local creds: bring the dup's dir over when it's fresher/the only login
    let brought = false;   // did the folded row's sign-in go into the survivor's folder
    let foldKept = null;   // r2928 (3): why the folded row's sign-in could not be moved (its folder is then kept)
    const fromDir = this.subDir(fromId), intoDir = this.subDir(intoId);
    // r3042 (2): an aside that could not be removed or cut to its CLI keys still holds OUR token — said by name, once a merge
    let oursSaid = false;
    const oursLeft = () => { if (oursSaid) return; oursSaid = true; console.log(`[accounts] ${intoId}: an archive of its earlier credential file could not be cut to the CLI's keys or removed — it still holds our token, in the member's own folder (0600)`); };
    try {
      const intoCreds = path.join(intoDir, '.credentials.json');
      // ONE reading of each side's file: account-material's PURE credsMergeVerdict judges these bytes and the act
      // writes and archives exactly what it said (lane creds-merge-keep-rest, B-5fc0 — a survivor whose file was
      // not OUR token file, a real CLI login with mcpOAuth beside it, was overwritten whole and archived nowhere)
      let intoBytes = null, fromBytes = null;
      try { intoBytes = fs.readFileSync(intoCreds); } catch { }
      try { fromBytes = fs.readFileSync(path.join(fromDir, '.credentials.json')); } catch { }
      const parsed = (b) => { try { return JSON.parse(b); } catch { return null; } };
      const intoObj = parsed(intoBytes), fromObj = parsed(fromBytes);
      const v = require('./account-material.js').credsMergeVerdict({
        intoFile: intoBytes, intoOurs: oatFileOurs(intoObj, intoId), fromFile: fromBytes, fromOurs: oatFileOurs(fromObj, fromId), preferFrom: preferFromCreds,
        // parseClaudeAuth's loggedIn (an access token) read off THESE bytes — our long-lived-token file is not a login to keep over a real one
        intoLogged: !!(intoObj && intoObj.claudeAiOauth && intoObj.claudeAiOauth.accessToken) && !oatFileOf(intoObj), rest: credsRestOf });
      if (v.fold) {
        // r2928 (8): nothing is archived BEFORE the guard's verdict — the swap's aside IS the survivor's archive (`.dead-<ms>-a<8 hex>`,
        // 0600), settled as the verdict says: a sign-in whole as it was read, OUR file's CLI keys alone (our token is the store's: the
        // survivor's sync re-derives it), or removed — so a refused swap leaves no archive of a word already rotated
        fs.mkdirSync(intoDir, { recursive: true, mode: 0o700 });
        fs.chmodSync(intoDir, 0o700);
        // r2822: THE SURVIVOR's FILE IS SWAPPED ONLY WHILE IT IS THE FILE THE VERDICT READ — the content guard's sync form, on the
        // same read (intoBytes): a refresh by the vendor's program between that read and this write STANDS (and so does its
        // .claude.json); the folded row's file is archived beside it (moved with the archives below), never lost; said once by name
        let stood = false;
        for (const f of ['.credentials.json', '.claude.json']) {
          if (stood) break;
          const src = path.join(fromDir, f);
          const bytes = f === '.credentials.json' ? (v.write && JSON.stringify(v.write)) : (fs.existsSync(src) ? fs.readFileSync(src) : null);
          // the one 0600 atomic writer of account-dir material (tmp `wx` 0600 + fchmod + fsync + rename / the guarded swap)
          const creds = f === '.credentials.json', guard = creds ? { expectBytes: intoBytes, asideAs: v.archive ? v.aside : null } : {};
          // r2928 (2): ANY failure of the survivor's write stands the survivor (never the best-effort catch's silence)
          try { if (bytes) { const fate = require('./account-material.js').writePrivateFile(path.join(intoDir, f), bytes, guard); if (creds && fate === 'ours') oursLeft(); } } catch (e) { if (creds && e) stood = e; else throw e; }
        }
        brought = !stood && !!v.write;
        if (stood) {
          // the folded row's file is archived beside the survivor's (moved with the archives below), never lost — and OUR long-lived
          // token in it is not kept (r2928 (1)): an our-token file keeps the CLI's keys alone, or goes with its folder
          // r3042 (3): «ours?» asked AGAIN on the folded file as it is NOW (a vendor sign-in that landed since the first read is kept whole)
          const fc = path.join(fromDir, '.credentials.json');
          let fromNow = fromObj; try { fromNow = parsed(fs.readFileSync(fc)); } catch { }
          const fromOurs = oatFileOurs(fromNow, fromId), restF = fromOurs ? credsRestOf(fromNow) : null;
          if (stood.asideSettled === 'ours') oursLeft();
          const arch = `${fc}.dead-${Date.now()}-m${crypto.randomBytes(3).toString('hex')}`;
          let foldedWhy = null;
          try { if (!fromOurs) fs.renameSync(fc, arch); else if (restF && Object.keys(restF).length) require('./account-material.js').writePrivateFile(arch, JSON.stringify(restF)); } catch (e) { if (!(e && e.code === 'ENOENT')) foldedWhy = String((e && e.code) || 'error'); }
          if (foldedWhy) foldKept = foldedWhy;
          const folded = !fromOurs ? 'the folded row\'s file is archived beside it' : restF && Object.keys(restF).length ? 'the CLI\'s keys of the folded row\'s file are archived beside it (our token in it is not kept)' : 'the folded row\'s file held our token alone, which is not kept';
          const code = String(stood.code || 'error');
          // r3042 (1): what became of the file read, said as it is (the aside removed when it held our token alone)
          const rests = stood.asideSettled === 'removed' ? 'it held our token alone, which is not kept (the hub writes ours again)' : stood.asideSettled === 'rest' ? 'the CLI\'s keys of it rest archived in its folder (our token in it is not kept)' : 'it rests archived in its folder';
          console.log(stood.restsArchived
            ? (code === 'changed'
              ? `[accounts] ${intoId}: its credential file changed since the merge read it and could not go back to its name — the fresher file rests archived in its folder and its own name is empty; ${folded}`
              : `[accounts] ${intoId}: the merge could not write its credential file (${code}) and the file read could not go back to its name — ${rests}, and its own name is empty; ${folded}`)
            : code === 'changed' || code === 'symlink'
              ? `[accounts] ${intoId}: its credential file changed or went since the merge read it — the folded row's file is not written over it; what is there stands, and ${folded}`
              : `[accounts] ${intoId}: the merge could not write its credential file (${code}) — what is there stands, and ${folded}`);
          if (facts) facts.stood = { why: stood.restsArchived ? 'archived' : code === 'changed' || code === 'symlink' ? 'changed' : 'error', code };
          if (foldedWhy && facts) facts.foldKept = path.relative(this.dataDir, fromDir);   // r3042 (4): WHERE the new sign-in is (no row names that folder)
        }
      }
      // the folded dir's archived dead logins MOVE to the survivor before the rm (verify r1 F12 — never destroyed)
      fs.mkdirSync(intoDir, { recursive: true, mode: 0o700 });
      const moved = require('./account-material.js').moveCredentialArchives(fromDir, intoDir);
      // r2928 (3): the folded row's folder is NOT removed while a sign-in of it could not be moved — said by name, once
      if (foldKept || (moved && moved.left)) console.log(`[accounts] ${intoId}: the folded row's sign-in could not be moved beside it (${foldKept || 'an archive did not move'}) — its folder ${fromId} is kept, not removed`);
      else fs.rmSync(fromDir, { recursive: true, force: true });
      if (moved && moved.left && facts) facts.foldKept = path.relative(this.dataDir, fromDir);
    } catch (e) {   // r3042 (6): any other failure of the fold's files (the settings file's write, a folder step) said by name — never silent
      console.log(`[accounts] ${intoId}: the merge could not move the folded row's files (${String((e && (e.code || e.name)) || 'error')}) — the survivor keeps what it has; the folded row's folder ${fromId} is kept, not removed`);
      if (facts) facts.foldKept = path.relative(this.dataDir, fromDir);
    }
    if (from.hostLogins) into.hostLogins = { ...(from.hostLogins), ...(into.hostLogins || {}) };
    if (!into.email && from.email) into.email = from.email;
    if (from.addressShared) into.addressShared = true;
    if (from.wordShared) into.wordShared = true;   // (.468: after «another account» no word vouches, on the survivor neither, which may have taken that word)
    // long-lived token survives the fold (B-211a) — and is CHECKED on the survivor like a re-bind (lane oat-identity-fix-r3,
    // verify r3 L-R1): its post-check armed with the token's generation, the survivor's first-token instant kept; the folded
    // row's check goes with the row, what it filed resolved (below, once saved)
    const foldedCheck = from.oatCheck || null;
    if (!into.oatEnc && from.oatEnc) { this._oatSaveIdentity(into, Date.now()); into.oatEnc = from.oatEnc; into.oatMintedAt = from.oatMintedAt; if (!into.oatShape && from.oatShape) { into.oatShape = from.oatShape; if (from.oatShapeSource) into.oatShapeSource = from.oatShapeSource; if (from.oatShapeAt) into.oatShapeAt = from.oatShapeAt; } into.oatCheck = { state: 'pending', since: Date.now(), gen: into.oatMintedAt }; }
    if (!into.note && from.note) into.note = from.note;
    if (this._state.defaultAccountId === fromId) this._defaultGoes(this._state, 'defaultAccountId', intoId, 'folded');
    this._state.accounts = this._state.accounts.filter((x) => x.id !== fromId);
    this._oatFileFacts.delete(fromId);
    // the MERGE carries the tie onto the survivor: its folder now holds the folded sign-in (r2915). …THAT SIGN-IN's OWN PROOF WITH IT (.468) and nothing else: a fold that brought none leaves the survivor's tie
    // and what is proved of it as they are (a /login inside one of its conversations was tied to the config of the login before it, and proved to be that one)
    if (brought || !this._hasTie(intoId)) this._noteLoginTie(intoId, { fresh: true, proves: false });
    if (brought) { try { if (into.loginTie) reloginKnown.carryProof(this.dataDir, fromId, intoId, into.loginTie.rte); } catch { } delete into.reloginDone; }   // a newer sign-in: what was answered about the one before it is over
    try { reloginKnown.forget(this.dataDir, fromId); } catch { }
    if (this._loginTies) this._loginTies.delete(fromId);   // …and the folded row's own fingerprint leaves with it (r2972 5)
    this._displayForget(from); this._displaySeed(into);   // B-360d: the folded folder is gone; the survivor's facts are what the fold just wrote
    this._notify();
    // r3782: the survivor's token in the file before the person hears of the merge — only when a sign-in field is there (r3977 (5)); r3977 (2): the merge's file moves ran before it (no undo), so memory has the
    // fold from here on (nothing starts on a row whose folder is gone), and a landing that fails is said at the end
    const signIn = !!(into.oatEnc || from.oatEnc || into.keyEnc || from.keyEnc);
    const unlanded = signIn ? yield { why: 'the merge of the two accounts', goesOn: true } : (this._save(), null);
    this._oatCheckReplaced(fromId, foldedCheck, 'the row was folded into ' + (into.name || intoId));
    if (into.oatEnc) this.syncOatFile(intoId).catch(() => { }); // ours is re-derived on the survivor
    this._notify();
    if (unlanded) throw Object.assign(unlanded, { merged: this.rowOf(intoId) });   // the fold HAPPENED: its caller wakes the survivor
    return this.rowOf(intoId);   // B-360d: one row by its id, never a whole list
  }

  /** Write-through from a host identity probe (2.204.0): remember which
   *  machines hold a per-account login dir for each account, so EVERY view
   *  (incl. the local one, which probes no host) can say "logged in on X"
   *  instead of a bare "not logged in" (real report: an account whose only
   *  login lived on the devbox read as dead on the local view). Cleared for a
   *  host when its probe stops listing the account. */
  noteHostLogins(hostId, ids) {
    if (!hostId) return;
    const set = new Set(ids || []);
    let changed = false;
    for (const a of this._state.accounts) {
      const has = !!a.hostLogins?.[hostId];
      if (set.has(a.id) && !has) { (a.hostLogins ||= {})[hostId] = Date.now(); changed = true; }
      else if (!set.has(a.id) && has) {
        delete a.hostLogins[hostId];
        if (!Object.keys(a.hostLogins).length) delete a.hostLogins;
        changed = true;
      }
    }
    if (changed) { this._save(); this._notify(); }
  }

  /** Decrypted key VALUE for the reveal dialog (API-key accounts only).
   *  Same trust model as the mounts config endpoint (2.108.8, user
   *  directive): single-user instance, cookie-authed — blank secrets that
   *  can never be re-read are worse than showing them on request (real
   *  incident: a removed key was unrecoverable; the Console never re-shows
   *  values). */
  revealKey(id) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('unknown account');
    if (!a.keyEnc) throw new Error('not an API-key account');
    return this._dec(a.keyEnc);
  }

  /** lane vault-contents-window: THE VAULT WINDOW's rows of this store — one per sealed field (an API key, a long-lived
   *  token), masked: the ciphertext rides only to src/vault-inventory.js's length class (rowOf keeps none of it). */
  vaultRows() {
    const out = [];
    for (const a of this._state.accounts) {
      if (!a || !a.id) continue;
      let detail = ''; try { detail = (harnessOf(this._acctBackend(a)) || {}).label || ''; } catch { /* an unknown harness: no detail */ }   // the harness's own name (the kind word says the rest)
      if (a.keyEnc) out.push({ entry: a.id, field: 'key', kind: 'api-key', label: a.name || a.id, detail, createdAt: a.createdAt || null, cipher: a.keyEnc });
      if (a.oatEnc) { const f = a.oatMintedAt ? this._oatFact(a) : null; out.push({ entry: a.id, field: 'oat', kind: 'long-lived-oauth-token', label: a.name || a.id, detail: [detail, 'setup-token'].filter(Boolean).join(' · '), createdAt: a.oatMintedAt || null, cipher: a.oatEnc, expiresAt: f ? f.validUntil : null }); }   // lane vault-one-door: 「长期 OAuth 令牌」 · setup-token; lane vault-window-v2: when it stops working (the row's 「N 天后到期」)
    }
    return out;
  }
  /** lane vault-contents-window: ONE value (the Vault window's reveal, inside its 5-minute window) — null when gone. */
  vaultReveal(entry, field) {
    const a = this._state.accounts.find((x) => x && x.id === entry);
    const blob = a ? (field === 'key' ? a.keyEnc : field === 'oat' ? a.oatEnc : null) : null;
    return blob ? this._dec(blob) : null;
  }

  /** Free-text provenance/annotation shown as a dim tag in the roster —
   *  answers "where did this key come from?" (real report: a key imported
   *  from a host read as live-shared from it; the note + originHost make the
   *  independent-copy semantics visible). */
  /** A member's SERVE state (2026-10-08, lane pool-subscription-lapsed): `{state: 'lapsed', since, why, lastFail}`
   *  when its subscription stopped serving (the harness's closed census — quota.classifyServeFailure), or null.
   *  ON THE ACCOUNT RECORD, through the one atomic writer (`_save`: tmp + rename) — never a sidecar — so it
   *  survives a restart; the member's pool membership, note, links and readings are untouched. Cleared only by
   *  the engine on positive evidence (a reading of the member's own window after `lastFail`). */
  serveStateOf(id) {
    const a = this._state.accounts.find((x) => x.id === id);
    return a && a.serve && typeof a.serve === 'object' ? { ...a.serve } : null;
  }
  setServeState(id, serve) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('unknown account');
    if (serve == null) { if (!a.serve) return null; delete a.serve; }
    else {
      if (serve.state !== 'lapsed') throw new Error(`unknown serve state: ${serve.state}`);
      const since = Number(serve.since), lastFail = Number(serve.lastFail);
      if (!(since > 0) || !(lastFail > 0)) throw new Error('serve.since and serve.lastFail must be instants');
      if (!a.serve) this.startsAskAgain();   // row B-04b2: a start on its way to it chooses again
      a.serve = { state: 'lapsed', since, why: String(serve.why || '').slice(0, 200), lastFail, ...(typeof serve.fp === 'string' && serve.fp ? { fp: serve.fp.slice(0, 400) } : {}), ...(typeof serve.todoId === 'string' && serve.todoId && serve.todoId.length <= 80 ? { todoId: serve.todoId } : {}) };
    }
    this._save();
    this._notify();
    return a.serve ? { ...a.serve } : null;
  }
  /** THE LAST FAILED QUOTA PROBE (lane auto-cli-oat-unprobeable, 2026-10-22): `{at, ok: false, why}` ON the account record,
   *  through the one atomic writer (`_save`: tmp + rename) — never a sidecar — so the reason survives a restart (a failed
   *  probe's retry is hours away under the backoff). Written by the ONE probe door (usage-routes refreshViaCliPanel, ⟳ and
   *  auto-cli alike) with the reason already scrubbed there (src/auto-cli-model.js probeWhyText — bounded and
   *  secret-shapes-redacted; scrubbed again here, idempotent); dropped by the door's next WRITTEN answer (null). The row
   *  carries it (`probe`) and its age chip says it. A write only when the fact moved: a cleared record is not re-saved. */
  probeOf(id) {
    const a = this._state.accounts.find((x) => x.id === id);
    return a ? probeRecordOf(a.probe) : null;
  }
  noteProbe(id, probe) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('unknown account');
    if (probe == null) { if (!a.probe) return null; delete a.probe; }
    else {
      const p = probeRecordOf({ ...probe, ok: false });
      if (!p) throw new Error('probe needs an instant and a reason');
      a.probe = p;
    }
    this._save();
    this._notify();
    return a.probe ? { ...a.probe } : null;
  }
  /** THE LONG-LIVED TOKEN'S IDENTITY (lane oat-identity-postcheck, B-3102 (a)(b)) — two facts ON the account
   *  record, through the one atomic writer (`_save`), never a sidecar. `oatCheck` = the passive post-check of the
   *  CURRENT token: {state: 'pending'|'confirmed'|'mismatch', since (= the token's save), at, why, fp, others,
   *  todoId} — armed by every save (setOat / moveOat), dropped with the token (clearOat). `oatAnchor` = the window
   *  an owner-confirmed pick stated for this row's token (src/oat-identity-model.js
   *  anchorFromProbe) — read by the mint's ladder and the post-check, NEVER by the reading guard (the `.window-`
   *  sidecar stays the slot's). The PURE verdict is src/oat-identity-model.js; the ONE orchestrator is
   *  src/server/oat-identity.js. `_oatCheckHook(id, prevCheck, why)` = that orchestrator, told when a save or a
   *  removal replaces a check (it resolves the notice the old one filed). */
  oatCheckOf(id) {
    const a = this._state.accounts.find((x) => x.id === id);
    return a && a.oatEnc && a.oatCheck && typeof a.oatCheck === 'object' ? { ...a.oatCheck } : null;
  }
  /** is ANY row's token check armed (pending)? — the engine's turn-end stamp asks this before it reads a token file */
  oatArmed() { return this._state.accounts.some((a) => a && a.oatEnc && a.oatCheck && a.oatCheck.state === 'pending'); }
  setOatCheck(id, check) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('unknown account');
    if (!a.oatEnc) throw new Error('no long-lived token on this account');
    if (!check || !['pending', 'confirmed', 'mismatch'].includes(check.state) || !(Number(check.since) > 0)) throw new Error('oatCheck needs a state and the token\'s save instant');
    const str = (v, n) => (typeof v === 'string' && v ? v.slice(0, n) : null);
    const c = { state: check.state, since: Number(check.since) };
    for (const k of ['at', 'gen', 'armedAt']) if (Number(check[k]) > 0) c[k] = Number(check[k]);
    for (const [k, n] of [['why', 300], ['fp', 400], ['via', 40], ['on', 20], ['todoId', 80], ['anchorFp', 400]]) if (str(check[k], n)) c[k] = str(check[k], n);
    if (Array.isArray(check.others) && check.others.length) c.others = check.others.filter((x) => typeof x === 'string' && x).slice(0, 8);
    // lane oat-identity-fix (verify r1): weekly windows only ({sevenDay, scoped}) — the K-run's suspects, the mark's own
    // window and the anchor it was judged by (F2 / F5), and ONE open ask (F4 hint / F6 anchor) with the window it names
    const wk = (w) => { if (!w || typeof w !== 'object') return null; const sc = {}; for (const [k, v] of Object.entries(w.scoped || {})) if (Number(v) > 0) sc[String(k).toLowerCase().slice(0, 60)] = Number(v); const sd = Number(w.sevenDay) > 0 ? Number(w.sevenDay) : null; return sd || Object.keys(sc).length || str(w.orgUuid, 80) ? { sevenDay: sd, scoped: sc, ...(str(w.orgUuid, 80) ? { orgUuid: str(w.orgUuid, 80) } : {}), ...(Number(w.at) > 0 ? { at: Number(w.at) } : {}) } : null; };
    if (Array.isArray(check.run) && check.run.length) { const run = check.run.map(wk).filter(Boolean).slice(-4); if (run.length) c.run = run; }
    for (const k of ['win', 'anchorWin']) { const w = wk(check[k]); if (w) c[k] = w; }
    if (check.ask && typeof check.ask === 'object' && ['hint', 'anchor'].includes(check.ask.kind)) {
      c.ask = { kind: check.ask.kind, ...(str(check.ask.todoId, 80) ? { todoId: str(check.ask.todoId, 80) } : {}), others: (Array.isArray(check.ask.others) ? check.ask.others : []).filter((x) => typeof x === 'string' && x).slice(0, 8), ...(wk(check.ask.win) ? { win: wk(check.ask.win) } : {}), ...(Number(check.ask.at) > 0 ? { at: Number(check.ask.at) } : {}), ...(check.ask.lost === true && check.ask.kind === 'anchor' ? { lost: true } : {}) };
    }
    // lane oat-identity-fix-r3: a conversation whose road is unknown read the token (judged nothing) — the roster says so
    if (check.unknownRoad && typeof check.unknownRoad === 'object' && Number(check.unknownRoad.at) > 0) c.unknownRoad = { at: Number(check.unknownRoad.at), ...(str(check.unknownRoad.sid, 80) ? { sid: str(check.unknownRoad.sid, 80) } : {}) };
    a.oatCheck = c;
    this._save();
    this._notify();
    return { ...c };
  }
  oatAnchorOf(id) {
    const a = this._state.accounts.find((x) => x.id === id);
    return a && a.oatAnchor && typeof a.oatAnchor === 'object' ? { ...a.oatAnchor, scoped: { ...(a.oatAnchor.scoped || {}) } } : null;
  }
  /** every row's token anchor, {id: anchor} (the post-check names whose window a token's reading carries) */
  oatAnchors() {
    const out = {};
    for (const a of this._state.accounts) if (a && a.oatAnchor && typeof a.oatAnchor === 'object') out[a.id] = { ...a.oatAnchor, scoped: { ...(a.oatAnchor.scoped || {}) } };
    return out;
  }
  setOatAnchor(id, anchor) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('unknown account');
    if (anchor == null) { if (!a.oatAnchor) return null; delete a.oatAnchor; }
    else {
      const sevenDay = Number(anchor.sevenDay) > 0 ? Number(anchor.sevenDay) : null;
      const scoped = {};
      for (const [k, v] of Object.entries(anchor.scoped || {})) if (Number(v) > 0) scoped[String(k).toLowerCase().slice(0, 60)] = Number(v);
      if (!sevenDay && !Object.keys(scoped).length) throw new Error('an anchor needs a weekly window');
      if (anchor.how !== 'owner-confirmed') throw new Error(`unknown anchor proof: ${anchor.how}`);
      a.oatAnchor = { sevenDay, scoped, how: anchor.how, at: Number(anchor.at) || Date.now(), ...(typeof anchor.orgUuid === 'string' && anchor.orgUuid ? { orgUuid: anchor.orgUuid.slice(0, 80) } : {}), ...(typeof anchor.fp === 'string' && anchor.fp ? { fp: anchor.fp.slice(0, 400) } : {}), ...(typeof anchor.mint === 'string' && anchor.mint ? { mint: anchor.mint.slice(0, 40) } : {}), ...(typeof anchor.followed === 'string' && anchor.followed ? { followed: anchor.followed.slice(0, 40) } : {}) };
    }
    this._save();
    this._notify();
    return a.oatAnchor ? { ...a.oatAnchor } : null;
  }
  _oatCheckReplaced(id, prev, why) { if (prev && typeof this._oatCheckHook === 'function') { try { this._oatCheckHook(id, prev, why); } catch { } } }
  /** The first instant this row held a long-lived token (lane oat-identity-fix-r2): a `.window-` stamp written before
   *  stamps named their producer is the row's identity only when it is older (null = the row never held one). */
  oatFirstAtOf(id) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) return null;
    return Number(a.oatFirstAt) > 0 ? Number(a.oatFirstAt) : (Number(a.oatMintedAt) > 0 ? Number(a.oatMintedAt) : null);
  }
  /** a save on row `a` (setOat / moveOat's target): the first-token instant kept (set once), and the previous token's
   *  MINT-PROBE anchor RETIRED — it was that token's own reading (`self`), never this row's identity; an anchor the
   *  owner answered (or one that followed a re-anchor proven without the token) stays (verify r2 F-A / A3) */
  _oatSaveIdentity(a, now) {
    if (!(Number(a.oatFirstAt) > 0)) a.oatFirstAt = Number(a.oatMintedAt) > 0 ? Math.min(Number(a.oatMintedAt), now) : now;
    if (a.oatAnchor && a.oatAnchor.mint && !a.oatAnchor.followed) delete a.oatAnchor;
  }

  setNote(id, note) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('unknown account');
    const v = String(note || '').trim().slice(0, 120);
    if (v) a.note = v; else delete a.note;
    this._save();
    return this.rowOf(id);   // B-360d: one row by its id, never a whole list
  }

  *adding({ name, key, source = 'manual', originHost = null } = {}) {
    this._refuseWhileHeld();   // r2947 (2) / r3043: an adding or changing act over a list that could not be read is refused by name
    key = String(key || '').trim();
    if (!/^sk-ant-/.test(key)) throw new Error('not an Anthropic API key (must start with sk-ant-)');
    const tail = key.slice(-8);
    // Idempotent: re-adding the same key returns the existing record.
    for (const a of this._state.accounts) {
      if (a.tail === tail) {
        try { if (this._dec(a.keyEnc) === key) return { id: a.id, name: publicNameOf(a), existing: true }; } catch { }   // no tail in an answer, nor in its name (B-ba7d: any caller reads it)
      }
    }
    const a = {
      id: 'acct-' + crypto.randomBytes(6).toString('hex'),
      name: String(name || '').trim().slice(0, 60) || 'API key',   // never the tail in a NAME (B-ba7d: a name travels in every list, push and payload)
      keyEnc: this._enc(key),
      tail,
      source,
      // provenance: the machine this key was imported FROM (display only —
      // the record is an independent copy in this store, not live-linked)
      ...(originHost ? { originHost: String(originHost).slice(0, 60) } : {}),
      createdAt: Date.now(),
    };
    yield { why: 'the key', change: (list) => { list.accounts.push({ ...a }); } };   // r3782
    this._notify();
    return { id: a.id, name: publicNameOf(a) };   // no tail in an answer, nor in its name (B-ba7d)
  }

  rename(id, name) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('account not found');
    a.name = String(name || '').trim().slice(0, 60) || a.name;
    this._save();
    this._notify();
    return { id: a.id, name: publicNameOf(a) };   // no tail in an answer, nor in its name (B-ba7d)
  }

  // Manual identity backfill: some login flows leave a subscription's creds dir
  // without the identity file (.claude.json oauthAccount) — creds work, but the
  // email is unknowable from disk. The email is what links a named account to
  // the machine's own CLI login (usage merge/dedup), so let the user declare it.
  // Stored on the account record; list() uses it only when the dir has none.
  setEmail(id, email) {
    const a = this._state.accounts.find((x) => x.id === id);
    if (!a) throw new Error('account not found');
    a.email = String(email || '').trim().slice(0, 120) || undefined;
    this._save();
    this._notify();
    return { id: a.id, name: publicNameOf(a), email: a.email || null };   // B-ba7d: never a tail in a name
  }

  // `opts.chooseDefault(poolId, fromId)` / `opts.chooseLink(poolId, fromId, sessKey)` = the ENGINE's decision for a
  // pool default / a per-session link that pointed at the deleted account (verify r2): the store has no usage cache
  // to decide with, so without them the heal below keeps its no-engine fallback (the first live member / the default).
  *removing(id, opts = {}) {
    const a = this.get(id);
    if (!a) throw new Error('account not found');
    const hadSignIn = !!(a.keyEnc || a.oatEnc);   // r3782: its removal is in the file before anything else of it goes
    // (lane pool-provider-latents, q-055 M2) the provider it served, read while the store still knows it: the heal below
    // re-points its conversations only onto THAT provider, and the engine's removal verdicts name it (goneProviderOf)
    let goneProvider = null; try { goneProvider = this.memberProviderOf(id); } catch { }
    const wipes = this._acctType(a) === 'subscription' && this._keepsSignIn(this._acctBackend(a));
    // B-e381 (主开发 r4680) law 1: the folder's wipe is OWED from the removal's first store write — the row rides the SAME write that takes
    // the record off the file, so a crash anywhere after leaves no folder nobody knows of; it is dropped once the folder is gone
    // (r5260) once per id (a removal of an id a config import brought back replaces its old row), and the provider's CODE it served
    // (no name: the retry's heal keeps q-055 M2 — never a conversation onto another provider — after a restart forgot it)
    const owes = wipes ? { id, harness: this._acctBackend(a), since: Date.now(), pools: 0, ...(this._providerKeyOf(goneProvider) ? { provider: this._providerKeyOf(goneProvider) } : {}) } : null;
    const goes = (list) => {
      const at = list.accounts.findIndex((x) => x.id === id); if (at >= 0) list.accounts.splice(at, 1);
      for (const f of this._defaultIdFields()) if (list[f] === id) this._defaultGoes(list, f, null, 'account-gone'); // every harness's default field
      // (row B-6631) …and a pool that has nobody left by it: no new conversation could start there. The page says both before the press (src/lib/manage-agents.js _afterWords)
      const here = (m) => list.accounts.some((x) => x.id === m), empty = (p) => { const own = p && this._acctType(p) === 'pooled' ? listedOf(p) : null; return !!own && own.includes(id) && !own.some(here); };
      for (const f of this._defaultIdFields()) if (empty(list.accounts.find((x) => x.id === list[f]))) this._defaultGoes(list, f, null, 'pool-empty');
      if (owes) { this._dropKept(id, list); this._keptRows(list).push({ ...owes }); }
    };
    // 主开发 r4168 (MUST 1): a row that held a sign-in is OFF THE FILE before its pools are healed and its folder wiped (a kill after the wipe never brings it back with its sign-in and its pools). Till then
    // the row stands whole, in memory too: nothing reads a pool's link to a member that is gone. The act still finishes (it has no undo) and a landing that fails is said at its end (r3977 (2))
    let unlanded0 = null;
    // …and nothing new starts on it (r18304): its folder goes behind that landing
    if (hadSignIn) { const off = this.going(id); unlanded0 = yield { why: 'the removal of the account', change: goes, goesOn: true }; off(); } else { goes(this._state); this._save(); }
    this._stays(id); if (wipes) try { reloginKnown.forget(this.dataDir, id); } catch { }   // (.468: who it was signed in as is kept no longer than the row)
    (this._gone || (this._gone = new Map())).set(id, { provider: goneProvider, name: a.name || null });
    // POOL HYGIENE (2.335.0, real report: deleting the account a pool was
    // sitting on left the pool's default symlink AND per-session links
    // dangling — the whole pool showed signed-out and running sessions read
    // creds through a dead link until some spawn happened to heal it).
    // Deleting a member must leave every pool self-consistent NOW.
    // (B-e381's second unit, 主开发 r4613) EVERY harness that keeps a sign-in here (its creds row — never a harness's name) has pools
    // to heal: «this harness reports usage by its sign-in» (oauthUsage, the old gate) is not «this harness has pools». THE ORDER: the
    // links move BEFORE the member's folder is wiped; a heal that failed keeps the folder standing and the answer says so
    let kept = null, more = wipes;   // (`more`: the list changes again below, so it is saved again)
    const owedRow = wipes ? (this._state.keptSignIns || []).find((r) => r && r.id === id) || null : null;
    if (wipes) {
      // poolMembers below does not offer the removed account
      const failed = this._healPoolsAfterRemoval(id, { ...opts, removedProvider: goneProvider });
      if (failed.length) { kept = { pools: failed.length, codes: [...new Set(failed.map((f) => f.code))] }; if (owedRow) owedRow.pools = failed.length; }
    }
    if (this._acctType(a) === 'pooled') {   // B-54e3 U1c: what was kept of its links goes with the pool; B-f8f8: a move of one that is out brings none back
      for (const { sessKey } of this._movesOf(id)) this._overtakes(id, sessKey, null);
      this._links.drop(id); for (const k of [...this._linkRowed.keys()]) if (k.startsWith(id + '|')) this._linkRowed.delete(k);
    }
    // Isolated-login accounts own a creds dir — wipe it (best-effort).
    if (this._acctType(a) === 'pooled') this._takePoolLinks(id, this._acctBackend(a), typeof opts.runningOn === 'function' ? opts.runningOn(id) || [] : []);
    else if (this._acctType(a) === 'subscription') {
      // (r5260) ONE RULE FOR BOTH WIPES: the removal's own wipe also asks the links' fresh read — a link that still names the folder,
      // or one that cannot be read, keeps it (owed, said), as the retry's does
      if (owedRow && !kept) { const reading = this._linksReading(id); if (reading) { kept = { pools: reading, codes: [] }; owedRow.pools = reading; } }
      if (!kept) { const no = this._setAside(this._acctBackend(a), id); if (no) { kept = { pools: 0, codes: [no] }; console.warn(`[accounts] a removed account's folder is KEPT: its conversations could not be set aside (${no}); it is tried again with the next removal`); } }   // row B-333c
      if (kept && !kept.pools) { /* said above */ } else if (kept) console.warn(`[pool] a removed member's sign-in folder is KEPT: ${kept.pools} pool(s) could not be moved off it (${kept.codes.join(', ') || 'a link still names it or cannot be read'}) — its links still read it`);   // B-e381: names no account
      else { try { fs.rmSync(this._acctDir(this._acctBackend(a), id), { recursive: true, force: true }); } catch { } }
      if (owedRow && !kept && this._folderState(this._acctDir(this._acctBackend(a), id)).gone) this._dropKept(id);   // B-e381 (r4680): wiped — nothing owed («gone» only on no such file)
    }
    // B-e381 (r4680 / r5260): A PERSON's REMOVAL retries each other owed wipe — ONLY when its route asks (`retryKept`, set by DELETE
    // /api/accounts/:id alone): the sign-in sweep's discard of a never-finished row (at every start and every sign-in press) and the
    // relogin's rollback call remove() too, and they never reach it — never a timer, never a start
    if (opts.retryKept === true) for (const r of [...(this._state.keptSignIns || [])]) if (r.id !== id) {   // (never makes the field: a list with no owed wipe stays as it was)
      more = true;
      try { const o = this._retryKeptRow(r, opts); console.warn(`[pool] a kept sign-in folder (${r.harness}), retried at a removal: ${o.cleared ? 'cleared' : o.gone ? 'already gone — its row dropped' : o.live ? 'an account holds it again — nothing deleted, its row dropped' : o.kept.pools ? 'kept again: a pool still reads it' : 'kept again: it could not be deleted'}`); }   // names no account
      catch (e) { console.warn(`[pool] a kept sign-in folder's wipe was not retried: ${(e && e.code) || 'error'}`); }
    }
    this._displayForget(a);   // B-360d: the folder's kept facts go with it
    this._notify();   // the pages hear it before its second landing is waited for
    // r3977 (2): a landing that fails is said AFTER the act finished (the pools healed, the folder wiped, every page told) — the person's retry never meets a half-done removal
    const unlanded = !more ? null : hadSignIn ? yield { why: 'the removal of the account', goesOn: true } : (this._save(), null);
    // B-e381 (formed with B-574d's r3977): a landing that fails is said at the end as before, and a kept folder rides it (keptFolder)
    const owed = unlanded || unlanded0;
    if (owed) { if (kept) owed.keptFolder = kept; throw owed; }
    return kept ? { keptFolder: kept } : {};   // B-e381: the removal's answer — the folder kept when a pool could not be moved off it
  }
  /** (row B-6631) A POOL IS TAKEN APART, AND WHAT RUNS ON IT GOES ON: each running conversation reads its sign-in through a link of the pool's, at every turn (the program was started on that path), so the links of `running` (their keys, as the hub
   *  knows them) stay until each has ended (leftGonePool, and the start's sweep). They stand on the account each has now: nobody moves them any more. Where a program has no link of a conversation's own, the pool's one link stays as long as one of
   *  them runs. An unlink ONLY: the target is a real account's folder (rm never follows a link) */
  _takePoolLinks(id, be, running = []) {
    const live = new Set(running.map(String)), dir = this.poolLinksDir(id);
    if (!(live.size && !capsOf(be).planC)) try { fs.unlinkSync(this._acctDir(be, id)); } catch { }
    if (!live.size) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } return; }
    let names = []; try { names = fs.readdirSync(dir); } catch { }
    for (const k of names) if (!live.has(k)) try { fs.rmSync(path.join(dir, k), { force: true }); } catch { }
    console.log(`[pool] ${id}: taken apart under ${live.size} running conversation(s) — each keeps its sign-in until it ends`);
  }
  /** …one of them ended (`takeAway`: its caller's removal of a file, off the loop; `still`: the keys that run on it yet) */
  leftGonePool(poolId, sessKey, still, takeAway) {
    if (!/^pool-[\w-]+$/.test(String(poolId || '')) || this.held() || this.get(poolId)) return false;
    takeAway(this.sessionPoolLinkPath(poolId, sessKey)); if (still.length) return true;
    for (const h of listHarnesses()) if (h.creds && h.creds.subsDirName && !capsOf(h.id).planC && this._linkStands(this._acctDir(h.id, poolId))) takeAway(this._acctDir(h.id, poolId));
    return true;
  }
  _linkStands(p) { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } }
  /** …and at the start: a gone pool's one link that nothing runs on (`on` = the accounts of what runs) → how many went */
  _sweepGonePoolLinks(on) {
    if (this.held()) return 0; let n = 0;
    for (const h of listHarnesses()) {
      const root = h.creds && h.creds.subsDirName ? path.join(this.dataDir, h.creds.subsDirName) : null; if (!root) continue;
      let names = []; try { names = fs.readdirSync(root); } catch { continue; }
      for (const k of names) if (/^pool-/.test(k) && !this.get(k) && !on.has(k) && this._linkStands(path.join(root, k))) try { fs.unlinkSync(path.join(root, k)); n++; } catch { }
    }
    return n;
  }
  /** B-e381: this harness keeps a sign-in here — its descriptor's creds row has a reader (an unknown harness keeps none) */
  _keepsSignIn(be) { try { const c = this._credsOf(be); return !!(c && typeof c.parseAuth === 'function'); } catch { return false; } }
  /** B-e381 (主开发 r4680): the sign-in folders a removal KEPT (a pool it could not move off the member) — one row each, in the store's
   *  own state: { id, harness, since, pools } (no name). Retried only on a person's act (retryKeptWipe, and every later removal). */
  _keptRows(list = this._state) { return list.keptSignIns || (list.keptSignIns = []); }
  _dropKept(id, list = this._state) { const rows = this._keptRows(list), i = rows.findIndex((r) => r && r.id === id); if (i >= 0) rows.splice(i, 1); if (!rows.length) delete list.keptSignIns; }
  keptSignIns() { return (this._state.keptSignIns || []).map((r) => ({ id: r.id, harness: r.harness, since: r.since, pools: r.pools })); }
  /** the links that still read a folder named `id`: every pool's own link and every per-session link, read fresh (never a run's memo).
   *  THE KEEP NEVER READS EMPTY: a link (or a pool's links folder) that cannot be read — anything but «no link here» / «not a link» —
   *  COUNTS AS READING, so an unread keep deletes nothing */
  _linksReading(id) { let n = 0; for (const pool of this._state.accounts.filter((x) => this._acctType(x) === 'pooled')) n += this._poolLinksReading(pool, id); return n + this._goneLinksReading(id); }
  /** …and those of a pool that was taken apart under conversations that run yet (_takePoolLinks): a folder that one of them reads is kept too. (While the list of accounts is not read, no pool is gone) */
  _goneLinksReading(id) {
    if (this.held()) return 0; let n = 0;
    const list = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } }, gone = (dir) => list(dir).filter((k) => /^pool-/.test(k) && !this.get(k)).map((k) => path.join(dir, k));
    const reads = (p) => { try { return path.basename(fs.readlinkSync(p)) === id; } catch { return false; } };
    for (const dir of gone(path.join(this.dataDir, 'pool-links'))) n += list(dir).filter((k) => reads(path.join(dir, k))).length;
    for (const h of listHarnesses()) if (h.creds && h.creds.subsDirName) n += gone(path.join(this.dataDir, h.creds.subsDirName)).filter(reads).length;
    return n;
  }
  /** ONE pool's links that read a folder named `id` — its own link and its per-session links, read fresh; the heal's «did this pool
   *  reference it» reads the same (r5260: one rule) */
  _poolLinksReading(pool, id) {
    const reads = (p) => { try { return path.basename(fs.readlinkSync(p)) === id; } catch (e) { return !(e && (e.code === 'ENOENT' || e.code === 'EINVAL' || e.code === 'ENOTDIR')); } };
    let n = reads(this._poolLinkDir(pool)) ? 1 : 0;
    let names = []; try { names = fs.readdirSync(this.poolLinksDir(pool.id)); } catch (e) { if (!(e && (e.code === 'ENOENT' || e.code === 'ENOTDIR'))) n++; }
    for (const k of names) if (!LAID_BESIDE.test(k) && reads(this.sessionPoolLinkPath(pool.id, k))) n++;
    return n;
  }
  /** (r5296) the provider a kept row's CODE names, with its label (an unplaced mark says the provider's words, never its raw code):
   *  the harness's own subscription provider, or the provider a member here serves under that code; else the code alone */
  _providerOfCode(code, harness) {
    if (!code) return null;
    try { const fp = this.firstPartyProviderOf(harness); if (this._providerKeyOf(fp) === code) return fp; } catch { }
    for (const x of this._state.accounts) { try { const p = this.memberProviderOf(x.id); if (this._providerKeyOf(p) === code) return p; } catch { } }
    return { id: code };
  }
  /** (row B-333c) BEFORE AN ACCOUNT's FOLDER IS WIPED: the conversations that its program keeps in there are set aside (its store's `setAside`: Antigravity's alone stand there) → null · the code why they could not be: then that folder stays, without its sign-in, owed as one that could not be wiped */
  _setAside(harness, id, dir = this._acctDir(harness, id)) {
    let st = null; try { st = harnessOf(harness).store; } catch { } if (!st || typeof st.setAside !== 'function') return null;
    try { st.setAside(dir, id, this.dataDir); return null; } catch (e) {
      const auth = (this._credsOf(harness) || {}).authFile; if (typeof auth === 'string') try { fs.rmSync(path.join(dir, auth), { force: true }); } catch (e1) { console.warn(`[accounts] the sign-in in a removed account's folder that stays could not be removed (${(e1 && e1.code) || 'error'}); it is tried again with the folder`); }   // (the folder stays for its conversations alone: nobody reads it by a link any more, that was asked just before)
      return (e && e.code) || 'error';
    }
  }
  /** (r5260) a folder's state, read without following a link: «gone» ONLY on no such file; any other failure is «unread» (kept, said) */
  _folderState(dir) { try { fs.lstatSync(dir); return { there: true }; } catch (e) { return e && e.code === 'ENOENT' ? { gone: true } : { unread: (e && e.code) || 'error' }; } }
  /** one owed wipe, tried: (law 4) that ONE folder, by the id and harness the row holds — a row whose folder is already gone is
   *  dropped and said; links that still read it are moved first by the removal's own road (the heal); the folder goes only when NO
   *  link reads it — else it is kept again and said again. → { cleared } | { gone } | { live } | { kept: { pools, codes } } */
  _retryKeptRow(row, opts = {}) {
    if (!row || typeof row.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(row.id) || !this._keepsSignIn(row.harness)) throw Object.assign(new Error('not a kept sign-in folder'), { code: 'not-kept' });
    try {
      // an account that holds this id again (a config import brought its record back) owns the folder: nothing is deleted, the row goes
      if (this._state.accounts.some((x) => x && x.id === row.id)) { this._dropKept(row.id); return { live: true }; }
      const dir = this._acctDir(row.harness, row.id), heal = { ...opts, removedProvider: this._providerOfCode(row.provider, row.harness) };   // (r5260 / r5296) the provider it served, with its label
      const at = this._folderState(dir);
      if (at.unread) { row.tried = Date.now(); return { kept: { pools: row.pools || 0, codes: [at.unread] } }; }   // (r5260) a folder that cannot be read is kept and said — never dropped as gone
      if (at.gone) { try { this._healPoolsAfterRemoval(row.id, heal); } catch { } this._dropKept(row.id); return { gone: true }; }   // its links healed off the missing folder, as a removal's
      const failed = this._healPoolsAfterRemoval(row.id, heal);   // the removal's own road
      const reading = this._linksReading(row.id);
      if (failed.length || reading) { row.pools = Math.max(failed.length, reading); row.tried = Date.now(); return { kept: { pools: row.pools, codes: [...new Set(failed.map((f) => f.code))] } }; }
      const no = this._setAside(row.harness, row.id); if (no) { row.tried = Date.now(); return { kept: { pools: 0, codes: [no] } }; }   // row B-333c
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { row.tried = Date.now(); return { kept: { pools: 0, codes: [(e && e.code) || 'error'] } }; }
      const after = this._folderState(dir);
      if (!after.gone) { row.tried = Date.now(); return { kept: { pools: 0, codes: [after.unread || 'still-there'] } }; }
      this._dropKept(row.id);
      return { cleared: true };
    } finally { this._notify(); }   // the heal may have moved a pool's links, the row changed: every page told (a re-point notifies)
  }
  /** THE PERSON's DOOR (B-e381, 主开发 r4680): retry one owed wipe by its id — an unread store drops nothing (refused by name) */
  retryKeptWipe(id, opts = {}) {
    this._refuseWhileHeld('clearing a kept sign-in folder');
    const row = (this._state.keptSignIns || []).find((r) => r && r.id === id);
    if (!row) return { unknown: true };
    const r = this._retryKeptRow(row, opts);   // it tells every page itself
    this._save();
    return r;
  }

  /** Every pool that referenced a just-removed member: strip it from explicit
   *  member lists, re-point the default link if it targeted the removed
   *  account, and re-point (or drop, when no member is left) per-session
   *  links that targeted it. Symlink re-points don't care that the old
   *  target dir is about to be rm'd — order-independent of the wipe.
   *  THE PROVIDER (lane pool-provider-latents, q-055 M2): every re-point here is HOT — the running CLI follows the link
   *  by itself, its base URL and model env stay — so it lands only on a member of the deleted account's OWN provider
   *  (`removedProvider`), which serves the conversation's model by construction (one provider, one list); the engine's
   *  pick is taken only when it is one. Nobody of that provider left ⇒ the link is UNPLACED — unlinked and marked
   *  (`unplacedOf`), never re-pointed to another provider: the engine decides it from the deleted member at its next
   *  pass (a member of its provider when one can serve; under 'allow' the cold move with its line; otherwise the
   *  owner's For-you card). The default the same way. No provider read ⇒ one provider (the old heal). */
  _healPoolsAfterRemoval(removedId, { chooseDefault = null, chooseLink = null, removedProvider = null } = {}) {
    const readTarget = (p) => { try { return path.basename(fs.readlinkSync(p)); } catch { return null; } };
    const goneKey = this._providerKeyOf(removedProvider);
    const sameProv = (mid) => goneKey == null || this._providerKeyOf(this.memberProviderOf(mid)) === goneKey;
    const provWord = (removedProvider && (removedProvider.kind || removedProvider.id)) || 'its provider';   // B-ae8c (主开发 r11999): the journal's word for the provider is its kind or its id — never the label a person gave it (journal lines only)
    const failed = [];
    for (const pool of this._state.accounts.filter((x) => this._acctType(x) === 'pooled')) {
      // B-e381 (r4680, the round's should): a failure keeps the member's folder only for a pool that REFERENCED it (its list, its own link
      // or a conversation's link named it) — an unrelated pool's error is said and keeps nothing; a reference that cannot be read counts
      let refs = true;
      try { refs = (Array.isArray(pool.members) && pool.members.includes(removedId)) || this._poolLinksReading(pool, removedId) > 0; } catch { refs = true; }   // (r5260) the links' own read: an unread link counts
      try {
        const was = [SET.setKey(pool.members), SET.keyOf(pool.priority || [])];
        if (Array.isArray(pool.members) && pool.members.includes(removedId)) {
          const rest = pool.members.filter((m) => m !== removedId);
          // NEVER null out the list (review finding, high stakes): null/empty
          // means "ALL logged-in subscriptions" — stripping the LAST explicit
          // member would silently WIDEN the pool onto accounts the user
          // deliberately excluded and re-point billing there. A list of only
          // now-nonexistent ids yields zero members through poolMembers'
          // filter, which is the honest "unusable pool" state.
          if (rest.length) pool.members = rest;
        }
        if (Array.isArray(pool.priority)) pool.priority = pool.priority.filter((m) => m !== removedId); // a deleted account has no place in the manual order
        if (pool.setBy) { const m = SET.carried(pool.setBy.members, was[0], SET.setKey(pool.members)), p = SET.carried(pool.setBy.priority, was[1], SET.keyOf(pool.priority || [])); pool.setBy = { ...(m ? { members: m } : {}), ...(p ? { priority: p } : {}) }; }   // (row B-6631: who chose the rest stays who chose it)
        const alive = this.poolMembers(pool.id);
        const aliveSame = alive.filter((m) => sameProv(m.id)); // (q-055 M2) the deleted member's OWN provider only
        this._movesTurnBack(pool, removedId, (sessKey) => { if (alive.length) this._unplace(pool, sessKey, removedId, removedProvider); });   // B-f8f8: a move onto it that has not landed is not made; one whose rename is behind it already is read below as any link that names it
        if (readTarget(this._poolLinkDir(pool)) === removedId) {   // B-e381: the POOL's own link (its harness's folder), never Claude's path
          if (aliveSame.length) {
            // the ENGINE's decision when it is wired (verify r2) — `aliveSame[0]` only as the no-engine fallback
            let pick = null;
            try { const c = chooseDefault ? chooseDefault(pool.id, removedId) : null; if (aliveSame.some((m) => m.id === c)) pick = c; } catch { }
            const to = aliveSame.find((m) => m.id === pick) || aliveSame[0];
            this.setPoolTarget(pool.id, to.id, { why: 'member-removed' });
            console.warn(`[pool] ${pool.id}: its target was the deleted account — re-pointed to ${to.id}${pick ? ' (decided)' : ''}`);
          } else {
            this._takeLink(pool.id, null, this._poolLinkDir(pool)); // a dangling link reads as a phantom login path; absent = honestly signed-out (B-e381: the pool's own link)
            this._displayForget(pool);   // B-360d: the pool's folder is gone — never a minute of the removed member's identity on its row
            if (alive.length) {
              this._unplace(pool, null, removedId, removedProvider);   // B-87fd (3) (A): the mark and the ledger's row, one writer
              console.warn(`[pool] ${pool.id}: its target was the deleted account and no other ${provWord} member is left — the default is UNPLACED (never moved to another provider)`);
            } else console.warn(`[pool] ${pool.id}: lost its only member to deletion — pool is unusable until a member logs in`);
          }
        }
        for (const l of this.sessionPoolLinks(pool.id)) {
          if (readTarget(l.path) !== removedId) continue;
          // each conversation to where the ENGINE decides for IT (its family view, its pin, its own recent walls —
          // verify r2), else the pool default as before (it had to leave: the account's dir is about to be wiped)
          let chosen = null;
          try { const c = chooseLink ? chooseLink(pool.id, removedId, l.sessKey) : null; if (aliveSame.some((m) => m.id === c)) chosen = c; } catch { }
          const def0 = this.poolCurrent(pool.id), def = leavingHow(this, def0) ? null : def0;   // r18304: never onto a default that is on its way out itself, or holds another account's sign-in
          // (q-055 M2) never the default of ANOTHER provider: the default when it is the deleted member's provider, else that
          // provider's first live member (the engine re-decides it within its provider next pass), else UNPLACED
          const target = chosen || (def && sameProv(def) ? def : null) || (aliveSame[0] ? aliveSame[0].id : null);
          let signIn = null; if (target) { try { signIn = this._memberSignIn(this.get(target)); } catch (e) { console.warn(`[pool] a conversation's link could not move to its member: that member's sign-in cannot be read here (${(e && e.code) || (this.get(target) ? 'refused by its harness' : 'no record of that member')}) — the link is dropped`); } }   // B-e381: the member's OWN harness folder; the reason said, no account named
          if (signIn) {
            require('./account-material.js').repointPoolSymlink(l.path, signIn.dir, signIn.bump);
            this._noteSlot({ sessionId: l.sessKey, poolId: pool.id, from: removedId, to: target, why: 'member-removed' });
          }
          else {
            this._takeLink(pool.id, l.sessKey, l.path);
            if (alive.length) {
              this._unplace(pool, l.sessKey, removedId, removedProvider);   // B-87fd (3) (A): the mark and the ledger's row, one writer
              console.warn(`[pool] ${pool.id}: conversation ${l.sessKey} was on the deleted account and no ${provWord} member can take it — UNPLACED (never moved to another provider; the owner is asked)`);
            }
          }
        }
      } catch (e) { console.warn(`[pool] hygiene after removing ${removedId} failed for ${pool.id}:`, e.message); if (refs) failed.push({ poolId: pool.id, code: (e && e.code) || 'error' }); }
    }
    return failed;   // B-e381: the pools this removal could not move off the member (the caller keeps its folder)
  }

  // null = the CLI's own global login is the default for new sessions. Each
  // backend has its OWN default (claude vs codex). When id is given the backend
  // is derived from the account; when clearing (id null) the caller passes it.
  // A THIRD PARTY'S KEY MAY BE THE DEFAULT (row B-6631, the owner 2026-12-30: «ONLY by the person's own press; it costs by use; nothing ever moves there by itself, a pool never falls onto it»). It is a program's default by its
  // provider's id, so `backend` says whose (one key may serve several). The route takes it from a person alone (src/server/account-usage-routes.js); what it means for a start is src/ws-create.js's (`byUse`).
  setDefault(id, backend = 'claude', { by = null, undo = false } = {}) {
    this._refuseWhileHeld();   // r2947 (2) / r3043: an adding or changing act over a list that could not be read is refused by name
    let be = backend;
    if (id != null && isThirdParty(id)) {
      const lock = this._providersLockOf(); if (lock.providersUnread) throw Object.assign(new Error(lock.providersUnread), { code: 'providers_unread' });
      const p = this.providerRecordOf(id), field = harnessExists(be) ? (this._credsOf(be) || {}).defaultIdField : null;
      if (!field || !p || p.known === false || !providerServesHarness(p, be)) throw byUseRefusal(p && p.known !== false ? p.label || id : id, harnessExists(be) ? harnessOf(be).label || be : String(be).slice(0, 40), !p || p.known === false);
    } else if (id != null) {
      const a = this.get(id);
      if (!a) throw new Error('account not found');
      if (this.nobodyIn(id)) throw emptyPool(a);   // (row B-6631) no new conversation could start
      be = this._acctBackend(a);
    }
    this._setDefaultOf(be, id || null, this._state, by, undo); // per-harness default-account field (S2)
    this._save();
    this._notify();
  }

  /** IS IT PAID BY USE: a third party's key, or an API key of the list. THE ONE ANSWER for everybody who must not send there what nobody pressed (the default's door, a start that names nobody, a wake, a conversation that ran on this machine's own sign-in) */
  paidByUse(id) { if (!id || typeof id !== 'string') return false; if (isThirdParty(id)) return true; const a = this.get(id); return !!a && this._acctType(a) === 'api'; }
  /** …by the name that a person knows it by */
  paidName(id) { try { const r = isThirdParty(id) ? this.providerRecordOf(id) : this.get(id); return String((r && (r.label || r.name)) || id); } catch { return String(id); } }
  /** the default of `backend` where it is paid by use → its id, or null: none, or a subscription, or a pool */
  defaultByUse(backend) { const id = this.defaultOf(backend); return this.paidByUse(id) ? id : null; }
  /** …AND IS THE MACHINE'S OWN SIGN-IN OF `backend` GONE, so that a conversation which ran on it has nothing left to stay on: true only where that program is seen to have none here, by the question that the limits of a team ask of it (its descriptor's `ownPays`:
   *  'none'). A Mac's keychain, a file that cannot be read now, a program that does not say: not known, and then it counts as there */
  async ownSignInGone(backend, { mostMs = 4000 } = {}) {
    const there = async (file) => { try { const r = await this._door().call('readText', { path: file, maxSize: 8 * 1024 * 1024 }, { timeoutMs: mostMs }); return JSON.parse(typeof r === 'string' ? r : (r && r.content) || 'null'); } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; } };
    try { const creds = this._credsOf(backend); return !!creds && typeof creds.ownPays === 'function' && (await creds.ownPays(there)) === 'none'; } catch { return false; }
  }
  /** …AND IT ENDS WITH THE KEY: one that was removed, or that this program may use no longer (the person's choice, or another interface), is no default any more, in the same act → [{ backend, id }]. Never while the list of
   *  providers cannot be read: then a start is refused by name, and nothing is taken for removed */
  dropByUseDefaults() {
    if (!this._providerLookup || (typeof this._providerStoreClean === 'function' && this._providerStoreClean() === false)) return [];
    const out = [];
    for (const h of listHarnesses()) {
      const id = h.creds && h.creds.defaultIdField ? this.defaultOf(h.id) : null; if (!isThirdParty(id)) continue;   // (an account of the list ends its own default as it is removed)
      const p = this.providerRecordOf(id); if (p && p.known !== false && providerServesHarness(p, h.id)) continue;
      this._setDefaultOf(h.id, null, this._state, SET.hub('key-gone')); out.push({ backend: h.id, id });
    }
    if (out.length) { this._save(); for (const x of out) console.log(`[accounts] ${x.backend}: its default ${x.id} is gone or no longer for it — new conversations start on what each machine is signed in as`); }
    return out;
  }

  get(id) { return this._state.accounts.find((a) => a.id === id) || null; }

  getKey(id) {
    const a = this.get(id);
    if (!a) return null;
    try { return this._dec(a.keyEnc); } catch { return null; }
  }

  // Resolve what a create request means into a spawn descriptor.
  //   undefined/null → server default; 'subscription' → the CLI's GLOBAL login
  //   (no env override); 'acct-…'/'sub-…' → that account.
  // Returns null (= global login, no env change) or:
  //   { id, name, tail?, kind:'api'|'subscription',
  //     localEnv: {VAR:val},          // set in the LOCAL process spawn env
  //     secret: {var,value} | null }  // shipped over ssh-stdin for REMOTE (api only)
  /**
   * evaluateOnHost — THE single authority for "how does account X run on
   * machine Y" (B-f531, 2.244.0 — after SIX field incidents where four client
   * surfaces and two server branches each computed their own verdict from
   * their own caches). PURE given hostFacts: the same function feeds the
   * display surfaces (accounts-status `verdicts`) and the spawn path
   * (ws-handler create), so what the UI promises is exactly what the spawn
   * does.
   *
   * @param a          account record (this.get(id))
   * @param hostFacts  null = LOCAL spawn; else the accountsStatus() result
   *                   (+ .transport) — LIVE host facts, never a client cache
   * @param opts       { allowShip } — accounts.shipSubscriptionToRemote
   * @returns {usable, how, reason, linked, held, heldVerified}
   *   how:    'local-env'  spawn locally with the account env
   *           'ship'       creds/key ship to the host (resolveForSpawn path)
   *           'host-held'  host-side ~/.vibespace/subs/<id> dir (nothing ships)
   *           'host-login' the host's own CLI login IS this account (email)
   *   reason (when !usable): 'never-signed-in' | 'ship-disabled' |
   *           'dial-no-ship' | 'held-identity-mismatch' |
   *           'this-machine-only' (the harness's creds.localOnly: the create refuses it there by name, whatever the ship setting says)
   * PRECEDENCE (2.243.2 lesson): host-held beats email-linked — the dir's
   * creds are the named account deterministically, while the host's config
   * email goes stale right after a /login switch (2.114.1 class). And when
   * the host REPORTS the dir's actual identity (hostSubEmails) and it does
   * NOT match this account, the dir is poisoned/mislabeled — refuse it
   * loudly instead of billing whoever's creds sit in it.
   */
  evaluateOnHost(a, hostFacts, { allowShip = false } = {}) {
    const backend = this._acctBackend(a);
    // Pooled pseudo-accounts are LOCAL-ONLY: shipping would freeze the pool at
    // spawn time (a copy of the symlink's contents) and break the shared-lock
    // invariant on the host. Never let them fall into the API-key always-ship
    // branch below.
    if (this._acctType(a) === 'pooled') {
      if (hostFacts) return { usable: false, how: null, reason: 'pool-local-only', linked: false, held: false, heldVerified: false };
      const ok = !!this.poolCurrent(a.id) && !!this._readAuthFor(backend, a.id).loggedIn;   // B-e381: the pool's link read through its OWN harness
      return { usable: ok, how: 'local-env', reason: ok ? null : 'pool-no-target', linked: false, held: false, heldVerified: false };
    }
    if (hostFacts && this._credsOf(backend).localOnly) return { usable: false, how: null, reason: 'this-machine-only', linked: false, held: false, heldVerified: false };   // _resolveHomeSpawn refuses it there (it said «ship» wherever the setting was on)
    const isSub = this._acctType(a) === 'subscription' || !this._credsOf(backend).supportsApiKeys;
    const norm = (v) => String(v || '').trim().toLowerCase();
    if (!isSub) {
      // API keys are the sanctioned programmatic path — always shippable
      return { usable: true, how: hostFacts ? 'ship' : 'local-env', reason: null, linked: false, held: false, heldVerified: false };
    }
    const authNow = this._readAuthFor(backend, a.id);
    // B-9f45: the address its own SIGN-IN names, then a typed one, then a name that is one — the list row's order. The create hands the RAW
    // record, whose address is only ever typed: an account signed in here with nothing typed had none, so another's sign-in in its folder
    // there was not seen and the start ran on it (shipping off). OUR long-lived-token file is no sign-in: a settings file beside it
    // names whoever signed in there before
    const acctEmail = norm((!authNow.oatFile && authNow.email) || a.email || (String(a.name || '').includes('@') ? a.name : ''));
    const loggedIn = !!authNow.loggedIn && !authNow.oatFile; // our long-lived-token file is the token's road ('oat'), not a login to ship
    // Hosts KNOWN to hold this account's own login (noteHostLogins write-
    // through) minus the host being evaluated: "signed in SOMEWHERE else" is
    // a different situation than "never signed in anywhere" — userN's
    // report: ClaudeLu (held on Novita) showed "never finished signing in"
    // in a CW-H200 session's menu, reading as a broken account (2.244.3).
    const otherHosts = Object.keys(a.hostLogins || {}).filter((h) => h !== hostFacts?.hostId);
    const noLoginReason = () => (otherHosts.length ? 'not-on-this-host' : 'never-signed-in');
    // hasOat = a VALID token only — mirrors resolveForSpawn's oatExpired drop
    // (an expired oat must never rank an account usable: the switcher would
    // kill-then-fail the create, and a DEFAULT account would silently flip to
    // the host login the day it expires). Expired gets its own 'oat-expired'
    // reason below so every surface can say re-mint instead of the §ban-safety
    // ship explanation.
    const oatKept = this._credsOf(backend).longLivedToken && !!(a.oatEnc || a.oat);   // (row B-6631: a row of list() says it by `oat`, a record by the token itself. The machine's own answer is made from rows: each token account read as unusable there, though a start runs on it)
    const hasOat = oatKept && (a.oatMintedAt || 0) + this.OAT_TTL_MS > Date.now();
    const oatExpired = oatKept && !hasOat;
    // A DEAD dir login (refresh deadline passed — the tokens are only blanked at
    // the CLI's next failed refresh, so it still parses loggedIn) with a VALID
    // token spawns on the token, exactly like a wiped one (resolveForSpawn).
    const dirDead = loggedIn && hasOat && !loginUsable(this.loginStateOf(a.id, Date.now(), { slot: true }));
    if (!hostFacts) {
      if (loggedIn && !dirDead) return { usable: true, how: 'local-env', reason: null, linked: false, held: false, heldVerified: false };
      // no local login but a long-lived token → spawns via the env token
      if (hasOat) return { usable: true, how: 'oat', reason: null, linked: false, held: false, heldVerified: false };
      if (oatExpired) return { usable: false, how: null, reason: 'oat-expired', linked: false, held: false, heldVerified: false };
      return { usable: false, how: null, reason: noLoginReason(), otherHosts, linked: false, held: false, heldVerified: false };
    }
    const ownThere = hostFacts[this._credsOf(backend).hostFactsKey] || {}, hostEmail = norm(ownThere.email);
    const linked = !!acctEmail && !!hostEmail && acctEmail === hostEmail && this._isLoginThere(a.id, { address: hostEmail, org: ownThere.orgId || null });   // (.469: one address may stand in two organizations)
    const held = backend === 'claude' && (hostFacts.hostSubs || []).includes(a.id);
    if (held && !a.reloginAsk) {   // (.469: a row that asks whose its new sign-in is starts nothing, there neither)
      const dirEmail = norm(hostFacts.hostSubEmails?.[a.id]);
      if (dirEmail && acctEmail && dirEmail !== acctEmail) {
        return { usable: false, how: null, reason: 'held-identity-mismatch', linked, held, heldVerified: false, dirEmail };
      }
      const org = dirEmail ? hostFacts.hostSubOrgs?.[a.id] || null : null;   // …and one address in another organization is another account's sign-in too
      if (org && this._isWho(a.id, { address: dirEmail, org }) === 'different') return { usable: false, how: null, reason: 'held-identity-mismatch', linked, held, heldVerified: false, dirEmail, ...((this._whoHere(a.id) || {}).address === dirEmail ? { otherOrg: true } : {}) };   // (a row that is remembered by another address: then that is what differs)
      return { usable: true, how: 'host-held', reason: null, linked, held, heldVerified: !!dirEmail && dirEmail === acctEmail, ...(dirEmail && !acctEmail ? { dirEmail } : {}) };   // «verified» = both sides name one address (B-a69b): a side that names nobody verifies nothing — then WHO is signed in there is handed out, and the pages say it before a press
    }
    if (linked) return { usable: true, how: 'host-login', reason: null, linked, held, heldVerified: false };
    // Long-lived token: usable on ANY host incl. dial — it rides the secret
    // env channel (nothing rotates, no token-endpoint traffic from the host).
    // Ranked below host-held/linked (a full login there has more capability)
    // and above full-login shipping.
    if (hasOat) return { usable: true, how: 'oat', reason: null, linked, held, heldVerified: false };
    if (loggedIn && allowShip && hostFacts.transport !== 'dial') {
      // macOS Keychain-backed logins never ship (PR #23): the file
      // fallback is a same-machine shadow that forks the rotating refresh
      // token the moment either copy refreshes. Log in ON the host instead
      // (held/linked/oat rungs above stay fully usable for these accounts).
      if (this._localOnlyClaudeSub(a)) return { usable: false, how: null, reason: 'local-only-mac', linked, held, heldVerified: false };
      return { usable: true, how: 'ship', reason: null, linked, held, heldVerified: false };
    }
    // Expired oat beats the generic reasons — 're-mint' is the actionable fix
    if (oatExpired) return { usable: false, how: null, reason: 'oat-expired', linked, held, heldVerified: false };
    if (!loggedIn) return { usable: false, how: null, reason: noLoginReason(), otherHosts, linked, held, heldVerified: false };
    // local-only-mac beats ship-disabled: flipping the ship setting would not
    // make a Keychain-backed login portable — say the real constraint.
    return { usable: false, how: null, reason: hostFacts.transport === 'dial' ? 'dial-no-ship' : this._localOnlyClaudeSub(a) ? 'local-only-mac' : 'ship-disabled', linked, held, heldVerified: false };
  }

  // ── Long-lived OAuth token (oat01, B-211a) ─────────────────────────────
  // `claude setup-token` mints a 1-year subscription token with NO refresh
  // token (verified vs 2.1.225: LONG_LIVED_OAUTH_TOKEN_TTL_SECONDS=31536000,
  // inferenceOnly:true; the client adapts it as {refreshToken:null,
  // expiresAt:null} and NEVER touches the token endpoint). Stored encrypted
  // like API keys. What it buys per placement:
  //   · REMOTE: ships as CLAUDE_CODE_OAUTH_TOKEN via the existing 0600-file +
  //     $(cat …) secret channel (ssh AND dial) — never rotates, so the local
  //     and remote copies can never diverge and the host makes ZERO
  //     token-endpoint calls (§ban-safety's #1 signal gone; the creds-dir
  //     tar dance isn't used for oat accounts).
  //   · LOCAL fallback: an account with no local login but an oat spawns via
  //     the env token (macOS keychain bypassed too).
  // Scope is inference-only (no user:profile): the on-demand quota ⟳ cannot
  // work through an oat, and a 401 (revoked/expired) has NO self-heal — the
  // CLI errors until re-mint. Minting the token is treated as the per-account
  // consent to run it on remote machines (finer-grained than the global
  // shipSubscriptionToRemote toggle, which stays for full-login shipping).
  OAT_TTL_MS = OAT_TTL_MS_SHARED;

  *settingOat(id, token) {
    const a = this.get(id);
    if (!a) throw new Error('unknown account: ' + id);
    if (!this._credsOf(this._acctBackend(a)).longLivedToken || this._acctType(a) !== 'subscription') throw new Error('long-lived tokens apply to Claude subscription accounts only');
    token = String(token || '').trim();
    // sk-ant-oat01-… today; tolerate future oat revisions, refuse everything
    // else (an API key or a pasted access token here would mis-bill silently)
    if (!/^sk-ant-oat\d{2}-[\w-]{20,600}$/.test(token)) throw new Error('that does not look like a long-lived token (expected sk-ant-oat01-…, from `claude setup-token`)');
    const now = Date.now(); // ONE instant: the token's mint time and (on a row's first token) its first-token instant
    const oatEnc = this._enc(token);
    let prevCheck = null;
    yield { why: 'the long-lived token', change: (list) => {   // r3782
      const row = rowIn(list, id); if (!row) return;
      this._oatSaveIdentity(row, now);
      row.oatEnc = oatEnc;
      row.oatMintedAt = now;
      // every save ARMS the token's identity post-check (lane oat-identity-postcheck): its first reading is compared
      // with the row's known identity — the check the previous token held is replaced, its notice resolved
      prevCheck = row.oatCheck || null;
      row.oatCheck = { state: 'pending', since: now, gen: now };
    } };
    this._oatCheckReplaced(id, prevCheck, 'a new token was saved');
    // THE SAME TRANSACTION, off the loop's back: the store first (the token's authority — a failed file
    // write leaves today's env spawn working), then the file through the ONE queue. `mint` = record the
    // subscription SHAPE off this member's own login file now (CLI 2.1.296's setup-token leaves nothing on
    // disk; the file keeps scopes + subscriptionType when the CLI blanks the tokens), so it outlives that
    // file being archived. The answer's oatFile verdict: await oatFileSettled(id).
    this.syncOatFile(id, { mint: true }).catch(() => { });
    this._notify();
    return { id, mintedAt: now };
  }

  *clearingOat(id) {
    const a = this.get(id);
    if (!a) throw new Error('unknown account: ' + id);
    const had = !!a.oatEnc;   // r3977 (5): a landing is waited for only when a token was truly there
    delete a.oatEnc; delete a.oatMintedAt;
    // the token's identity goes with it: its check (the notice resolved) and the anchor its pick confirmed
    const prevCheck = a.oatCheck || null;
    delete a.oatCheck; delete a.oatAnchor;
    // ITS FILE GOES AT THE PRESS TOO (r18304): a pool reads the member's folder, not the row, and with the check gone a token found to be another account's would be placed on again till the landing. A hub that
    // dies before that has the token in its list, and the start's sweep writes the file again
    this.syncOatFile(id).catch(() => { }); // no token ⇒ 'none' ⇒ our file (only ours — the mark names this row) goes
    // r3782: a removal the person asked for is in the file before the person hears of it (a kill never brings it back). r3977 (2): its failure is said after the act finished (the check resolved, every page told)
    const unlanded = had ? yield { why: 'the removal of the long-lived token', goesOn: true } : (this._save(), null);
    this._oatCheckReplaced(id, prevCheck, 'the token was removed');
    this._notify();
    if (unlanded) throw unlanded;
  }

  /** RE-BIND (改绑, lane oat-identity-postcheck): the owner moves a row's long-lived token to the account it
   *  belongs to. The SEALED blob moves as it is (never decrypted here), with its mint instant (the token's real
   *  year), onto a Claude subscription row that holds no live token of its own; the target's post-check is armed
   *  (its first reading judges it again), the source's check + anchor go (its notice resolved). Both credential
   *  files follow through the one queue. */
  *movingOat(fromId, toId) {
    const a = this.get(fromId), b = this.get(toId);
    if (!a || !b) throw new Error('unknown account: ' + (!a ? fromId : toId));
    if (fromId === toId) throw new Error('pick another account');
    if (!a.oatEnc) throw new Error('this account holds no long-lived token');
    if (!this._credsOf(this._acctBackend(b)).longLivedToken || this._acctType(b) !== 'subscription' || b.pooled) throw new Error('long-lived tokens apply to Claude subscription accounts only');
    if (b.oatEnc && (b.oatMintedAt || 0) + this.OAT_TTL_MS > Date.now()) throw Object.assign(new Error('that account already holds a long-lived token of its own — remove it there first'), { code: 'target_has_token' });
    const now = Date.now(), oatEnc = a.oatEnc, mintedAt = a.oatMintedAt || now;
    let prevA = null, prevB = null;
    yield { why: 'the moved long-lived token', change: (list) => {   // r3782
      const from = rowIn(list, fromId), to = rowIn(list, toId); if (!from || !to) return;
      prevA = from.oatCheck || null; prevB = to.oatCheck || null;
      this._oatSaveIdentity(to, now);
      to.oatEnc = oatEnc; to.oatMintedAt = mintedAt;
      delete to.oatShape; delete to.oatShapeSource; delete to.oatShapeAt; delete to.oatShapeReplaced;
      to.oatCheck = { state: 'pending', since: now, gen: mintedAt };
      delete from.oatEnc; delete from.oatMintedAt; delete from.oatCheck; delete from.oatAnchor;
    } };
    this._oatCheckReplaced(fromId, prevA, 'the token was moved to ' + (b.name || toId));
    this._oatCheckReplaced(toId, prevB, 'another token was moved here');
    this.syncOatFile(fromId).catch(() => { });
    this.syncOatFile(toId, { mint: true }).catch(() => { });
    this._notify();
    return { from: fromId, to: toId, mintedAt };
  }

  // ── THE MATERIALIZED LONG-LIVED TOKEN (lane pool-oat-materialize, design q-035 A) ──
  // A pooled session's CLI reads the member's credential FILE through its symlink,
  // so a token that lives only in accounts.json can never serve it. For a member
  // with NO usable login (the owner's decision 2) the row's oat is ALSO written to
  // <member dir>/.credentials.json in the CLI's MEASURED login shape (expiresAt =
  // mint + OAT_TTL, the row's scopes / subscriptionType, NO refresh token, our
  // `vibespaceOat` mark naming the row) by account-material's 0600 atomic writer —
  // and then the slot law needs nothing: ensureSessionPoolLink / repointPoolSymlink
  // / _noteSlot are untouched, the hot switch onto it is the ordinary re-point. The
  // verdict is PURE (login-expiry materializeVerdict); _syncOatFileNow is its one
  // actor, reached from setOat / clearOat, the CLI version changing, a merge / an
  // import, and oat-file-sync's sweep (a login that dies after the mint).
  // VERIFY R1 (pool-oat-verify, 4c1be7e0e REFUTED): the file is the CLI's bag of
  // top-level keys — we replace claudeAiOauth + the mark and keep the rest (F1); a
  // failed READ is a named refusal, never "unreadable" (F2); ours is the MARK's,
  // so a re-mint swaps our token in place (F3); a token that does not decrypt
  // moves nothing (F4); a known unmeasured CLI keeps our file while a link names
  // the member and the pool stops placing on it (F5); every act is guarded by a
  // fresh stat (F7), refuses a symlinked dir (F8), and runs through ONE queue on
  // fs.promises, one sweep row per loop turn (F13).
  noteCliVersion(v, bin = null) {
    const before = this.oatFileCaps();
    this._oatCli = v == null || v === '' ? null : String(v);
    // THE BYTES BESIDE THE VERSION (lane cli-self-measure, law 1 + acceptance law B): the hub's own PASS is keyed by version +
    // sha256 — the bytes are the key, the version a label. No facts at all (an old caller, no stat) ⇒ the last known bytes stand
    this._oatCliBin = this._nextCliBin(bin);
    if (typeof this._cliNoteHook === 'function') { this._inCliNote = true; try { this._cliNoteHook(this.oatFileCaps()); } catch { } finally { this._inCliNote = false; } }
    const after = this.oatFileCaps();
    const changed = before.ok !== after.ok || before.cli !== after.cli;
    if (changed) this.syncOatFiles().catch(() => { }); // a changed verdict re-syncs every row (queued, off the loop's back)
    return { ...after, changed };
  }
  /** law B: the next bytes facts from a read — a hash that failed on an UNCHANGED identity changes nothing (no flap); a CHANGED
   *  identity whose hash failed is unknown bytes (sha256 null ⇒ no own PASS); no facts ⇒ the last known stand */
  _nextCliBin(bin) {
    const prev = this._oatCliBin;
    if (!bin || typeof bin !== 'object' || !bin.identity) return prev || null;
    if (typeof bin.sha256 === 'string' && bin.sha256) return { path: bin.path || null, cmd: bin.cmd || null, sha256: bin.sha256, identity: bin.identity };
    if (prev && prev.identity === bin.identity) return prev;
    return { path: bin.path || null, cmd: bin.cmd || null, sha256: null, identity: bin.identity };
  }
  /** law B — A CHANGED BINARY IS HELD AT ONCE: the version clock read no version (silent: a loaded box, mid-upgrade) but the file
   *  the sessions spawn has a new identity ⇒ the bytes facts move now, so this hub's own PASS (keyed by the old bytes) stops
   *  counting on this tick; a changed verdict re-syncs every row. → {...caps, changed} */
  noteCliBinary(bin) {
    const before = this.oatFileCaps();
    this._oatCliBin = this._nextCliBin(bin);
    if (typeof this._cliNoteHook === 'function') { this._inCliNote = true; try { this._cliNoteHook(this.oatFileCaps()); } catch { } finally { this._inCliNote = false; } }
    const after = this.oatFileCaps();
    const changed = before.ok !== after.ok;
    if (changed) this.syncOatFiles().catch(() => { });
    return { ...after, changed };
  }
  /** THE HUB'S OWN MEASUREMENT (lane cli-self-measure): src/server/cli-self-measure.js — the ledger's one writer — hands in
   *  its view of the binary in use: {cli, sha256, state: 'checking'|'pass'|'fail'|'cannot-run'|'aborted', startedAt, lateAt,
   *  killAt, typicalMs, reason: {code, observation}} or null. A view for another version or other bytes is never read
   *  (oatFileCaps). A changed verdict re-syncs every row (queued), as a version note does. */
  noteCliMeasured(view) {
    const before = this.oatFileCaps();
    this._cliMeasured = view && typeof view === 'object' && typeof view.state === 'string' ? { ...view } : null;
    if (this._inCliNote) return null; // inside noteCliVersion: it compares and re-syncs itself
    const after = this.oatFileCaps();
    const changed = before.ok !== after.ok;
    if (changed) this.syncOatFiles().catch(() => { });
    if (changed || JSON.stringify(before.local) !== JSON.stringify(after.local)) this._notify();
    return { ...after, changed };
  }
  setCliNoteHook(fn) { this._cliNoteHook = typeof fn === 'function' ? fn : null; }
  /** does any subscription here hold a long-lived token? (lane cli-self-measure: the hub's own check runs only when it has one to place) */
  hasLongLivedTokens() { return this._state.accounts.some((a) => this._acctType(a) === 'subscription' && !!a.oatEnc); }
  setCliRecheck(fn) { this._cliRecheck = typeof fn === 'function' ? fn : null; }
  /** the version clock's tick now (the 60 s binary-identity check: the file the sessions spawn changed) → its caps, or null */
  recheckCli() { try { return this._cliRecheck ? Promise.resolve(this._cliRecheck()) : Promise.resolve(null); } catch { return Promise.resolve(null); } }
  /** the binary the version clock last read: {path, cmd, sha256, identity} or null */
  cliBinary() { return this._oatCliBin ? { ...this._oatCliBin } : null; }
  _oatFixture(which = 'oat') {
    const memo = which === 'mint' ? '_mintFixtureMemo' : which === 'ckpt' ? '_ckptFixtureMemo' : '_oatFixtureMemo';
    if (this[memo] === undefined) {
      try { this[memo] = JSON.parse(fs.readFileSync(which === 'mint' ? this._mintFixturePath : which === 'ckpt' ? this._ckptFixturePath : this._oatFixturePath, 'utf-8')); } catch { this[memo] = null; }
    }
    return this[memo];
  }
  /** THE CHECKPOINT SWITCH's MEASURED ANSWER for the hub's CLI (row B-437e U1 — 主开发 r5719 / r5725) → {cli, verdict, from}: the
   *  release road's record of exactly this version (scripts/fixtures/claude-checkpoint-switch.json), else the hub's OWN check of
   *  exactly these bytes (cli-self-measure's view: `ckpt` — measured only when a person's own switch asks it); verdict null = not
   *  measured. Only 'SAME' ever lets the switch's variable be set (src/file-checkpoints.js checkpointsPlan). */
  ckptCaps() {
    if (this._ckptRefresh) { try { this._ckptRefresh(); } catch { } }   // r6024: the check as it stands NOW (in memory; it notifies only when it moved)
    const cli = cliCaps.cliVersionOf(this._oatCli);
    const fx = cli ? ckptSwitchOf(cli, this._oatFixture('ckpt')) : null;
    const bin = this._oatCliBin, lc = this._ckptMeasured;
    // the hub's own view of exactly these bytes: its verdict only when measured; its STATE always (r5839 (3) — what the page says)
    const mine = !fx && lc && cli && lc.cli === cli && bin && lc.sha256 === bin.sha256 ? lc : null;
    const own = mine && mine.state === 'measured' && typeof mine.verdict === 'string' ? mine.verdict : null;
    const verdict = fx || own || null;
    // row B-437e U1b: the resume verdict of exactly this build — the fixture's record, else the hub's own measured row; none ⇒ null (today's words)
    const resume = fx ? resumeOf(cli, this._oatFixture('ckpt')) : (own && mine.resume ? mine.resume : null);
    return { cli: cli || null, verdict, from: fx ? 'fixture' : own ? 'hub' : null, state: fx ? 'measured' : mine ? mine.state : null, reason: mine && mine.reason ? mine.reason : null, resume, sha256: bin && typeof bin.sha256 === 'string' ? bin.sha256 : null };   // r6294 (2): the bytes in use — a files chain is one build's
  }
  /** the hub's own checkpoint pair of a build (src/server/cli-self-measure.js hands it in) — {cli, sha256, verdict} | null */
  noteCkptMeasured(view) {
    const ok = view && typeof view === 'object' && typeof view.cli === 'string' && typeof view.sha256 === 'string';
    const verdict = ok && typeof view.verdict === 'string' ? view.verdict : null;
    const state = ok && typeof view.state === 'string' && /^[a-z-]{1,20}$/.test(view.state) ? view.state : verdict ? 'measured' : null;
    const v = ok && state ? { cli: view.cli, sha256: view.sha256, state, verdict, reason: typeof view.reason === 'string' ? view.reason.slice(0, 40) : null, resume: RESUME_VERDICTS.includes(view.resume) ? view.resume : null } : null;
    const k = JSON.stringify(v);
    if (k === this._ckptMeasuredKey) return;
    this._ckptMeasuredKey = k; this._ckptMeasured = v;
    this._notifyLinks();   // r5839 (3): the open pages learn the check's state (the session list carries it)
  }
  setCkptAsk(fn) { this._ckptAsk = typeof fn === 'function' ? fn : null; }
  setCkptRefresh(fn) { this._ckptRefresh = typeof fn === 'function' ? fn : null; }
  /** the checkpoint fixture read OFF the loop, once, early (r6024): a list row's ckptCaps never pays its first read inside a
   *  broadcast (the synchronous _oatFixture read stays the fallback; a read that fails keeps what that one would: none) */
  primeCkptFixture() {
    if (this._ckptFixtureMemo !== undefined) return Promise.resolve(this._ckptFixtureMemo);
    return fs.promises.readFile(this._ckptFixturePath, 'utf-8').then((txt) => { if (this._ckptFixtureMemo === undefined) { try { this._ckptFixtureMemo = JSON.parse(txt); } catch { this._ckptFixtureMemo = null; } } return this._ckptFixtureMemo; },
      () => { if (this._ckptFixtureMemo === undefined) this._ckptFixtureMemo = null; return this._ckptFixtureMemo; });
  }
  /** a start whose conversation's OWN switch is on found its build unmeasured (src/ws-create.js) → the hub's own check is asked
   *  (it measures ONCE a build, never on a timer); no hand ⇒ nothing (the release road only) */
  askCkptMeasure() { try { return this._ckptAsk ? this._ckptAsk() : null; } catch { return null; } }
  /** THE MINT'S OWN SCOPES for the hub's CLI (lane oat-add-door) → {ok, cli, scopes, from: 'fixture'|'hub'} — the release road's
   *  record of exactly this version (scripts/fixtures/oat-mint-scopes.json), else the hub's own check of exactly these bytes
   *  (cli-self-measure's view: `mintScopes`); ok = the scopes are known AND the file road is this hub's (oatFileCaps' platform
   *  rule). Not ok ⇒ way ② of the guided door is not offered — the door says «sign in once». */
  oatMintCaps() {
    const cli = cliCaps.cliVersionOf(this._oatCli);
    const platformOk = this._platform !== 'darwin' && this._platform !== 'win32';
    const fx = cliCaps.mintScopesOf(this._oatCli, this._oatFixture('mint'));
    const bin = this._oatCliBin, lm = this._cliMeasured;
    const own = !fx && lm && cli && lm.cli === cli && bin && lm.sha256 === bin.sha256 ? cliCaps.scopesOk(lm.mintScopes) : null;
    const scopes = fx || own || null;
    return { ok: platformOk && !!scopes, cli: cli || null, scopes, ...(scopes ? { from: fx ? 'fixture' : 'hub' } : {}) };
  }
  /** The binary in use's plan values (src/server/oat-shape-routes.js hands its reader in when the hub mounts the door — the
   *  catalog reader's `plans()`; suites hand their own). */
  setPlansReader(fn) { this._plansReader = typeof fn === 'function' ? fn : null; }
  /** WAY ② OF THE GUIDED DOOR, ONCE (acceptance r1: the walls, ⟳, the roster and the routes read the SAME offer — never «or choose
   *  it» where the door cannot) → {mint, plans, choices, why}: src/plan-names.js planChoices over this CLI's own values and its
   *  mint's scopes; none ⇒ `why` ∈ mint-unmeasured · platform · plans-unread · version-mismatch · no-types. */
  oatShapeOffer() {
    const mint = this.oatMintCaps();
    let plans = null; try { plans = this._plansReader ? this._plansReader() : null; } catch { plans = null; }
    const agree = !!plans && (!plans.cli || !mint.cli || plans.cli === mint.cli);
    const choices = mint.ok && agree ? planNames.planChoices(plans, { scopes: mint.scopes }) : [];
    // a binary whose map was never found (anchor false) is UNREAD — «could not read the types» — never «names no type» (heavy r1)
    const why = choices.length ? null : !mint.scopes ? 'mint-unmeasured' : !mint.ok ? 'platform' : (!plans || plans.anchor === false) ? 'plans-unread' : !agree ? 'version-mismatch' : 'no-types';
    return { mint, plans: agree ? plans : null, choices, ...(why ? { why } : {}) };
  }
  /** THE PERSON'S STATEMENT of a row's subscription shape (lane oat-add-door — the guided door's way ②, a person's door only:
   *  the route refuses an agent's bearer). `shape` = src/plan-names.js choiceShape's (the mint's scopes + the chosen type and
   *  tier, or typeless «先不选»). Refused by code: no token on the row (`no_token`), a shape a SIGN-IN stated (`from_login` —
   *  the vendor's word is not overwritten by hand; a sign-in again states it), a shape the grammar refuses (`bad_shape`). The
   *  file follows through the one queue. → a promise of the sync's result. */
  setOatShapeByPerson(id, shape, { now = Date.now() } = {}) {
    const a = this.get(id);
    const no = (msg, code) => Object.assign(new Error(msg), { code });
    if (!a) throw no('unknown account: ' + id, 'unknown');
    if (!this._credsOf(this._acctBackend(a))?.longLivedToken || this._acctType(a) !== 'subscription' || a.pooled) throw no('the subscription type applies to Claude subscription accounts only', 'not_subscription');
    if (!a.oatEnc) throw no('this account holds no long-lived token', 'no_token');
    if (a.oatShape && (a.oatShapeSource || 'login') === 'login') throw no('a sign-in stated this account’s subscription type — sign in again to change it', 'from_login');
    // A LOCKED VAULT ANSWERS AS THE VAULT DOES (acceptance r1, MUST 2): the token must open before anything is recorded — the
    // shape of a token that cannot be written is never «saved»; the vault's own refusal goes out by name (its door: Unlock…)
    try { this._dec(a.oatEnc); } catch (e) { if (isKeyRefusal(e)) { const locked = /vault_locked/.test(String(e.code)); throw Object.assign(new Error(String((e && (e.message || e.code)) || 'key')), { code: locked ? 'vault_locked' : 'key_unreadable', door: locked ? 'unlock' : null }); } throw e; }
    const sh = storedShapeOf(shape);
    if (!sh) throw no('that is not a subscription type this Claude Code offers', 'bad_shape');
    a.oatShape = sh; a.oatShapeSource = 'person'; a.oatShapeAt = now; delete a.oatShapeReplaced;
    this._save();
    this._notify();
    return this.syncOatFile(id, { now });
  }
  /** { ok, known, cli, measured } — ok = cliCaps.oatInFile(the hub's CLI, the fixture) on a platform whose CLI reads
   *  the FILE (the measurement is Linux; macOS keys its keychain by the env string — the pool's own platform rule).
   *  An answer that names no version ('unparsed', F9) is a KNOWN CLI nobody measured. measured = every version the
   *  fixture holds a record of, oldest first ('2.1.296, 2.1.306' — lane oat-in-file-2-1-306), null for none. */
  oatFileCaps() {
    const fx = this._oatFixture();
    const cli = cliCaps.cliVersionOf(this._oatCli) || (this._oatCli ? 'unparsed' : null);
    const platformOk = this._platform !== 'darwin' && this._platform !== 'win32';
    const fixtureOk = cliCaps.oatInFile(this._oatCli, fx);
    // the hub's own PASS counts for EXACTLY the version and the bytes it measured (law 2: never another build)
    const bin = this._oatCliBin, lm = this._cliMeasured;
    const own = !fixtureOk && lm && cli && lm.cli === cli && bin && lm.sha256 === bin.sha256 ? lm : null;
    const local = own ? { state: own.state, startedAt: Number(own.startedAt) || null, lateAt: Number(own.lateAt) || null, killAt: Number(own.killAt) || null, typicalMs: Number(own.typicalMs) || null, ...(own.reason ? { reason: { code: String(own.reason.code || ''), observation: String(own.reason.observation || '').slice(0, 600), ...(typeof own.reason.version === 'string' && own.reason.version ? { version: own.reason.version.slice(0, 20) } : {}), ...(own.reason.machine === 'image' || own.reason.machine === 'managed' ? { machine: own.reason.machine } : {}) } } : {}) } : null;
    return { ok: platformOk && (fixtureOk || (!!local && local.state === 'pass')), known: !!cli, cli, measured: cliCaps.measuredVersions(fx).join(', ') || null, ...(local ? { local } : {}) };
  }
  /** ONE QUEUE for every act on a member's credential file (F13 + F7): a setOat, a clearOat and a sweep row
   *  never interleave on one file. → a promise of the row's result. */
  syncOatFile(id, opts = {}) {
    // B-360d: THE WRITER SETS THE FACTS IN ITS OWN STEP — the token file was written: the folder is read again off the loop (a
    // read that started after the write) and the act ends when it lands, so whoever awaits the act reads the row it left
    const again = () => { const a = this.get(id); return a ? this._displayRead(a, { after: this._display.clock() }) : null; };
    const run = this._oatChain.then(() => this._syncOatFileNow(id, opts)).then(async (r) => { await again(); return r; }, async (e) => { await again(); throw e; });
    this._oatChain = run.catch(() => null);
    return run;
  }
  /** Resolves once every queued act and running sweep has finished (the POST /oat answer, the suites). */
  async oatFileSettled(id = null) {
    for (let i = 0; i < 1000; i++) {
      const chain = this._oatChain, sweeps = [...this._oatSweeps];
      await Promise.all([chain, ...sweeps.map((s) => s.catch(() => null))]);
      if (chain === this._oatChain && !this._oatSweeps.size) break;
    }
    return id ? (this._oatFileFacts.get(id) || null) : null;
  }
  /** Does any conversation's pool link name member `id` right now? (F5) A claude conversation always runs on its
   *  OWN link (ws-create passes the session key — plan C), so a pool's default link is no running reader. */
  async _oatMemberLinked(id) {
    const want = path.resolve(this.subDir(id));
    const named = async (link) => { try { return path.resolve(path.dirname(link), await fs.promises.readlink(link)) === want; } catch { return false; } };
    const root = path.join(this.dataDir, 'pool-links');
    let pools = [];
    try { pools = await fs.promises.readdir(root); } catch { }
    for (const p of pools) {
      let keys = [];
      try { keys = await fs.promises.readdir(path.join(root, p)); } catch { continue; }
      for (const k of keys) if (await named(path.join(root, p, k))) return true;
    }
    return false;
  }
  async _syncOatFileNow(id, { now = Date.now(), mint = false, quiet = false } = {}) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription' || !this._credsOf(this._acctBackend(a))?.longLivedToken) return null;
    const material = require('./account-material.js');
    const dir = this._acctDir(this._acctBackend(a), id);
    const seen = await material.readCredentialFile(dir);
    const ours = oatFileOurs(seen.file, id);
    const fileShape = ours ? null : oatShapeOf(seen.file);
    // the shape outlives the file it came from. A SIGN-IN'S SHAPE REPLACES THE PERSON'S CHOICE (lane oat-add-door): the vendor's
    // word over a hand's, said once — a journal line and the row's `oatShapeReplaced` (its words for 7 days); a row stored before
    // provenance existed (no oatShapeSource) holds a sign-in's
    const personal = !!a.oatShape && a.oatShapeSource === 'person';
    if (fileShape && (mint || !a.oatShape || personal)) {
      if (personal && sameWordOf(a.oatShape, fileShape)) delete a.oatShapeReplaced;   // the same plan said again is no replacement (acceptance r1)
      else if (personal) { a.oatShapeReplaced = { at: now, was: a.oatShape }; console.log(`[oat-file] ${id}: a sign-in stated the subscription type (${fileShape.subscriptionType}) — it replaces the one chosen by hand (${a.oatShape.subscriptionType || 'none chosen'})`); }
      a.oatShape = fileShape; a.oatShapeSource = 'login'; a.oatShapeAt = now;
      this._save();
    }
    if (!quiet && this._keyGone) await this._lookAtKey();   // somebody's own act: the file may be back since the sweep's look
    let keyNo = this._keyGone || null; // THE KEY FILE as why the token does not read (O1) — the failing call's own refusal, or the last look at the file (round 973: an opening may go on under the remembered key)
    const token = a.oatEnc && !keyNo ? (() => { try { return this._dec(a.oatEnc); } catch (e) { if (isKeyRefusal(e)) keyNo = e; return null; } })() : null;
    const shape = storedShapeOf(a.oatShape) || fileShape;
    const body = token && shape ? oatFileBody(token, { expiresAt: (Number(a.oatMintedAt) || 0) + this.OAT_TTL_MS, shape, mintedAt: a.oatMintedAt, account: id }) : null;
    const current = ours && !!body && oatFileCurrent(seen.file, body);
    const caps = this.oatFileCaps();
    const linked = ours && caps.known && !caps.ok ? await this._oatMemberLinked(id) : false;
    const fact = this._oatFact(a);
    const v = materializeVerdict({ file: seen.file, fileState: seen.fileState, dirState: seen.dirState, oat: fact && { ...fact, readable: !!token }, ours, current, shape, caps, linked }, now);
    const out = { verdict: v.verdict, ...(v.reason ? { reason: v.reason } : {}), ...(v.held ? { held: true } : {}), ...(v.verdict === 'read-failed' && seen.code ? { code: seen.code } : {}) };
    if (keyNo && v.reason === 'oat-unreadable') { const [kind, code] = keyNo.code.split(':'); out.reason = kind; if (code) out.code = code; } // the row says restore / retry, never re-mint
    try {
      if (v.verdict === 'materialize') {
        // a login there is archived first (whole — never lost); the new file keeps the CLI's other keys either way
        if (v.archive) out.archived = await material.archiveCredentialFile(dir, now, { expect: seen.stat });
        // r2928: replacing OUR file — an aside that cannot go back keeps the CLI's keys alone, never our token
        const rest = !v.archive && ours ? credsRestOf(seen.file) : null, asideAs = rest && Object.keys(rest).length ? JSON.stringify(rest) : null;
        await material.writeCredentialFile(dir, oatFileMerge(seen.fileState === 'present' ? seen.file : null, body), { expect: v.archive ? null : seen.stat, ...(!v.archive && ours ? { asideAs } : {}) });
        out.wrote = true;
      } else if (v.cleanup) {
        out.removed = await material.removeCredentialFile(dir, { isOurs: (f) => oatFileOurs(f, id), rest: credsRestOf, expect: seen.stat });
        // A TAKE-BACK IS JOURNALED BY NAME (lane pool-silent-members R1): the sweep runs quiet, and 90c995a3 deleted six
        // members' files on a CLI update with no line at all — whatever the reason, the journal names the account
        if (out.removed) console.log(`[oat-file] took ${id}'s long-lived-token file back out of its folder — ${v.verdict}; the pool cannot place it until its token is written again or it logs in`);
      }
    } catch (e) {
      out.verdict = 'write-failed'; out.code = String((e && e.code) || 'error');
      // r2697: the file CHANGED since it was read (the vendor's program wrote it): ours is not written, the fresher file stands — said
      // ONCE an episode in the journal, by the member's name (never a token, a content sum or the file's bytes)
      if (e && e.restsArchived) {   // r2824 (1) / r2928 (2): it could not go back — said TRUE, once an episode
        const said = (this._oatArchSaid ||= new Set());
        if (!said.has(id)) { said.add(id); console.log(out.code === 'changed'
          ? `[oat-file] ${id}: its credential file changed since it was read and could not go back to its name — the fresher file rests archived in its folder and its own name is empty, so the next sync writes ours there`
          : `[oat-file] ${id}: ours could not be written (${out.code}) and the file read could not go back to its name — its own name is empty, so the next sync writes ours there (${e.asideSettled === 'removed' ? 'it held our token alone, which is not kept' : e.asideSettled === 'ours' ? 'our token could not be taken out of its archive, in the member\'s own folder' : 'the CLI\'s keys in it rest archived in its folder'})`); }   // r3042 (1): as it is
      } else if (out.code === 'changed' && this._oatFileFacts.get(id)?.code !== 'changed') console.log(`[oat-file] ${id}: its credential file changed or went since it was read — ours is not written; what is there stands`);
      if (e && e.asideSettled === 'ours' && !e.restsArchived) console.log(`[oat-file] ${id}: an archive of its earlier file could not be cut to the CLI's keys or removed — it still holds our token, in the member's own folder (0600)`);   // r3042 (2): never silent
    }
    const was = this._oatFileFacts.get(id);
    if (out.verdict !== 'write-failed' && this._oatArchSaid) this._oatArchSaid.delete(id);   // the episode ended: a next failed put-back is said again
    this._oatFileFacts.set(id, { verdict: out.verdict, at: now, ...(out.code ? { code: out.code } : {}), ...(out.reason ? { reason: out.reason } : {}), ...(out.held ? { held: true } : {}) });
    out.doorMoved = !!(out.wrote || out.removed) || !was || was.verdict !== out.verdict || was.code !== out.code || was.reason !== out.reason || !!was.held !== !!out.held;
    if (out.doorMoved && !quiet) this._notify();
    return out;
  }
  /** WHAT THE ACCOUNTS' KEY FILE SAYS OF ITSELF (round 973; src/secret-box.js factOf), beside the loop: what is stored opens under the remembered key, and a file that is gone would be met
   *  at the next start alone. Said on the rows whose secret it opens (the token's door; `keyFile` on an API key's). → did the word change? */
  async _lookAtKey() {
    const sealed = this._state.accounts.flatMap((a) => (a ? [a.oatEnc, a.keyEnc] : [])).filter(Boolean), ask = () => (sealed.length ? factOf(this._keyFile) : false), opens = (blob) => { try { this._decUnder(blob, {}); return true; } catch { return false; } };
    let no = await ask();
    // another key than the remembered one: which of the two is the wrong one, what is stored says. Where the remembered one opens none of it (this hub began over a file of another's, and the right one is back) the file is read anew
    if (no === 'key-unreadable:another_key' && !sealed.some(opens)) { try { this._dec(sealed[0]); } catch { } no = await ask(); }
    if (no === undefined) return false;
    const was = this._keyGone && this._keyGone.code; this._keyGone = no ? keyRefusal(no === 'key-malformed' ? 'key-unreadable:malformed' : no, this._keyFile) : null;
    return (this._keyGone && this._keyGone.code) !== was;
  }
  /** Every oat row through the queue, ONE row per loop turn (F13); one roster broadcast when a file moved. */
  syncOatFiles({ now = Date.now() } = {}) {
    const run = (async () => {
      const out = {};
      let moved = await this._lookAtKey();
      const ids = this._state.accounts.filter((a) => this._acctType(a) === 'subscription' && a.oatEnc).map((a) => a.id);
      for (const id of ids) {
        let r = null;
        try { r = await this.syncOatFile(id, { now, quiet: true }); } catch { r = null; }
        if (r) { out[id] = r.verdict; if (r.doorMoved) moved = true; }
        await new Promise((res) => setImmediate(res));
      }
      if (moved) this._notify();
      return out;
    })();
    this._oatSweeps.add(run);
    run.then(() => this._oatSweeps.delete(run), () => this._oatSweeps.delete(run));
    return run;
  }
  /** The row's door about its materialized token (null = nothing to say): the
   *  slot reading proves 'written' — or 'held' when the hub's CLI is a known
   *  unmeasured one (the sessions on it keep running, nothing new is placed);
   *  a refusal is the last verdict's. */
  _oatFileDoor(a, ls) {
    if (!a || !a.oatEnc) return null;
    const caps = this.oatFileCaps();
    const f = this._oatFileFacts.get(a.id);
    const reason = f && (f.reason || f.verdict);
    // a token that no longer decrypts is the row's fact even while the file it wrote still serves (F4)
    if (reason === 'oat-unreadable' || reason === 'key-missing' || reason === 'key-unreadable') return { state: 'refused', reason, cli: caps.cli, ...(f.code ? { code: f.code } : {}) };
    if (ls && ls.oatFile) return caps.known && !caps.ok ? { state: 'held', reason: 'cli-unmeasured', cli: caps.cli, ...localFacetOf(caps) } : { state: 'written', cli: caps.cli };
    if (!reason || !OAT_FILE_REFUSALS.includes(reason)) return null;
    return { state: 'refused', reason, cli: caps.cli, ...(f.code ? { code: f.code } : {}) };
  }

  getOat(id) {
    const a = this.get(id);
    if (!a || !a.oatEnc) return null;
    try { return this._dec(a.oatEnc); } catch { return null; }
  }

  _oatMeta(a) {
    if (!a?.oatEnc) return {};
    const expiresAt = (a.oatMintedAt || 0) + this.OAT_TTL_MS;
    // the post-check's verdict rides the row only once it SAID something (lane oat-identity-postcheck): a
    // mismatch names the rows whose window the token's reading carried (names, never ids or windows)
    // lane oat-identity-fix: an open ASK (a hint naming the row its window matches, an anchor that moved) and a token
    // no reading judged for a day ('unverified', F8) ride the row too — the roster's words, never a notice
    const st = identityRowState(a.oatCheck, Date.now());
    const named = st === 'mismatch' ? a.oatCheck.others : (st === 'hint' ? a.oatCheck.ask?.others : null);
    const rows = Array.isArray(named) ? named.map((x) => this.get(x)).filter(Boolean) : [];
    const other = rows.map((x) => x.name || x.id).join(', ');
    return { oat: true, oatMintedAt: a.oatMintedAt || null, oatDaysLeft: Math.floor((expiresAt - Date.now()) / 86400000), ...(st ? { oatIdentity: st } : {}), ...(other ? { oatIdentityOther: other.slice(0, 120), oatIdentityOtherIds: rows.map((x) => x.id) } : {}) };
  }

  // ── Pooled pseudo-account (B-6217) ──────────────────────────────────────
  // A pooled account is NOT a login of its own: its "creds dir" is a DIRECTORY
  // SYMLINK at data/subs/<poolId> pointing at a REAL subscription's dir, and
  // switching accounts = atomically re-pointing that symlink.
  //
  // Why a DIRECTORY symlink and not copies or a file symlink (proven in
  // scripts/test-creds-symlink-swap.mjs, 8 asserts):
  //   · the CLI writes credentials with atomicWrite = tmp+rename, which
  //     REPLACES a *file* symlink on the first refresh — a *directory* one
  //     survives, because the rename happens INSIDE the resolved dir;
  //   · refreshes therefore land in the canonical account dir, so there is
  //     exactly ONE credential copy and Anthropic's ROTATING refresh token
  //     never gets rotated out from under a sibling session (the reason
  //     per-session copies are unsafe);
  //   · `<dir>/.oauth_refresh.lock` resolves through the symlink to the SAME
  //     real lock a normal session of that account takes ⇒ a pooled session
  //     and a normal session of one account are mutually excluded exactly as
  //     two normal sessions are today. Zero new refresh conflict.
  //   · QX() (the CLI's config-home resolver) returns the env STRING with no
  //     realpath and no caching, so the kernel re-resolves per syscall and a
  //     re-point is visible immediately; the stat'd mtime changes too, which
  //     is what invalidates the CLI's credential cache.
  // LINUX ONLY: on macOS credentials go to a keychain whose service name is
  // sha256(NFC(env string)) — the STRING, not the resolved path — so the pool
  // path would get its own keychain entry and the sharing silently breaks.
  poolSupported() { return process.platform !== 'win32' && process.platform !== 'darwin'; }

  // Candidate members: explicit list (filtered to still-valid logins) or, when
  // the pool declares none, EVERY logged-in Claude subscription (the default
  // the user asked for). Never includes another pool.
  poolMembers(id) {
    const a = this.get(id);
    const be = this._acctBackend(a) || 'claude';
    const all = this._state.accounts.filter((x) => this._acctBackend(x) === be && this._acctType(x) === 'subscription');
    const own = this._listedOf(a), wanted = own ? all.filter((x) => own.includes(x.id)) : all;
    const loggedIn = (x) => this._placeable(be, x.id);
    // (q-053 P0b) each member names its provider — {id, kind, label}; the whole record is memberProviderOf's
    return wanted.filter(loggedIn).map((x) => ({ id: x.id, name: x.name, provider: this._providerBrief(this.memberProviderOf(x.id)) }));
  }
  /** The provider store's lookup (P0a): `(account) → record | null`. Unset ⇒ every account answers its harness's own subscription. */
  setProviderLookup(fn, { clean = true, unread = null, damaged = null } = {}) { this._providerLookup = typeof fn === 'function' ? fn : null; this._providerStoreClean = typeof clean === 'function' ? clean : () => clean !== false; this._providerUnread = typeof unread === 'function' ? unread : null; this._providerDamaged = typeof damaged === 'function' ? damaged : null; if (this._providerLookup) { try { this.pruneFallbackProviders(); } catch { } try { this.dropByUseDefaults(); } catch { } } }   // (B-d578 F2, round wokm0ktwv) ONE prune at a start: a removal's two files with a crash between them still end in the same act
  /** (lane lg-providers) a third-party provider was added / changed / removed: every page re-reads the account lists */
  providersChanged() { this.pruneFallbackProviders(); const off = this.dropByUseDefaults(); this._notify(); return { defaultsOff: off }; }
  /** THE POOL'S FALLBACK PROVIDERS (row B-d578, the fallback member — ruling r1516 / the scene page r2733): third-party providers
   *  a CLAUDE pool may use only when EVERY member is out — never in `members`, never ranked with them (account-pool-auto's
   *  `fallbackOnly`, held apart and chosen last). The LIVE list: the ids the pool names whose record the provider store still
   *  holds and that serve the pool's harness (a record that stopped fitting is no fallback until it fits again). → [pv-…] */
  poolFallbacksOf(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'pooled' || !Array.isArray(a.fallbackProviders) || !a.fallbackProviders.length) return [];
    const be = this._acctBackend(a) || 'claude';
    return a.fallbackProviders.filter((pv) => { const p = this.providerRecordOf(pv); return !!p && p.known !== false && providerServesHarness(p, be); });
  }
  /** (r3886 (C)) the pool's SAVED fallback list for its row — every id on the record, a live one with its label, one the provider store
   *  does not know or that does not fit now (removed, skipped, the list unreadable) marked `known: false`: the page LISTS it with its
   *  word and it leaves the list only by the person's own act (a save after adding one provider never drops another unseen) */
  fallbackListRowsOf(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'pooled' || !Array.isArray(a.fallbackProviders) || !a.fallbackProviders.length) return [];
    const live = new Set(this.poolFallbacksOf(id));
    return a.fallbackProviders.map((pv) => {
      if (live.has(pv)) return { id: pv, label: (this.providerRecordOf(pv) || {}).label || pv };
      const p = this.providerRecordOf(pv);   // (r3908 small) a record the store still HOLDS that no longer serves this pool's vendor: said as that, by its label
      return p && p.known !== false ? { id: pv, label: p.label || pv, fits: false, ...(providerFitsHarness(p, this._acctBackend(a) || 'claude') ? { notFor: true } : {}) } : { id: pv, label: pv, known: false };   // (`notFor`: it could, and may not, by the person's choice)
    });
  }
  /** (r3908 (2)) ONE FACT for the page's note and the hub's refusal: the lookup's clean flag (held, or lifted EMPTY over torn bytes) →
   *  { providersUnread: the store's words } while held | { providersDamaged: { copy } } after a torn lift | {} when it reads */
  _providersLockOf() {
    let clean = true; try { clean = typeof this._providerStoreClean === 'function' ? this._providerStoreClean() !== false : true; } catch { clean = true; }
    if (clean) return { providersUnread: null };
    let d = null; try { d = this._providerDamaged ? this._providerDamaged() : null; } catch { d = null; }
    if (d && d.copy) return { providersUnread: null, providersDamaged: { copy: String(d.copy) } };
    let w = null; try { w = this._providerUnread ? this._providerUnread() : null; } catch { w = null; }
    return { providersUnread: w || 'VibeSpace cannot read its list of model providers right now' };
  }
  /** The list a person's save hands in, judged BY NAME before anything is written (updatePool): [] / null ⇒ none (the field
   *  goes: absent = none); each a third-party provider id the store holds that serves this pool's harness; Claude pools only (a
   *  pool whose harness places each conversation on its own — caps `planC`);
   *  deduped; at most FALLBACK_PROVIDERS_MAX. → the list to keep | null (none) — throws a sentence otherwise. */
  _fallbackListOf(a, input) {
    if (input === null || (Array.isArray(input) && !input.length)) return null;
    if (!Array.isArray(input)) throw new Error('fallbackProviders must be a list of provider ids');
    const be = this._acctBackend(a) || 'claude';
    // a fallback needs each conversation placed on its OWN (the per-session links — the harness's caps row `planC`): a Claude pool today
    if (!capsOf(be).planC) throw new Error(`a ${(harnessOf(be) || {}).label || be} pool takes no fallback provider — only a pool that places each conversation on its own takes one`);
    const out = [];
    for (const pv of input) {
      if (typeof pv !== 'string' || !/^pv-[a-z0-9][a-z0-9-]{0,63}$/.test(pv) || builtInProviderOf(pv)) throw new Error('not a third-party provider: ' + String(pv).slice(0, 80));
      const p = this.providerRecordOf(pv), listed = Array.isArray(a.fallbackProviders) && a.fallbackProviders.includes(pv);
      // (r3886 (C)) an id ALREADY on the pool's list that the store does not know now stays as the person left it — never refused, never dropped
      if (!p || p.known === false) { if (listed) { if (!out.includes(pv)) out.push(pv); continue; } throw new Error('no such provider on this hub: ' + pv); }
      if (!providerFitsHarness(p, be)) { if (listed) { if (!out.includes(pv)) out.push(pv); continue; } throw new Error(`${p.label || pv} does not serve Claude Code — it cannot be this pool's fallback`); }
      if (!providerServesHarness(p, be) && !listed) throw Object.assign(new Error(`“${p.label || pv}” is not for ${(harnessOf(be) || {}).label || be}: which agents may use it is chosen on its own line in Manage agents`), { code: 'provider-not-for' });
      if (!out.includes(pv)) out.push(pv);
    }
    if (out.length > FALLBACK_PROVIDERS_MAX) throw new Error(`a pool lists at most ${FALLBACK_PROVIDERS_MAX} fallback providers`);
    return out;
  }
  /** A PROVIDER REMOVED LEAVES EVERY POOL'S LIST IN THE SAME ACT (the scene page, scene 7): the provider routes' every write
   *  calls providersChanged — a record the store no longer holds leaves each pool's fallbackProviders (the field goes when
   *  none is left). Only with the store's lookup wired: without one every record reads as gone, and nothing is pruned.
   *  → [{ poolId, gone: [pv-…] }] */
  pruneFallbackProviders() {
    if (!this._providerLookup || (typeof this._providerStoreClean === 'function' && this._providerStoreClean() === false)) return [];   // (F2 cure, the lens of round wuq1b1trm) an UNREADABLE providers.json is no «every provider removed»: nothing pruned
    const out = [];
    for (const a of this._state.accounts) {
      if (this._acctType(a) !== 'pooled' || !Array.isArray(a.fallbackProviders) || !a.fallbackProviders.length) continue;
      const gone = a.fallbackProviders.filter((pv) => !this.providerRecordOf(pv));
      if (!gone.length) continue;
      const keep = a.fallbackProviders.filter((pv) => !gone.includes(pv));
      if (keep.length) a.fallbackProviders = keep; else delete a.fallbackProviders;
      out.push({ poolId: a.id, gone });
    }
    if (out.length) { this._save(); for (const x of out) console.log(`[pool] ${x.poolId}: fallback provider${x.gone.length === 1 ? '' : 's'} ${x.gone.join(', ')} removed with the provider`); }
    return out;
  }
  /** (lane lg-providers U5) the third-party providers' roster rows (model-providers rosterRowsOf) — list().providerRows */
  setProviderRows(fn, notFor = null) { this._providerRows = typeof fn === 'function' ? fn : null; this._providersNotFor = typeof notFor === 'function' ? notFor : null; }
  /** (B-d578 F3b, r3316 (2)) the pool engine's fallback counts for a pool's row — `(poolId) → [{provider, label, running, canReturn, waiting}]` */
  setFallbackStatusLookup(fn) { this._fallbackStatusOf = typeof fn === 'function' ? fn : null; }
  /** (F3b) the counts changed: every client is told the list again (no store change — the tails generation does not move) */
  noteFallbackStatus() { try { this._onChange(this.list()); } catch { } }
  /** Row B-8764: whose sign-in the vendor refused in a turn — `(id) → when | null`, the pool engine's word from memory (no file is read for a row) — and a change of it */
  setSignInRefusals(fn) { this._signInRefusedAt = typeof fn === 'function' ? fn : null; }
  noteSignInRefusals() { this._notifyRowsSoon(); }
  /** (lane lg-providers U2) the third-party provider spawn road: `(id, backend, opts) → spawn account | throws by name` */
  setProviderSpawn(fn, modelFor = null) { this._providerSpawn = typeof fn === 'function' ? fn : null; this._providerModel = typeof modelFor === 'function' ? modelFor : null; }
  /** (lane lg-providers U2 r1) a provider record by its id (the badge's name and tail) — null for anything else */
  providerRecordOf(id) { try { return /^pv-/.test(String(id || '')) && !builtInProviderOf(String(id)) && this._providerLookup ? this._providerLookup({ id: String(id) }) : null; } catch { return null; } }
  /** (B-d578, the fallback member F2) may a conversation start on this third-party provider NOW — its key readable (the vault
   *  open, its entry there)? The roster rows' own flag (setProviderRows); no rows wired ⇒ false (nothing would start there). */
  providerReady(id, be = 'claude') {
    let rows = []; try { rows = this._providerRows ? this._providerRows() || [] : []; } catch { rows = []; }
    const r = rows.find((x) => x && x.id === id && x.backend === be);
    return !!(r && r.loggedIn);
  }
  /** (lane lg-providers U2 r1) the model a `pv-` account's session starts with — null when the id is no provider's */
  providerModelFor(id, backend, model) {
    if (!/^pv-[a-z0-9][a-z0-9-]{0,63}$/.test(String(id || '')) || builtInProviderOf(String(id)) || !this._providerModel) return null;
    return this._providerModel(String(id), backend, model);
  }
  _providerKeyOf(p) { return p && typeof p === 'object' ? (String(p.id || p.kind || '') || null) : (typeof p === 'string' && p ? p : null); }
  /** (lane pool-provider-latents, q-055 M2) THE PROVIDER OF A DELETED ACCOUNT — what it served when it was removed (this
   *  process remembers it; an UNPLACED mark carries it across a restart). null = never known here. */
  goneProviderOf(id) {
    const g = id && this._gone && this._gone.get(id);
    if (g && g.provider) return g.provider;
    const hit = this._unplacedRows().find((r) => r.member === id && r.provider);
    return hit ? hit.provider : null;
  }
  goneNameOf(id) {
    const g = id && this._gone && this._gone.get(id);
    if (g && g.name) return g.name;
    const hit = this._unplacedRows().find((r) => r.member === id && r.name);
    return hit ? hit.name : null;
  }
  /** THE UNPLACED MARK (q-055 M2): a conversation (`sessKey`) or a pool's DEFAULT (`sessKey` null) whose member was deleted
   *  with nobody of its provider left to take it — its link is gone and it bills nobody until the engine places it
   *  (onto its own provider, the owner's Allow, a pin) — never onto another provider by itself. Persisted on the pool
   *  record: {default?, links: {sessKey: {member, name, provider: {id, kind, label}, at}}}. A mark holds while the
   *  link NAMES NO ACCOUNT (it is not there, or it still names the removed one: a removal the disk refused, 主开发 r16656):
   *  once a placement writes the link (or the default) again, the mark is cleared HERE, where it is read —
   *  the slot writers (ensureSessionPoolLink / setPoolTarget) stay byte-identical (THE SLOT LAW, test-oat-materialize). */
  unplacedOf(poolId, sessKey = null) {
    const u = this.get(poolId)?.unplaced;
    if (!u || typeof u !== 'object') return null;
    const row = sessKey == null ? u.default : (u.links && u.links[String(sessKey)]);
    if (!(row && typeof row === 'object' && row.member)) return null;
    let placed = false; const told = {};
    if (sessKey == null) placed = !!this.poolCurrent(poolId, { told });
    else { try { placed = !!this.get(path.basename(RR.readlink(this.sessionPoolLinkPath(poolId, sessKey)))); } catch (e) { if (!(e && e.code === 'ENOENT')) told.why = 'unread'; } }   // the default's own rule (poolCurrent); what is no link at all is «not read» there too
    if (told.why === 'unread') return null;   // B-b189: a link that could not be read says neither «placed» nor «unplaced» — the mark stays, and who pays is not known (poolCurrentFor)
    if (placed) { if (!RR.onPicture() && !this.linkMoving(poolId, sessKey) && this._clearUnplaced(poolId, sessKey)) this._save(); return null; }   // B-54e3 c3a: a look on what the hub knows takes no mark down — the next ask outside one does; nor does one between a move's rename and its landing (B-f8f8, 主开发 r18701): it is all that says that this conversation stood on nobody until then
    return row;
  }
  /** …its own mark alone, from memory: does it stand on nobody (until a move that places it has landed: unplacedOf) */
  _leftWithoutPlace(poolId, sessKey) { const u = this.get(poolId)?.unplaced; return !!(u && u.links && u.links[String(sessKey)]); }
  /** THE SAME MARK FROM MEMORY, for a list's ask (a row a conversation): its own, else the pool default's. No link is read and nothing is
   *  taken down; the asker has seen from memory that the link names nobody (linkShown). → the mark's row, or null */
  unplacedShown(poolId, sessKey) {
    const u = this.get(poolId)?.unplaced, own = (r) => (r && typeof r === 'object' && r.member ? r : null);
    return u && typeof u === 'object' ? own(u.links && u.links[String(sessKey)]) || own(u.default) : null;
  }
  /** The pools holding an UNPLACED mark (the deletion route decides them at once). */
  unplacedPools() { return this._state.accounts.filter((p) => p && p.unplaced && typeof p.unplaced === 'object' && (this.unplacedOf(p.id, null) || Object.keys(p.unplaced.links || {}).some((k) => this.unplacedOf(p.id, k)))).map((p) => p.id); }
  _unplacedRows() {
    const out = [];
    for (const p of this._state.accounts) {
      const u = p && p.unplaced;
      if (!u || typeof u !== 'object') continue;
      if (u.default) out.push(u.default);
      for (const r of Object.values(u.links || {})) out.push(r);
    }
    return out;
  }
  /** B-87fd (3) (A), 主开发 r6417 / r6434: THE REMOVAL's ONE WRITER of an UNPLACED conversation (or the pool's default, sessKey
   *  null): the mark (as before) and, in the same step, the slot ledger's row that says so and since when (why `unplaced`, the
   *  mark `unplaced`; its `to` keeps the removed member, so an older hub and every reader that does not know the mark read
   *  today's record — slotAt answers it as NO member). The mark is the in-memory index the resolvers ask first; the row is the
   *  record. A row that cannot be written changes no judgement (the mark answers) and is said once in the journal by its code. */
  _unplace(pool, sessKey, removedId, provider) {
    this._markUnplaced(pool, sessKey, removedId, provider);
    const st = this.slotTransitions;
    try {
      if (st) st.lastWriteFail = null;
      const row = st ? st.record({ sessionId: sessKey == null ? null : String(sessKey), poolId: pool.id, from: removedId, to: removedId, at: Date.now(), why: 'unplaced', unplaced: true }) : null;
      if (!row && st && st.lastWriteFail) this._unplacedRowUnwritten(st.lastWriteFail.code);
    } catch (e) { this._unplacedRowUnwritten((e && e.code) || 'ERROR'); }
  }
  _unplacedRowUnwritten(code) {
    const said = this._unplacedRowSaid || (this._unplacedRowSaid = new Set());
    if (said.has(code)) return;
    said.add(code);
    console.warn(`[pool] an unplaced conversation's row was not written to the slot ledger (${code}) — the removal's mark answers «no member», as before`);
  }
  _markUnplaced(pool, sessKey, memberId, provider) {
    const u = pool.unplaced && typeof pool.unplaced === 'object' ? pool.unplaced : (pool.unplaced = {});
    const row = { member: memberId, name: (this._gone && this._gone.get(memberId) && this._gone.get(memberId).name) || null, provider: this._providerBrief(provider), at: Date.now() };
    if (sessKey == null) u.default = row;
    else (u.links || (u.links = {}))[String(sessKey)] = row;
  }
  /** The owner was asked about an UNPLACED conversation (the engine's card with no move to offer): once, across a restart. */
  noteUnplacedAsked(poolId, sessKey, todoId = null) {
    const row = this.unplacedOf(poolId, sessKey);
    if (!row || row.asked) return;
    row.asked = Date.now(); if (todoId) row.todoId = String(todoId);
    this._save();
  }
  /** Clear a mark (a placement made: the link written again, the default set). → true when one was cleared (the caller saves). */
  _clearUnplaced(poolId, sessKey = null) {
    const p = this.get(poolId);
    const u = p && p.unplaced;
    if (!u || typeof u !== 'object') return false;
    let hit = false;
    if (sessKey == null) { if (u.default) { delete u.default; hit = true; } }
    else if (u.links && u.links[String(sessKey)]) { delete u.links[String(sessKey)]; hit = true; }
    if (u.links && !Object.keys(u.links).length) delete u.links;
    if (!Object.keys(u).length) delete p.unplaced;
    return hit;
  }
  /** THE PROVIDER of an account (q-053 P0b) — the whole record (models, aliases, fallbackOnly) the pool decisions read:
   *  the provider store's answer for the account when it has one, else its harness's own subscription. Never null for a
   *  known account (a provider is a LABEL every member wears); null for an unknown id. An account that NAMES a provider's
   *  record which the store does not hold (held, removed) is that provider's, `known: false` — never its harness's own. */
  memberProviderOf(id) {
    const x = this.get(id);
    if (!x) return this._providerMemberOf(id);
    return this._providerRead(x) || (x.providerId ? this._providerMemberOf(x.providerId) : null) || this.firstPartyProviderOf(this._acctBackend(x) || 'claude');
  }
  _providerRead(acct) { try { const p = this._providerLookup ? this._providerLookup(acct) : null; return p && typeof p === 'object' && (p.id || p.kind) ? p : null; } catch { return null; } }
  /** A THIRD-PARTY PROVIDER's RECORD as a pool member (row B-d578, the pool's fallback unit (b), ruling r1516): a `pv-…` id is
   *  no account — the provider store's own record names it (providerRecordOf: its registered lookup asked with the id). A record the store does not hold (deleted, or no store wired) still names a provider
   *  of ITS OWN that lists no model (it serves nothing) — never null, which the pool reads as ITS OWN first-party provider
   *  (and an unknown provider agrees with any in the PURE rules): a provider member is never a same-provider (hot) move. */
  _providerMemberOf(id) {
    if (!/^pv-/.test(String(id || '')) || builtInProviderOf(String(id))) return null;
    const p = this.providerRecordOf(id);
    if (p && typeof p === 'object' && (p.id || p.kind)) return p;
    return { id: String(id), kind: 'unknown', label: String(id), models: [], modelsSource: 'none', known: false };
  }
  /** A harness's OWN subscription as a provider — what every same-backend subscription member answers, and what the engine reads
   *  for a member the store no longer knows (a deleted pool member was one). ONE NAME, BY ONE ROAD (kb-bugfix-invariants «TWO NAMES
   *  FOR ONE SUBSCRIPTION»): the lookup its members are read by, asked for the program's own sign-in (a row with no id), so what is
   *  compared with a member's is a member's; with no store, or a harness that has no built-in record, the creds row's `loginLabel`
   *  under the name that the table of accounts gives it (src/model-providers.js accountProviderId). */
  firstPartyProviderOf(be) {
    const own = { backend: be }, p = this._providerRead(own); if (p) return p;
    let label = null; try { label = (this._credsOf(be) || {}).loginLabel || null; } catch { }
    return { id: accountProviderId(own) || 'pv-' + be + '-subscription', kind: 'subscription', label: (label || be) + ' subscription', firstParty: true, harness: be };
  }
  /** Has the list of model providers been read? Not before the hub hands it in, and not while providers.json is held: whose an account is
   *  hangs on it, so who asks who pays (src/server/team-acts.js accountType) is told that it is not known now */
  providersRead() { try { return !!this._providerLookup && !(this._providerUnread && this._providerUnread()); } catch { return false; } }
  /** B-87fd (3), 主开发 r9268 (ii): the brief of a member's provider (a subscription's own first party included) — the pool chip's
   *  `poolTargetProvider`, which the pin submenu compares with each member's own to say a cross move's restart before the press */
  providerBriefOf(id) { try { return id ? this._providerBrief(this.memberProviderOf(id)) : null; } catch { return null; } }
  _providerBrief(p) { return p ? { id: String(p.id || p.kind || ''), kind: p.kind || null, label: String(p.label || p.kind || p.id || '') } : null; }
  /** May a NEW placement land on this member (pool-oat-materialize verify r1 F5)? Its file holds a
   *  login — or OUR long-lived-token file while the hub's CLI is not a KNOWN unmeasured one: on an
   *  unmeasured CLI the sessions already linked to it keep running (the file stays — the running
   *  processes are the measured binary) and nothing new is placed there. */
  _placeable(be, id) {
    if (leavingHow(this, id)) return false;   // on its way out, or its folder holds another account's sign-in, or one nobody proved
    const info = this._readAuthFor(be, id);
    if (!info.loggedIn) return false;
    if (!info.oatFile) return true;
    // the post-check found this token to be ANOTHER account's (lane oat-identity-postcheck): the sessions already
    // linked keep running on it (the F5 ruling), nothing new is placed where the pool would spend it
    if (this.oatCheckOf(id)?.state === 'mismatch') return false;
    if (!holdsToken(this, this.get(id))) return false;   // r18304: our file on a row whose token was taken away or moved: it goes in a moment, and the check that spoke against it is gone already
    const c = this.oatFileCaps();
    return !(c.known && !c.ok);
  }
  /** Is `memberId` one of poolMembers(id)? THE SAME ANSWER as
   *  `poolMembers(id).some((m) => m.id === memberId)` — same roster filter,
   *  same login reader — but it reads ONE login, not every member's
   *  (prod-stall-202, 2026-10-03: the billing-slot check ran per pooled
   *  session per auto-cli account, 13 members × 2 files each, ~9K synchronous
   *  reads a tick over the NFS-backed data dir = 6–15 s with the event loop
   *  stopped). A miss still resolves the harness's account dir as poolMembers'
   *  first read would, so an unregistered harness throws here exactly as it
   *  throws there (both readers are total over the files themselves). */
  isPoolMember(id, memberId) {
    const a = this.get(id);
    const be = this._acctBackend(a) || 'claude';
    const all = this._state.accounts.filter((x) => this._acctBackend(x) === be && this._acctType(x) === 'subscription');
    const own = this._listedOf(a), wanted = own ? all.filter((x) => own.includes(x.id)) : all;
    if (!wanted.some((x) => x.id === memberId)) { if (wanted.length) this._acctDir(be, wanted[0].id); return false; }
    return this._placeable(be, memberId);
  }
  /** The pools whose CANDIDATES hold `memberId`, with the pool fields list()'s
   *  pooled row carries (`auto` is always true there, `hot` = !!record.hot) —
   *  the engine's memberPoolsOf answer for the projection, read with ONE login
   *  per pool instead of list()'s every login (prod-stall-202). A pool whose
   *  candidates cannot be read holds nobody, as memberPoolsOf has it. */
  poolsWithMember(memberId) {
    const out = [];
    for (const a of this._state.accounts) {
      if (this._acctType(a) !== 'pooled') continue;
      let member = false;
      try { member = this.isPoolMember(a.id, memberId); } catch { }
      if (member) out.push({ id: a.id, name: a.name, backend: this._acctBackend(a), auto: true, hot: !!a.hot });
    }
    return out;
  }
  /** The conversations whose own link in a pool names `memberId` now: [{ poolId, hot, sessKey }] (.468: an answer taken back asks which of them would be left on a folder with no sign-in) */
  sessionsOnMember(memberId) {
    const on = (p) => { try { return path.basename(RR.readlink(p)) === memberId; } catch { return false; } };
    return this._state.accounts.filter((x) => this._acctType(x) === 'pooled').flatMap((pool) => this.sessionPoolLinks(pool.id).filter((l) => on(l.path)).map((l) => ({ poolId: pool.id, hot: !!pool.hot, sessKey: l.sessKey })));
  }
  /** the pools that LIST `memberId`, signed in or not (poolsWithMember: only where a new placement may land on it, so a row that asks is in none) */
  poolsListing(memberId) { return this._state.accounts.filter((x) => this._acctType(x) === 'pooled' && this.poolMembership(x.id).includes(memberId)).map((x) => x.id); }
  /** May a conversation still run on the sign-in of `memberId`? `direct` the accounts live conversations were started on, `live(key)`, `notBack(key)` a start has yet to bring it back (then nobody is known not to run),
   *  `awaited(accountId)` one started on that very account is not brought back yet, `elsewhere(poolId, memberId, key)` the member a pool that switches by itself would carry it to, were this one out. */
  mayRunOn(memberId, { direct, live, notBack = () => false, awaited = () => false, elsewhere = () => null }) {
    return direct.has(memberId) || awaited(memberId) || this.sessionsOnMember(memberId).some(({ poolId, hot, sessKey }) => (live(sessKey) || notBack(sessKey)) && !(hot && elsewhere(poolId, memberId, sessKey)));
  }
  /** The pool's CONFIGURED membership (2026-09-28, the removed-member wall):
   *  ids of every same-backend subscription the pool LISTS — the explicit list,
   *  or (members:null) every one of them — WHATEVER their login state. This is
   *  the placement fact the pool verdict judges `currentId` against
   *  (decidePoolSwitch `membership`); `poolMembers` (logged-in only) stays the
   *  CANDIDATE list, because a signed-out member is still a member — its wall
   *  is the login, and it must keep saying "re-login", never "removed". */
  poolMembership(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'pooled') return [];
    const be = this._acctBackend(a) || 'claude';
    const all = this._state.accounts.filter((x) => this._acctBackend(x) === be && this._acctType(x) === 'subscription');
    const own = this._listedOf(a), wanted = own ? all.filter((x) => own.includes(x.id)) : all;
    return wanted.map((x) => x.id);
  }
  /** …of the accounts that are there: one that was removed stays on the record (an import brings it back, and the pool with it) and is nobody's to run on, so a pool whose last account went is empty like one that began so */
  _listedOf(a) { const own = listedOf(a); return own && own.filter((m) => this._state.accounts.some((x) => x.id === m)); }
  /** the pool's own list as its record holds it: null (all), or its ids, those of accounts that are gone among them (a save is judged by it: what stood there already was not put in by that save) */
  poolList(id) { const a = this.get(id); return a && this._acctType(a) === 'pooled' ? listedOf(a) : null; }
  /** is nobody in it (row B-6631): it began empty and no account was put in, or its last one was removed */
  nobodyIn(id) { const a = this.get(id), own = a && this._acctType(a) === 'pooled' ? this._listedOf(a) : null; return !!own && !own.length; }
  /** THE POOL'S ROSTER (lane pool-silent-members R2, inc-mvsjhna7): EVERY member the pool lists — the Usage window shows
   *  each one — with whether a NEW placement may land on it and, when not, WHY in the store's own facts. poolMembers stays
   *  the CANDIDATE list; the pool's verdict and its notice name every roster member the candidates lack (12:56 PT: the
   *  notice could name 6 of 14, because 8 never reached the decision). → [{id, name, placeable, why?}] */
  poolRoster(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'pooled') return [];
    const be = this._acctBackend(a) || 'claude';
    return this.poolMembership(id).map((mid) => {
      let why = null;
      try { why = this._unplaceableWhy(be, mid); } catch { why = { code: 'unreadable' }; }
      return { id: mid, name: this.get(mid)?.name || mid, placeable: !why, ...(why ? { why } : {}) };
    });
  }
  /** B-27e2 (主开发 r8274, the owner's word «A»; r8293 (a)): what an UPDATE of the hub's claude CLI would hold while the new build is
   *  checked — law 2: nothing is placed under a build without a PASS, so every member that stands on the long-lived-token file
   *  waits for the new build's own check. → { held: [{id, name}] the members placeable NOW (by the kept facts) whose sign-in is that
   *  file, emptied: [{id, name}] the pools that have a member they can place now and would then have NONE }. ONLY the facts the
   *  roster already holds in memory (the display road: poolMembersShown, each folder's kept snapshot — a stale one is read again
   *  off the loop, never in this turn): no file is read in the press's turn. A member whose folder was not read yet makes no
   *  claim (it is counted as staying). The update door asks it before anything starts (src/server/cli-update.js). */
  updateHoldPreview() {
    const held = new Map(), emptied = [];
    const onFile = (id) => { const x = this.get(id); const d = x ? this._displayOf(x) : null; return !!(d && d.state === 'read' && d.auth && d.auth.loggedIn && d.auth.oatFile); };
    for (const p of this._state.accounts) {
      if (this._acctType(p) !== 'pooled') continue;   // every pool: only a harness whose sign-in can be the token file has a member that stands on it
      const now = this.poolMembersShown(p.id);
      if (!now.length) continue;
      const hit = now.filter((m) => onFile(m.id));
      for (const m of hit) if (!held.has(m.id)) held.set(m.id, { id: m.id, name: m.name });
      if (hit.length === now.length) emptied.push({ id: p.id, name: p.name || p.id });
    }
    return { held: [...held.values()], emptied };
  }
  /** The members some pool LISTS that the hub's CLI keeps out because it was never measured with their token file
   *  (R1's For-you item, oat-file-sync) → [{id, name}], each once. `shown` (row B-e5ba): for the notice, asked every minute with nobody at a page: over what the hub keeps
   *  of the sign-ins, however old, each member by itself: of one that is not known the answer before stands, and `told.unread` counts them. Who DECIDES by it (the check of a new build) asks the files */
  cliUnmeasuredMembers({ shown = false, told = null } = {}) {
    if (shown) {
      const look = PICTURE.known(() => this.cliUnmeasuredMembers(), { mostMs: Infinity }), unread = new Set(look.missing.filter((m) => !PICTURE.diskSays(m.code)).map((m) => m.key));   // (a folder the disk refuses by its own word is an answer)
      if (told) told.unread = unread.size;
      return this._unmeasuredShown = [...(look.value || []).filter((m) => !unread.has(m.id)), ...(this._unmeasuredShown || []).filter((m) => unread.has(m.id))];
    }
    const out = new Map();
    for (const p of this._state.accounts) {
      if (this._acctType(p) !== 'pooled') continue;
      for (const r of this.poolRoster(p.id)) if (r.why && r.why.code === 'cli-unmeasured' && !out.has(r.id)) out.set(r.id, { id: r.id, name: r.name });
    }
    return [...out.values()];
  }
  /** R1's For-you item for the hub's CLI right now (oat-file-sync files it — that module requires nothing, so the words
   *  come from here): null when the CLI is measured / unknown or no pool member is out for it; else {cli, members, prefix,
   *  item} (PURE src/cli-caps.js cliUnmeasuredItem / cliUnmeasuredPrefix); `unread`: how many more are not known just now. */
  cliUnmeasuredNotice() {
    const c = this.oatFileCaps();
    if (!c.known || c.ok || !c.cli || c.cli === 'unparsed') return null;
    // RULING R2 (lane cli-self-measure): a check inside its bound files NOTHING — the pool's card and the roster say it; an
    // item only once it runs late, fails, cannot run or was stopped (each with what differed and the «check again» press)
    const lf = localFacetOf(c).local;
    if (lf && lf.state === 'checking' && !lf.late) return null;
    const told = {}, members = this.cliUnmeasuredMembers({ shown: true, told });
    if (!members.length) return told.unread ? { cli: c.cli, members, unread: told.unread } : null;
    return { cli: c.cli, members, unread: told.unread, prefix: cliCaps.cliUnmeasuredPrefix(c.cli), state: lf ? lf.state + (lf.late ? ':late' : '') : 'none', item: cliCaps.cliUnmeasuredItem({ cli: c.cli, names: members.map((m) => m.name), local: lf }) };
  }
  /** WHY a NEW placement may not land on member `id` — null exactly when _placeable says true (test-account-pool pins the
   *  two as one answer over every shape); else { code, cli?, file?, reason? }:
   *    cli-unmeasured     a long-lived token the hub's CLI was never measured with (file: whether our file sits there)
   *    vault-locked       a long-lived token the sweep could not decrypt: the vault is locked (kept; written once it opens)
   *    oat-not-in-folder  a long-lived token not (yet) written to the folder on a measured CLI (reason: the store's refusal,
   *                       'pending' before this process's first sweep)
   *    oat-expired        no login, and the long-lived token has ended
   *    oat-mismatch       the post-check read the token as ANOTHER account's
   *    leaving            how 'removed': it is being removed; how 'elsewhere': its folder holds another account's fresh sign-in; how 'unproven': one nobody could be asked about (`_leaving`)
   *    logged-out | expired | no-file | no-login   the login itself (wiped / ended / no file / nothing readable) */
  /** THE POOL'S OWN WALL FOR ONE ACCOUNT (lane account-reset-door): what keeps a NEW placement off it that is not a quota —
   *  the roster's `why` (a CLI not measured, the vault, the login, a token), null when the pool may place on it. ⟳'s refusal,
   *  the reset claim's answer and the pick say THIS — one cause per account, the pool's. */
  placeWallOf(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription') return null;
    const be = this._acctBackend(a) || 'claude';
    try { return this._unplaceableWhy(be, id) || null; } catch { return { code: 'unreadable' }; }
  }
  /** A FACT RECORDED WHILE LOCKED ENDS AT THE UNLOCK (lane account-reset-door: ⟳ said «the vault is locked» 14× with the vault
   *  open — the sweep's per-account `vault_locked` lasted to the next 15-min tick). The vault's unlock drops every such fact
   *  (the row then reads «pending» or its true cause) and the caller ticks the sweep, which records what is true now. */
  forgetVaultLockedFacts() {
    let n = 0;
    for (const [id, f] of this._oatFileFacts) if (f && f.code === 'vault_locked') { this._oatFileFacts.delete(id); n++; }
    if (n) this._notify();
    return n;
  }
  _unplaceableWhy(be, id) {
    if (leavingHow(this, id)) return { code: 'leaving', how: leavingHow(this, id) };
    const info = this._readAuthFor(be, id);
    const caps = this.oatFileCaps();
    const unmeasured = caps.known && !caps.ok;
    if (info.loggedIn && !info.oatFile) return null;
    if (info.loggedIn) {
      if (this.oatCheckOf(id)?.state === 'mismatch') return { code: 'oat-mismatch' };
      if (!holdsToken(this, this.get(id))) return { code: 'no-login' };   // (our file alone, and the row holds no token any more)
      return unmeasured ? { code: 'cli-unmeasured', cli: caps.cli, file: true, ...localFacetOf(caps) } : null;
    }
    const fact = this._oatFact(this.get(id));
    if (fact && fact.validUntil > Date.now()) {
      if (unmeasured) return { code: 'cli-unmeasured', cli: caps.cli, file: false, ...localFacetOf(caps) };
      const f = this._oatFileFacts.get(id);
      // (acceptance r2) the LOCKED vault is its own wall (the sweep could not decrypt the token: kept, written once the
      // vault opens) — and before this process's first sweep there is no refusal yet to name (never «re-login»)
      if (f && f.code === 'vault_locked') return { code: 'vault-locked' };
      if (!f) return { code: 'oat-not-in-folder', reason: 'pending' };
      const reason = f.reason || f.verdict ? String(f.reason || f.verdict) : null;
      // NO TYPE YET (lane oat-add-door, acceptance r1 MUST 1): the row never signed in — its wall names the guided door, and
      // whether way ② (choose the type) is offered on this hub (`choose`): never «re-login», never «or choose it» where it cannot
      return { code: 'oat-not-in-folder', ...(reason ? { reason } : {}), ...(reason === 'no-scopes' ? { choose: this.oatShapeOffer().choices.length > 0 } : {}) };
    }
    if (fact) return { code: 'oat-expired' };
    const ls = this.loginStateOf(id, Date.now(), { slot: true });
    return { code: ls.absent ? 'no-file' : (ls.state === 'logged-out' || ls.state === 'expired') ? ls.state : 'no-login' };
  }

  /** The pool's own symlink path + a member's home dir — per backend (codex
   *  pool = symlink among the CODEX_HOME dirs; P2, design-backend-parity §2). */
  _poolLinkDir(a) { return this._acctDir(this._acctBackend(a), a.id); }
  _poolMemberDir(a, subId) { return this._acctDir(this._acctBackend(a), subId); }
  /** B-e381: a pool member read by ITS OWN harness — the harness's creds row (its descriptor, the one source) gives the sign-in
   *  reader, the folder a pool link points at and the file a re-point bumps; a harness that keeps no sign-in here (no creds row) is
   *  refused by name, never read as Claude's. For a Claude member these are readSubCreds / subDir / subCredsPath, value for value.
   *  → { dir, bump, auth() } */
  _memberSignIn(member) {
    const be = this._acctBackend(member), creds = this._credsOf(be);
    if (!creds || typeof creds.parseAuth !== 'function') throw refused('no-sign-in-kept', `pool member's harness keeps no sign-in here (${be}): ` + member.name);
    const dir = this._acctDir(be, member.id);
    return { dir, bump: creds.bumpFile ? path.join(dir, creds.bumpFile) : null, auth: () => this._readAuthFor(be, member.id) };
  }

  /** WHICH SIGN-IN STANDS IN AN ACCOUNT's FOLDER (row B-8764): the fingerprint (src/login-tie.js signInPrint) of the piece that its harness names (`creds.signInMark`), or null where nothing says it:
   *  the harness names none, no sign-in is there, its file could not be read, its row asks whose sign-in it holds (_signInAnswer's rule), or a look on what is known
   *  runs, in which every token reads alike. The pool keeps it beside a refusal, in memory; the piece itself never leaves this function, and neither is said anywhere */
  signInMarkOf(id) {
    const a = this.get(id); if (!a || a.reloginAsk || PICTURE.running()) return null;
    const be = this._acctBackend(a), creds = this._credsOf(be); if (!creds || typeof creds.signInMark !== 'function') return null;
    try { return signInPrint(creds.signInMark(JSON.parse(RR.facts(path.join(this._acctDir(be, id), creds.authFile)).text))); } catch { return null; }   // B-403e: the run's one ask
  }
  /** …and when it was made, in ms, by its harness's own word in the same file (`creds.signInMadeAt`), or null where nothing says it */
  signInMadeAt(id) {
    const a = this.get(id), be = a && this._acctBackend(a), creds = a && this._credsOf(be); if (!creds || typeof creds.signInMadeAt !== 'function') return null;
    try { return creds.signInMadeAt(JSON.parse(RR.facts(path.join(this._acctDir(be, id), creds.authFile)).text)); } catch { return null; }
  }

  /** does a sign-in lie in the file `to`, or one that cannot be read as a whole (somebody may be writing it)? A file that is whole and holds none is nobody's (主开发 r19595) */
  _signInLies(be, to, text = null) {
    let t = text; if (t === null) try { t = fs.readFileSync(to, 'utf-8'); } catch (e) { return e.code !== 'ENOENT'; }
    try { JSON.parse(t); } catch { return true; }
    return this._credsOf(be).parseAuthFile(to, { readText: () => t }).loggedIn === true;
  }

  /** Row B-8764 (主开发 r18776): A SIGN-IN MADE ANEW BESIDE ACCOUNT `id` TAKES THE OLD ONE's PLACE — one rename, inside its folder; the old file stands until then. Whose it is was judged
   *  by its one caller (src/server/signin-again.js). A pool's folder is a link to this one, so it reads the new one in the same moment */
  landSignIn(id, from, { first = false } = {}) {
    const a = this.get(id); if (!a || this._acctType(a) !== 'subscription') throw Object.assign(new Error('no such account'), { code: 'gone' });
    const be = this._acctBackend(a), to = path.join(this._acctDir(be, id), this._credsOf(be).authFile);
    if (first && this._signInLies(be, to)) throw Object.assign(new Error('a sign-in lies there already'), { code: 'EEXIST' });   // row B-6631: a first one takes nobody's place, also not of one that came by another terminal in the meantime
    fs.renameSync(from, to); if (a.neverSignedIn === true) return this.finalizeCodexSubscription(id);   // …its name, its mark, the row; → its answer: this was the account's first
    this._displaySeed(a); this._notify(); return null;   // the row right at once, as after a person's first sign-in
  }

  // The real account a pool currently resolves to, read from the symlink
  // itself (the link IS the state — no second source of truth to drift).
  /** B-4373 unit A (the memo's law (1)): a MEMBER-BOUND pool — a pool of a harness whose conversation lives in ONE account's own store
   *  (backend-caps deriveMemberBound, derived, never hand-set). It has NO link and NO default member: nothing writes a link for it, its
   *  «current» answers nobody, and a conversation started on it is bound to the REAL account its pick names (the pool rides as a mark). */
  memberBoundPool(a) { try { return !!(a && this._acctType(a) === 'pooled' && capsOf(this._acctBackend(a) || 'claude').memberBound === true); } catch { return false; } }
  poolCurrent(id, { shown = false, told = null } = {}) {
    if (shown) return this.linkShown(id).id;   // B-54e3 U1c: a list's ask
    try {
      const a = this.get(id);
      if (this.memberBoundPool(a)) return nobodyFor(told, 'bound');   // B-4373: a member-bound pool has no current member — it answers nobody
      const lp = this._poolLinkDir(a || { id }), sub = path.basename(this._readLink(id, null, lp));
      return this.get(sub) ? sub : nobodyFor(told, 'nobody');
    } catch (e) { return e && e.code === 'ENOENT' ? nobodyFor(told, 'absent') : nobodyFor(told, 'unread', e); }
  }

  // ── Per-SESSION pool links (B-a612 plan C, 2.315.0) ─────────────────────
  // The pool's default link at data/subs/<poolId> stays THE state for display
  // and for sessions with no model identity. A session that declares a model
  // gets its OWN directory symlink at data/pool-links/<poolId>/<sessKey> —
  // same primitive, same lock/credential invariants (N links over M accounts
  // still leave exactly M credential files; every link to account X resolves
  // to X's one refresh lock), so a fable conversation and an opus conversation
  // can bill to DIFFERENT members simultaneously. The link is created at
  // spawn, re-pointed per session by the auto-switch, dropped at kill, and
  // reconciled at boot (a link whose session is gone is unlinked).
  poolLinksDir(poolId) { return path.join(this.dataDir, 'pool-links', String(poolId).replace(/[^\w-]/g, '')); }
  sessionPoolLinkPath(poolId, sessKey) { return path.join(this.poolLinksDir(poolId), String(sessKey).replace(/[^\w.-]/g, '')); }
  /** may this member carry a conversation's link in this pool → its sign-in (folder, reader); refused by name */
  _sessionLinkTo(poolId, memberId) {
    const target = this.get(memberId);
    if (!target || this._acctType(target) !== 'subscription') throw refused('not-a-subscription', 'not a subscription: ' + memberId);
    // B-e381 (主开发 r4614): THE POOL's HARNESS decides — a member of another harness is refused by name (the pool's default writer's own
    // words), and a per-session link is written ONLY where its harness's process reads one: the capability row's planC (the row the
    // engine tests before its per-session loop) — never a harness's name. A harness without it holds its member for life on the pool's
    // default; a link written there would credit the conversation to a member its process does not bill.
    const pool = this.get(poolId), poolBe = pool && this._acctType(pool) === 'pooled' ? this._acctBackend(pool) : null;
    if (poolBe != null) {
      if (this._acctBackend(target) !== poolBe) throw refused('other-harness', `not a ${poolBe} subscription: ` + memberId);
      if (!capsOf(poolBe).planC) throw refused('no-link-of-its-own', `no per-session pool link for this harness (${poolBe}): its conversations read the pool's default`);
    }
    return this._memberSignIn(target);   // B-e381: judged by its OWN harness (its reader and folder)
  }
  ensureSessionPoolLink(poolId, sessKey, memberId, { why = 'session-link' } = {}) {
    const signIn = this._sessionLinkTo(poolId, memberId);
    if (!signIn.auth().loggedIn) throw new Error('pool member not logged in: ' + this.get(memberId).name);
    const link = this.sessionPoolLinkPath(poolId, sessKey);
    const from = this.poolCurrentFor(poolId, sessKey); // read BEFORE the re-point — the ledger records a transition, not a state
    fs.mkdirSync(path.dirname(link), { recursive: true });
    const bumped = require('./account-material.js').repointPoolSymlink(link, signIn.dir, signIn.bump);
    this._linkBumpNote(poolId, sessKey, memberId, bumped);   // L2: a failed bump is kept, not swallowed
    this._noteSlot({ sessionId: sessKey, poolId, from, to: memberId, why });
    this._notifyLinks(); // the payload's auth.poolTarget just changed — every client caches it (lane badge-stale)
    return link;
  }
  // ── A MOVE LEAVES THE LOOP (row B-f8f8, 主开发 r18183 (4) / r18220, lane hub-loop-stalls) ──
  // The pools' moves are asked at the end of a turn and at a limit: a look at the sign-in, a folder, a link laid beside, its rename over the old one, the
  // sign-in file's new time. Done in the step they stood on the loop, and on a slow disk everybody's windows with them. `moveLink` hands the same steps on:
  //   - ONE MOVE AT A TIME A LINK, THE LAST ONE ASKED WINS: one that waited behind it is dropped and tells nobody ('superseded'). One that asks for the account
  //     the last one asked for already JOINS it: both are told at the one landing.
  //   - EACH BEGINS FROM WHAT THE LINK SAYS ON THE DISK AT THAT MOMENT, never from what the one before meant to write, and looks at the sign-in again. One that
  //     fails leaves the link as it was, and the next goes all the same.
  //   - IT COUNTS WHEN IT HAS LANDED: the kept link, the record's row (who pays is judged by its instant: requestSlotFor, rejectionStampFor), the pages' word and
  //     its asker's `landed` are all of that step. Until then the link is not known ('writing'): a turn nobody typed is refused on it and asked again.
  //   - A WRITE THIS HUB MAKES IN ITS OWN STEP OVER A MOVE THAT IS OUT (a start, a removal, a person's gathering) stands: the move tells nobody, and where its
  //     rename came after that write, the link is written again as that write said.
  //   - WHILE IT IS OUT, WHAT IS ASKED ABOUT THE LINK IS ASKED OF WHERE IT GOES (`linkGoesTo`): a person's hold on the member it is leaving, a member taken out, an
  //     account deleted. An account that goes away takes the moves onto it with it, a pool that goes away all of its own.
  //   - AT MOST MOVES_AT_ONCE of them are out at once: a disk that does not answer costs that many threads of the pool, whatever waits.
  //   - A RESTART FORGETS IT: nothing was booked and nobody told; the link on the disk is the truth, and the first pass decides anew.
  /** is a move of this link out, or waiting */
  linkMoving(poolId, sessKey = null) { const m = this._moves.get(`${poolId}|${this._linkName(sessKey)}`); return !!(m && (m.out || m.next)); }
  /** …and the account it will name once they have landed (one that a write of this hub took over leads nowhere); null: none is out */
  linkGoesTo(poolId, sessKey = null) { const m = this._moves.get(`${poolId}|${this._linkName(sessKey)}`), job = m && (m.next || (m.out && !m.out.gone ? m.out : null)); return job ? job.memberId : null; }
  _movesOf(poolId) { return [...this._moves.keys()].filter((k) => k.startsWith(poolId + '|')).map((k) => ({ sessKey: k.slice(poolId.length + 1) || null, m: this._moves.get(k) })); }
  /** AN ACCOUNT GOES AWAY: every move onto it in this pool. One that waits is dropped. One that is out is overtaken by what the link says on the disk now: its
   *  rename, if it still comes, is written over with that (its folder is gone). Where neither the disk nor what is kept says what that was, the link is taken away and `lost` is told */
  _movesTurnBack(pool, removedId, lost) {
    for (const { sessKey, m } of this._movesOf(pool.id)) {
      if (m.next && m.next.memberId === removedId) { m.next.end('superseded'); m.next = null; }
      const goes = !m.out ? null : !m.out.gone ? m.out.memberId : m.over !== undefined ? m.over : m.writes;   // one that was taken over is written again as that write said: onto the removed one, too
      if (!goes || goes !== removedId) continue;
      let to = null, err = null; try { to = path.basename(fs.readlinkSync(sessKey == null ? this._poolLinkDir(pool) : this.sessionPoolLinkPath(pool.id, sessKey))); } catch (e) { if (!e || e.code !== 'ENOENT') err = e || new Error('not read'); }
      if (to === removedId) continue;
      if (err) { const was = this._links.shown(pool.id, this._linkName(sessKey)); to = was && was !== removedId && this.get(was) ? was : null; }   // the disk does not say: as it was last known
      const waits = m.next; m.next = null; this._overtakes(pool.id, sessKey, to); m.next = waits;   // what waits behind it goes to another account: it stands
      if (err && to === null) lost(sessKey);
      if (err) this._links.unsure(pool.id, this._linkName(sessKey), err.code || err.name); else this._links.wrote(pool.id, this._linkName(sessKey), to);
    }
  }
  /** settles when no move of this link is out or waits (at once where none is) */
  moveSettled(poolId, sessKey = null) { const m = this._moves.get(`${poolId}|${this._linkName(sessKey)}`); return m ? m.settled : Promise.resolve(); }
  /** MOVE a conversation's link (`sessKey` null: the pool's default) to `memberId`. Refused by name in this step where the member may not carry it (throws), else
   *  exactly one of: `landed({ from, to })` at its landing · `failed(err)` · neither, where a later write took its place → a promise of which: 'landed' | 'failed' | 'superseded' */
  moveLink(poolId, sessKey, memberId, { why = 'session-link', landed = null, failed = null, start = why === 'spawn' } = {}) {   // `start`: a conversation waits for it to start
    const signIn = sessKey == null ? this._defaultLinkTo(poolId, memberId) : this._sessionLinkTo(poolId, memberId);
    const key = `${poolId}|${this._linkName(sessKey)}`, m = this._moves.get(key), last = m && (m.next || (m.out && !m.out.gone ? m.out : null)), asker = { landed, failed };   // one that was taken over tells nobody: it is joined by nobody
    if (last && last.memberId === memberId) { last.askers.push(asker); if (start) last.start = true; return last.done; }
    const job = { poolId, sessKey, memberId, signIn, why, start, askers: [asker] };
    job.done = new Promise((r) => { job.end = r; });
    if (m) { if (m.next) m.next.end('superseded'); m.next = job; return job.done; }
    const mine = { out: job, next: null, over: undefined, told: null }; mine.settled = new Promise((r) => { mine.settle = r; });
    this._moves.set(key, mine);
    mine.told = this._links.moving(poolId, this._linkName(sessKey), memberId);
    this._moveRuns(key, mine).catch((e) => { console.warn('[pool] a move\'s end failed:', (e && (e.code || e.name)) || 'error'); }).then(() => { if (this._moves.get(key) === mine) this._moves.delete(key); if (mine.next) mine.next.end('failed'); mine.settle(); });
    return job.done;
  }
  async _moveRuns(key, m) {
    for (; m.out; m.out = m.next, m.next = null, m.over = m.writes = undefined) {
      const job = m.out, at = job.sessKey == null ? this._poolLinkDir(this.get(job.poolId) || { id: job.poolId }) : this.sessionPoolLinkPath(job.poolId, job.sessKey);
      if (!m.told) m.told = this._links.moving(job.poolId, this._linkName(job.sessKey), job.memberId);
      let r = null, err = null, placed = false;
      // A START'S OWN LOOK AT THE SIGN-IN has the start's time, half a minute: it is made before the move has a place, so a disk that does not say it keeps no other move from landing (主开发 r18701). One
      // that joins while the move waits for its place has its look too, and the place is another's meanwhile
      for (let looked = false; ;) {
        if (job.start && !looked) { looked = true; try { if (m.over === undefined) await this._signedInNow(job.memberId, { urgent: true }); } catch (e) { err = e; break; } }
        await this._movePlace(); placed = true;
        if (looked || !job.start) break;
        this._movePlaceFree(); placed = false;
      }
      try {
        if (!err && m.over === undefined) {
          if (job.start) this._mayCarry(job.memberId); else await this._signedInNow(job.memberId);
          if (m.over === undefined) r = await require('./account-material.js').repointPoolSymlinkAside(at, job.signIn.dir, job.signIn.bump, { folder: job.sessKey != null, still: () => !job.gone });
        }
      } catch (e) { err = e; } finally { if (placed) this._movePlaceFree(); }
      const told = m.told; m.told = null;
      if (m.over !== undefined) {   // a write of this hub's own step stands; one that comes while the link is written again is honoured in its turn
        for (let over = m.over; r && over !== undefined; over = m.over) { m.over = undefined; m.writes = over; if (await this._writeAgain(job, at, over) && m.over === undefined) this._links.wrote(job.poolId, this._linkName(job.sessKey), over); }   // …and kept as it was written: a look between the late rename and this write may have read the other
        m.out = null; job.end('superseded'); continue;
      }
      m.out = null;   // from here on it is out no more: what its landing asks finds the link as it is, and a move asked there waits for this step alone
      RR.dropRun([at, ...(job.signIn.bump ? [job.signIn.bump] : [])]);
      this._moveLands(job, told, r, err);
    }
    this._moves.delete(key);
  }
  /** its landing, in one step */
  _moveLands(job, told, r, err) {
    const { poolId, sessKey, memberId } = job, tell = (how, x) => { for (const a of job.askers) { if (!a[how]) continue; try { a[how](x); } catch (e) { console.warn('[pool] what follows a move\'s landing failed:', (e && (e.code || e.name)) || 'error'); } } };
    try {
      told(err);
      if (err) { this._askLink(poolId, sessKey); tell('failed', err); return; }
      const raw = r.from ? path.basename(r.from) : null, def = raw || sessKey == null || this._leftWithoutPlace(poolId, sessKey) ? null : this.linkShown(poolId).id;   // a conversation with no link of its own yet ran on the pool's default; one that was left without a place, on nobody
      const from = raw ? (this.get(raw) ? raw : null) : def;
      this._linkBumpNote(poolId, sessKey, memberId, r);
      if (sessKey == null) { const pool = this.get(poolId); this._displayForget(pool); this._displayRead(pool, { after: this._display.clock() }); }   // its row shows the new member's facts once they are read, off the loop, and never the old one's
      this._noteSlot({ sessionId: sessKey, poolId, from, to: memberId, why: job.why, landing: true, at: r.at });
      if (sessKey == null) this._notify(); else this._notifyLinks();
      tell('landed', { from, to: memberId, at: r.at });
    } catch (e) { console.warn('[pool] a move\'s landing was not written down whole:', (e && (e.code || e.name)) || 'error'); } finally { job.end(err ? 'failed' : 'landed'); }
  }
  /** the sign-in a move is about to name, read again now, off the loop: signed out, not read, or its account on its way out, and the move is not made */
  async _signedInNow(id, { urgent = false } = {}) {   // `urgent`: a start waits for it (_signedInFor)
    const a = this.get(id); if (!a) throw refused('not-a-subscription', 'not a subscription: ' + id);
    const notRead = (code) => Object.assign(new Error(`the sign-in of ${a.name} could not be read${code ? ` (${code})` : ''}`), { code: code || 'ENOTREAD', signInUnread: true });
    let says = null;
    if (urgent) { const own = await this._signedInFor(this._acctBackend(a), id); if (!own.ran) throw notRead('timeout'); if (own.value.unread) throw notRead(own.value.unread); says = own.value.auth; }
    else { await this.readSignInAgain(id); const look = PICTURE.known(() => this._readAuthFor(this._acctBackend(a), id)); if (look.missing.length) throw notRead(look.missing[0].code); says = look.value; }
    this._mayCarry(id, says);
  }
  /** …and in the step before the link is written, from memory alone, where that look was made before the move had its place */
  _mayCarry(id, says = { loggedIn: true }) {
    const a = this.get(id); if (!a) throw refused('not-a-subscription', 'not a subscription: ' + id);
    if (leavingHow(this, id) || !says || !says.loggedIn) throw refused('signed-out', 'pool member not logged in: ' + a.name);   // …nor onto one that is on its way out by now, or whose folder holds a sign-in not known to be its own (`_leaving`)
  }
  /** …FOR A START: in the start's own lane, as its choice was read (主开发 r18577 B1). The hub's file door gives a call five seconds, and refuses a path that did not answer once for half a minute and
   *  longer, at once: a disk that was slow for a moment would refuse every start on that account meanwhile. Here it has the start's own time, and what that door remembers stands in nobody's way. (A read
   *  of THIS lane that never comes back keeps its place there: three of them, and every start waits its time and is refused as `accounts-wait`, until one returns.)
   *  → { ran: true, value: { auth, unread } } or { ran: false }: not there in time. `unread`: the disk's own word where it did not give a file that is there. The harness's parse says «not signed in» of
   *  that too, and so the reads it makes are heard here (主开发 r18701); a file that is not there is an answer, and so is one with no sign-in in it */
  _signedInFor(be, id) {
    const read = () => {
      let unread = null; const heard = (ask) => (p) => { try { return ask(p); } catch (e) { if (!unread && !(e && e.code === 'ENOENT')) unread = (e && e.code) || 'error'; throw e; } };
      const auth = this._signInAnswer(this.get(id), () => this._credsOf(be).parseAuth(this._acctDir(be, id), { ...RR, readText: heard(RR.readText), facts: heard(RR.facts) }));
      return { auth, unread: auth && auth.loggedIn ? null : unread };
    };
    return this._startReads.ahead(read, { keys: (got) => RR.wouldAsk(read, got), anew: true, waitMs: this.startWaitMs });
  }
  /** a move whose rename came behind a write of this hub's own step: the link is written as that write said (`over`: the member; null: it was taken away) */
  async _writeAgain(job, at, over) {
    try {
      if (over === null) await fs.promises.unlink(at).catch((e) => { if (!e || e.code !== 'ENOENT') throw e; });
      else { const s = this._memberSignIn(this.get(over)); await require('./account-material.js').repointPoolSymlinkAside(at, s.dir, s.bump); }
      RR.dropRun([at]); return true;
    } catch (e) { console.warn(`[pool] a link could not be written again behind a move that was overtaken (${(e && (e.code || e.name)) || 'error'}) — it is read again`); this._links.unsure(job.poolId, this._linkName(job.sessKey), (e && (e.code || e.name)) || 'error'); this._askLink(job.poolId, job.sessKey); return false; }
  }
  /** a write of this hub's own step: a move of the same link that is out, or waits, is overtaken by it (`to` null: the link was taken away) → is one out */
  _overtakes(poolId, sessKey, to) {
    const m = this._moves.get(`${poolId}|${this._linkName(sessKey)}`); if (!m) return null;
    if (m.next) { m.next.end('superseded'); m.next = null; }   // one asked in the step of a landing waits with none out
    if (!m.out) return null;
    m.over = to || null; m.out.gone = true;
    return m;
  }
  /** one of MOVES_AT_ONCE places */
  _movePlace() { if (this._movesOut < MOVES_AT_ONCE) { this._movesOut++; return Promise.resolve(); } return new Promise((r) => { this._movesWait.push(r); }); }
  _movePlaceFree() { const next = this._movesWait.shift(); if (next) next(); else this._movesOut--; }
  /** L2 (主开发 r8287 / r8297 (1), lane bl-accounts): A SWITCH THAT MAY NOT HAVE REACHED THE PROGRAM. A running claude re-reads its
   *  sign-in only when the file's time it sees through the link CHANGED (account-material repointPoolSymlink, measured 2.1.281); a bump
   *  that failed leaves the program on the member before while the link names `memberId`. Kept per link (`poolId|sessKey`, the pool
   *  default's as `poolId|`) until a good bump of that link or a reading written on that member confirms it; the engine's rejection
   *  stamp reads it (UNKNOWN: booked on no account). IN MEMORY ONLY (r8387 (f)): a hub restart forgets it, while the conversations a restart
   *  does not end (dtach, daemon) keep their programs — one that may still hold the member before is vouched for again after a restart,
   *  until a refusal's own window or a reading says otherwise. A failed bump reaches only the journal (the line above). */
  _linkBumpNote(poolId, sessKey, memberId, r) {
    const k = `${poolId}|${sessKey || ''}`;
    if (!this._linkUnconfirmedMap) this._linkUnconfirmedMap = new Map();
    if (r && r.bumped === false) {
      this._linkUnconfirmedMap.set(k, { member: memberId, at: Date.now() });
      if (this._linkUnconfirmedMap.size > 512) this._linkUnconfirmedMap.delete(this._linkUnconfirmedMap.keys().next().value);
      console.warn(`[pool] ${sessKey ? 'conversation ' + sessKey : 'pool default'}: the switch to ${memberId} may not reach the running program — its sign-in file's time could not be bumped (kept until a reading on it confirms)`);
    } else if (r && r.bumped === true) this._linkUnconfirmedMap.delete(k);
  }
  /** The unconfirmed switch of a conversation's own link (`sessKey`) or, with none given, of the pool default's link → {member, at} | null */
  linkUnconfirmed(poolId, sessKey = null) { return (this._linkUnconfirmedMap && this._linkUnconfirmedMap.get(`${poolId}|${sessKey || ''}`)) || null; }
  /** A reading written on `memberId` for this conversation confirms the switch that named it (both of its links) */
  confirmLink(poolId, sessKey, memberId) {
    const m = this._linkUnconfirmedMap; if (!m || !m.size) return;
    for (const k of [`${poolId}|${sessKey || ''}`, `${poolId}|`]) { const e = m.get(k); if (e && e.member === memberId) m.delete(k); }
  }
  /** Append one credential re-point to the transition ledger. Never throws —
   *  a missing record degrades a later attribution to "unknown", it must never
   *  fail the re-point itself (routing around a dead account is the pool's
   *  whole job). */
  _noteSlot({ sessionId = null, poolId = null, from = null, to = null, why = null, landing = false, at = Date.now() } = {}) {   // `landing`: a move that went off the loop, at its end; `at`: its rename's instant, from which the program may follow
    if (poolId && !landing) this._overtakes(poolId, sessionId, to);
    if (poolId) this._links.wrote(poolId, this._linkName(sessionId), to);
    if (poolId) this._linkRowed.delete(`${poolId}|${this._linkName(sessionId)}`);   // the beat compares it with the record again: a row the record could not take is written then, and a hand that moves the link back is seen
    try { this.slotTransitions.record({ sessionId, poolId, from, to, at, why }); } catch { }
    try { if (this.onSlotMoved) this.onSlotMoved(); } catch { }   // (who counts real money hears that a conversation is billed elsewhere by now: src/server/team-pay.js)
  }
  /** B-87fd (3) (B), 主开发 r6417 / r6418: THE RECORD CARRIES THE HOLD. A local process of a pool whose harness cannot switch a login
   *  while it runs (capsOf(backend).hotSwitch not 'verified': codex) HOLDS the member it started on; that member is written to the
   *  slot ledger as the conversation's own row (`why` held-start, or held-ledger for a process whose start the default rows name),
   *  through the ledger's one writer (`record`: the row in the record at once, its line queued for the store writer — B-574d). The row carries the
   *  member's id only. Refused (nothing written): a hot harness, a member that is not a subscription of the pool's harness, a provider
   *  member (its own held road, B-d578). `since`: the row is not written again when the conversation's own row at or after it already
   *  names the member. A line that cannot be queued changes no judgement (the stamp answers, as before) and is said ONCE in the journal by its code.
   *  → the row written, or null */
  noteHeldStart(poolId, sessKey, memberId, { why = 'held-start', since = 0 } = {}) {
    try {
      const pool = this.get(poolId), m = memberId ? this.get(memberId) : null;
      if (!pool || this._acctType(pool) !== 'pooled' || !sessKey || !m || this._acctType(m) !== 'subscription') return null;
      const be = this._acctBackend(pool);
      if (capsOf(be).hotSwitch === 'verified' || this._acctBackend(m) !== be || this._providerMemberOf(memberId)) return null;
      if (since && this._heldRowOf(poolId, sessKey, since) === memberId) return null;
      const st = this.slotTransitions;
      if (st) st.lastWriteFail = null;
      const row = st ? st.record({ sessionId: sessKey, poolId, from: null, to: memberId, at: Date.now(), why }) : null;   // `from` unknown: a held row is no re-point (no shadow reader takes a row without one)
      if (!row && st && st.lastWriteFail) this._heldRowUnwritten(st.lastWriteFail.code);
      return row;
    } catch (e) { this._heldRowUnwritten((e && e.code) || 'ERROR'); return null; }
  }
  _heldRowUnwritten(code) {
    const said = this._heldRowSaid || (this._heldRowSaid = new Set());
    if (said.has(code)) return;
    said.add(code);
    console.warn(`[pool] a held start's row was not written to the slot ledger (${code}) — the process's stamp answers which member it holds, as before`);
  }
  /** The member THIS process holds by the record (r6418): the conversation's own LAST row, when it is a held row written at or after
   *  the process's start (`start`) and names a member that exists — else null (today's road answers). The rows are read from the end
   *  back to the start, never further. A held ledger reads no row (the stamp answers). */
  // r6435 (4): `row` hands the row itself (its why: held-start, held-pin, held-ledger)
  _heldRowOf(poolId, sessKey, start, { row = false } = {}) {
    if (!sessKey || !(Number(start) > 0)) return null;
    let rows = null;
    try { rows = this.slotTransitions.all(); } catch (e) { if (isLedgerHeld(e)) return null; return null; }   // HELD: no row is read — the stamp answers, as before
    for (let i = (rows ? rows.length : 0) - 1; i >= 0; i--) {
      const r = rows[i];
      if (!r || r.at < start) break;
      if (r.sessionId !== sessKey || (r.poolId && r.poolId !== poolId)) continue;
      return /^held-/.test(String(r.why || '')) && this.get(r.to) ? (row ? r : r.to) : null;   // its last own row: a held row, or none
    }
    return null;
  }
  /** A re-point THIS SERVER DID NOT MAKE (2026-09-07 r2, reproduced).
   *
   *  The daemon's sealed-orders reflex re-points a pool credential link while
   *  the orchestrator is DOWN (src/agentd/agentd.js `_execute` →
   *  account-material.repointPoolSymlink, deliberately bypassing this class —
   *  it runs on a machine with no AccountManager). Without a row for it,
   *  `slotAt()` answers with the last ORCHESTRATOR transition: a confident
   *  WRONG answer instead of the "unknown" the ledger promises, and exactly in
   *  the window where reconstructing history matters most (readings written
   *  during a server outage). The device already reports every event it
   *  executed, with every field the ledger needs — this is where they land, so
   *  "accounts.js is the single writer" stays TRUE and physical rather than
   *  becoming a grep that hides a hole.
   *
   *  `from` is the readlink TARGET (a directory path, the only thing the
   *  daemon can read), `link` names WHICH link moved — a per-session (plan C)
   *  link lives directly under poolLinksDir, anything else is the pool's own
   *  default link and therefore `sessionId:null`.
   *
   *  IDEMPOTENT under a replay: the daemon clears its log only on
   *  `ackPoolOrdersLog`, so a crash between report and ack re-delivers the
   *  same events, and the in-memory dedup does not survive a restart — an
   *  identical (sessionId, to, at) row is one fact.
   *
   *  THE WORD IS A REASON TO READ, NEVER THE ANSWER (B-54e3 U1c, 主开发 r15972): the link lies on this very disk, and the word comes late.
   *  Where it says something else than what is kept, the link is not known until a read that begins now has landed (the beat's reader);
   *  no instant of the word is compared with ours. */
  noteDeviceRepoint({ link = null, poolId = null, from = null, to = null, at = Date.now(), why = 'sealed-orders' } = {}) {
    try {
      if (!to || !poolId) return null;
      let sessionId = null;
      const lp = String(link || '');
      if (lp && path.dirname(lp) === this.poolLinksDir(poolId)) sessionId = path.basename(lp);
      const fromBase = from ? path.basename(String(from)) : null;
      const fromId = fromBase && this.get(fromBase) ? fromBase : null; // unresolvable ⇒ say nothing, never guess
      const ts = Number(at) || Date.now();
      const listed = this._poolOfLinks(poolId), before = listed && this.linkShown(poolId, sessionId);
      if (listed && this._links.word(poolId, this._linkName(sessionId), to)) this._askLink(poolId, sessionId);
      let seen = false;
      try { seen = this.slotTransitions.all().some((r) => r.at === ts && r.to === to && (r.sessionId || null) === sessionId); } catch (e) { if (!isLedgerHeld(e)) throw e; }   // HELD: the dedup cannot look — the row appends (an identical row is one fact to every reader)
      if (seen) return null;
      const row = this.slotTransitions.record({ sessionId, poolId, from: fromId, to, at: ts, why });
      this._linkRowed.delete(`${poolId}|${this._linkName(sessionId)}`);   // a row written since: what the link then says is compared with it (the word is never the answer)
      // the clients still show the link on its OLD member (lane badge-stale): they are told where what a list shows of it changes — at the
      // read's landing, or here where nothing was kept of the link and the record's row answers for it
      if (listed) this._tellShown(poolId, sessionId, before);
      return row;
    } catch { return null; }
  }
  /** The real account THIS session bills to: its own link's target, else the
   *  pool default. The link IS the state at both granularities.
   *  B-b189 (主开发 r16615): A LINK THAT WAS NOT READ NAMES NOBODY — never the default. «Not there» (ENOENT) is the one answer that sends a
   *  conversation to the pool's default: with any other error its program goes on billing the member its own link names, and with a link
   *  that names no account of the list the program is on no account the hub knows. `told` (an object handed in) learns why nobody is
   *  named — why: 'unread' (with the error's `code`) | 'absent' (no link of its own, no default) | 'nobody' (a link that names no account)
   *  | 'unplaced' (the removal's mark) | 'bound' (a member-bound pool has no link) — and `own`: it is the conversation's OWN link. */
  poolCurrentFor(poolId, sessKey, { withProvider = false, told = null } = {}) {
    // (q-053 P0b) `withProvider` ⇒ {memberId, provider:{id, kind, label}} — the member AND the provider it bills through;
    // the plain answer (an id) is unchanged for every existing caller
    const answer = (id) => (withProvider ? (id ? { memberId: id, provider: this._providerBrief(this.memberProviderOf(id)) } : null) : id);
    if (sessKey) {
      try {
        const sub = path.basename(this._readLink(poolId, sessKey, this.sessionPoolLinkPath(poolId, sessKey)));
        if (this.get(sub)) return answer(sub);
        return answer(nobodyFor(told, this.unplacedOf(poolId, sessKey) ? 'unplaced' : 'nobody', null, true));   // beside a removal's mark it is that removal's: «no member», and the pools' round places it. The lists say it the same way: a link of its own, and nobody (linkShown)
      } catch (e) {
        if (!(e && e.code === 'ENOENT')) return answer(nobodyFor(told, 'unread', e, true));
        if (this.unplacedOf(poolId, sessKey)) return answer(nobodyFor(told, 'unplaced', null, true));   // (q-055 M2) UNPLACED: it bills nobody — never "the default"
      }
    }
    return answer(this.poolCurrent(poolId, { told }));
  }
  /** B-b189: DOES THE LINK ANSWER AGAIN — asked off the loop, for the lift of what the spend gate refused because it could not be read
   *  (a disk that does not answer holds a thread of the pool, never the hub). A link that is not there answers too: who pays is then
   *  judged where it is judged, by poolCurrentFor. In that one's order (主开发 r16772 (C1)): the conversation's OWN link reads ⇒ that is the
   *  answer, whatever the pool's default does; it is not there ⇒ a removal's mark, else the default's. `own`: only an answer of its own
   *  counts — what lifts a conversation that waits for the default, once somebody gave it a link. → does it answer */
  async linkAnswers(poolId, sessKey = null, { own = false } = {}) {
    const a = this.get(poolId); if (!a || this._acctType(a) !== 'pooled') return true;   // no such pool: nothing here to wait for
    const asks = async (p) => { try { await fs.promises.readlink(p); return 'reads'; } catch (e) { const c = e && e.code; return c === 'ENOENT' ? 'absent' : c === 'EINVAL' ? 'reads' : 'unread'; } };   // EINVAL: something else stands there, and answers
    if (sessKey) {
      const mine = await asks(this.sessionPoolLinkPath(poolId, sessKey));
      if (mine !== 'absent') return mine === 'reads';
      if (this.unplacedOf(poolId, sessKey)) return true;
      if (own) return false;
    }
    return (await asks(this._poolLinkDir(a))) !== 'unread';
  }
  /** B-54e3 U1c (主开发 r15710) — THE LINK AS A LIST SHOWS IT, from memory: the list of conversations goes out at every change and every
   *  poll, a row a conversation, and each row asked its link and its pool's link of the disk on the loop. What is known of each link is
   *  kept by ONE keeper (src/pool-links-kept.js): every writer of a link tells it (_noteSlot after each re-point and _takeLink after each removal, in their own step; dropSessionPoolLink at
   *  its ask and at its landing), and the beat reads the links this hub needs every 30 s, off the loop (src/server/pool-links-beat.js). A link nothing
   *  has told of yet: the slot record answers for a conversation (each writer's row), the pool folder's kept facts for a default (B-360d),
   *  else the record. What could not be read again is shown as it last was.
   *  IT ONLY SHOWS: who pays a turn, a switch and a start ask the link itself (poolCurrentFor), and what they read corrects it (_readLink).
   *  → { id: the member, or null (unplaced, or not known yet), own: the conversation has a link, or an unplaced mark, of its own } */
  linkShown(poolId, sessKey = null) {
    const a = this.get(poolId);
    if (!a || this._acctType(a) !== 'pooled' || this.memberBoundPool(a)) return { id: null, own: false };
    const member = (raw) => (raw && this.get(raw) ? raw : null);
    const row = (key, since = 0) => { let r = null; try { r = this.slotTransitions.latestAt(key, { poolId }); } catch { r = null; } return r && r.id && r.at >= since && r.scope === (key ? 'session' : 'default') && this.get(r.id) ? r.id : null; };   // a held ledger names nobody
    if (sessKey && capsOf(this._acctBackend(a)).planC) {   // a harness without per-session links holds or follows the default: its own rows name no link
      const raw = this._links.shown(poolId, this._linkName(sessKey));
      if (raw) return { id: member(raw), own: true };   // B-b189: its own link names no account of the list — nobody, never the default (as poolCurrentFor answers)
      const mark = a.unplaced && a.unplaced.links && a.unplaced.links[String(sessKey)];
      const was = raw === undefined ? row(sessKey, mark ? Number(mark.at) || 0 : 0) : null;   // it is not there: it follows the default
      if (was) return { id: was, own: true };   // …placed again since its mark, too: a mark is taken down where it is next asked for (unplacedOf), and a hub may stop before that
      if (mark) return { id: null, own: true };
    }
    const dflt = this._links.shown(poolId, '');
    return { id: dflt !== undefined ? member(dflt) : this._poolCurrentShown(poolId) || row(null), own: false };
  }
  /** B-54e3 U1c (主开发 r15972 / r16610 / r16656) — THE LINK AS THIS HUB KNOWS IT, AND HOW OLD THAT KNOWLEDGE IS: one of three shapes, from memory —
   *    { member, own, age } — it names this member of the list;
   *    { nobody: 'unplaced' | 'no-default' | 'no-account' | 'bound', own, mark, raw, age } — known, and it is nobody (`mark`: a removal's; `raw`: the name no
   *      account of the list bears);
   *    { unknown: 'never' | 'reading' | 'writing' | 'unread', since, code, last, age } — not known.
   *  Reading `member` off the last two throws. THE AGE (ms) IS THAT OF THE OLDEST FACT THE ANSWER STANDS ON: a conversation with no link of its own stands
   *  on its folder's listing AND on the default. Nobody asks it yet (row U1c's third cut does, with its bound); it writes nothing and reads no disk. */
  linkKnown(poolId, sessKey = null) {
    const a = this.get(poolId);
    if (!a || this._acctType(a) !== 'pooled') return noMember({ unknown: 'never', since: null, code: null, last: null, age: null });
    if (this.memberBoundPool(a)) return noMember({ nobody: 'bound', own: false, mark: null, raw: null, age: 0 });
    const marks = a.unplaced && typeof a.unplaced === 'object' ? a.unplaced : {}, marked = (m) => (m && typeof m === 'object' && m.member ? m : null);
    const named = (raw, own, age, mark) => (this.get(raw) ? Object.freeze({ member: raw, own, age }) : noMember({ nobody: mark ? 'unplaced' : 'no-account', own, mark, raw, age }));   // a link that names no account, beside a removal's mark: that removal's (as unplacedOf answers)
    let listedAge = 0;
    if (sessKey && capsOf(this._acctBackend(a)).planC) {
      const k = this._links.known(poolId, this._linkName(sessKey));
      if (k.unknown) return noMember({ ...k });
      const mark = marked(marks.links && marks.links[String(sessKey)]);
      if (!k.gone) return named(k.to, true, k.age, mark);
      if (mark) return noMember({ nobody: 'unplaced', own: true, mark, raw: null, age: k.age });
      listedAge = k.age;
    }
    const d = this._links.known(poolId, '');
    if (d.unknown) return noMember({ ...d });
    const age = AGE.oldest(listedAge, d.age), mark = marked(marks.default);
    return d.gone ? noMember({ nobody: mark ? 'unplaced' : 'no-default', own: false, mark, raw: null, age }) : named(d.to, false, age, mark);
  }
  /** WHOM A CONVERSATION'S LINK NAMES, FROM MEMORY ALONE (row B-e5ba, 主开发 r18781). Every answer of a running conversation asks who pays it, for no press and for no
   *  decision; asked of the disk, that stood on the hub's own thread at each of them, and a drive that does not answer held every page. THE BOUND: older than
   *  `mostMs` it is not known. This hub's own writes tell the keeper in their own step, so the next answer has them; a move on its way leaves the program on the
   *  account that the link still names, until its landing; a link that another hand moved is read by the beat (30 s), and what is asked in between is told the
   *  account before.
   *  → { id: the member, or null, own, nobody: why there is none, or null } · null: not known · undefined: no beat reads the links of this store: ask the link itself */
  linkWithin(poolId, sessKey = null, mostMs = PICTURE.MOST_MS) {
    if (!this._linkReader) return undefined;
    const still = () => { const s = this.linkShown(poolId, sessKey); return { id: s.id, own: s.own, nobody: s.id ? null : 'no-default' }; };
    if (sessKey != null && this.linkMoving(poolId, sessKey)) return still();
    const k = this.linkKnown(poolId, sessKey);
    if (k.unknown === 'writing' && this.linkMoving(poolId)) return still();   // it follows the default, and that one moves
    if (k.unknown || !(k.age <= mostMs)) {   // read now, beside the loop, so that the next answer has it: a conversation taken up between two beats, a write that did not do what it asked
      for (const key of [sessKey, null]) { const what = `${poolId}|${this._linkName(key)}`, l = this._links.known(poolId, this._linkName(key)); if ((l.unknown === 'never' || l.unknown === 'unread') && !this._linkAsks.has(what)) this._askLink(poolId, key); }
      return null;
    }
    return k.nobody ? { id: null, own: !!k.own, nobody: k.nobody } : { id: k.member, own: k.own, nobody: null };
  }
  /** ONE QUESTION OF A LOOK ON WHAT IS KNOWN (src/known-picture.js), under pool-links: a conversation's own link, by its place («pool/conversation»). A pool
   *  whose harness's process reads none has none: not there, as linkKnown has it. The folder of a pool's links: its names */
  _linkAnswer(dir, kind, p) {
    const [poolId, name, ...rest] = path.relative(path.resolve(dir), p).split(path.sep);
    if (kind === 'dir' && poolId && !name && this._poolOfLinks(poolId)) {
      if (!this._linksItsOwn(poolId)) return { key: poolId, err: notThere(), age: 0 };
      const l = this._links.listing(poolId);
      return { key: poolId, ...(l.unknown ? l : { val: l.names, age: l.age }) };
    }
    if (kind !== 'link' || !name || rest.length || !this._poolOfLinks(poolId)) return null;
    return { key: `${poolId}/${name}`, ...(this._linksItsOwn(poolId) ? this._linkFact(poolId, name) : { err: notThere(), age: 0 }) };
  }
  /** …and under a harness's sign-in folders: a file of an account's, by its id; a pool's default link stands among them and is a link, by the pool's id */
  _signinAnswer(dir, kind, p) {
    const [id, ...rest] = path.relative(path.resolve(dir), p).split(path.sep);
    if (!id) return null;
    return kind === 'link' && !rest.length ? { what: 'link', key: id, ...this._linkFact(id, '') } : { key: id, ...this._display.answer(path.join(dir, id), kind, path.join(dir, id, ...rest)) };
  }
  _linkFact(poolId, name) {
    const k = this._links.known(poolId, name);
    return k.unknown ? { unknown: k.unknown, code: k.code, age: k.age } : { ...(k.gone ? { err: notThere() } : { val: k.to }), age: k.age };
  }
  _linkName(sessKey) { return sessKey == null ? '' : String(sessKey).replace(/[^\w.-]/g, ''); }   // the link's own name (sessionPoolLinkPath); a pool's default: ''
  _linksItsOwn(poolId) { return !!capsOf(this._acctBackend(this.get(poolId)) || 'claude').planC; }   // a conversation of this pool's harness has a link of its own
  _poolOfLinks(poolId) { const a = this.get(poolId); return a && this._acctType(a) === 'pooled' ? a : null; }   // no such pool, or an accounts list that could not be read: nothing is kept, nothing corrected
  /** A LINK TAKEN AWAY, in this step: «gone» only where it went or was not there; where the disk refused, what it says is not known, and it is
   *  read (three writers swallowed that failure, and the lists showed a conversation following the default while its program billed its link) */
  _takeLink(poolId, sessKey, at) {
    this._overtakes(poolId, sessKey, null);
    let err = null; try { fs.unlinkSync(at); } catch (e) { err = e; }
    const away = !err || err.code === 'ENOENT';
    if (!this._poolOfLinks(poolId) || (sessKey != null && !this._linksItsOwn(poolId))) return away;
    if (away) { this._links.wrote(poolId, this._linkName(sessKey), null); this._linkRowed.delete(`${poolId}|${this._linkName(sessKey)}`); } else { this._links.unsure(poolId, this._linkName(sessKey), err.code || err.name); this._askLink(poolId, sessKey); }
    return away;
  }
  /** A READER THAT DECIDES READS THE LINK (this run's one ask of it, src/run-reads.js), and what it read is kept with the start of that read: a
   *  round's answers are read ahead of it, so an older read never lands over a newer one. Where the lists showed another answer, a hand that is
   *  not this process's moved the link, and they are corrected and told. Answers and throws as RR.readlink. A link a round is the first to ask
   *  (a conversation that began since the last one) is answered by what its beat keeps, of the age a decision may stand on (row B-f8f8, _linkSpare) */
  _readLink(poolId, sessKey, at) {
    let to, err = null; try { to = RR.readlink(at, () => this._linkSpare(poolId, sessKey)); } catch (e) { err = e; }
    this._landLink(poolId, sessKey, err ? (err.code === 'ENOENT' ? { gone: true } : { code: err.code || err.name || 'error' }) : { to: path.basename(to) }, RR.begunAt('link', at));
    if (err) throw err;
    return to;
  }
  _linkSpare(poolId, sessKey) {
    if (!this._linkReader || !this._poolOfLinks(poolId) || (sessKey != null && !this._linksItsOwn(poolId))) return null;
    const f = this._linkFact(poolId, this._linkName(sessKey));
    return f.unknown || f.age == null || f.age > PICTURE.MOST_MS ? null : f;
  }
  /** one read's answer lands ({ to } | { gone } | { code }, with its start): the keeper judges whether it is new; the pages are told only where
   *  what a list SHOWS changed. `words`: the beat's round, whose words are gathered (linksRound). → whether what is kept of the target changed */
  _landLink(poolId, sessKey, ans, start, words = null) {
    if (!start || !this._poolOfLinks(poolId)) return false;
    if (sessKey != null && !this._linksItsOwn(poolId)) return false;   // such a harness's folder is never listed: «not there» of each conversation it ever had would stay for good, and nobody reads it
    const name = this._linkName(sessKey), raw = ans.gone ? null : ans.to;
    if (ans.code || this._links.shown(poolId, name) === raw) return this._links.landLink(poolId, name, ans, start);   // nothing a list shows can change
    const before = this.linkShown(poolId, sessKey), moved = this._links.landLink(poolId, name, ans, start);
    this._tellShown(poolId, sessKey, before, words);
    return moved;
  }
  _tellShown(poolId, sessKey, before, words = null) {
    const now = this.linkShown(poolId, sessKey);
    if (now.id === before.id && now.own === before.own) return;
    if (words) words.links = true; else this._notifyLinks();
    if (sessKey == null) { this._displayRead(this.get(poolId), { after: this._display.clock() }); this._notifyRowsSoon(); }   // the accounts list's «current», and the sign-in files behind the link
  }
  /** THE BEAT's HANDS ON THIS STORE (src/server/pool-links-beat.js). The places it reads: each pool that has links, its default's and the folder of its
   *  conversations' (null: this harness's process reads none) */
  linkPlaces() { return this._state.accounts.filter((a) => a && this._acctType(a) === 'pooled' && !this.memberBoundPool(a)).map((a) => ({ poolId: a.id, link: this._poolLinkDir(a), dir: capsOf(this._acctBackend(a) || 'claude').planC ? this.poolLinksDir(a.id) : null })); }
  linkReadBegins() { return this._links.begin(); }
  /** ONE ROUND's WORDS TO THE PAGES (主开发 r17234): each answer lands by itself, a turn of the loop apart, and each changed link sent the whole list. What a
   *  round changed is gathered in the object this hands out, and its `told()` sends the list once; a write of this hub meanwhile tells at once, as ever */
  linksRound() { const words = { links: false, told: () => { if (words.links) { words.links = false; this._notifyLinks(); } } }; return words; }
  /** …a link it read (`sessKey` null: the pool's default). A target that was not compared with the slot record yet is compared now, and where the
   *  record names another member (or has no row of that name in that pool) the link's row is written — else a cost goes to the member before.
   *  Compared once a target, and again after every row and every write of this hub (_noteSlot, noteDeviceRepoint, _takeLink); a row the
   *  record could not take is asked for at the next beat (a line the disk refuses is its own queue's).
   *  B-87fd (3), r6642 (2), THE CHECK AT A START, is this comparison over the first beat's answers (`why` 'start-check'); a move another hand
   *  made later is 'beat-check'. Either row says `seen`: its moment is that of this look, never that of the move (src/slot-transitions.js seenOnly).
   *  A held ledger writes nothing (said once): asked again at the next beat. → { moved, rowed } */
  linkLanded(poolId, sessKey, ans, start, { why = 'beat-check', words = null } = {}) {
    const moved = this._landLink(poolId, sessKey, ans, start, words), name = this._linkName(sessKey), key = `${poolId}|${name}`, st = this.slotTransitions;
    const to = this._links.known(poolId, name).to; let rowed = false;
    if (!to || !this.get(to) || this._linkRowed.get(key) === to || !st || typeof st.latestAt !== 'function') return { moved, rowed };
    try {
      const r = st.latestAt(sessKey, { poolId }), was = r && !r.unplaced && (sessKey == null || r.scope === 'session') ? r.id : null;
      if (was !== to) rowed = !!st.record({ sessionId: sessKey, poolId, from: was, to, at: Date.now(), why, seen: true });
      if (was === to || rowed) this._linkRowed.set(key, to);
      this._linkRowsHeld = false;
    } catch (e) {
      if (!isLedgerHeld(e)) this._linkRowed.set(key, to);
      else if (!this._linkRowsHeld) { this._linkRowsHeld = true; console.warn('[pool] the links were not compared with the slot record: it is held (asked again at the next beat)'); }
    }
    return { moved, rowed };
  }
  /** …and a folder it listed (`names`, or { code }): a link it no longer holds is not there */
  linksListed(poolId, names, start, { words = null } = {}) { if (this._poolOfLinks(poolId) && this._links.landList(poolId, names, start)) { if (words) words.links = true; else this._notifyLinks(); } }
  /** the read a device's word, or a removal the disk refused, asks for: `reader(poolId, sessKey)` settles when it has landed or its bound is over */
  setLinkReader(reader) { this._linkReader = typeof reader === 'function' ? reader : null; }
  /** B-54e3 c3a: does somebody read the pools' links on a clock (src/server/pool-links-beat.js)? Else a look on what the hub knows would wait for good */
  linksRead() { return !!this._linkReader; }
  /** …and what such a look missed, read again now, off the loop: a link by its place («pool/conversation»; a pool's default: «pool»), a sign-in by its
   *  account; a read that is out already is the one waited for → settles with it */
  readLinkAgain(place) { const [poolId, name = ''] = String(place).split('/'); if (this.linkMoving(poolId, name || null)) return this.moveSettled(poolId, name || null); return this._linkAsks.get(`${poolId}|${name}`) || this._askLink(poolId, name || null); }
  /** does this account's folder hold another sign-in than the refused one, by what the hub read of it since (memory alone; what is not known is «no») */
  signInMadeSince(id, print, since) { const a = this.get(id); return !!a && this._display.anotherSince(this._acctDir(this._acctBackend(a), id), print, since); }
  readSignInAgain(id) { const a = this.get(id); return a ? this._displayRead(a, { after: this._display.clock() }) : Promise.resolve(null); }   // …a read that begins now
  _askLink(poolId, sessKey) {
    const key = `${poolId}|${this._linkName(sessKey)}`, p = Promise.resolve().then(() => (this._linkReader ? this._linkReader(poolId, sessKey) : null)).catch(() => null).then(() => { if (this._linkAsks.get(key) === p) this._linkAsks.delete(key); });
    this._linkAsks.set(key, p);
    return p;
  }
  /** settles when no such read is out for this conversation's link or its pool's default */
  linkSettled(poolId, sessKey = null) { return Promise.all([sessKey == null ? null : this._linkAsks.get(`${poolId}|${this._linkName(sessKey)}`), this._linkAsks.get(`${poolId}|`)]).then(() => { }); }
  /** THE member a pool SESSION's process speaks as (design-reset-credits r3 —
   *  ONE rule for the engine's credit/reading/wall/fire resolution, the ledger's
   *  attribution and the billing badge). A pool whose backend cannot hot-switch
   *  (`capsOf(backend).hotSwitch !== 'verified'` — codex canonicalizes CODEX_HOME
   *  at startup and keeps the tokens in memory) HOLDS the member its process was
   *  spawned with for the process's whole life:
   *    origin 'stamp'   the spawn stamp ws-create writes (`_heldPoolMember`)
   *    origin 'ledger'  no stamp (a process spawned before the stamp existed):
   *                     the pool default the slot-transition ledger says was
   *                     current at the session's `createdAt` — the last default
   *                     row before it, else (the ledger was recording, no row of
   *                     this pool yet: a pool older than the ledger) the `from` of
   *                     the pool's first row after it, else the current default.
   *                     STABLE: a later move never changes the answer (r4)
   *    origin 'unknown' nothing names it — no stamp, the ledger was not recording
   *                     at `createdAt` (or the start instant itself is unknown:
   *                     `_heldPoolOrigin === 'no-start'`), or the rows on either
   *                     side of the start disagree (an unrecorded re-point) — `id`
   *                     is the link (the pre-stamp answer) but NOTHING may spend on it
   *  Every other pool session (a hot pool, a remote one) bills its own link / the
   *  default (origin 'link', held false). `session` may be null (no live process).
   *  → {id, held, origin} */
  poolMemberOfSession(poolId, session, sessKey = null, { shown = false, heldOnly = false } = {}) {
    // `shown` (B-54e3 U1c): a list's ask — the same rule, its link from memory (linkShown)
    // `heldOnly` (row B-f8f8): only whether the process HOLDS its member is asked — where the link would be the answer it is not read, and `id` is null
    const key = sessKey || (session && session._webuiId) || null;
    const link = () => (heldOnly ? null : shown ? this.linkShown(poolId, key).id : this.poolCurrentFor(poolId, key)) || null;
    const a = this.get(poolId);
    if (!a || a.type !== 'pooled' || !session || session._accountId !== poolId || session.host) return { id: a && a.type === 'pooled' ? link() : null, held: false, origin: 'link' };
    const stamp = typeof session._heldPoolMember === 'string' ? session._heldPoolMember : null;
    // A PROVIDER MEMBER (row B-d578, the pool's fallback unit (c)): its process HOLDS it whatever the harness's hot switch — its
    // key rides the spawn's env, no credential link can point at it — so it bills that provider, never the link's member
    if (stamp && this._providerMemberOf(stamp)) return { id: stamp, held: true, origin: 'provider' };
    if (capsOf(a.backend || session.backend || 'claude').hotSwitch === 'verified') return { id: link(), held: false, origin: 'link' };
    // B-87fd (3) (B), 主开发 r6417 / r6418: THE RECORD FIRST — the held row of THIS process (_heldRowOf: written at or after its start,
    // naming a member that exists). Where the record and the stamp disagree (two processes of one conversation started close
    // together) the STAMP wins; without such a row, exactly today's road below
    const rec = session._heldPoolOrigin === 'no-start' ? null : this._heldRowOf(poolId, key, Number(session.createdAt) || 0, { row: true }), recId = rec ? rec.to : null;
    if (recId && (!stamp || stamp === recId)) return { id: recId, held: true, origin: stamp ? (session._heldPoolOrigin === 'ledger' ? 'ledger' : 'stamp') : 'ledger', row: String(rec.why || '') };
    if (stamp && this.get(stamp)) return { id: stamp, held: true, origin: session._heldPoolOrigin === 'ledger' ? 'ledger' : 'stamp' };
    // a session restored from a meta that never recorded its start (boot-restore
    // fills `createdAt` with the boot instant): the ledger would answer the pool
    // default at the BOOT, not at the process's start — nothing can name it (r4)
    const at = session._heldPoolOrigin === 'no-start' ? 0 : (Number(session.createdAt) || 0);
    if (at) {
      // THE POOL'S OWN DEFAULT ROWS ON EITHER SIDE OF THE START (r4, reproduced):
      // `before` = the last one at or before `createdAt` (what the default was),
      // `after` = the first one after it — whose `from` IS the default the
      // process started on when no row of this pool precedes the start (a pool
      // created before the ledger existed: every codex pool older than
      // 2026-09-07). Reading only `before` made the answer flip from "the current
      // member" to unknown at the pool's first recorded move — the very row that
      // names it — so a restarted server filed the process's wall on the pool's
      // new member. The two rows must AGREE (`after.from === before.to`): a
      // disagreement is a re-point the ledger never saw, and then the ledger
      // cannot say which side of it the process started on.
      let rows = null;
      try { rows = this.slotTransitions.all(); } catch (e) { rows = null; if (isLedgerHeld(e)) return { id: link(), held: false, origin: 'unknown', why: 'ledger-held' }; }   // HELD: nothing names the member — nothing may spend on it
      if (rows && rows.length) {
        let before = null, after = null;
        for (const r of rows) {
          if (r.sessionId || r.poolId !== poolId) continue;
          if (r.at <= at) before = r;
          else { after = r; break; }
        }
        const recording = rows[0].at <= at; // the ledger's oldest retained row predates the start (a trim drops only the oldest)
        let id = null;
        if (before) id = before.unplaced ? null : (after && after.from && after.from !== before.to ? null : before.to);   // B-87fd (3) (A): an unplaced default row names no member
        else if (recording) id = after ? (after.from || null) : this.poolCurrent(poolId, { shown });
        if (id && this.get(id)) return { id, held: true, origin: 'ledger' };
      }
    }
    return { id: link(), held: false, origin: 'unknown' };
  }
  dropSessionPoolLink(poolId, sessKey, takeAway) {
    // a conversation's END; `takeAway(file)` = its caller's removal: the hub hands the store writer's door, never its loop (主开发 r15881). FROM THE ASK TO THE
    // LANDING what the link says is not known, and no read of that time lands (主开发 r16656): the lists go on showing what they showed. At the landing it is
    // gone, the pages told — or, where the disk refused, it stands, and is read again; a throw where that is told is nobody's rejection. The key is minted
    // once, for one window (src/ws-create.js: the hub's count and the instant, at a resume too): no other conversation's link is taken for it
    this._overtakes(poolId, sessKey, null);   // a move that is out does not bring it back
    const name = this._linkName(sessKey), landed = this._poolOfLinks(poolId) && this._linksItsOwn(poolId) ? this._links.writing(poolId, name) : null;
    const end = (why) => {
      if (!landed) return;
      const before = this.linkShown(poolId, sessKey); landed(why ? { code: why } : null);
      if (why) this._askLink(poolId, sessKey); else this._linkRowed.delete(`${poolId}|${name}`);
      this._tellShown(poolId, sessKey, before);
    };
    const said = (r) => end(!r || r.removed !== false || r.why === 'absent' ? null : /^[\w-]+$/.test(r.why || '') ? r.why : 'error'), threw = (e) => end(e && e.code === 'ENOENT' ? null : (e && (e.code || e.name)) || 'error');
    try { const asked = takeAway(this.sessionPoolLinkPath(poolId, sessKey)); if (asked && typeof asked.then === 'function') asked.then(said, threw).catch(() => {}); else said(asked); } catch (e) { threw(e); }
    if (this._clearUnplaced(poolId, sessKey)) this._save();
  }
  /** Boot reconciliation: unlink per-session links whose session no longer
   *  exists — a leaked link is a billing pointer nobody can see or move. */
  sweepSessionPoolLinks(liveKeys, { open = null, on = null } = {}) {   // `on` = the accounts of what runs (a pool taken apart under it: _sweepGonePoolLinks) · open(key): 主开发 r10918 — that conversation's road into the live set is still open: judged by nobody yet, kept
    const root = path.join(this.dataDir, 'pool-links');
    const comes = (k) => { try { return !!(open && open(k)); } catch { return true; } };   // a road that cannot be told is open
    let dropped = 0;
    // r3137 (2): while any conversation's record is UNREAD (src/server/session-meta-verdict.js) the sweep cannot tell which link that
    // record names — it removes NOTHING (the next start sweeps again)
    const SMV = require('./server/session-meta-verdict.js');
    if (SMV.anyUnreadable()) { console.warn('[pool] the per-session link sweep removed nothing: a conversation\'s record could not be read, and a link it names is kept'); return 0; }
    try {
      for (const poolId of fs.readdirSync(root)) {
        const dir = path.join(root, poolId);
        let entries = []; try { entries = fs.readdirSync(dir); } catch { continue; }
        for (const k of entries) if (!liveKeys.has(k) && !SMV.namedByTorn(k) && !comes(k) && this._takeLink(poolId, k, path.join(dir, k))) dropped++;   // (r3141: a link a kept torn record names is kept; r10918: so is one whose conversation's road is open)
        try { if (!fs.readdirSync(dir).length) fs.rmdirSync(dir); } catch { }
      }
    } catch { }
    if (on) dropped += this._sweepGonePoolLinks(on);
    // lane lg-group-parents (B-526c unit 2): the PIN RECORDS (data/pool-pins) of conversations that are gone — no meta on disk.
    // r3078 — THE KEEP TEST tells «not there» from every other failure (unknown is not gone): only ENOENT — the conversation's meta is
    // gone — lets its pin go; any other failed look (a refused stat, a storage that does not answer) KEEPS the pin this pass (an
    // exists check answered «no» on ANY error). The sweep's listings already remove nothing when they fail (src/pool-pin-record.js).
    try { PinRecord.sweep(this.dataDir, (key) => { try { fs.statSync(path.join(this.dataDir, 'session-meta', key + '.json')); return true; } catch (e) { return !(e && e.code === 'ENOENT'); } }); } catch { }
    // (q-055 M2) an UNPLACED mark of a conversation that no longer exists goes with it
    let cleared = false;
    for (const p of this._state.accounts) for (const k of Object.keys((p && p.unplaced && p.unplaced.links) || {})) if (!liveKeys.has(k) && !comes(k)) cleared = this._clearUnplaced(p.id, k) || cleared;
    if (cleared) this._save();
    return dropped;
  }
  /** Every live link path of a pool (sealed orders carry these so the daemon
   *  can match a banner to the RIGHT link; old daemons ignore the field and
   *  keep matching only the default link — reduced coverage, never a wrong
   *  re-point). */
  sessionPoolLinks(poolId) {
    try { return RR.readdir(this.poolLinksDir(poolId)).filter((k) => !LAID_BESIDE.test(k)).map((k) => ({ sessKey: k, path: this.sessionPoolLinkPath(poolId, k) })); } catch { return []; }
  }

  /** may this member be the pool's default → its sign-in (folder, reader); refused by name */
  _defaultLinkTo(id, subId) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'pooled') throw new Error('not a pooled account');
    // B-4373 unit A: THE ONE LINK WRITER refuses a member-bound pool by name — every caller (the store's verbs, the engine's passes, the
    // gather route) is fenced here at one place: no link ever lies over a per-account history
    if (this.memberBoundPool(a)) throw Object.assign(new Error(`pool "${a.name}" starts each conversation on one of its own accounts — it has no current account to point at`), { code: 'member_bound' });
    const be = this._acctBackend(a) || 'claude', target = this.get(subId);
    if (!target || this._acctType(target) !== 'subscription' || this._acctBackend(target) !== be) throw refused('not-a-subscription', `not a ${be} subscription: ` + subId);
    return this._memberSignIn(target);
  }
  // Atomically re-point the pool at `subId`. symlink-to-temp + rename so a
  // concurrent spawn either sees the old target or the new one, never a gap.
  // The target's creds mtime is bumped because the CLI's credential cache is
  // mtime-gated and two accounts could otherwise share an mtimeMs.
  setPoolTarget(id, subId, { sweepSessionLinks = false, skipSessKeys = null, why = 'pool-target' } = {}) {
    this._defaultLinkTo(id, subId);
    const a = this.get(id), be = this._acctBackend(a) || 'claude', target = this.get(subId);
    if (!this._readAuthFor(be, subId).loggedIn) throw new Error('subscription not logged in: ' + target.name);
    // ONE material implementation (src/account-material.js, 2.298.0): the
    // same primitive the daemon's sealed-orders reflex executes — data/subs
    // is device #0's account store, and the mechanical act is device-tier.
    // codex pools repoint among CODEX_HOME dirs; the creds-mtime bump is a
    // claude cred-cache detail (null for codex — auth.json needs no bump).
    const mat = require('./account-material.js');
    const bump = this._credsOf(be).bumpFile;
    const fromDefault = this.poolCurrent(id); // BEFORE the re-point
    const bumped = mat.repointPoolSymlink(this._poolLinkDir(a), this._poolMemberDir(a, subId), bump ? path.join(this._acctDir(be, subId), bump) : null);
    this._linkBumpNote(id, null, subId, bumped);   // L2: the pool default's link, the same
    this._displaySeedPool(a, subId);   // B-360d: the switch — the pool's row shows its new member at once, never the old identity
    // sessionId null = the POOL DEFAULT moved; it decides for every session
    // that has no link of its own, so the ledger's slotAt() falls back to it.
    this._noteSlot({ sessionId: null, poolId: id, from: fromDefault, to: subId, why });
    // sweepSessionLinks (2.355.0, userW's inc-msz495u6 — "热切换死了"):
    // plan C (2.315.0) gave every live session its OWN link and
    // poolCurrentFor prefers it, which silently DEMOTED the manual target
    // change to new-sessions-only: the default moved while every live
    // session's link stayed on the old member (verified on the reporting
    // instance: default → new member, 16 live links → old member). The USER
    // route passes true when the pool is hot (an explicit pick means "all of
    // it, now"); the ENGINE never passes it — its per-session moves are the
    // model-family projections a blanket sweep would clobber.
    let swept = 0;
    if (sweepSessionLinks) {
      for (const { sessKey, path: lp } of this.sessionPoolLinks(id)) {
        // a conversation PINNED to a member is not the pool's to move (2026-09-28: pin > pool
        // priority order > automatic — the "everything now" act included)
        if (skipSessKeys && typeof skipSessKeys.has === 'function' && skipSessKeys.has(sessKey)) continue;
        const fromLink = this.poolCurrentFor(id, sessKey);
        // no bump here: the pool DEFAULT re-point above already bumped this same target's creds
        // (account-material.js — the bump is load-bearing; test-hot-switch-incident §C pins it)
        try { mat.repointPoolSymlink(lp, this.subDir(subId), null); swept++; this._noteSlot({ sessionId: sessKey, poolId: id, from: fromLink, to: subId, why: why + '-sweep' }); } catch { }
      }
      if (swept) console.log(`[pool] manual target → ${target.id}: repointed ${swept} live session link(s)`);
    }
    this._notify();
    return { id, current: subId, name: target.name, swept };
  }

  createPool({ name, members, backend = 'claude' } = {}, { by = null } = {}) {
    this._refuseWhileHeld();   // r2947 (2) / r3043: an adding or changing act over a list that could not be read is refused by name
    const be = backend || 'claude';
    if (!capsOf(be).pool || !this._credsOf(be)) throw new Error('pooling is not supported for backend ' + be); // unknown ids throw in harnessOf
    // The darwin exclusion is claude-specific (keychain service name = a hash
    // of the env string) — codex auth.json is a plain file, pools work anywhere
    // directory symlinks do.
    if (this._credsOf(be).keychainSensitive && !this.poolSupported()) throw new Error('pooled accounts need a platform with directory symlinks and no keychain-backed credentials (Linux)');
    const begins = Array.isArray(members) && !members.length;   // (row B-6631) nobody is in it yet: it is no use to anyone until somebody is
    if (!begins) refuseNoMembers(members);
    if (Array.isArray(members) && members.some((m) => /^pv-/.test(String(m || '')))) throw new Error('a provider is never a pool member — list it as a fallback provider'); // (B-d578)
    const id = 'pool-' + crypto.randomBytes(6).toString('hex');
    // auto:true ALWAYS (2026-09-28): the whole-pool manual switch is retired — a pool is
    // placed automatically or by its manual `priority` list (empty = automatic)
    const a = { id, name: String(name || '').trim().slice(0, 60) || 'Pool', type: 'pooled', backend: be, members: begins ? [NOBODY] : members ? members.slice(0, 40) : null, auto: true, priority: [], hot: false, createdAt: Date.now() };
    a.setBy = { members: SET.mark(SET.setKey(a.members), by, a.createdAt) };   // (row B-6631: who chose who is in it; the order is VibeSpace's own until somebody makes one)
    this._state.accounts.push(a);
    this._save();
    if (begins) { this._notify(); return { id, current: null }; }   // …so no link is made: its first member's save makes it (updatePool)
    const first = this.poolMembers(id)[0];
    if (!first) { this._state.accounts = this._state.accounts.filter((x) => x.id !== id); this._save(); throw new Error(`no logged-in ${this._credsOf(be).loginLabel} subscription to pool`); }
    if (this.memberBoundPool(a)) { this._notify(); return { id, current: null }; }   // B-4373 unit A: a member-bound pool makes NO link
    this.setPoolTarget(id, first.id);
    this._notify();
    return { id, current: first.id };
  }

  // members / auto / hot. A member list that drops the CURRENT target re-points
  // the default (a pool must always resolve to something) — to the member the
  // ENGINE decides (`chooseMember(fromId, list)`, the pool verdict from the
  // removed member with the new membership, 2026-09-28), never simply the first
  // one. `list[0]` below is ONLY the no-engine fallback (a suite, a store used
  // before the engine is wired): this store holds no usage cache to decide with.
  //
  // MANUAL PRIORITY (2026-09-28, the owner retired the whole-pool manual switch):
  // `priority` = an ORDERED list of member ids — validated here (every id a member
  // of THIS pool, deduped, ≤ 40; [] / null = automatic) and pruned whenever the
  // membership narrows. `auto` is ALWAYS true now: a pool is placed automatically
  // or by its priority, never pinned by hand as a whole — `auto:false` is ignored
  // (said once in the journal; the record keeps `auto` for old clients).
  updatePool(id, { members, membersOpened, auto, hot, priority, priorityOpened, crossProvider, fallbackProviders, crossProviderOpened, fallbackProvidersOpened, billedLastResort, billedLastResortOpened, boundMove, boundMoveOpened } = {}, { chooseMember = null, by = null } = {}) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'pooled') throw new Error('not a pooled account');
    this.startsAskAgain();   // row B-04b2: a start that is on its way is judged by what stands here now
    // (B-d578) a third-party provider is never a MEMBER — it is a fallback (below); judged before anything is written
    // (a provider id ALREADY on the record — a save an older hub took — is dropped by this save, never refused: «Exclude from pool»
    // writes the list as it stands less one member; round wokm0ktwv)
    // …and a list of nothing but such ids is refused too (B-6f71): dropped, it would be an EMPTY list, which is «all»
    const isPv = (m) => /^pv-/.test(String(m || '')), own = this._listedOf(a);
    if (own && !own.length && Array.isArray(members) && !members.length) members = undefined;   // (row B-6631) nobody was in it and nobody is put in: what stands stays
    refuseNoMembers(members);
    if (Array.isArray(members) && (members.some((m) => isPv(m) && !(Array.isArray(a.members) && a.members.includes(m))) || members.every(isPv))) throw new Error('a provider is never a pool member — list it as a fallback provider');
    // (r3886 (B)) THE LAW ON THE HUB: while the provider store cannot be read (held, or lifted EMPTY over torn bytes — the prune's own
    // fact), a CHANGE of the list is refused by name: no page and no caller can empty or shorten it then
    // (r3908 (1)) A STALE DIALOG's EDIT IS REFUSED BY NAME: a request that carries a spend field with the value its dialog OPENED with is
    // refused when the stored value is no longer that one (changed on another page) — the switch, the list as a set and its order; a
    // caller that sends no opening value is judged as before
    // (r17233) WHERE WHAT IS ASKED IS WHAT STANDS THERE IS NOTHING TO REFUSE, for all five questions: a Save pressed twice, one pressed again after a
    // lost answer, the same change made on both pages. Such a save is answered yes, and where it changes nothing nothing is written (below)
    const idsOf = (x) => (Array.isArray(x) ? x.map(String) : []).join('\n');
    const crossNow = a.crossProvider === 'allow' ? 'allow' : 'never', billedNow = a.billedLastResort === 'never' ? 'never' : 'allow', boundNow = a.boundMove === 'allow' ? 'allow' : 'ask';
    if (crossProvider !== undefined && crossProviderOpened !== undefined && crossProvider !== crossNow && crossNow !== (crossProviderOpened === 'allow' ? 'allow' : 'never')) {
      const e = new Error(`«When every member is out» was changed on another page (it is now ${a.crossProvider === 'allow' ? '«Move without asking»' : '«Ask me first»'}) — nothing was saved; the dialog shows it as it is now`); e.code = 'pool_changed_elsewhere'; throw e;
    }
    // B-87fd (1), the owner's setting: a stale dialog's choice is refused by name the same way (its value at the dialog's opening, not the record's now)
    if (billedLastResort !== undefined && billedLastResortOpened !== undefined && billedLastResort !== billedNow && billedNow !== (billedLastResortOpened === 'never' ? 'never' : 'allow')) {
      const e = new Error(`«When no account with quota left can take the work» was changed on another page (it is now ${a.billedLastResort === 'never' ? '«Wait for a reset»' : '«Go on, billed»'}) — nothing was saved; the dialog shows it as it is now`); e.code = 'pool_changed_elsewhere'; e.field = 'billedLastResort'; throw e;
    }
    // B-4373 step 2 (主开发 r13915): the member-bound pool's «When a conversation reaches its limit», refused by name the same way
    if (boundMove !== undefined && boundMoveOpened !== undefined && boundMove !== boundNow && boundNow !== (boundMoveOpened === 'allow' ? 'allow' : 'ask')) {
      const e = new Error(`«When a conversation reaches its limit» was changed on another page (it is now ${a.boundMove === 'allow' ? '«Move without asking»' : '«Ask me first»'}) — nothing was saved; the dialog shows it as it is now`); e.code = 'pool_changed_elsewhere'; e.field = 'boundMove'; throw e;
    }
    if (fallbackProviders !== undefined && fallbackProvidersOpened !== undefined && idsOf(fallbackProviders) !== idsOf(a.fallbackProviders) && idsOf(a.fallbackProviders) !== idsOf(fallbackProvidersOpened)) {
      const e = new Error('the pool\'s fallback providers were changed on another page — nothing was saved; the dialog shows them as they are now'); e.code = 'pool_changed_elsewhere'; throw e;
    }
    // B-6f71: WHO IS IN THE POOL AND IN WHICH ORDER IT USES THEM (who pays), the fifth question, ONE for both. `membersOpened` = {all, ids} as the
    // dialog read them; a pool of all accounts is told by every id it showed: one added since was never seen, so no list picked without it is taken
    const setOf = (x) => idsOf(Array.isArray(x) ? x.map(String).sort() : []), listed = !!own;
    const kept = Array.isArray(members) ? members.filter((m) => !isPv(m)).slice(0, 40) : null, asStands = kept ? listed && setOf(kept) === setOf(own) : !listed;   // the list as this save would keep it (null = all)
    const membersMoved = (read) => !read || !!read.all === listed || (setOf(read.ids) !== setOf(listed ? own : this.poolMembership(id)) && (listed || !!kept));
    if ((members !== undefined && membersOpened !== undefined && !asStands && membersMoved(membersOpened)) || (priority !== undefined && priorityOpened !== undefined && idsOf(priority) !== idsOf(a.priority) && idsOf(a.priority) !== idsOf(priorityOpened))) {
      const e = new Error('the pool\'s members or their order were changed on another page — nothing was saved; the dialog shows them as they are now'); e.code = 'pool_changed_elsewhere'; e.field = 'members'; throw e;
    }
    if (fallbackProviders !== undefined && typeof this._providerStoreClean === 'function' && this._providerStoreClean() === false) {
      if (idsOf(fallbackProviders) !== idsOf(a.fallbackProviders)) {
        // (r3908 (2)) the words by the SAME fact the page's note reads: lifted EMPTY over torn bytes names the copy and the way out
        const lock = this._providersLockOf();
        if (lock.providersDamaged) { const e = new Error(`the list of model providers was damaged, so it started empty — VibeSpace kept the damaged bytes as ${lock.providersDamaged.copy}. Add the providers again; the pool's fallback providers stay as they are until VibeSpace restarts with the list it reads now`); e.code = 'providers_damaged'; throw e; }
        const e = new Error(`${lock.providersUnread || 'VibeSpace cannot read its list of model providers right now'} — the pool's fallback providers are not changed until it reads again`); e.code = 'providers_unread'; throw e;
      }
    }
    const fallbackList = fallbackProviders !== undefined ? this._fallbackListOf(a, fallbackProviders) : undefined;
    // A REFUSED WRITE CHANGES NOTHING (B-d578 F2, round wokm0ktwv): the record as it was is kept and put back whole when any check below
    // refuses — a write refused for its priority used to leave the list and the older fields on the live record for the next save
    const was = JSON.parse(JSON.stringify(a));
    try {
    // (q-053 P0b) the owner's per-pool rule for a move to ANOTHER provider: 'never' (the default — a card asks first) or
    // 'allow' (a cold switch + one line in the conversation); anything else is refused by name
    if (crossProvider !== undefined) {
      if (!CROSS_PROVIDER_VALUES.includes(crossProvider)) throw new Error("crossProvider must be 'never' or 'allow'");
      a.crossProvider = crossProvider;
    }
    // B-87fd (1), THE OWNER's SETTING: what the person chose is stored as chosen; anything else is refused by name (a record without it reads 'allow')
    if (billedLastResort !== undefined) {
      if (!BILLED_LAST_RESORT_VALUES.includes(billedLastResort)) throw new Error("billedLastResort must be 'allow' or 'never'");
      a.billedLastResort = billedLastResort;
    }
    // B-4373 step 2 (主开发 r13915): a MEMBER-BOUND pool's boundMove — 'ask' (a card each time) or 'allow' (the pool moves the conversation
    // by itself); a link pool has no such move, so it is refused by name there; anything else is refused by name
    if (boundMove !== undefined) {
      if (!this.memberBoundPool(a)) throw Object.assign(new Error(`pool "${a.name}" moves no conversation between its own accounts — «When a conversation reaches its limit» is a setting of a pool that starts each conversation on one of its accounts`), { code: 'member_bound_only' });
      if (!BOUND_MOVE_VALUES.includes(boundMove)) throw new Error("boundMove must be 'ask' or 'allow'");
      a.boundMove = boundMove;
    }
    // (B-d578) the pool's FALLBACK PROVIDERS — used only when every member is out (poolFallbacksOf); absent = none
    if (fallbackList !== undefined) { if (fallbackList) a.fallbackProviders = fallbackList; else delete a.fallbackProviders; }
    if (members !== undefined) a.members = kept;
    if (auto === false && !AccountManager._autoOffSaid) { AccountManager._autoOffSaid = true; console.log('[pool] auto:false ignored — a pool is placed automatically or by its manual priority (the whole-pool manual switch is retired, 2026-09-28)'); }
    a.auto = true;
    if (hot !== undefined) a.hot = !!hot;
    if (priority !== undefined) {
      if (priority !== null && !Array.isArray(priority)) throw new Error('priority must be a list of member ids');
      const membership = this.poolMembership(id);
      const seen = new Set(), list = [];
      for (const pid of priority || []) {
        if (typeof pid !== 'string' || !membership.includes(pid)) throw new Error('not a member of this pool: ' + String(pid));
        if (!seen.has(pid)) { seen.add(pid); list.push(pid); }
      }
      if (list.length > 40) throw new Error('a priority lists at most 40 members');
      a.priority = list;
    }
    // a narrowed membership prunes the order (a removed member has no place in it)
    if (Array.isArray(a.priority) && a.priority.length) { const m = this.poolMembership(id); a.priority = a.priority.filter((x) => m.includes(x)); }
    // WHO CHOSE THE MEMBERS, WHO THEIR ORDER, AND WHEN (row B-6631; src/set-by.js): a list that says the same as before keeps its author, and an order that only lost whoever was taken out keeps the one who made it
    { const had = was.setBy && typeof was.setBy === 'object' ? was.setBy : {}, at = Date.now(), m0 = SET.setKey(was.members), m1 = SET.setKey(a.members), p0 = SET.keyOf(was.priority || []), p1 = SET.keyOf(a.priority || []);
      const order = p0 === p1 ? had.priority : priority === undefined ? SET.carried(had.priority, p0, p1) : SET.mark(p1, by, at);
      if (m0 !== m1 || p0 !== p1) a.setBy = { members: m0 === m1 ? had.members : SET.mark(m1, by, at), ...(order ? { priority: order } : {}) }; if (a.setBy && !a.setBy.members) delete a.setBy.members; }
    } catch (e) { for (const k of Object.keys(a)) delete a[k]; Object.assign(a, was); throw e; }
    const changed = JSON.stringify(a) !== JSON.stringify(was);   // (r17233) nothing changed: nothing is written, nobody is told
    if (changed) this._save();
    if (this.memberBoundPool(a)) { if (changed) this._notify(); return this.get(id); }   // B-4373 unit A: a member-bound pool is never re-pointed (it has no link)
    const cur = this.poolCurrent(id);
    // (a LAPSED member is no default either — verify r2 ①, the signed-out twin: every listed member lapsed ⇒ the default stays put)
    const list = this.poolMembers(id).filter((m) => this.serveStateOf(m.id)?.state !== 'lapsed');
    if (list.length && !list.some((m) => m.id === cur)) {
      let pick = null;
      try { const c = chooseMember ? chooseMember(cur, list) : null; if (list.some((m) => m.id === c)) pick = c; } catch { }
      this.setPoolTarget(id, pick || list[0].id, { why: own && !own.length ? 'first-member' : 'removed-from-pool' });
    }
    if (changed) this._notify();
    return this.get(id);
  }

  /** THE ONE-SHOT RENAME (migration `2026-11-default-key-names`, B-ba7d — the owner's decision 2026-11-18): a key added without a name
   *  was named «API key …<its tail>», and that name travels in every list, push, payload, notice, refusal and usage row — it becomes
   *  «API key». Idempotent (a renamed record no longer matches). → [{ id }] */
  renameDefaultKeyNames() {
    const out = [];
    for (const a of this._state.accounts) if (a && a.tail && a.name === 'API key …' + a.tail) { a.name = 'API key'; out.push({ id: a.id }); }
    if (out.length) { this._save({ now: true, why: 'the migration of the default key names' }); this._notify(); }   // r3782: a boot migration's reshape lands before its ledger row
    return out;
  }

  /** THE ONE-SHOT RESHAPE of the retired whole-pool manual switch (migration
   *  `2026-09-pool-manual-priority`, 2026-09-28): a pool with `auto:false` was
   *  pinned by hand to its current target — that intent becomes the TOP of a
   *  manual priority (`[current, …the other members in list order]`) and the pool
   *  becomes auto. Nothing moves by itself: #1 is the member it already sits on.
   *  A pool already auto (with or without a priority) is untouched. Idempotent
   *  by construction (a reshaped pool is auto). → [{id, name, priority}] */
  migrateManualPools() {
    const out = [];
    for (const a of this._state.accounts) {
      // MANUAL = what the retired switch READ as manual: `auto` anything but true (the list and the
      // engine's tick both asked `!!a.auto`, so a record with no `auto` field was a manual pool too —
      // verify r1: `auto !== false` skipped it and its hand-picked target became an automatic pool's)
      if (this._acctType(a) !== 'pooled' || a.auto === true) continue;
      const cur = this.poolCurrent(a.id);
      const membership = this.poolMembership(a.id);
      const order = (cur && membership.includes(cur) ? [cur] : []).concat(membership.filter((m) => m !== cur)).slice(0, 40);
      a.priority = order;
      a.auto = true;
      out.push({ id: a.id, name: a.name, priority: order.slice() });
    }
    if (out.length) { this._save({ now: true, why: 'the migration of the manual pools' }); this._notify(); }   // r3782: a boot migration's reshape lands before its ledger row
    return out;
  }

  // ── A START ASKS WHO PAYS BESIDE THE LOOP (row B-04b2, 主开发 r18183 / r18354, lane hub-loop-stalls) ──
  // `resolveForSpawn` reads the pool's link, every member's sign-in and reading, and writes the conversation's link: up to 78 calls one after another, on the hub's
  // own loop, and on a slow disk everybody's windows with them. `resolveForStart` is the same choice for a start that can wait:
  //   - ITS FILES ARE READ FIRST, off the loop, and for this press: never what the hub keeps of them. They are named from memory (`_startAsks`), and again on what was read,
  //     until nothing new is named: whose readings count is known once the sign-ins are. Then the choice runs on them in ONE step, as it always was. A question nobody named
  //     is asked of the disk in that step, as ever.
  //   - THE LINK IS WRITTEN BEHIND THE CHOICE by the one road of a move (moveLink), and the start waits for its landing: choice, link, record, program, as ever. A pool's
  //     default that no conversation can start on is set first, and then the choice is made anew on what the disk says by then.
  //   - BEHIND EACH WAIT (the link, an account's own home) IT IS ASKED ONCE MORE, from memory (`_startsStill`): the account is gone or on its way out, held, signed out or out of the
  //     pool ⇒ the choice is made again, once. A person's hand on a pool meanwhile (every conversation to one account, its members, its settings), or a member whose subscription is
  //     found lapsed meanwhile (`startsAskAgain`), meets a conversation that is still on its way as it meets one that runs: the choice is made again, as often as that happens.
  //   - A SIGN-IN THAT THE DISK DID NOT SAY IN TIME FOR ITS LINK is no signed-out account: it is asked again while there is time. A start reads it in its own lane, never
  //     through the file door, which refuses a path that hung once (_signedInFor); where it joined a move of the pool's, whose read goes there, the door's word is slowness too.
  //     One that the disk refuses in its own word (`signInUnread`) is none either: the choice is made again on what the disk says by then, once, and the second time the start is
  //     refused in that word.
  //   - NOT WITHIN START_WAIT_MS: refused by name (`accounts-wait`), nothing started and no link of it left: one that lands later is taken away again. (A pool's default that was
  //     being set stays set: it was right for whoever comes next.)
  /** → what resolveForSpawn answers; throws what it throws, or `accounts-wait` */
  async resolveForStart(requested, backend = 'claude', opts = {}) {
    const by = AGE.stamp(), most = this.startWaitMs, left = () => Math.max(1, most - AGE.ageOf(by));
    const tooLong = () => Object.assign(new Error('the disk did not say in time which account it runs on'), { code: 'accounts-wait', boundMs: most });
    const inTime = async (p) => { let t = null; try { return await Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(tooLong()), left()); })]); } finally { clearTimeout(t); } };
    const slow = (e) => !!e && SLOW_WORDS.has(e.code), ends = (e) => !!e && !SIGN_IN_WORDS.has(e.code) && !e.signInUnread, pause = () => inTime(new Promise((r) => { setTimeout(r, 100).unref?.(); }));
    const names = (got) => RR.wouldAsk(() => this._startAsks(requested, backend, opts), got);
    let last = null, laid = null, first = null;   // `first`: what the pool's default said before this start set it (_hubChose)
    const takeBack = () => { if (laid) this.takeStartLink(laid.poolId, laid.sessKey); laid = null; };
    const says = (v) => (first && v && !v.hubChose && !v.pinnedMember && v.kind !== 'provider' ? { ...v, ...this._hubChose(first, v.poolTarget || v.onMember) } : v);
    try { for (let heals = 0, again = 0; ;) {
      const aside = { link: null, first: null, home: null, told: null }; let hand = 0;
      const step = () => { hand = this._startHand; try { return this.resolveForSpawn(requested, backend, { ...opts, aside }); } catch (e) { if (e !== DEFAULT_FIRST) throw e; return null; } };
      const r = names().length ? await this._startReads.ahead(step, { keys: names, anew: true, waitMs: left() }) : { ran: true, value: step() };
      if (!r.ran) throw tooLong();
      if (aside.first) {   // the pool's default first
        const d = aside.first; let err = null; first = first || aside.told;
        if (heals > 1) throw last || new Error('the pool’s default could not be set');
        await inTime(this.moveLink(d.poolId, null, d.to, { why: 'pool-target', start: true, failed: (e) => { err = e; }, landed: () => d.said() }));
        last = err; if (slow(err)) { await pause(); continue; }
        if (ends(err)) throw err;
        heals++; continue;
      }
      if (aside.home) await inTime(aside.home());   // (an account whose program keeps everything in a home of its own: made, or refreshed, before it starts there)
      const l = aside.link; let err = null, how = 'landed';
      if (!l) takeBack();
      else { laid = l; how = await inTime(this.moveLink(l.poolId, l.sessKey, l.member, { why: 'spawn', failed: (e) => { err = e; } })); }
      if (slow(err)) { last = err; await pause(); continue; }
      if (ends(err)) throw err;
      if (this._startHand !== hand) { last = err; continue; }
      if (how === 'landed' && (!(l || aside.home) || this._startsStill(l || whoStarts(r.value)))) return says(r.value);
      if (again++) throw err || new Error('the account this conversation was to run on went away while it started');
      last = err;
    } } catch (e) { takeBack(); throw e; }
  }
  /** A QUESTION ABOUT THESE ACCOUNTS that a start asks before its choice (a restart nobody pressed: can the picked one start?): `fn(true)` runs in one step on what their
   *  files say now, read off the loop; not there in time ⇒ `fn(false)`: nothing is known of them */
  async besideTheLoop(ids, backend, fn) {
    const names = (got) => RR.wouldAsk(() => { for (const id of ids) this._startAsks(id, backend, {}); }, got);
    const r = names().length ? await this._startReads.ahead(() => fn(true), { keys: names, anew: true, waitMs: this.startWaitMs }) : { ran: true, value: fn(true) };
    return r.ran ? r.value : fn(false);
  }
  /** the store's own question, before a start goes on behind what it waited for: may that account still carry it (memory alone). `poolId` null: an account by itself */
  _startsStill({ poolId, member }) {
    const a = this.get(member); if (!a || a.reloginAsk || leavingHow(this, member) || this.held()) return false;   // (`leavingHow`: its removal is pressed, or its folder holds a sign-in not known to be its own: row B-574d)
    return !poolId || (!!this.get(poolId) && this.poolMembership(poolId).includes(member));
  }
  /** a pool was moved (a person's hand, or a member's subscription that lapsed): a start that is still on its way makes its choice again before it goes on */
  startsAskAgain() { this._startHand++; }
  /** a start that was refused behind its link: the link goes, off the loop, also one that is still on its way */
  takeStartLink(poolId, sessKey) { this.dropSessionPoolLink(poolId, sessKey, (f) => fs.promises.unlink(f).then(() => ({ removed: true }), (e) => ({ removed: false, why: e && e.code === 'ENOENT' ? 'absent' : (e && e.code) || 'error' }))); }
  /** the pool's default is set in this step, or, for a start that waits, before the choice is made anew (DEFAULT_FIRST ends its step) */
  _defaultFor(poolId, to, opts, said = () => { }) {
    if (opts.aside) { this._defaultLinkTo(poolId, to); opts.aside.first = { poolId, to, said }; throw DEFAULT_FIRST; }
    this.setPoolTarget(poolId, to); said();
  }
  /** what a pool's chooser will ask of the disk, as a function that asks it (src/server/usage-pool-engine.js) */
  setStartAsks(fn) { this._startAsksOf = typeof fn === 'function' ? fn : null; }
  /** WHAT THE CHOICE WILL ASK, asked for its names alone, from memory and then on what was read (RR.wouldAsk: nothing is done) */
  _startAsks(requested, backend, opts) {
    const of = (fn) => { try { return fn(); } catch { return null; } };
    const id = requested === 'subscription' ? null : requested || this._startsOn(backend, opts), a = id && !/^pv-/.test(String(id)) ? this.get(id) : null;
    if (!a) return;
    const be = this._acctBackend(a), signIn = (m) => { of(() => this._readAuthFor(be, m)); of(() => this.loginStateOf(m, Date.now(), { slot: true })); };
    if (this._acctType(a) !== 'pooled') return signIn(id);
    of(() => this.poolCurrent(id));
    for (const m of new Set([...(of(() => this.poolMembership(id)) || []), of(() => this.linkShown(id).id)])) if (m) signIn(m);
    if (!of(() => this.memberBoundPool(a))) signIn(id);   // through the link itself
    if (opts.sessionKey) of(() => this.poolCurrentFor(id, opts.sessionKey));
    if (this._startAsksOf) of(() => this._startAsksOf(id));
  }

  /** THE DEFAULT IS READ ONCE A START (row B-6631): `opts.dflt` = the one that start was judged by (src/ws-create.js), which its choice, up to 30 s later over a slow disk, goes by too: a star pressed in between sends nothing onto a key
   *  that nobody was asked about. A caller that names none is judged by what stands now */
  _startsOn(backend, opts) { return opts && opts.dflt !== undefined ? opts.dflt : this.defaultOf(backend); }

  resolveForSpawn(requested, backend = 'claude', opts = {}) {
    // A THIRD-PARTY PROVIDER (lane lg-providers, B-d578 U2): `pv-<id>` — asked for, or this harness's default — names a provider
    // RECORD, not an account: its own road (src/server/provider-spawn.js through setProviderSpawn), refused by name when unwired
    const pvWant = requested === 'subscription' ? null : (requested || this._startsOn(backend, opts) || null);
    if (pvWant && /^pv-[a-z0-9][a-z0-9-]{0,63}$/.test(String(pvWant)) && !builtInProviderOf(String(pvWant))) {
      if (!this._providerSpawn) throw Object.assign(new Error('third-party model providers are not available on this hub'), { code: 'provider-unwired' });
      return this._providerSpawn(String(pvWant), backend, opts);
    }
    // THE MONEY (主开发 r2947 / r3043): while the accounts are held NOTHING starts or resumes on another login by a guess — the default and
    // every named account are unknown: refused by name (never null = the machine's own login); a person's own «this machine's login» stays theirs
    if (requested !== 'subscription' && this.held()) throw this._heldRefusal('starting a conversation on an account');
    if (this._credsOf(backend)?.spawnForm === 'isolated-home') return this._resolveHomeSpawn(backend, requested, opts); // the descriptor's creds row picks the form (rv-harnesses H3)
    if (requested === 'subscription') return null; // the CLI's own global login
    const id = requested || this._startsOn('claude', opts);
    if (!id) return null;
    const a = this.get(id);
    if (!a) throw new Error('unknown account: ' + id);
    if (leavingHow(this, id)) throw leavingRefusal(leavingHow(this, id));
    if (this._credsOf(this._acctBackend(a)).spawnForm !== 'securestorage') throw new Error('not a Claude account: ' + a.name);
    if (this._acctType(a) === 'pooled') {
      if (this.nobodyIn(id)) throw emptyPool(a);   // (row B-6631) refused by its own words, before any road that would look for somebody else to pay
      // THE FALLBACK PROVIDER (row B-d578, the fallback member): the chooser placed this conversation on a third-party provider
      // the pool lists as its fallback (poolFallbacksOf) — its own road (the provider's key from the vault, its own empty home;
      // refused by name like any provider spawn), the pool's id kept: billed to the pool, attributed to the provider (ws-create
      // stamps poolTarget as the held member). Asked BEFORE the self-heal below: a fallback is used when every member is out,
      // signed out included — the heal would refuse that pool before the conversation's placement was read. The question asked here is
      // a PEEK (`fallbackOnly`: the chooser names a fallback the conversation was moved to, or nothing — no proving mark, no line, no
      // dropped carry: round wokm0ktwv's (3)); the conversation's ordinary ask stays below, after the heal, where it always was.
      if (opts.sessionKey && this._providerSpawn && this.poolFallbacksOf(id).length) {
        let fb = null; try { fb = opts.chooseMember?.(id, { fallbackOnly: true }) ?? null; } catch { fb = null; }
        if (fb && this.poolFallbacksOf(id).includes(fb)) return { ...this._providerSpawn(String(fb), backend, opts), id: a.id, name: a.name, pooled: true, poolTarget: String(fb), kind: 'provider' };
      }
      RR.forget(this._poolLinkDir(a)); // B-403e: the spawn's self-heal looks again before it re-points the pool default
      const told = {};
      let cur = this.poolCurrent(id, { told }); if (told.why === 'absent' && this.unplacedOf(id, null)) told.why = 'unplaced';   // read before the self-heal takes the mark off
      if (opts.aside) opts.aside.told = told;
      if (cur) RR.forget(this.subDir(cur));
      // SELF-HEAL (2.330.2, real outage: BOTH the pool's target and every
      // per-session link pointed at accounts whose refresh token had aged out
      // while idle, so EVERY resume failed with "pooled target is not logged
      // in" and the user had no way forward). Routing around a dead member is
      // the entire point of a pool — a dead target must re-point, not throw.
      // poolMembers() is already filtered to still-valid logins.
      const liveTarget = (x) => !!x && this._placeable('claude', x); // a member a NEW placement may land on (F5)
      let startOff = null; // (q-055 M2) a NEW conversation's first member while the pool's default stays UNPLACED
      let waitsRefused = null;   // r5584 (s3): the default's repair was refused by the pool's own setting (said below, at the start's own member)
      if (!cur || !this.readSubCreds(id).loggedIn || !liveTarget(cur)) {
        const alive = this.poolMembers(id).map((m) => m.id);
        if (!alive.length) {
          if (this.poolMembership(id).some((m) => leavingHow(this, m))) throw leavingRefusal('pool');
          // every member left holds only our long-lived-token file and the hub's CLI is a known UNMEASURED one:
          // the conversations already on them keep running; a new one waits for a measured CLI (or a sign-in)
          const held = this._poolLoginCandidates(id).filter((m) => this.readSubCreds(m.id).oatFile).length;
          // …or every such token is ANOTHER account's (the identity post-check, lane oat-identity-postcheck): said by name
          const foreignM = this._poolLoginCandidates(id).filter((m) => this.readSubCreds(m.id).oatFile && this.oatCheckOf(m.id)?.state === 'mismatch'), foreign = foreignM.map((m) => m.name || m.id);
          // B-8703 (r4586): each member's row named as its menu shows it — «Use on every machine (long-lived token, expired)…» once the token's lifetime ran out, else «(active)…»
          const rowOf = (m) => `«Use on every machine (long-lived token${m.oatEnc && (m.oatMintedAt || 0) + this.OAT_TTL_MS < Date.now() ? ', expired' : ''})…»`;
          const rows = foreignM.length === 1 ? `${rowOf(foreignM[0])} on its row` : foreignM.map((m) => `${m.name || m.id}: ${rowOf(m)}`).join('; ');
          if (held && foreign.length === held) throw Object.assign(new Error(`pool "${a.name}" can't start a conversation: the long-lived token${foreign.length === 1 ? '' : 's'} its member${foreign.length === 1 ? '' : 's'} ${foreign.join(', ')} ${foreign.length === 1 ? 'holds belongs' : 'hold belong'} to another account — conversations already running continue; re-mint or re-bind ${foreignM.length === 1 ? 'it' : 'each'} in Manage agents (${rows})`), { code: 'oat-identity-mismatch' });   // B-8703 (r4450 / r4586): the live labels, each row as its menu shows it
          if (held) throw Object.assign(new Error(cliCaps.cliHeldSpawnText({ pool: a.name, cli: this.oatFileCaps().cli, local: localFacetOf(this.oatFileCaps()).local })), { code: 'oat-cli-unmeasured' });
          throw new Error(`every member of pool "${a.name}" is signed out — re-login one in Manage Agents (the pool cannot route around a fully signed-out member set)`);
        }
        // Prefer a member whose LOGIN SESSION is not already dead (2026-09-07):
        // an 'expired' member still parses as loggedIn (the tokens are only
        // blanked at the CLI's next failed refresh), so without this the
        // self-heal happily re-points onto a login that fails the first turn.
        // A STABLE ordering, never a filter — every member being expired must
        // still start the session (and then say so) rather than throw here.
        alive.sort((x, y) => loginRank(this.loginStateOf(x, Date.now(), { slot: true })) - loginRank(this.loginStateOf(y, Date.now(), { slot: true })));
        // (lane pool-provider-latents, q-055 M2) a default a deletion left UNPLACED is set again only onto a member of ITS
        // provider: a conversation with no link of its own reads the default link, and another provider's member under it
        // would move that conversation silently. With none, a conversation that gets its own link (below) starts without
        // the default; one that would read the default is refused by name.
        const ud = this.unplacedOf(id, null);
        const udKey = ud ? this._providerKeyOf(ud.provider) : null;
        const healable = udKey ? alive.filter((x) => this._providerKeyOf(this.memberProviderOf(x)) === udKey) : alive;
        // r18363: a default that is only on its way out is its removal's to re-point (the engine's word, onto its own provider). A conversation with a link of its own takes a member for itself meanwhile
        const goesOut = !!cur && leavingHow(this, cur) === 'removed'; if (goesOut && !opts.sessionKey) throw leavingRefusal('pool');
        if (goesOut) { startOff = alive[0]; cur = null; } else if (!healable.length) {
          if (!opts.sessionKey) throw Object.assign(new Error(`pool "${a.name}" sat on "${ud.name || ud.member}" (${(ud.provider && ud.provider.label) || 'its provider'}), which was deleted, and no other member of that provider is left — its conversations wait in For you; add or sign in one`), { code: 'default_unplaced' });
          startOff = alive[0];
        } else {
          let pick = null;
          // (the chooser is TOLD which pool it decides for — the one this spawn resolved — and that this is the POOL's
          // default it is placing, not one conversation: a conversation's pin must never become the pool default, verify r2)
          let refused = null;   // r5525 (small): the pool waits by its own setting — never re-pointed onto a member that bills (r5239: that is a person's)
          try { const c = opts.chooseMember?.(id, { forDefault: true }); if (c && typeof c === 'object' && c.refuse) refused = c.refuse; else if (healable.includes(c)) pick = c; } catch { }
          // r5570 N5: a spawn that READS the default is refused by name; one that gets its OWN link (a person's pin rides it) leaves the
          // default as it is and is placed by its own chooser below — never refused by the default's repair
          if (refused && !opts.sessionKey) throw Object.assign(new Error(refused.message), { code: refused.code || 'pool_waits' });
          if (refused) waitsRefused = refused;
          pick = refused ? null : (pick || healable[0]);
          const was = cur;
          if (pick) this._defaultFor(id, pick, opts, () => {
            console.warn(`[pool] ${id}: its target ${was || '(none)'} is signed out — re-pointed to ${pick} so the session can start; re-login the dead account in Manage Agents`);
            try { global.__vsEvent?.('pool-target-signed-out', { detail: `${was || 'none'}→${pick}` }); } catch { }
          });
          if (pick) cur = pick;
        }
      }
      // A LAPSED SUBSCRIPTION (verify r2 ①, the dead-login twin): a member whose `serve` record says lapsed is never
      // the member a conversation STARTS on — the default is re-pointed off it like a signed-out target, and when no
      // listed, signed-in, active member is left the placement is REFUSED by name (`all_lapsed`), never a first turn
      // that fails with the vendor's 403.
      const lapsed = (x) => !!x && this.serveStateOf(x)?.state === 'lapsed';
      const servable = (x) => liveTarget(x) && !lapsed(x);
      const activeAlt = () => {
        const alive = this.poolMembers(id).map((m) => m.id).filter((x) => !lapsed(x));
        let c = null;
        try { c = opts.chooseMember?.(id, { forDefault: true }); } catch { }
        if (c && typeof c === 'object' && c.refuse) { if (!opts.sessionKey) throw Object.assign(new Error(c.refuse.message), { code: c.refuse.code || 'pool_waits' }); waitsRefused = c.refuse; return cur; }   // r5525 (small) / r5570 N5: as the self-heal above — a start with its own link keeps the default
        return alive.includes(c) ? c : (alive[0] || null);
      };
      if (lapsed(cur)) {
        const alt = activeAlt();
        if (!alt) throw Object.assign(new Error(`every member of pool "${a.name}" that is signed in has an inactive subscription — renew one and press Re-check on its row in Manage Agents, or add a member`), { code: 'all_lapsed' });
        const was = cur;
        if (alt !== was) this._defaultFor(id, alt, opts, () => { console.warn(`[pool] ${id}: its target ${was} has an inactive subscription — re-pointed to ${alt} so the session can start`); });
        cur = alt;
      }
      // No remoteCreds: shipping would copy the symlink's CONTENTS to a fixed
      // remote dir, freezing the pool at spawn time and (on a macOS host)
      // landing in a per-path keychain entry. Pools are local-only for now.
      // Per-session link (plan C): a session with an identity gets its own
      // symlink so concurrent conversations on different models can bill to
      // different members. The CHOICE is the caller's (chooseMember reads the
      // usage caches, which this store deliberately doesn't); default = the
      // pool's current target, i.e. exactly the legacy behaviour.
      if (opts.sessionKey) {
        let member = null;
        try { member = opts.chooseMember?.(id); } catch { } // the pool THIS spawn bills — the caller never re-derives it (verify r2)
        // B-87fd (1), THE OWNER's SETTING (r5472): the pool's chooser REFUSES the start (the pool waits by its own setting and no member that
        // bills nothing can take it) — refused by name, never the default that bills
        if (member && typeof member === 'object' && member.refuse) throw Object.assign(new Error(member.refuse.message), { code: member.refuse.code || 'pool_waits' });
        // The chooser ranks by QUOTA (it reads the usage caches); credentials
        // are this store's authority. A member that is signed out is not a
        // candidate no matter how much quota it shows — same outage, second
        // door (a per-session link pinned to a dead account).
        if (!servable(member)) {
          if (member) console.warn(`[pool] chooser picked ${lapsed(member) ? 'lapsed' : 'signed-out'} member ${member} — falling back to the live target`);
          member = null;
        }
        // r5584 (s3): the default's repair was REFUSED by the pool's own setting and left the default on a login that cannot start one (signed
        // out, or lapsed): a start whose own chooser gives back no member that can is refused by that name — never started on that login
        if (!member && waitsRefused && !servable(cur)) throw Object.assign(new Error(waitsRefused.message), { code: waitsRefused.code || 'pool_waits' });
        member = member || cur || startOff;
        // THE OWNER'S 全B (2026-09-28): a conversation never STARTS on a member the pool no longer lists — the
        // default can still name one (a removal the engine has not acted on yet, a boot before its first sweep):
        // then the pool's own choice for its default, else the first signed-in member it lists; with none at all
        // the placement is REFUSED with the removal's own sentence (nothing may bill the removed member).
        const listedNow = this.poolMembership(id);
        if (member && !listedNow.includes(member)) {
          const alive2all = this.poolMembers(id).map((m) => m.id);
          const alive2 = alive2all.filter((x) => !lapsed(x));
          let alt = null;
          try { const c = opts.chooseMember?.(id, { forDefault: true }); if (alive2.includes(c)) alt = c; } catch { }
          alt = alt || alive2[0] || null;
          if (!alt && alive2all.length) throw Object.assign(new Error(`"${this.get(member)?.name || member}" was removed from pool "${a.name}" and every member left that is signed in has an inactive subscription — renew one and press Re-check on its row in Manage Agents, or add a member`), { code: 'all_lapsed' });
          if (!alt) throw Object.assign(new Error(`"${this.get(member)?.name || member}" was removed from pool "${a.name}" and no other member can take over — sign a member of the pool in, or add one`), { code: 'removed_no_candidate' });
          member = alt;
        }
        if (opts.aside) { this._sessionLinkTo(id, member); opts.aside.link = { poolId: id, sessKey: opts.sessionKey, member }; }   // B-04b2: written behind this step, before the start goes on (resolveForStart)
        const link = opts.aside ? this.sessionPoolLinkPath(id, opts.sessionKey) : this.ensureSessionPoolLink(id, opts.sessionKey, member, { why: 'spawn' });
        // `linkPath` NAMES the credential symlink (2026-09-07 readings-by-slot):
        // it is the SLOT, and a consumer that needs it (the statusline's
        // per-write resolution) must not have to guess which localEnv key holds
        // it. poolTarget is only where the link points RIGHT NOW.
        return { id: a.id, name: a.name, kind: 'subscription', pooled: true, poolTarget: member, ...this._hubChose(told, member), sessionLink: true, linkPath: link, localEnv: { [this._credsOf('claude').spawnEnvVar]: link }, secret: null };
      }
      return { id: a.id, name: a.name, kind: 'subscription', pooled: true, poolTarget: cur, ...this._hubChose(told, cur), linkPath: this._acctDir('claude', id), localEnv: { [this._credsOf('claude').spawnEnvVar]: this._acctDir('claude', id) }, secret: null };
    }
    if (this._acctType(a) === 'subscription') {
      const info = this.readSubCreds(id);
      // Long-lived token (B-211a): rides the API-key secret channel for
      // remote spawns (both remote paths check .secret BEFORE the creds-dir
      // ship, so an oat account never tars its rotating login to a host).
      // Locally the dir login stays authoritative when present (hot-swap +
      // full capabilities); with NO local login the env token IS the spawn.
      const oatExpired = a.oatEnc && (a.oatMintedAt || 0) + this.OAT_TTL_MS < Date.now();
      const oat = oatExpired || !holdsToken(this, a) ? null : this.getOat(id);
      const oatSecret = oat ? { var: 'CLAUDE_CODE_OAUTH_TOKEN', value: oat } : null;
      // THE MATERIALIZED TOKEN (lane pool-oat-materialize): OUR file in the dir,
      // holding this row's token, on a measured CLI IS the spawn — the CLI reads
      // it like a login and NO CLAUDE_CODE_OAUTH_TOKEN rides the env (the env
      // road defaults the model to sonnet: oat-in-file.json's oat-env). Remote
      // spawns keep the secret channel (no creds dir is ever shipped for it).
      if (oat && info.oatFile && info.accessToken === oat && this.oatFileCaps().ok) {
        return { id: a.id, name: a.name, kind: 'subscription', oatOnly: true, oatFile: true, oatGen: a.oatMintedAt || null, localEnv: { [this._credsOf('claude').spawnEnvVar]: this._acctDir('claude', id) }, secret: oatSecret };
      }
      // our token file is not a LOGIN: without the above it spawns on the env
      // road, or (its token ended) is refused by name like a missing login
      const loginInDir = !!info.loggedIn && !info.oatFile;
      // …and so does a DEAD dir login (2026-10-13): an 'expired' login still
      // parses loggedIn, and spawning on it fails the first refresh while the
      // row's chip says the token keeps it running — the token IS the spawn.
      const dirDead = !!oat && loginInDir && !loginUsable(this.loginStateOf(id, Date.now(), { slot: true }));
      if ((!loginInDir || dirDead) && oat) {
        return { id: a.id, name: a.name, kind: 'subscription', oatOnly: true, oatGen: a.oatMintedAt || null, localEnv: { CLAUDE_CODE_OAUTH_TOKEN: oat }, secret: oatSecret };
      }
      // Expired oat: fail the CREATE with the real reason instead of letting
      // the CLI 401 opaquely mid-session (a long-lived 401 has no self-heal).
      // loggedIn + expired-oat just drops the secret — the dir login works
      // locally and the remote paths give their normal actionable errors.
      if (!loginInDir && a.oatEnc && oatExpired) throw new Error(`the long-lived token for ${a.name} has expired — re-mint it in Manage agents with «Use on every machine (long-lived token, expired)…» on its row`);
      if (!loginInDir) throw new Error('subscription not logged in: ' + a.name);
      return {
        id: a.id, name: a.name, kind: 'subscription', oatExpired: oatExpired || undefined, ...(oatSecret ? { oatGen: a.oatMintedAt || null } : {}),
        localEnv: { [this._credsOf('claude').spawnEnvVar]: this._acctDir('claude', id) }, secret: oatSecret,
        // REMOTE: ship the creds dir to the host so the remote CLI reads THIS
        // account's login (securestorage relocated; config stays ~/.claude).
        // probe: newest-wins keeps a POISONED remote file forever (e.g. a
        // Console /login inside a remote session wipes .credentials.json to {}
        // with a fresh mtime) — a remote primary file MISSING the marker is
        // deleted before extract so the valid local copy always restores it.
        remoteCreds: this._remoteCreds('claude', id, a), // shippable:false on a Keychain-primary Mac dir (must never be copied)
      };
    }
    let key = null, keyNo = null;
    try { key = this._dec(a.keyEnc); } catch (e) { if (isKeyRefusal(e)) keyNo = e; }
    if (!key) throw keyNo ? Object.assign(new Error(`account key unavailable (${publicNameOf(a)}) — ${keyNo.message}`), { code: keyNo.code }) : new Error('account key unavailable (decryption failed): ' + publicNameOf(a)); // O1: the key file's refusal, said; the account by its public name (B-ee0a smalls)
    return { id: a.id, name: a.name, tail: a.tail, kind: 'api', localEnv: { ANTHROPIC_API_KEY: key }, secret: { var: 'ANTHROPIC_API_KEY', value: key } };
  }

  /** B-b189 (主开发 r16772 (C3)): the pool's default did not say who pays (`told`: its link did not read, names no account of the hub, or is not
   *  there with no mark of a removal) ⇒ who does is this start's OWN choice, and the window that starts names that member. The default said
   *  it ⇒ nothing to say */
  _hubChose(told, m) { return m && ['unread', 'nobody', 'absent'].includes(told.why) ? { hubChose: { id: m, name: this.get(m)?.name || m } } : {}; }

  // ISOLATED-HOME spawn (creds.spawnForm 'isolated-home' — codex): undefined/null → the harness's own global
  // login (default) or its shared home when none; an account id → that account's own dir as spawnEnvVar.
  _resolveHomeSpawn(backend, requested, opts = {}) {
    if (requested === 'subscription') return null; // codex's own global login
    const id = requested || this._startsOn(backend, opts);
    if (!id) return null;
    const a = this.get(id);
    if (!a) throw new Error('unknown account: ' + id);
    if (leavingHow(this, id)) throw leavingRefusal(leavingHow(this, id));
    // a localOnly row (antigravity — the login is a secret file we never read, so never ship) runs on THIS machine
    if (opts.remote && this._credsOf(backend).localOnly) throw new Error(`${harnessOf(backend).label} accounts run on this machine only — "${a.name}" cannot start on another machine; pick that machine's own login`);
    // codex POOL (P2, cold-switch v1): CODEX_HOME = the pool's symlink among
    // the member CODEX_HOME dirs — a spawn resolves through it to whichever
    // member the engine currently targets; switches restart the session
    // (kill+resume, the existing cold machinery). Self-heal a dangling link
    // to the first healthy member, exactly like the claude resolve branch.
    if (this._acctType(a) === 'pooled') {
      if (this._acctBackend(a) !== backend) throw new Error('not a ' + harnessOf(backend).label + ' account: ' + a.name);
      if (this.nobodyIn(id)) throw emptyPool(a);   // (row B-6631)
      if (this.memberBoundPool(a)) return this._resolveMemberBoundSpawn(a, backend, opts);   // B-4373 unit A: the member, never a link
      RR.forget(this._poolLinkDir(a)); // B-403e: the self-heal looks again before it re-points the pool default
      const told = {};
      let cur = this.poolCurrent(id, { told }); if (told.why === 'absent' && this.unplacedOf(id, null)) told.why = 'unplaced';   // read before the self-heal takes the mark off
      if (opts.aside) opts.aside.told = told;
      if (cur) RR.forget(this._acctDir(backend, cur));
      if (!cur || !this._readAuthFor(backend, cur).loggedIn) {
        const first = this.poolMembers(id)[0];
        if (!first) throw new Error(`pool "${a.name}" has no logged-in ${this._credsOf(backend).loginLabel} member`);
        this._defaultFor(id, first.id, opts);
        cur = first.id;
      }
      // THE CONVERSATION'S PIN (2026-09-28): a codex process HOLDS the member its CODEX_HOME names
      // for its whole life, so a pinned conversation spawns straight onto the pinned member's own
      // home (the pool's symlink would give it the pool's current member) — only when the pin is
      // a logged-in member of this pool; else the pool's member, as before (the pin kept)
      let pinned = null;
      try { const m = opts.pinned && opts.chooseMember ? opts.chooseMember(id) : null; if (m && m !== cur && this.poolMembers(id).some((x) => x.id === m) && this._readAuthFor(backend, m).loggedIn) pinned = m; } catch { pinned = null; }
      if (pinned) return { id: a.id, name: a.name, kind: backend + '-pooled', pinnedMember: pinned, localEnv: this._homeSpawnEnv(backend, this._acctDir(backend, pinned), opts.aside), secret: null, remoteCreds: null };
      if (leavingHow(this, cur)) throw leavingRefusal('pool');   // r18363: this one reads the pool's own link, and the removal re-points it
      return { id: a.id, name: a.name, kind: backend + '-pooled', onMember: cur, ...this._hubChose(told, cur), localEnv: this._homeSpawnEnv(backend, this._acctDir(backend, id), opts.aside), secret: null, remoteCreds: null };
    }
    if (this._acctBackend(a) !== backend) throw new Error('not a ' + harnessOf(backend).label + ' account: ' + a.name);
    const info = this._readAuthFor(backend, id);
    if (!info.loggedIn) throw new Error(backend + ' account not logged in: ' + a.name);
    return {
      id: a.id, name: a.name, kind: backend + '-subscription',
      localEnv: this._homeSpawnEnv(backend, this._acctDir(backend, id), opts.aside), secret: null,
      // REMOTE: ship auth.json to the host's CODEX_HOME copy; sessions/config
      // symlink the host's own ~/.codex (targets ensured first) so threads +
      // settings stay shared on the host, auth isolated per account. A localOnly
      // row (antigravity: a login we never read) ships nothing — refused above.
      remoteCreds: this._credsOf(backend).localOnly ? null : this._remoteCreds(backend, id, a),
    };
  }

  /** B-4373 unit A (the memo's units 1 and 2) — A NEW CONVERSATION ON A MEMBER-BOUND POOL starts on ONE real account: the engine's pick
   *  (opts.chooseMember → { boundPick } — decideBoundStart over the signed-in members and the readings already held; a refusal by name
   *  passes through). The answer IS that member as the account (its own folder; the spawn's account is a real account, never the pool's
   *  id) with the pool as a MARK (`pool`: {id, name, pick}). A RESUME never picks: it lands on the account that holds the conversation,
   *  before it reaches here (the create's account-bound seam) — one that still names the pool is refused by name. Nobody signed in, or
   *  no engine wired: refused by name before anything spawns. */
  _resolveMemberBoundSpawn(a, backend, opts = {}) {
    const label = harnessOf(backend).label;
    if (opts.resume) throw Object.assign(new Error(`a conversation of pool "${a.name}" is resumed on the ${label} account that holds it — never on the pool`), { code: 'pool_resume_member' });
    const c = typeof opts.chooseMember === 'function' ? opts.chooseMember(a.id) : null;
    if (c && typeof c === 'object' && c.refuse) throw Object.assign(new Error(c.refuse.message), { code: c.refuse.code || 'pool_no_member' });
    const pick = c && typeof c === 'object' && c.boundPick ? c.boundPick : null;
    const m = pick && typeof pick.member === 'string' && (this.poolMembers(a.id) || []).some((x) => x.id === pick.member) ? this.get(pick.member) : null;
    if (!m) throw Object.assign(new Error(`pool "${a.name}" has no signed-in ${label} account to start a conversation on`), { code: 'pool_no_member' });
    return { id: m.id, name: m.name, kind: backend + '-subscription', pool: { id: a.id, name: a.name, pick }, localEnv: this._homeSpawnEnv(backend, this._acctDir(backend, m.id), opts.aside), secret: null, remoteCreds: null };
  }

  // ── Add a CONSOLE account (its minted API key) WITHOUT nuking the global
  // subscription. A console /login mints primaryApiKey into ~/.claude.json AND
  // wipes .credentials.json (destructive). We protect the global creds by
  // pointing CLAUDE_SECURESTORAGE_CONFIG_DIR at a throwaway dir — the wipe lands
  // THERE, ~/.claude/.credentials.json is untouched (its token reads from
  // securestorage). The minted key still lands in the shared ~/.claude.json, so
  // capture reads it via importFromCli. Config dir stays ~/.claude → no
  // first-run onboarding. Throwaway dir discarded after.
  beginConsoleLogin() {
    const id = 'con-' + crypto.randomBytes(6).toString('hex');
    const dir = path.join(this._subsDir, id);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    this._seedConfigDir(dir);
    return { id, dir };
  }
  *capturingConsoleLogin(id, { name } = {}) {
    if (!/^con-[a-f0-9]+$/.test(id)) throw new Error('bad login id');
    const dir = path.join(this._subsDir, id);
    // With CLAUDE_CONFIG_DIR=dir the console login minted primaryApiKey into
    // dir/.claude.json (isolated — ~/.claude.json untouched). Read it there.
    let pk = null, org = null;
    try {
      const cfg = JSON.parse(fs.readFileSync(path.join(dir, '.claude.json'), 'utf-8'));
      pk = cfg?.primaryApiKey; org = cfg?.oauthAccount?.organizationName || null;
    } catch { }
    if (typeof pk !== 'string' || !/^sk-ant-/.test(pk)) return { captured: false };
    const account = yield* this.adding({ name: name || (org ? org + ' (Console)' : 'Console API'), key: pk, source: 'console-login' });
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
    return { captured: true, account };
  }

  // A subscription account's read-only access token for the usage poll (null if
  // expired/absent — we NEVER refresh; a running session or a next-use refreshes
  // it). Used by server.js to poll per-account /api/oauth/usage.
  usageToken(id) {
    const a = this.get(id);
    // Anthropic-only poll — codex usage is OpenAI-side, not surfaced here.
    if (!a || !capsOf(this._acctBackend(a)).oauthUsage || this._acctType(a) !== 'subscription') return null;
    // never our materialized long-lived token (pool-oat-materialize verify r1 F10): it is inference-only and
    // was never measured as a direct bearer — an oat-only row refuses the ⟳ / identity reads as before
    // …nor ANY long-lived token (acceptance r3 F4, login-expiry usageBearerOk): one planted without our mark is the same credential
    // — known by its SHAPE, an access token with no refresh token beside it, never by its prefix (acceptance r4)
    const info = this.readSubCreds(id);
    return info.oatFile || !usageBearerOk({ accessToken: info.accessToken, refreshToken: info.refreshable }) ? null : info.accessToken;
  }
  /** Why the folder's own token is no usage Bearer, by name — 'long-lived' (a long-lived token, ours or not) — or null */
  usageTokenRefusal(id) {
    const a = this.get(id);
    if (!a || this._acctType(a) !== 'subscription') return null;
    const info = this.readSubCreds(id);
    return info.oatFile || (typeof info.accessToken === 'string' && info.accessToken && !usageBearerOk({ accessToken: info.accessToken, refreshToken: info.refreshable })) ? 'long-lived' : null;
  }

  // ── Read-only probes of the CLI's own login state (NEVER written) ──

  // Subscription = global OAuth login present in ~/.claude/.credentials.json.
  subscriptionStatus() { return signInOf(homeJson); }

  // The CLI's console login mints primaryApiKey in ~/.claude.json — importable.
  cliPrimaryKey() { return this._cliKeyShown(keyOf(homeJson)); }
  _cliKeyShown(k) {
    if (k) this._noteCliTail(k.tail);   // B-ee0a: a different CLI key than last seen moves the tails generation (and pushes the list); a file that says nothing moves nothing
    // NO tail beside the list (B-ba7d): `imported` says what the page compared it for; the person's read is keyTails().cliKey
    return k && k.tail ? { present: true, org: k.org, imported: this._state.accounts.some((a) => a.tail === k.tail) } : { present: false };
  }

  /** THE SAME TWO ANSWERS, READ BESIDE THE LOOP (row B-e5ba, 主开发 r18781). GET /api/accounts and GET /api/usage, both of a page's first calls, read these files on the
   *  hub's thread at every ask, and the second grows with its history. The list's keeper reads them now: their stamps at each ask, their text once a change; what stays is
   *  whether somebody is signed in, who, and the key's tail. A home that does not answer holds an answer `mostMs` at the most, which then says what was known last (never
   *  read yet: signed out, as for a file that cannot be read) */
  async machineLoginNow({ mostMs = 1000 } = {}) {
    const d = await this._homeSeen(homeFiles(), (rd) => ({ signIn: signInOf((p) => rd.json(p)), cliKey: keyOf((p) => rd.json(p)) }), mostMs), had = this._machineLogin;
    this._machineLogin = this._homeKnown(d, d.state === 'read' && d.auth && d.auth.signIn ? { signIn: d.auth.signIn, cliKey: d.auth.cliKey || (had && had.cliKey) } : null, had);   // (a torn file is no sight of a key)
    return { subscription: this.machineLogin({ orNobody: true }), cliKey: this._cliKeyShown(this._machineLogin && this._machineLogin.cliKey) };
  }
  /** …the sign-in as that last said it, in one step; nobody asked yet: read on the thread, once, at a start, and kept: a first look beside the loop that is late takes nothing from it */
  machineLogin({ orNobody = false } = {}) {
    if (this._machineLogin === undefined && !orNobody) this._machineLogin = { signIn: this.subscriptionStatus() };
    return this._machineLogin ? { ...this._machineLogin.signIn } : { loggedIn: false, email: null, org: null };
  }
  /** …one look at files of the person's home, all in one folder's keeping, `mostMs` at the most → what its keeper then knows of them */
  async _homeSeen(files, parse, mostMs) {
    const at = path.dirname(files[0]); let t = null;
    const read = this._display.refresh(at, files, parse, { after: this._display.clock(), keep: () => null, urgent: true });
    await Promise.race([read.catch(() => { }), new Promise((r) => { t = setTimeout(r, mostMs); })]); clearTimeout(t);
    return this._display.get(at);
  }
  /** …and what is known after it: what the files said; null (nobody) where the disk refused by its own word, as a read on the thread answers it, or where nothing was ever known; else what was
   *  known last. A home that did not answer in time, a path the file door does not ask again for now, a door without a worker: none of them is a word about a sign-in */
  _homeKnown(d, said, had) { return said || (PICTURE.diskSays(d.reason) ? null : had || null); }

  /** WHICH ACCOUNTS CAN START HERE, as the list says it beside its rows (row B-e5ba): the same verdict a start asks for, over what the hub keeps of the links and the sign-in
   *  folders, however old, for the row beside it says its age. What is not known has no verdict. No file is asked: each ask read every account's sign-in on the thread */
  verdictsHere() {
    const out = {};
    for (const { id } of this._state.accounts) {
      try { const look = PICTURE.known(() => this.evaluateOnHost(this.get(id), null, {}), { mostMs: Infinity }); if (!look.missing.length) out[id] = look.value; } catch { }
    }
    return out;
  }

  *importingFromCli() {
    try {
      const cfg = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude.json'), 'utf-8'));
      const pk = cfg?.primaryApiKey;
      if (typeof pk !== 'string' || !/^sk-ant-/.test(pk)) throw new Error('no primaryApiKey in ~/.claude.json — log in to a Console account first');
      const org = cfg?.oauthAccount?.organizationName;
      return yield* this.adding({ name: org ? org + ' (API)' : 'Console API', key: pk, source: 'cli-import' });
    } catch (e) { throw e && e.code ? e : new Error(e.message); }   // (a refusal by name keeps its name)
  }

  // THE ACTS AT ONCE, each by its old name, with the thread waited for (`_atOnce`): a suite's. The hub has `accounts.landed(accounts.adding(…))`
  createSubscription(o) { return this._atOnce(this.creating(o)); }
  createCodexSubscription(o) { return this._atOnce(this.creatingCodex(o)); }
  createHomeSubscription(backend, o) { return this._atOnce(this.creatingHome(backend, o)); }
  pendingSignin(o) { return this._atOnce(this.signingIn(o)); }
  reloginBegin(id) { return this._atOnce(this.beginningRelogin(id)); }
  reloginResolve(id) { return this._atOnce(this.resolvingRelogin(id)); }
  reloginAnswer(id, answer, o) { return this._atOnce(this.answeringRelogin(id, answer, o)); }
  reloginTakeBack(id, o) { return this._atOnce(this.takingBackRelogin(id, o)); }
  importBundle(bundle) { return this._atOnce(this.importing(bundle)); }
  mergeSubscription(fromId, intoId, o) { return this._atOnce(this.merging(fromId, intoId, o)); }
  add(o) { return this._atOnce(this.adding(o)); }
  remove(id, opts) { return this._atOnce(this.removing(id, opts)); }
  setOat(id, token) { return this._atOnce(this.settingOat(id, token)); }
  clearOat(id) { return this._atOnce(this.clearingOat(id)); }
  moveOat(fromId, toId) { return this._atOnce(this.movingOat(fromId, toId)); }
  captureConsoleLogin(id, o) { return this._atOnce(this.capturingConsoleLogin(id, o)); }
  importFromCli() { return this._atOnce(this.importingFromCli()); }
}

// B-403e LOOK-AGAIN for THE TWO SLOT WRITERS, from outside their text (THE SLOT LAW, test-oat-materialize: they stay
// byte-identical): before a billing link is written, the member's sign-in folder and the link(s) it re-points are FORGOTTEN by
// the synchronous run (src/run-reads.js), so the writer's own «is this member signed in» check and the ledger's «from» ask the
// mount itself — never an earlier answer of the run another process may have changed since
const LOOK_AGAIN_SLOT_WRITERS = [
  // the member's folder, the conversation's own link, and the pool's default link (a conversation with no link of its own
  // reads its «from» through it) — EACH NAMED BY ITS OWN FUNCTION (B-403e follow-up): one that cannot be named never skips the others
  ['ensureSessionPoolLink', [
    function (poolId, sessKey, memberId) { return this.subDir(memberId); },
    function (poolId, sessKey) { return this.sessionPoolLinkPath(poolId, sessKey); },
    function (poolId) { return this._poolLinkDir(this.get(poolId) || { id: poolId }); },
  ]],
  ['setPoolTarget', [
    function (id, subId) { const a = this.get(id); return this._acctDir((a && this._acctBackend(a)) || 'claude', subId); },
    function (id) { const a = this.get(id); return a ? this._poolLinkDir(a) : null; },
    function (id) { return this.poolLinksDir(id); },
  ]],
];
// each folder is named in its OWN try, and a folder that cannot be NAMED drops the run's memo (RR.dropRun; forget itself never throws): the
// writer's check then asks the mount for everything — never an earlier answer the look-again could not forget by name
for (const [name, namers] of LOOK_AGAIN_SLOT_WRITERS) {
  const writer = AccountManager.prototype[name];
  AccountManager.prototype[name] = { [name](...args) { for (const nameOf of namers) { let d = null; try { d = nameOf.apply(this, args); } catch { RR.dropRun(); continue; } if (d) RR.forget(d); } return writer.apply(this, args); } }[name];
}

/** B-b189 (主开发 r16772 (C3)): the pool could not say which account pays, so a start chose one (`_hubChose`) — said by that account's name in the
 *  window that starts. A person's own pin is that person's choice, never the hub's → { hubChose: { name, pool } } or {} */
function hubChoseSaid(spawnAccount, pin) {
  const c = spawnAccount && spawnAccount.hubChose;
  return c && !(pin && pin.memberId === c.id) ? { hubChose: { name: c.name, pool: spawnAccount.name || null } } : {};
}
module.exports = { countingSaves, AccountManager, publicNameOf, maskDefaultKeyName, storageVerdictOf, hubChoseSaid };
