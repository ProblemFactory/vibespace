'use strict';
// ACCOUNT + USAGE ROUTES (decomposition #9): the central telemetry collector
// ingest, the usage-stats ledger routes (aggregate/pivots/pricing/rid-info),
// and the full accounts route family — Claude multi-subscription, pooled
// pseudo-accounts, long-lived tokens (oat01), Codex multi-subscription.
// Extracted VERBATIM. ORCH tier: decisions stay in src/accounts.js /
// account-pool-auto.js; this is HTTP wiring.
const fs = require('fs');
const os = require('os');
const { oauthUsageAccount } = require('../backend-caps.js'); // PURE: caps.oauthUsage — the OAuth usage-poll accounts
const { firstSigninDefault } = require('../signin-model.js'); // PURE (lane signin-card-real-screen): the card's first sign-in becomes the default only where nothing else could serve
const path = require('path');
const { spawn } = require('child_process');

const { mk } = require('./lazy.js');
const OF = require('./owner-facts.js'), ZD = require('../zone-days.js'), { zoneLabel } = require('../when-words.js');   // row B-6631 unit 4: the instance's zone, and the days it cuts
const IDENT = require('../account-identity.js');   // PURE (row B-87fd unit 2): the ONE «same account?» comparison
const { machineLoginOf } = require('../resume-account.js');   // PURE (row B-a69b): whose a machine's own login is, in the page's words
const { refusedByName } = require('../device-acts.js');   // row B-0577: a machine's «no» to an ask nobody pressed keeps its name
const { pressOfReq } = require('../routes/vault.js');   // row B-1bcc: whose act a page's request is on another machine
const AT = require('../routes/account-tails.js');   // B-ee0a: the no-vault credential door's person check; a paired machine's CLI-key tail kept

// The only=pivots answer (B-f95d ②): the asked crosses + the words that qualify them (as of / partial).
/** WHICH TIME A USAGE ASK IS ABOUT (row B-6631 unit 4, 主开发 r19523), by the instance's own clock and no other: a page names a span (today, yesterday, week, week-before: src/zone-days.js spanOf) or days
 *  (fromDay, toDay: both whole), and computes neither a midnight nor «yesterday until now»; `from` and `to` are instants, as ever. A name or a day that is none is refused, never answered as «all time» */
function askedRange(q, now = Date.now()) {
  const zone = OF.zone().zone, Z = ZD.daysOf(zone), base = { zone, now, from: q.from ? parseInt(q.from, 10) : null, to: q.to ? parseInt(q.to, 10) : null };
  if (q.span !== undefined) { const s = ZD.spanOf(String(q.span), zone, now); return s ? { ...base, ...s } : { error: `no span is called «${String(q.span).slice(0, 40)}»: today, yesterday, week or week-before` }; }
  for (const k of ['fromDay', 'toDay']) if (q[k] !== undefined && Z.startOf(q[k]) == null) return { error: `${k} «${String(q[k]).slice(0, 40)}» is not a day from 1970 on (YYYY-MM-DD)` };
  if (q.fromDay) base.from = Z.startOf(q.fromDay);
  if (q.toDay) base.to = Z.startOf(Z.dayPlus(q.toDay, 1)) - 1;
  return base;
}
/** …said on the answer: the zone the days are cut in (and its words), the day it is there now with its first instant, the asked range and its days, and the first and the last day that hold usage */
function clockOf({ zone, now, from, to }, held) {
  const Z = ZD.daysOf(zone), day = (ms) => (ms ? Z.at(ms).day : null), today = day(now);
  return { zone, words: zoneLabel(zone, now), now, today: { day: today, from: Z.startOf(today), until: Z.startOf(Z.dayPlus(today, 1)) }, from, to, days: { from: day(from), to: to == null ? null : day(to) }, first: day(held && held.from), last: day(held && held.to) };
}
/** the measures a folder's three can be picked by: those that one conversation has a part of (a ratio, or how many conversations, is none) */
const FOLDER_MEASURES = ['cost', 'requests', 'totalTokens', 'output', 'input', 'cacheRead', 'cacheWrite'];
const pivotsOnly = (a, zone, folder = null) => ({ ...(folder ? { folder: folder.key, by: folder.by, top: a.top || [] } : { pivots: a.pivots || {} }), zone, ...(a.asOf ? { asOf: a.asOf } : {}), ...(a.partial ? { partial: a.partial } : {}) });

// B-574d unit 1 (主开发 r3455 hold 1): accounts.json is written by the store writer, so A PERSON's ACCOUNT ACT (a key, a sign-in, a
// long-lived token, a pool, a name) answers only once its save is ON DISK, as the release's synchronous write was before its reply.
// ONE place for every /api/accounts write route (registered above them all, here and in the routes this module and usage-routes.js
// register later): a reply made after the act saved waits for the landing; not on disk ⇒ 503 by name (the change is kept and written
// again), never a silent «saved». A reply whose act saved nothing is not held. Agents' and machines' saves do not pass here.
function answerAfterLanding(accounts, res, ctx = null) {
  if (typeof accounts.persisted !== 'function') return;
  const seq0 = typeof accounts.saveSeq === 'function' ? accounts.saveSeq() : 0, json = res.json.bind(res);
  // r3763 (the should): THIS request's saves (the door's context counts the saves made in its async chain); without a context (a caller
  // outside the door) the manager's own count since the request began
  const savedHere = () => (ctx ? ctx.saves > 0 : typeof accounts.saveSeq === 'function' && accounts.saveSeq() !== seq0);
  res.json = (body) => {
    if (!savedHere() || res.statusCode >= 400) return json(body);   // r3977: an error reply (a failed act) is never held for a landing
    // r3763 REQUIRED 3: THE WRITER's OWN ANSWER ROAD (persisted(answer) → durable(file, {answer})): a reply made there goes out even
    // inside the hub's exit flush — a reply made from a promise's then is never sent at a stop, and a retry after the restart would add
    // the same sign-in twice
    const answer = (ok) => {
      try { require('../store-writer.js').identityAtExit(res); } catch { }   // an answer on the landing's road may be made inside the exit's flush
      if (ok || res.statusCode >= 400) return json(body);
      const w = (typeof accounts.whyNotDurable === 'function' && accounts.whyNotDurable()) || {};
      // r3763 (the should): the act's own answer kept beside it (a mint's id, a sign-in's start) — never replaced by the words alone
      res.status(503); return json({ ...(body && typeof body === 'object' && !Array.isArray(body) ? body : {}), error: `saved here, but accounts.json is not on disk yet${w.why ? ` (${w.why})` : ''} — VibeSpace keeps the change and writes it again`, code: 'not-durable', notOnDisk: true });
    };
    accounts.persisted(answer, require('../store-writer.js').pageWait(res));   // (a page's wait ends with the drive's silence; what a sign-in itself waits for, src/accounts.js `landed`, does not)
    return res;
  };
}

// 主开发 r3977 (1): A FAILED LANDING IS SAID AS WHAT IT IS — 503 not-durable by its code (the page's own «not on disk» words), never a plain refusal
const notDurable = (res, e, extra = {}) => res.status(503).json({ error: e.forPerson || e.message, code: 'not-durable', notOnDisk: true, ...(e.landingOwed ? { success: true, kept: true } : { notKept: true }), ...extra });   // (`success`: the act is done, and its caller goes on by it)   // r14791 (A): the person reads the writer's message (forPerson, bounded) where it gave one
const failAcct = (res, e, more = {}) => (e && e.i18n && ['pool_empty', 'default_unfit', 'provider-unknown'].includes(e.code) ? res.status(409).json({ error: e.message, code: e.code, i18n: e.i18n }) : e && (e.code === 'accounts_unread' || e.code === 'providers_unread' || e.code === 'providers_damaged') ? res.status(503).json({ error: e.message, code: e.code }) : e && e.code === 'pool_changed_elsewhere' ? res.status(409).json({ error: e.message, code: e.code, ...(e.field ? { field: e.field } : {}) }) : e && e.code === 'not-durable' ? notDurable(res, e) : res.status(400).json({ error: e.message, ...(refusedByName(e) ? { code: e.code } : {}), ...more }));   // (r3886 (B), r3908) a list change while the provider store cannot be read, and a stale dialog's edit, answer their codes

function create({ app, rootDir, HOST, CLAUDE_CMD, cliCmds = null, NODE_CMD,
  CLAUDE_SUBSCRIPTION_LOGIN_HELPER, activeSessions, auth, engine,
  serverSetting, recordUsageAttribution, liveAccountIdSet, roadOf = null, openRoads = null, serverNotice = () => 0, openPages = () => 0, broadcastActiveSessions = () => { }, broadcastAll = () => { },
  buildClaudeSubscriptionLoginCommand, getAccounts, getHosts, getMounts, getModels = () => ({}), refreshModels = () => { }, getIntegrations = () => null,
  getTelemetry, getUsageHistory, getLoginExpiryWatch, getCliCmds = () => null, harnessSetting = null, getTasks = () => null }) {
  const { clearSealedOrders } = engine;
  // r4: a conversation whose cold restart is already in flight is never handed to
  // a client again (a second request resumes it twice) — the engine's ONE rule
  const hotPool = (id) => { const p = accounts.get(id); return !!(p && p.hot) && require('../backend-caps.js').capsOf(p.backend || 'claude').hotSwitch === 'verified'; };   // B-4b27: its running conversations read the moved link by themselves: no page restarts one, so none is claimed
  const claimRestarts = (affected, turns = null) => (typeof engine.claimColdRestarts === 'function' ? engine.claimColdRestarts(affected, undefined, { turns }) : affected);   // `turns`: which turn each was in as the edit was made (the engine's turnsNow)
  const accounts = mk(getAccounts);
  // B-574d (主开发 r18248): A SIGN-IN ACT WAITS FOR ITS LANDING BESIDE THE LOOP. The whole body of such a door is an act of the accounts store (accounts.landed): it runs at its turn, goes on behind each landing it
  // waits for (`yield* accounts.adding(…)`), and its reply is made in that landing's own step, so it goes out inside the hub's exit flush too (r3763 required 3)
  const asAct = (res, body, off = null) => { accounts.landed(body(), (e) => { if (off) off(); if (e) failAcct(res, e); }); };   // `off`: what the press marked (`accounts.going`), taken off at the act's end
  // the B-f276 family (lane bl-windows, 主开发 r3104 (a)) — registered FIRST, before every /api/accounts route of this module: while the accounts are HELD every road that looks an account up — by id, a
  // pool, a sign-in, a key, a tail — answers the hold's words (503 accounts_unread), never «unknown account» / «not found» from the
  // EMPTY list; the list itself (GET /api/accounts) answers with `held`
  if (typeof app.use === 'function') app.use('/api/accounts', (req, res, next) => {
    let h = null; try { h = typeof accounts.held === 'function' ? accounts.held() : null; } catch { h = null; }
    if (h && !(req.method === 'GET' && (req.path === '/' || req.path === ''))) return res.status(503).json({ error: h.why, code: 'accounts_unread' });
    if (req.method !== 'GET') { const ctx = { saves: 0 }; answerAfterLanding(accounts, res, ctx); return require('../accounts.js').countingSaves(ctx, next); }   // the request's saves counted in its own context (r3763)
    return next();
  });
  const hosts = mk(getHosts);
  const mounts = mk(getMounts);
  const telemetry = mk(getTelemetry);
  const usageHistory = mk(getUsageHistory);
  // THE SHADOW USAGE INDEX IS RETIRED (row B-360d unit 1, the design read w0r2kz4cb law 1): the Usage window answers from the
  // ledger's own cells (usage-history aggregateCells); one derived store, no second copy of every row on disk.
  setTimeout(() => { require('./usage-index-retire.js').removeRetiredUsageIndex({ dataDir: path.join(rootDir, 'data') }).catch(() => { }); }, 30000).unref?.();   // its files leave the hub's disk at every start, off the loop (law 1)
  // THE MANUAL RESET-CREDIT USE (design-reset-credits p2): the preview + the
  // POST, thin over the engine (src/routes/reset-credit.js)
  require('../routes/reset-credit.js').registerResetCreditRoutes(app, { engine });
  // THE ACCOUNT'S MODELS (design q-053 r1 §3, lane provider-record): data/providers.json + the account dialog's model
  // section's two routes (src/routes/account-models.js); a built-in provider's rows are its harness's catalog NOW
  const providers = require('./provider-store.js').create({ dataDir: path.join(rootDir, 'data'), catalogOf: (h) => { const m = getModels(); return m && Array.isArray(m[h]) ? m[h] : null; }, onLift: () => { try { broadcastAll({ type: 'providers-changed', what: 'read', id: null }); } catch { } try { if (typeof accounts.providersChanged === 'function') accounts.providersChanged(); } catch { } } });   // (B-f276 family) a held providers.json read again: every list re-reads
  if (typeof accounts.setProviderLookup === 'function') accounts.setProviderLookup((acct) => providers.forAccount(acct), { clean: typeof providers.readClean === 'function' ? () => providers.readClean() && !(typeof providers.damaged === 'function' && providers.damaged()) : true, unread: () => (typeof providers.unread === 'function' ? providers.unread() : null), damaged: () => (typeof providers.damaged === 'function' ? providers.damaged() : null) }); /* (the move onto 2.369.418) the store-read hold's LIVE answer, read at each prune: held, or lifted EMPTY over torn bytes kept aside (as the Vault's remover refuses a key a kept copy names), is the cure's «unreadable» — nothing pruned; a value read once at the start refused every prune after a held start lifted */ // SEAM (int329): wire P0a's provider store into P0b/latents' pool decisions when the account manager supports it (a usage-only route stub passes getAccounts:()=>({})) — accounts.memberProviderOf then reads each account's provider record (q-053 P0b / q-055 M1-M2)
  // lane lg-providers U2: a `pv-<id>` account spawns through the provider's own road (its key from the vault, its own empty home)
  if (typeof accounts.setFallbackStatusLookup === 'function' && typeof engine.fallbackStatus === 'function') accounts.setFallbackStatusLookup((id) => engine.fallbackStatus(id));   // (B-d578 F3b) the pool row's fallback counts
  if (typeof accounts.setSignInRefusals === 'function' && typeof engine.signInRefusedAt === 'function') accounts.setSignInRefusals((id) => engine.signInRefusedAt(id));   // row B-8764: the account's row says that its sign-in was refused
  if (typeof accounts.setProviderRows === 'function') accounts.setProviderRows(() => { const open = (() => { try { const v = require('../secret-box.js').vaultForDir(path.join(rootDir, 'data')); return !!v && v.state() === 'unlocked'; } catch { return false; } })(); return require('../model-providers.js').rosterRowsOf(providers.thirdParty(), { usable: (p) => open && providers.hasKey(p.id), whyNot: (p) => (!open ? 'vault-locked' : !providers.hasKey(p.id) ? 'no-key' : null) }); }, () => require('../model-providers.js').rowsNotFor(providers.thirdParty()));   // lane lg-providers U5: the rows every page lists (U1 cure: usable = the vault open AND the record's entry in it, read off its names)
  if (typeof accounts.setProviderSpawn === 'function') accounts.setProviderSpawn(require('./provider-spawn.js').create({ providers, dataDir: path.join(rootDir, 'data') }), (id, be, model) => require('./provider-spawn.js').modelFor(providers, id, model, be));
  require('../routes/account-models.js').registerAccountModelRoutes(app, { accounts, providers });
  // THE THIRD-PARTY PROVIDERS (lane lg-providers, B-d578 U1): the wizard's doors — add from a shipped preset (the key sealed
  // in the vault first), a new key, rename / address / default, remove; each write re-announces the account lists
  // THE PROVIDER TEST (lane lg-providers U4): the harness's own CLI, once, at a person's press — empty homes, a third party only
  const tester = require('./provider-test.js').create({ providers, cliFor: async (be) => { const c = getCliCmds(); if (c && typeof c.check === 'function') return c.check(be, { force: true }); return c && typeof c.current === 'function' ? c.current(be) : null; }, agentEnv: () => require('../ws-handler').agentEnv() });   // cliFor: the CLI the login shell finds now (as the usage door)
  require('../routes/providers.js').registerProviderRoutes(app, { providers, tester, onChange: ({ what, id }) => { try { broadcastAll({ type: 'providers-changed', what, id }); } catch { } try { return typeof accounts.providersChanged === 'function' ? accounts.providersChanged() : null; } catch { return null; } } });
  // MODELS AT A SESSION (q-053 §3, lane models-at-session): a new / running conversation's menu = its account's provider's rows
  // (GET /api/available-models?session= | ?backend=&account=), and the listed-provider refresh — a person's press, the vault
  // open, once a minute, cached on the record (src/server/provider-models.js: THE one new vendor request)
  const refresher = require('./provider-models.js').create({ providers, vaultState: () => { const v = require('../secret-box.js').vaultForDir(path.join(rootDir, 'data')); return v ? v.state() : 'not_set_up'; }, keyOf: require('./provider-models.js').vaultKeyOf({ getIntegrations, providers }) });
  // THE CLI'S OWN MODEL LIST (lane agy-models-report): `agy models` for ONE account on a person's act — a model menu OPENED or
  // «Refresh from Antigravity» — never a timer, never at boot, never per spawn (src/server/cli-models-door.js); its completion
  // re-reads every open menu once (available-models-dirty — that re-read carries no `list`, so it cannot list again)
  // the maker returns the door AND its mint, once: the mint goes to the ONE route registrar below, never anywhere else
  const { door: modelsDoor, mint: modelsMint } = require('./cli-models-door.js').createCliModelsDoor({
    accounts, harnessOf: (id) => { try { return require('../harnesses').get(id); } catch { return null; } },
    cliCmds: { check: (...a) => (getCliCmds() ? getCliCmds().check(...a) : Promise.resolve(null)), current: (be) => (getCliCmds() ? getCliCmds().current(be) : null) },
    dataDir: path.join(rootDir, 'data'), agentEnv: () => require('../ws-handler').agentEnv(),
    onListed: ({ backend, account }) => { try { broadcastAll({ type: 'available-models-dirty', backend, account }); } catch { } },
  });
  // B-0444 (主开发 r11531 / r11539) — THE CATALOG READ BY HOME: a harness whose descriptor declares `modelHomes` (codex: its CLI writes its
  // list into the home it runs under) reads the homes the accounts module names (accounts.cliHomes); a menu of a home answers that home's
  // list, else the harness's whole answer (the JOIN); a fresher list re-reads every open menu once (available-models-dirty)
  const homeLists = (b) => { try { const h = b ? require('../harnesses').get(b) : null; return h && h.modelHomes ? h.modelHomes : null; } catch { return null; } };
  for (const h of (() => { try { return require('../harnesses').list(); } catch { return []; } })()) if (h && h.modelHomes) h.modelHomes.attach({ dataDir: path.join(rootDir, 'data'), homes: () => (typeof accounts.cliHomes === 'function' ? accounts.cliHomes(h.id) : []), notify: () => { try { broadcastAll({ type: 'available-models-dirty', backend: h.id }); } catch { } }, writer: () => require('../store-writer.js').storeWriter(), remoteFs: () => (app.locals && typeof app.locals.getRemoteFs === 'function' ? app.locals.getRemoteFs() : null) });   // B-0444's second unit: a paired machine's own list, by the hub's ONE remote read
  // THE CATALOG OF A HARNESS as the menus read it: the home's own list (a conversation's account), else the hub's list (the join) — ONE
  // function, handed to the provider menus here and to the open spec's levels below (主开发 r14916: never a second list)
  const catalogOfHome = (h, home) => { const L = home ? homeLists(h) : null; const own = L ? L.listFor(home) : null; if (own) return own; const m = getModels(); return m && Array.isArray(m[h]) ? m[h] : null; };
  require('./conversation-ops.js').provide({ catalogOf: catalogOfHome });
  require('../routes/provider-models.js').registerProviderModelRoutes(app, { accounts, providers, activeSessions, catalogOf: catalogOfHome, refreshModels, refresher, modelsDoor, modelsMint,
    keptOf: (b, host) => { const L = require('./cli-model-catalog.js').keptLists; return Object.prototype.hasOwnProperty.call(L, b) ? L[b](host) : null; },   // 主开发 r15168: a program whose list cannot be read — whose list stands in its place
    homes: { handles: (b) => !!homeLists(b), hostReady: async (b, host, by) => { const L = homeLists(b); if (L && typeof L.hostReady === 'function') await L.hostReady(host, by); }, hostList: (b, host) => { const L = homeLists(b); return L && typeof L.hostListFor === 'function' ? L.hostListFor(host) : null; }, ready: async (b, key) => { const all = b ? [homeLists(b)] : (() => { try { return require('../harnesses').list().map((h) => h && h.modelHomes).filter(Boolean); } catch { return []; } })(); await Promise.all(all.filter(Boolean).map((L) => L.ready(b ? key : null, { dataDir: path.join(rootDir, 'data') }))); refreshModels(); } } });
// A SUCCESSFUL LOGIN is the one moment the login-expiry watch's picture is
// stale by construction: the deadline it warned about no longer exists. Its
// poll is 5 min, which is a long time to keep staring at a red chip and an
// inbox item about the thing you JUST fixed — so every finalize route sweeps
// it right here. The sweep is the SINGLE reader: it asks accounts.loginStateOf
// (exactly what the roster row's `loginState` — the chip — is built from), so
// the chip and the inbox can never disagree about what it found, and there is
// no second credential reader to drift. Failure is logged, never thrown: a
// login must not fail because a follow-up sweep did.
const sweepLoginExpiry = (why) => {
  try {
    const w = getLoginExpiryWatch ? getLoginExpiryWatch() : null;
    if (!w?.sweep) return null;
    const r = w.sweep();
    const cleared = (r?.resolved || []).reduce((n, x) => n + (x.n || 0), 0);
    if (cleared) console.log(`[login-expiry] immediate sweep after ${why}: ${cleared} warning(s) cleared`);
    return r;
  } catch (e) { console.log('[login-expiry] immediate sweep failed:', e.message); return null; }
};
// ONCE PER LOGIN, NOT ONCE PER POLL (round-2 verifier). `/relogin-finalize` is
// a WATCHER endpoint: manage-agents polls it every 3 s for up to 5 minutes,
// and for a record whose login is already on disk the answer is the SAME
// `outcome:'same'` every time. A side effect hung on that answer runs ~100×
// per re-login — a polled route may not carry an unbounded per-call side
// effect.
//
// It also cannot be a plain "already swept this account" latch. Re-logging an
// account that is STILL logged in answers 'same' from the very first poll,
// minutes before the user finishes the browser flow, so a boolean latch would
// skip exactly the sweep that matters. The gate is therefore the answer's own
// CREDENTIAL FINGERPRINT — the fields that can only change when the file the
// login writes changes: which outcome, which record, which identity, which
// access token. Same fingerprint ⇒ the credentials did not move ⇒ there is
// nothing new for the watch to find. This reads the ANSWER the route already
// has; it is NOT a second credential reader (the sweep stays the single one).
const lastLoginFingerprint = new Map(); // accountId → fingerprint of the last answer we swept on
const FINGERPRINT_CAP = 500;            // bounded by the roster in practice; a hard ceiling anyway
const loginFingerprint = (r) => {
  const a = r?.account || r; // reloginResolve WRAPS the finalize result; finalizeSubscription IS it
  return [r?.outcome || '', a?.id || r?.movedTo?.id || '', String(a?.email || r?.freshEmail || '').trim().toLowerCase(), a?.expiresAt ?? ''].join('|');
};
/** Sweep only on the TRANSITION — the first finalize answer that differs from
 *  the last one we swept for this record. Returns whether it swept. */
const sweepOnLoginTransition = (id, r, why) => {
  const fp = loginFingerprint(r);
  if (lastLoginFingerprint.get(id) === fp) return false;
  if (lastLoginFingerprint.size >= FINGERPRINT_CAP) lastLoginFingerprint.clear();
  lastLoginFingerprint.set(id, fp);
  sweepLoginExpiry(why);
  return true;
};
// A LOGIN SUCCEEDING IS ALSO A QUOTA EVENT (2026-09-08, the new-member
// incident). The member that just logged in has NO usage reading, and "no
// usage data" is precisely what the pool and auto-resume saw for the fresh
// subscription the owner added in the middle of a full-pool exhaustion: the
// pool parked eight conversations on it, auto-resume re-armed them for a reset
// EIGHT HOURS out, the auto-cli panel read failed and backed off, and nothing
// ever looked again — the owner released them by typing. So the ONE read of
// that member's usage and the pool re-evaluation that follows it hang HERE,
// on the login edges the finalize routes already detect.
//
// SAME TRANSITION DETECTION, ITS OWN LATCH. The predicate is the existing
// `loginFingerprint` — the fields that can only change when the file the login
// writes changes, read off THE ANSWER THE ROUTE ALREADY HOLDS (never a second
// credential reader). `/relogin-finalize` is polled every 3 s for up to 5 min,
// and the Add-subscription and codex device-auth finalizes are polled the same
// way, so a side effect hung on the raw answer would run ~100× per login and
// spawn ~100 CLI panels. The latch is separate from the expiry sweep's on
// purpose: those two routes call `sweepLoginExpiry` UNCONDITIONALLY (there is a
// documented reason — the pre-merge sweep is the only one on every non-merge
// exit), so sharing one map would silently couple "we already swept" to "we
// already read the usage" and disabling either would disable the other.
//
// WAKE THE RECORD THE LOGIN LANDED IN, not the record that was asked about:
// 'moved' relocated the credentials into ANOTHER record, and the auto-merge
// exit keeps the SURVIVOR. Waking the throwaway would spawn a panel read for a
// record about to stop existing and leave the one the pool actually holds
// unread.
//
// FIRE-AND-FORGET: a login must never wait on, or fail because of, a quota
// read. The promise is returned only so a test can await the edge.
const lastWakeFingerprint = new Map(); // accountId → fingerprint of the last answer we woke on
const wakeOnLoginSuccess = (id, r, why, memberId = null) => {
  try {
    const target = memberId || id;
    if (!target) return null;
    try { engine.noteSignedIn?.(target); } catch { }   // row B-8764: before the comparison below, which does not tell one Codex sign-in of an account from its next; nothing is asked where no refusal stands
    const fp = loginFingerprint(r);
    if (lastWakeFingerprint.get(id) === fp) return null;
    if (lastWakeFingerprint.size >= FINGERPRINT_CAP) lastWakeFingerprint.clear();
    lastWakeFingerprint.set(id, fp);
    const p = Promise.resolve(engine.onMemberLoginSuccess?.(target, why))
      .catch((e) => { console.log('[pool] login wake failed:', e.message); return null; });
    // OBSERVABILITY SEAM, not a control path: nothing in production reads this.
    // A fire-and-forget side effect is exactly the shape a regression can pass
    // vacuously against ("it did not fire" is indistinguishable from "we looked
    // too early"), so the promise is parked where the suite — and a human in a
    // REPL — can await the edge before asserting about it.
    app.locals._lastLoginWake = p;
    return p;
  } catch (e) { console.log('[pool] login wake failed:', e.message); return null; }
};
// ── Central collector (team deployments): other instances POST their batches
// here (telemetry.forwardUrl → https://<collector>/api/telemetry/ingest).
// Enabled ONLY when VIBESPACE_TELEMETRY_INGEST_TOKEN is set — the shared
// Bearer token is both the on-switch and the whole gate (cookie-auth exempt
// in auth.js: remote instances have no cookie). Same privacy model as local
// events: names/stacks/metrics only, never content. ──
const TELEMETRY_INGEST_TOKEN = (process.env.VIBESPACE_TELEMETRY_INGEST_TOKEN || '').trim();
app.post('/api/telemetry/ingest', (req, res) => {
  // THE COLLECTOR'S VERDICT (src/telemetry.js) — one gate for this door and the maintainer hub's feedback doors
  const gate = require('../telemetry').collectorVerdict(req.headers.authorization, TELEMETRY_INGEST_TOKEN);
  if (!gate.ok) return res.status(gate.status).json({ error: gate.error });
  res.set(require('../feedback-forward-model.js').VERSION_HEADER, require('../../package.json').version);   // lane feedback-forward-404: a paused feedback forward asks again when its hub's release moves
  try {
    const n = telemetry.ingestRemote(req.body?.instance, req.body?.events);
    res.json({ success: true, n });
  } catch { res.json({ success: true, n: 0 }); }
});
app.get('/api/telemetry/central-summary', async (req, res) => {   // B-360d unit 2: the fleet's read and summing in the telemetry-summary worker
  try {
    res.json({ collector: !!TELEMETRY_INGEST_TOKEN, ...(await telemetry.centralSummary({ days: Math.min(parseInt(req.query.days) || 14, 90) })) });
  } catch (e) { res.status(e && e.status === 503 ? 503 : 500).json({ collector: !!TELEMETRY_INGEST_TOKEN, error: e && e.status === 503 ? `the fleet's telemetry files did not answer in time (${e.message})` : e.message }); }   // r887: `collector` rides the refusal (the page says a fleet's failure only where there is a fleet)
});

app.get('/api/usage-stats', async (req, res) => {
  try {
    // pick up anything new before answering — and answer only from the
    // SETTLED walk: the scan yields every MiB (perf ⑥), so a reader that did
    // not await would total a ledger the walk has not committed yet (or one a
    // scan already in flight is about to extend) — B-54e3 (主开发 r16052): for 20 s at most; past that the figures are as of the last
    // walk that ENDED and the answer SAYS it (`walk`: since when, and whether a disk does not answer), the window asks again by itself
    // ledger-boot-load follow-up: a PERSON'S Retry (retry=1, the Usage window's button) is attended — the first load is tried now
    if (req.query.retry === '1') { try { usageHistory.retryBootLoad?.(); } catch { } }
    // again=<walk.id of the answer before>: the window's own ask. That walk, or a later one, has ended well: answered at once, whole, and no walk
    // is started for it (on a slow disk the next one would keep this answer from being whole as well)
    const again = usageHistory.walkNoOf(req.query.again), has = again > 0 && usageHistory.walkIn(again);
    // only=pivots (B-f95d ②, 2.369.274): a panel that came on screen asks for
    // ITS pivot — the answer is { pivots, asOf?, partial? }, never the totals and
    // groups the window already holds (All time here: 5.1 MB it would re-send) — B-54e3 (主开发 r16419): and at once, from what the ledger holds: it is a split of
    // totals already drawn, so it begins no walk and waits for none (beside one that stands the panel said «Loading…» for twenty seconds)
    // only=folder&folder=<its key in groups.project>&by=<a measure>: who used most in ONE folder, the three of them picked here (the two crosses that say it are a row a conversation: 14 MB at 14 000 of them, for three names).
    // Of figures already drawn as well: it begins no walk and waits for none
    const folder = req.query.only === 'folder' ? { key: String(req.query.folder || ''), by: String(req.query.by || 'cost') } : null;
    if (folder && (!folder.key || !FOLDER_MEASURES.includes(folder.by))) return res.status(400).json({ error: folder.key ? `by: one of ${FOLDER_MEASURES.join(', ')}` : 'folder: a key of groups.project' });
    const onlyPivots = req.query.only === 'pivots' || !!folder;
    if (!has && !onlyPivots) usageHistory.scan();
    // B-cdad (主开发 r8851): THE EARLY ASK (early=1 — the Usage window's FIRST ask only; every other caller is answered as before): the
    // walk in flight is awaited at most 1.5 s (usageHistory.earlyWalkMs: a suite's seam) (else this answer is as of the last walk that settled — no half
    // ledger: a walk appends at its end — and says so: early.walk); the fold answers from memory and says what it left out
    const early = req.query.early === '1';
    let walking = false;
    if (has || onlyPivots) { /* nothing to wait for */ } else if (early) { let tm = null; walking = await Promise.race([usageHistory.scanSettled().then(() => false), new Promise((r) => { tm = setTimeout(() => r(true), usageHistory.earlyWalkMs || 1500); })]); clearTimeout(tm); }
    else walking = !!(await usageHistory.figuresSettled())?.walking;
    const told = onlyPivots ? {} : usageHistory.walkTold(walking, again);   // asked BEFORE the fold: a walk that ends beside it is not in its figures (B-9a2a: the fold writes on it what of the hub's own rows it had to go without)
    const range = askedRange(req.query); if (range.error) return res.status(400).json({ error: range.error });
    const { from, to, zone } = range;
    const backend = req.query.backend || null;
    // account = comma list of ledger bucket keys (account ids / '__global__')
    const accounts = req.query.account ? new Set(String(req.query.account).split(',').filter(Boolean)) : null;
    // pivot = comma list of 'dimA:dimB' 2-D crosses (dashboard split-series
    // panels, e.g. pivot=day:account) — validated + capped in aggregate/here
    const pivots = req.query.pivot
      // Cap 8 since 2026-09-10 (the window then asked for its two origin
      // crosses on TOP of the dashboard's; since B-f95d ② it asks only for what
      // a panel draws, but a custom dashboard can still draw several) — a cap
      // of 6 would silently drop a panel's pivot and leave it rendering a hole.
      ? String(req.query.pivot).split(',').map((s) => s.split(':')).filter((p) => p.length === 2).slice(0, 8)
      : null;
    // host = the DEVICE filter ('local' | a host id) — top-level over the view
    const hostFilter = req.query.host ? String(req.query.host) : null;
    const ac = new AbortController(); // B-9428 r3: a request that went away leaves the fold queue
    req.on?.('close', () => { if (!res.writableEnded) ac.abort(); });
    let answer;
    const rows = req.query.road === 'rows';   // B-360d unit 1: ?road=rows folds the ROWS (the release's road — the same answer, read from the ledger: a check, and the suites that drive the cold worker)
    // A TEAM IS ONE ROW of `groups.session` here (and of a cross that has the conversations on an axis), with its members on it: src/server/usage-teams.js. This route alone: every other reader of the ledger asks by conversation
    const teams = require('./usage-teams.js').teamsNow({ tasks: getTasks(), nameOf: (key) => { const acts = require('./conversation-ops.js').provide({}).teamActs; return acts ? acts.nameOf(key) : null; } });
    try { answer = await usageHistory.aggregateAsync({ from, to, zone, backend, accounts, hostFilter, pivots: folder ? null : pivots, ...(folder ? { folder } : {}), ...(teams.length ? { teams } : {}), ...(rows ? { rows: true } : {}), ...(early ? { early: true } : {}) }, { signal: ac.signal, note: onlyPivots ? null : told }); } catch (e) {
      // ledger-boot-load follow-up: LOADING is a STATE — its words and the time to ask again (the window does, by itself)
      if (e && e.code === 'LOADING') return res.status(503).json({ error: String(e.message || e), code: 'LOADING', nextTryAt: Number.isFinite(e.nextTryAt) ? e.nextTryAt : null, running: !!e.running });
      return res.status(e && e.code === 'BUSY' ? 429 : 503).json({ error: 'usage summary failed — ' + ((e && e.message) || e) + (e && /ABORTED|FOLD_TOO_BIG|STUCK/.test(e.code || '') ? '' : '; retry'), code: (e && e.code) || null });
    }
    // lane ledger-dedup-law F4: a machine whose usage is NOT being recorded (its shard out of shape) is said in the window —
    // a state the answer carries, never only a console line
    // B-cdad: what the early answer left out — the older days (olderBefore), straddling slots' older rows, the walk in flight; none: no field
    if (early) { const e = { ...(answer.early || {}), ...(told.walk ? { walk: true } : {}) }; answer = { ...answer }; if (Object.keys(e).length) answer.early = e; else delete answer.early; }
    answer = { ...answer, ...told };
    const paused = usageHistory.ingestPaused?.() || [];
    if (paused.length) answer = { ...answer, ingestPaused: paused };
    // record 3128's hole (主开发 r8906): a month whose newest usage still WAITS on its paired machine (its ledger file being read or
    // checked, or not read) is said — never a silent smaller number
    const waiting = usageHistory.ingestWaiting?.() || [];
    if (waiting.length) answer = { ...answer, ingestWaiting: waiting };
    // r3145 unit 2: the prices' state rides the answer — held: every cost reads «prices not known» on the page (they were priced at the
    // defaults for the estimate, never shown as the person's); torn / lifted: said once in place
    { const pf = usageHistory.pricesFacts ? usageHistory.pricesFacts() : null; if (pf) answer = { ...answer, prices: pf }; }
    if (!onlyPivots) answer = require('../usage-history.js').machinesSaid(answer, (id) => hosts.get(id)?.name);   // a machine by the name it has now, before each folder on it too
    res.json(onlyPivots ? pivotsOnly(answer, range.zone, folder) : { ...answer, clock: clockOf(range, answer.range) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
// SEVERAL SPANS IN ONE ASK (row B-6631, 主开发 r19538): what each account used today and in seven days, each beside a span of the same length (Manage agents). As four asks of the route above it was
// four waits for the walk, four folds and every group sent four times. THE PAGE NAMES THEM (r19523: it computes neither a midnight nor «yesterday until now»): names=today,yesterday,week,week-before
// (src/zone-days.js spanOf, by the instance's own zone). Each ends with the quarter-hour that runs, so that the cells answer it and no old row is read for an edge · early=1 as above: what the
// hub holds now, and what it leaves out is said · host=<'local' | a paired machine's id>: only what ran there · split=1: and what each program used of each account, as the cross `backend:account` of the
// route above · the answer: { spans: [{ name, from, to, totals, range, groups: { account, pool }, pivots? }], clock: { zone, words, now, today: { day, from, until } }, since?: when the ledger begins,
// early?, walk?, partial?, asOf?, ingestPaused?, ingestWaiting?, prices? }
const spansSlow = { at: 0, held: 0 };   // the journal's line: once a minute at most, with how many it held back
app.get('/api/usage-stats/spans', async (req, res) => {
  try {
    const now = Date.now(), zone = OF.zone().zone, Z = ZD.daysOf(zone), until = Math.ceil((now + 1) / 9e5) * 9e5 - 1, names = String(req.query.names || '').split(',').filter(Boolean), spans = names.slice(0, 8).map((n) => ZD.spanOf(n, zone, until));
    if (!names.length || names.length > 8 || !spans.every(Boolean)) return res.status(400).json({ error: 'names: one to eight of today, yesterday, week, week-before', code: 'bad_spans' });
    const t0 = performance.now(), early = req.query.early === '1'; let walking = false, tm = null;
    usageHistory.scan();
    if (early) { walking = await Promise.race([usageHistory.scanSettled().then(() => false), new Promise((r) => { tm = setTimeout(() => r(true), usageHistory.earlyWalkMs || 1500); })]); clearTimeout(tm); }
    else walking = !!(await usageHistory.figuresSettled())?.walking;
    const told = usageHistory.walkTold(walking, 0), waited = performance.now() - t0, ac = new AbortController(); req.on?.('close', () => { if (!res.writableEnded) ac.abort(); });
    let got;
    try { got = await usageHistory.spansAsync(spans, { early, host: req.query.host ? String(req.query.host) : null, split: req.query.split === '1', signal: ac.signal, note: told }); } catch (e) {
      if (e && e.code === 'LOADING') return res.status(503).json({ error: String(e.message || e), code: 'LOADING', nextTryAt: Number.isFinite(e.nextTryAt) ? e.nextTryAt : null, running: !!e.running });
      return res.status(e && e.code === 'BUSY' ? 429 : 503).json({ error: 'usage summary failed — ' + ((e && e.message) || e), code: (e && e.code) || null });
    }
    const e = { ...(got.early || {}), ...(early && told.walk ? { walk: true } : {}) }, paused = usageHistory.ingestPaused?.() || [], waiting = usageHistory.ingestWaiting?.() || [], prices = usageHistory.pricesFacts ? usageHistory.pricesFacts() : null, took = performance.now() - t0;
    // the first week of real use tells what it costs (r19538): how long, how much of it was the wait, and how much there was to go through; no name and no sum
    if (took > 1000) { if (Date.now() - spansSlow.at < 60e3) spansSlow.held++; else { console.log(`[usage] the accounts' spans took ${(took / 1000).toFixed(1)} s, ${(waited / 1000).toFixed(1)} s of it waiting for the walk (${got.fold.cells} cells, ${got.fold.rowSlots} slots by their rows; ${got.fold.rows} rows in the ledger)${spansSlow.held ? `; ${spansSlow.held} more such since the last line` : ''}`); spansSlow.at = Date.now(); spansSlow.held = 0; } }
    const { early: _left, spans: _spans, ...rest } = got, today = Z.at(now).day;
    res.json({ spans: got.spans.map((s, i) => ({ name: names[i], ...s })), clock: { zone, words: zoneLabel(zone, now), now, today: { day: today, from: Z.startOf(today), until: Z.startOf(Z.dayPlus(today, 1)) } }, ...rest, ...told, ...(Object.keys(e).length ? { early: e } : {}), ...(paused.length ? { ingestPaused: paused } : {}), ...(waiting.length ? { ingestWaiting: waiting } : {}), ...(prices ? { prices } : {}) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
// Per-message account attribution for the msg-meta popup (2.266.1, user
// request): which account served this requestId, per the ledger's baked
// attribution (aname frozen at scan time; pool = billed THROUGH it).
app.get('/api/usage-stats/rid-info', async (req, res) => {
  try {
    // live stdout records carry NO requestId — message.id is the join field
    // both transports share (the 2.267.3 rule), so the popup can attribute
    // EVERY reply, not just history-rebuilt ones.
    const ev = await usageHistory.eventForMessage({ rid: req.query.rid ? String(req.query.rid) : null, mid: req.query.mid ? String(req.query.mid) : null });
    if (!ev) { const walk = usageHistory.walkState(); return res.json({ found: false, ...(walk ? { walk } : {}) }); }   // B-54e3 (主开发 r16052): not in the ledger as of the last walk that ended — one is out, and maybe a disk does not answer
    let poolName = null;
    try { poolName = ev.pool ? (accounts.get(ev.pool)?.name || null) : null; } catch { }
    let hostName = null;
    try { hostName = ev.host ? (hosts.get(ev.host)?.name || null) : null; } catch { }
    // be/model/effort (additive): the popup names the RIGHT machine login for a
    // global-bucket event (codex = the ChatGPT login, not "CLI login") and can
    // show the ledger's served model / codex effort when the record has none.
    res.json({ found: true, acct: ev.acct || null, aname: ev.aname ? require('../accounts').maskDefaultKeyName(ev.aname) : null,   /* B-ba7d: an event under the old default name never answers the tail */ atype: ev.atype || 'global', pool: ev.pool || null, poolName, host: ev.host || null, hostName, be: ev.be || 'claude', model: ev.model || null, effort: ev.effort || null });
  } catch (e) { if (e && e.code === 'LOADING') return res.json({ found: false, loading: true }); res.status(500).json({ error: e.message }); } // lane ledger-boot-load: a first load that failed is «still loading», never «not in the ledger yet»
});
// B-f276's family (主开发 r3145 unit 2, lane bl-ci): the person's prices HELD (pricing.json could not be read) — the editor's read and its
// save are refused BY NAME (503 prices_unread, the hold's words): never the defaults shown as theirs, never a save written over the file
const pricesHeldRefused = (res) => { const h = usageHistory.pricesHeld ? usageHistory.pricesHeld() : null; if (!h) return false; res.set('Cache-Control', 'no-store'); res.status(503).json({ error: usageHistory.pricesWords(), code: 'prices_unread', held: h }); return true; };
app.get('/api/usage-stats/pricing', (req, res) => { if (pricesHeldRefused(res)) return; res.json({ pricing: usageHistory.pricingView ? usageHistory.pricingView() : usageHistory.pricingTable(), ...(usageHistory.pricesTorn && usageHistory.pricesTorn() ? { torn: usageHistory.pricesTorn() } : {}) }); }); // the editor: the effective table + its sources (lane cli-update-needs-nothing)
app.post('/api/usage-stats/pricing', (req, res) => {
  if (pricesHeldRefused(res)) return;
  try { usageHistory.setPricing(req.body || {}); require('./spend-guard.js').teamPayNow()?.priced(); res.json({ success: true, pricing: usageHistory.pricingView ? usageHistory.pricingView() : usageHistory.pricingTable() }); }
  catch (e) { const a = require('../usage-history.js').pricesSaveAnswer(e); res.status(a.status).json(a.body); }   // B-d578 P1-b follow: a refused rate says which (code rate-invalid); B-574d (r5013 (b)): a disk's refusal is the server's (500), no path
});
// B-ba7d: the accounts list carries NO key tail (the owner's decision 2026-11-18); the person's read of the tails is POST
// /api/accounts/tails (src/routes/account-tails.js — behind the person verdict)
require('../routes/account-tails.js').registerAccountTailRoutes(app, { accounts, providers });
app.get('/api/accounts', async (req, res) => {
  try {
    const machine = await accounts.machineLoginNow();   // row B-e5ba: the two files of the person's home beside the loop, bounded
    res.json(require('../routes/account-tails.js').accountsAnswer({ accounts, hosts, machine, identityGroups: engine.usageIdentityGroupsMemo ? engine.usageIdentityGroupsMemo() : null }));   // B-87fd (d): the groups the hub last built, never built here
  } catch (e) { res.status(500).json({ error: e.message }); }
});
// the B-f276 family (lane bl-windows, 主开发 r2947 (2)): a change over accounts that could not be read is refused BY NAME — 503 with its
// code and words (the dialog says nothing was changed and that it reads again by itself); every other refusal as before (400)
app.post('/api/accounts', (req, res) => asAct(res, function* () { res.json({ success: true, account: yield* accounts.adding(req.body || {}) }); }));
app.post('/api/accounts/import-cli', (req, res) => asAct(res, function* () { res.json({ success: true, account: yield* accounts.importingFromCli() }); }));
// Anthropic login state ON a remote host (subscription OAuth? console key?) —
// powers the Manage Agents accounts section when a host is selected.
app.get('/api/hosts/:id/accounts-status', async (req, res) => {
  const seen = require('./machine-programs.js').current();   // (what it said last goes beside an error; every machine's at once: GET /api/hosts/looks)
  try {
    const r = AT.keepHostCliTail(req.params.id, await hosts.accountsStatus(req.params.id, { by: pressOfReq(req) }));   // B-ee0a: its CLI-key tail is the person's read only
    // Same-account auto-recognition on the HOST side (2.205.0): a host dir
    // whose identity email matches a DIFFERENT existing subscription means
    // duplicate records of one real account — rename the host dir to the
    // survivor and fold the records (the local finalize path does the same
    // for local logins). Learned dir emails also backfill records that
    // never declared one (enables the =host-login link).
    // On macOS the Keychain service name is hashed from the dir path. Renaming
    // a host dir cannot migrate that item from this non-interactive server
    // context, so keep duplicate records rather than silently selecting stale
    // credentials or orphaning the fresh service.
    if (accounts && r.hostSubEmails && r.platform && r.platform !== 'darwin') {
      // THE BACKFILL AND THE FOLD DECIDE on the rows' emails (B-360d, 主开发 r1221 — a person's act): the sign-ins read NOW off the
      // loop and awaited; a row whose sign-in could not be read is neither backfilled nor folded into
      const compared = (accounts.list().accounts || []).filter((x) => oauthUsageAccount(x) || Object.prototype.hasOwnProperty.call(r.hostSubEmails, x.id)).map((x) => x.id);
      const { since } = await accounts.signinFactsNow(compared);   // the rows it compares, read now, bounded
      const readNow = (x) => !x.facts || x.facts.state === 'read';
      const thereOf = (id) => { const x = accounts.get(id), email = r.hostSubEmails[id]; return x && email ? IDENT.identityRecordOf({ harness: accounts._acctBackend(x), auth: { email, orgId: (r.hostSubOrgs || {})[id] || null } }) : null; };   // who a row's folder THERE is, as far as that machine says (.469: its organization, where it names one)
      const there = Object.fromEntries(Object.keys(r.hostSubEmails).map((id) => [id, thereOf(id)]).filter(([, v]) => v));
      const unjudged = (accounts.decisionList({ since }).accounts || []).filter((x) => compared.includes(x.id) && !readNow(x));
      if (unjudged.length) r.foldUnjudged = unjudged.map((x) => ({ id: x.id, name: x.name }));   // said: these rows were not compared
      for (const [dirId, email] of Object.entries(r.hostSubEmails)) {
        try {
          const em = String(email).trim().toLowerCase();
          const all = accounts.decisionList({ since }).accounts || [];
          const rec = all.find((x) => x.id === dirId);
          if (!rec || accounts.leavingOf?.(rec.id)) continue;   // r18363: a row on its way (being removed, or its folder holds a sign-in not known to be its own) is one with nobody, whatever that folder names
          // B-9f45: ONLY ROWS THAT ARE ONE ACCOUNT. A folder there that holds ANOTHER account's sign-in than its row's own is no second record
          // of one account: folding it merged two people's accounts into one row, on the first look at that machine (evaluateOnHost names
          // it, held-identity-mismatch). A row SIGNED IN HERE is the account its sign-in names, and that alone: one that names nobody is
          // folded with nothing (an address typed for it decides nothing), nor is one whose typed address differs from
          // it; one address in two organizations is two accounts, and two rows both signed in here are one only where that is SURE
          // (sameAccount's «same»: an organization one of them does not name proves nothing). A row not signed in here goes by its
          // typed address, or a name that is one. A row whose own sign-in could not be read now is not judged at all
          const wordOf = (x) => String(x.email || (/^\S+@\S+\.\S+$/.test(String(x.name || '').trim()) ? x.name : '')).trim().toLowerCase();
          const whoIs = (x) => accounts.identityRecordOf(x.id, { since });
          const isIt = (x) => { if (!x.loggedIn) return wordOf(x) === em; const w = whoIs(x); return !!w && w.address === em && !w.conflict; };
          if (!readNow(rec) || (wordOf(rec) && wordOf(rec) !== em)) continue;
          if (!rec.email && !rec.loggedIn && !rec.reloginAsk) { try { accounts.setEmail(dirId, email); } catch { } }   // a row signed in HERE whose login names nobody takes no address from there: that would be somebody else's word, and the next start there would read it as this account's own (B-a69b)
          if (rec.loggedIn && (!isIt(rec) || IDENT.sameAccount(whoIs(rec), there[dirId]) === 'different')) continue;   // …nor is one of the same address in another organization
          // (.469: with what is remembered of a row that is signed out, and never against the person's «another account»; the one that surely is it goes before one that only may be)
          const hit = accounts.rowOfAccount(rec.id, all.filter((x) => x.id !== dirId && !accounts.leavingOf?.(x.id) && oauthUsageAccount(x) && readNow(x) && isIt(x)), { since, there });
          const dup = hit.sure || (there[dirId] && there[dirId].org) ? hit.one : null;   // (a computer that does not say which organization that folder is of, as an older one: only what is known of the row itself folds it)
          if (dup) {
            // A Darwin VibeSpace marks these records local-only even when this
            // particular copy lives on a Linux host. Be conservative: check
            // before renaming so mergeSubscription cannot reject after the
            // host path has already changed.
            if (rec.localOnly || dup.localOnly) continue;
            // survivor = the OLDER record; rename the newer's host dir first
            const survivor = (dup.createdAt || 0) <= (rec.createdAt || 0) ? dup : rec;
            const gone = survivor === dup ? rec : dup;
            let moved = false;
            try { moved = (r.hostSubs || []).includes(gone.id) && await hosts.renameHostSubDir(req.params.id, gone.id, survivor.id); }
            catch (e) { if (refusedByName(e)) (r.foldHeld ||= []).push([gone.id, survivor.id]); throw e; }   // row B-0577: that machine's list did not let the hub move the folder: both rows stay, and each says why (src/lib/manage-agents.js)
            if (moved) {
              const i = r.hostSubs.indexOf(gone.id);
              if (i >= 0) r.hostSubs.splice(i, 1, survivor.id);
            }
            try { await accounts.landed(accounts.merging(gone.id, survivor.id, { preferFromCreds: false, liveAccountIds: liveAccountIdSet })); }
            catch (me) { if (me && me.code === 'not-durable' && me.landingOwed) { console.warn(`[accounts] ${me.message}`); } else if (me.code !== 'merge-account-live') throw me; /* live session — leave both records, merge on a later probe; a fold whose landing failed happened and is written again (r3977) */ }
          }
        } catch { /* best-effort per-dir; a failed merge keeps both records */ }
      }
    }
    // remember which accounts hold a login ON this host — every view (incl.
    // local, which probes no host) can then show "logged in on X" (2.204.0)
    try { accounts?.noteHostLogins?.(req.params.id, r.hostSubs || []); } catch { }
    // Per-account VERDICTS (B-f531, 2.244.0): the single evaluateOnHost
    // authority, computed against these LIVE facts — client surfaces render
    // these verbatim and never compute their own from page caches.
    try {
      const facts = { ...r, hostId: req.params.id, transport: hosts.get(req.params.id)?.transport === 'dial' ? 'dial' : 'ssh' };
      let allowShip = false;
      try { allowShip = !!serverSetting('accounts.shipSubscriptionToRemote'); } catch { }
      r.verdicts = {};
      for (const a of (accounts.list().accounts || [])) {
        try { r.verdicts[a.id] = accounts.evaluateOnHost(a, facts, { allowShip }); } catch { }
      }
    } catch { }
    // B-a69b: WHOSE THAT MACHINE'S OWN LOGIN IS, per harness — a start whose default is not used there runs on it, and the page names it before the press
    try { r.ownLogins = Object.fromEntries(require('../harnesses').list().filter((h) => h.creds?.hostFactsKey).map((h) => [h.id, machineLoginOf(r, h.creds.hostFactsKey)])); } catch { }
    // (.469) which organization a sign-in there is of was compared here and goes no further: no id of one is ever shown or sent to a page
    delete r.hostSubOrgs; for (const v of Object.values(r)) if (v && typeof v === 'object' && !Array.isArray(v)) delete v.orgId;
    seen?.looks.note(req.params.id, 'accounts', r);
    res.json(r);
  }
  catch (e) { const last = seen && seen.looks.last(req.params.id, 'accounts'); failAcct(res, e, last ? { last } : {}); }
});
// Import the console-login key minted on a REMOTE host into the central store
// (the store is host-agnostic — keys are pushed per-session wherever needed).
app.post('/api/accounts/import-cli-host', async (req, res) => {
  try {
    const { key, org } = await hosts.cliPrimaryKey(req.body?.hostId, { by: pressOfReq(req) });
    if (!key) return res.status(400).json({ error: 'no primaryApiKey on that host — log in to a Console account there first' });
    const hostName = (() => { try { return hosts.get(req.body?.hostId)?.name; } catch { return null; } })();
    asAct(res, function* () { res.json({ success: true, account: yield* accounts.adding({ name: (org || 'Console') + ' (API' + (hostName ? ', ' + hostName : '') + ')', key, source: 'cli-import', originHost: hostName }) }); });   // r18304: answered in the landing's own step, inside the hub's exit flush too
  } catch (e) { failAcct(res, e); }
});
/** whose press this is, for the mark beside what it sets (row B-6631; src/server/who-set.js) */
const whoSets = (req) => require('./who-set.js').ofReq(req, { sessions: activeSessions, idOf: require('../claude-lock-capture.js').addressableId });
app.post('/api/accounts/default', (req, res) => {
  // backend needed only when CLEARING (id null) — otherwise it's derived from
  // the account. Each backend (claude/codex) keeps its own default.
  // (row B-6631, the owner 2026-12-30) WHAT IS PAID BY USE, a third party's key or an API key of the list, becomes the default by a PERSON's press on this page alone (the page says what it costs before it asks): never an agent's, a job's, a key's or a script's
  if (accounts.paidByUse(String(req.body?.id || ''))) { const who = require('../routes/vault.js').personVerdict(req); if (!who.ok) return res.status(403).json({ code: who.code || 'human_only', error: 'only a person on this page starts new conversations on a key that is paid by use' }); }
  // `ifNow` (the «Undo» of a press): it takes back that press alone. Another choice made since, on another device, stands
  const be = req.body?.backend || 'claude'; if (req.body?.ifNow !== undefined && !accounts.held?.() && (req.body.ifNow || null) !== accounts.defaultOf(be)) return res.status(409).json({ code: 'default_moved', error: 'another choice was made since: nothing was changed' });
  try { accounts.setDefault(req.body?.id || null, be, { by: whoSets(req), undo: req.body?.ifNow !== undefined }); res.json({ success: true }); }
  catch (e) { failAcct(res, e); }
});
// reveal the decrypted key on request (the door: src/routes/account-tails.js revealKeyDoorOf — a set-up vault's window, else B-ee0a's
// person verdict)
const revealKeyDoor = AT.revealKeyDoorOf({ accounts });
app.get('/api/accounts/:id/key', revealKeyDoor);   // KEPT for pages loaded before this build (they reveal by GET); the same door, the same verdicts — on https or localhost (on plain http such a page's GET carries no Origin: refused until the page reloads)
app.post('/api/accounts/:id/key', revealKeyDoor);   // the page's road (B-ee0a): a plain-http page sends no Origin on a GET
app.patch('/api/accounts/:id', (req, res) => {
  try {
    let account = null;
    if (req.body?.name !== undefined) account = accounts.rename(req.params.id, req.body.name);
    if (req.body?.email !== undefined) account = accounts.setEmail(req.params.id, req.body.email);
    if (req.body?.note !== undefined) account = accounts.setNote(req.params.id, req.body.note);
    res.json({ success: true, account });
  } catch (e) { failAcct(res, e); }
});
// B-e381 (主开发 r4680): THE PERSON's DOOR for a kept sign-in folder — a person on this page only (an agent's, a job's or an automation's
// sign-in refused by name: personOnlyDoor); the removal's own road heals first, and the folder goes only when NO link reads it —
// else it is kept again and said again; a row whose folder is already gone is dropped and said. Nothing runs it on a timer or a start.
app.post('/api/accounts/kept/:id/wipe', (req, res) => {
  if (!AT.keptFolderDoor(req, res)) return;   // a person on this page only — an agent's, a job's or an automation's sign-in refused by name
  try {
    const r = accounts.retryKeptWipe(req.params.id, {
      chooseDefault: (poolId, from) => (typeof engine.decideDefaultTarget === 'function' ? engine.decideDefaultTarget(poolId, from) : null) || (typeof engine.fallbackDefaultTarget === 'function' ? engine.fallbackDefaultTarget(poolId, from) : null),
      chooseLink: (poolId, from, sid) => (typeof engine.removalTargetFor === 'function' ? engine.removalTargetFor(poolId, from, sid) : null),
    });
    res.json({ success: true, ...r });
  } catch (e) { failAcct(res, e); }
});
/** WHAT GOES WITH AN ACCOUNT (row B-333c): how many conversations its program keeps in the account's own folder, by the list's own rule (the store's `countOf`) → { n }; null: not known; 0 for every program that keeps them elsewhere. Asked by the question before a removal alone */
app.get('/api/accounts/:id/conversations', async (req, res) => {
  const a = accounts.get(req.params.id); if (!a) return res.status(404).json({ error: 'No such account' });
  let n = null; try { const store = (require('../harnesses').get(a.backend || 'claude') || {}).store; n = store && typeof store.countOf === 'function' ? await store.countOf(a.id, { dataDir: path.join(rootDir, 'data') }) : 0; } catch { }
  res.json({ n: Number.isInteger(n) ? n : null });
});
app.delete('/api/accounts/:id', (req, res) => asAct(res, function* () {
    // B-4373 slice 1a (memo unit 8, r11128 R8): THE REMOVAL FENCE — an account a running move or an unfinished move names is not removed (its
    // files may stand under it); a record that cannot be read holds only the accounts of a harness whose conversations are bound to one
    { let f = null; try { const J = require('./conversation-move.js').shared(); f = J ? J.removalFenceOf(req.params.id) : null; } catch { f = null; }
      if (f) return res.status(409).json({ ok: false, code: f.code, error: f.error }); }
    const _wasPool = accounts.get(req.params.id)?.type === 'pooled';
    const _wasBoundPool = _wasPool && (() => { try { return accounts.memberBoundPool(accounts.get(req.params.id)) === true; } catch { return false; } })();   // 主开发 r7105: a hub with no member-bound pool never reads the marks' home
    // a deleted MEMBER leaves every pool that listed it: the default and each conversation's link go where the ENGINE
    // decides (verify r2 — the store alone re-points to the first live member / the default)
    let unlanded = null, removed = null;   // r3977 (2): the removal FINISHED in memory and on the hub; its follow-ups on the machines run too, then the landing is said; B-e381: its answer (a kept folder)
    try { removed = yield* accounts.removing(req.params.id, {
      chooseDefault: (poolId, from) => (typeof engine.decideDefaultTarget === 'function' ? engine.decideDefaultTarget(poolId, from) : null) || (typeof engine.fallbackDefaultTarget === 'function' ? engine.fallbackDefaultTarget(poolId, from) : null),
      chooseLink: (poolId, from, sid) => (typeof engine.removalTargetFor === 'function' ? engine.removalTargetFor(poolId, from, sid) : null),
      runningOn: (poolId) => [...activeSessions].filter(([, s]) => s && s._accountId === poolId && !s.host).map(([k]) => k),   // (row B-6631) a pool is taken apart under them: each keeps its sign-in until it ends
      retryKept: AT.keptRetryAsked(req),   // B-e381 (r5260 / r5296): a PERSON's removal retries the other owed sign-in folders — this route alone asks it, and only for a person (a script's removal stays bare)
    }); } catch (e) { if (e && e.code === 'not-durable' && e.landingOwed) unlanded = e; else throw e; } // throws for unknown ids → only real (shape-safe) ids continue
    try { modelsDoor.forget(req.params.id); } catch { } // the models its CLI reported go with it (lane agy-models-report, E2)
    // B-4373 unit B (主开发 r6902 law 2): a member-bound pool's OWN removal is the one road (beside the person's route) by which its marks
    // leave their home — every «in pool X» naming it goes with it; a home that cannot be read keeps them, said (nothing lost)
    if (_wasBoundPool) { try { const n = require('./pool-marks.js').shared()?.dropPool(req.params.id); if (n) console.log(`[pool-marks] pool ${req.params.id} removed — ${n} conversation mark(s) left with it`); } catch (e) { console.warn(`[pool-marks] pool ${req.params.id} removed — its conversation marks were NOT dropped (${(e && e.code) || (e && e.message) || 'refused'}): they name a pool that is gone`); } }
    // (lane pool-provider-latents, q-055 M2) a conversation the deletion left UNPLACED (nobody of its provider left) is decided
    // NOW — onto its own provider when one can serve, else the owner's card — not at the pool's next tick
    if (typeof engine.maybePoolAutoSwitchForPool === 'function') for (const pid of accounts.unplacedPools()) { try { engine.maybePoolAutoSwitchForPool(pid, { force: true }); } catch { } }
    // DISARM the device reflex for a deleted pool — a stale snapshot could
    // otherwise recreate the deleted pool's symlink in a server-down window
    if (_wasPool) clearSealedOrders(req.params.id);
    // Best-effort: clear whatever this account left on each host — a 0600 key
    // file (API), a securestorage creds dir (Claude sub), or a CODEX_HOME copy
    // (Codex sub). Fire-and-forget; unreachable hosts are fine (the leftovers
    // are useless without the account, but tidy up when we can).
    const rid = req.params.id;
    if (/^(acct|sub|cxs)-[a-f0-9]+$/.test(rid) && hosts) {
      const { execFile } = require('child_process');
      // every harness with credential mechanics owns a remote dir family (S2: descriptor subsDirName)
      const dirs = require('../harnesses').list().filter((h) => h.creds?.subsDirName).map((h) => `"$HOME/.vibespace/${h.creds.subsDirName}/${rid}"`).join(' ');
      const rm = `rm -f "$HOME/.vibespace/${rid}.key"; rm -rf ${dirs}`;
      // r3688 (line 814's walk): a list row is a VIEW (its host keys by fingerprint only) — the ssh dial is built from the record itself
      const sweep = () => { for (const h of hosts.list() || []) { try { execFile('ssh', [...hosts.sshArgs(hosts.get(h.id)), '--', rm], { env: hosts.sshEnv(), timeout: 15000 }, () => {}); } catch { } } };
      if (hosts.whenRead) hosts.whenRead(sweep, `the token-copy sweep of account ${rid} on every machine`, `token-sweep:${rid}`); else sweep();   // the B-f276 remainder (its read r1, S5): a held hosts.json sweeps once it reads; the moved chain's read (S4): named + keyed
    }
    if (unlanded) return notDurable(res, unlanded, { what: 'account-removed', ...(unlanded.keptFolder ? { keptFolder: unlanded.keptFolder } : {}) });   // B-e381: a kept folder is said beside an unlanded removal
    res.json({ success: true, ...(removed && removed.keptFolder ? { keptFolder: removed.keptFolder } : {}) });   // B-e381: a pool that could not be moved off the member keeps its folder — said to the person
}, accounts.going?.(req.params.id)));   // r18363: pressed is pressed, also while it waits for its turn

// ── Multi-subscription: hold several Claude Max/Pro logins at once, each in
// its own securestorage creds dir (CLAUDE_SECURESTORAGE_CONFIG_DIR). Create
// allocates the dir + returns the login command the client runs in a terminal;
// finalize reads back the identity once the OAuth login has written creds. ──
// ── Pooled pseudo-account (B-6217) ────────────────────────────────────────
// The pool's creds dir is a DIRECTORY SYMLINK at data/subs/<poolId>; switching
// = re-pointing it (accounts.setPoolTarget). See the accounts.js section header
// for why a directory symlink is the only shape that keeps ONE credential copy
// (and therefore one refresh-token holder) while still swapping per-spawn.
app.post('/api/accounts/pool', (req, res) => {
  // any REGISTERED harness whose caps row pools (rv-harnesses H3, lane dc-pool-quota): an unknown or non-pooling
  // backend is refused here — it used to be coerced, silently, into a claude pool
  const b = req.body?.backend || 'claude';
  if (!require('../harnesses').has(b) || !require('../backend-caps.js').capsOf(b).pool) return res.status(400).json({ error: 'pooling is not supported for backend ' + String(b).slice(0, 40) });
  // (row B-6631, the owner 2026-12-30) A NEW POOL BEGINS EMPTY: who is in it, and so who pays, is the person's word alone. `null` says «all of them, those to come too»; a body that says nothing says nobody
  try { res.json({ success: true, ...accounts.createPool({ name: req.body?.name, members: req.body?.members === undefined ? [] : req.body.members, backend: b }, { by: whoSets(req) }) }); }
  catch (e) { failAcct(res, e); }
});
const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || '')); // the pool's placement is the owner's to set — an agent's session/job token is refused
app.patch('/api/accounts/pool/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });
    // (r3886 (D)) THE TWO SPEND FIELDS ARE A PERSON's: a request that carries the switch or the fallback list asks the tree's ONE verdict,
    // as the press does (no bearer of any kind, this instance's own page); a request with neither is judged as before
    // (B-87fd (1)) the owner's never-bill setting is a person's field too, judged by the same verdict — and B-4373 step 2's boundMove (r13915)
    if (req.body && (req.body.crossProvider !== undefined || req.body.fallbackProviders !== undefined || req.body.billedLastResort !== undefined || req.body.boundMove !== undefined)) { const who = require('../routes/vault.js').personVerdict(req); if (!who.ok) return res.status(403).json({ ok: false, code: who.code || 'human_only', error: 'the pool\'s fallback switch and list are set by a person on this page only' }); }
    // Narrowing the member list away from the CURRENT target makes updatePool
    // re-point IMMEDIATELY (symlink swap) — a running claude re-reads the
    // credential file mid-session, so this must mirror /target's contract
    // (review B1): re-record attribution for live pooled sessions + return
    // `affected` so the dialog can cold-restart them. Silently it mis-billed
    // the OLD target for everything after the swap.
    const before = accounts.poolCurrent(id);
    // A MEMBER REMOVED FROM THE POOL STOPS SERVING AT ONCE (2026-09-28): the
    // membership BEFORE the write, so the members this save took out are known —
    // the Members… dialog and the member's own "Exclude from pool" both land here
    let membersBefore = [];
    try { membersBefore = accounts.poolMembership(id) || []; } catch { }
    // B-6f71 (主开发 r16975): ONLY A PAGE THAT SAYS WHAT IT READ PUTS A MEMBER IN (`membersOpened`, asked by the store). A body that does not (a page
    // older than this, a script) may take members out; one that would put any in is refused by name, never trimmed. «Exclude from pool»
    // names ONE member (`withoutMember`): taken out of what stands NOW, whatever else moved since that page read the list
    const rec = accounts.get(id), listed = accounts.poolList(id), gone = req.body?.withoutMember;
    let members = req.body?.members;
    if (gone !== undefined) {
      // the ACCOUNTS it has now: a removed account's or a provider's id left on the record is no member to stay. Out already: the list is left alone
      members = membersBefore.includes(gone) ? membersBefore.filter((m) => m !== gone) : undefined;
      if (members && !members.length) return res.status(409).json({ error: 'this is the pool\'s only member — add another account first, or remove the pool', code: 'last_member' });   // an empty list is «all» in the store
      const on = (x) => members.includes(x.id) && (x.loggedIn || (x.facts && x.facts.state !== 'read'));   // as the dialog judges its own save: one not read yet is no «not signed in»
      if (members && !(accounts.list().accounts || []).some(on)) return res.status(409).json({ error: 'none of the pool\'s other members is signed in — it would go on with this one. Sign one in first', code: 'none_signed_in' });
    } else if (rec && members !== undefined && req.body?.membersOpened === undefined && (members === null ? !!listed : Array.isArray(members) && members.some((m) => !membersBefore.includes(m) && !(listed || []).includes(m)))) {   // no list, or an empty one: the store refuses it by name
      return res.status(409).json({ error: 'nothing was saved: this would put an account into the pool without saying which members were read before. Reload the page and save again (a script sends membersOpened)', code: 'members_unsaid' });
    }
    // (the chooser's answer is kept: `null` = the engine found NOBODY who can take the default over)
    let decided;
    // …and when it answers nobody, the store still places the default on a member the pool LISTS — the
    // engine's fallback (usable soonest), never the store's list[0] (verify r2)
    const decide = typeof engine.decideDefaultTarget === 'function' ? (from) => { decided = engine.decideDefaultTarget(id, from); return decided || (typeof engine.fallbackDefaultTarget === 'function' ? engine.fallbackDefaultTarget(id, from) : null); } : null;
    // MANUAL PRIORITY (2026-09-28): `priority` = the owner's order ([] = automatic),
    // validated by the store (members only, deduped, ≤ 40); `auto:false` is ignored —
    // the whole-pool manual switch is retired, so the device reflex stays armed
    // (B-d578) `fallbackProviders` = the third-party providers the pool uses only when every member is out — judged by the store, by name
    const turns = typeof engine.turnsNow === 'function' ? engine.turnsNow(id) : null;   // B-f8f8 (主开发 r18701): before anything of this edit moves: the answer waits for the landing, and a person may write meanwhile
    accounts.updatePool(id, { members, membersOpened: gone === undefined ? req.body?.membersOpened : undefined, auto: req.body?.auto, hot: req.body?.hot, priority: req.body?.priority, priorityOpened: req.body?.priorityOpened, crossProvider: req.body?.crossProvider, billedLastResort: req.body?.billedLastResort, billedLastResortOpened: req.body?.billedLastResortOpened, fallbackProviders: req.body?.fallbackProviders, crossProviderOpened: req.body?.crossProviderOpened, fallbackProvidersOpened: req.body?.fallbackProvidersOpened, boundMove: req.body?.boundMove, boundMoveOpened: req.body?.boundMoveOpened }, { chooseMember: decide, by: whoSets(req) });   // (r3908 (1)) the values the dialog OPENED with: a stale edit is refused by name
    // (B-d578 F2 cure, r2939 MUST) a change of the pool's setting empties its POOL-MADE fallback moves at once (a person's press stays)
    if (req.body?.crossProvider !== undefined && typeof engine.purgePoolMadeMoves === 'function') { try { engine.purgePoolMadeMoves(id); } catch { } }
    let membersAfter = [];
    try { membersAfter = accounts.poolMembership(id) || []; } catch { }
    const removedIds = membersBefore.filter((m) => !membersAfter.includes(m));
    // the engine's ONE entry point moves every conversation the removed members
    // still serve (and requests the cold restarts itself — claimRestarts below
    // then leaves those out, so nothing is restarted twice)
    const press = require('../write-origin.js').pressOf(req), handed = { poolId: null, affected: [] }, toPage = (m) => { try { const x = JSON.parse(m); handed.poolId = handed.poolId || x.poolId || null; handed.affected.push(...(x.affected || [])); } catch { } };   // B-ca30 (r13566 (4), (6)): a person's edit is a press — this door keeps what it admits, and a program's call gets no press (pressOf answers null for any bearer): counted as before
    const evicted = removedIds.length && typeof engine.memberRemoved === 'function' ? engine.memberRemoved(id, removedIds, { why: 'removed-from-pool', pressed: press, toPage }) : null;
    // a new ORDER takes effect now: the default returns to the top usable member at
    // once, each linked conversation at its next stop (the engine's pass, forced)
    // …and so does the pool's own «When no account with quota left can take the work» (r5525): the pass, forced, and with it the device's sealed list
    // …and the keys, their switch and the bound move: each of them came with the order while a save sent it always (B-6f71), and asked the pass so
    if (['priority', 'billedLastResort', 'crossProvider', 'fallbackProviders', 'boundMove'].some((k) => req.body?.[k] !== undefined) && typeof engine.maybePoolAutoSwitchForPool === 'function') { try { engine.maybePoolAutoSwitchForPool(id, { force: true }); } catch { } }
    // row B-f8f8 (主开发 r18220 (7)): the links it moved are on their way to the disk: the answer says what has landed, 5 s at most (none on its way: in this step)
    const lands = typeof engine.editLands === 'function' ? engine.editLands(id, evicted) : null; if (lands) await lands; toPage.over = true;
    const after = accounts.poolCurrent(id);
    const affected = [];
    // WHO THIS ANSWER HANDS TO THE CLIENT FOR A RESTART (verify r1, money): the FOLLOWERS of the
    // default it moved — never a conversation the ENGINE decided. A conversation with its own
    // link is placed per conversation (memberRemoved moved + restarted it, or left it where it
    // is: "no member can take over"); the list used to be every conversation of the pool, so on a
    // pool that restarts to move the client restarted the ones the engine had just left in place
    // (onto a default nobody could serve from) and the ones on an untouched member of their own.
    // …and when the engine found NOBODY to take the default over (it fell to the store's first
    // member), nothing is restarted onto it: what runs keeps running, the hourly notice says why.
    const engineDecided = new Set(evicted ? [...evicted.moved, ...evicted.stayed, ...(evicted.held || [])].map((x) => x.sid) : []);
    const ownLink = (sid) => { try { fs.lstatSync(accounts.sessionPoolLinkPath(id, sid)); return true; } catch { return false; } };
    const nobody = decided === null;
    if (before !== after && !nobody) {
      for (const [sid, sess] of activeSessions) {
        if (sess._accountId !== id) continue;
        if (engineDecided.has(sid) || ownLink(sid)) continue;
        // a HELD process (a non-hot pool — r3) keeps billing its member until the restart lands
        let held = false; try { held = !!accounts.poolMemberOfSession(id, sess, sid).held; } catch { }
        if (!held) { try { recordUsageAttribution({ claudeSessionId: sess.claudeSessionId || sess.backendSessionId, accountId: id }); } catch {} }
        affected.push({ serverId: sid, backend: sess.backend || 'claude', backendSessionId: sess.claudeSessionId || sess.backendSessionId || null, cwd: sess.cwd || null, name: sess.name || null, host: sess.host || null });
      }
    }
    res.json({ success: true, ...(gone !== undefined && members ? { wasAll: !listed } : {}), retargeted: before !== after ? { from: before, to: after, name: after ? (accounts.get(after)?.name || after) : null } : null, evicted: evicted ? { removed: evicted.removed, moved: evicted.moved.length, restarted: evicted.restarted.length, stayed: evicted.stayed.length, held: (evicted.held || []).length } : null, restart: handed.affected.length ? handed : null, affected: hotPool(id) ? [] : claimRestarts(affected, turns) });   // restart: the removed members' restarts the press handed to THIS page (it runs them)
  }
  catch (e) { failAcct(res, e); }
});
// Re-point. Returns the live sessions billed to this pool so the CLIENT can
// restart them (v1 = cold swap; the client owns kill+resume, same machinery as
// the billing switcher). `hot` pools skip the restart — the running CLI
// re-reads the credential file on its next request.
// THE WHOLE-POOL MANUAL SWITCH IS RETIRED (2026-09-28, owner: "手动切换整个池其实比较
// confusing，我建议移除这个功能，或者做成'手动优先级'这样的概念"). A pool is placed
// automatically or by its manual priority (PATCH {priority}); the engine keeps
// `setPoolTarget` as its own writer. An old client's pick is answered by name.
app.post('/api/accounts/pool/:id/target', (req, res) => {
  res.status(410).json({ code: 'retired', error: 'Switching a whole pool by hand is retired — set the members\' order instead (Members… → Manual priority): the top usable member takes the pool, and "Move every conversation here now" on #1 moves them at once.' });
});
// "MOVE EVERY CONVERSATION HERE NOW" (addendum 4, 2026-09-28): the ONE act that
// puts every live conversation of the pool on `memberId` at once — never greyed,
// available even when it already is the default (the owner could not reach it
// while six conversations sat on a removed member). Hot ⇒ the default AND every
// live link re-pointed now (a running CLI re-reads it); cold ⇒ the default moves
// and the CALLER restarts the conversations it is handed (after its confirm).
// It starts no turn. Answers {moved, skipped:{pinned, cannotServe:[{sid,name,why}]}, defaultMoved};
// a member that can serve nothing here ⇒ 409 target_cannot_serve {why, until} (nothing moved).
const MEMBER_BOUND_WORDS = (a) => `Pool "${(a && a.name) || 'the pool'}" starts each conversation on one of its own accounts and moves none — it has no current account to gather on and no pin`;   // B-4373 unit A
app.post('/api/accounts/pool/:id/gather', (req, res) => {
  try {
    const id = req.params.id;
    if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });
    const a = accounts.get(id);
    if (!a || a.type !== 'pooled') return res.status(400).json({ error: 'not a pooled account', code: 'not_pooled' });
    if (accounts.memberBoundPool(a)) return res.status(409).json({ error: MEMBER_BOUND_WORDS(a), code: 'member_bound' });   // B-4373 unit A: refused by name, nothing judged or moved
    const memberId = String(req.body?.memberId || '');
    if (!(accounts.poolMembers(id) || []).some((m) => m.id === memberId)) {
      // THE REFUSAL NAMES THE WALL (lane pool-silent-members acceptance r2, claim 1 (f)): a member the pool LISTS but cannot
      // place is told with the roster's own reason and remedy (a CLI unmeasured, the vault locked, a wiped login…) —
      // «not a signed-in member» was false for a signed-in member whose token file the CLI cannot be handed
      let row = null;
      try { row = typeof accounts.poolRoster === 'function' ? (accounts.poolRoster(id) || []).find((r) => r && r.id === memberId) || null : null; } catch { row = null; }
      if (row && row.why) {
        const words = require('../account-pool-auto.js').unplaceableText(row.why);
        return res.status(409).json({ code: 'not_placeable', why: row.why.code, wall: row.why, member: row.name || memberId, error: `${row.name || memberId}: ${words} — nothing was moved.` }); // `wall`: the cause as a code — the client says it in the person's words, with its door (lane account-reset-door)
      }
      return res.status(400).json({ error: 'not a signed-in member of this pool', code: 'not_member' });
    }
    const hot = !!a.hot && require('../backend-caps.js').capsOf(a.backend || 'claude').hotSwitch === 'verified';
    const before = accounts.poolCurrent(id);
    const memberName = accounts.get(memberId)?.name || memberId;
    // a PINNED conversation stays on its pin (pin > pool priority order > automatic): skipped by the sweep and the restarts
    const pinned = new Set([...activeSessions].filter(([, s]) => s._accountId === id && s._poolPin && s._poolPin.memberId).map(([sid]) => sid));
    // JUDGED BEFORE IT MOVES ANYTHING (verify r1, money): the row is never greyed, so the act is
    // reachable on a member that is out of quota — it moved every conversation onto it (mid-turn
    // included) and the next pool pass moved them all back. The engine judges the member for the
    // pool as a whole (`ok`: the default may move there) and per conversation under its own family
    // view; a member that can serve NOTHING here is refused by name, nothing moved; a conversation
    // it cannot serve stays where it is and the answer names it.
    // FAIL CLOSED (verify r2): an engine that offers no plan used to fall through to the UNJUDGED
    // move (`plan` null ⇒ `wholeOk` true) — a server.js literal without `gatherPlan` re-created the
    // r1 money bug with every gate green (they build the route over the whole engine). No judge,
    // no move; test-pool-auto's routes-engine census fails such a literal.
    if (typeof engine.gatherPlan !== 'function') {
      console.warn(`[pool] gather ${id}: refused — the pool engine is not wired to judge it (nothing moved)`);
      return res.status(503).json({ code: 'engine_unwired', error: 'The pool cannot judge this move right now — nothing was moved.' });
    }
    const plan = engine.gatherPlan(id, memberId);
    const skipped = plan ? plan.skip : [...pinned].map((sid) => ({ sid, name: activeSessions.get(sid)?.name || sid, why: 'pinned' }));
    const skip = new Set(skipped.map((x) => x.sid));
    const wholeOk = plan ? plan.ok : true;
    // (a pool that restarts to move lands its conversations on the DEFAULT — so it needs the default to move)
    if (plan && !wholeOk && (!hot || !plan.move.length)) {
      const whyWords = { 'pin-exhausted': 'is out of quota', 'pin-login-dead': 'cannot sign in', 'pin-lapsed': 'has an inactive subscription', 'pin-member-excluded': 'just refused these conversations' }[plan.why] || 'is not usable in the pool right now';
      console.log(`[pool] gather ${id}: → ${memberId} refused — ${plan.why} (nothing moved)`);
      // THE BUCKET'S WORDS (acceptance r3 F3): a member the vendor refused within 10 min is told as the roster tells it
      // (row B-8764) …and one whose SIGN-IN it refused for good, with what ends that: the page says it in the person's words, with the sign-in's door
      if (plan.signInRefused) return res.status(409).json({ code: 'not_placeable', why: 'signin-refused', wall: { code: 'signin-refused' }, member: memberName, error: `${memberName}: ${require('../account-pool-auto.js').unplaceableText({ code: 'signin-refused' })} — nothing was moved.` });
      if (plan.why === 'auth-failed') return res.status(409).json({ code: 'target_cannot_serve', why: 'auth-failed', until: plan.until || null, member: memberName, error: `${memberName}: ${require('../account-pool-auto.js').unplaceableText({ code: 'auth-failed', agoMin: plan.authFailedAt ? Math.max(0, Math.floor((Date.now() - plan.authFailedAt) / 60000)) : undefined })} — nothing was moved.` });
      return res.status(409).json({ code: 'target_cannot_serve', why: plan.why, until: plan.until || null, member: memberName, error: `${memberName} ${whyWords} — nothing was moved. The pool brings its conversations back to it when it can serve again.` });
    }
    let r;
    if (wholeOk) r = accounts.setPoolTarget(id, memberId, { sweepSessionLinks: hot, skipSessKeys: skip, why: 'gather' });
    else {
      // hot, and the member cannot take the pool as a WHOLE (a cap some conversations never use is
      // spent): the conversations it can serve move through the ONE link writer, the default stays
      let swept = 0;
      for (const sid of plan.move) { try { accounts.ensureSessionPoolLink(id, sid, memberId, { why: 'gather' }); swept++; } catch (e) { console.warn(`[pool] gather ${id}/${sid} failed:`, e.message); } }
      r = { id, current: before, name: before ? (accounts.get(before)?.name || before) : null, swept };
    }
    accounts.startsAskAgain?.();   // row B-04b2: a conversation that is still starting is in no list here, its link not on the disk yet: it chooses again, on the pool as it is now
    const affected = [];
    for (const [sid, s] of activeSessions) {
      if (s._accountId !== id || s.host || skip.has(sid)) continue;
      if (hot) { try { recordUsageAttribution({ claudeSessionId: s.claudeSessionId || s.backendSessionId, accountId: id }); } catch { } } // a cold process keeps billing what it holds until its restart (the spawn records it)
      affected.push({ serverId: sid, backend: s.backend || 'claude', backendSessionId: s.claudeSessionId || s.backendSessionId || null, cwd: s.cwd || null, name: s.name || null, host: s.host || null });
    }
    const cannotServe = skipped.filter((x) => x.why !== 'pinned');
    console.log(`[pool] gather ${id}: every conversation → ${memberId} (${hot ? `hot — ${r.swept} link(s) re-pointed` : `cold — ${affected.length} to restart`}${skipped.length ? `; left alone: ${skipped.length - cannotServe.length} pinned, ${cannotServe.length} it cannot serve` : ''}${wholeOk ? '' : '; the default stays'})`);
    res.json({ success: true, ...r, previous: before, hot, member: memberName, defaultMoved: wholeOk && before !== memberId, moved: affected.length,
      skipped: { pinned: skipped.length - cannotServe.length, cannotServe: cannotServe.map((x) => ({ sid: x.sid, name: x.name, why: x.why })) },
      affected: hot ? [] : claimRestarts(affected) });
  } catch (e) { failAcct(res, e); }
});

// THE CONVERSATION'S PIN (2026-09-28): POST /api/accounts/:poolId/pin {sessionId, memberId|null} —
// pin one live conversation of this pool to a member (null = automatic: "自动", or the pool row
// itself). Human-only. Thin over the engine's ONE writer (setConversationPin); answers the
// placement it made {pinned, placed, reason, code, current} and broadcasts the session facts
// (active-sessions carries `poolPin` + auth.pinned). Codes: not_pooled · not_member ·
// remote_session · no_session · not_on_pool · agent_forbidden; a pool that cannot re-point a
// running conversation answers 200 with code codex_cold / cold_pool (applies at the next restart).
app.post('/api/accounts/pool-restart/take', (req, res) => {   // B-4b27: a page about to end a conversation for the restart it was asked for asks whether that one is still wanted {sid, asked}; no answer, or no: nothing is ended
  const who = require('../routes/vault.js').personVerdict(req);
  if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s page only' });
  res.json({ ok: true, wanted: typeof engine.takeRestartAsk === 'function' && engine.takeRestartAsk(String((req.body || {}).sid || ''), (req.body || {}).asked) });
});
// (q-053 P0b, decision ①) THE OWNER'S ANSWER to a pool's cross-provider card — once (this conversation, now) / always
// (the pool's crossProvider = 'allow') / deny. A person's act only: an agent's bearer is refused; the engine re-judges
// before anything moves and answers what it found ({ok, state, moved, why}) or a named refusal (ask_unknown, bad_args).
// (B-d578 F3b, r3316 (3)) THE POOL ROW's ONE PRESS «Move them back»: every conversation of the pool on a fallback that a member can take
// again is queued at the head (a person's press: never counted, each still re-judged; its slot held to the landing). A PERSON's act:
// the tree's ONE verdict for a sign-in that is not the person's own page (personVerdict); the same-origin verdict is the auth layer's.
// → {ok, queued: n} — QUEUED, as F2's press says it (each move is said when it is made)
app.post('/api/accounts/:poolId/fallback/move-back', (req, res) => {
  try {
    const who = require('../routes/vault.js').personVerdict(req);
    if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s press only' });
    if (typeof engine.fallbackMoveBack !== 'function') return res.status(503).json({ ok: false, code: 'no_engine', error: 'pool engine unavailable' });
    const poolId = String(req.params.poolId || '');
    const pa = accounts.get(poolId);
    if (!pa || pa.type !== 'pooled') return res.status(400).json({ ok: false, code: 'not_pooled', error: 'not a pooled account' });
    // (r3918) THE CONVERSATION's OWN PRESS: `{ sids: [sid] }` names ONE conversation — of THIS pool and on one of its fallbacks, else
    // refused by name; the pool's others are left as they are
    let sids = null;
    if (req.body && req.body.sids !== undefined) {
      const want = Array.isArray(req.body.sids) ? req.body.sids.map(String) : null;
      if (!want || want.length !== 1) return res.status(400).json({ ok: false, code: 'bad_args', error: 'name one conversation' });
      const f = typeof engine.fallbackFactOf === 'function' ? engine.fallbackFactOf(want[0]) : null;
      if (!f || !f.on || f.on.poolId !== poolId) return res.status(409).json({ ok: false, code: 'not_on_fallback', error: 'that conversation is not one of this pool\'s on a fallback provider' });
      sids = want;
    }
    const r = engine.fallbackMoveBack(poolId, sids);
    res.json({ ok: true, queued: (r && r.queued) || 0, already: (r && r.already) || 0, noModel: (r && r.noModel) || 0, lapsed: (r && r.lapsed) || 0, familyUnknown: (r && r.familyUnknown) || 0, otherRecord: (r && r.otherRecord) || 0, ...(r && r.notMade ? { notMade: r.notMade } : {}), ...(r && r.to ? { to: r.to, toLabel: r.toLabel } : {}) });   // (r3319 (5), r3338 (2) (4)) each reason a conversation could not move, counted   // (r3319 (5)) those whose first model is unknown: not queued, said why
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
});
// B-4373 unit B (the memo's unit 3; 主开发 r6902): THE POOL MARK's OWN ROUTE — a person's press only (personVerdict: every bearer, an agent's,
// a job's, an automation key, and another site refused); {sessionId, pool} with pool a pool id or null («Stay on this account»)
app.post('/api/accounts/pool-mark', (req, res) => {
  try {
    const who = require('../routes/vault.js').personVerdict(req);
    if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s press only' });
    if (typeof engine.setConversationPoolMark !== 'function') return res.status(503).json({ ok: false, code: 'no_engine', error: 'pool engine unavailable' });
    const b = req.body || {};
    const sid = typeof b.sessionId === 'string' && /^[\w.:-]{1,120}$/.test(b.sessionId) ? b.sessionId : null;
    if (!sid) return res.status(400).json({ ok: false, code: 'bad_session', error: 'name one live conversation (sessionId)' });
    if (b.pool !== null && !(typeof b.pool === 'string' && /^pool-[0-9a-f]{6,32}$/.test(b.pool))) return res.status(400).json({ ok: false, code: 'bad_pool', error: 'pool: a pool id, or null to stay on this account' });
    const r = engine.setConversationPoolMark(sid, b.pool);
    if (r.ok) { try { broadcastActiveSessions(); } catch { } }   // B-4373 unit C (r7362): every open page redraws the conversation's chip and its Pool row (as the pin route does)
    res.status(r.ok ? 200 : (r.status || 400)).json(r);
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
});
// B-4373 slice 1a (主开发 r10992 Q2): THE MOVE A PERSON PRESSES — ONE STOPPED Antigravity conversation moved to another account of the same
// harness on this instance (src/server/conversation-move.js judges it; data/bin/agy-handover.js renames its two items). A person's press only
// (personVerdict: any bearer — an agent's, a job's, an automation key — and another site refused): a conversation moving itself off an account
// is a spending decision. It moves and STARTS NOTHING; its result goes to EVERY open page. {backend, id, to}. r11718 U2: a LIVE idle one is
// ENDED first by the person's own end; the answer's `restartOn` names where the PAGE's own switch-and-restart tail starts it (null: not started)
app.post('/api/accounts/conversation-move', async (req, res) => {
  try {
    const who = require('../routes/vault.js').personVerdict(req);
    if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s press only' });
    const J = require('./conversation-move.js').shared();
    if (!J) return res.status(503).json({ ok: false, code: 'unavailable', error: 'the move is not wired on this hub' });
    const b = req.body || {};
    if (typeof b.backend !== 'string' || typeof b.id !== 'string' || typeof b.to !== 'string' || !b.backend || !b.id || !b.to) return res.status(400).json({ ok: false, code: 'bad_args', error: 'name the harness, the conversation id and the account to move it to' });
    // r11718 U2: a LIVE idle conversation is ended by the person's own end — the press's person is its actor (a person's page: the route's own verdict above)
    const r = await J.move({ backend: b.backend, id: b.id, to: b.to, by: { kind: 'human', personPage: true, actBy: require('../device-audit.js').byOfReq(req) } });
    if (r && r.ok) { try { broadcastAll({ type: 'conversation-moved', backend: b.backend, id: String(b.id).toLowerCase(), from: r.from, to: r.to }); } catch { } }
    res.status(r && r.ok ? 200 : 409).json(r || { ok: false, code: 'failed', said: 'The move did not happen.' });
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
});
app.post('/api/accounts/pool-cross/asks/:askId', (req, res) => {
  try {
    const who = require('../routes/vault.js').personVerdict(req);   // (r4199 (1)) THE TREE's ONE VERDICT OF A PERSON (the move-back route's): any bearer — an agent's, a job's, an automation key — and another site refused
    if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s press only' });
    if (typeof engine.answerCrossProviderAsk !== 'function') return res.status(503).json({ error: 'pool engine unavailable', code: 'no_engine' });
    const b = req.body || {};
    // (r4199 (2) (3)) ONE conversation is named by a non-empty string: a field present but empty, or a list, is refused by name — never read as «the whole ask»
    if (Object.prototype.hasOwnProperty.call(b, 'sid') && (typeof b.sid !== 'string' || !b.sid.trim())) return res.status(400).json({ ok: false, code: 'bad_args', error: 'name one conversation by its id' });
    const press = require('../write-origin.js').pressOf(req), handed = { poolId: null, affected: [] }, toPage = (m) => { try { const x = JSON.parse(m); handed.poolId = handed.poolId || x.poolId || null; handed.affected.push(...(x.affected || [])); } catch { } };   // B-ca30 (r13566 (7)): the restart this press starts NOW takes it; a later move under a standing «Always» is the pool's own
    const r = engine.answerCrossProviderAsk(String(req.params.askId || ''), { answer: b.answer, sid: typeof b.sid === 'string' ? b.sid : null, pressed: press, toPage });   // (r3918 (a)) the conversation's own «Move to»: the same answer with ONE conversation named
    if (!r || !r.ok) return res.status((r && r.status) || 400).json({ ok: false, code: (r && r.code) || 'failed', error: (r && r.error) || 'nothing changed' });
    res.json({ ...r, restart: handed.affected.length ? handed : null });   // restart: what the press handed to THIS page (it runs it)
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
});
// B-4373 step 2 (主开发 r13915): THE ANSWER on a member-bound pool's card «Move it to …?» — a person's press only (personVerdict, as the move
// itself). once / always: the move is the person's own (the mover's live road, the press's own actor — never counted: a person's press is not),
// and its answer's `restartOn` names where THIS page's own switch-and-restart tail starts it (road (a): a resume); r15169 (b): with the
// conversation's automatic continue on, `goesOn` (a one-use key the page's create hands back) says it goes on there by itself. always also
// sets the pool's boundMove to 'allow'. deny: nothing moves; not asked again about that conversation until its limit lifts. {answer, here}:
// `here` (round 425) = the pressing page has a row or a window of it, so it can start it; any other door ⇒ the HUB starts what the move owes, by
// its own road (`byHub`, and no `restartOn`: no page starts it a second time)
app.post('/api/accounts/pool-bound/asks/:askId', async (req, res) => {
  try {
    const who = require('../routes/vault.js').personVerdict(req);
    if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s press only' });
    if (typeof engine.answerBoundMoveAsk !== 'function') return res.status(503).json({ error: 'pool engine unavailable', code: 'no_engine' });
    const askId = String(req.params.askId || '');
    const a0 = engine.answerBoundMoveAsk(askId, { answer: (req.body || {}).answer, here: (req.body || {}).here === true });
    // (r13971 (2)) a press the POOL's own move answers («always» at a full account) WAITS for that move and replies what happened
    const a = a0 && a0.done ? await a0.done : a0;
    // (round 313 R6) a press the engine judged again and refused (the named account has no room, or the pool no longer lists it) answers
    // its own words (`parts`) and the new card it filed (`next`) — nothing moved
    if (!a || !a.ok) return res.status((a && a.status) || 400).json({ ok: false, code: (a && a.code) || 'failed', error: (a && a.error) || 'nothing changed', ...(a && a.state ? { state: a.state, parts: a.parts || [], next: a.next || null, toName: a.toName } : {}) });
    if (a.state !== 'move') return res.json(a);
    const J = require('./conversation-move.js').shared();
    if (!J) { try { engine.boundMoveAnswered(a, null); } catch { } return res.status(503).json({ ok: false, code: 'unavailable', error: 'the move is not wired on this hub' }); }
    let r = null;
    try { r = await J.move({ backend: a.backend, id: a.conv, to: a.to, by: { kind: 'human', personPage: true, actBy: require('../device-audit.js').byOfReq(req) } }); }
    catch (e) { r = { ok: false, code: 'failed', said: 'The move did not happen.' }; console.warn('[pool] bound-move: the person\'s move threw:', e && e.message); }
    // (round 313 R11) the landing is recorded by the MOVE's own facts (the answer), never by the card a Deny may have closed meanwhile
    try { engine.boundMoveAnswered(a, r); } catch { }
    if (a.lineWrite) { try { await a.lineWrite; } catch { } }   // B-4373 r14373: the move's line on its holder row, its landing awaited
    let goesOn = null;   // r15151: the continue the landed move owes (a key), read off the conversation's own transcript in bounded time
    try { goesOn = a.goesOn ? await a.goesOn : null; } catch { goesOn = null; }
    if (r && r.ok) { try { broadcastAll({ type: 'conversation-moved', backend: a.backend, id: String(a.conv).toLowerCase(), from: r.from, to: r.to }); } catch { } }
    // (round 313, the should) the reply names the conversation's LIVE id (its session's own), the card's id where none runs
    const live = activeSessions && typeof activeSessions.get === 'function' ? activeSessions.get(a.sid) : null;
    res.status(r && r.ok ? 200 : 409).json({ ...(r || { ok: false, code: 'failed', said: 'The move did not happen.' }), state: r && r.ok ? 'moved' : 'not-moved', ...(goesOn ? { goesOn } : a.byHub ? { byHub: true, restartOn: null } : {}), backend: a.backend, backendSessionId: (live && live.backendSessionId) || a.conv, webuiId: a.sid, fromAccountName: a.fromAccountName, toName: a.toName });
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
});
// B-ca30 unit 2 (主开发 r9427 fork (a), r9429): THE PRESS on the terminal notice — a person press only (personVerdict: every bearer, an
// agent, a job, an automation key, and another site refused). GET = its plan (nothing written: what the confirm says); POST = the press,
// judged again ({key, expectTo}: the item conversation and the target the confirm SHOWED); its answer carries the ONE restart the
// pressing page runs itself. The door mints its press after the verdict: the restart is attended (B-ca30, the owner's A)
const terminalPlan = (req, res) => {
  try {
    const who = require('../routes/vault.js').personVerdict(req);
    if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person press only' });
    if (typeof engine.terminalMovePlan !== 'function') return res.status(503).json({ ok: false, error: 'pool engine unavailable', code: 'no_engine' });
    const asked = require('../routes/vault.js').askedOf(req), key = typeof asked.key === 'string' && /^[\w.:-]{1,200}$/.test(asked.key) ? asked.key : null;
    if (!key) return res.status(400).json({ ok: false, code: 'bad_args', error: 'name the conversation by its item key' });
    res.json(engine.terminalMovePlan(key));   // a refusal is a plan too (its code): the confirm says it
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
};
app.get('/api/accounts/pool-terminal/plan', terminalPlan);
app.post('/api/accounts/pool-terminal/plan/read', terminalPlan);   // the page's road (src/routes/vault.js askedOf)
app.post('/api/accounts/pool-terminal/move', (req, res) => {
  try {
    const who = require('../routes/vault.js').personVerdict(req);
    if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person press only' });
    if (typeof engine.pressTerminalMove !== 'function') return res.status(503).json({ ok: false, error: 'pool engine unavailable', code: 'no_engine' });
    const b = req.body || {};
    if (typeof b.key !== 'string' || !/^[\w.:-]{1,200}$/.test(b.key) || typeof b.expectTo !== 'string' || !b.expectTo) return res.status(400).json({ ok: false, code: 'bad_args', error: 'name the conversation (key) and the target the confirm showed (expectTo)' });
    if (Object.prototype.hasOwnProperty.call(b, 'expectPays') && !(b.expectPays === null || ['overage', 'credits', 'unknown'].includes(b.expectPays))) return res.status(400).json({ ok: false, code: 'bad_args', error: 'expectPays: the money the confirm showed (overage, credits, unknown or null)' });
    const press = require('../write-origin.js').pressOf(req);   // B-ca30 (r13566): the press, minted after the person verdict — its restart is attended
    const r = engine.pressTerminalMove(b.key, { expectTo: b.expectTo, ...(Object.prototype.hasOwnProperty.call(b, 'expectPays') ? { expectPays: b.expectPays } : {}), pressed: press });   // r9776 (1)
    if (!r || !r.ok) return res.status((r && r.status) || 409).json({ ...(r || {}), ok: false, code: (r && r.code) || 'failed' });
    res.json(r);
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
});
app.post('/api/accounts/:poolId/pin', async (req, res) => {
  try {
    if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });
    if (typeof engine.setConversationPin !== 'function') return res.status(503).json({ error: 'pool engine unavailable', code: 'no_engine' });
    const poolId = String(req.params.poolId || '');
    const pa = accounts.get(poolId);
    if (!pa || pa.type !== 'pooled') return res.status(400).json({ error: 'not a pooled account', code: 'not_pooled' });
    if (accounts.memberBoundPool(pa)) return res.status(409).json({ error: MEMBER_BOUND_WORDS(pa), code: 'member_bound' });   // B-4373 unit A: refused by name before anything is read
    const sid = typeof req.body?.sessionId === 'string' && /^[\w.:-]{1,120}$/.test(req.body.sessionId) ? req.body.sessionId : null;
    const s = sid ? activeSessions.get(sid) : null;
    if (!s) return res.status(404).json({ error: 'no live session with that id', code: 'no_session' });
    if (s._accountId !== poolId) return res.status(400).json({ error: 'this conversation does not bill this pool', code: 'not_on_pool' });
    const memberId = req.body?.memberId == null || req.body.memberId === '' ? null : String(req.body.memberId);
    const press = require('../write-origin.js').pressOf(req), handed = { poolId: null, affected: [] }, toPage = (m) => { try { const x = JSON.parse(m); handed.poolId = handed.poolId || x.poolId || null; handed.affected.push(...(x.affected || [])); } catch { } };   // B-ca30 (r13566 (6), (8)): this door keeps what it admits — a program's pin gets no press (pressOf answers null for any bearer) and stays counted; a person's cross pin hands its restart to THIS page
    const r = engine.setConversationPin(sid, memberId, { by: 'user', pressed: press, toPage }); if (r && r.landing) await engine.whenMoved(r); toPage.over = true;   // row B-f8f8: «placed» at the landing of its link, 5 s at most
    if (!r || !r.ok) return res.status((r && r.status) || 400).json({ error: (r && r.error) || 'refused', code: (r && r.code) || 'refused' });
    try { broadcastActiveSessions(); } catch { }
    res.json({ success: true, pinned: r.pinned, placed: r.placed, reason: r.reason, code: r.code || null, current: r.current || null, restart: handed.affected.length ? handed : null });   // restart: the cross pin's restart handed to THIS page (it runs it)
  } catch (e) { failAcct(res, e); }
});
// B-2083 unit A (主开发 r5167 / r5180): the pin road handed by its owner to the automation verb conversations.pin (pinRoad, below)
require('./conversation-ops.js').provide({ pin: pinRoad({ engine, activeSessions, accounts, broadcastActiveSessions }) });

// B-2083 unit B (lane lg-recovery, 主开发 r5166 / r5177): THE MEMBER ROW's ONE PRESS «Move every conversation of this pool here now».
// GET …/pin-all?memberId= is the PLAN the press says first (nothing written: how many move now, at their next restart, wait and why,
// were pinned to another member, stay); POST {memberId} pins every conversation of the pool to the member, ONE pin each through the
// engine's ONE writer (setConversationPin — every law of the pin inside it); POST {memberId, clear: true} places every conversation
// pinned to it automatically again. The plan's read and the press are a PERSON's: routes/vault.js personVerdict, the tree's one
// verdict (an agent's, a job's and an automation's sign-in refused by name). Codes: not_pooled · not_member · human_only · press_running
// (a second press on the pool while one runs). The plan carries `pays` (the target member's paying facts: overage / credits / unknown).
const pinAllPerson = (req, res) => {
  const who = require('../routes/vault.js').personVerdict(req);
  if (who.ok) return true;
  res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s press only' });
  return false;
};
const pinAllPlan = (req, res) => {
  try {
    if (!pinAllPerson(req, res)) return;
    if (typeof engine.pinAllPlan !== 'function') return res.status(503).json({ ok: false, code: 'no_engine', error: 'pool engine unavailable' });
    const r = engine.pinAllPlan(String(req.params.poolId || ''), String(require('../routes/vault.js').askedOf(req).memberId || ''));
    if (!r || !r.ok) return res.status((r && r.status) || 400).json({ ok: false, code: (r && r.code) || 'refused', error: (r && r.error) || 'refused' });
    res.json(r);
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
};
app.get('/api/accounts/:poolId/pin-all', pinAllPlan);
app.post('/api/accounts/:poolId/pin-all/read', pinAllPlan);   // the page's road (src/routes/vault.js askedOf)
app.post('/api/accounts/:poolId/pin-all', async (req, res) => {
  try {
    if (!pinAllPerson(req, res)) return;
    if (typeof engine.pinAll !== 'function' || typeof engine.clearPinsTo !== 'function') return res.status(503).json({ ok: false, code: 'no_engine', error: 'pool engine unavailable' });
    const poolId = String(req.params.poolId || ''), memberId = String(req.body?.memberId || '');
    const mark = typeof req.body?.press === 'string' ? req.body.press : null;   // r5539: the pressing page's own mark (the notice's key) — named mark (B-ca30: this file mints presses; a `press` here is pressOf's alone)
    const r = req.body?.clear === true ? await engine.clearPinsTo(poolId, memberId, { by: 'user', press: mark }) : await engine.pinAll(poolId, memberId, { by: 'user', press: mark });   // one pin a turn of the loop (r5294 MUST 3): the answer when all are done
    if (!r || !r.ok) return res.status((r && r.status) || 400).json({ ok: false, code: (r && r.code) || 'refused', error: (r && r.error) || 'refused' });
    try { broadcastActiveSessions(); } catch { }
    res.json(r);
  } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: e.message }); }
});

// ── Long-lived token (oat01, B-211a) ──────────────────────────────────────
// Minting one (claude setup-token, 1-year, no refresh) is the per-account
// consent to run this subscription on remote machines — it ships as
// CLAUDE_CODE_OAUTH_TOKEN over the same 0600-file channel API keys use.
app.post('/api/accounts/:id/oat', async (req, res) => {
  if (!require('./own-press.js').ownPress(req, res, 'Entering a long-lived token')) return;
  let r;
  try { r = await accounts.landed(accounts.settingOat(req.params.id, req.body?.token)); }
  catch (e) { return e && e.code === 'not-durable' ? notDurable(res, e) : res.status(400).json({ error: e.message }); }
  // the token's file act runs on the store's queue, off the loop's back — the answer names its verdict
  let f = null;
  try { f = await accounts.oatFileSettled(r.id); } catch { }
  res.json({ success: true, ...r, ...(f ? { oatFile: f.verdict } : {}) });
});
// The spawn channel left 0600 working copies (~/.vibespace/<id>.key) on
// hosts — sweep them best-effort like account delete does (the still-valid
// 1-year token must not outlive its removal — or its move — where we can reach).
const sweepHostTokenCopies = (rid) => {
  if (/^sub-[a-f0-9]+$/.test(rid) && hosts) {
    const { execFile } = require('child_process');
    // r3688 (line 814's walk): a list row is a VIEW (its host keys by fingerprint only) — the ssh dial is built from the record itself
    const sweep = () => { for (const h of hosts.list() || []) { try { execFile('ssh', [...hosts.sshArgs(hosts.get(h.id)), '--', `rm -f "$HOME/.vibespace/${rid}.key"`], { env: hosts.sshEnv(), timeout: 15000 }, () => {}); } catch { } } };
    if (hosts.whenRead) hosts.whenRead(sweep, `the token-copy sweep of account ${rid} on every machine`, `token-sweep:${rid}`); else sweep();   // the B-f276 remainder (its read r1, S5): a held hosts.json sweeps once it reads; the moved chain's read (S4): named + keyed
  }
};
app.delete('/api/accounts/:id/oat', (req, res) => asAct(res, function* () {
    let unlanded = null; try { yield* accounts.clearingOat(req.params.id); } catch (e) { if (e && e.code === 'not-durable' && e.landingOwed) unlanded = e; else throw e; }
    sweepHostTokenCopies(req.params.id);   // r3977 (2): the act finishes on the machines too, then says its landing
    if (unlanded) return notDurable(res, unlanded);
    res.json({ success: true });
}, accounts.going?.(req.params.id, 'token')));
// THE GUIDED DOOR'S WAY ② (lane oat-add-door, 2.369.399): GET/POST /api/accounts/:id/oat-shape — src/server/oat-shape-routes.js
require('./oat-shape-routes.js').registerOatShapeRoutes(app, { accounts, isAgentBearer });
// 改绑 — RE-BIND (lane oat-identity-postcheck, B-3102 (b)): the identity post-check found a row's long-lived token to
// be ANOTHER account's; the owner moves it to the row it belongs to. Human-only (an agent's session / job token is
// refused by name); the sealed token moves as it is, its mint time kept, and is checked again on its new row.
app.post('/api/accounts/:id/oat/rebind', async (req, res) => {
  if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });
  if (!require('./own-press.js').ownPress(req, res, 'Moving a long-lived token to another account')) return;
  const to = typeof req.body?.to === 'string' ? req.body.to : '';
  let r;
  try { r = await accounts.landed(typeof engine.oatRebind === 'function' ? engine.oatRebind(req.params.id, to) : accounts.movingOat(req.params.id, to)); }
  catch (e) { if (e && e.code === 'not-durable') return notDurable(res, e); return res.status(e.code === 'target_has_token' ? 409 : 400).json({ error: e.message, ...(e.code ? { code: e.code } : {}) }); }
  sweepHostTokenCopies(req.params.id);
  let f = null;
  try { f = await accounts.oatFileSettled(to); } catch { }
  res.json({ success: true, ...r, ...(f ? { oatFile: f.verdict } : {}) });
});
// THE OWNER'S ANSWER (lane oat-identity-fix, verify r1 F4/F6): the identity check ASKED (a token whose window is another
// row's while this row has none of its own; an anchor the token's own readings moved) or MARKED it. 'mine' ⇒ the window
// the token's readings stated becomes this row's owner-confirmed anchor (confirmed); 'not-mine' ⇒ the mark (the pool
// places nothing new where it would spend the token). Human-only, like the re-bind door.
app.post('/api/accounts/:id/oat/identity', (req, res) => {
  if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });
  if (typeof engine.oatAnswer !== 'function') return res.status(503).json({ error: 'the token identity check is not running', code: 'unavailable' });
  const answer = typeof req.body?.answer === 'string' ? req.body.answer : '';
  try { res.json({ success: true, ...engine.oatAnswer(req.params.id, answer) }); }
  catch (e) { res.status(e.code === 'no_check' ? 404 : (e.code === 'already_marked' || e.code === 'nothing_to_confirm') ? 409 : 400).json({ error: e.message, ...(e.code ? { code: e.code } : {}) }); }
});

// THE MINT (lane oat-mint-flow, owner 2026-10-13): the dialog drives
// `claude setup-token` in a PTY the hub owns (src/server/oat-mint.js) and the
// token goes from the PTY straight into accounts.settingOat — the save path above,
// its checks kept. Phases ride the WS `oat-mint` broadcast so every client's
// dialog follows; the routes are human-only. A token is saved only under the
// row it PROVES (oat-verify F1): one /usage read with the new token through the
// auto-cli spawn, its window against the anchors; else the person picks.
// Outcomes journal into the probe log; stopAll rides the exit (F3).
const usageRoutesMod = require('../usage-routes.js');
// ONE CLI, ONE BINARY (lane cli-shell-truth r2): the login helpers, the token mint and the panel probe run the binary the
// sessions spawn — THE accessor, the boot constant only before the registry exists
const claudeBin = () => (cliCmds && typeof cliCmds.current === 'function' && cliCmds.current('claude')) || CLAUDE_CMD;
const oatMint = require('./oat-mint.js').create({ accounts, claudeCmd: claudeBin, broadcastAll, exitHook: true,
  // B-5279: the mint's identity proof passes the one door WITH the row's reader — under «Off (never contact Anthropic)» the door
  // refuses before the program starts and the mint asks the person, as it does when no read answers
  probePanel: require('./oat-mint.js').panelProbeVia((o, done) => usageRoutesMod.spawnPanelProbe(claudeBin(), { ...o, setting: serverSetting }, done), usageRoutesMod.parseCliUsageText),
  windows: () => (typeof engine.establishedWindows === 'function' ? engine.establishedWindows() : {}),
  journal: (rec) => { try { require('./usage-probe-log.js').appendProbeLog(accounts.dataDir, { rung: 'oat-mint', ...rec }); } catch { } } });
require('./oat-mint.js').registerMintRoutes(app, { mint: oatMint, isAgentBearer });
// THE HUMANE CLAUDE SIGN-IN (lane door-signin-card): the hub drives `claude auth login
// --claudeai` (through the same subscription-login helper the Add flow types into a terminal)
// in a PTY IT OWNS, so the person signs in on a CARD (chat / tour / Manage agents) — no
// terminal, theme picker, method menu or trust prompt. This ORCH only drives the login screen;
// the client card calls the EXISTING /subscription/:id/finalize | /:id/relogin-finalize routes
// (above) once the sign-in lands, so the identity merge / login-expiry sweep / pool wake are unchanged.
const claudeSignin = require('./claude-signin.js').create({ accounts, claudeCmd: claudeBin, nodeCmd: NODE_CMD,
  helperPath: CLAUDE_SUBSCRIPTION_LOGIN_HELPER, broadcastAll, exitHook: true, hub: true }); // hub: the WS layer's page holds (lane door-signin-fixes)
require('./claude-signin.js').registerSigninRoutes(app, { signin: claudeSignin, isAgentBearer });
// the token's identity post-check (lane oat-identity-postcheck) is told when a save / a removal / a move replaces a
// check — it resolves the For-you notice the old one filed (the account store exists by now)
if (typeof engine.oatIdentityAttach === 'function') engine.oatIdentityAttach();

app.post('/api/accounts/subscription', (req, res) => asAct(res, function* () {
    // the sign-in card's row (lane door-signin-fixes): `{signin: true}` reuses an idle never-signed-in row the card made
    // before (marked signinPending), so «Try again» never adds a row; the terminal Add flow keeps a fresh one per press
    const { id, dir } = req.body && req.body.signin === true
      ? yield* accounts.signingIn({ busy: (aid) => claudeSignin.isLive(aid) })
      : yield* accounts.creating({ name: req.body && req.body.name });
    // The client opens a shell terminal with this exact command. The helper
    // runs the official `claude auth login --claudeai` with BOTH config envs
    // scoped to the pre-seeded account dir, isolating credentials + identity
    // without touching the global login. On macOS it then copies the new
    // per-dir Keychain value to Claude's normal fallback file while it is still
    // in the interactive terminal's Keychain security session; launchd-started
    // VibeSpace processes cannot reliably read that item later.
    const loginCmd = buildClaudeSubscriptionLoginCommand({
      nodeCmd: NODE_CMD,
      helperPath: CLAUDE_SUBSCRIPTION_LOGIN_HELPER,
      claudeCmd: claudeBin(),
      configDir: dir,
    });
    res.json({ success: true, id, dir, loginCmd });
}));

// Re-login an EXISTING Claude subscription on THIS machine (2.332.0, real ask
// after two token-death incidents made "remove + re-add" the only path): the
// SAME env-scoped helper the Add flow uses, pointed at the account's existing
// creds dir — identity, pool membership, ledger history all stay intact; only
// the login is refreshed. Returns the CURRENT helper attempt id as a baseline
// so the client can tell the NEW login from a pre-existing one (a re-login of
// a still-logged-in account would otherwise report success instantly).
app.post('/api/accounts/:id/relogin', (req, res) => asAct(res, function* () {
    const a = accounts.get(req.params.id);
    if (!oauthUsageAccount(a)) {
      return res.status(400).json({ error: 'not a Claude subscription account' });
    }
    const dir = accounts.subDir(a.id);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    // THE BEFORE (row B-87fd identity unit 3): what this row's folder names at the press, kept in memory for the resolve, with the
    // press's ATTEMPT id the login command carries — a row that is ASKING refuses the press by name (r2734 MUST 2)
    let begun = null;
    try { begun = yield* accounts.beginningRelogin(a.id); } catch { begun = null; }
    if (begun === 'ask-open') return res.status(409).json({ error: 'answer the question on this row first — its two presses are right there', code: 'relogin_ask_open' });
    const loginCmd = buildClaudeSubscriptionLoginCommand({
      nodeCmd: NODE_CMD,
      helperPath: CLAUDE_SUBSCRIPTION_LOGIN_HELPER,
      claudeCmd: claudeBin(),
      configDir: dir,
      attempt: begun && begun.attempt,
    });
    let baselineAttempt = null;
    try { baselineAttempt = accounts._subscriptionLoginStatus?.(a.id)?.attempt || null; } catch { }
    res.json({ success: true, id: a.id, loginCmd, baselineAttempt });
}));


// Re-login watcher endpoint (2.333.0): finalize WITH the identity guard —
// a fresh login that belongs to a different account than this record MOVES
// OUT (into the matching record, or a brand-new one) instead of rebranding
// the record and splicing two accounts' history together. Regular Add-flow
// finalize keeps its own merge semantics (there the record IS a throwaway).
// ONE JUDGEMENT OF A ROW AT A TIME (r18304): the page asks every 3 s, and a judgement that makes a row waits for its landing (up to the writer's bound). A poll that comes meanwhile hears «pending» and queues
// nothing; the one that is out carries the answer
const judging = new Set();
app.post('/api/accounts/:id/relogin-finalize', (req, res) => { const row = req.params.id; if (judging.has(row)) return res.json({ success: true, outcome: 'pending' }); judging.add(row); return asAct(res, function* () {
    let r; try { r = yield* accounts.resolvingRelogin(row); } finally { judging.delete(row); }
    // GATE ON reloginResolve's REAL ANSWER (round-2 verifier — the round-1 gate
    // read `r.loggedIn`, a property this method has never returned on ANY of
    // its four outcomes, so the sweep was dead on the exact route the inbox
    // item and the login chip send the user to). Its shapes are:
    //   'pending'                  — nothing on disk yet: stay silent
    //   'same'  { account }        — the ordinary in-place re-login
    //   'split' { account }        — a stranger's login, minted as a new record
    //   'ask'   { keptName, lost? } — the facts could not prove whose sign-in it
    //                                is: HELD in the row's folder, not adopted —
    //                                the person answers on the row (relogin-answer)
    //   'moved' { movedTo }        — the login belonged to ANOTHER record and
    //                                was relocated into it; that record's
    //                                ledger row is the one to retract, and
    //                                there is no `account` here at all
    const captured = !!r?.account?.loggedIn || r?.outcome === 'moved';
    if (captured) {
      sweepOnLoginTransition(req.params.id, r, 're-login');
      // the record the login LANDED in: 'moved' relocated it into another one
      wakeOnLoginSuccess(req.params.id, r, 're-login', r?.movedTo?.id || r?.account?.id || req.params.id);
    }
    try {
      // SAME-SPELLING WARNING (2026-09-07): this `loginState` is a STRING
      // ('error') describing how the login TERMINAL run went. The account ROW
      // in accounts.list() also carries `loginState` — an OBJECT describing
      // the login SESSION's lifetime (src/login-expiry.js). Different objects,
      // different types; never join or compare them.
      const ls = accounts._subscriptionLoginStatus?.(req.params.id);
      if (ls) { r.loginAttempt = ls.attempt || null; r.loginState = ls.state || null; }
    } catch { }
    res.json({ success: true, ...r });
}); });

// THE PERSON's ANSWER to a held sign-in (row B-87fd identity unit 3, 主开发 r2533): the row asked whether its new sign-in is the same
// account — {answer: 'same'} returns it into the row (in place), {answer: 'another'} makes a new row around it; an answered or gone
// question says so by name ('none' / 'gone'). A captured sign-in sweeps and wakes as the finalize's does.
app.post('/api/accounts/:id/relogin-answer', (req, res) => asAct(res, function* () {
    if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });   // the person's question: never an agent's or a job's sign-in (r2734)
    const r = yield* accounts.answeringRelogin(req.params.id, req.body && req.body.answer, { at: req.body && req.body.at });
    if (r?.account?.loggedIn) {
      sweepOnLoginTransition(req.params.id, r, 're-login');
      wakeOnLoginSuccess(req.params.id, r, 're-login', r.account.id || req.params.id);
    }
    if (r && r.outcome === 'refused') return res.status(409).json({ success: false, ...r });   // 主开发 r4200 (3): a move that moved nothing — the row still asks, said by name (the page shows `error`; a refusal carries no account, so the sweep above never runs for it)
    res.json({ success: true, ...r });
}));

// …AND TAKEN BACK (2.369.468): the question stands again, its sign-in out of the row it went into (src/accounts.js takingBackRelogin says where that is refused). A pool that had put conversations on that
// row decides for them at once, for a row that asks reads signed out: where it moves a running conversation and has somebody else for each (the engine's own verdict, asked with this member out). Else such a conversation
// would be left on a folder with no sign-in, so the answer stays until it has ended. WHICH POOLS is asked by who LISTS the row, before the act: a pool «with» a member is one that may place on it, and a row that asks is in none
app.post('/api/accounts/:id/relogin-back', (req, res) => asAct(res, function* () {
    if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });
    const chooseLink = (poolId, from, sid) => (typeof engine.removalTargetFor === 'function' ? engine.removalTargetFor(poolId, from, sid) : null);
    const awaited = (acct) => { if (typeof openRoads !== 'function') return false; const o = openRoads(); return !o.done || o.accounts.has(acct); };   // started on that very account, and not brought back yet by a start (or nobody knows): it may run
    const elsewhere = (poolId, from, sid) => (typeof engine.wouldCarry === 'function' ? engine.wouldCarry(poolId, from, sid) : null);
    const runs = (from) => accounts.mayRunOn(from, { direct: liveAccountIdSet(), live: (k) => activeSessions.has(k), notBack: (k) => !!(roadOf && roadOf(k)), awaited, elsewhere });
    const listing = accounts.poolsListing(req.params.id);
    const r = yield* accounts.takingBackRelogin(req.params.id, { at: req.body && req.body.at, runs, drop: (req.body && req.body.drop) || null, chooseLink,
      chooseDefault: (poolId, from) => (typeof engine.decideDefaultTarget === 'function' ? engine.decideDefaultTarget(poolId, from) : null) || (typeof engine.fallbackDefaultTarget === 'function' ? engine.fallbackDefaultTarget(poolId, from) : null) });
    if (r.outcome === 'refused') return res.status(409).json({ success: false, ...r });
    lastLoginFingerprint.delete(req.params.id); lastWakeFingerprint.delete(req.params.id);   // the next answer is a sign-in landing anew, whatever it is
    if (r.outcome === 'ask' && typeof engine.maybePoolAutoSwitchForPool === 'function') for (const p of listing) { try { engine.maybePoolAutoSwitchForPool(p, { force: true }); } catch { } }
    res.json({ success: true, ...r });
}));

// THE FIRST SIGN-IN BECOMES THE DEFAULT (lane signin-card-real-screen): a card's row (signinPending, read before
// finalize clears it) that logs in on a VibeSpace with no Claude default and a signed-out machine login becomes the
// default through the ONE default road (accounts.setDefault) — said on the card, shown in Manage agents; a default
// that exists is never swapped (PURE verdict: src/signin-model.js firstSigninDefault).
const adoptFirstSignin = (cardRow, fin, id) => {
  try {
    const l = accounts.list();
    if (!firstSigninDefault({ cardRow, loggedIn: !!(fin && fin.loggedIn), hasDefault: !!l.defaultAccountId, globalLoggedIn: !!accounts.subscriptionStatus().loggedIn, platform: process.platform, envKey: !!process.env.ANTHROPIC_API_KEY })) return {};
    accounts.setDefault(id, 'claude', { by: require('../set-by.js').hub('first-signin') });
    console.log(`[accounts] ${id}: the first Claude sign-in here is now the default account (no default, no machine login)`);
    return { madeDefault: true };
  } catch { return {}; }
};
app.post('/api/accounts/subscription/:id/finalize', async (req, res) => {
  try {
    const cardRow = !!(accounts.get(req.params.id) || {}).signinPending;
    const fin = accounts.finalizeSubscription(req.params.id);
    if (fin?.loggedIn) sweepLoginExpiry('subscription login'); // ONCE, above BOTH res.json paths (the merge branch returns early)
    // attempt identity for the re-login watcher (2.332.0): which helper RUN
    // produced the current state — lets the client ignore a pre-existing login
    try {
      const ls = accounts._subscriptionLoginStatus?.(req.params.id);
      if (fin && ls) { fin.loginAttempt = ls.attempt || null; fin.loginState = ls.state || null; }
    } catch { }
    // Same-account auto-recognition (2.205.0, real ask "这个不能自动识别吗"):
    // a fresh login whose identity email matches an EXISTING subscription is
    // the SAME account — fold the new record into the existing one (fresh
    // creds win) instead of keeping a duplicate.
    // A macOS Keychain service is tied to this fresh config-dir path. Folding
    // its file fallback into an older id would leave Claude preferring the
    // older id's stale Keychain item, so Darwin logins deliberately keep their
    // fresh record instead of using the path-changing auto-merge.
    //
    // THE LOOKUP IS HOISTED ABOVE THE WAKE (r3, reproduced): it is a pure read
    // of the roster, and it is the ONLY thing that knows whether this record
    // will still exist in a moment.
    // THE FOLD DECIDES ON THE OTHER ROWS' EMAILS (B-360d, 主开发 r1221 — a person's act): their sign-ins read NOW off the loop
    // and awaited (each ask bounded by the file door's deadline); a candidate whose sign-in could not be read is never folded
    // into (both records kept, as a failed merge keeps them). After the wait the record is asked again: a concurrent poll that
    // folded it already answered for it (the fold is asked once more at its own turn, and moves its files in one step).
    let dupOf = null, foldUnjudged = null, foldApart = null;
    if (fin?.loggedIn && fin?.email && !fin.localOnly && accounts) {
      const em = String(fin.email).trim().toLowerCase();
      const compared = (accounts.list().accounts || []).filter((x) => x.id !== req.params.id && oauthUsageAccount(x) && !accounts.leavingOf?.(x.id)).map((x) => x.id);   // r18363: a row on its way is one with nobody: the address it shows is its folder's
      const { since } = await accounts.signinFactsNow([...compared, req.params.id]);   // the folders it compares, read now, bounded; the new one's too, or it would count as one that is not signed in here
      if (!accounts.get(req.params.id)) return res.json({ success: true, ...fin, merged: true, account: null, foldedElsewhere: true });
      const rowsNow = (accounts.decisionList({ since }).accounts || []).filter((x) => compared.includes(x.id));
      // ONE ADDRESS IS NOT ONE ACCOUNT (.469): it may stand in two organizations, and a second one that was added took the place of the first, whose sign-in was gone without a word. The address finds the rows, the one
      // comparison decides (accounts.js rowsAreOne); what it cannot tell stays two rows, and that is said. The row that is surely the same goes before one that only may be
      const read = (x) => !x.facts || x.facts.state === 'read', bears = rowsNow.filter((x) => String(x.email || (String(x.name || '').includes('@') ? x.name : '')).trim().toLowerCase() === em);
      const which = accounts.rowOfAccount(req.params.id, bears.filter(read), { since, loose: true }), own = accounts.signinFacts(req.params.id, { since });
      dupOf = which.one;
      // WHAT COULD NOT BE COMPARED IS SAID: a fold that could not be judged leaves two rows of one account; and so does one that nobody can tell. The new sign-in itself not read in time: it was compared with none of them
      const unreadWhy = (f) => (f.state === 'unreadable' || f.why === 'unreadable' ? (f.reason || 'unreadable') : 'not-read');
      if (!dupOf) foldUnjudged = own.state !== 'read' ? bears.map((x) => ({ id: x.id, name: x.name, why: unreadWhy(own) })) : rowsNow.filter((x) => !read(x)).map((x) => ({ id: x.id, name: x.name, why: unreadWhy(x.facts) }));
      if (!dupOf && own.state === 'read') foldApart = which.apart;
    }
    // The wake is FINGERPRINT-GATED where the sweep is not: this route is
    // polled every 3 s for 5 minutes and the sweep is local file reads while
    // the wake spawns a CLI panel.
    //
    // AND IT IS GATED ON THE MERGE (r3, reproduced): the wake spawns
    // `claude -p /usage` for `req.params.id`, and on the auto-merge exit that
    // record is DELETED milliseconds later — the panel then answers for a
    // phantom and `refreshViaCliPanel` writes `usage-cache/<deleted-id>.json`
    // plus its window sidecar, which nothing ever removes and
    // `establishedWindows()` reads back with no roster filter. MEASURED before
    // the fix: 2 panel spawns on that exit, one of them for the throwaway. The
    // source already said so three lines from here ("the throwaway above is
    // about to stop existing") — it was a comment where a gate was needed.
    // The merge branch below wakes the SURVIVOR, and every exit where the fold
    // does NOT happen wakes this record from the catch, so the login edge is
    // still taken exactly once, on whichever record ends up holding the login.
    if (fin?.loggedIn && !dupOf) wakeOnLoginSuccess(req.params.id, fin, 'subscription login');
    if (dupOf) {
      const dup = dupOf;
      try {
        const mf = {};   // r2928 (4): the merge's own facts — a guard that STOOD is told in the reply, never a journal line alone
        const merged = await accounts.landed((function* () { return accounts.get(req.params.id) ? yield* accounts.merging(req.params.id, dup.id, { preferFromCreds: true, liveAccountIds: liveAccountIdSet, facts: mf }) : null; })());
        if (!merged) return res.json({ success: true, ...fin, merged: true, account: null, foldedElsewhere: true });   // (a poll beside this one folded it while this one waited for its turn)
        // AGAIN, AFTER THE MERGE (round-2 verifier). The sweep above ran
        // while the fresh credentials were still in the THROWAWAY record's
        // dir — the survivor, which is the record carrying the open warning,
        // still had its dead file, so the sweep read a stale deadline and
        // retracted nothing. `mergeSubscription` is the moment the
        // survivor's credential file actually changes, so the sweep that
        // can see it has to come after. The sweep is idempotent (test-login-
        // expiry §5c(g) pins a repeat resolving nothing a second time), so
        // the pre-merge one stays: it is the only sweep on every non-merge
        // exit.
        sweepLoginExpiry('subscription login merge');
        // THE SURVIVOR is the record the pool holds and the one the fresh
        // credentials now live in; the throwaway above is about to stop
        // existing.
        wakeOnLoginSuccess(dup.id, merged, 'subscription login merge', merged?.id || dup.id);
        return res.json({ success: true, ...fin, merged: true, account: merged, ...(mf.stood ? { mergeStood: mf.stood } : {}), ...(mf.foldKept ? { mergeFoldKept: mf.foldKept } : {}), ...adoptFirstSignin(cardRow, fin, (merged && merged.id) || dup.id) });
      } catch (me) {
        // r3977 (2): a merge whose landing failed DID fold (the act finished; the writer writes it again): the SURVIVOR holds
        // the login — it gets the edge, and the person is told the landing by name
        if (me && me.code === 'not-durable' && me.landingOwed) { if (fin?.loggedIn) wakeOnLoginSuccess(dup.id, me.merged || null, 'subscription login merge', (me.merged && me.merged.id) || dup.id); return notDurable(res, me, { ...fin, merged: true, account: me.merged || null }); }
        // THE FOLD DID NOT HAPPEN, SO THIS RECORD IS STILL THE ONE HOLDING
        // THE LOGIN (r3) — it gets the edge the gate above deferred. Above
        // the rethrow as well as above the blocked answer: a merge that
        // failed for any other reason leaves the same record in place, and
        // the fingerprint latch makes the later polls idempotent.
        if (fin?.loggedIn) wakeOnLoginSuccess(req.params.id, fin, 'subscription login');
        if (me.code === 'merge-account-leaving') return res.json({ success: true, ...fin, merged: false, mergeBlocked: me.message });   // (marked while this one waited for its turn)
        if (me.code !== 'merge-account-live') throw me;
        // logged in, but a running session blocks the auto-fold — keep both, tell the user
        return res.json({ success: true, ...fin, merged: false, mergeBlocked: 'a session using one of these accounts is running — stop it to auto-merge the duplicate' });
      }
    }
    res.json({ success: true, ...fin, ...(foldUnjudged && foldUnjudged.length ? { foldUnjudged } : {}), ...(foldApart && foldApart.length ? { foldApart } : {}), ...adoptFirstSignin(cardRow, fin, req.params.id) });
  }
  catch (e) { failAcct(res, e); }
});
// Add a Console account safely: the /login runs in an isolated dir so it can't
// wipe the global subscription; we capture the minted key from that dir.
app.post('/api/accounts/console-login', (req, res) => {
  try {
    const { id, dir } = accounts.beginConsoleLogin();
    // BOTH env vars → dir (pre-seeded, no onboarding): the console login's
    // .credentials.json wipe AND the minted primaryApiKey land in the isolated
    // dir; ~/.claude and ~/.claude.json are untouched. capture reads the dir.
    const q = JSON.stringify(dir);
    const loginCmd = `CLAUDE_CONFIG_DIR=${q} CLAUDE_SECURESTORAGE_CONFIG_DIR=${q} claude auth login --console`;
    res.json({ success: true, id, loginCmd });
  } catch (e) { failAcct(res, e); }
});
app.post('/api/accounts/console-login/:id/capture', (req, res) => asAct(res, function* () { res.json({ success: true, ...(yield* accounts.capturingConsoleLogin(req.params.id, req.body || {})) }); }));

// ── Codex multi-subscription: same idea via CODEX_HOME. Codex has no auth-only
// relocation env, so each account is an isolated CODEX_HOME whose sessions/ +
// config.toml SYMLINK the shared ~/.codex — auth.json is real per-account,
// threads land in the shared sessions dir (unified discovery). `codex login`
// prints an OAuth URL to a hosted callback (headless-friendly). ──
app.post('/api/accounts/codex-subscription', (req, res) => asAct(res, function* () {
    // the record and its folder, and then its sign-in as every later one is made (POST …/:id/signin-again, row B-6631): into a fresh folder. Before row B-6631 this answered a line
    // that wrote straight into the account's own, and a code used late in that terminal laid itself over whatever had landed there meanwhile
    const { id } = yield* accounts.creatingCodex(req.body || {});
    signInAgain.begin(id).catch(() => ({})).then((r) => res.json({ success: true, id, ...(r.ok ? { attempt: r.attempt, loginCmd: r.loginCmd } : {}) }));   // (none: the page asks by that press, and hears why)
}));
// (a page of an older build, open since before an update, still asks this one about the terminal it opened)
app.post('/api/accounts/codex-subscription/:id/finalize', (req, res) => {
  try {
    const fin = accounts.finalizeCodexSubscription(req.params.id);
    // The device-auth completion sweeps too. Codex declares no creds.loginState,
    // so this member itself contributes nothing — but the sweep is per-INSTANCE
    // (it walks every subscription), and "a login just finished" is the one
    // event we have that says the roster's login facts moved.
    if (fin?.loggedIn) sweepLoginExpiry('codex device-auth');
    if (fin?.loggedIn) wakeOnLoginSuccess(req.params.id, fin, 'codex device-auth');
    res.json({ success: true, ...fin });
  } catch (e) { failAcct(res, e); }
});

// ── SIGN IN AGAIN ON AN ACCOUNT THAT STANDS (row B-8764, 主开发 r18776; src/server/signin-again.js): a Codex account's row and its ⋯ menu. The answer is the line the page runs in a terminal;
// what comes of it that page asks for itself, and every other page hears it by a notice. Behind a landing the refusal that stood against the old one is lifted and nothing else: no reading is asked, nobody is continued.
// An account's FIRST sign-in is what «Add» always was, and does what the finalize above does behind one: the expiry watch, and where the account is in a pool already, its wake
const inWords = (tpl, params) => tpl.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m));
const signInAgain = require('./signin-again.js').create({
  accounts, harnessOf: (b) => require('../harnesses').get(b), signedIn: (id, first) => { if (!first || !first.loggedIn) { engine.noteSignedIn?.(id); return; } sweepLoginExpiry('codex first sign-in'); wakeOnLoginSuccess(id, first, 'codex first sign-in'); },
  programOf: (b) => { const c = cliCmds || getCliCmds(); return c && typeof c.current === 'function' ? c.current(b) : null; },   // the program its conversations run
  pages: openPages, notice: (key, tpl, params, { level, journal }) => serverNotice(key, inWords(tpl, params), { level, i18n: { key: tpl, params }, journal, keep: false }),
});
{ const t = setTimeout(() => { signInAgain.resume().catch(() => { }); }, 3000); if (t.unref) t.unref(); }   // a sign-in the hub's stop cut
app.post('/api/accounts/:id/signin-again', async (req, res) => {
  if (!pinAllPerson(req, res)) return;   // a person's sign-in, by the tree's one verdict: no bearer of any kind (an agent's, a job's, an automation's), no other site
  try {
    const r = await signInAgain.begin(req.params.id, { over: req.body && typeof req.body.over === 'string' ? req.body.over : null });
    if (r.ok) return res.json({ success: true, id: req.params.id, attempt: r.attempt, loginCmd: r.loginCmd });
    return res.status(r.status).json({ code: r.code, ...(r.at ? { at: r.at } : {}), ...(r.attempt ? { attempt: r.attempt } : {}), ...(r.why ? { why: r.why } : {}), error: r.code === 'signin_left' ? `this account's folder, where an earlier sign-in may lie, could not be looked at (${r.why})` : r.code === 'signin_unread' ? `this account's folder could not be read (${r.why})` : r.code === 'signin_open' ? 'a sign-in for this account is open in a terminal already' : r.code === 'signin_done' ? 'the sign-in this one would end was finished just now and stands' : r.code === 'signin_unmatched' ? 'whose account this is cannot be told, so a new sign-in could not be matched to it: add the account anew' : 'this account has no sign-in VibeSpace can open here' });
  } catch (e) { failAcct(res, e); }
});
app.post('/api/accounts/:id/signin-again/:attempt', async (req, res) => {   // a question, and a POST: over plain http a page's own GET says neither where it comes from nor that it is this hub's, and would be refused
  if (!pinAllPerson(req, res)) return;   // it names the address that signed in
  try {
    const r = await signInAgain.outcome(req.params.id, req.params.attempt);
    if (!r) return res.status(404).json({ error: 'this sign-in counts for nothing any more', code: 'signin_gone' });
    return res.json(r.open ? { open: true } : { ended: r.what, key: r.key, level: r.level, text: inWords(r.words, r.params), i18n: { key: r.words, params: r.params } });
  } catch (e) { failAcct(res, e); }
});

// ── Isolated-home logins of ANY harness whose descriptor declares one (lane antigravity-harness: «Add Google
// account (Antigravity)»). The descriptor names the dir form, the id prefix and the login command
// (creds.loginCommand — antigravity: HOME=<the account root> DBUS_SESSION_BUS_ADDRESS=disabled: agy, the CLI's own
// sign-in in its TUI with a link + a pasted code); the client opens it in a terminal and polls finalize.
app.post('/api/accounts/home-subscription', (req, res) => asAct(res, function* () {
    const b = req.body || {};
    const { id, dir, loginCmd } = yield* accounts.creatingHome(String(b.backend || ''), { name: b.name });
    res.json({ success: true, id, dir, loginCmd });
}));
// "Sign in again" on an existing one (a lapsed or unfinished login): the same terminal + finalize loop
app.post('/api/accounts/home-subscription/:id/login', (req, res) => {
  try { res.json({ success: true, ...accounts.homeLoginCommand(req.params.id) }); }
  catch (e) { failAcct(res, e); }
});
app.post('/api/accounts/home-subscription/:id/finalize', (req, res) => {
  try {
    // no login-expiry sweep / pool wake here: the login declares no deadline (creds.loginState absent) and there
    // is no pool — the usage reading below is its own press
    res.json({ success: true, ...accounts.finalizeHomeSubscription(req.params.id) });
  } catch (e) { failAcct(res, e); }
});
// THE ON-DEMAND USAGE READING of a named account whose harness declares one (quota.onDemand — antigravity's
// `agy -p /usage`; lane antigravity-card-fixes): Manage agents' ⋯ Re-check, a PERSON'S press only (an agent bearer is
// refused), once a minute per account, in the account's own HOME root — never a timer (src/server/cli-usage-door.js)
const usageDoor = require('./cli-usage-door.js').createCliUsageDoor({
  accounts, harnessOf: (id) => { try { return require('../harnesses').get(id); } catch { return null; } },
  cliCmds: { check: (...a) => (getCliCmds() ? getCliCmds().check(...a) : Promise.resolve(null)) },
  cacheDir: path.join(rootDir, 'data', 'usage-cache'), agentEnv: () => require('../ws-handler').agentEnv(),
  setting: (k) => serverSetting(k), harnessSetting,   // the vendor's own row (antigravity.autoUsageReads) — the typed per-harness read
});
// …and its SECOND caller (lane agy-wall-signal, the owner's ruling «A» 2026-11-02): a usage wall an account's conversation
// names is written as a reading and fires ONE read of that account through this same door (src/server/stream-wall.js —
// once per account per wall, judge-gated, never a timer; only where the descriptor declares `onDemand.onWallSignal`)
// B-4373 unit B (主开发 r6902): THE POOL MARK's ONE HOME — the member-bound pool's «in pool X», keyed by the harness and the conversation's id
require('./pool-marks.js').configure({ dataDir: path.join(rootDir, 'data') });
require('./conversation-holders.js').configure({ dataDir: path.join(rootDir, 'data') });   // B-4373 slice 1a: THE HOLDER RECORD of a moved conversation (read first wherever the hub names its account)
try { require('./conversation-holders.js').shared().prime(); } catch { }   // r11128 R9: the holder record read at the hub's start, never first at a use on the loop
require('./conversation-move.js').configure({ dataDir: path.join(rootDir, 'data'), accounts, activeSessions, usageDoor, safeFs: () => app.locals.safeFs });   /* r11633 M1: the file door, with its deadline */   // B-4373 slice 1a: THE MOVE A PERSON PRESSES — its judge (the route below)
// …and the boot's recovery of a move a stop cut (a 'moving' row): FINISH forward, or back on the source with nothing under the target — off the
// boot's own turn (a child each), once
// B-4373 THE MOVE A HUB STOP CUT (主开发 r14145): …then, once recover() settled the rows, the pool's own moves a stop cut are finished
// (src/server/usage-pool-engine.js resumeCutMoves: the note owed, the line owed, the restart by the page's road when one holds it)
{ const t = setTimeout(() => { try { const J = require('./conversation-move.js').shared(); if (J) J.recover().catch((e) => console.warn('[conversation-move] the boot\'s recovery:', e && e.message)).then(() => (engine && typeof engine.resumeCutMoves === 'function' ? engine.resumeCutMoves() : null)).catch((e) => console.warn('[pool] the start\'s cut moves:', e && e.message)); } catch { } }, 5000); if (t && t.unref) t.unref(); }
// B-54e3 U1b: what these two roads only TELL or compare of an account's reading comes from the folder's kept reply, never the disk
const shownOf = typeof engine.shownUsageCache === 'function' ? (key, o) => engine.shownUsageCache(key, o) : null;
require('./stream-wall.js').configure({ harnessOf: (id) => { try { return require('../harnesses').get(id); } catch { return null; } }, shownOf,
  cacheDir: path.join(rootDir, 'data', 'usage-cache'), door: usageDoor,
  // the wrapper's own sidecar (server.js BUFFERS_DIR/<webui id>.json): its agy `init.model` — the wall's model for a wrapper
  // that does not stamp one, across a hub restart (r3)
  wrapperMetaOf: (s) => require('./stream-wall.js').heldWrapperSidecar(path.join(rootDir, 'data', 'session-buffers'), s), // bounded + local-only (r4); r6050: held in memory, read off the loop
  // r6160 (2): the copy is the running process's own or none — PRIMED when the hub attaches the conversation's records, RENEWED at the
  // first turn of a process the wrapper started again
  wrapperMetaPrime: (s) => require('./stream-wall.js').primeWrapperSidecar(path.join(rootDir, 'data', 'session-buffers'), s),
  wrapperMetaRenew: (s) => require('./stream-wall.js').renewWrapperSidecar(path.join(rootDir, 'data', 'session-buffers'), s) });
// …and its THIRD caller (the owner's ruling of 2026-12-01, 主开发 r7310 / r7315 — it replaces 2026-11-14's stretch of work): a turn
// of a named local account's conversation ENDS ⇒ ONE read through this same door, at most one in five minutes an account counted
// from its last read on disk (an owed one at the floor's end, replaced never added); only where the descriptor declares
// `onDemand.afterTurn`; the accounts store tells an owed read whose account was removed or signed out (dropped, never read)
require('./after-turn-read.js').configure({ harnessOf: (id) => { try { return require('../harnesses').get(id); } catch { return null; } }, shownOf,
  cacheDir: path.join(rootDir, 'data', 'usage-cache'), door: usageDoor, accounts,
  // «a turn of the account runs» is read from the conversations themselves at the moment of the read — every one the hub
  // holds, restored ones too (law A1)
  conversationsOf: (key) => [...activeSessions.values()].filter((s) => s && String(s._accountId || '') === key) });
app.post('/api/accounts/home-subscription/:id/usage', async (req, res) => {
  let r;
  try { r = await usageDoor.read(req.params.id, { person: !isAgentBearer(req) }); } catch (e) { r = { ok: false, status: 500, error: e.message }; }
  res.status(r.status || (r.ok ? 200 : 500)).json(r);
});

}
/**
 * B-2083 unit A (主开发 r5167 / r5180): THE PIN ROAD AS ITS OWNER HANDS IT to the automation verb conversations.pin (src/server/conversation-ops.js
 * pinConversation) — the pin route's own two calls: the ONE writer (engine.setConversationPin), then the session list's broadcast.
 * `guard(memberId)` is the verb's money law (src/automation-keys.js pinMoneyVerdict): asked only for a member of a LOCAL conversation's own
 * pool, so every other target or member gets the writer's own refusal by its name; a guard that refuses ⇒ its refusal, nothing written.
 * → (sid, memberId|null, {by, guard}) => the writer's answer; a promise of it where the conversation's link is on its way (5 s at most).
 */
function pinRoad({ engine, activeSessions, accounts, broadcastActiveSessions = () => { } }) {
  return (sid, memberId, { by, guard = null } = {}) => {
    if (!engine || typeof engine.setConversationPin !== 'function') return { ok: false, code: 'not_ready', why: 'the pool engine is not available yet' };
    // the round's small (主开发 r5244 / r5363): FAIL CLOSED for a later caller — the road called for anyone but a person with no money guard handed is refused by name, nothing written
    if (by !== 'user' && typeof guard !== 'function') return { ok: false, code: 'no_money_guard', why: 'the pin road was called with no money guard — a pin for anyone but a person is judged by the money law first; nothing was written' };
    const s = sid && activeSessions ? activeSessions.get(sid) : null;
    if (memberId != null && typeof guard === 'function' && s && !s.host && s._accountId) {
      let members = [];
      try { members = accounts.poolMembership(s._accountId) || []; } catch { members = []; }
      if (members.includes(memberId)) { const g = guard(memberId); if (!g || !g.ok) return g || { ok: false, code: 'paid_member', why: 'the money law refused it' }; }
    }
    const r = engine.setConversationPin(sid, memberId, { by });
    const told = () => { if (r && r.ok) { try { broadcastActiveSessions(); } catch { } } return r; };
    return r && r.landing && typeof engine.whenMoved === 'function' ? engine.whenMoved(r).then(told) : told();
  };
}
module.exports = { create, answerAfterLanding, failAcct, notDurable, pinRoad };
