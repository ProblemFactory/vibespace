'use strict';
/**
 * THE AUTH FAMILY of the Channels engine (lane dc-channels-seams, 2026-10-05 — rv-channels-core C11): moved
 * VERBATIM out of channels-engine.js's one `create()` closure. An account's credential: the client resolution
 * (clientFor / resolverFor / credentialFacts / the offered keys), the pending consent flows (startOAuth / landing /
 * callback / connect / reauthorize / finish / cancel), THE IDENTITY DOOR (a consent must name its account; a
 * rebind is judged against the holder — applyRebind / connectFromFlow / stampIdentities), the legacy-client
 * migration and the account verbs (disconnect / remove / duplicate / label / secret / enabled / policy / options).
 * The engine stays vendor-free: a vendor's consent facts arrive through its declared rows, never an id here.
 */

const crypto = require('crypto');
const { ChannelError } = require('../channels/index.js');
const { cancelledSentence, identityOf, namelessSentence, heldIdentity, identityMismatch, mismatchSentence, stampIdentity } = require('../channel-identity.js');
const caps = require('../channel-caps.js');
const { OWN_KEY, CLUSTER_PREFIX } = require('./integration-store.js');
const R = require('../integration-registry.js');
const { ASKED_ROADS: ROADS_ASKED } = require('../consent-road.js');   // lane gmail-connect-wall (PURE): the roads a dialog may ask
/** lane gmail-connect-wall r3: the longest a sign-in start waits on an earlier start of its kind (a begin that never answers
 *  must not block that kind for the life of the process); past it this one goes ahead and the earlier ends itself. */
const START_WAIT_MS = 20e3;
const F = require('../channel-filter.js');
const P = require('../channel-policy.js');
const LS = require('../list-stamp.js');   // PURE (row B-708a)
const ACL = require('../channel-acl.js');
const OF = require('../channel-outbox-files.js');
const HC = require('../hidden-chars.js');   // B-8edd cure2: a sign-in's name in a For-you row shows its hidden / direction characters

/** THE FAMILY'S FACTORY — `engineCtx` is the engine's ONE context object (channels-engine.js, the composition root): every
 *  field this family reads is named in the destructure below (test-architecture §79 pins the list), and what it answers
 *  is merged back into the same object for the engine and the families created after it. */
function create(engineCtx) {
  const {
    KEY_FILE, CUSTOM_KEY, PENDING_FLOW_TTL_MS, DUPLICATE_FIELDS, registry, integrations, mountClients, now, log, fetchFn, deliver, liveSessions,
    store, box, flows, signState, consentRowOf, consentDepsOf, resolveIntegration, rowOf, live, paceCarry, adapterRecords, saveAdapters,
    refusedScopesOf, morePendingOf, pendingScopesOf, tokensFor, adapterFor, peopleOther, refreshAuth, EMPTY_SCAN, pass, rejudgeConvCaps, conversationName, presetsOf, clientFieldDecls,
    customClientView, vendorNameOf, adapterView, notify, disarmPush, syncPushLanes, dropLive, speakUnsaved, retractUnsaved, retractFailure, wakeTimers, policyFor,
    speakSignin, retractSignin, landSignin,   // lane channel-reauth-visible: an unfinished consent re-asserts the dead sign-in's item; a removal / a disconnect ends it; lane lark-refresh-stall r2: a landing verifies
    clientSwapCheck,   // B-166e part 2 (1): a sign-in that landed under a company preset recounts its key's client-swap item
    accountGrainOf, patternsOf, convGrainOf, honestyLineFor, notifyOutbox,
    CG,   // lane grants-unify: the channel doors' rows in THE grants store (src/server/channels-grants.js)
    userTodos, INBOX_KEY, INBOX_SOURCE, RESOLVED_BY, i18nKey,   // B-8edd: a landed sign-in nobody connected is a For-you item
    autoKick,   // B-5ab4 unit 2 (r7503 (3)): the fetch by itself's worker — kicked at a re-enable
    heldLookNow,   // row B-96a4: the look at what is kept for a Task Group's read — asked where an account is switched on, and where one is removed
    coldStartOwed,   // 主开发 r14065 V2: a link that took an archive back starts the cold store by the engine's own rule (r9356 (4))
  } = engineCtx;
  /** THIS ACCOUNT'S CLIENT, as the resolver shape every adapter already
   *  reads (`{source, values, missing, why, whyCode, credentialKey, …}`):
   *  `custom` ⇒ the record's own `credential` (decrypted here, handed to the
   *  adapter only); `own` ⇒ the legacy card's values until the reader-side
   *  copy lands (then the record's own); `cluster:<k>` / null ⇒ the store,
   *  unchanged. A preset the env stopped offering answers `preset-gone`
   *  naming its key — never another client (the store's rule). */
  function clientFor(rec) {
    const mod = registry.vendor(rec && rec.kind) || null;
    const row = rowOf(mod) || (rec && R.rowById(rec.kind)) || null;
    const key = (rec && typeof rec.credentialKey === 'string' && rec.credentialKey) || null;
    if (row && row.signin === 'paste' && !isClientKey(key)) return pasteClientOf(row);   // design 018: a key-less Slack account is the paste rung
    if (row && row.bindsPerAccount && key === CUSTOM_KEY) return customClientOf(rec, row, CUSTOM_KEY);
    if (row && row.bindsPerAccount && key === OWN_KEY) return legacyClientOf(rec, row);
    if (!resolveIntegration) return { id: row ? row.id : null, source: 'none', values: {}, missing: [], why: 'no integration store', whyCode: 'no-store', whyParams: null, credentialKey: key, clusterKey: null, clusterLabel: null };
    return resolveIntegration(row ? row.id : (mod && mod.integration), { credentialKey: key });
  }
  /** design 018: a key that names a CLIENT (a preset or the account's own) — anything else on a paste row is the paste. */
  const isClientKey = (k) => k === CUSTOM_KEY || (typeof k === 'string' && k.startsWith(CLUSTER_PREFIX));
  /** design 012 (Slack S1): a `signin:'paste'` row has NO client — each person's own app, a pasted token. Nothing to
   *  resolve, nothing missing: the answer every credential question reads as "ready". */
  function pasteClientOf(row) {
    return { id: row.id, label: row.label, credentialKey: null, source: 'paste', values: {}, missing: [], why: null, whyCode: null, whyParams: null, clusterKey: null, clusterLabel: null, savedClusterKey: null, fromEnv: false, testedAt: null, lastOk: null, lastError: null };
  }
  function customClientOf(rec, row, asKey) {
    const cf = R.clientFieldsOf(row);
    const c = rec && rec.credential && typeof rec.credential === 'object' ? rec.credential : null;
    const base = { id: row.id, label: row.label, credentialKey: asKey, clusterKey: null, clusterLabel: null, savedClusterKey: null, fromEnv: false, testedAt: null, lastOk: null, lastError: null };
    const none = (why, whyCode, whyParams = null, missing = R.missingFields(row, {})) => ({ ...base, source: 'none', values: {}, missing, why, whyCode, whyParams });
    if (!c || !c.appSecretEnc) return none(`${(rec && (rec.label || rec.id)) || row.label} has no client of its own saved`, 'custom-missing', { fields: [cf.secretKey] });
    let secret;
    try { secret = box.dec(c.appSecretEnc); }
    catch (e) {
      // lane vault-e2e-password-fix-r2: the vault keeps it closed — its own code and sentence, never "enter it again"
      if (e && e.reason === 'key-unreadable:vault_locked') return none(`${(rec && (rec.label || rec.id)) || row.label}'s own client secret is sealed: ${e.message}`, 'vault-locked');
      return none(`${(rec && (rec.label || rec.id)) || row.label}'s own client secret cannot be decrypted with ${KEY_FILE} (${(e && e.code) || 'bad-ciphertext'})`, 'custom-undecryptable');
    }
    const values = {};
    if (c.appId) values[cf.idKey] = String(c.appId);
    values[cf.secretKey] = secret;
    const missing = R.missingFields(row, values);
    if (missing.length) return none(`${(rec && (rec.label || rec.id)) || row.label}'s own client lacks ${missing.join(', ')}`, 'custom-missing', { fields: missing }, missing);
    return { ...base, source: 'custom', values, missing: [], why: null, whyCode: null, whyParams: null };
  }
  /** A legacy `own` account (r4 §2.6): served from the record once the copy
   *  wrote it, else from the retired card's values through the store's ONE
   *  legacy reader — and the copy is scheduled (reader-side, idempotent). */
  function legacyClientOf(rec, row) {
    if (rec.credential && rec.credential.appSecretEnc) { scheduleInline(rec); return customClientOf(rec, row, OWN_KEY); }
    scheduleInline(rec);
    const lv = integrations && typeof integrations.legacyOwnValues === 'function' ? integrations.legacyOwnValues(row.id) : { ok: false, code: 'no-store', why: 'no integration store to read the legacy values from' };
    if (!lv.ok) return { id: row.id, label: row.label, credentialKey: OWN_KEY, source: 'none', values: {}, missing: lv.missing || R.missingFields(row, {}), why: `the saved ${row.label} client could not be moved onto ${rec.label || rec.id}: ${lv.why}`, whyCode: 'legacy-copy-failed', whyParams: { why: lv.code }, clusterKey: null, clusterLabel: null };
    return { id: row.id, label: row.label, credentialKey: OWN_KEY, source: 'user', values: { ...lv.values }, missing: [], why: null, whyCode: null, whyParams: null, clusterKey: null, clusterLabel: null };
  }
  /** The resolver handed to ONE record's adapter: its own client for its
   *  own row, the store for anything else. `undefined` without a store on a
   *  record that names no client of its own (the contract suites' bare
   *  engines keep their "no resolver" answers). */
  function resolverFor(rec) {
    const key = rec && rec.credentialKey;
    if (!resolveIntegration && key !== CUSTOM_KEY && key !== OWN_KEY) return undefined;
    return (id, opts = {}) => {
      const row = R.rowById(id);
      const k = opts && typeof opts.credentialKey === 'string' ? opts.credentialKey : null;
      // the LIVE record, never a copy: the reader-side legacy copy is scheduled on it
      if (row && row.bindsPerAccount && k === CUSTOM_KEY) return customClientOf(rec, row, CUSTOM_KEY);
      if (row && row.bindsPerAccount && k === OWN_KEY) return legacyClientOf(rec, row);
      if (!resolveIntegration) return { id, source: 'none', values: {}, missing: [], why: 'no integration store', whyCode: 'no-store', whyParams: null, credentialKey: k };
      return resolveIntegration(id, opts);
    };
  }
  const factsOf = (r, fallbackKey = null) => ({ source: r.source, why: r.why || null, whyCode: r.whyCode || null, whyParams: r.whyParams || null, missing: Array.isArray(r.missing) ? r.missing.slice() : [], clusterLabel: r.clusterLabel || null, credentialKey: r.credentialKey || fallbackKey || null });
  /** The credential FACTS of ONE account (never the values). */
  function credentialFactsFor(rec) {
    try { return factsOf(clientFor(rec), rec.credentialKey || null); }
    catch (e) { return { source: 'unknown', why: `integration lookup failed: ${(e && e.message) || e}`, whyCode: 'lookup-failed', whyParams: null, missing: [], clusterLabel: null, credentialKey: rec.credentialKey || null }; }
  }
  /** The credential FACTS the panel's connect wizard needs (§10.1's three
   *  copy paths: none / cluster / user) — never the values. */
  function credentialFacts(integrationId, credentialKey = null) {
    // `why` is the store's English contract sentence; `whyCode` + `whyParams`
    // are the same fact as STRUCTURE — the client words them (a3 i18n).
    // `credentialKey` (2026-09-22) = an ACCOUNT's own binding (`cluster:<k>` /
    // `own`); null asks the row's pick — what a NEW account would be bound to.
    const prow = integrationId ? R.rowById(integrationId) : null;
    if (prow && prow.signin === 'paste' && !isClientKey(credentialKey)) return { source: 'paste', why: null, whyCode: null, whyParams: null, missing: [], clusterLabel: null, credentialKey: null };
    if (!integrationId || !resolveIntegration) return { source: 'unknown', why: 'no integration store', whyCode: 'no-store', whyParams: null, missing: [], clusterLabel: null, credentialKey: credentialKey || null };
    try {
      const r = resolveIntegration(integrationId, { credentialKey: credentialKey || null });
      return { source: r.source, why: r.why || null, whyCode: r.whyCode || null, whyParams: r.whyParams || null, missing: Array.isArray(r.missing) ? r.missing.slice() : [], clusterLabel: r.clusterLabel || null, credentialKey: r.credentialKey || null };
    } catch (e) { return { source: 'unknown', why: `integration lookup failed: ${(e && e.message) || e}`, whyCode: 'lookup-failed', whyParams: null, missing: [], clusterLabel: null, credentialKey: credentialKey || null }; }
  }
  /** Every credential a NEW account of this integration may bind to right
   *  now (the store's `offeredCredentials`: key + label only); `[]` without
   *  a store — the wizard then shows no credential step. */
  function offeredCredentials(integrationId) {
    if (!integrationId || !integrations || typeof integrations.offeredCredentials !== 'function') return [];
    try { return integrations.offeredCredentials(integrationId); } catch { return []; }
  }
  /** The key the integration row's OWN pick resolves to — a new account's
   *  default and the honest stamp for a legacy record (the client it minted
   *  its token under is the one the row pointed at). null = nothing resolves. */
  function defaultCredentialKey(integrationId) {
    if (!integrationId || !resolveIntegration) return null;
    try { return resolveIntegration(integrationId).credentialKey || null; } catch { return null; }
  }
  const credentialLabelFor = (integrationId, key) => { const o = key ? offeredCredentials(integrationId).find((c) => c.key === key) : null; return o ? (o.label || null) : null; };
  /** A key the caller names must be one the integration OFFERS right now —
   *  refused `400 unknown-credential` BY NAME with the offered list. */
  function assertOffered(mod, key) {
    if (key === OWN_KEY && rowOf(mod) && rowOf(mod).bindsPerAccount) {
      const err = new Error(`'own' is retired for ${mod.label || mod.kind}: an account carries its own client — choose a preset or 'custom' with the client id and secret`);
      err.status = 400; err.code = 'own-retired'; err.detail = { key };
      throw err;
    }
    const offered = offeredCredentials(mod.integration);
    const hit = offered.find((c) => c.key === key);
    if (hit && hit.available === false) {
      // offered but not fillable yet (the user's own client with fields missing): the wizard
      // opens the Integrations card on this code — never a silent fallback to a preset
      const err = new Error(`'${key}' needs ${(hit.missing || []).join(', ') || 'its fields'} on the Integrations card before an account can use it`);
      err.status = 409; err.code = 'needs-credentials'; err.detail = { key, needsCredentials: true, missing: hit.missing || [] };
      throw err;
    }
    if (hit) return;
    const err = new Error(`'${key}' is not a credential this instance offers for ${mod.label || mod.kind} (offered: ${offered.map((c) => c.key).join(', ') || 'none'})`);
    err.status = 400; err.code = 'unknown-credential'; err.detail = { key, offered: offered.map((c) => c.key) };
    throw err;
  }
  /** THE HONEST STAMP for a record with no `credentialKey` (the
   *  `2026-09-channel-credential-key` migration, a legacy record's
   *  re-authorize): what MINTED its token wins whenever the token says so
   *  and this instance still offers it — a Gmail token records the preset
   *  key it was exchanged under (`clusterKey`; null = the user's own values),
   *  a Lark token records nothing — else the row's own pick (what refreshed
   *  it until now), and the answer NAMES its evidence either way. `boundKey`
   *  = the credential a HELD token provably binds the record to (null when
   *  the token names nothing this instance offers). Verifier r1 (2026-09-22):
   *  stamping the row's pick alone re-bound an org1-minted token to the
   *  channels client the moment the pick had flipped before the upgrade —
   *  the exact case the model exists for. */
  function credentialKeyEvidence(rec, mod) {
    const integrationId = mod && mod.integration;
    const { token, why } = tokensFor(rec).read();
    const named = token && Object.prototype.hasOwnProperty.call(token, 'clusterKey')
      ? (typeof token.clusterKey === 'string' && token.clusterKey ? CLUSTER_PREFIX + token.clusterKey : OWN_KEY) : null;
    // r4: `own` is no longer OFFERED to a new account, but a token minted under
    // the retired card's values is still bound to them — the stamp names
    // `own` while those values are complete, and the reader-side copy moves
    // them onto the record (never a preset the token was not issued under)
    const legacyOwn = named === OWN_KEY && integrations && typeof integrations.legacyOwnValues === 'function' && (() => { try { return integrations.legacyOwnValues(integrationId).ok === true; } catch { return false; } })();
    const boundKey = named && (legacyOwn || offeredCredentials(integrationId).some((c) => c.key === named && c.available !== false)) ? named : null; // an unavailable `own` (listed since r3) never binds
    if (boundKey) return { key: boundKey, evidence: 'token', tokenKey: named, boundKey };
    const pick = defaultCredentialKey(integrationId);
    return { key: pick, evidence: pick ? 'row-pick' : 'nothing-resolves', tokenKey: named, tokenWhy: token ? null : (why || null), boundKey: null };
  }

  // ── connect / re-authorize / disconnect: the user's consent flow ─────────
  /** A CONNECTABLE kind is one with a real module (an integration row, a
   *  consent flow). N ACCOUNTS per kind since 2026-09-22 (the owner's mounts
   *  model): the FIRST record's id IS the kind (every existing record,
   *  conversation, reach entry and filter stays valid untouched); every
   *  further one is `<kind>:<8 hex>` with its own label and credential. */
  function connectableFor(kind) {
    const mod = registry.vendor(kind);
    if (!mod) throw new ChannelError('not-supported', `'${kind}' cannot be connected — it is not a channel adapter with a consent flow (connectable: ${registry.vendors().map((m) => m.kind).join(', ')})`, { retryable: false });
    return mod;
  }
  /** lane pod-oauth-callback (study 1 L1 / study 2 M2: an agent that needed Lark opened Lark's WEB login in its own
   *  browser; another told the person to find the Channels window): what an AGENT may offer the person to connect — a
   *  vendor type this instance can connect, its label and glyph, whether a company preset is offered and how many of its
   *  accounts hold a sign-in. Never a value, never a record made: the person signs in through the Connect dialog the
   *  chat's row opens. An unknown type answers the types there are. */
  function connectOffer(kind) {
    const k = String(kind == null ? '' : kind).trim().toLowerCase().slice(0, 40);
    const mod = k ? registry.vendor(k) : null;
    if (!mod) return { ok: false, code: 'bad-request', error: `no account type "${k}" can be connected here — the types: ${registry.vendors().map((m) => m.kind).join(', ') || 'none'}`, kinds: registry.vendors().map((m) => m.kind) };
    const accounts = adapterRecords().adapters.filter((r) => r && r.kind === mod.kind && r.enabled !== false);
    const row = rowOf(mod);
    let preset = false;
    try { preset = !!row && offeredCredentials(row.id).some((c) => c && c.source === 'cluster'); } catch { preset = false; }
    return { ok: true, kind: mod.kind, label: mod.label || mod.kind, glyph: (mod.caps && mod.caps.glyph) || null, preset, accounts: accounts.length, signedIn: accounts.filter((r) => r.auth && r.auth.tokenEnc).length };
  }
  /** …every type no account of which holds a sign-in (what `vibespace-channels list` names as not connected yet). */
  function connectOffers() { return registry.vendors().map((m) => connectOffer(m.kind)).filter((x) => x.ok && !x.signedIn); }
  /** …and whether the hook TEACHES `vibespace-channels connect` (reach word 'connect'): no account of any vendor type is
   *  here yet and a type offers a COMPANY preset — a fleet pod before anyone signed in. */
  function connectTaught() {
    if (adapterRecords().adapters.some((r) => r && r.enabled !== false && registry.vendor(r.kind))) return false;
    return registry.vendors().some((m) => connectOffer(m.kind).preset);
  }
  /** The id of the NEXT account of a kind: the kind itself while no record
   *  carries it, else `<kind>:<8 hex>` — never one already taken. 主开发 r14065 V1: `bare: false` (a link whose listing of earlier
   *  archives was NOT read) never hands out the kind itself — the folder where an earlier archive most often stands; a random id
   *  leaves that orphan an orphan, for the next link to take back */
  function mintAdapterId(kind, recs, { bare = true } = {}) {
    const taken = new Set(recs.adapters.map((r) => r.id));
    if (bare && !taken.has(kind)) return kind;
    for (let i = 0; i < 16; i++) { const id = `${kind}:${crypto.randomBytes(4).toString('hex')}`; if (!taken.has(id)) return id; }
    throw new Error(`could not mint a free adapter id for ${kind}`);
  }
  /** 主开发 r13977 K1 (b) (round 316): THE ID A LINK IS ABOUT TO CARRY CARRIES NO GRANT — every row still keyed by it (what an older
   *  removal left: reach, watch, the raw-API tiers, their exceptions) is cleared before the record is made. A refused write means
   *  that id is NOT taken: a fresh id (an archive stays held), cleared in turn; a second refusal refuses the link by name, and so does a disk that takes no write now where an archive would be taken back. The
   *  journal names the id and a code word only. Mutates `rec` (its id; a take-back's archive dropped). B-574d: cleared = off the DISK
   *  too, before a record stands under the id (grants-store.js landing) */
  async function clearIdGrants(rec, mod, recs, bare = true) {
    const clear = () => CG.landing(() => CG.removeAccount(rec.id, { by: 'link' }), undefined, { again: true, own: rec.id !== mod.kind && !rec.archive });   // (an id drawn by chance was nobody's: no row on its way is of it, so a link waits for no other write there; 主开发 r17882)
    let cl = await clear();
    if (cl && cl.ok) return;
    if (!(rec.archive && cl && cl.half)) {   // (an earlier link's archive is not given up for a disk that takes no write: that link is refused, its sign-in goes back, and the next press takes both)
    log.warn(`[channels] ${rec.id}: its id's grant rows could not be cleared at a link (grants-not-cleared) — a fresh id is taken`);
    rec.id = mintAdapterId(mod.kind, { adapters: [...recs.adapters, { id: rec.id }] }, { bare }); delete rec.archive; delete rec.coldTakenBack;   // r14065 V1: never the bare kind on an unread listing
    cl = await clear();
    }
    if (!(cl && cl.ok)) throw httpErr(503, cl && /^store_(owed|unreadable)$/.test(String(cl.code)) ? cl.code : 'grants-not-cleared', 'the grants store could not be written — nothing was connected (a new account never carries grants an earlier one left)');   // r14105 W4: by the store's own name, never a 500
  }
  /** 主开发 r14105 W4: THE GRANTS STORE JUDGED BEFORE A LINK SPENDS ANYTHING — while it is owed (its boot step at a start) or unreadable,
   *  no id's rows can be cleared, so the link is refused by the store's own name (503) BEFORE a finished sign-in is taken: the person
   *  tries again with the same sign-in. → the refusal, or null */
  function grantsStoreRefusal() {
    let s = null; try { s = CG.store(); } catch { s = null; }
    if (!s) return httpErr(503, 'store_unreadable', 'the grants store is not available — nothing was connected; the sign-in is kept: try again in a moment');
    let h = null; try { h = typeof s.health === 'function' ? s.health() : null; } catch { h = null; }
    if (h && h.owed) return httpErr(503, 'store_owed', `${h.why} — nothing was connected; the sign-in is kept: try again in a moment`);
    if (h && h.readable === false) return httpErr(503, 'store_unreadable', `${h.why} — nothing was connected; the sign-in is kept: try again once it reads`);
    return null;
  }
  /** B-c756 (主开发 r14451): A FRESH ID CARRIES NO EARLIER ACCOUNT's PEOPLE — the people memo an earlier account of that id left (a
   *  kind that keeps its folder at a removal; Gmail where no archive stands) is DROPPED before the record is made, by the store's own
   *  door (its hold, its cache, its lift hooks, its file). A take-back of the same mailbox (`coldTakenBack`) KEEPS its memo: its own */
  /** B-c756's sibling (主开发 r14470; round 357, r14553): A RE-SIGN-IN AS ANOTHER PERSON drops the people memo — judged ONCE, by the
   *  engine (`peopleOther`: only what can be compared; an app change alone is never another person), and dropped at THE ONE DOOR
   *  where a new adapter reads the memo (channels-engine.js `peopleJudged`, in adapterFor): the switched client's road makes its adapter
   *  afresh anyway; the record's own client's road drops its live adapter first when the engine says another person signed in */
  function freshPeople(rec) {
    if (rec.coldTakenBack || typeof store.peopleDrop !== 'function') return;
    store.peopleDrop(rec.id).catch(() => { });
  }
  /** B-5ab4 (主开发 r13975): THE ARCHIVE A NEW LINK TAKES BACK, or null — only for a kind whose row says so, only with the identity the
   *  vendor stated at THIS consent; the cold store judges every orphan (src/channel-cold-store.js orphansOf). Never throws */
  async function takeBackOf(mod, p) {
    const none = { back: null, avoid: [], unread: false };
    if (!(mod && mod.caps && mod.caps.archiveTakeBack === true)) return none;
    try {
      const doors = engineCtx.coldDoors;
      if (!doors || typeof doors.orphanFor !== 'function') return none;
      // r13977 K2: the listing is asked even when this consent states no identity — every id whose folder holds an archive is avoided
      const identity = p && p.identity && typeof p.identity === 'object' && Object.keys(p.identity).length ? p.identity : null;
      const r = await doors.orphanFor(mod.kind, identity, adapterRecords().adapters.map((x) => x.id));
      const list = identity && Array.isArray(r.orphans) ? r.orphans : [];
      return { back: list.length ? { ...list[0], others: list.slice(1) } : null, avoid: Array.isArray(r.ids) ? r.ids : [], unread: r.unread === true };
    } catch { return { ...none, unread: true }; }   // 主开发 r14105 W1: a listing that threw is NOT READ (a random id, the card says so) — never «nothing found»
  }
  function newRecord(mod, { id = mod.kind, credentialKey = null } = {}) {
    const c = mod.caps;
    const options = {};
    for (const o of mod.OPTIONS || []) if (o.default !== undefined) options[o.key] = o.default;
    return {
      id, kind: mod.kind, label: mod.label || mod.kind, enabled: true,
      // THE ACCOUNT'S CREDENTIAL BINDING, stamped at connect from the
      // wizard's choice and never re-picked by the row's default afterwards.
      credentialKey: credentialKey || null,
      auth: { tokenEnc: null, expiresAt: null, scopes: [], user: null },
      options, state: {},
      lastPass: null, consecutiveFailures: 0, failureItem: null, lastAuthError: null, lastAuthAt: null,
      // An OPT-IN push lane (decision 20) starts OFF; every other push lane on.
      push: { enabled: c.receive === 'push' && !c.pushOptIn, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] },
      scan: c.receive === 'scan' ? EMPTY_SCAN() : null,
    };
  }
  // ── THE ACCOUNT'S CLIENT CHOICE (r4 §2.2–§2.4) ───────────────────────────
  const httpErr = (status, code, message, detail = null) => { const err = new Error(message); err.status = status; err.code = code; if (detail) err.detail = detail; return err; };
  /** A custom client, validated against the row's two declared fields and
   *  SEALED under `.channels-key` at once — the plaintext never outlives the
   *  request. A complaint names the FIELD and the rule, never the value. */
  function sealCustom(mod, cred) {
    const row = rowOf(mod);
    if (!row || !row.bindsPerAccount) throw httpErr(400, 'invalid-client', `${mod.label || mod.kind} has no per-account client`);
    const cf = R.clientFieldsOf(row);
    const c = cred && typeof cred === 'object' ? cred : {};
    const appId = c.appId != null ? c.appId : c[cf.idKey];
    const appSecret = c.appSecret != null ? c.appSecret : c[cf.secretKey];
    const v = R.validateValues(row, { [cf.idKey]: appId == null ? '' : String(appId), [cf.secretKey]: appSecret == null ? '' : String(appSecret) });
    if (!v.ok) throw httpErr(400, 'invalid-client', `the custom ${row.label} client is invalid — ${Object.entries(v.errors).map(([k, why]) => `${k}: ${why}`).join('; ')}`, { errors: v.errors });
    const missing = R.missingFields(row, v.values);
    if (missing.length) throw httpErr(400, 'invalid-client', `the custom ${row.label} client needs ${missing.join(', ')}`, { missing });
    return { appId: v.values[cf.idKey] || '', appSecretEnc: box.enc(v.values[cf.secretKey]) };
  }
  /** THE CLIENT CHOICE a request names, normalized: `{credentialKey,
   *  credential}` — `cluster:<k>` (also spelled `clientPreset:'<k>'`, the
   *  storage dialog's field), `custom` + `credential {appId, appSecret}`
   *  (also `clientId` + `clientSecret`), validated against what the row
   *  offers RIGHT NOW (`400 unknown-credential` / `invalid-client` / `own-
   *  retired` by name). `null` when the request names none and
   *  `allowDefault` is off (re-authorize keeps the account's own). */
  const PASTE_CHOICE = 'paste';
  function clientChoice(mod, input = {}, { allowDefault = true } = {}) {
    const b = input && typeof input === 'object' ? input : {};
    // 2.369.195: `fromMount` = a storage mount's own client, copied server-side.
    // ONE client per request: beside a preset / custom id / credential it is
    // refused by name (the dialog never sends both — a stale hidden custom
    // input must not decide which client an account signs in under).
    if (namesMount(b)) return clientFromMount(mod, b.fromMount);
    // design 018: a paste row's key-less rung, named — the per-person app (never a preset picked by default)
    if (rowOf(mod) && rowOf(mod).signin === 'paste' && (b.clientPreset === PASTE_CHOICE || b.credentialKey === PASTE_CHOICE)) return { credentialKey: null, credential: null };
    let key = typeof b.credentialKey === 'string' && b.credentialKey ? b.credentialKey : null;
    let cred = b.credential && typeof b.credential === 'object' ? b.credential : null;
    if (!key && typeof b.clientPreset === 'string' && b.clientPreset) key = b.clientPreset === CUSTOM_KEY ? CUSTOM_KEY : CLUSTER_PREFIX + b.clientPreset;
    if ((!key || key === CUSTOM_KEY) && !cred && (b.clientId != null || b.clientSecret != null)) { key = CUSTOM_KEY; cred = { appId: b.clientId, appSecret: b.clientSecret }; }
    if (!key && cred) key = CUSTOM_KEY;
    if (key === CUSTOM_KEY) return { credentialKey: CUSTOM_KEY, credential: sealCustom(mod, cred) };
    if (key) { assertOffered(mod, key); return { credentialKey: key, credential: null }; }
    if (!allowDefault) return null;
    return { credentialKey: defaultCredentialKey(mod.integration), credential: null };
  }
  // ── A STORAGE MOUNT'S CLIENT, BORROWED (2.369.195: "use the OAuth client
  // of a storage mount") ───────────────────────────────────────────────────
  // The mount → channel door the per-account design lacked (the account's
  // client is chosen in the storage dialog's grammar; a custom client typed
  // once for Drive / Gmail-as-a-folder is the SAME Google client). The secret
  // travels ONLY server-side: `mountClients.of` decrypts it with `.mounts-key`
  // (the mounts module owns its key), `sealCustom` validates it against the
  // row's two fields and SEALS it under `.channels-key` in the same call — the
  // account then holds an ordinary `custom` credential {appId, appSecretEnc}.
  // Nothing about it reaches a response body, a frame or a log line; the
  // copy is an audit line naming the mount (never a value).
  /** The mount's client as a `custom` choice — refused BY NAME: the row
   *  borrows no storage client (Lark) / no mounts here / the mount is gone /
   *  holds no custom client / holds another vendor's / cannot be decrypted. */
  /** ONE client per request (verify r1: asked by EVERY verb that reads a
   *  `fromMount` — start / connect / re-authorize AND Connect's own body):
   *  a storage mount named beside a preset / custom id / credential is
   *  refused by name BEFORE anything is read — the dialog never sends both;
   *  a stale hidden custom input must not decide which client an account
   *  signs in under. Returns whether the body names a mount at all. */
  function namesMount(b) {
    if (!(typeof b.fromMount === 'string' && b.fromMount)) return false;
    if (b.credentialKey || b.clientPreset || b.credential || b.clientId != null || b.clientSecret != null) throw httpErr(400, 'ambiguous-client', 'the request names a storage mount\'s client AND another client — name one');
    return true;
  }
  const mountRefusal = (e) => { const code = (e && e.code) || 'mount-no-client'; return httpErr(code === 'mount-gone' ? 404 : code === 'no-mounts' || code === 'storage_unread' ? 503 : code === 'mount-client-vendor' ? 400 : 409, code, String((e && e.message) || e)); };
  /** THE KEY-LESS HALF of a borrow (verify r2): the row's vendor, the mounts
   *  door, the mount's ID and every refusal that needs no key — gone / no
   *  client / another vendor's (`mountClients.head`, nothing decrypted) —
   *  and the registry's ID RULE (a storage record never validated its id;
   *  an id the row refuses is refused HERE, before the secret is opened).
   *  Returns `{mountId, name, vendor, clientId}`. */
  function mountHead(mod, mountId) {
    const vendor = R.oauthClientVendorOf(rowOf(mod));
    if (!vendor) throw httpErr(400, 'mount-client-unsupported', `${mod.label || mod.kind} signs in with its own app's client — no storage mount holds one`);
    if (!mountClients || typeof mountClients.of !== 'function' || typeof mountClients.head !== 'function') throw httpErr(503, 'no-mounts', 'storage mounts are not available on this instance');
    let h;
    // the vendor rides DOWN (verify r1): the mounts module refuses another vendor's mount BEFORE it
    // opens the secret — nothing is decrypted for a body that is refused, and the refusal names the
    // vendor (an undecryptable OneDrive mount in a Gmail body used to answer `mount-secret-undecryptable`)
    try { h = mountClients.head(String(mountId), { vendor }); }
    catch (e) { throw mountRefusal(e); }
    if (!h || h.vendor !== vendor) throw httpErr(400, 'mount-client-vendor', `the storage mount "${(h && h.name) || mountId}" holds a ${(h && h.vendor) || 'different'} client — ${mod.label || mod.kind} signs in with a ${vendor} one`);
    const row = rowOf(mod);
    const cf = R.clientFieldsOf(row);
    const v = R.validateValues(row, { [cf.idKey]: String(h.clientId || '') });
    if (!v.ok) throw httpErr(400, 'invalid-client', `the storage mount "${h.name}"'s client is not one ${row.label} can use — ${Object.entries(v.errors).map(([k, why]) => `${k}: ${why}`).join('; ')}`, { errors: v.errors });
    return { mountId: h.mountId, name: cleanLabel(h.name), vendor: h.vendor, clientId: String(h.clientId) };
  }
  function clientFromMount(mod, mountId) {
    const h = mountHead(mod, mountId);   // every key-free refusal, before the key is used
    let c;
    try { c = mountClients.of(String(mountId), { vendor: h.vendor }); }
    catch (e) { throw mountRefusal(e); }
    const credential = sealCustom(mod, { appId: c.clientId, appSecret: c.clientSecret });   // the secret's own rule (needs the secret) + the seal
    return { credentialKey: CUSTOM_KEY, credential, fromMount: { mountId: h.mountId, name: h.name } };
  }
  /** The dialog's list (`GET /api/channels/oauth/mount-clients?kind=`): the
   *  mounts whose own client this TYPE can borrow — re-whitelisted here, so
   *  nothing but the five named fields can ever ride the answer. */
  function mountClientsFor(kind) {
    const mod = connectableFor(String(kind || ''));
    const vendor = R.oauthClientVendorOf(rowOf(mod));
    if (!vendor || !mountClients || typeof mountClients.list !== 'function') return { kind: mod.kind, vendor: vendor || null, clients: [] };
    // verify r2: the name and the mailbox are BOUNDED here too (the store caps add()/update() at 60; a hand-edited record is not the dialog's problem)
    const clients = (mountClients.list(vendor) || []).map((x) => ({ mountId: String(x.mountId), name: cleanLabel(x.name), type: x.type ? String(x.type) : null, email: x.email ? cleanLabel(x.email) : null, clientIdPrefix: String(x.clientIdPrefix || '').slice(0, 12) }));
    return { kind: mod.kind, vendor, clients };
  }
  /** verify r3: WHAT WAS COPIED, said back — the answer of every verb that
   *  borrowed a mount's client names the mount and the id's prefix actually
   *  copied (bounded, never a secret). The list's prefix is a hint at list
   *  time; the choice is BY MOUNT and the copy is the mount's client at the
   *  sign-in's START — a mount edited between the list and the pick signs in
   *  under its CURRENT client, and this field (with the audit line) is where
   *  that is told; Connect naming the same mount lands THIS copy (never re-read). */
  function mountNamed(choice) {
    if (!choice || !choice.fromMount) return null;
    return { mountId: String(choice.fromMount.mountId), name: cleanLabel(choice.fromMount.name), clientIdPrefix: String((choice.credential && choice.credential.appId) || '').slice(0, 12) };
  }
  // r2943 (L3): an account added under the id of a removed one whose local copy was not all removed — what was left is now part of this
  // one: said ONCE in the add's answer (the store said it in the journal) → {} | { leftJoined: { left: [kinds] | null } }
  const joinedNote = async (id) => { let j = null; try { j = store.joinedOf ? await store.joinedOf(id) : null; } catch { j = null; } return j ? { leftJoined: { left: j.left } } : {}; };
  const withMount = (answer, choice) => { const m = mountNamed(choice); return m ? { ...answer, fromMount: m } : answer; };
  /** ONE audit line per copy a verb BEGINS a consent with (start / connect /
   *  re-authorize — Connect's re-check of the same client is not a copy). */
  async function auditMountCopy(choice, mod, adapterId = null) {
    if (!choice || !choice.fromMount) return;
    const told = store.audit({ kind: 'auth', op: 'client-from-mount', mountId: choice.fromMount.mountId, adapterKind: mod.kind, adapterId, clientIdPrefix: String(choice.credential.appId || '').slice(0, 12), at: now(), by: 'user' });
    log.log(`[channels] ${adapterId || mod.kind}: the OAuth client of storage mount ${choice.fromMount.mountId} copied onto the ${mod.kind} sign-in`);   // B-ae8c (r11934): the storage by its id (its name is a person's word); the account type by its kind
    await told;
  }
  /** Does the account already hold THIS client? (a same-id custom client
   *  with a new secret is the same client — its secret is replaced in place) */
  function sameClient(rec, choice) {
    if ((rec.credentialKey || null) !== choice.credentialKey) return false;
    if (choice.credentialKey !== CUSTOM_KEY) return true;
    return !!(rec.credential && String(rec.credential.appId || '') === String(choice.credential.appId || ''));
  }
  /** Refuse, BEFORE anything begins, a choice that resolves to no usable
   *  client (the adapter's typed `auth-expired {needsCredentials}` shape the
   *  route maps to 409). */
  function assertResolvable(mod, rec) {
    const f = credentialFactsFor(rec);
    if (f.source === 'none' || f.source === 'unknown' || (Array.isArray(f.missing) && f.missing.length)) {
      throw new ChannelError('auth-expired', `cannot start a ${mod.label || mod.kind} consent flow: ${f.why || 'no application credential is configured'}`, { retryable: false, detail: { needsCredentials: true, missing: f.missing || [], code: f.whyCode || undefined } });
    }
  }
  /** The options AS APPLIED: an adapter that derives one option from
   *  another (Gmail: a custom query on an unset scope IS the query scope)
   *  exports `effectiveOptions`, so the panel's health line and the Edit
   *  dialog say what the adapter really reads, never a stored default. */
  function viewOptions(mod, rec) {
    const o = { ...(rec.options || {}) };
    if (mod && typeof mod.effectiveOptions === 'function') { try { return { ...mod.effectiveOptions(o) }; } catch { return o; } }
    return o;
  }
  /** A request's per-type fields (the adapter's declared OPTIONS), checked
   *  exactly as `setOptions` checks them. */
  function normalizeOptions(mod, patch, base = {}) {
    const decls = (mod && mod.OPTIONS) || [];
    if (patch == null) return { ...base };
    if (typeof patch !== 'object' || Array.isArray(patch)) throw httpErr(400, 'bad-request', 'options must be an object');
    const next = { ...base };
    for (const [k, raw] of Object.entries(patch)) {
      const d = decls.find((o) => o.key === k);
      if (!d) throw httpErr(400, 'unknown-option', `'${k}' is not an option of ${mod.label || mod.kind} (declared: ${decls.map((o) => o.key).join(', ') || 'none'})`);
      if (raw === null || raw === undefined) continue;
      if (typeof raw !== 'string') throw httpErr(400, 'bad-request', `'${k}' must be a string`);
      const v = raw.trim();
      if (v.length > (d.maxLength || 500)) throw httpErr(400, 'bad-request', `'${k}' is longer than ${d.maxLength || 500} characters`);
      const val = v || (d.default !== undefined ? d.default : '');
      if (Array.isArray(d.choices) && d.choices.length && !d.choices.includes(val)) throw httpErr(400, 'bad-request', `'${k}' must be one of ${d.choices.join(', ')} (got '${val}')`);
      next[k] = val;
    }
    return next;
  }
  const cleanLabel = (name) => String(name == null ? '' : name).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

  // ── THE TRANSIENT CONSENT FLOW: signed in BEFORE the account exists ──────
  // The storage dialog's shape (`/api/mounts/gdrive-auth/{start,status,
  // callback}`): the dialog's sign-in block starts a flow for a CHOICE of
  // client, the adapter's OWN begin/exchange runs against a record that
  // exists only in memory (id `pending:<hex>`, its token sealed in memory),
  // and `connect({flowId})` creates the record at that moment — a dialog
  // closed half-way leaves nothing behind. The same machine carries a
  // RE-AUTHORIZE THAT SWITCHES THE CLIENT (`target`): the account keeps its
  // old client and token until the consent under the new client lands, then
  // both are replaced in ONE write — never a record bound to a client its
  // token was not issued under.
  const pendingFlows = new Map();   // flowId -> pending
  const startChain = new Map();     // lane gmail-connect-wall r2: kind -> {link, me} the last start of that kind — one sign-in per kind
  function sweepPending() {
    const t = now();
    for (const [id, p] of pendingFlows) if (t - p.startedAt > PENDING_FLOW_TTL_MS) { try { flows.cancel(id, 'expired'); } catch {} pendingFlows.delete(id); clearLandedAsk(p); }   // B-8edd: its item ends at its own expiresAt
    for (const [id] of chainPending) { const s = flows.status(id); if (!s || s.cancelled || s.done) chainPending.delete(id); }   // lane lark-consent-chain
  }
  // ── B-8edd: A SIGN-IN THAT LANDED AND NOBODY CONNECTED ──────────────────
  // A relay / route sign-in keeps running after its dialog closed; one that lands with no Connect for LANDED_ASK_MS files
  // ONE For-you item («Gmail: signed in as X — finish connecting»): its verb opens the Connect dialog on the type, which
  // shows THAT sign-in (the item's flowId rides the button to the dialog's attach). ONE item per type: the newest landing is
  // asked about — a newer landing or a Connect ends the older ones' asks, an older timer never files over a newer landing;
  // a dialog's cancel of a LANDED sign-in ends nothing on the hub, so it resolves nothing; a restart resolves them all (the
  // sign-ins live in memory); the store ends it as expired when the sign-in's own time does (`expiresAt` = the start +
  // PENDING_FLOW_TTL_MS — it used to end without a word).
  const LANDED_ASK_MS = 60 * 1000;
  const LANDED_KEYS = Object.freeze({ u: i18nKey('{kind}: signed in as {user} — finish connecting'), n: i18nKey('{kind}: signed in — finish connecting'), d: i18nKey('The sign-in landed but the account was not connected — open Connect an account to finish; {until}.'), waits: i18nKey('the sign-in waits until {time}'), gone: i18nKey('the sign-in has run out — sign in again') });
  function clearLandedAsk(p) { if (p && p.askTimer) { clearTimeout(p.askTimer); p.askTimer = null; } }
  /** The landed, unconnected sign-ins of p's type started AFTER / BEFORE it — by the pending map's order (the starts'
   *  order) while p is in it, by the start times once it left (Connect takes it first). */
  const sameKindLanded = (p) => [...pendingFlows.values()].filter((q) => q !== p && q.kind === p.kind && !q.targetId && q.done && q.ok);
  const startOrder = (q) => [...pendingFlows.values()].indexOf(q);
  const landedAfter = (p) => sameKindLanded(p).filter((q) => (startOrder(p) >= 0 ? startOrder(q) > startOrder(p) : Number(q.startedAt) > Number(p.startedAt)));
  const landedBefore = (p) => sameKindLanded(p).filter((q) => !landedAfter(p).includes(q));
  function landedAskLater(p) {
    clearLandedAsk(p);
    p.askTimer = setTimeout(() => { p.askTimer = null; askLanded(p); }, LANDED_ASK_MS);
    if (p.askTimer.unref) p.askTimer.unref();
  }
  function askLanded(p) {
    if (engineCtx.stopped || !p.ok || p.targetId || pendingFlows.get(p.flowId) !== p || !(userTodos && typeof userTodos.add === 'function')) return;
    if (landedAfter(p).length) return;   // a NEWER landed sign-in of its type owns the item (the one the person made last)
    // cure2 (verify): the name is the VENDOR's (a Gmail address, a Lark display name) — a hidden or direction character in it
    // is SHOWN (⟦U+202E⟧), never left to reorder the row a person reads
    const kind = cleanLabel(p.rec.label || p.kind), user = p.user ? HC.revealHidden(cleanLabel(p.user)) : '';
    const text = user ? `${kind}: signed in as ${user} — finish connecting` : `${kind}: signed in — finish connecting`;
    const until = p.startedAt + PENDING_FLOW_TTL_MS;
    try {
      const it = userTodos.add(INBOX_KEY, {
        origin: 'channels', kind: 'action', text,
        // cure2 (the train's time census): a time a PERSON reads is the page's clock — the end rides as an INSTANT CLAUSE the
        // page words in its own zone («waits until …» while ahead, «has run out» once passed); the store's English fallback (a
        // reader with no page — the agent digest) carries a DURATION, never a clock, so no zone is guessed
        detail: `The sign-in landed but the account was not connected — open Connect an account to finish; the sign-in waits ${Math.round(PENDING_FLOW_TTL_MS / 60e3)} minutes from its start.`,
        urgency: 'normal', by: 'agent', sessionName: 'Channels', expiresAt: until,
        action: { type: 'channel-connect', kind: p.kind, flowId: p.flowId },
        openCap: Math.max(20, 4 * (adapterRecords().adapters.length + 1)),
        i18n: { text: { key: user ? LANDED_KEYS.u : LANDED_KEYS.n, params: { kind, ...(user ? { user } : {}) } }, detail: [{ key: LANDED_KEYS.d, params: { until: { at: until, key: LANDED_KEYS.waits, gone: LANDED_KEYS.gone } } }], source: INBOX_SOURCE },   // the detail in the person's language, its end in the page's clock
      });
      if (it && it.id) { p.askItem = { id: it.id, text }; log.log(`[channels] ${p.kind}: a sign-in landed and nobody pressed Connect in ${Math.round(LANDED_ASK_MS / 1000)} s — a "For you" item asks to finish connecting`); }
    } catch (e) { log.warn(`[channels] ${p.kind}: could not file the landed sign-in in the inbox: ${(e && e.message) || e}`); }
  }
  // a RESTART ends every pending sign-in (they live in memory, their states are signed per boot): the items they filed go too
  const LANDED_TYPE = 'channel-connect';
  // B-44f3: judged at the READ — while For you is held unread its list is empty because it is unread (the last run's cards would
  // come back open after the read, their sign-ins gone)
  const endLastRun = () => {
    try { if (userTodos && typeof userTodos.idsWhere === 'function') for (const id of userTodos.idsWhere((i) => i.status === 'open' && i.sessionKey === INBOX_KEY && i.action && i.action.type === LANDED_TYPE)) userTodos.setStatus(id, 'done', RESOLVED_BY); }
    catch (e) { log.warn(`[channels] the «finish connecting» items of the last run could not be resolved: ${(e && e.message) || e}`); }
  };
  if (userTodos && typeof userTodos.whenRead === 'function') userTodos.whenRead(endLastRun, "the last run's «finish connecting» items"); else endLastRun();
  /** The retraction: ONLY the item this sign-in filed (same id, same text), only while it is still open. */
  function endLandedAsk(p, why) {
    clearLandedAsk(p);
    const a = p.askItem;
    p.askItem = null;
    if (!(a && userTodos && typeof userTodos.get === 'function')) return;
    try {
      const it = userTodos.get(a.id);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.text === a.text) { userTodos.setStatus(a.id, 'done', RESOLVED_BY); log.log(`[channels] ${p.kind}: ${why} — the «finish connecting» item is resolved`); }
    } catch (e) { log.warn(`[channels] ${p.kind}: could not resolve the «finish connecting» item: ${(e && e.message) || e}`); }
  }
  /** lane pod-oauth-callback: the option values a company PRESET names (its `facts` — the Lark app's brand): each a
   *  declared option of the type whose value is one of its choices; {} for a custom / mount / paste choice. */
  function presetOptionsOf(mod, choice) {
    const key = choice && typeof choice.credentialKey === 'string' && choice.credentialKey.startsWith(CLUSTER_PREFIX) ? choice.credentialKey.slice(CLUSTER_PREFIX.length) : null;
    if (!key) return {};
    let p = null;
    try { p = (presetsOf(mod) || []).find((x) => x && x.key === key) || null; } catch { p = null; }
    const out = {};
    for (const [k, v] of Object.entries((p && p.facts) || {})) {
      const d = ((mod && mod.OPTIONS) || []).find((o) => o.key === k);
      if (d && typeof v === 'string' && (!Array.isArray(d.choices) || d.choices.includes(v))) out[k] = v;
    }
    return out;
  }
  // lane gmail-connect-wall: `kind` = the latest of THAT kind (a reopened dialog finds its own kind's sign-in)
  const latestPending = (kind = null) => { let best = null; for (const p of pendingFlows.values()) if (!p.targetId && (!kind || p.kind === kind) && (!best || p.startedAt >= best.startedAt)) best = p; return best; };
  /** verify r8: does the pending flow's TARGET hold a sign-in right now (the refusal's tail says so). */
  const targetHolds = (p) => { const t = p.targetId ? adapterRecords().adapters.find((x) => x.id === p.targetId) : null; return !!(t && t.auth && t.auth.tokenEnc); };
  async function beginPending(mod, choice, { target = null, options = null, origin = null, road = null, ref = null } = {}) {
    // lane gmail-connect-wall r2 (law A, the acceptance's overlap): THE ONE SIGN-IN OF A KIND takes its place BEFORE anything
    // is awaited — a start that overlaps another start of its kind waits for that one's begin (`startChain`), so it SEES it
    // and replaces it; never two running side by side, never a fixed port held by the one that lost
    // r3 (the acceptance: «no start waits for ever on another start»): the wait is BOUNDED (START_WAIT_MS) — past it this
    // start goes ahead and says so, and the earlier one, when its begin finally answers, ends itself (`overtaken`): still one
    if (!target) {
      const prev = startChain.get(mod.kind) || null;
      let release = null;
      const mine = new Promise((r) => { release = r; });
      const me = { overtaken: false };
      const entry = { link: mine, me };   // this start begins only after the earlier one answered (or the bound passed): the next waits on THIS one alone
      startChain.set(mod.kind, entry);
      try {
        if (prev) {
          let timer = null;
          const waited = await Promise.race([prev.link.then(() => true), new Promise((r) => { timer = setTimeout(() => r(false), START_WAIT_MS); })]);
          clearTimeout(timer);
          if (!waited) { prev.me.overtaken = true; log.warn(`[channels] ${mod.kind}: an earlier sign-in start has not answered in ${Math.round(START_WAIT_MS / 1000)} s — this one goes ahead; the earlier one ends itself when it answers`); }
        }
        return await beginPendingNow(mod, choice, { options, origin, road, me, ref });
      } finally { release(); if (startChain.get(mod.kind) === entry) startChain.delete(mod.kind); }
    }
    return beginPendingNow(mod, choice, { target, options, origin, road, ref });
  }
  async function beginPendingNow(mod, choice, { target = null, options = null, origin = null, road = null, me = null, ref = null } = {}) {
    sweepPending();
    const id = target ? target.id : `pending:${crypto.randomBytes(6).toString('hex')}`;
    const rec = newRecord(mod, { id, credentialKey: choice.credentialKey });
    if (choice.credential) rec.credential = choice.credential;
    rec.options = normalizeOptions(mod, options, target ? { ...(target.options || {}) } : rec.options);
    // lane pod-oauth-callback (study 2 B2): a NEW account under a company preset that names an option's value (the Lark
    // app's brand) takes it — a value the dialog sent wins; a re-authorize keeps the account's own options
    if (!target) for (const [k, v] of Object.entries(presetOptionsOf(mod, choice))) if (!(options && typeof options === 'object' && typeof options[k] === 'string' && options[k].trim())) rec.options[k] = v;
    if (target) rec.label = target.label;
    assertResolvable(mod, rec);
    // lane gmail-connect-wall: AT MOST ONE pending sign-in per kind — a new press (the dialog's «open it again», its other
    // road, a second dialog) supersedes the earlier one: its landing then says «replaced». r2 (law C): the earlier ends only
    // ONCE THE NEW ONE EXISTS — a begin that is refused leaves it running (the dialog says so) — except where the new one
    // needs what the earlier holds, its fixed loopback port: then the earlier ends and the new one binds the port.
    // The answer counts it (`superseded`) so the dialog says it once.
    let superseded = 0;
    const earlier = target ? [] : [...pendingFlows].filter(([id, q]) => !q.targetId && q.kind === mod.kind && !q.done && (flows.status(id) || {}).running).map(([id]) => id);
    const p = { flowId: null, kind: mod.kind, choice, rec, targetId: target ? target.id : null, tokenEnc: null, tokenMeta: null, done: false, ok: null, error: null, user: null, startedAt: now(), adapter: null, ref: ref || null };
    const memTokens = {
      read() {
        if (!p.tokenEnc) return { token: null, why: 'never-authenticated' };
        try { return { token: JSON.parse(box.dec(p.tokenEnc)), why: null }; } catch (e) { return { token: null, why: e && e.reason === 'key-unreadable:vault_locked' ? 'vault-locked' : `token-undecryptable: ${(e && e.message) || e}` }; }   // r2
      },
      async write(token, meta = {}) {
        // lane lark-consent-chain: a LATER page of a Connect's chain that lands after Connect made the account writes THE
        // ACCOUNT's token — through the account's own door (its identity, a cancel, the stop are judged there)
        if (p.connectedId) {
          const made = adapterRecords().adapters.find((x) => x.id === p.connectedId);
          if (!made) throw new ChannelError('auth-expired', `the account this sign-in connected (${p.connectedId}) is gone — nothing was written`, { retryable: false });
          return tokensFor(made).write(token, meta);
        }
        // verify r7: a consent cancelled meanwhile writes nothing; a consent naming nobody is refused here too
        // (verify r8: the engine's stop is a cancel too; the sentence says whether the TARGET keeps a sign-in)
        const c = (meta.consent && typeof meta.consent.cancelled === 'function' ? meta.consent.cancelled() : null) || (engineCtx.stopped ? 'shutdown' : null);
        if (c) throw new ChannelError('auth-expired', cancelledSentence(rec.label || rec.id, String(c), targetHolds(p)), { retryable: false, detail: { cancelled: String(c) } });
        const offered = identityOf(token);
        if (meta.consent && !Object.keys(offered).length) throw new ChannelError('forbidden', namelessSentence(rec.label || rec.id, 'the sign-in named no account'), { retryable: false, detail: { nameless: true } });
        // lane lark-consent-chain: a later page names the SAME person as the pages before it (the pending holds who they named)
        const mmChain = p.identity && Object.keys(p.identity).length ? identityMismatch(p.identity, offered) : null;
        if (mmChain) throw new ChannelError('forbidden', mismatchSentence(rec.label || rec.id, mmChain), { retryable: false, detail: { identityMismatch: mmChain } });
        p.tokenEnc = box.enc(JSON.stringify(token));
        p.identity = offered;   // verify r5: judged against the target's held identity when the rebind lands
        p.tokenMeta = { expiresAt: meta.expiresAt == null ? null : Number(meta.expiresAt), scopes: Array.isArray(meta.scopes) ? meta.scopes.slice() : [], user: meta.user || token.name || token.email || token.openId || null, refusedScopes: refusedScopesOf(meta.refusedScopes), morePending: morePendingOf(meta.morePending), morePendingScopes: pendingScopesOf(meta.morePendingScopes), nextPageCount: morePendingOf(meta.nextPageCount), morePendingPages: morePendingOf(meta.morePendingPages) };
      },
      async clear() { p.tokenEnc = null; p.tokenMeta = null; },
    };
    const memState = { read: () => ({}), write: async () => {} };
    p.adapter = registry.create(mod.kind, rec, { now, resolveIntegration: resolverFor(rec), fetch: fetchFn, log, tokens: memTokens, state: memState, oauth: flows, consent: consentDepsOf(mod.kind), onAuthDone: (_id, r) => onPendingDone(p, r), deliver, liveSessions, credentialKey: rec.credentialKey || null });
    let flow = await p.adapter.auth.begin({ origin, road });   // design 018: the browser's own origin rides the Slack state (the relay's way back); lane pod-oauth-callback: it decides the route vs the loopback, `road` = the person's last resort
    // r3 (item 5): a newer start went ahead while this begin hung — this one ends itself now, said; the newer one stands
    if (me && me.overtaken) {
      try { flows.cancel(flow.flowId, 'superseded'); } catch { /* ended either way */ }
      log.warn(`[channels] ${mod.kind}: a sign-in start answered after a newer one went ahead — it ended itself (superseded)`);
      throw httpErr(409, 'superseded', 'a newer sign-in of this kind started while this one waited — that one stands');
    }
    // r2 (law C): the new sign-in needs the fixed port an earlier one of its kind holds — that one ends, this one binds it
    if (flow && flow.refusal && flow.refusal.code === 'port-busy') {
      const holder = earlier.find((id) => { const s = flows.status(id); return s && s.running && s.mode === 'fixed' && s.listening && s.port === flow.port; });
      if (holder) { flows.cancel(holder, 'superseded'); superseded++; if (await flows.relisten(flow.flowId)) flow = { ...flow, ...flows.status(flow.flowId) }; }
    }
    p.flowId = flow.flowId;
    pendingFlows.set(p.flowId, p);
    for (const id of earlier) { const s = flows.status(id); if (s && s.running) { try { flows.cancel(id, 'superseded'); superseded++; } catch { /* the consent machine ends it at its own time */ } } }
    if (superseded) log.log(`[channels] ${mod.kind}: a new sign-in replaced ${superseded} earlier one${superseded > 1 ? 's' : ''} that had not finished`);
    noteChain(flow, origin, road);   // lane lark-consent-chain: a first page of a chain — its next pages ride this road
    return { flowId: p.flowId, kind: mod.kind, credentialKey: choice.credentialKey, flow: safeFlow(flow), ...(superseded ? { superseded } : {}) };
  }
  async function onPendingDone(p, r) {
    // verify r8: NOTHING is written after stop — the pending's durable write (applyRebind / Connect) is dropped
    if (engineCtx.stopped) { pendingFlows.delete(p.flowId); log.log(`[channels] ${p.targetId || p.kind}: a sign-in completed after the engine stopped — nothing is written after stop (${r && r.ok ? 'its consent is not applied' : (r && r.error) || 'the consent flow failed'}); sign in again after the restart`); return; }
    if (r && r.flowId && p.flowId && r.flowId !== p.flowId) return onChainPage(p, r);   // lane lark-consent-chain: a Connect's LATER page
    p.done = true;
    p.cancelled = (r && r.cancelled) || null;
    // verify r7: a flow cancelled mid-exchange is not a consent. verify r8: HERE the durable write is still ahead
    // (applyRebind / Connect), so a cancel the loopback carried beside ok:true — it arrived after the MEMORY write —
    // still wins; the record's own door is the opposite case (its write is the fact, `onAuthDone` reads ok as landed)
    p.ok = !!(r && r.ok) && !!p.tokenEnc && !p.cancelled;
    p.error = p.ok ? null : (p.cancelled && !(r && r.error) ? cancelledSentence(p.rec.label || p.targetId || p.kind, p.cancelled, targetHolds(p)) : String((r && r.error) || 'the consent flow failed'));
    p.user = (p.tokenMeta && p.tokenMeta.user) || (r && r.result && r.result.user) || null;
    if (p.targetId && r && r.cancelled === 'superseded') { pendingFlows.delete(p.flowId); log.log(`[channels] ${p.targetId}: an older re-authorize completed after a newer one and was refused — the newer sign-in stands`); return; }   // verify r7
    // lane lark-consent-chain: a rebind that landed goes on with its next page under the account's (new) client
    if (p.targetId) { const made = await applyRebind(p); return made ? chainNext(r, (o) => adapterFor(made).adapter.auth.begin(o)) : null; }
    if (p.ok) log.log(`[channels] ${p.kind}: signed in (${p.choice.credentialKey}) — waiting for Connect`);   // B-ae8c (r11934): never the person's address
    if (p.ok) { for (const q of landedBefore(p)) endLandedAsk(q, 'a newer sign-in of its type landed'); landedAskLater(p); }   // B-8edd: the newest landing is the one asked about
    else log.warn(`[channels] ${p.kind}: consent flow failed: ${p.error}`);
    // lane lark-consent-chain: a Connect's first page landed — its next page begins on the pending's own adapter (the account
    // is made by Connect, whenever the person presses it — before or after the later pages land)
    return p.ok ? chainNext(r, (o) => beginChainPage(p, o)) : null;
  }
  // ── lane lark-consent-chain (the owner 2026-10-23, on Lark's «另外 248 项权限»: 「不能一次性打开所有吗？」): ONE PRESS, EVERY PAGE ──
  // A vendor bounds one consent page (Lark: 200 scopes, a ~3 KB authorize URL), so every permission the app enabled is
  // several pages. The adapter cuts them (its flow carries `chain` {page, total}); when a page LANDS IN A TAB with
  // permissions still pending, the next page begins here over the SAME road and the tab is sent on to it (the landing
  // route / the loopback listener draw src/consent-road.js's chain page). A later page that does not land (the tab closed,
  // declined, its time ran out) is no failed sign-in: what the earlier pages granted stays (Lark's grants accumulate) and
  // the row counts the rest.
  /** flowId → {origin, road, last} of a chain page in flight (`last` = the permissions pending before it: a page that granted
   *  none ends the chain — a page is never asked twice). */
  const chainRoads = new Map();
  const CHAIN_ROADS_MAX = 64;
  /** flowId → the pending of a Connect's LATER page (begun on the pending's own adapter). */
  const chainPending = new Map();
  function noteChain(flow, origin, road, last = Infinity) {
    if (!(flow && flow.flowId && flow.chain && flow.chain.page < flow.chain.total)) return;
    chainRoads.set(flow.flowId, { origin: origin || null, road: road || null, last });
    while (chainRoads.size > CHAIN_ROADS_MAX) chainRoads.delete(chainRoads.keys().next().value);
  }
  /** A page of a chain past its first (`r` = the consent machine's report of its end). */
  const laterPage = (r) => { const s = r && r.flowId ? flows.status(r.flowId) : null; return !!(s && s.chain && s.chain.page >= 2); };
  /** THE NEXT PAGE: a chain page that landed in a TAB (`r.tab` — a paste-back is never chained) with permissions still
   *  pending begins the next one on `begin` and answers it for the tab (`{next: {url, page, total}}`), else null. */
  async function chainNext(r, begin) {
    const road = r && r.flowId ? chainRoads.get(r.flowId) : null;
    if (road) chainRoads.delete(r.flowId);
    const st = road ? flows.status(r.flowId) : null;
    const at = st && st.chain;
    if (!at || !r.ok || !r.tab || at.page >= at.total || engineCtx.stopped) return null;
    const more = morePendingOf(r.result && r.result.morePending);
    if (!more) return null;
    if (!(more < road.last)) { log.warn(`[channels] ${r.id}: page ${at.page}/${at.total} of the sign-in granted none of the permissions it asked — the chain stops (a page is never asked twice); ${more} stay for a later Re-authorize`); return null; }
    let flow;
    try { flow = await begin({ origin: road.origin, road: road.road, chain: { page: at.page + 1, total: at.total } }); }
    catch (e) { log.warn(`[channels] ${r.id}: page ${at.page + 1}/${at.total} of the sign-in could not start (${(e && e.message) || e}) — ${more} permissions stay for a later Re-authorize`); return null; }
    // a page whose own callback cannot listen (the fixed loopback port held elsewhere) is never sent to: its consent would
    // land where nobody hears it — ended, said, the rest counted on the row
    if (flow && flow.refusal) { flows.cancel(flow.flowId, 'cancelled'); chainPending.delete(flow.flowId); log.warn(`[channels] ${r.id}: page ${at.page + 1}/${at.total} of the sign-in cannot listen for its answer (${flow.refusal.message || flow.refusal.code}) — the chain stops; ${more} permissions stay for a later Re-authorize`); return null; }
    noteChain(flow, road.origin, road.road, more);
    log.log(`[channels] ${r.id}: page ${at.page}/${at.total} of the sign-in landed — page ${flow && flow.chain ? flow.chain.page : at.page + 1}/${flow && flow.chain ? flow.chain.total : at.total} opens in the same tab (${more} permissions to go)`);
    if (!engineCtx.stopped) notify([]);
    return flow && flow.consentUrl && flow.chain ? { next: { url: flow.consentUrl, page: flow.chain.page, total: flow.chain.total } } : null;
  }
  /** A Connect's later page, on the pending's own adapter (its tokens: the pending's, or the account Connect made). */
  async function beginChainPage(p, o) {
    const flow = await p.adapter.auth.begin(o);
    chainPending.set(flow.flowId, p);
    return flow;
  }
  /** …its end: a page that did not land changes nothing; one that landed after Connect is the account's (its done path —
   *  re-judged, a pass, its next page on the account's adapter); before Connect the pending holds the fuller token. */
  async function onChainPage(p, r) {
    chainPending.delete(r.flowId);
    if (!(r && r.ok)) { chainRoads.delete(r.flowId); log.log(`[channels] ${p.connectedId || p.kind}: a later page of the sign-in ended without its consent (${(r && (r.cancelled || r.error)) || 'not granted'}) — the pages granted before it stand`); if (!engineCtx.stopped) notify([]); return null; }
    if (p.connectedId) return onAuthDone(p.connectedId, r);
    return chainNext(r, (o) => beginChainPage(p, o));
  }
  /** A Connect's later pages still running for the account it made — ended with the account's own sign-in verbs. */
  function cancelChainOf(recId) {
    for (const [id, p] of chainPending) if (p.connectedId === recId) { flows.cancel(id, 'cancelled'); chainPending.delete(id); chainRoads.delete(id); }
  }
  /** The chain an account's sign-in is walking: `{page, total}` of its running page, or null (the row's «第 2/3 页»). */
  function consentChainOf(recId) {
    let st = flows.runningFor(recId);
    if (!(st && st.chain)) for (const [id, p] of chainPending) { if (p.connectedId !== recId) continue; const s = flows.status(id); if (s && s.running && s.chain) { st = s; break; } }
    return st && st.running && st.chain ? { page: st.chain.page, total: st.chain.total } : null;
  }
  /** The switched-client re-authorize LANDS: client + token in ONE write. */
  async function applyRebind(p) {
    pendingFlows.delete(p.flowId);
    const rec = adapterRecords().adapters.find((x) => x.id === p.targetId);
    if (!rec) { log.warn(`[channels] ${p.targetId}: re-authorize finished for an account that is gone`); return; }
    if (!p.ok) {
      await store.adapters.update(() => { rec.lastAuthError = p.error; rec.lastAuthAt = now(); });
      log.warn(`[channels] ${rec.id}: re-authorize under ${p.choice.credentialKey} failed: ${p.error} — the account keeps its client and token`);
      if (rec.signinDead && !engineCtx.stopped) await speakSignin(rec, 'consent-unfinished', { reassert: true, vendorWords: String(p.error || '') });   // lane channel-reauth-visible
      if (!engineCtx.stopped) notify([]);
      return;
    }
    // verify r5 (credential): a rebind whose consent names ANOTHER identity than the account's keeps client and token
    // (r6: the held identity read off the token the record holds; a consent naming nobody onto a held identity refused)
    const held = heldIdentity(rec, tokensFor(rec).read().token);
    const offered = p.identity || {};
    const mm = identityMismatch(held, offered) || (Object.keys(held).length && !Object.keys(offered).length ? { nameless: true } : null);
    if (mm) {
      const s = mm.nameless ? namelessSentence(rec.label || rec.id, 'the sign-in named no account') : mismatchSentence(rec.label || rec.id, mm);
      p.ok = false; p.error = s;   // slack-workspace-app verify r1: the pending says it too (the GET landing page / a paste-back answer read it — they said "connected" over this refusal)
      await store.adapters.update(() => { rec.lastAuthError = s; rec.lastAuthAt = now(); });
      log.warn(`[channels] ${rec.id}: re-authorize under ${p.choice.credentialKey} refused: ${s} — the account keeps its client and token`);
      if (rec.signinDead && !engineCtx.stopped) await speakSignin(rec, 'consent-unfinished', { reassert: true, vendorWords: s });   // lane channel-reauth-visible
      if (!engineCtx.stopped) notify([]);
      return;
    }
    let learned = null;
    await store.adapters.update(() => {
      rec.credentialKey = p.choice.credentialKey;
      if (p.choice.credential) rec.credential = p.choice.credential; else delete rec.credential;
      rec.auth = { ...(rec.auth || {}), tokenEnc: p.tokenEnc, expiresAt: p.tokenMeta.expiresAt, scopes: p.tokenMeta.scopes, user: p.tokenMeta.user || (rec.auth && rec.auth.user) || null, updatedAt: now(), scopesAt: now(), refusedScopes: p.tokenMeta.refusedScopes || [], morePending: p.tokenMeta.morePending || 0, morePendingScopes: p.tokenMeta.morePendingScopes || [], nextPageCount: p.tokenMeta.nextPageCount || 0, morePendingPages: p.tokenMeta.morePendingPages || 0 };
      // lane slack-grid-identity: the one stamp rule, as at the token door — an organisation the consent names is learned once
      const st = stampIdentity(rec.identity, p.identity);
      if (st.changed) rec.identity = st.identity;
      if (st.learned) { learned = st.learned; rec.lastAuthNote = { code: 'enterprise-learned', at: now() }; } else delete rec.lastAuthNote;
      rec.lastAuthError = null; rec.lastAuthAt = now();
      if (rec.lastPass && rec.lastPass.ok === false) rec.lastPass = null;   // lane lark-signin-dialog: as at the record's own door (onAuthDone)
    });
    if (learned) log.log(`[channels] ${rec.id}: the sign-in names the organisation ${learned} the account's identity did not — the same account; its identity learned it`);
    dropLive(rec.id, 'client switched');   // B-c756's sibling: the adapter below is made afresh — adapterFor's ONE DOOR judges its people memo
    log.log(`[channels] ${rec.id}: re-authorized under ${rec.credentialKey}`);   // B-ae8c (r11934): the account by its row id, never the person's address
    const e = adapterFor(rec);
    await refreshAuth(e);
    e.failures = 0; e.nextAt = 0; e.rateStrikes = 0; e.backoffKind = null;
    await retractFailure(rec);
    if (rec.signinDead || rec.signinVerifying) await landSignin(rec);   // lane lark-refresh-stall R5 r2: as at the record's own door (onAuthDone) — «signed in — verifying» (r3: a verifying record re-dated)
    await rejudgeConvCaps(rec, 're-authorized');   // inc-muk9jj0j-rel3: every conversation, BEFORE the one whole digest
    clientSwapCheck().catch(() => {});   // B-166e part 2 (1): one fewer on a preset's old client (never awaited: the landing does not wait on it)
    if (!engineCtx.stopped) notify([]);
    if (!engineCtx.stopped) pass(rec.id, { force: true }).catch((err) => log.warn('[channels] pass after re-authorize failed:', err && err.message));
    if (!engineCtx.stopped && engineCtx.timer) syncPushLanes().catch(() => {});
    return rec;   // lane lark-consent-chain: the rebind landed (its next page rides the account)
  }
  /** lane gmail-connect-wall: the road a dialog may ASK — 'loopback' (the copy-the-address way) or 'fixed' (a silent Google
   *  preset's other loopback) — src/consent-road.js ASKED_ROADS; anything else = the verdict's own. */
  // r2 (law E4): anything else that is SAID is refused by name — never silently the verdict's own
  const askedRoad = (r) => { if (r == null || r === '') return null; if (ROADS_ASKED.includes(r)) return r; throw httpErr(400, 'bad-road', `there is no sign-in road «${String(r).slice(0, 20)}» — ask ${ROADS_ASKED.join(' or ')}, or nothing`); };
  /** START a consent for an account that does not exist yet:
   *  `{kind, clientPreset | credentialKey | clientId + clientSecret |
   *  credential, options?}` → `{flowId, url, flow}`. */
  async function startOAuth(input = {}) {
    const mod = connectableFor(String(input.kind || input.backend || ''));
    normalizeOptions(mod, input.options, {});   // verify r2: a body refused on its options never opens a mount's secret (judged again, on the record, in beginPending)
    const choice = clientChoice(mod, input);
    // lane gmail-connect-wall r4 (the tidy's last word): `ref` = the PAGE that started it (an opaque random id the dialog's page
    // makes once) — a status answer carries it, so a closing dialog ends what ITS page started even when an answer never came
    const ref = typeof input.ref === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(input.ref) ? input.ref : null;
    const r = await beginPending(mod, choice, { options: input.options, origin: typeof input.origin === 'string' ? input.origin : null, road: askedRoad(input.road), ref });
    await auditMountCopy(choice, mod);
    return withMount({ ...r, url: r.flow && r.flow.consentUrl }, choice);   // verify r3: the answer names the client copied
  }
  function pendingOrThrow(flowId, kind = null) {
    sweepPending();
    const p = flowId ? pendingFlows.get(String(flowId)) : latestPending(kind);
    if (!p || p.targetId) throw httpErr(404, 'no-flow', 'no sign-in in progress — start one with the account dialog\'s sign-in button');
    return p;
  }
  /** STATUS: `token` is the FLOW ID once the sign-in succeeded — the handle
   *  the shared consent block writes into its field and the dialog submits
   *  with Connect (the storage block's contract); never a credential. */
  function oauthStatus(flowId = null, { kind = null } = {}) {
    const p = pendingOrThrow(flowId, typeof kind === 'string' && kind ? kind : null);   // lane gmail-connect-wall: `?kind=` — a reopened dialog's own
    const st = flows.status(p.flowId);
    const cancelled = st && st.cancelled ? st.cancelled : null;
    return {
      flowId: p.flowId, kind: p.kind, credentialKey: p.choice.credentialKey,
      running: !p.done && !!(st && st.running), done: p.done, ok: p.done ? p.ok : null,
      // verify r4: an end that is the consent machine's own act (the timeout, the cap) carries ITS sentence on the flow;
      // a flow the machine no longer knows (retired under this record) is SAID too, never a wordless stop
      error: p.error || (cancelled && !p.done ? ((st && st.error) || `the sign-in was ${cancelled === 'timeout' ? 'not finished in time' : cancelled}`) : (!p.done && !st ? 'the sign-in is no longer running — sign in again' : null)),
      user: p.user, flow: safeFlow(st), token: p.done && p.ok ? p.flowId : null, ref: p.ref || null,
    };
  }
  /** lane gmail-connect-wall: CANCEL a sign-in that runs before its account exists — the dialog's one-press Cancel, and its
   *  close for a road that cannot finish without it (a loopback: the paste box is in the dialog). `{flowId}` (required) →
   *  `{flowId, cancelled}` (false = it had already ended: nothing to do). The landing of a cancelled one says «cancelled». */
  function oauthCancel(flowId = null) {
    if (!flowId || typeof flowId !== 'string') throw httpErr(400, 'no-flow', 'name the sign-in to cancel (its flowId)');
    const p = pendingOrThrow(flowId);
    const st = flows.status(p.flowId);
    const was = !!(st && st.running);
    if (was) { flows.cancel(p.flowId, 'cancelled'); log.log(`[channels] ${p.kind}: a sign-in that had not finished was cancelled from its dialog`); }
    return { flowId: p.flowId, cancelled: was };
  }
  /** lane dc-channels-consent: the landing PAGE of `kind` — its consent row's `landing.landingHtml(r)`, or null (an
   *  account type whose consent never lands here: the route answers 404 by name). */
  function consentLandingOf(kind) { const row = consentRowOf(String(kind || '')); return row && row.landing ? row.landing.landingHtml : null; }
  /** design 018: THE LANDING ROUTE (`GET /api/channels/oauth/cb/:kind?code&state[&error]`) — the browser the vendor (or
   *  its relay page) sent back. The state is judged FIRST by `kind`'s declared row (shape, this boot's HMAC, its age), then
   *  the flow it names must be a running consent of `kind`, found by the WHOLE state (oauth-loopback `finishByState`): a
   *  code is exchanged at most once. A kind with no landing row is `wrong-flow`. → `{ok, why, user, error}` — never the
   *  code, the state or a secret; refusals in the row's closed list + used. */
  async function oauthLanding({ kind, code = null, state = null, error = null } = {}) {
    const row = consentRowOf(String(kind || ''));
    if (!row || !row.landing) { log.warn(`[channels] ${String(kind).slice(0, 20)}: a consent landing for an account type that declares none (wrong-flow)`); return { ok: false, why: 'wrong-flow', user: null, error: null }; }
    const v = row.landing.stateVerdict(state, { sign: signState, now: now(), ttlMs: PENDING_FLOW_TTL_MS });
    if (!v.ok) { log.warn(`[channels] ${String(kind).slice(0, 20)}: a consent landing was refused (${v.why})`); return { ok: false, why: v.why, user: null, error: null }; }
    const st = flows.status(v.parts.flowId);
    const p = pendingFlows.get(v.parts.flowId) || chainPending.get(v.parts.flowId) || null;   // lane lark-consent-chain: a Connect's later page
    const owner = p ? p.kind : (st ? ((adapterRecords().adapters.find((r) => r.id === st.id) || {}).kind || null) : null);
    if (!st || owner !== kind) { log.warn(`[channels] ${String(kind).slice(0, 20)}: a consent landing named no running ${String(kind).slice(0, 20)} sign-in (wrong-flow)`); return { ok: false, why: 'wrong-flow', user: null, error: null }; }
    const r = await flows.finishByState(state, code, { error });
    // verify r1: the exchange landed but the pending's own step refused it (a re-point onto ANOTHER Slack person /
    // workspace: applyRebind keeps the record's client + token) — the page says that refusal, never "connected"
    const refused = !!r.ok && !!p && p.ok === false;
    const ok = !!r.ok && !refused;
    if (!ok) log.warn(`[channels] ${st.id}: a consent landing ended ${refused ? 'refused' : (r.why || 'failed')}`);
    // slack-landing-nologin verify r1: the page is COOKIE-FREE (2.369.214) and the browser holding the state may be a
    // stranger's — a re-authorize's refusal names the account it guards (its label, the HELD Slack identity beside the
    // offered one), so a landing on an EXISTING account's flow says fixed words; the owner's window keeps the sentence
    const onRecord = p ? !!p.targetId : true;
    // lane lark-consent-chain: THE SIGNED STATE says this page is one of a chain with pages after it — the next page the engine
    // began (r.next) goes back with the page, which sends this tab on; a declined later page keeps its place (`chain`)
    const chain = v.parts.chain || null;
    const next = ok && chain && chain.page < chain.total && r.next ? r.next : null;
    return { ok, why: ok ? null : (refused ? 'failed' : (r.why || 'failed')), user: ok && r.result ? (r.result.user || null) : null, error: ok ? null : (onRecord ? 'the account was not changed — the VibeSpace window where you pressed Re-authorize says why' : (refused ? (p.error || 'the sign-in was refused') : (r.error || null))), next, chain };
  }
  /** PASTE-BACK for a pending flow: the redirect URL the browser landed on. design 017: `box` = which box of a
   *  stepped paste card it came from; a STEP that landed (`step`) answers its public facts and NO token — the sign-in
   *  is not finished; a refusal carries its closed `why` (`detail.code`) for the card's words. */
  async function oauthCallback({ url, flowId = null, box = null } = {}) {
    const p = pendingOrThrow(flowId);
    if (!url || typeof url !== 'string') throw httpErr(400, 'bad-request', 'url is required (the redirect URL your browser landed on)');
    let r;
    try { r = await p.adapter.auth.finish(p.flowId, url, { box: typeof box === 'string' ? box : null }); }
    catch (e) {
      if (e && e.status) throw e;
      const err = httpErr(400, (e && e.code) || 'bad-callback', String((e && e.message) || e));
      if (e && e.detail && typeof e.detail.why === 'string') err.detail = { code: e.detail.why };
      throw err;
    }
    if (r && r.ok && r.step) return { ok: true, error: null, flowId: p.flowId, step: r.step, stepFacts: r.stepFacts || null, user: null, token: null };
    const ok = !!(r && r.ok) && p.ok !== false;
    return { ok, error: ok ? null : ((r && r.error) || p.error || 'the consent flow failed'), why: ok ? null : ((r && r.why) || null), flowId: p.flowId, user: p.user, token: ok ? p.flowId : null };
  }

  /** 主开发 r17882: A CONNECT THAT CAME TO NOTHING GIVES THE SIGN-IN BACK — it took it, and something behind that refused before the record stood: it waits again in its place (the starts' order), for its own time and with its ask, and
   *  the person presses Connect again. (Where the record stands and its write alone failed, the account is there: speakUnsaved.) */
  function signInBack(p) {
    p.spent = false;
    const later = [...pendingFlows].filter(([, q]) => q.startedAt > p.startedAt);
    pendingFlows.set(p.flowId, p); for (const [id, q] of later) { pendingFlows.delete(id); pendingFlows.set(id, q); }
    if (!p.askItem) landedAskLater(p);
    sweepPending();
  }
  /** CONNECT (r4): with `flowId` — THE account dialog's Connect — the record
   *  is CREATED here from a finished sign-in: its client is the flow's (a
   *  body naming another is `400 flow-client-mismatch`), its token the one
   *  that flow minted, `{name, options}` from the dialog; the flow is taken
   *  ONCE. Without `flowId` — the pre-r4 wizard path — a record is minted
   *  (always with `newAccount`, or when the type has none yet) under the
   *  choice (`cluster:<k>` / `custom` + credential; omitted = the row's
   *  pick) and its consent begins; without `newAccount` on a type that has
   *  an account, the FIRST account is re-authorized. */
  async function connect(kind, input = {}) {
    const b = input && typeof input === 'object' ? input : {};
    const mod = connectableFor(kind);
    if (b.flowId) { const p = pendingFlows.get(String(b.flowId)); try { return await connectFromFlow(mod, b); } catch (e) { if (p && p.spent) signInBack(p); throw e; } }
    const recs = adapterRecords();
    const existing = recs.adapters.filter((r) => r.kind === kind);
    if (!b.newAccount && existing.length) return reauthorize((existing.find((r) => r.id === kind) || existing[0]).id, b);
    // THE CREDENTIAL QUESTION IS ASKED BEFORE A RECORD EXISTS (the r2 ④
    // rule): a record nobody can connect is never minted.
    normalizeOptions(mod, b.options, {});   // verify r2: the options first — a body refused on them never opens a mount's secret
    const choice = clientChoice(mod, b);
    { const g = grantsStoreRefusal(); if (g) throw g; }   // r14105 W4: by the store's own name, before a record or a consent begins
    const tb0 = await takeBackOf(mod, null);   // r13977 K2: no identity yet on this road — only the ids whose folder holds an archive, avoided
    const avoid0 = { adapters: [...adapterRecords().adapters, ...tb0.avoid.map((id) => ({ id }))] };
    const rec = newRecord(mod, { id: mintAdapterId(kind, avoid0, { bare: !tb0.unread }), credentialKey: choice.credentialKey });   // r14065 V1: an unread listing never hands out the bare kind
    await clearIdGrants(rec, mod, avoid0, !tb0.unread);   // r13977 K1 (b): the id carries no grant an earlier account left
    freshPeople(rec);   // B-c756: …and no people memo an earlier account left (dropped BEFORE the live adapter below reads it)
    if (choice.credential) rec.credential = choice.credential;
    rec.options = normalizeOptions(mod, b.options, rec.options);
    if (b.name) rec.label = cleanLabel(b.name) || rec.label;
    assertResolvable(mod, rec);
    const e = adapterFor(rec);
    let flow;
    try { flow = await e.adapter.auth.begin(); noteChain(flow, null, null); }
    catch (err) { dropLive(rec.id, 'connect refused'); paceCarry.delete(rec.id); throw err; }   // a refused begin on a fresh record leaves nothing behind (not even its ghost bucket)
    await store.adapters.update((a) => { a.adapters.push(rec); });
    const joined = await joinedNote(rec.id);
    await auditMountCopy(choice, mod, rec.id);
    notify([]);
    return withMount({ adapter: adapterView(rec), flow: safeFlow(flow), ...joined }, choice);
  }
  async function connectFromFlow(mod, b) {
    sweepPending();
    const p = pendingFlows.get(String(b.flowId));
    if (!p || p.targetId) throw httpErr(404, 'no-flow', 'no finished sign-in with that id — sign in again from the account dialog');
    if (p.kind !== mod.kind) throw httpErr(400, 'flow-kind-mismatch', `that sign-in was for ${p.kind}, not ${mod.kind}`);
    // verify r4: a sign-in that is neither finished nor running any more (ended under this record, or retired by the
    // machine) is refused as ENDED, by its own sentence — not as "not finished yet"
    const live = flows.status(p.flowId);
    if (!p.done && !(live && live.running)) throw httpErr(409, 'flow-failed', `the sign-in ended before it finished: ${(live && (live.error || live.cancelled)) || 'it is no longer running'} — sign in again`);
    if (!p.done) throw httpErr(409, 'flow-not-done', 'the sign-in has not finished yet — approve access on the sign-in page (or paste the redirect URL back) first');
    if (!p.ok) throw httpErr(409, 'flow-failed', `the sign-in failed: ${p.error || 'unknown'} — sign in again`);
    // verify r2: EVERY refusal that needs neither a key nor the flow comes first — the options are
    // judged before the flow is taken (a Connect refused for a bad option used to CONSUME the finished
    // sign-in: the next Connect answered no-flow and the consent had to be run again)
    const options = normalizeOptions(mod, b.options, p.rec.options);
    // 2.369.195: Connect naming the SAME storage mount the sign-in began with IS the flow's client
    // (the copy the consent ran under) — never re-read, so a mount edited or removed meanwhile cannot
    // turn a finished sign-in into a refusal; another mount is resolved and compared like any client
    // (verify r1: the ONE-client rule is asked here too — a stale preset / custom field beside the mount is refused, never ignored)
    const sameMount = namesMount(b) && !!p.choice.fromMount && p.choice.fromMount.mountId === b.fromMount;
    const mismatch = (now_) => httpErr(400, 'flow-client-mismatch', `that sign-in ran under ${p.choice.fromMount ? `the client of storage mount "${p.choice.fromMount.name}"` : p.choice.credentialKey}; the dialog now names ${now_} — a token is bound to the client it was issued under, so sign in again under the new client`);
    let named = null;
    if (!sameMount && namesMount(b)) {
      // verify r2: ANOTHER mount is compared BY ID first (the key-less read) — a mount whose id is not the
      // flow's client is refused with nothing decrypted, and the refusal names the mismatch, never the
      // other mount's key state (an undecryptable other mount used to answer `mount-secret-undecryptable`)
      const h = mountHead(mod, b.fromMount);
      if (p.choice.credentialKey !== CUSTOM_KEY || String(h.clientId) !== String(p.choice.credential.appId)) throw mismatch(`the client of storage mount "${h.name}"`);
      named = clientFromMount(mod, b.fromMount);   // the same id: the secrets are compared (needs the key)
    } else if (!sameMount) named = clientChoice(mod, b, { allowDefault: false });
    if (named && (named.credentialKey !== p.choice.credentialKey || (named.credentialKey === CUSTOM_KEY && (String(named.credential.appId) !== String(p.choice.credential.appId) || box.dec(named.credential.appSecretEnc) !== box.dec(p.choice.credential.appSecretEnc))))) {
      throw mismatch(named.fromMount ? `the client of storage mount "${named.fromMount.name}"` : named.credentialKey);
    }
    { const g = grantsStoreRefusal(); if (g) throw g; }   // 主开发 r14105 W4: the grants store judged BEFORE the finished sign-in is spent (kept for another try)
    pendingFlows.delete(p.flowId); p.spent = true;   // taken ONCE — after every refusal above; one that comes behind it gives it back (signInBack), till the record stands
    // B-5ab4 (主开发 r13975): THE TAKE-BACK — a kind whose row takes back (caps.archiveTakeBack) asks the cold store for an archive an
    // earlier link of THIS mailbox left with no record: the same kind, the owner mark of the identity the vendor stated at THIS
    // consent (p.identity — never a stamp, a name or a label), no live record on its id, its manifest whole. The new record TAKES
    // that id (nothing rewritten, nothing re-salted): its archive's totals from the manifest, the earlier link's time to re-bind
    // once (the store's ready). Of two, the one holding the most threads; the rest stay held, said on the card
    const tb = await takeBackOf(mod, p), back = tb.back;
    const recs = adapterRecords();
    const backOk = !!back && !recs.adapters.some((r) => r.id === back.acct);
    // r13977 K2: a PLAIN mint never hands another mailbox an id whose folder holds an archive (of any owner)
    const avoid = { adapters: [...recs.adapters, ...tb.avoid.filter((id) => !(backOk && id === back.acct)).map((id) => ({ id }))] };
    const rec = newRecord(mod, { id: backOk ? back.acct : mintAdapterId(mod.kind, avoid, { bare: !tb.unread }), credentialKey: p.choice.credentialKey });   // r14065 V1: an unread listing never hands out the bare kind (the orphan there stays an orphan)
    if (tb.unread) rec.coldTakeBackUnread = { at: now() };   // r13977 K5: an earlier archive may stand and was not read now — said on the card
    if (backOk) { rec.linkedAt = now(); rec.archive = { next: back.next, bytes: back.bytes, takenFrom: back.linkedAt }; rec.coldTakenBack = { at: rec.linkedAt, bytes: back.bytes, threads: back.threads, heldOthers: back.others.map((o) => ({ bytes: o.bytes, threads: o.threads })) }; }
    await clearIdGrants(rec, mod, avoid, !tb.unread);   // r13977 K1 (b): the id carries no grant an earlier account left (a refusal: a fresh id, nothing taken back)
    freshPeople(rec);   // B-c756: …and no people memo an earlier account left — unless this is the same mailbox's take-back (kept)
    const peopleAt = rec.id;   // B-c756: an id re-minted at the save below drops its memo too
    if (p.choice.credential) rec.credential = p.choice.credential;
    rec.options = options;
    if (b.name) rec.label = cleanLabel(b.name) || rec.label;
    rec.auth = { tokenEnc: p.tokenEnc, expiresAt: p.tokenMeta.expiresAt, scopes: p.tokenMeta.scopes, user: p.tokenMeta.user || null, updatedAt: now(), refusedScopes: p.tokenMeta.refusedScopes || [], morePending: p.tokenMeta.morePending || 0, morePendingScopes: p.tokenMeta.morePendingScopes || [], nextPageCount: p.tokenMeta.nextPageCount || 0, morePendingPages: p.tokenMeta.morePendingPages || 0 };
    if (p.identity && Object.keys(p.identity).length) rec.identity = { ...p.identity };   // verify r5: whose account this record is, from its first consent
    rec.lastAuthAt = now();
    // lane lark-consent-chain: a later page still walking — in the SAME synchronous step the account is made, it takes the
    // pending's newest token and becomes where the later pages write (memTokens forwards to the account's own door)
    const chained = [...chainPending.values()].includes(p);
    // B-574d: another record took the id meanwhile ⇒ a fresh one, its rows off the disk too (clearIdGrants), and the save is made again: never two waits inside this one
    for (let n = 0, taken = true; taken; n++) {
    if (n) { if (n > 16) throw httpErr(500, 'grants-not-cleared', `no free id was found for ${mod.kind} — nothing was connected`); const all = { adapters: [...adapterRecords().adapters, ...tb.avoid.map((id) => ({ id }))] }; rec.id = mintAdapterId(mod.kind, all, { bare: !tb.unread }); delete rec.archive; delete rec.coldTakenBack; await clearIdGrants(rec, mod, all, !tb.unread); }
    try { await store.adapters.update((a) => { taken = a.adapters.some((r) => r.id === rec.id); if (taken) return; if (chained) { Object.assign(rec.auth, { tokenEnc: p.tokenEnc, expiresAt: p.tokenMeta.expiresAt, scopes: p.tokenMeta.scopes, morePending: p.tokenMeta.morePending || 0, morePendingScopes: p.tokenMeta.morePendingScopes || [], nextPageCount: p.tokenMeta.nextPageCount || 0, morePendingPages: p.tokenMeta.morePendingPages || 0 }); p.connectedId = rec.id; } a.adapters.push(rec); }); } catch (err) { if (!adapterRecords().adapters.includes(rec)) throw err; speakUnsaved(rec, err, { fresh: true }); }   // int349: the newest page's counts too (channel-row-notices' row); r17882: the account stands and its write failed: it works, and For you says that it is not saved
    }
    p.spent = false;
    endLandedAsk(p, 'it was connected');   // B-8edd: and every older landed sign-in of its type — the person chose this one
    for (const q of landedBefore(p)) endLandedAsk(q, 'a newer sign-in of its type was connected');
    if (rec.id !== peopleAt) freshPeople(rec);   // B-c756: the id re-minted at the save (another record took it meanwhile) — its memo dropped too
    if (rec.coldTakeBackUnread) log.warn(`[channels] ${rec.id}: the earlier archives were not read in time at its link (take-back-unread) — nothing taken back, any stays held`);   // r13977 K5: the id and a code word
    if (rec.coldTakenBack) log.log(`[channels] ${rec.id}: an earlier link's archive is taken back (take-back${rec.coldTakenBack.heldOthers.length ? `; ${rec.coldTakenBack.heldOthers.length} more held` : ''})`);   // r13975 (C): the account by its id, the verdict by a code word
    // 主开发 r14065 V2: THE READER THIS LINK's LISTING STARTED ENDED WITH THE LISTING (no account needed it then: the doors' release). The
    // record now holds the taken-back archive, so the store is started by the engine's own rule (a mail record whose archive exists) and
    // the archive is served at once — never only at a walk press or the next start
    if (rec.coldTakenBack) { try { coldStartOwed(); } catch { } }
    const joined = await joinedNote(rec.id);
    const e = adapterFor(rec);
    await refreshAuth(e);
    log.log(`[channels] ${rec.id}: connected (${rec.credentialKey})`);   // B-ae8c (r11934): the account by its row id, never the person's address
    notify([]);
    if (!engineCtx.stopped) pass(rec.id, { force: true }).catch((err) => log.warn('[channels] pass after connect failed:', err && err.message));
    if (!engineCtx.stopped && engineCtx.timer) syncPushLanes().catch(() => {});
    return withMount({ adapter: adapterView(rec), flow: null, ...joined }, p.choice);   // verify r3: which mount's client this account was minted under
  }
  /** RE-AUTHORIZE one ACCOUNT by its adapter id (the mount semantics, r4
   *  §2.4): the SAME client ⇒ its consent begins under it (a custom client
   *  with the same id and a new secret replaces the secret first); a
   *  DIFFERENT client IS a re-authorization under it — the consent runs as a
   *  pending flow and the account's client AND token are replaced together
   *  when it lands (`rebind:true`). The pre-r4 `credential-bound` refusal is
   *  gone: switching the client is exactly what this verb is for. A legacy
   *  record with no key is stamped by `credentialKeyEvidence` first. */
  async function reauthorize(adapterId, input = {}) {
    const rec = recordOrThrow(adapterId);
    const mod = connectableFor(rec.kind);
    const choice = ownCustomChoice(rec, input) || clientChoice(mod, input, { allowDefault: false });
    const origin = typeof input.origin === 'string' ? input.origin : null;
    const road = askedRoad(input.road);   // lane pod-oauth-callback: the person's last resort (lane gmail-connect-wall: or a preset's fixed address)
    if (!choice && !rec.credentialKey && !(rowOf(mod) && rowOf(mod).signin === 'paste')) {   // design 018: a key-less Slack account IS the paste rung — never stamped with a preset
      const ev = credentialKeyEvidence(rec, mod);
      if (ev.key) await store.adapters.update(() => { rec.credentialKey = ev.key; });
    }
    if (rec.enabled === false) { await store.adapters.update(() => { rec.enabled = true; heldLookNow(); }); clientSwapCheck().catch(() => {}); }   // B-166e part 2 (1): enabled again by the re-authorize door — counted at once; row B-96a4: and what was kept for it looked at, as at setEnabled
    cancelChainOf(rec.id);   // lane lark-consent-chain: a newer press is the sign-in (a Connect's later pages end)
    if (choice && !sameClient(rec, choice)) {
      const r = await beginPending(mod, choice, { target: rec, origin, road });
      await auditMountCopy(choice, mod, rec.id);
      await store.adapters.update(() => { rec.lastAuthError = null; });
      notify([]);
      return withMount({ adapter: adapterView(rec), flow: r.flow, rebind: true, credentialKey: choice.credentialKey }, choice);
    }
    if (choice && choice.credentialKey === CUSTOM_KEY) await store.adapters.update(() => { rec.credential = choice.credential; });   // same id, the secret replaced in place
    await auditMountCopy(choice, mod, rec.id);
    if (rec.credentialKey === OWN_KEY) await inlineLegacyClient(rec);
    const e = adapterFor(rec);
    assertResolvable(mod, rec);
    const flow = await e.adapter.auth.begin({ origin, road });
    noteChain(flow, origin, road);   // lane lark-consent-chain: the first page of a chain
    await store.adapters.update(() => { rec.lastAuthError = null; });
    notify([]);
    return withMount({ adapter: adapterView(rec), flow: safeFlow(flow) }, choice);
  }
  function recordOrThrow(adapterId) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) { const err = new Error(`no such adapter '${adapterId}'`); err.status = 404; err.code = 'no-such-adapter'; throw err; }
    return rec;
  }
  /** What the wire may carry about a running flow: never the `state`
   *  secret, never the exchange result. */
  function safeFlow(st) {
    if (!st) return null;
    return { flowId: st.flowId, mode: st.mode, running: !!st.running, done: !!st.done, ok: st.ok, error: st.error || null, why: st.why || null, cancelled: st.cancelled || null, step: st.step || null, stepFacts: st.stepFacts && typeof st.stepFacts === 'object' ? { ...st.stepFacts } : null, consentUrl: st.consentUrl, redirectUri: st.redirectUri, road: st.road || null, other: st.other || null, port: st.port, listening: !!st.listening, refusal: st.refusal || null, pasteBack: true, startedAt: st.startedAt, expiresAt: st.expiresAt, optional: Array.isArray(st.optional) ? st.optional.slice() : [], narrowed: Array.isArray(st.narrowed) ? st.narrowed.slice() : null, groups: Array.isArray(st.groups) ? st.groups.map((g) => (Array.isArray(g) ? g.slice() : [])) : [], nextNarrow: Array.isArray(st.nextNarrow) ? st.nextNarrow.slice() : null,
      // lane lark-consent-chain: this page's place in a chain; ADDENDUM 1: where its scopes came from (the narrowing row's verdict)
      chain: st.chain && typeof st.chain === 'object' ? { page: st.chain.page, total: st.chain.total } : null, scopesFrom: st.scopesFrom || null, scopesWhy: st.scopesWhy || null, lacking: Array.isArray(st.lacking) ? st.lacking.slice() : [] };
  }
  /** Paste-back (§12.4): the user pastes the redirect URL their browser
   *  landed on; the adapter's own `auth.finish` runs the state check. A
   *  switched-client re-authorize runs through the SAME route (its pending
   *  flow is filed under the account's id). */
  async function finishAuth(adapterId, url) {
    const rec = recordOrThrow(adapterId);
    const running = flows.runningFor(rec.id);
    if (!running) throw new ChannelError('not-supported', `no consent flow is running for ${rec.label || rec.id} — start one with Connect`, { retryable: false, detail: { code: 'no-flow' } });
    const p = pendingFlows.get(running.flowId);
    const a = p ? p.adapter : adapterFor(rec).adapter;
    const r = await a.auth.finish(running.flowId, url);
    // slack-workspace-app verify r1: a re-point the rebind refused (another identity) is not ok — the dialog toasted "re-authorized" over it
    if (r.ok && p && p.ok === false) return { ok: false, error: p.error || 'the sign-in was refused' };
    return { ok: !!r.ok, error: r.error || null };
  }
  /** THE ONE NARROWING RETRY (owner ruling 2026-09-28) of an account's running sign-in: the vendor refused the
   *  consent on its own page because the app has not enabled an optional scope — the same flow gets a consent URL
   *  without it, once (`already-narrowed` after). → `{flow}` (the new consent URL). */
  function narrowAuth(adapterId) {
    const rec = recordOrThrow(adapterId);
    const running = flows.runningFor(rec.id);
    if (!running) throw httpErr(404, 'no-flow', `no sign-in is running for ${rec.label || rec.id} — start one with Re-authorize`);
    return { flow: safeFlow(narrowFlow(running.flowId)) };
  }
  /** …the same for a sign-in that runs BEFORE its account exists (the account dialog's Connect). */
  function oauthNarrow(flowId = null) {
    const p = pendingOrThrow(flowId);
    return { flowId: p.flowId, flow: safeFlow(narrowFlow(p.flowId)) };
  }
  function narrowFlow(flowId) {
    if (typeof flows.narrow !== 'function') throw httpErr(501, 'not-supported', 'this consent machine cannot retry a sign-in without its optional scopes');
    try { return flows.narrow(flowId); }
    catch (e) { throw httpErr(e && e.code === 'no-flow' ? 404 : 409, (e && e.code) || 'bad-request', String((e && e.message) || e)); }
  }
  // lane gmail-connect-wall r4 (acceptance r3, THE LAW: a dialog ends only what IT started): `flowId` names the sign-in to end —
  // another one of the account (a later press, another dialog) is left running and `cancelled` is false; none named = the
  // account's running one, as before (the Escape ask)
  async function cancelAuth(adapterId, { flowId = null } = {}) {
    const rec = recordOrThrow(adapterId);
    const now = flows.runningFor(rec.id);
    if (flowId && (!now || now.flowId !== String(flowId))) return { ok: true, cancelled: false };
    const running = now;
    const cancelled = running ? flows.cancel(running.flowId, 'cancelled') : false;
    if (running) pendingFlows.delete(running.flowId);
    cancelChainOf(rec.id);   // lane lark-consent-chain
    notify([]);
    return { ok: true, cancelled };
  }
  /** The adapter reports the flow's end (the loopback's `onDone`, through
   *  the adapter): a success re-asks auth and kicks a pass; a failure is
   *  SAID on the record (`lastAuthError`) — never swallowed. */
  async function onAuthDone(adapterId, r) {
    const rec = adapterRecords().adapters.find((x) => x.id === adapterId);
    if (!rec) return;
    // verify r8: NOTHING is written after stop — the door refused the late exchange by name (`shutdown`) or its
    // consent had already landed; either way the record is left as it is and the next boot reads it
    if (engineCtx.stopped) { log.log(`[channels] ${rec.id}: a sign-in completed after the engine stopped — nothing is written after stop (${r && r.ok ? 'its consent had landed and stands' : (r && r.error) || 'the consent flow failed'})`); return; }
    // lane lark-consent-chain: a LATER page of a chain that ended without its consent (the tab closed, declined, its time
    // ran out) is no failed sign-in — the earlier pages' grants stand; said in the journal, the row counts what is left
    if (!(r && r.ok) && laterPage(r)) { chainRoads.delete(r.flowId); log.log(`[channels] ${rec.id}: a later page of the sign-in ended without its consent (${(r && (r.cancelled || r.error)) || 'not granted'}) — the pages granted before it stand`); if (!engineCtx.stopped) notify([]); return null; }
    // verify r7: a flow a NEWER sign-in superseded and REFUSED reports its end AFTER the newer one landed — its refusal
    // is not the record's last sign-in line (the connected record used to wear "replaced by a newer sign-in" as an
    // error). verify r8: one whose consent LANDED before the newer began is a landed consent — the write is the fact
    if (r && !r.ok && r.cancelled === 'superseded') { log.log(`[channels] ${rec.id}: an older sign-in completed after a newer one and was refused (${r.error || 'superseded'}) — the newer sign-in stands`); return; }
    // lane lark-signin-dialog (the owner 2026-10-26: «it suddenly worked while I was typing», 77 s after his consent landed):
    // a LANDED consent clears the record's refused pass — that refusal (the dead sign-in that made him re-authorize) was
    // evidence about the OLD token, and `authState` read it as «expired» on the fresh one until the pass below finished; the
    // landing's broadcast says `connected`, the forced pass writes the real verdict
    await store.adapters.update(() => { rec.lastAuthError = r && r.ok ? null : String((r && r.error) || 'the consent flow failed'); rec.lastAuthAt = now(); if (r && r.ok && rec.lastPass && rec.lastPass.ok === false) rec.lastPass = null; });
    // B-c756's sibling, THE RECORD's OWN CLIENT (the road the heavy read of 9f0c6e18f took; applyRebind is the switched client's): a
    // consent that LANDED as ANOTHER person (the engine's judgment, round 357 — only by what can be compared) drops the live adapter
    // FIRST (its memo is in memory and would write the earlier person's people back); adapterFor below makes it afresh, its ONE DOOR
    // dropping the memo before the new adapter reads it. The same person, or any unknown, keeps both
    if (r && r.ok && peopleOther(rec)) dropLive(rec.id, 'another person signed in');   // B-c756's sibling: the own client's road
    const e = adapterFor(rec);
    await refreshAuth(e);
    // verify r8: THE WRITE IS THE FACT, and so is what came after it — a consent that landed and was DISCONNECTED
    // before this report (the clear() behind it in the store's chain) is not "connected": no pass, no connected line
    if (r && r.ok && !(rec.auth && rec.auth.tokenEnc)) { log.log(`[channels] ${rec.id}: the sign-in landed and the account was disconnected since — the disconnect stands`); if (!engineCtx.stopped) notify([]); return; }
    if (r && r.ok) { e.failures = 0; e.nextAt = 0; e.rateStrikes = 0; e.backoffKind = null; }
    if (r && r.ok) log.log(`[channels] ${rec.id}: connected`);   // B-ae8c (r11934): never the person's address
    else log.warn(`[channels] ${rec.id}: consent flow failed: ${(r && r.error) || 'unknown'}`);
    // lane channel-reauth-visible: a consent that ended without a sign-in on a DEAD account re-asserts its item (the same one,
    // the words say the sign-in was not finished). lane lark-refresh-stall R5 (the owner's hub 2026-10-27: his consent landed
    // 20:57:33, the row kept «登录失效 — 需要重新授权 · …» until a pass went through at 21:02:03): one that LANDED ends the dead
    // sign-in here, in the landing's own broadcast — r2: as «signed in — verifying» (engine `landSignin`): the red line goes
    // and the item is resolved now, «works again» is said only after a request with the new token answered, and a refusal
    // of that first request turns the row red ONCE with its own cause, `since` = this landing (speakSignin)
    if (!(r && r.ok) && rec.signinDead) await speakSignin(rec, 'consent-unfinished', { reassert: true, vendorWords: String((r && r.error) || '') });
    if (r && r.ok && (rec.signinDead || rec.signinVerifying)) await landSignin(rec);   // r3: a landing on a verifying record re-dates it (C3)
    // inc-muk9jj0j-rel3: A CONSENT CHANGES WHAT EVERY CONVERSATION MAY DO — re-judged HERE, at the write, for the whole
    // account (the pass below visits only what is due), then ONE whole digest carries the fresh verdicts
    if (r && r.ok) await rejudgeConvCaps(rec, 'connected');
    if (r && r.ok) clientSwapCheck().catch(() => {});   // B-166e part 2 (1): a fresh consent under a company preset recounts it (never awaited)
    if (!engineCtx.stopped) notify([]);
    if (r && r.ok && !engineCtx.stopped) pass(rec.id, { force: true }).catch((err) => log.warn('[channels] pass after connect failed:', err && err.message));
    if (r && r.ok && !engineCtx.stopped && engineCtx.timer) syncPushLanes().catch(() => {});   // a fresh consent may be what the lane was waiting for
    // lane lark-consent-chain: a chain's page landed in a tab with permissions still pending — the next page, same tab
    return r && r.ok ? chainNext(r, (o) => adapterFor(rec).adapter.auth.begin(o)) : null;
  }
  const stateWithoutSetup = (st) => { const o = { ...((st && typeof st === 'object') ? st : {}) }; delete o.setup; return o; };   // B-2f6c
  /** DISCONNECT = drop the token, for EVERY account (r4 §4: the pre-r4
   *  "a further account's disconnect removes it" special case is gone —
   *  REMOVE is its own verb with its own reference check). The record, its
   *  client, its conversations, assignments, grants and the adapter's state
   *  (a mailbox cursor) stay; a later Re-authorize resumes them from where
   *  they stopped. Any running flow is cancelled. */
  async function disconnect(adapterId) {
    const rec = recordOrThrow(adapterId);
    const running = flows.runningFor(rec.id);
    if (running) { flows.cancel(running.flowId, 'cancelled'); pendingFlows.delete(running.flowId); }
    cancelChainOf(rec.id);   // lane lark-consent-chain: a later page never re-connects what the owner disconnected
    // verify r4: THE exit, BEFORE the token goes — every queued paced call is aborted by name (18 × 20 units used to leave
    // with the Bearer captured before the wait), the pass in flight ends at its next step, the lane cannot outlive its credential
    dropLive(rec.id, 'disconnected');
    await tokensFor(rec).clear();
    // B-2f6c: the adapter's STATE stays — it is the account's (a mailbox cursor), and a later sign-in lands only on the same
    // account (the identity rule). A wiped cursor reseeded with nothing to judge against: every message added to a known
    // thread while signed out was never read. The install's SETUP REPORT goes (the next sign-in may be another app — its
    // own probes answer again); a record whose identity was never stamped keeps nothing (its next sign-in is not bound)
    const bound = !!(rec.identity && typeof rec.identity === 'object' && Object.keys(identityOf(rec.identity)).length);
    await store.adapters.update(() => { rec.lastAuthError = null; rec.state = bound ? stateWithoutSetup(rec.state) : {}; rec.lastPass = null; delete rec.lastOkAt; rec.consecutiveFailures = 0; });
    await retractFailure(rec);
    await retractSignin(rec, 'the owner disconnected it');   // lane channel-reauth-visible: «not connected» is the owner's own act, never «expired»
    const e = adapterFor(rec);   // rebuilt at once (its buckets carried) so the card answers the adapter's own `unknown`
    e.failures = 0; e.nextAt = 0; e.rateStrikes = 0; e.backoffKind = null; await refreshAuth(e);
    await rejudgeConvCaps(rec, 'disconnected');   // inc-muk9jj0j-rel3: no credential ⇒ nothing sends, said everywhere at once
    clientSwapCheck().catch(() => {});   // B-166e part 2 (1): a disconnected account holds no sign-in on its preset's old client
    notify([]);
    return { ok: true };
  }
  /** WHAT STILL POINTS AT AN ACCOUNT (r4 §8.1 #5, D5): the ACCESS rows of
   *  its three grains (R4 — a watcher always has one, so a notification is
   *  named through its access), the reach grants scoped to the whole account
   *  (`scope.kind === 'adapter'`), and its UNSETTLED outbox proposals (any
   *  state that is not terminal — `unknown` included: a lost outcome still
   *  needs its adapter to be reconciled). Agent groups are NOT counted — a
   *  group references agent sessions, never a channel account. */
  function referencesOf(adapterId) {
    const refs = [];
    const seenGrant = new Set();
    for (const en of store.index.rowsOf(adapterId)) {   // B-f32b: a read-only scan of the live rows (was a whole-index copy); B-dfa4 cut 1: this account's rows only
      if (!en) continue;
      if (en.adapterId === adapterId) {
        for (const r of convGrainOf(en).access) refs.push({ kind: 'access', key: en.key, convId: en.id, title: conversationName(en.adapterId, en.id) || en.id, scope: 'conversation', principal: { kind: r.principal.kind, id: r.principal.id, name: r.principal.name || null } });
      }
    }
    // 2026-09-26: the ACCOUNT and PATTERN grains, and the account-scope grants
    const acct = accountGrainOf(adapterId);
    for (const r of acct ? F.grainOf(acct).access : []) refs.push({ kind: 'access', key: adapterId, scope: 'account', principal: { kind: r.principal.kind, id: r.principal.id, name: r.principal.name || null } });
    for (const pa of patternsOf(adapterId)) for (const r of F.grainOf(pa).access) refs.push({ kind: 'access', key: pa.id, scope: 'pattern', title: F.patternSummary(pa.pattern), principal: { kind: r.principal.kind, id: r.principal.id, name: r.principal.name || null } });
    for (const g of CG.accountGrants(adapterId)) {   // lane grants-unify: the account-scope rows of the grants store
      if (!g || !g.scope || g.scope.kind !== 'adapter' || g.scope.id !== adapterId) continue;
      const gid = ACL.grantId(g);
      if (seenGrant.has(gid)) continue;
      seenGrant.add(gid);
      refs.push({ kind: 'reach', grantId: gid, principal: { kind: g.principal.kind, id: g.principal.id, name: g.principal.name || null }, level: g.level, origin: g.origin });
    }
    for (const p of Object.values(store.outbox.snapshot().proposals)) {
      if (p && p.adapterId === adapterId && !P.isTerminal(p.state)) refs.push({ kind: 'outbox', id: p.id, key: p.key, state: p.state });
    }
    return refs;
  }
  /** REMOVE an account (r4 §8.1 #5): refused `409 account-referenced` BY
   *  NAME while anything still points at it (`refs`, each named — the mounts'
   *  "a credential with submounts cannot be removed"); otherwise its live
   *  entry, pending windows, running flow, index rows and record go —
   *  through the two serialized doors (its message logs stay on disk:
   *  archive-never-destroy). The built-in Agents row is not removable. */
  /** lane webhook-l1-server: the module's DECLARED facts (removable / reach / listed / seed) — never a `builtin` branch. */
  const declaredOf = (kind) => { try { return registry.get(kind) || {}; } catch { return {}; } };
  async function remove(adapterId) {
    if (store.wallHeld && store.wallHeld('removeAccount')) throw httpErr(503, 'store-blocked', 'the channels are paused: a file they read could not be read — the account is not removed until it reads again');   // B-f276 wall
    const rec = recordOrThrow(adapterId);
    if (declaredOf(rec.kind).removable === false) throw httpErr(400, 'builtin', `${rec.label || rec.id} is built in and cannot be removed`);   // lane webhook-l1-server: the module's declared fact
    const refs = referencesOf(rec.id);
    if (refs.length) {
      const n = (k) => refs.filter((r) => r.kind === k).length;
      throw httpErr(409, 'account-referenced', `cannot remove ${rec.label || rec.id} — it is still referenced (${[['access', 'access grant'], ['reach', 'reach grant'], ['outbox', 'outbox proposal']].filter(([k]) => n(k)).map(([k, w]) => `${n(k)} ${w}${n(k) > 1 ? 's' : ''}`).join(', ')}); release them first — Disconnect only drops the token and keeps them`, { refs });
    }
    const running = flows.runningFor(rec.id);
    if (running) { flows.cancel(running.flowId, 'cancelled'); pendingFlows.delete(running.flowId); }
    cancelChainOf(rec.id);   // lane lark-consent-chain
    await retractFailure(rec);
    await retractSignin(rec, 'the account was removed');   // lane channel-reauth-visible
    const purged = await removeRecord(rec);
    log.log(`[channels] ${rec.id}: removed`);
    clientSwapCheck().catch(() => {});   // B-166e part 2 (1): the preset it was under has one account fewer
    notify([]);
    // B-360d unit 1, 主开发 r1542 (1): «forget its data» whose journal could not be rewritten now says so to the PERSON — removed,
    // with bytes of it still in the index's journal on disk until the storage takes the retry (never only a log line and an audit row)
    // `note`: a LOG-GRADE field, English only (主开发 r2455) — the panel words journalOwed from its own tr() key, in every language
    // 主开发 r2878 + r2943: part of its local copy COULD NOT be removed now — the person is told what is left (its kinds) and that the
    // Channels panel lists it with «Try again» (nothing removes it by itself), or that it could not be noted there (markUnwritten)
    // B-3774 (b)'s full round, MUST 2 (主开发 r9037): the agents' files that could NOT go with the account are SAID on EVERY answer —
    // removeRecord's flag (the dialog's warning toast reads it), never a plain «Removed» while their bytes stay with no card to show them
    const apiLeft = purged && purged.apiLeft ? { apiLeft: true } : {};
    if (purged && Array.isArray(purged.left) && purged.left.length) return { ok: true, removed: true, id: rec.id, purgeLeft: purged.left.slice(), ...(purged.journalClean === false ? { journalOwed: true } : {}), ...(purged.markUnwritten ? { markUnwritten: true } : {}), note: purged.markUnwritten ? 'removed — part of its local copy could not be removed now, and it could not be noted for the Channels panel (purge-pending.json not written)' : 'removed — part of its local copy could not be removed now; the Channels panel lists it with Try again', ...apiLeft };
    if (purged && purged.purged && purged.stampsHeld) return { ok: true, removed: true, id: rec.id, stampsHeld: purged.stampsHeld, note: 'removed — its poll times are not erased from disk yet: their file (or the conversation list) could not be read at this start; they are erased after the next start that reads it', ...apiLeft };   // r5016 (1)
    if (purged && purged.purged && purged.journalClean === false) return { ok: true, removed: true, id: rec.id, journalOwed: true, note: 'removed — some of its saved data is not erased from disk yet; it is erased when the disk takes the next write', ...apiLeft };
    return { ok: true, removed: true, id: rec.id, ...apiLeft };
  }
  /** Remove ONE account: its live entry, its pending wake windows, its index
   *  rows and its adapter record — through the two serialized doors, nothing
   *  else's. */
  async function removeRecord(rec) {
    // lane grants-unify: its rows in THE grants store first (its grains, its conversations', its rules') — a refused write
    // stops the removal before anything else is touched (a re-added account must never inherit the old grants)
    const wr = await CG.landing(() => CG.removeAccount(rec.id, { patternIds: patternsOf(rec.id).map((pa) => pa.id), by: 'user' }), undefined, { again: true });   // B-574d: …and off the disk
    if (!wr.ok) throw httpErr(500, wr.code || 'not_written', wr.half ? `the grants of ${rec.label || rec.id} are taken away, and not on disk yet (the storage is slow or failing) — the account was not removed: try again` : `the grants of ${rec.label || rec.id} could not be removed (${wr.error}) — nothing was removed`);
    // B-f37d C3 (r8418 must 1): the cold doors told the removal BEGINS — before its rows are deleted: no promote births a row of it
    try { if (engineCtx.coldDoors) engineCtx.coldDoors.removing(rec.id); } catch { }
    // …and told again if the removal FAILS half way with the record still standing: the mark is lifted (its doors read again)
    try {
    dropLive(rec.id, 'removed');
    paceCarry.delete(rec.id);   // R5: nothing left to charge
    retractUnsaved(rec, 'the account was removed');   // R5 verify r6: the unsaved-sign-in item goes with the record (the disk holds no record to lag behind)
    // every wake window of the account: its conversations', and (R4, lane R2
    // verify A9b) its account / rule scope digests — a surviving scope timer
    // would fire into a grain that is gone
    const patIds = new Set(patternsOf(rec.id).map((pa) => pa.id));
    for (const [key, w] of [...wakeTimers.entries()]) if (key.startsWith(rec.id + '/') || key.startsWith(`scope:acct:${rec.id}|`) || (key.startsWith('scope:pat:') && patIds.has(key.slice(10, key.lastIndexOf('|'))))) { clearTimeout(w.timer); wakeTimers.delete(key); }
    // B-f37d A3 (主开发 r6646 / r6705): AN ACCOUNT'S REMOVAL GOES OVER ITS OWN ROWS BY THE STORE'S OWN LIST OF THEM — `keysOf`
    // (its kept keys with any row whose key and account disagree: a superset, never a missed row; the same test keeps a row).
    // Each row is TOUCHED while it is still in the map, then deleted from the read-only `rows()`: the act's journal line says
    // it gone (`"key":null`, the replay's own removal) and its reply waits on that line, never on a whole write of every
    // account's rows — except past the journal's bound, where the store makes it one whole write itself. A purging account
    // asks the whole write it needs itself, just below («a purge leaves no byte»).
    const rowsOut = (ix) => {
      const rows = store.index.rows();
      for (const k of store.index.keysOf(rec.id)) { const en = rows[k]; if (en && en.adapterId === rec.id) { store.index.touch(k); delete rows[k]; } }
      if (ix.accountAssignments) delete ix.accountAssignments[rec.id];
      if (ix.patternAssignments) for (const [id, pa] of Object.entries(ix.patternAssignments)) if (pa && pa.adapterId === rec.id) delete ix.patternAssignments[id];
    };
    await store.index.update(rowsOut, { durable: true });
    // B-f37d C3 (主开发 r8393 must 2): THE REMOVAL REACHES THE COLD STORE's MEMORY, every kind — its arrays, hot set, tail and kept
    // answer dropped, the reader drained; nothing on disk (a keeping kind keeps its archive) and no writer forget
    try { if (engineCtx.coldDoors) await engineCtx.coldDoors.removed(rec.id); } catch { }
    // B-f37d A3: «A PURGE LEAVES NO BYTE» — a purging account's rows leave index.json ITSELF here, LANDED before its mark and its
    // record go, where the removal's own whole write landed before: the purge alone asks that whole write (`fold()`: index.json
    // written now without the rows, the journal folded into it). A crash after the journal line and before this landing leaves
    // the account standing (its record, no mark, its local copy; its rows come back by its walk) and nothing purged. A fold the
    // storage did not take (the read's SHOULD 2) STOPS the removal here, before the mark, answered as the release's whole write
    // that did not land: 503 «not-durable», applied — the record stands, nothing purged; the person removes it again
    if (purgesOnRemove(rec) && typeof store.index.fold === 'function') {
      let folded = false;
      try { folded = (await store.index.fold()) !== false; } catch { folded = false; }
      if (!folded) {
        log.warn(`[channels] ${rec.id}: its rows are out of the index, but index.json could not be written without them now (the storage did not take it) — the removal stops before its purge: the account stands`);
        throw Object.assign(new Error('Saved, but not on disk yet — the storage has not written the index without this account\'s rows (it is slow or failing). The account is not removed; remove it again in a moment.'), { code: 'not-durable', status: 503, applied: true });
      }
    }
    // 主开发 r2878 + r2943: the purge's MARK on disk BEFORE the record leaves — a crash from here on leaves its local copy LISTED on the
    // Channels panel (never removed by itself); a mark not written is answered to the person with what is left (markUnwritten)
    let marked = true;
    if (purgesOnRemove(rec) && typeof store.purgeBegin === 'function') { marked = await store.purgeBegin(rec.id, { service: (registry.vendor(rec.kind) || {}).label || rec.kind, label: rec.label || '' }).catch(() => false); if (marked === false) log.warn(`[channels] ${rec.id}: the purge's mark could not be written — a crash in the middle of this removal would leave its local copy unlisted, for a person to remove`); }
    try { await store.adapters.update((a) => { const i = a.adapters.indexOf(rec); if (i >= 0) { a.adapters.splice(i, 1); heldLookNow(); } }); }   // row B-96a4: what was kept for it is let go as it leaves (no timer looks after an account that is off)
    catch (e) { try { if (store.purgeNotBegun) store.purgeNotBegun(rec.id); } catch { } throw e; }
    // 主开发 r17097: ONCE MORE, NOW THAT ITS RECORD IS GONE. From its rows' leaving to here the account still stood: a tick, a push lane's look or a listing in that time made it a live entry, whose rows
    // no account owns now and whose push lane nobody would stop (one added again under the id by now is another's: left alone). A write the storage does not take stops nothing here: the record is gone
    { const late = live.get(rec.id); if (late && late.record === rec) { dropLive(late.record.id, 'removed'); paceCarry.delete(rec.id); } }
    let stood = false, lateClean = true;
    await store.index.update((ix) => { if (!adapterRecords().adapters.some((r) => r && r.id === rec.id)) { stood = store.index.rowsOf(rec.id).some((en) => en.adapterId === rec.id); rowsOut(ix); } }, { durable: true }).catch((e) => log.warn(`[channels] ${rec.id}: removed — a last look at its rows is not on disk yet (${(e && (e.code || e.name)) || 'an error'}); the storage is asked again`));
    // …and what such a row said stands in index.json or in its journal by now: a purging account asks its whole write once more («a purge leaves no byte»); one that does not land is the journalOwed of the answer
    if (stood && purgesOnRemove(rec) && typeof store.index.fold === 'function') { try { lateClean = (await store.index.fold()) !== false; } catch { lateClean = false; } if (!lateClean) log.warn(`[channels] ${rec.id}: removed — rows made while it was being removed are out of the index, but index.json could not be written without them now: they leave at the next write that lands`); }
    const purged = await purgeIfDeclared(rec);   // r1542 (1): its answer reaches the person (remove())
    if (!lateClean) purged.journalClean = false;
    // B-c756 (主开发 r14451): A KIND THAT KEEPS ITS FOLDER AT A REMOVAL AND NEVER TAKES ITS ARCHIVE BACK — its people memo goes now (a later
    // account of that id is never shown these people). A purging kind's memo went with its purge; a take-back kind keeps it for the same
    // mailbox's take-back (a fresh mint of another mailbox drops it then: freshPeople)
    { let back = false; try { back = !!((registry.capsOf(rec.kind) || {}).archiveTakeBack); } catch { back = false; }
      if (!purgesOnRemove(rec) && !back && typeof store.peopleDrop === 'function') store.peopleDrop(rec.id).catch(() => { }); }
    // B-3774 (b), lane lg-providers (主开发 r8076 (1)): the files AGENTS fetched through this account's api door go WITH it — whatever its
    // retention (a person who removes an account expects what came through its sign-in to go with it; the removal's words counted them)
    let apiLeft = false;
    if (store.files && typeof store.files.removeApi === 'function') { const ra = await store.files.removeApi(rec.id).catch((e) => ({ removed: false, code: (e && e.code) || 'failed' })); if (!ra.removed) { apiLeft = true; log.warn(`[channels] ${rec.id}: removed, but the files agents fetched through it could NOT be removed now (${ra.code})`); } }
    const out = apiLeft ? { ...purged, apiLeft: true } : purged;
    return marked === false && out && Array.isArray(out.left) && out.left.length ? { ...out, markUnwritten: true } : out;
    } catch (e) { if (adapterRecords().adapters.includes(rec)) { try { if (engineCtx.coldDoors) engineCtx.coldDoors.removingFailed(rec.id); } catch { } } throw e; }
  }
  /** design 012: THE SETUP REPORT an adapter writes into its record's state (`state.setup.probes` — the first real
   *  install's answers, by name): a closed list of names, each value a short word, a boolean or a list of scope names. */
  const SETUP_PROBES = Object.freeze(['lastRead', 'sendMarker', 'userOnlyManifest', 'scopes', 'planLimited', 'historyTier']);
  function setupView(rec) {
    const s = rec && rec.state && rec.state.setup && typeof rec.state.setup === 'object' ? rec.state.setup : null;
    if (!s || !s.probes || typeof s.probes !== 'object') return null;
    const probes = {};
    for (const k of SETUP_PROBES) {
      const v = s.probes[k];
      if (typeof v === 'boolean') probes[k] = v;
      else if (typeof v === 'string' && /^[a-z0-9-]{1,24}$/.test(v)) probes[k] = v;
      else if (Array.isArray(v)) probes[k] = v.filter((x) => typeof x === 'string' && /^[a-z][a-z0-9_.:-]{1,63}$/.test(x)).slice(0, 60);
    }
    return { probes, at: Number(s.at) || null };
  }
  /** design 012 (Slack S1, F5 / D12): an adapter whose `caps.retention` is `purge-on-remove` takes its LOCAL COPY with
   *  the account — the message logs (msgs/<id>/), the fetched files (attachments/<id>/), and every ENDED proposal of the
   *  account with its staged files (a live one refuses the removal by name first — referencesOf). Slack's Developer
   *  Policy: the data goes when the app does. Every other adapter keeps its logs (archive-never-destroy). */
  const purgesOnRemove = (rec) => { let c = null; try { c = registry.capsOf(rec.kind); } catch { c = null; } return !!(c && c.retention === 'purge-on-remove'); };
  async function purgeIfDeclared(rec) {
    if (!purgesOnRemove(rec)) return { purged: false };
    const ended = [];
    await store.outbox.update((ob) => { for (const [id, q] of Object.entries(ob.proposals)) if (q && q.adapterId === rec.id && P.isTerminal(q.state)) { ended.push(id); delete ob.proposals[id]; } });
    for (const id of ended) await OF.remove(store.dir, id);   // (what the disk keeps, the sweep takes)
    const r = await store.purgeAccount(rec.id);   // B-92fc: off the loop, the account's own folder too
    // B-360d unit 1 (law 11): A PURGE LEAVES NO BYTE — the rows left index.json in removeRecord's fold (B-f37d A3); their older
    // journal lines leave with the compaction it owes: it LANDS before the removal says done
    let journalClean = true;
    try { if (store.index.journalDurable) journalClean = (await store.index.journalDurable()) !== false; } catch { journalClean = false; }
    if (!journalClean) log.warn(`[channels] ${rec.id}: removed — its rows left index.json, but the index's journal could not be rewritten now (the storage did not take it): its older lines leave at the next compaction`);
    // B-360d (r1556's MUST, kept at the move): the account's POLL STAMPS leave the disk before the removal says done — a compaction
    // made after the purge, landed; one that could not land is said, and answered as the index's journal is (journalClean)
    let stampsClean = true;
    try { if (r && r.stamps) stampsClean = (await r.stamps) !== false; } catch { stampsClean = false; }
    if (!stampsClean) log.warn(`[channels] ${rec.id}: removed — but its poll times are not off the disk yet (a write of their files failed, or their family is held): they leave at the next write that lands`);
    const indexClean = journalClean, stampsHeld = !stampsClean && r && r.stampsHeld ? r.stampsHeld : null;   // r5016 (1): which file is held, for the person's words
    journalClean = journalClean && stampsClean;
    // r2943 (L2): a purge REFUSED by name (the accounts' records not read, a record under the id, a bad id) — NOTHING was removed: its
    // local copy is answered as left, whole, and stays listed (its mark stands)
    if (r && r.refused) {
      log.warn(`[channels] ${rec.id}: removed, but its local copy was NOT removed (${r.refused}: ${r.error})`);
      await store.audit({ kind: 'account', op: 'purge-refused', id: rec.id, why: r.refused, at: now() });
      return { purged: false, left: ['logs', 'files', 'own'], proposals: ended.length, journalClean, refused: r.refused };
    }
    // 主开发 r2878: ONE OF THREE a folder — removed, was not there, COULD NOT BE REMOVED; «purged» only when nothing is left
    const said = (k, what) => (r.states && r.states[k] ? (r.states[k].state === 'removed' ? what : r.states[k].state === 'absent' ? `no ${what}` : `${what} NOT removed (${r.states[k].code})`) : what);
    const left = Array.isArray(r.left) ? r.left : [];
    if (left.length) log.warn(`[channels] ${rec.id}: removed, but part of its local copy could NOT be removed now (${left.map((x) => `${x.folder}: ${x.code}`).join('; ')}) — listed on the Channels panel with Try again (nothing removes it by itself)`);
    else log.log(`[channels] ${rec.id}: removed with its local copy (${said('logs', 'message logs')}, ${said('files', 'fetched files')}, ${said('own', 'pictures and memos')}, ${ended.length} ended proposal(s)) — the adapter declares purge-on-remove`);
    await store.audit({ kind: 'account', op: left.length ? 'purge-left' : journalClean ? 'purge' : 'purge-owed', id: rec.id, proposals: ended.length, ...(left.length ? { left: left.map((x) => x.folder) } : {}), at: now() });
    return { purged: !left.length, left: left.map((x) => x.what), proposals: ended.length, journalClean, ...(stampsHeld && indexClean ? { stampsHeld } : {}), ...(r.markUnwritten ? { markUnwritten: true } : {}) };   // r1542 (1): the person's answer says a failed compaction
  }
  /** r2943 (B-92fc, L1): «TRY AGAIN» — a PERSON's press on the Channels panel's line that shows what is left of a removed account: its
   *  purge once more. L2: refused by name while the accounts' records are not read, while a record carries the id, or while their file
   *  holds a change not on disk yet (a removal whose record write failed is no removal) → { ok, id, done, purgeLeft? } */
  async function purgeAgain(adapterId) {
    const id = String(adapterId || '');
    // r3021 (5): a second press while the first purge runs JOINS it (the running purge's answer) — never «not listed»
    const running = !!(store.purgeRunning && store.purgeRunning(id));
    if (!running && !(store.pendingList ? store.pendingList() : []).some((x) => x.id === id)) throw httpErr(404, 'not-pending', `nothing of a removed account ${JSON.stringify(id).slice(0, 80)} is listed to try again`);
    let onDisk = running;   // r3131: a second press joins the running purge at once — no wait for the accounts' file first
    if (!running) { try { onDisk = await Promise.race([store.adapters.landed().then(() => true), new Promise((z) => { const t = setTimeout(() => z(false), 10000); if (t.unref) t.unref(); })]); } catch { onDisk = false; } }
    if (!onDisk) throw httpErr(409, 'records-unwritten', 'the accounts\' file (adapters.json) holds a change that is not on disk yet — nothing was removed; try again in a moment');
    const r = await store.purgeAccount(id);
    if (r && r.refused) throw httpErr(409, r.refused, r.error);
    // B-360d (r4642 (1)): the press waits for the poll stamps' landing as the first press does — one that could not land is said,
    // and answered journalOwed (the person's words for it), never a silent «done»
    let stampsClean = true;
    try { if (r && r.stamps) stampsClean = (await r.stamps) !== false; } catch { stampsClean = false; }
    if (!stampsClean) log.warn(`[channels] ${id}: tried again — but its poll times are not off the disk yet (${r && r.stampsHeld ? 'their file could not be read at this start: they leave after the next start that reads it' : 'a write of their files failed: they leave at the next write that lands'})`);
    // B-f37d A3's follow (主开发 r6874 (1)): the journal's compaction LANDS before the press says done, as the first press's
    let journalClean = true;
    try { journalClean = store.index.journalDurable ? (await store.index.journalDurable()) !== false : true; } catch { journalClean = false; }   // the press's own wait
    if (!journalClean) log.warn(`[channels] ${id}: tried again — the index's journal could not be rewritten now: its older lines leave at the next compaction`);
    const left = Array.isArray(r && r.left) ? r.left : [];
    if (left.length) log.warn(`[channels] ${id}: tried again — part of its local copy could still NOT be removed (${left.map((x) => `${x.folder}: ${x.code}`).join('; ')}) — it stays listed`);
    else log.log(`[channels] ${id}: tried again — the rest of its local copy was removed`);
    const told = store.audit({ kind: 'account', op: left.length ? 'purge-again-left' : 'purge-again', id, ...(left.length ? { left: left.map((x) => x.folder) } : {}), at: now() });
    notify([]);
    await told;
    return { ok: true, id, done: !left.length, ...(left.length ? { purgeLeft: left.map((x) => x.what) } : {}), ...(stampsClean ? {} : r && r.stampsHeld ? { stampsHeld: r.stampsHeld } : { journalOwed: true }), ...(journalClean ? {} : { journalOwed: true }), ...(r.markUnwritten ? { markUnwritten: true } : {}) };
  }
  /** DUPLICATE an account (r4 §8.1 #2, D4): a NEW record of the same type
   *  carrying EXACTLY `DUPLICATE_FIELDS` (the custom secret re-sealed), named
   *  `name` or '<label> (copy)', UNAUTHORIZED — it gets its own consent
   *  (Re-authorize). Never the token, the tracked list, assignments, reach
   *  grants, the log or its cursors (`DUPLICATE_NEVER`). */
  async function duplicate(adapterId, { name = null } = {}) {
    const src = recordOrThrow(adapterId);
    if (declaredOf(src.kind).removable === false) throw httpErr(400, 'builtin', `${src.label || src.id} is built in and cannot be duplicated`);
    const mod = connectableFor(src.kind);
    if (src.credentialKey === OWN_KEY) {
      const r = await inlineLegacyClient(src);
      if (!r.ok) throw httpErr(409, 'legacy-copy-failed', `${src.label || src.id}'s client could not be moved onto the account first: ${r.why}`);
    }
    const recs = adapterRecords();
    const dup = newRecord(mod, { id: mintAdapterId(mod.kind, recs), credentialKey: null });
    freshPeople(dup);   // B-c756 round 348 (4): the third mint road (the bare id allowed) — no people memo an earlier account left
    dup.label = cleanLabel(name) || `${src.label || src.id} (copy)`;
    for (const f of DUPLICATE_FIELDS) {
      switch (f.key) {
        case 'kind': dup.kind = src.kind; break;
        case 'client':
          dup.credentialKey = src.credentialKey || null;
          if (src.credential && src.credential.appSecretEnc) {
            let plain;
            try { plain = box.dec(src.credential.appSecretEnc); }
            catch { throw httpErr(409, 'custom-undecryptable', `${src.label || src.id}'s own client secret cannot be decrypted with ${KEY_FILE} — edit the account and enter it again before duplicating`); }
            dup.credential = { appId: String(src.credential.appId || ''), appSecretEnc: box.enc(plain) };   // RE-SEALED: a fresh nonce, never the original ciphertext
          }
          break;
        case 'filters': dup.options = { ...(src.options || {}) }; break;
        case 'pushClaim': if (dup.push && src.push && caps.PUSH_CLAIMS.includes(src.push.claimedExclusive)) dup.push.claimedExclusive = src.push.claimedExclusive; break;
        case 'senderLine': if (src.senderHonestyLine === true || src.senderHonestyLine === false) dup.senderHonestyLine = src.senderHonestyLine; break;
        default: throw new Error(`duplicate: DUPLICATE_FIELDS declares '${f.key}' with no implementation`);
      }
    }
    await store.adapters.update((a) => { a.adapters.push(dup); });
    const joined = await joinedNote(dup.id);
    log.log(`[channels] ${src.id}: duplicated as ${dup.id} (unauthorized — its own sign-in follows)`);
    notify([]);
    return { adapter: adapterView(dup), ...joined };
  }
  /** RENAME / THE CUSTOM SECRET (the Edit dialog's in-place saves): `label`;
   *  `credential {appId, appSecret}` replaces a custom client's SECRET in
   *  place when the id is the account's own — a different id (or a preset)
   *  is a client SWITCH, which is a re-authorization: `409
   *  client-change-needs-reauth` names the verb. */
  async function setLabel(adapterId, label) {
    const rec = recordOrThrow(adapterId);
    const v = cleanLabel(label);
    if (!v) throw httpErr(400, 'bad-request', 'a name is required');
    await store.adapters.update(() => { rec.label = v; });
    clientSwapCheck().catch(() => {});   // B-166e part 2 (1): a renamed account is named so in its preset's client-swap item
    notify([]);
    return { ok: true, label: v };
  }
  /** THE WRITE-ONLY LAW's other half: the page never holds this account's custom secret, so the SAME client id with an EMPTY
   *  secret names the account's own sealed client — re-used as it is (a new id still needs its own secret). */
  function ownCustomChoice(rec, b) {
    if (!b || typeof b !== 'object' || (b.clientPreset !== CUSTOM_KEY && b.credentialKey !== CUSTOM_KEY) || (b.clientSecret != null && String(b.clientSecret) !== '')) return null;
    if (rec.credentialKey !== CUSTOM_KEY || !rec.credential || !rec.credential.appSecretEnc || String(rec.credential.appId || '') !== String(b.clientId || '')) return null;
    return { credentialKey: CUSTOM_KEY, credential: rec.credential };
  }
  async function setCustomSecret(adapterId, credential) {
    const rec = recordOrThrow(adapterId);
    const mod = connectableFor(rec.kind);
    const choice = { credentialKey: CUSTOM_KEY, credential: sealCustom(mod, credential) };
    if (!sameClient(rec, choice)) throw httpErr(409, 'client-change-needs-reauth', `switching ${rec.label || rec.id} to another client is a re-authorization — use Re-authorize with the new client (a token is bound to the client it was issued under)`);
    await store.adapters.update(() => { rec.credential = choice.credential; });
    notify([]);
    return { ok: true, customClient: customClientView(rec) };
  }
  /** THE OWNER-ONLY CONFIG (D3): the Edit dialog's prefill, served to the owner's UI only, never broadcast, never logged,
   *  never an agent route — and, by THE WRITE-ONLY LAW (lane ui-controls-and-bugs, 主开发's ruling 2026-11-13), never the
   *  custom secret: `client.secretSet` says it is held; the dialog draws «已保存» + «替换…» and sends a new one only when typed. */
  function adapterConfig(adapterId) {
    const rec = recordOrThrow(adapterId);
    const mod = connectableFor(rec.kind);
    let client = null;
    if (rec.credential && typeof rec.credential === 'object') {
      let undecryptable = false;
      if (rec.credential.appSecretEnc) { try { box.dec(rec.credential.appSecretEnc); } catch { undecryptable = true; } }   // a fact about the key, never the bytes
      client = { appId: String(rec.credential.appId || ''), secretSet: !!rec.credential.appSecretEnc, undecryptable };
    }
    return {
      id: rec.id, kind: rec.kind, label: rec.label, credentialKey: rec.credentialKey || null,
      client, presets: presetsOf(mod), clientFields: clientFieldDecls(mod),
      options: viewOptions(mod, rec),
      push: rec.push ? { enabled: !!rec.push.enabled, claimedExclusive: rec.push.claimedExclusive || 'unknown' } : null,
      senderHonestyLine: rec.senderHonestyLine === true ? true : rec.senderHonestyLine === false ? false : null,
    };
  }

  // ── THE LEGACY `own` CLIENT, COPIED ONTO ITS ACCOUNT (r4 §2.6) ───────────
  // Reader-side and idempotent: a record still naming `own` (the retired
  // card's values) gets those values decrypted through the store's ONE
  // legacy reader (`.integrations-key`) and RE-SEALED under `.channels-key`
  // onto the record — and is stamped `custom` only AFTER that write landed
  // (a crash between the two leaves `own` + the copied client, which this
  // path serves and finishes). Run when a record is read (`adapterFor` /
  // `clientFor`) and by the `2026-09-channel-custom-client-inline`
  // migration. A failure is NAMED (logged once per cause) and the record
  // keeps `own`: it is retried, never silently re-pointed at a preset.
  const inlining = new Map();       // rec.id -> in-flight copy
  const inlineSaid = new Map();     // rec.id -> last failure logged
  function legacyCopyPlan(rec) {
    const mod = registry.vendor(rec.kind);
    const row = rowOf(mod);
    if (!row || !row.bindsPerAccount) return { ok: false, code: 'no-integration', why: `${rec.kind} has no account-bound integration row` };
    if (!integrations || typeof integrations.legacyOwnValues !== 'function') return { ok: false, code: 'no-store', why: 'no integration store to read the legacy values from' };
    const lv = integrations.legacyOwnValues(row.id);
    if (!lv.ok) return { ok: false, code: lv.code, why: lv.why };
    const cf = R.clientFieldsOf(row);
    return { ok: true, credential: { appId: String(lv.values[cf.idKey] || ''), appSecretEnc: box.enc(lv.values[cf.secretKey]) } };
  }
  function inlineLegacyClient(rec) {
    if (rec.credentialKey !== OWN_KEY) return Promise.resolve({ ok: true, already: true });
    if (inlining.has(rec.id)) return inlining.get(rec.id);
    const p = (async () => {
      if (!(rec.credential && rec.credential.appSecretEnc)) {
        const plan = legacyCopyPlan(rec);
        if (!plan.ok) {
          const line = `[channels] ${rec.id}: the saved client could not be moved onto the account (${plan.code}): ${plan.why} — the account keeps 'own' and it is retried`;
          if (inlineSaid.get(rec.id) !== line) { inlineSaid.set(rec.id, line); log.error(line); }
          return { ok: false, code: plan.code, why: plan.why };
        }
        await store.adapters.update(() => { rec.credential = plan.credential; });   // the client lands FIRST (atomic write)…
      }
      await store.adapters.update(() => { rec.credentialKey = CUSTOM_KEY; });     // …and only then the stamp
      inlineSaid.delete(rec.id);
      dropLive(rec.id, 'client moved onto the account');   // rebuilt under 'custom'
      log.log(`[channels] ${rec.id}: the saved client was moved onto the account (own → custom)`);
      if (!engineCtx.stopped) notify([]);
      return { ok: true, copied: true };
    })().finally(() => inlining.delete(rec.id));
    inlining.set(rec.id, p);
    return p;
  }
  function scheduleInline(rec) { if (rec && rec.credentialKey === OWN_KEY && !inlining.has(rec.id)) inlineLegacyClient(rec).catch((e) => log.error(`[channels] ${rec.id}: legacy client copy failed: ${(e && e.message) || e}`)); }
  /** The migration's entry (the shared runner is synchronous): every `own`
   *  record is PLANNED now (a failure is returned BY NAME so the run fails
   *  and is retried next boot), the copies run through the serialized door,
   *  and `write` settles when every one has landed. */
  function inlineLegacyClients() {
    const report = { copied: [], failed: [], skipped: 0 };
    const writes = [];
    for (const rec of adapterRecords().adapters) {
      if (rec.credentialKey !== OWN_KEY) { report.skipped++; continue; }
      const plan = rec.credential && rec.credential.appSecretEnc ? { ok: true } : legacyCopyPlan(rec);
      if (!plan.ok) { report.failed.push({ id: rec.id, code: plan.code, why: plan.why }); continue; }
      report.copied.push(rec.id);
      writes.push(inlineLegacyClient(rec));
    }
    return { ...report, write: Promise.all(writes) };
  }
  /** THE ONE-SHOT STAMP for records that predate the account model (the
   *  `2026-09-channel-credential-key` migration calls it): every real
   *  adapter record lacking `credentialKey` is stamped by
   *  `credentialKeyEvidence` — the client its own TOKEN names when this
   *  instance still offers it (`evidence:'token'`), else the integration's
   *  CURRENT pick (`evidence:'row-pick'`, what refreshed it until now) — on
   *  the LIVE records (visible to every adapter built from now on), written
   *  through the store's serialized door; every stamped row carries its
   *  evidence and the key the token named. A record whose token names
   *  nothing offered and whose integration resolves to nothing is left
   *  unstamped (it keeps following the row's pick, as before). Idempotent: a
   *  stamped record is `already`. */
  /** verify r6: a LEGACY record (pre-r5, no `identity`) is stamped ONCE from the evidence it holds — the token
   *  (Gmail's email, Lark's open_id) else its `auth.user` when that is an email — at boot, so a disconnect after the
   *  upgrade (which wipes auth.user) and a stranger's consent find the record bound to its holder, never nameless. */
  function stampIdentities() {
    const report = { stamped: [], skipped: [] };
    for (const rec of adapterRecords().adapters) {
      if (rec.identity && typeof rec.identity === 'object' && Object.keys(identityOf(rec.identity)).length) { report.skipped.push({ id: rec.id, why: 'already' }); continue; }
      const held = heldIdentity(rec, tokensFor(rec).read().token);
      if (!Object.keys(held).length) { report.skipped.push({ id: rec.id, why: 'no-evidence' }); continue; }
      rec.identity = { ...held };
      report.stamped.push({ id: rec.id, identity: held });
    }
    const write = report.stamped.length ? saveAdapters() : Promise.resolve();
    write.catch((err) => log.error(`[channels] identity stamp write failed (the live records carry it; the next adapters write persists it): ${(err && err.message) || err}`));
    // verify r7: what the stamp did is SAID — a record it cannot stamp is named, never stamped with a guess (it holds
    // no token and its auth.user is not an address; it takes its next consent, the recorded r6 residual)
    const unstamped = report.skipped.filter((s) => s.why === 'no-evidence').map((s) => s.id);
    if (report.stamped.length || unstamped.length) log.log(`[channels] identity stamp: ${report.stamped.length} legacy record(s) stamped from the token they hold (${report.stamped.map((s) => s.id).join(', ') || 'none'}); ${unstamped.length} left unstamped — no token and no address in auth.user (${unstamped.join(', ') || 'none'}); an unstamped record is bound by its next consent`);
    return { ...report, write };
  }
  function stampCredentialKeys() {
    const report = { stamped: [], skipped: [] };
    for (const rec of adapterRecords().adapters) {
      if (typeof rec.credentialKey === 'string' && rec.credentialKey) { report.skipped.push({ id: rec.id, why: 'already' }); continue; }
      const mod = registry.vendor(rec.kind);
      if (!mod || !mod.integration) { report.skipped.push({ id: rec.id, why: 'no-integration' }); continue; }
      const ev = credentialKeyEvidence(rec, mod);
      if (!ev.key) { report.skipped.push({ id: rec.id, why: 'nothing-resolves', tokenKey: ev.tokenKey }); continue; }
      rec.credentialKey = ev.key;
      report.stamped.push({ id: rec.id, key: ev.key, evidence: ev.evidence, tokenKey: ev.tokenKey });
    }
    const write = report.stamped.length ? saveAdapters() : Promise.resolve();
    write.catch((err) => log.error(`[channels] credential-key stamp write failed (the live records carry it; the next adapters write persists it): ${(err && err.message) || err}`));
    return { ...report, write };
  }
  async function setEnabled(adapterId, enabled) {
    const rec = recordOrThrow(adapterId);
    // row B-96a4: what was kept for a Task Group's read meanwhile is judged at once (no timer looked after it while the account was off): as soon as the account is on in memory,
    // whether its write lands late or is refused as not durable
    await store.adapters.update(() => { rec.enabled = !!enabled; if (enabled) heldLookNow(); });
    // verify r4: a disabled account takes THE exit — its queued paced calls are aborted by name (18 × 20 units used to
    // finish, paced, after the owner disabled it), the pass in flight ends at its next step, the lane is disarmed with it
    if (!enabled) dropLive(rec.id, 'disabled');
    else if (engineCtx.timer) syncPushLanes().catch(() => {});
    if (enabled) autoKick();   // B-5ab4 unit 2 (r7503 (3)): a re-enabled account's kept queue goes on at once
    clientSwapCheck().catch(() => {});   // B-166e part 2 (1): a disabled account is not counted on its preset's old client
    notify([]);
    return { ok: true, enabled: !!enabled };
  }
  /** THE PER-CHANNEL HONESTY SWITCH (§9.5, P4): true / false / null (= follow
   *  the instance setting). An audit line records the change; the outbox
   *  repaints because every pending card's "a sender line will be appended"
   *  note follows the switch. */
  /** The ACCOUNT's sending policy (R4, B-6acc): `direct` | `review` | null
   *  (= the adapter's declared default). A conversation's own policy still
   *  wins for that conversation; a composed NEW message reads this one. */
  async function setAccountPolicy(adapterId, mode, by = 'user', opts = {}) {
    const rec = recordOrThrow(adapterId);
    // lane account-policy-door: `base` = the value the door read ('direct' | 'review' | null) — a stored value that
    // moved since (the other door, another window) is refused by name, never written over
    if (opts && opts.base !== undefined && (opts.base || null) !== (rec.policy && rec.policy.mode ? rec.policy.mode : null)) return { ok: false, code: 'policy-changed', error: 'the account\'s sending policy changed since this dialog read it — here it is as it is now; nothing was saved', policy: policyFor(rec, null) };
    // row B-708a: a body that does not say which value it read (`noBase`) may make it stricter, never looser: only «review» asks before everything
    if (opts && opts.noBase && mode !== 'review' && mode !== (rec.policy && rec.policy.mode ? rec.policy.mode : null) && P.POLICY_MODES.includes(mode ?? 'review')) return { ok: false, code: LS.BASE_NEEDED, error: LS.WORDS[LS.BASE_NEEDED], policy: policyFor(rec, null) };
    if (mode !== null && !P.POLICY_MODES.includes(mode)) return { ok: false, code: 'bad-policy', error: `mode must be ${P.POLICY_MODES.join('|')} (or null to use the adapter's default)` };
    // Slack «send directly» (主开发 r11355 D4): the ACCOUNT's own list — on an adapter whose conversations offer direct, the refusal
    // says where it is chosen
    if (mode !== null && !P.policyModesOf(registry.capsOf(rec.kind), 'account').includes(mode)) return { ok: false, code: 'bad-policy', why: 'mode-not-offered', error: P.policyModesOf(registry.capsOf(rec.kind), 'conversation').includes(mode) ? `on ${vendorNameOf(rec)}, "send directly" is chosen for one conversation at a time — the account always asks first` : `${vendorNameOf(rec)} does not allow the "${mode}" policy — every message on it waits for your approval` };
    const t = now();
    await store.adapters.update(() => { rec.policy = mode === null ? null : { mode, by, at: t }; });
    const told = store.audit({ kind: 'policy', op: 'set', scope: { kind: 'adapter', id: adapterId }, mode, at: t, by });
    notify([], { full: true });
    await told;
    return { ok: true, policy: policyFor(rec, null) };
  }
  async function setSenderHonesty(adapterId, value) {
    const rec = recordOrThrow(adapterId);
    const v = value === null || value === undefined ? null : !!value;
    await store.adapters.update(() => { rec.senderHonestyLine = v; });
    const told = store.audit({ kind: 'policy', op: 'sender-honesty-line', adapterId, value: v, at: now(), by: 'user' });
    notify([]);
    notifyOutbox([]);
    await told;
    return { ok: true, senderHonestyLine: { record: v, effective: honestyLineFor(rec) } };
  }
  /** Per-record options the adapter DECLARES (`OPTIONS`): a key it did not
   *  declare is refused by name; `''` restores the declared default. A
   *  change re-runs discovery (the include query decides what a
   *  conversation is). */
  async function setOptions(adapterId, patch) {
    const rec = recordOrThrow(adapterId);
    const mod = registry.vendor(rec.kind);
    const decls = (mod && mod.OPTIONS) || [];
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) { const err = new Error('options must be an object'); err.status = 400; err.code = 'bad-request'; throw err; }
    const next = { ...(rec.options || {}) };
    for (const [k, raw] of Object.entries(patch)) {
      const d = decls.find((o) => o.key === k);
      if (!d) { const err = new Error(`'${k}' is not an option of ${rec.label || rec.id} (declared: ${decls.map((o) => o.key).join(', ') || 'none'})`); err.status = 400; err.code = 'unknown-option'; throw err; }
      if (raw === null || raw === undefined) continue;
      if (typeof raw !== 'string') { const err = new Error(`'${k}' must be a string`); err.status = 400; err.code = 'bad-request'; throw err; }
      const v = raw.trim();
      if (v.length > (d.maxLength || 500)) { const err = new Error(`'${k}' is longer than ${d.maxLength || 500} characters`); err.status = 400; err.code = 'bad-request'; throw err; }
      const val = v || (d.default !== undefined ? d.default : '');
      if (Array.isArray(d.choices) && d.choices.length && !d.choices.includes(val)) { const err = new Error(`'${k}' must be one of ${d.choices.join(', ')} (got '${val}')`); err.status = 400; err.code = 'bad-request'; throw err; }
      next[k] = val;
    }
    const changedKeys = Object.keys(patch).filter((k) => next[k] !== (rec.options || {})[k]);
    const rebuild = changedKeys.some((k) => { const d = decls.find((o) => o.key === k); return d && d.rebuild; });
    // `relive`: an option the PUSH LANE reads (Gmail's topic / subscription)
    // restarts the lane alone — single-use, a fresh arm — never the adapter.
    const relive = !rebuild && changedKeys.some((k) => { const d = decls.find((o) => o.key === k); return d && d.relive; });
    await store.adapters.update(() => { rec.options = next; });
    // An option the adapter reads at CONSTRUCTION (Lark's brand = every host)
    // rebuilds the live instance; one that is read live (Gmail's query) keeps
    // it — the store owns every cursor, so a rebuild loses nothing durable.
    if (rebuild) dropLive(rec.id, 'options changed');
    else if (relive) { const e = live.get(rec.id); if (e) disarmPush(e, 'push options changed'); }
    notify([]);
    if (rec.enabled !== false) pass(rec.id, { force: true }).catch(() => {});
    if (engineCtx.timer) syncPushLanes().catch(() => {});
    return { ok: true, options: { ...next } };
  }

  return {
    clientFor, resolverFor, credentialFactsFor, credentialFacts, offeredCredentials, defaultCredentialKey, credentialLabelFor, connectableFor,
    newRecord, mountClientsFor, viewOptions, startOAuth, oauthStatus, oauthCancel, consentLandingOf, oauthLanding, oauthCallback, connect, reauthorize,
    recordOrThrow, safeFlow, finishAuth, narrowAuth, oauthNarrow, cancelAuth, onAuthDone, disconnect, referencesOf, remove, purgeAgain, setupView, duplicate,
    setLabel, setCustomSecret, adapterConfig, inlineLegacyClient, scheduleInline, inlineLegacyClients, stampIdentities, stampCredentialKeys,
    setEnabled, setAccountPolicy, setSenderHonesty, setOptions,
    connectOffer, connectOffers, connectTaught,   // lane pod-oauth-callback: the chat's Connect row
    consentChainOf,   // lane lark-consent-chain: the account row's «第 2/3 页»
  };
}

module.exports = { create };
