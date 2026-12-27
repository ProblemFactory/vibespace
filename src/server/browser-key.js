'use strict';
/**
 * A LIVE SESSION'S BROWSER KEY — decided at SPAWN, or on FIRST USE (B-f7ab, 2026-09-27) — ORCH.
 *
 * WHY THIS FILE EXISTS. A conversation's browser key (`bk-<8 hex>`, docs/design-agent-browser-v2.zh.md §3.2.1) is
 * minted by ws-create at SPAWN and bound to its conversation in data/browser-env/bindings.json at the ONE meta choke
 * point (session-stdout.writeSessionMeta → browser-bindings.js). A session that started before the feature, or while
 * `browser.isolateSessions` was off, never got one — and every browser route answered it `409 bad-request: "this
 * session has no browser key (browser isolation is off, or it predates the feature) — it cannot hold a profile"`.
 * The owner's 2026-09-17 chat read exactly that from `vibespace-browser status` / `open`, tried the old CLI name, was
 * refused by the shim (correct) and parked itself waiting for a human, although nothing needed a human: the CLI
 * builds its child environment from the `/resolve` answer (the session's recorded pairs, the NAMED config, the
 * keeper's socket root — browser-verbs `childEnv`), so a key minted LATE works for the process that is already running.
 *
 * ONE PATH, TWO MOMENTS. `mintKey` is THE mint and `applyKey` THE session fields a key brings — ws-create's spawn and
 * `ensureBrowserKey` (a live session's first use) both call them, over the same PURE ladder (`B.browserKeyFor`), the
 * same browser-env composition (`envFor`: the generated config / scratch dir + pin symlink / socket dir), the same pin
 * ladder (`keeper.pinForCreate`: the conversation's pin > the Task Group default > the instance default — the pick the
 * spawn WITNESSED at the start, `browserPinAtStart`, verify r2) and the same cap stamp. The pin is a PREFERENCE (which
 * profile a bare command opens): since 2.369.196 "Who can use it" is a list and `whoMayUse` is the one admission, so a
 * pin authorizes nothing, verify r1's dated pin (`latePinAt`) is gone, and a restored witness never edits any
 * profile's list. The binding is written by the SAME choke point: the late key is persisted into the session's own meta
 * record with `browserKeyFor` = the session's own conversation id, so `bindableIdOf` binds exactly that conversation
 * and the store's two belts (a conversation keeps its key; a key is one conversation's) stand behind it.
 *
 * THE RULES (the bindings' D15 / r5–r7, as a PURE verdict: `B.lateKeyVerdict`):
 *   · the session is LIVE and LOCAL (a remote / paired-machine session's rung is decided on its host at spawn ⇒
 *     refused `remote`, restart to get one); isolation and integration are ON (else refused by name — a restart
 *     would not help, the setting does);
 *   · its conversation id is KNOWN (a key belongs to a conversation) and is ITS OWN — a fork still carrying the id it
 *     was forked from (`restoredForkPending` over the record, the claude lock capture's rule; `bindableIdOf`'s
 *     `forkSourceId` clause) is refused `fork_pending`: a key given then would bind the PARENT (the r6 incident);
 *   · a conversation that already has a key (the binding, else the meta join — `priorKeyFor`) gets THAT key back
 *     (the resume rung), unless another LIVE session holds it — `held_elsewhere`: one conversation, one browser;
 *     never a second key for a conversation.
 *
 * ONE FLIGHT A SESSION (row B-f36a: browser-env writes its files OFF the hub's loop, so this door waits for them). Two
 * concurrent requests of one session join one flight, and the second is answered `minted: false`; the facts are asked AGAIN
 * behind every wait (the session may have ended, its conversation become another, a second session have bound the key
 * meanwhile), and from the last asking to the session's fields, the pin, the cap and the record nothing is awaited.
 * Idempotent: a session with a key is answered with it and nothing is touched. A refusal changes nothing.
 *
 * Gates: test-browser-share-model ③ (the real routes + keeper + browser-env over a fake 0.38.1: a keyless session's
 * resolve mints, the binding names THAT conversation, a second resolve returns the same key, the refusals by name;
 * two patched-copy controls), test-browser-fact ⑦ (the keyless fact + its words), test-browser-share ⑦ (heavy: the
 * real binary, a session stripped of its key after create browses through the shipped CLI).
 */
const crypto = require('crypto');
const B = require('../browser-profiles.js');
const BF = require('../browser-fact.js');
const BB = require('./browser-bindings.js');
const { restoredForkPending, liveForkPending } = require('../claude-lock-capture.js');

/**
 * THE FRESH-KEY RULE's facts (identity verify r4, 2026-09-28; moved HERE at the .197 integration so the spawn AND the
 * late key go through it — r4 had put it in a ws-create-local mint, which left `ensureBrowserKey` minting unchecked).
 * `create()` registers the wiring's live-session map, browser-env memo and keeper; unregistered (a suite, a boot where
 * the browser wiring failed) ⇒ the keeper singleton only. Getters, never captured objects (a late singleton).
 */
let mintFacts = {
  activeSessions: null,
  browserEnv: () => null,
  keeper: () => { try { return require('./browser-keeper.js').keeper(); } catch { return null; } },
  log: console,
};
const rawMint = () => B.mintBrowserKey(crypto.randomBytes(4).toString('hex'));

/**
 * THE mint — ws-create's spawn and the late key call this one function (`bk-<8 hex>`, the caller owns no randomness).
 * THE FRESH-KEY RULE (r4): a key the store still names — the keeper's registry (a list row, a lease, a pin, a cap…), the
 * env's bindings / directory / meta, a live session — is never minted again: 32 bits, no reuse. The check failing to
 * READ is said by name and the mint proceeds unchecked (a create is never refused for it); an exhausted loop (`named`
 * broken) is said by name too. `facts` (optional) overrides the registered ones — the ladder calls `mint()` bare. `facts.live`: the late key's
 * mint, which has somebody to say «ask again» to: a look past its bound is thrown to it, never an unchecked key (row B-f36a).
 */

/** The B-f276 remainder, its read r2 (S5): an OWED start record (`browserPinAtStart: { owed, at }` — a keyless create the held profile
 *  registry could not judge) → the pin witness the create's own verdict makes of it now (the keeper's `pinVerdictForCreate`: the
 *  ladder, the hint's downgrade, the form's verdict); a fork's = its parent's row verbatim (as the keyless fork's spawn records it);
 *  nothing picked = the empty witness (no landing on the default the person has by now). The group cap and the instance default are the
 *  ones the create read at its start (r3 S8). */
function owedWitness(k, w) {
  const o = (w.owed && typeof w.owed === 'object') ? w.owed : {}, f = (o.facts && typeof o.facts === 'object') ? o.facts : {};
  const at = Number(w.at) >= 0 ? Math.min(Number(w.at), Date.now()) : 0;
  // its read r3 (S8): the cap and the instance default AT THE START (carried in the owed facts) — never the values by the late key's day
  let cap = null; if (o.cap !== undefined) cap = Number.isInteger(o.cap) ? o.cap : null; else { try { cap = typeof k.taskGroupCapFor === 'function' ? k.taskGroupCapFor(o.groupFacts || {}) : null; } catch { cap = null; } }
  let pin = { profileId: '', origin: 'harness' };
  try { if (typeof k.pinVerdictForCreate === 'function') pin = k.pinVerdictForCreate({ facts: f, hint: o.hint || null, formGroups: Array.isArray(o.formGroups) ? o.formGroups : null }); } catch { pin = { profileId: '', origin: 'harness' }; }
  if (pin.profileId && pin.origin === 'conversation' && f.fork && f.forkParentKey && typeof k.pinFor === 'function') {
    const pp = k.pinFor(String(f.forkParentKey));
    if (pp && pp.profileId) return { profileId: pp.profileId, origin: 'conversation', at: Number(pp.at) || 0, by: pp.by === 'agent' ? 'agent' : 'user', cap };
  }
  if (pin.profileId && pin.origin !== 'conversation') return { profileId: pin.profileId, origin: pin.origin, at, by: 'user', cap };
  return { profileId: '', origin: 'harness', at, by: 'user', cap };
}
async function mintKey(facts) {
  const f = { ...mintFacts, ...(facts && typeof facts === 'object' ? facts : {}) };
  const get = (fn) => { try { return typeof fn === 'function' ? fn() || null : fn || null; } catch { return null; } };
  const be0 = get(f.browserEnv);
  const kp0 = get(f.keeper);
  const sessions = f.activeSessions;
  const log = f.log || console;
  const keyNamed = async (k) => {
    if (sessions) for (const [, es] of sessions) if (keyOf(es) && B.parentKeyOf(String(keyOf(es))) === k) return true;
    return !!((kp0 && typeof kp0.keyNamed === 'function' && kp0.keyNamed(k)) || (be0 && typeof be0.keyNamed === 'function' && await be0.keyNamed(k, { live: f.live === true })));
  };
  let r;
  try {
    // row B-f36a: the env's looks are awaited: the candidates are judged first, one after another, and the PURE rule is asked over what was judged
    const tried = []; let i = -1;
    do { const k = rawMint(); tried.push([k, await keyNamed(k)]); } while (tried[tried.length - 1][1] && tried.length < B.FRESH_KEY_TRIES);
    r = B.freshBrowserKey({ mint: () => tried[++i][0], named: () => tried[i][1] });
  }
  catch (e) { if (f.live === true && e && e.pastBound) throw e; try { log.warn?.(`[browser] the fresh-key check threw (${e && e.message}) — a key was minted unchecked`); } catch { } return rawMint(); }
  if (r.retries) { try { log.warn?.(`[browser] ${r.retries} minted key candidate(s) were still named by a store${r.exhausted ? ' — EXHAUSTED (the named check is broken): the last candidate is used' : ''}`); } catch { } }
  return r.key;
}

/** THE session fields a browser key brings (session-schema rows `_browserKey` … `_browserEnv`), written in one place
 *  for the spawn and the late key alike. `env` = browser-env's `envFor` answer; `pin` = the keeper's `pinForCreate`. */
function applyKey(session, { key, env, pin }) {
  session._browserKey = key; session._browserKeyOwed = null;
  session._browserVariant = env.variant;
  session._browserProfileId = (pin && pin.profileId) || null;
  session._browserPinOrigin = (pin && pin.origin) || 'harness';
  // P2 (§4.2): the very pairs this process browses with — the live view of an EPHEMERAL browser (no attachment) asks
  // its stream port under exactly these, never a re-run of the ladder (which would rebuild the generated config)
  session._browserEnv = Array.isArray(env.pairs) && env.pairs.length ? env.pairs.slice() : null;
  // row B-f36a: whether this run's files stand without the project's own browser rules (its folder did not answer): told where the browser is used
  try { mintFacts.keeper()?.keptStore?.()?.noteRules?.(key, !!(env.projectConfig && env.projectConfig.unread)); } catch { /* the journal said it */ }
  require('./browser-goes-on.js').current().taken(session, key);   // row B-8656: one that waited for this browser without having it in hand waits no more
  return session;
}

/** THE KEY A LIVE SESSION STANDS FOR: the one it browses with, or the one its start owes it (`oweKey`, below); null = none */
const keyOf = (s) => (s && (s._browserKey || s._browserKeyOwed)) || null;
/** row B-d63b (主开发 r18282): A START WHOSE DISK DID NOT ANSWER IS ITS CONVERSATION's START ALL THE SAME. Its program runs with no browser named (row B-f36a), and what the
 *  start decided stood in the session's record alone, which a Terminate deletes: a profile picked for a new conversation was lost at its resume, without a word. So it is written AT THE START, where
 *  an answered start writes it: the key (`_browserKeyOwed`, the record's `browserKeyOwed`: the one choke point binds it to the conversation), the pick or a fork's copy under that key (the group's cap: src/ws-create.js, beside the call).
 *  The first browser command finds the key by its conversation and the pick by the conversation's own rung (`priorKeyFor`, `pinForCreate`), and so does a resume; and while the session lives,
 *  the leases that key has are carried. NOTHING HERE WAITS FOR A DISK: this one has just not answered (`land: false`; the binding goes through the store writer) */
function oweKey(session, { key, pin, pinOwed = null, parentKey = '', keeper = null, log = console }) {
  session._browserKeyOwed = key;
  if (!keeper) return;
  try {
    if (pinOwed) keeper.owePin(key, pinOwed);   // the profiles' list not read: judged at its read, whatever becomes of this session
    else if (pin.profileId && pin.origin !== 'conversation') keeper.setPin(key, pin.profileId, { origin: pin.origin, land: false });
    else if (pin.profileId && parentKey && parentKey !== key) keeper.copyPin(parentKey, key, { land: false });
  } catch (e) { log.warn?.(`[browser] ${key}: what its start picked was not written under it (${(e && e.code) || 'an error'}) — the session's record alone has it`); }
}

/** The id this session's conversation is filed under (the bindings' rule: claude's, else the harness's own). */
function conversationIdOfSession(session, meta) {
  const live = BB.conversationIdOf(session ? { claudeSessionId: session.claudeSessionId, backendSessionId: session.backendSessionId } : null);
  return live || BB.conversationIdOf(meta);
}

/** THE KEY A RESUME WOULD TAKE BACK IS IN USE (主开发 r15104 (c)): a live session holds browser key `key` and runs ANOTHER conversation than
 *  `conversationId` — or none yet. A paired terminal's process keeps the browser it started with; when its program ends and a new one
 *  starts there, a resume of the ended program's thread found the thread's key still in that terminal's use, and two live conversations
 *  drove one browser. A holder that runs the SAME conversation is its own restart and does not count, and one that only OWES the key holds nothing: no browser of its runs under it, and where it runs
 *  another conversation than the one the key was decided for (an implicit fork) it never will (主开发 r18325). → the holder's session id, or null */
function heldByAnother(activeSessions, key, conversationId) {
  if (!activeSessions || !B.isBrowserKey(key)) return null;
  for (const [id, s] of activeSessions) if (s && s._browserKey === key && conversationIdOfSession(s, null) !== String(conversationId || '')) return String(id);
  return null;
}

/** …AND THE KEY THAT RUN GOT (主开发 r15130 (3) / r15142 (2)): restarted while the other session still holds the conversation's own key, it
 *  comes back to the browser it was given, never to a third one. conversation id → the key minted beside last, in memory: a hub restarted
 *  in between mints once more. `holder` = who holds the conversation's own key now (heldByAnother): nobody ⇒ it takes that one back and
 *  the one beside is forgotten. (Asked too as the conversation's own browser goes along with one begun in its window, row B-8656: the one beside
 *  is its own then, src/server/browser-goes-on.js.) → the key, or '' (none yet, or a session of another conversation uses it) */
const BESIDE = new Map();
function besideOf(activeSessions, conversationId, holder) {
  if (!holder) { BESIDE.delete(conversationId); return ''; }
  const key = BESIDE.get(conversationId) || '';
  return key && !heldByAnother(activeSessions, key, conversationId) ? key : '';
}
const noteBeside = (conversationId, key) => { BESIDE.set(conversationId, key); };

/**
 * @param browserEnv  () => the browser-env instance (the routes' memo — the same module ws-create resolves with)
 * @param keeper      () => the profile keeper (pin ladder, cap stamp) or null
 * @param activeSessions  the live session map (liveness + "another live session holds this conversation's key")
 * @param integrationEnabled  () => the agent-integration master switch (server.js's ONE definition)
 * @param readMeta    (session) => its meta record or null — the record the late key extends
 * @param persistMeta (session, patch) => write the record back through THE choke point (the binding rides it); only
 *                    called when a real record exists (a partial record would be a restore's garbage)
 * @param onLiveFactsChanged  () => re-publish active-sessions (the browser fact moved)
 */
/** r3961 (hold 3 (b)): the late door's refusal while the kept folders' reconcile runs inside its bound (hub-side words: the device
 *  bundle's src/browser-profiles.js is not touched) */
const KEPT_RECONCILING = Object.freeze({ ok: false, code: 'no_browser_key', why: 'kept_reconciling', error: 'VibeSpace is still reading its kept browsers (their folders\' notes) after its start — a browser handed now could be a new one over this conversation\'s own kept browser', remedy: 'ask again in a moment — it waits at most about 20 seconds' });
/** 主开发 r15710: the same refusal while the conversations' records are read after the start (src/server/session-records.js: its own bound) */
const RECORDS_READING = Object.freeze({ ok: false, code: 'no_browser_key', why: 'records_reading', error: 'VibeSpace is still reading its conversations\' records — a browser handed now could be a new one beside this conversation\'s own browser', remedy: 'ask again in a moment — it waits at most a few seconds' });
/** row B-f36a (主开发 r18236): the same while the disk this conversation's browser files stand on, or the home's with the person's own config, does not answer (src/server/browser-env.js:
 *  `unanswered`): nothing is wrong with the conversation, and nothing is for the person to do */
const DISK_UNANSWERED = Object.freeze({ ok: false, code: 'no_browser_key', why: 'disk_unanswered', error: 'the disk of VibeSpace\'s data folder or of the home folder did not answer in time, so this conversation\'s browser could not be prepared now', remedy: 'ask again in a moment — the next browser command tries it anew' });
/** the three refusals that pass by themselves: a person reads «not ready yet, try again in a moment», never «restart it» (src/lib/browser-who-model.js NOT_READY_WHYS) */
const ASK_AGAIN = Object.freeze([KEPT_RECONCILING, RECORDS_READING, DISK_UNANSWERED]);
/** The login channel of a conversation that had no key as it asked for a login (主开发 r18282): `late` = its `ensureBrowserKey`, awaited; `channelOf(key)` = the channel of the
 *  key it got. With none: THE LATE DOOR's OWN WORDS, what happened and what to do, never those of a temporary browser («switch to a named profile») */
async function channelBehind(late, channelOf) {
  let r = null; try { r = await late; } catch { r = null; }
  if (r && B.isBrowserKey(r.key)) return channelOf(r.key);
  const no = r && r.ok === false && r.code ? r : B.lateKeyRefusal('unavailable');
  return { ok: false, code: no.code, why: no.why, error: [no.error, no.remedy].filter(Boolean).join(' — ') };
}
function create({ browserEnv = () => null, keeper = () => null, activeSessions = new Map(), integrationEnabled = () => true,
  readMeta = () => null, persistMeta = null, onLiveFactsChanged = null, log = console } = {}) {
  const be = () => { try { return browserEnv() || null; } catch { return null; } };
  const kp = () => { try { return keeper() || null; } catch { return null; } };
  const integrationOn = () => { try { return integrationEnabled() !== false; } catch { return true; } };
  const isolationOn = (e) => { try { return !e || typeof e.isolationOn !== 'function' || e.isolationOn() !== false; } catch { return true; } };
  // THE mint's fresh-key rule reads the wiring's facts (the spawn's `mint: browserKeyMod.mintKey` and the late key below)
  mintFacts = { activeSessions, browserEnv: be, keeper: kp, log };
  const saidRefusal = new Set(); // `session\0why` — one journal line per (session, reason), a CLI in a loop says nothing new
  const liveIdOf = (session) => { for (const [id, s] of activeSessions) if (s === session) return id; return null; };
  const holderOf = (session, key) => {
    for (const [id, s] of activeSessions) if (s && s !== session && s._browserKey === key) return String(s.webuiName || s.name || id);
    return null;
  };

  /** Every fact the PURE verdict reads, gathered once. */
  function factsFor(session, sessionId) {
    const id = sessionId || liveIdOf(session);
    const live = !!(session && id && activeSessions.get(id) === session);
    const remote = !!(session && (session.hostId || session.host));
    const e = be();
    let meta = null; try { meta = readMeta(session) || null; } catch { meta = null; }
    const conversationId = conversationIdOfSession(session, meta);
    // the record the choke point will judge, with the live ids (an adoption may not have reached the file yet)
    const view = { ...(meta || {}), claudeSessionId: (session && session.claudeSessionId) || (meta && meta.claudeSessionId) || undefined,
      backendSessionId: (session && session.backendSessionId) || (meta && meta.backendSessionId) || undefined,
      forkRequested: !!((meta && meta.forkRequested) || (session && session._forkRequested)) };
    const forkPending = !!conversationId && (restoredForkPending(view) || BB.bindableIdOf({ ...view, browserKeyFor: conversationId }) !== conversationId);
    let priorKey = '';
    if (conversationId && e && typeof e.priorKeyFor === 'function') { try { priorKey = e.priorKeyFor(conversationId) || ''; } catch { priorKey = ''; } }
    return { id, meta, env: e, live, remote, conversationId, forkPending, priorKey, priorHolder: priorKey ? holderOf(session, priorKey) : null };
  }

  function refused(session, id, v) {
    const tag = `${id || '?'}\0${v.why}`;
    if (!saidRefusal.has(tag)) {
      saidRefusal.add(tag);
      if (saidRefusal.size > 4096) saidRefusal.delete(saidRefusal.values().next().value);
      try { log.warn?.(`[browser] ${id || 'session'}: has no browser key and none was minted (${v.why}) — ${v.error}`); } catch { /* never throws */ }
    }
    return v;
  }

  /**
   * THE late key. `session` = the live record; `sessionId` = its webui id (liveness is asked by identity). Resolves to
   * `{ok:true, key, minted:false}` when it already has one, `{ok:true, key, minted:true, origin:'new'|'conversation',
   * variant, conversationId}` when it got one now, else the named refusal (`B.lateKeyRefusal`).
   */
  const flights = new WeakMap();   // session → its flight (row B-f36a)
  async function ensureBrowserKey(session, { sessionId = null } = {}) {
    if (session && B.isBrowserKey(session._browserKey)) return { ok: true, key: session._browserKey, minted: false };
    if (!session) return B.lateKeyRefusal('session_gone');
    const out = flights.get(session);
    if (out) { const r = await out; return r && r.ok ? { ok: true, key: r.key, minted: false } : r; }
    const mine = lateKey(session, sessionId); flights.set(session, mine);
    try { return await mine; } finally { flights.delete(session); }
  }
  async function lateKey(session, sessionId) {
    let made = null, spare = '';   // made: what was composed, for which key; spare: the one key this flight minted
    for (let tries = 0; ; tries++) {
      const d = decide(session, sessionId, made); if (d.done) return d.done;
      if (tries === 3) return refused(session, d.f.id, B.lateKeyRefusal('unavailable'));   // the facts moved at every try: the next browser command asks again
      // `live`: a running conversation's command, before the starts that wait; and a disk that does not answer the mint's look is not asked for the
      // files behind it: one bound, inside the half minute its agent waits
      if (!d.v.reuse && !spare) { try { spare = await mintKey({ live: true }); } catch { return refused(session, d.f.id, DISK_UNANSWERED); } }
      const key = d.v.reuse || spare;
      // the spawn's env composition (owner ruling A: never a pinned directory — a pin is a default ATTACHMENT)
      let env = null, cwd = typeof session.cwd === 'string' ? session.cwd : null;
      try { env = await d.f.env.envFor({ browserKey: key, integrationOn: true, remote: false, cwd, pinnedDir: null, live: true }); }
      catch (err) { env = null; try { log.warn?.(`[browser] ${d.f.id}: the browser environment could not be composed — ${err && err.message}`); } catch { } }
      made = { key, env, cwd, fresh: !d.v.reuse, told: d.asked };
    }
  }
  /** the facts, as they stand in this turn: a refusal, or (with what was composed for the key they name) the key given, all of it → { done } | { v, f }: compose first */
  function decide(session, sessionId, made) {
    const done = (r) => ({ done: r });
    if (B.isBrowserKey(session._browserKey)) return done({ ok: true, key: session._browserKey, minted: false });   // given meanwhile by another road
    const f = factsFor(session, sessionId);
    const e = f.env;
    const v = B.lateKeyVerdict({ live: f.live, remote: f.remote, integrationOn: integrationOn(), isolationOn: isolationOn(e), envAvailable: !!(e && typeof e.envFor === 'function'),
      conversationId: f.conversationId, forkPending: f.forkPending, priorKey: f.priorKey, priorHolder: f.priorHolder });
    if (!v.ok) return done(refused(session, f.id, v));
    // r3961 / r4094 (hold 3 (b), THE LATE DOOR): no NEW browser is minted before the kept folders' reconcile has ended or its flight's bound
    // is over — asked AFTER the session's own refusals and only when this door would MINT (no key of its own found): while the flight runs
    // inside its bound the first browser command is refused by name, «ask again in a moment» (the re-ask is the same wait: the session is
    // the holder); past it the door goes on, and a key it MINTS is told by name (the kept store's start word)
    const ks0 = (() => { const kk = kp(); try { return kk && typeof kk.keptStore === 'function' ? kk.keptStore() : null; } catch { return null; } })();
    // row B-f36a: each of the two is ASKED ONCE A FLIGHT, and its answer carried over the wait for the files: it remembers whom it sent away until it
    // answers, so a second ask of the same flight would be sent away again, and the conversation with it, at every command
    const told = !v.reuse && made && made.told && made.told.of === v.conversationId ? made.told : null;
    let order = told ? told.order : !v.reuse && ks0 && typeof ks0.startOrder === 'function' ? ks0.startOrder(session) : { done: true };
    if (order && order.done === false && order.waiting) return done(refused(session, f.id, KEPT_RECONCILING));
    // 主开发 r15710: …and the same for the conversations' RECORDS (the second place that names a conversation's key): while a record not read yet
    // may be this conversation's, «none found» is «not known» — refused while a look is out in its bound, past it handed NOT KEPT as above.
    // r15944 / r15980: once one was refused at a second look too, the key is KEPT as it always was, and told (record_unread)
    const recs = told ? told.recs : (!v.reuse && (e.wentAlong?.(v.conversationId) || (typeof e.recordOrder === 'function' && e.recordOrder(v.conversationId, { late: true })))) || { done: true };
    if (recs.done === false && recs.waiting) return done(refused(session, f.id, RECORDS_READING));
    const asked = v.reuse ? null : { of: v.conversationId, order, recs };
    if (recs.done === false && !(order && order.done === false)) order = recs;
    const k = kp();
    // the B-f276 remainder (bl-jobs): a HELD profile registry mints NO key — its pin ladder would read the conversation's pick as
    // «no longer exists» and write the key without it (the person's logins lost to a temporary browser): refused by name, asked again
    if (k && typeof k.held === 'function' && k.held()) return done(refused(session, f.id, { ok: false, code: 'store_unread', why: 'store_unread', error: k.heldWords() }));
    // row B-f36a: the files first, awaited; what was composed counts only for the key these facts name, and for the folder it was read from
    if (!made || (v.reuse ? made.key !== v.reuse : !made.fresh) || made.cwd !== (typeof session.cwd === 'string' ? session.cwd : null)) return { v, f, asked };
    const env = made.env;
    if (env && env.unanswered) return done(refused(session, f.id, DISK_UNANSWERED));
    if (!env || !env.variant) return done(refused(session, f.id, B.lateKeyRefusal(isolationOn(e) ? 'unavailable' : 'isolation_off')));
    // the spawn's own ladder: a conversation's key is kept (the resume rung), else minted
    const bk = B.browserKeyFor({ prior: v.reuse, resume: true, fork: false, mint: () => made.key });
    // the spawn's pin ladder, read BEHIND the wait: the conversation's own pin (a kept key) > the Task Group default > the instance default
    let pin = { profileId: '', dir: null, origin: 'harness' };
    // row B-34bd: by its name too — whoever was taken out of the group it was started in gets no default of that group (its own id, or the live
    // session's while it has none: a fork that has none yet carries its source's)
    const ownId = f.forkPending ? null : f.conversationId, groupKey = ownId ? `${session.backend || 'claude'}:${ownId}` : `webui:${f.id}`;
    const groupFacts = { sessionKey: groupKey, cwd: session.cwd || null, hostId: session.host || null, initialGroupId: session._initialGroupId || null, initialGroupIds: session._initialGroupIds || null };
    // verify r2: A DEFAULT REACHES A CONVERSATION ONLY AT ITS START. The ladder above is read NOW; the spawn read it at
    // the start — and a default the user set to a narrowed profile in between walked in through this key (reproduced).
    // The spawn's own record of its pick (`browserPinAtStart`, a keyless spawn's WITNESS since r2) is what the late key
    // restores; without one, the default the user has now is a LANDING. Either is a PREFERENCE — whether the profile
    // admits this conversation is the list's answer at every command (`whoMayUse`); the group cap is the witness's, never
    // the group's live value (PURE lateDefaultPin)
    let witness = f.meta && f.meta.browserPinAtStart !== undefined ? f.meta.browserPinAtStart : null;
    // the B-f276 remainder, its read r2 (S5): a KEYLESS create the HELD profile registry could not judge left the facts its pin owes
    // as its witness — judged now (the registry reads: a held one is refused above) by the create's own verdict, as the start would
    // have judged it: the start's pick, a fork's parent row verbatim — never the default the person has by now
    if (witness && typeof witness === 'object' && witness.owed && k) witness = owedWitness(k, witness);
    let late = { profileId: '', origin: 'harness', at: null, by: null, source: 'none' };
    // row B-8656 (主开发 r18415): its browser went along with the conversation begun in its window: what a person had picked for it is its own still, under this new key
    let left = ''; if (!v.reuse) { try { left = (typeof e.leftRef === 'function' && e.leftRef(v.conversationId)) || ''; } catch { left = ''; } }
    try {
      if (k && typeof k.pinForCreate === 'function') {
        const taskGroupDefault = typeof k.taskGroupDefaultFor === 'function' ? k.taskGroupDefaultFor(groupFacts) : '';
        const ladder = k.pinForCreate({ explicit: '', priorKey: v.reuse, forkParentKey: left, taskGroupDefault, resume: !!v.reuse, fork: !!left });
        late = B.lateDefaultPin({ witness, ladder: ladder.refused ? { profileId: '', origin: 'harness' } : ladder });
        if (late.refused) { try { log.warn?.(`[browser] ${f.id}: ${late.refused} — starting ephemeral`); } catch { } }
        const p = late.profileId && typeof k.profile === 'function' ? k.profile(late.profileId) : null;
        if (late.profileId && !p) { try { log.warn?.(`[browser] ${f.id}: pinned profile ${late.profileId} no longer exists — starting ephemeral`); } catch { } late = { ...late, profileId: '', origin: 'harness', source: 'none' }; }
        else if (ladder.refused && !late.profileId) { try { log.warn?.(`[browser] ${f.id}: ${ladder.refused} — starting ephemeral`); } catch { } }
        pin = late.profileId ? { profileId: late.profileId, dir: p ? p.dir : null, origin: late.origin, label: p ? p.label : null } : { profileId: '', dir: null, origin: 'harness' };
      }
    } catch (err) { try { log.warn?.('[browser] pin ladder unavailable — ' + (err && err.message)); } catch { } pin = { profileId: '', dir: null, origin: 'harness' }; late = { profileId: '', origin: 'harness', at: null, by: null, source: 'none' }; }
    applyKey(session, { key: bk.key, env, pin });
    if (k) {
      // verify r2: a WITNESSED pick is restored as the spawn wrote it (`restorePin`: profile, origin, date, by — a fork's
      // parent row verbatim, no re-admission); a LANDING (no witness) is the current default, its origin kept (a default,
      // never a `chosen` pick — so `setPin` adds nothing to the list). Neither widens "Who can use it": the agent's bare
      // command names the profile and the LIST answers (a profile kept from this conversation refuses `not_owner`, by the
      // button). 2.369.196: no date is handed in — a pin authorizes nothing
      try {
        if (late.source === 'witness' && late.profileId) k.restorePin(bk.key, { profileId: late.profileId, origin: late.origin, at: late.at, by: late.by });
        else if (late.source === 'landing' && late.profileId) k.setPin(bk.key, late.profileId, { origin: late.origin, by: 'user' });
        else if (late.source === 'conversation' && left) k.copyPin(left, bk.key);
        if (left && typeof k.copyLeftCap === 'function') k.copyLeftCap(left, bk.key);
      } catch { /* the pin row stays the session's copy */ }
      // the group cap: the witness's value (null = none was in force at the start), never the group's live value
      try { if (typeof k.stampGroupCap === 'function') k.stampGroupCap(bk.key, groupFacts, { value: B.witnessCap(witness) }); session._browserCap = typeof k.capOf === 'function' ? k.capOf(bk.key) : null; } catch { session._browserCap = null; }
    }
    // THE binding: the record extended through the ONE choke point, `browserKeyFor` = this session's own conversation
    const patch = {
      browserKey: bk.key, browserKeyOwed: undefined, browserVariant: env.variant, browserKeyFor: v.conversationId,
      browserProfileId: session._browserProfileId || undefined, browserPinOrigin: session._browserPinOrigin || undefined,
      browserEnv: session._browserEnv || undefined, browserCap: Number.isInteger(session._browserCap) ? session._browserCap : undefined,
    };
    let persisted = false;
    // r4099: a key handed PAST the kept reconcile's bound is NOT KEPT — written into no session record (so nothing binds it: the conversation's
    // place stays empty for its own folder's note), told by name below (hold 5's words)
    const notKeptNow = !!(order && order.done === false), toldNow = !notKeptNow && recs.code ? recs : null;
    if (!notKeptNow && f.meta && f.meta.webuiSessionId && typeof persistMeta === 'function') {
      try { persistMeta(session, patch); persisted = true; } catch (err) { try { log.warn?.(`[browser] ${f.id}: the late browser key was not persisted — ${err && err.message}`); } catch { } }
    }
    let bound = '';
    try { bound = e.bindings && typeof e.bindings.lookup === 'function' ? e.bindings.lookup(v.conversationId) : ''; } catch { bound = ''; }
    const origin = bk.origin === 'conversation' ? 'conversation' : 'new';
    try {
      log.log?.(`[browser] ${f.id}: had no browser key (it started before per-session browsers, while they were off, or on a disk that did not answer) — ${origin === 'conversation' ? `gave it its conversation's key ${bk.key} back` : `minted ${bk.key}`} for conversation ${v.conversationId.slice(0, 8)} on its first browser use (rung ${env.variant}${late.profileId ? `; pin ${late.profileId} ${late.origin}, ${late.source === 'witness' ? 'the pick its spawn witnessed at the start' : late.source === 'conversation' ? 'its conversation\'s own' : 'the default the user has now — a landing'}` : late.source === 'witness' ? '; no default was in force at its start' : ''})`
        + (persisted ? (bound === bk.key ? '' : ` — the binding was NOT recorded (the store holds ${bound || 'nothing'} for it; the next resume decides from there)`) : notKeptNow ? ` — NOT KEPT (handed before ${order.what || 'the kept browsers\' notes'} were read to their end): written into no record, it takes no binding` : ' — no session record to persist it to: this process keeps it, a later resume mints its own'));
    } catch { /* never throws */ }
    try { global.__vsMetric?.('browser-key-late', 1); } catch { }
    if (notKeptNow) { try { require('./browser-kept-note.js').markNotKept(bk.key, order.code); } catch { /* the store's own mark below */ } }   // marked in the note module even with no live store (ws-create's rule)
    if (notKeptNow && ks0 && typeof ks0.noteStartCode === 'function') { try { ks0.noteStartCode(bk.key, order.code); log.warn?.(`[browser] ${f.id}: ${order.code} — ${order.what || 'the kept browsers\' notes'} were not read to their end within their bound when this conversation got its browser key; ${bk.key} is a new one, NOT KEPT (no binding, no note: its own kept browser, if it has one, stays its own)`); } catch { /* the store says its own */ } }   // r3961 / r4099 (hold 3 (b)): not kept, told by name
    if (toldNow) { try { log.warn?.(`[browser] ${f.id}: ${toldNow.code} — ${toldNow.what}: a browser this conversation had before, if it had one, was not found; ${bk.key} is a new one, kept as any other`); ks0?.noteStartCode?.(bk.key, toldNow.code); } catch { /* the store says its own */ } }   // r15944
    try { onLiveFactsChanged?.(); } catch { /* optional */ }
    return done({ ok: true, key: bk.key, minted: true, origin, variant: env.variant, conversationId: v.conversationId });
  }

  /** The browser FACT of a live session with no key YET, from in-memory facts only (active-sessions calls this per
   *  broadcast — no file is read): "no browser yet" where the first browser command would get one, else null (as
   *  before — a remote session, a switch off, a conversation not known yet). */
  function keylessFactOf(session) {
    if (!session || B.isBrowserKey(session._browserKey)) return null;
    if (session.hostId || session.host) return null;
    if (!integrationOn()) return null;
    const e = be();
    if (!e || !isolationOn(e)) return null;
    if (!(session.claudeSessionId || session.backendSessionId) || liveForkPending(session)) return null;   // (r15201: never the raw flag — a Codex fork keeps it for life)
    return BF.keylessFact();
  }

  return { ensureBrowserKey, keylessFactOf };
}

module.exports = { create, ASK_AGAIN, channelBehind, mintKey, applyKey, oweKey, keyOf, conversationIdOfSession, heldByAnother, besideOf, noteBeside, owedWitness };
