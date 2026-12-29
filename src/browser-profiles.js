'use strict';
/**
 * THE AGENT BROWSER'S IDENTITY AND ITS SPAWN ENVIRONMENT — PURE (imports only
 * the sibling PURE verb table, r3). docs/design-agent-browser-v2.zh.md §3.2 / §3.2.1 / §3.2.2 / §3.2.3,
 * phase P0 ("零干扰" — stop agents from closing each other's windows).
 *
 * WHAT P0 ACTUALLY IS. Today an agent runs the `agent-browser` CLI out of its
 * own shell and VibeSpace has never heard of it: `git grep agent-browser` over
 * the tracked tree answered with exactly one hit, and that hit was a COMMENT.
 * Every such call lands in the ONE shared profile named by this machine's
 * `~/.agent-browser/config.json`, in that profile's DEFAULT session — so two
 * agents take turns stealing each other's active tab, and `close --all` closes
 * everybody's browser. P0 is four environment variables set at spawn. There is
 * no new VibeSpace process and no new daemon.
 *
 * WHY FOUR AND NOT TWO. `--session` isolates the browser CONTEXT and
 * `--namespace` isolates the daemon SOCKET, and those two are the famous
 * five-line fix. They are not enough, and the two additions are not details:
 *
 *   · THE USER-DATA-DIR IS A DECISION, NEVER AN OMISSION (§3.2.2). The CLI's
 *     own documented precedence is config file < env < flags, so a `profile`
 *     key in `~/.agent-browser/config.json` applies to every call that does not
 *     override it. MEASURED on the installed 0.32.0 (2026-09-13, this box):
 *     with SESSION + NAMESPACE set and nothing else, the chromium child's
 *     resolved `--user-data-dir` is still `~/.agent-browser/default-profile` —
 *     the shared 6.8 GB cookie jar. That is variant B, and it is broken twice
 *     over: it is not ephemeral (which is the whole of D3), and N per-session
 *     daemons would each try to launch chromium against ONE user-data-dir,
 *     which chromium's process singleton does not allow. `variantLadder()`
 *     below is the (D) → (C) → (N) → none answer, D12 — with the design's (A)/(B)
 *     both measured to collide and named rejects (r3).
 *   · THE IDLE TIMEOUT IS SET EXPLICITLY (§3.2.3). P0 is the moment one shared
 *     chromium becomes one per browsing session. The installed build's default
 *     is `disabled by default` (its own --help), and even on ≥0.33.1 the 1-hour
 *     default EXEMPTS headed browsers — and this machine's config is
 *     `headed: true`, so the exemption is the normal case, not a corner. An
 *     inherited default here means nothing ever reclaims the browsers this
 *     feature creates.
 *
 * WHY THE KEY IS NOT THE WEBUI SESSION ID (§3.2.1). `src/ws-create.js` mints
 * `sess-<seq>-<ms>` inside the same `create` case that handles resume and fork,
 * so one CONVERSATION owns many webui keys over its life. Keying the browser on
 * the webui id leaks a browser per resume: a new namespace, a new daemon, a new
 * pinned tab. `browserKey` is minted ONCE (`bk-<8 hex>`), recorded in that
 * session's `session-meta`, and recovered on resume through the join this repo
 * already has (`reading-repair._sessionKeyMap`: conversation id → webui keys).
 * A FORK mints a NEW key — a fork is a new conversation and must not inherit
 * another conversation's cookies or pinned tab (D15) — while it COPIES the pin,
 * because the pin is a PREFERENCE and the key is an IDENTITY.
 *
 * PURE because every one of these is a decision, and the orchestrator half
 * (writing the generated config, making the scratch dir, journaling which rung
 * it landed on) is `src/server/browser-env.js`. The gate is
 * scripts/test-browser-profiles.mjs, and its environment leg asserts the
 * RESOLVED user-data-dir rather than the two env strings — asserting the
 * strings passes on variant B, the broken one.
 */

// takeover r3: the ONE config rule (the sibling PURE verb table the shipped CLI
// carries — a remote CLI composes a command's config by the same words)
const VERBS = require('./browser-verbs.js');
const DBA = require('./desktop-browser-app.js'); // lane e2a: the launch dialog's own url verdict (PURE, imports nothing)
const { MODES: REACH_MODES } = require('./window-reach.js'); // lane e2c: `--mode`'s closed set (PURE)
const { parsePin, defaultPinFor } = require('./desktop-pin.js'); // lane e2b: `--size WxH` — the pinned pixel size's parse + bounds (PURE, imports nothing)
// verify r5 F3 (lane peer-census): a profile LABEL is another conversation's words once an agent names one
// (`vibespace-browser new <label>` — every conversation of the owner's may use it, the user pins it to another), so the
// ONE label cleaner is THE belt (src/peer-text.js): bound, hidden characters folded, the frame rule after the cut
const PT = require('./peer-text.js');
const WR = require('./who-rows.js');   // 主开发 r7703 / r7813: THE ONE RESOLVER and THE ONE MAP of «who may use it» rows (PURE)
const GM = require('./grant-model.js'); // lane grants-unify: THE grant model — "Who can use it" is a row of the ONE grants store

// ── names ───────────────────────────────────────────────────────────────────
/** The agent-browser session/namespace name for a browser key. ONE spelling:
 *  both variables carry it, because §3.2.4's two names answer two different
 *  questions (context vs daemon socket) about the SAME browser. */
function sessionNameFor(browserKey) { return 'vs-' + String(browserKey || ''); }

/** `bk-<8 hex>`. The caller supplies the randomness so this file imports
 *  nothing; `mintBrowserKey(crypto.randomBytes(4).toString('hex'))`. */
function mintBrowserKey(hex8) {
  const h = String(hex8 || '').toLowerCase().replace(/[^0-9a-f]/g, '').slice(0, 8).padStart(8, '0');
  return 'bk-' + h;
}
const BROWSER_KEY_RE = /^bk-[0-9a-f]{8}$/;
function isBrowserKey(v) { return BROWSER_KEY_RE.test(String(v || '')); }
/**
 * THE FRESH-KEY RULE (identity verify r4, 2026-09-28). A browser key is 8 hex digits — 32 bits — and it is the ONE
 * identifier every authority in this subsystem hangs on: "Who can use it" rows, leases, pins, caps, the `told` memory,
 * child handles, the bindings, the trace, the env directory. It was the only id minted with NO uniqueness check (the
 * profile id, the grant token and the blocked-claim id each loop), so a mint that landed on a key the store still
 * named — a stopped conversation's (its binding pruned past MAX_BINDINGS, its list row kept for good) — made the new
 * conversation BE that one: its attachments, its alias, its pin (a logged-in kept profile as the new conversation's
 * default browser), its admission. `freshBrowserKey` mints until `named(key)` is false (the caller's rule over every
 * store that names a key — the keeper's registry, the env's bindings + directory + meta, the live sessions), at most
 * `tries` times: 2^32 keys against a store that names hundreds cannot exhaust that, so an exhausted loop means `named`
 * is broken — the last candidate is returned WITH `exhausted: true` (a create is never refused for it; the caller says
 * so by name). Pure: the randomness and the store rule are the caller's; `named` throwing is the caller's to catch.
 */
const FRESH_KEY_TRIES = 64;
function freshBrowserKey({ mint, named = () => false, tries = FRESH_KEY_TRIES } = {}) {
  if (typeof mint !== 'function') throw new Error('freshBrowserKey: a mint function is required');
  let key = '', retries = 0;
  for (let i = 0; i < Math.max(1, Math.floor(Number(tries) || 0)); i++) {
    key = String(mint());
    if (!named(key)) return { key, retries, exhausted: false };
    retries++;
  }
  return { key, retries, exhausted: true };
}

// ── §3.2.1 the continuity ladder ────────────────────────────────────────────
/**
 * Which browser key does THIS create get?  The shape is deliberately
 * `src/resume-continuity.js`'s: an answer plus the ORIGIN that produced it,
 * stated rather than inferred, so a log line and a properties row can never
 * disagree about why.
 *
 *   @param prior      the key recovered for this CONVERSATION, or ''/null
 *   @param resume     this create carries `data.resume && data.resumeId`
 *   @param fork       this create is a fork
 *   @param mint       () => a fresh key (the caller owns the randomness)
 *   @returns {{key, origin: 'conversation'|'fork'|'new'|'resume-unknown'}}
 *
 * `resume-unknown` is NOT 'new' wearing a different hat: a resume that could
 * not find its own previous key is the leak this ladder exists to prevent, and
 * the orchestrator logs it by that name so it is visible when it happens rather
 * than inferred later from a pile of orphaned profile directories.
 */
function browserKeyFor({ prior, resume, fork, mint }) {
  const have = isBrowserKey(prior) ? String(prior) : '';
  if (fork) return { key: mint(), origin: 'fork' };
  if (resume) return have ? { key: have, origin: 'conversation' } : { key: mint(), origin: 'resume-unknown' };
  return { key: mint(), origin: 'new' };
}

// ── B-f7ab: a LIVE session's browser key, minted on its FIRST USE ─────────────
/**
 * THE LATE KEY (B-f7ab, 2026-09-27). The key above is decided at SPAWN. A session that started before the feature (or
 * while `browser.isolateSessions` was off) has none, and every `vibespace-browser` verb answered a 409 nobody could act
 * on — the owner's 2026-09-17 chat read "it predates the feature — it cannot hold a profile", tried the old CLI name,
 * was refused by the shim and parked itself waiting for a human. The key needs NO respawn: the CLI builds its child env
 * from `/resolve`'s answer (the session's recorded pairs, the NAMED config, the keeper's socket root — browser-verbs
 * `childEnv`), so a key minted at the first browser command works for the process that is already running.
 *
 * This verdict says whether one may be minted NOW, over facts the ORCH (src/server/browser-key.js) gathers. The rules
 * are the binding store's (browser-bindings.js, D15 / r5–r7): a key belongs to the conversation it is decided for — so
 * the conversation must be KNOWN (its id announced), must be THIS session's own (never a fork still carrying the id it
 * was forked from: a key given then binds the PARENT), and must not already have a key another LIVE session holds (one
 * conversation, one browser). A conversation that already has a key and no live holder gets THAT key back (a resume's
 * rung), never a second one. Every refusal NAMES its reason and what a person does about it (`lateKeyRefusal`).
 *   @returns {{ok:true, conversationId, reuse}} | a refusal ({ok:false, code, why, error, remedy})
 */
const LATE_KEY_WHYS = Object.freeze(['session_gone', 'remote', 'integration_off', 'isolation_off', 'unavailable', 'conversation_unknown', 'fork_pending', 'held_elsewhere']);
function lateKeyVerdict({ live = true, remote = false, integrationOn = true, isolationOn = true, envAvailable = true, conversationId = '', forkPending = false, priorKey = '', priorHolder = null } = {}) {
  if (!live) return lateKeyRefusal('session_gone');
  if (remote) return lateKeyRefusal('remote');
  if (!integrationOn) return lateKeyRefusal('integration_off');
  if (!isolationOn) return lateKeyRefusal('isolation_off');
  if (!envAvailable) return lateKeyRefusal('unavailable');
  const sid = typeof conversationId === 'string' ? conversationId : '';
  if (!sid) return lateKeyRefusal('conversation_unknown');
  if (forkPending) return lateKeyRefusal('fork_pending');
  const prior = isBrowserKey(priorKey) ? String(priorKey) : '';
  if (prior && priorHolder) return lateKeyRefusal('held_elsewhere', { holderName: typeof priorHolder === 'string' ? priorHolder : '' });
  return { ok: true, conversationId: sid, reuse: prior };
}
/** THE words of a late-key refusal: `error` = what happened (the restart-remedied reasons in the one shape "restart this
 *  session (Terminate → Resume) to get a browser key: <reason>"), `remedy` = what a person does. Never a command line
 *  (the agent's Ask-user card carries these to the owner). `code` is `session-gone` for a session that is not running,
 *  else `no_browser_key` with the reason in `why`. */
function lateKeyRefusal(why, { holderName = '' } = {}) {
  const restart = (r) => `restart this session (Terminate → Resume) to get a browser key: ${r}`;
  const W = {
    session_gone: ['this session is not running any more — a browser key belongs to a running session', 'resume the conversation; its browser comes back with it'],
    remote: [restart('it runs on another machine, where its browser is decided when the session starts'), 'the resumed session keeps its conversation; its first browser command then starts its browser'],
    integration_off: ['VibeSpace agent integration is off on this instance, so no session gets a browser of its own', 'turn on Settings → Integration → “VibeSpace agent integration (master switch)”, then try again'],
    isolation_off: ['per-session browsers are off on this instance (Settings → Agent browser → “Give each session its own agent browser”), so this session has no browser of its own', 'turn that setting on and try again — the next browser command gets one, no restart needed'],
    unavailable: ['VibeSpace could not prepare a browser for this session on this server (the server journal says why)', 'tell the user — the server journal names the cause'],
    conversation_unknown: [restart('its conversation id is not known yet, and a browser key belongs to a conversation'), 'or send the session one message and try again'],
    fork_pending: [restart('it is a fork whose own conversation id has not been announced yet — a key given now would belong to the conversation it was forked from'), 'a message to the fork usually announces its id; if it does not, restart it'],
    held_elsewhere: [`this conversation's browser belongs to another running session${holderName ? ` ("${String(holderName).slice(0, 80)}")` : ''} — one conversation, one browser`, 'use that session, or stop it and try again here'],
  };
  const w = W[why] || W.unavailable;
  return { ok: false, code: why === 'session_gone' ? 'session-gone' : 'no_browser_key', why: W[why] ? why : 'unavailable', error: w[0], remedy: w[1] };
}

/**
 * WHICH DEFAULT PIN THE LATE KEY APPLIES (B-f7ab verify r2, 2026-09-27 — reproduced on the real keeper + routes: an
 * instance / Task Group default the user set AFTER a keyless session started reached that session on its agent's first
 * browser command; its spawn-keyed twin had landed on the default in force at ITS start and never saw the new one). A
 * default reaches a conversation ONLY AT ITS START — the cap's law (lane P finding 5) and the spawn's own: the ladder is
 * read once, when the session is created. The late key stands in for that read, and it has no history to read from. So:
 *   · a WITNESS — the spawn's own record of the pick its ladder made at the start (`browserPinAtStart`, written by
 *     ws-create for a keyless spawn since r2: {profileId, origin, at, by}; a fork's = its parent's pin verbatim, the
 *     copy the spawn would have made) — is applied AS THAT PICK: the profile, the origin, the witness's own date, the
 *     `by`. Full parity with the spawn for every session spawned since.
 *   · no witness (a session from before r2, or one whose ladder did not run): the default the user has NOW is applied
 *     as a LANDING (undated — the keeper stamps its clock).
 *   · the conversation's OWN pin (a kept key's row) is the record's, untouched — the resume rung, as at spawn.
 * THE PIN NO LONGER AUTHORIZES (2.369.196, the "Who can use it" list — spec-who-may-use §3.3): a pin, witnessed or
 * landed, is a PREFERENCE — which profile the conversation's bare command opens. Whether that profile admits the
 * conversation is `whoMayUse` at every command (`mayAttach`), so a pin's date is informational and verify r1's
 * `latePinAt` (a pin dated at the session's start so it could not outrank a later narrowing) is gone with the rule it
 * served. A witness WIDENS NOTHING: restoring it never edits any profile's `owner.who` (keeper `restorePin`; only the
 * user's own `chosen` pick adds a conversation to the list).
 * → {profileId, origin, at, by, source: 'witness'|'landing'|'conversation'|'none', refused?}
 */
const PIN_WITNESS_BYS = Object.freeze(['user', 'agent']);
/** A witness that NAMES a profile (the ladder picked one at the start). */
function isPinWitness(w) {
  return !!(w && typeof w === 'object' && isProfileId(w.profileId) && PIN_ORIGINS.includes(w.origin) && w.origin !== 'harness'
    && typeof w.at === 'number' && Number.isFinite(w.at) && w.at >= 0 && PIN_WITNESS_BYS.includes(w.by));
}
/** A witness that the ladder ran at the start and picked NOTHING (no default was in force) — no landing either. */
function isEmptyPinWitness(w) {
  return !!(w && typeof w === 'object' && !w.profileId && w.origin === 'harness' && typeof w.at === 'number' && Number.isFinite(w.at) && w.at >= 0);
}
/** The Task Group cap a witness carries (null = none was in force / not witnessed). */
function witnessCap(w) { if (w && typeof w === 'object' && w.cap === 'unread') return undefined; return w && typeof w === 'object' && Number.isInteger(w.cap) ? w.cap : null; }   // 'unread' (Task Groups held at the start): UNKNOWN — the late key reads it live (the follow-owed unit)
function lateDefaultPin({ witness = null, ladder = null } = {}) {
  const pick = ladder && typeof ladder === 'object' ? ladder : { profileId: '', origin: 'harness' };
  if (pick.origin === 'conversation' && pick.profileId) return { profileId: String(pick.profileId), origin: 'conversation', at: null, by: null, source: 'conversation' };
  if (isPinWitness(witness)) return { profileId: witness.profileId, origin: witness.origin, at: witness.at, by: witness.by, source: 'witness' };
  if (isEmptyPinWitness(witness)) return { profileId: '', origin: 'harness', at: null, by: null, source: 'witness' };
  if (witness !== null && witness !== undefined) return { profileId: '', origin: 'harness', at: null, by: null, source: 'none', refused: 'the start-time pin record is not a pin witness', refusedCode: 'not-a-witness' };
  if (pick.profileId && (pick.origin === 'task-group' || pick.origin === 'instance')) return { profileId: String(pick.profileId), origin: pick.origin, at: null, by: 'user', source: 'landing' };
  return { profileId: '', origin: 'harness', at: null, by: null, source: 'none' };
}

// ── §3.2.2 the user-data-dir ladder (D12) ───────────────────────────────────
/**
 * The variants a spawn can land on. Exported so the suite and the journal speak
 * one vocabulary, and so a reader can see which of the design's letters are
 * NAMED REJECTS rather than oversights.
 *
 * THE DESIGN'S (A) AND (B) ARE BOTH REJECTS, AND THAT IS MEASURED (r3). §3.2.2's
 * table gives (A) "SESSION only — no directory conflict, one daemon owns the
 * directory". On the installed 0.32.0 that row is false: with ONE namespace and
 * two `--session` names against a config that names a `profile`, the second
 * session's chromium dies on `SingletonLock: File exists` exactly as (B)'s does
 * (one arm per shape, same host config, 2026-09-14, this box). Every `--session`
 * launches its own chromium, so what decides the collision is not how many
 * daemons there are but whether TWO of them are pointed at ONE user-data-dir —
 * and any config that names a profile points every one of them at it.
 *
 * So the shape below the two directory rungs is not the design's (A). It is
 * (N): the three names with the machine's config left untouched — which is
 * SAFE precisely when that config names NO profile (measured: each daemon then
 * gets the CLI's own ephemeral `/tmp/agent-browser-chrome-<uuid>`) and a hard
 * launch failure when it does. Below (N) there is only `none`: emit nothing and
 * keep today's shared behaviour, because the harm P0 exists to stop (a stolen
 * tab, a crossed `close --all`) is smaller than a browser that cannot start.
 */
const VARIANTS = Object.freeze({
  D: 'D',       // + AGENT_BROWSER_CONFIG=<generated config with NO profile key> — truly ephemeral, carries the fence
  C: 'C',       // + AGENT_BROWSER_PROFILE=<per-session scratch dir> — ours, swept
  N: 'N',       // the three names alone, config untouched — ONLY when that config names no profile
  H: 'H',       // REMOTE: decided ON THE HOST at spawn between C and N by its own config (`remoteBrowserPrelude`)
  NONE: 'none', // nothing emitted — today's shared browser. The floor when the config names a profile and neither D nor C is available
});
/**
 * Does a session that landed on `variant` have its OWN browser (P0 r5)? The
 * tools intro tells an agent "`close --all` closes only yours" — a sentence
 * that is a lie on rung `none` (nothing emitted, today's shared browser) and
 * for a session with no recorded rung (the feature off, the resolver
 * unavailable, a session that predates it). One table, asked by the intro
 * and by the manual's own wording; a new rung is a row here, never a branch.
 */
const ISOLATED_VARIANTS = Object.freeze([VARIANTS.D, VARIANTS.C, VARIANTS.N, VARIANTS.H]);
function isolatedVariant(v) { return ISOLATED_VARIANTS.includes(String(v || '')); }
/** The design's letters this module refuses to ship, with the measurement. */
const REJECTED_VARIANTS = Object.freeze({
  A: 'SESSION only: `close --all` still reaches every session, and with a profile named the second session\'s chromium fails on SingletonLock exactly like B (measured 2026-09-14, 0.32.0)',
  B: 'SESSION + NAMESPACE with the config\'s profile in force: N daemons, one user-data-dir — the second browser fails to launch (measured: ProcessSingleton, `Failed to create <profile>/SingletonLock: File exists`)',
});

/**
 * (D) → (C) → (N) → none, each fallback carrying its reason. The caller passes
 * what it MANAGED to do, never what it hopes: `configPath` is non-empty only
 * when the generated config was written AND read back, `profileDir` only when
 * the scratch directory exists, and `namesProfile` is what the machine's
 * EFFECTIVE config (user file + project file, `layerProjectConfig`) says.
 *
 * The readback is load-bearing and it is measured: with `AGENT_BROWSER_CONFIG`
 * pointing at a missing file the installed CLI prints `⚠ config file not found`
 * and exits 1; pointing at invalid JSON it prints `⚠ invalid config file …` and
 * exits 1 (both measured 2026-09-13 on 0.32.0). That is a hard dependency in
 * the UNSAFE direction — a bug in our writer would break a tool that works
 * today — so the variable is only set once the file has been proven readable,
 * and the rungs below it exist for exactly that failure.
 *
 * Landing on (N) is a DEGRADED P0, not a broken one: session + namespace still
 * isolate the context and the daemon socket, so `close --all` is still scoped
 * and nobody steals anybody's tab, and with no profile named the CLI's own
 * ephemeral directory does the rest. Landing on `none` IS today: the journal
 * says so, with the profile that made the names unsafe.
 *
 * A FENCED CONFIG NEVER LANDS ON (C) (r4). Rung C exports `AGENT_BROWSER_PROFILE`,
 * and the CLI refuses `--allowed-domains` beside a profile at the ARGUMENT
 * check — so under a fenced effective config the C rung is a browser that
 * answers EVERY command `✗ --allowed-domains is not supported with --profile`
 * where the bare CLI works. MEASURED 2026-09-14 on 0.32.0 with one injected
 * variable (the generated config's writer throwing): `allowedDomains:
 * ['example.com']` ⇒ round 3 answered variant C ⇒ `open https://example.com/`
 * refused with that sentence, while the same HOME bare answered `✓ Example
 * Domain`. Round 3's ladder asked only "did the caller manage a scratch dir",
 * and the caller could — the fence lives in the CONFIG, not on the filesystem.
 * `fenced` is therefore an INPUT of the ladder, stated by this PURE half, and a
 * fenced descent skips C by rule. The step is still journalled as "C → N" with
 * the fence as its reason: "C was refused, and here is why" is the sentence a
 * reader needs, and it is a different sentence from "C was tried and failed".
 * Below it the N/`none` decision is unchanged — a fenced config cannot name a
 * profile (the CLI refuses that combination whole, measured), so a fenced
 * descent lands on N BY CONSTRUCTION: the three names keep the fence intact and
 * the CLI's own ephemeral directory does the rest.
 */
/** The sentence the ORCH half journals when it skips C; exported so the reason
 *  is ONE spelling wherever it is printed. `fence` is the effective config's
 *  `allowedDomains` (an array), or anything falsy for the default wording. */
function fencedRungReason(fence) {
  const list = Array.isArray(fence) && fence.length ? fence.join(', ') : 'allowedDomains';
  return `rung C refused: this session's effective config is fenced (allowedDomains: ${list}) and the CLI refuses `
    + `--allowed-domains beside a profile, so a per-session profile directory would make EVERY browser command `
    + `fail where the bare CLI works (measured 0.32.0); the names alone keep the fence and the CLI's own ephemeral directory`;
}
function variantLadder({ configPath, profileDir, reasons = [], namesProfile = false, fenced = false }) {
  const fallbacks = [];
  if (configPath) return { variant: VARIANTS.D, configPath, profileDir: null, fallbacks };
  // ONE RUNG AT A TIME: leaving D is always "D → C", even when C then fails
  // too. A fallback line describes the step that was taken, so a reader can
  // follow the descent; collapsing it to "D → N" hides that C was tried.
  fallbacks.push({ from: VARIANTS.D, to: VARIANTS.C, why: reasons[0] || 'generated config unavailable' });
  // A FENCED config never lands on C, whatever the caller managed to create:
  // the rung itself is the failure there (see above). `profileDir` is ignored
  // on purpose — a scratch dir that exists is not a scratch dir that is safe.
  if (fenced) fallbacks.push({ from: VARIANTS.C, to: VARIANTS.N, why: reasons[1] || fencedRungReason(null) });
  else if (profileDir) return { variant: VARIANTS.C, configPath: null, profileDir, fallbacks };
  else fallbacks.push({ from: VARIANTS.C, to: VARIANTS.N, why: reasons[1] || 'per-session profile directory unavailable' });
  if (!namesProfile) return { variant: VARIANTS.N, configPath: null, profileDir: null, fallbacks };
  fallbacks.push({
    from: VARIANTS.N, to: VARIANTS.NONE,
    why: 'this machine\'s browser config (~/.agent-browser/config.json) names a `profile`, and the names alone would point every session\'s chromium at that ONE user-data-dir — the second browser fails to launch (measured: SingletonLock). Sharing, as today, is the smaller harm than a browser that cannot start',
  });
  return { variant: VARIANTS.NONE, configPath: null, profileDir: null, fallbacks };
}

/** Does this EFFECTIVE config name a user-data-dir? A non-empty string is one
 *  whether it is a path or a Chrome profile NAME (`Default`) — both resolve to a
 *  directory every session would share. `null`/`''`/a number name nothing, and
 *  neither does a `profile` key nested inside another value (a `plugins[]`
 *  entry, say): only the TOP-LEVEL key is the CLI's. The remote fragment's awk
 *  (`TOP_LEVEL_PROFILE_AWK`) answers the SAME question on the host, and the gate
 *  drives both spellings over ONE table (r4 — round 3's `grep '"profile":'`
 *  counted `"profile": null` as naming one, so a host whose config carried that
 *  key beside a fence — a shape that works bare — was handed a profile the CLI
 *  refuses beside `--allowed-domains`, measured). */
function configNamesProfile(cfg) {
  const v = cfg && typeof cfg === 'object' ? cfg.profile : null;
  return typeof v === 'string' && v.trim().length > 0;
}

// ── the daemon socket path bound (r4) ──────────────────────────────────────
/**
 * A unix socket path is at most 103 bytes (`sun_path` less its NUL) and the CLI
 * checks it BEFORE anything launches: `✗ Session name 'vs-bk-…' is too long.
 * Socket path would be 104 bytes (max 103). Use a shorter session name or set
 * AGENT_BROWSER_SOCKET_DIR to a shorter path.` The socket lives at
 * `<root>/namespaces/<ns>/run/<session>.sock`, and the root is — MEASURED
 * 2026-09-14 on 0.32.0 through `session info --json`'s own `socketDir`, one
 * variable per arm — `AGENT_BROWSER_SOCKET_DIR` when set, else
 * `$XDG_RUNTIME_DIR/agent-browser` when THAT is set, else `$HOME/.agent-browser`.
 * With both names `vs-bk-<8 hex>` the tail past the root is 50 bytes, so under
 * `$HOME` the whole path is |HOME| + 65: a home of 38 characters fits (103) and
 * one of 39 does not (104 — `tab list` refused before anything launched, while
 * the bare CLI's `default` name still fits at 39). Round 3 recorded this as an
 * open boundary and left it to the manual; r4 sets the CLI's own remedy — ONLY
 * when the path the CLI would otherwise use is over the limit — at a SHORT
 * per-uid directory the ORCH half creates 0700 and VERIFIES it owns (a fixed
 * name in a shared /tmp can be pre-created by anyone, the wire probe's r6
 * lesson; a hijacked directory means NO variable and a journal line, never a
 * socket in somebody else's directory). The design's name shape (§3.2,
 * `vs-<browserKey>`) is untouched: shortening the NAME is the owner's call, the
 * socket root is the CLI's own knob for exactly this.
 *
 * `SOCKET_DIR_BASE` is the LITERAL `/tmp`, not `os.tmpdir()`: the whole point is
 * a short root, and `TMPDIR` may be the long path being escaped (this is the
 * same reasoning as the heavy gate's machine lock). The remote fragment applies
 * the identical rule on the host, in shell, from the host's own `$HOME`.
 */
const SOCKET_PATH_MAX = 103;
const SOCKET_DIR_BASE = '/tmp';
/** lane browser-tmpdir-socket-length (owner 2026-10-12: EVERY new agent browser died at launch): Chrome puts its
 *  process-singleton socket at `$TMPDIR/org.chromium.Chromium.XXXXXX/SingletonSocket` and aborts FATAL "Socket path too
 *  long" when that path is >= sizeof(sun_path) = 108 — the daemon's TMPDIR = `<dataDir>/browser-env/tmp` (B-afeb: off
 *  the RAM-backed /tmp) ONLY while it fits (≤ 62 bytes), else a SHORT disk-backed per-uid root under `/var/tmp`, else
 *  (a RAM `/var/tmp`) the same shape under `fallback` with the why said. `{dir, short, why}`; dir null = none fits
 *  (the CLI keeps its own TMPDIR). Judged against the OS by test-browser-tmpdir's bind control, not by this constant. */
const SUN_PATH_LIMIT = 108;
const CHROME_SINGLETON_TAIL = '/org.chromium.Chromium.XXXXXX/SingletonSocket';
const BROWSER_TMP_SHORT_BASE = '/var/tmp';
function browserTmpDir({ dataDir, uid = null, limit = SUN_PATH_LIMIT, shortBase = BROWSER_TMP_SHORT_BASE, shortFsType = null, fallback = '/tmp' } = {}) {
  const tail = utf8Bytes(CHROME_SINGLETON_TAIL);
  const fits = (d) => utf8Bytes(d) + tail < limit;
  const trim = (d) => String(d).replace(/\/+$/, '');
  const data = typeof dataDir === 'string' && dataDir.startsWith('/') ? `${trim(dataDir)}/browser-env/tmp` : null;
  if (data && fits(data)) return { dir: data, short: false, why: null };
  const said = data ? `the data path ${data} is ${utf8Bytes(data)} bytes; Chrome's socket needs ≤ ${limit - 1 - tail}` : 'no data path';
  const ram = /^(tmpfs|ramfs)$/i.test(String(shortFsType || ''));
  const base = ram ? fallback : shortBase;
  const dir = typeof base === 'string' && base.startsWith('/') ? `${trim(base) || ''}/vibespace-${uid == null ? 'u' : uid}/browser-tmp` : null;
  if (!dir || !fits(dir)) return { dir: null, short: true, why: `${said}, and no short root fits — the CLI keeps its own TMPDIR` };
  return { dir, short: true, why: ram ? `${said}; ${shortBase} is ${shortFsType} (RAM), so the fallback root` : said };
}
/** A Chrome FATAL at launch named by its cause (the CLI's answer carries Chrome's stderr): `{reason, error}` | null.
 *  Never a profile lock — lockRefusalAfterLaunch says those first. */
const LAUNCH_FATALS = [
  { reason: 'socket_path_too_long', re: /Socket path too long/i, fix: "the browser's temp path is too long for Chrome's singleton socket (a Unix socket path must stay under 108 bytes) — the daemon's TMPDIR needs a shorter root" },
  { reason: 'tmp_dir_unwritable', re: /cannot create default profile directory/i, fix: "Chrome could not create its profile under the daemon's TMPDIR — that directory is missing or not writable" },
];
/** lane engine-args-string: the driver REFUSED the launch config VibeSpace wrote («invalid config file <f>: invalid type:
 *  sequence, expected a string at line 2 column 10») — said in VibeSpace's words: WHICH setting (the key on that line, read
 *  through the handed-in `lineOf(file, n)`) and WHY. → `{reason:'config_refused', error}` | null. */
function configRefusalOf(text, { lineOf = null } = {}) {
  const m = /invalid config file (\/\S+?): (.+?) at line (\d+) column \d+/.exec(String(text || ''));
  if (!m) return null;
  let key = null; try { key = (/^\s*"([\w-]{1,64})"\s*:/.exec(String((lineOf && lineOf(m[1], Number(m[3]))) || '')) || [])[1] || null; } catch { key = null; }
  const t = /^invalid type: (\w+)[^,]*, expected (.+)$/.exec(m[2]);
  const why = t ? `it holds ${({ sequence: 'a list', map: 'an object', string: 'a string', boolean: 'true / false', integer: 'a number', null: 'nothing' })[t[1]] || t[1]} where the driver expects ${t[2]}` : m[2];
  return { reason: 'config_refused', error: `the browser did not start: the browser driver refused the launch settings VibeSpace wrote for it — ${key ? `the setting "${key}"` : `line ${m[3]}`} of ${m[1].split('/').pop()}: ${why} (a VibeSpace fault, not the page's)` };
}
/** A START WHOSE TIME RAN OUT (主开发 r15311 (2)), in words that hold on every road that ends so; read at the pinned 0.38.2. THE DRIVER'S CLOCK: a command's
 *  error that holds «timeout» is rewritten as a WHOLE into one sentence about a page (cli/src/native/browser.rs `to_ai_friendly_error`), and Chrome's own lines are
 *  gone with it: Chrome answered and its first blank page did not load, or Chrome ended at once and one of its last lines held that word. OURS: a Chrome that gives
 *  no sign at all is waited for longer than START_BOUND_MS (cli/src/native/cdp/chrome.rs `launch_chrome`: 30 s, then its own lines are read with no bound while none
 *  comes, and it is started again, three times in all), so the runtime ends its own call first (src/browser-facts.js `launch`): `cut` (driverFailText) = it ended so
 *  and the driver had said no word of the start. Said of a START alone: after a verb the driver's sentence is
 *  about a page. → the words, or null. src/browser-fact.js startUnreadyWords says them in the page's language, by these very words.
 *  `startSentence` = the whole sentence: after our own bound «in time», for the driver goes on when nobody listens and its browser can still come up (主开发 r15332). */
const START_BOUND_MS = 60000;
const START_TIMED_OUT = 'its driver says only that something timed out, and kept no more of the cause';
const START_NO_ANSWER = 'its driver gave no answer within 60 seconds of the start, and VibeSpace waits no longer';
function startUnreadyOf({ all = '', cut = false } = {}) { return /Operation timed out\. The page may still be loading or the element may not exist/.test(String(all || '')) ? START_TIMED_OUT : cut ? START_NO_ANSWER : null; }
function startSentence(said) { return `the browser did not start${said === START_NO_ANSWER ? ' in time' : ''}: ${said}`; }
function launchFatalOf(text, { lineOf = null, cut = false } = {}) {
  const s = String(text || '');
  { const cr = configRefusalOf(s, { lineOf }); if (cr) return cr; }
  for (const f of LAUNCH_FATALS) {
    const m = f.re.exec(s);
    if (m) { const line = (s.slice(0, m.index).split('\n').pop() + s.slice(m.index).split('\n')[0]).trim().slice(0, 240); return { reason: f.reason, error: `the browser did not start (${f.reason}): ${f.fix} — Chrome said: ${line}` }; }
  }
  const u = startUnreadyOf({ all: s, cut });   // last: a cause Chrome named is said first
  return u ? { reason: 'start_unready', error: startSentence(u) } : null;
}
/** 主开发 r9227: WHAT A FAILED DRIVER CALL SAID, the driver's own words FIRST. The runtime (src/browser-facts.js
 *  createBrowserRuntime) runs every call in the driver's JSON mode, so the driver answers on STDOUT: its parsed reply's `error`,
 *  else its last stdout line when that is no JSON; then stderr; then the runtime's own message («Command failed: <the driver> …»,
 *  never empty on a failure — read FIRST before, so the driver's own sentence never was). → `{ text, all, cut }`: `text` the shown form
 *  (control characters out, bounded); `all` every source in that order, lines kept, for launchFatalOf; `cut` = the call ran out its bound with no word of the driver. Text of a program, kept in a
 *  record's lastError: the OWNER's row AND an agent's status read it (the two agent views copy that field), as in the release; the
 *  THROWN reply keeps today's words (主开发 r9767). So the sign-in part of ANY address in it is masked before it is kept (a proxy
 *  address with a name and a secret before its host → «scheme://***@host»): no agent is answered a stored value. */
// 主开发 r9966 (iii): masked up to the LAST at-sign before the host — an unencoded at-sign inside a secret (u:p@ss@host) leaves nothing of it
const SIGNIN_IN_URL_RE = /\b([a-z][a-z0-9+.-]*:\/\/)[^\s/?#]*@/gi, SIGNIN_BARE_RE = /(^|[\s=("'])[^\s/?#@:=("']+:[^\s/?#]*@(?=[a-z0-9])/gi;
function maskSignIns(s) { return String(s || '').replace(SIGNIN_IN_URL_RE, '$1***@').replace(SIGNIN_BARE_RE, '$1***@'); }
function driverFailText(r, { max = 300 } = {}) {
  const j = r && r.json && typeof r.json === 'object' ? r.json : null;
  const jerr = j ? (typeof j.error === 'string' ? j.error : j.error && typeof j.error.message === 'string' ? j.error.message : '') : '';
  const out = String((r && r.stdout) || '').trim(), lastOut = out.split('\n').filter((x) => x.trim()).pop() || '';
  const own = jerr.trim() || (j ? '' : lastOut.trim());
  const err = String((r && r.stderr) || '').trim(), msg = String((r && r.error) || '').trim();
  const text = maskSignIns(own || err || msg || out).replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max);
  return { text, all: maskSignIns([own, err, msg, out].filter(Boolean).join('\n')), cut: !!(r && r.killed) && !own && !out && !err.replace(/^.*Daemon version mismatch detected, restarting\.\.\.$/gm, '').trim() /* the client's note on its own daemon says nothing of the start */ };
}
/** Bytes, not characters: the kernel's `sun_path` counts bytes. */
function utf8Bytes(s) {
  const str = String(s == null ? '' : s);
  if (typeof Buffer !== 'undefined' && Buffer.byteLength) return Buffer.byteLength(str, 'utf8');
  let n = 0;
  for (const ch of str) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  return n;
}
/** The part of the socket path past the root, for our name shape. 50 bytes for
 *  `vs-bk-<8 hex>` on both names; computed, not typed, so the shell rule and
 *  this one derive from the same names. */
function socketTailBytes(browserKey) {
  const name = sessionNameFor(browserKey);
  return utf8Bytes(`/namespaces/${name}/run/${name}.sock`);
}
/** Which root the CLI will use, given the environment the session gets — the
 *  measured precedence, one rung per variable. */
function socketRootFor({ home, xdgRuntimeDir, socketDir } = {}) {
  if (socketDir) return { root: String(socketDir), via: 'AGENT_BROWSER_SOCKET_DIR' };
  if (xdgRuntimeDir) return { root: `${String(xdgRuntimeDir)}/agent-browser`, via: 'XDG_RUNTIME_DIR' };
  return { root: `${String(home || '')}/.agent-browser`, via: 'HOME' };
}
/** 主开发 r9426 (B-ae3c): the tail past the root for ANY namespace and session — `/namespaces/<ns>/run/<session>.sock`. */
function socketTailFor({ ns, session } = {}) {
  const n = String(ns || ''), se = String(session || n);
  return utf8Bytes(`/namespaces/${n}/run/${se}.sock`);
}
/** B-ae3c: the LONGEST names the keeper runs under one root — a named profile's namespace (`vs-bp-<8 hex>`, its own session
 *  the same) and a lease's session in it (`vs-bk-<8 hex>`); an ephemeral's are a conversation's (`vs-bk-…`, its own pairs). All
 *  14 characters today: the keeper's root is judged ONCE by these, never per call. */
const KEEPER_SOCKET_NAMES = Object.freeze({ ns: sessionNameFor('bp-00000000'), session: sessionNameFor('bk-00000000') });
/** B-ae3c: what the PERSON reads when a named browser cannot start because no socket root fits — the bytes, the cause, the way
 *  out (主开发 r9426: line 6's words). `d` = socketDirDecision's answer, `why` = why the short folder could not be used. */
/** ROW B-456e U1 (主开发 r9826 / r9829): THE WORDS OF A BROWSER SET ASIDE — a record this VibeSpace did not start, or could not prove
 *  its own (src/hub-mark.js). The refusal of a start names no process and no other folder (an agent reads it too: the unknown form,
 *  with where the person decides); the person's row carries the rest (whose, and the End). */
const HELD_AGENT_WORDS = 'set aside: VibeSpace found this browser running but could not prove this VibeSpace started it — the person decides on it in the Browser panel';
// 主开发 r12474 (2): a PAIRED MACHINE's record set aside — nothing proves it runs (its machine is never asked), and its row offers only the record's Delete
const HELD_AGENT_WORDS_REMOTE = 'set aside: a browser on a paired machine that this VibeSpace could not prove it started — nothing here adopts, signals or closes it; the person decides on it in the Browser panel, where only its record can be deleted';
// row B-456e U2: one whose row offers the press «Use it here»
const HELD_AGENT_WORDS_TAKE = 'set aside: a browser on a paired machine that this VibeSpace could not prove it started — nothing here adopts, signals or closes it; the person decides on it in the Browser panel: «Use it here» takes its profile over; without that press only its record can be deleted';
/** row B-456e U2: a browser record or a profile's row for a bearer that is not the person: that another VibeSpace uses the profile, never on
 *  which computer. PURE. */
function withoutOtherComputer(r) { return r && r.elsewhere && r.elsewhere.name ? { ...r, elsewhere: { ...r.elsewhere, name: null } } : r; }
/** `act` (主开发 r11524 K3/K4/K6): what was refused — the start by default; 'removed', 'deleted', 'restarted' at the doors that refuse a
 *  held profile by the same code, so the words stay true for each (one closed set: anything else reads as the start) */
const HELD_ACTS = Object.freeze(['started', 'removed', 'deleted', 'restarted', 'taken over']);
function heldRefusalText(label, act = 'started', { remote = false, pending = false, take = false } = {}) {
  const who = label ? `"${String(label).slice(0, 80)}"` : 'This browser';
  const did = HELD_ACTS.includes(act) ? act : 'started';
  // 主开发 r12468 (A) / r12474 (2): a PAIRED MACHINE's record set aside has NO End here — the words name the act it has
  // r12565 A2: the question is named only where it is filed (the doubt); an unsettled place with no question says what is true for it
  // 主开发 r12694 W3 / W4: the doubt whose item could not be filed sends nobody to For you; away while its own place is still being read
  // says so; an id not written says so
  const held2 = 'Until then it is never adopted, signalled or closed from here. From here only its record can be deleted (Delete in the Browser panel).';
  if (remote && pending === 'unfiled') return `${who} was not ${did}: it runs on a paired machine, and this VibeSpace cannot tell yet whether it started it — that waits for your answer to whether this VibeSpace moved here or is a copy, and the question could not be put in For you yet; VibeSpace puts it there again by itself. ${held2}`;
  if (remote && pending === 'reading') return `${who} was not ${did}: it runs on a paired machine, and this VibeSpace cannot tell yet whether it started it — its own place is still being read; try again in a moment. ${held2}`;
  if (remote && pending === 'unwritten') return `${who} was not ${did}: it runs on a paired machine, and this VibeSpace cannot tell yet whether it started it — its own mark could not be written in its data folder; VibeSpace tries again only when VibeSpace itself starts again (restart VibeSpace to try now). ${held2}`;
  if (remote && pending === 'unsettled') return `${who} was not ${did}: it runs on a paired machine, and this VibeSpace cannot tell yet whether it started it — its own place could not be read; VibeSpace reads it again only when VibeSpace itself starts again (restart VibeSpace to read it now). Until then it is never adopted, signalled or closed from here. From here only its record can be deleted (Delete in the Browser panel).`;
  if (remote && pending) return `${who} was not ${did}: it runs on a paired machine, and this VibeSpace cannot tell yet whether it started it — that waits for your answer in For you (did this VibeSpace move here, or is it a copy?). Until then it is never adopted, signalled or closed from here. Answer in For you; or delete only its record from here (Delete in the Browser panel).`;
  if (remote) return `${who} was not ${did}: it runs on a paired machine, and this VibeSpace could not prove it started it (a copy of this data folder, or another VibeSpace of this user). It is never adopted, signalled or closed from here. ${take ? 'Stop it in the VibeSpace that started it, or the person takes its profile over with «Use it here» in the Browser panel; without that press, from here only its record can be deleted (Delete there).' : 'Stop it in the VibeSpace that started it; from here only its record can be deleted (Delete in the Browser panel).'}`;   // row B-456e U2: `take` = its row offers the press
  return `${who} was not ${did}: when this VibeSpace started, it found a browser of it running that this VibeSpace did not start, or could not prove its own (a copy of this data folder, another VibeSpace of this user, or a move not yet answered). It is never adopted, signalled or closed from here. The person decides on its row in the Browser panel: stop it in the VibeSpace that started it, or End it there when that VibeSpace no longer exists.`;
}
/** THE DOUBT's ONE item in For you (r9826 U1; its buttons: src/foryou-actions.js browser-hub-doubt). Its words, and their keys. */
const HUB_DOUBT_TEXT = 'Did VibeSpace move here from {old}, or is this a copy?';
const HUB_DOUBT_DETAIL = 'A data folder with the same mark is still at {old}. Until you answer, the browsers running when this VibeSpace started are set aside: nothing adopts, signals or closes them; new ones start on this computer only. «It moved here»: {old} is a move\'s leftover; this VibeSpace takes its browsers back. «It is a copy»: this VibeSpace takes its own mark; those browsers stay the other VibeSpace\'s.';
/** 主开发 r12694 W1: A PAIRED MACHINE's profile while this VibeSpace's id is not its own alone (the doubt, away, an id not written) —
 *  nothing is started or removed there. The words name the state only; no «it runs» (nothing proves it does) and no Delete clause.
 *  `state`: 'asked' (the doubt, its item standing in For you) | 'unfiled' (the doubt, its item not filed) | 'reading' (away, its own
 *  place still being read) | 'unwritten' (its mark not written) | anything else: away, its own place not read.
 *  `act` 'stopped' | 'used' (row B-456e U2): the machine keeps whose the profile is and refused an ask that named no VibeSpace. */
function unsettledPairedText(label, act = 'started', { state = 'unsettled' } = {}) {
  const who = label ? `"${String(label).slice(0, 80)}"` : 'This browser';
  // r12862 W2: a SWITCH refused says what the press asked and what stands: it still runs the browser it had (nothing was changed)
  const del = act === 'deleted', did = del ? 'deleted' : act === 'restarted' ? 'restarted' : act === 'switched' ? 'switched to another browser (nothing was changed)' : 'started';
  const open = act === 'stopped' || act === 'used' ? `${who} was not ${act}: its machine keeps which VibeSpace it belongs to, and this VibeSpace cannot say that it is the one`
    : `${who} was not ${did}: it is kept on a paired machine, and nothing is ${del ? 'removed' : 'started'} there`;
  if (state === 'asked') return `${open} until this VibeSpace knows whether it is a copy — that waits for your answer in For you (did this VibeSpace move here, or is it a copy?). Answer in For you.`;
  if (state === 'unfiled') return `${open} until this VibeSpace knows whether it is a copy — that waits for your answer, and the question could not be put in For you yet; VibeSpace puts it there again by itself.`;
  if (state === 'reading') return `${open} until this VibeSpace knows its own place — it is still being read; try again in a moment.`;
  // r12781 T1: «the next start» is VibeSpace's OWN — a person's next Start meets the same words; the act that helps is a restart of VibeSpace
  if (state === 'unwritten') return `${open} until this VibeSpace's own mark is written in its data folder — it could not be written; VibeSpace tries again only when VibeSpace itself starts again (restart VibeSpace to try now).`;
  return `${open} until this VibeSpace knows its own place — its own place could not be read; VibeSpace reads it again only when VibeSpace itself starts again (restart VibeSpace to read it now).`;
}
function hubDoubtItem({ oldPath = '', here = '' } = {}) {
  const old = String(oldPath || '?').slice(0, 200);
  const fill = (s) => s.replace(/\{old\}/g, old);
  return { text: fill(HUB_DOUBT_TEXT), detail: fill(HUB_DOUBT_DETAIL), i18n: { text: { key: HUB_DOUBT_TEXT, params: { old } }, detail: [{ key: HUB_DOUBT_DETAIL, params: { old } }] }, here: String(here || '') };
}
function socketRootRefusal(d, why) {
  const dd = d || {};
  return `the browser could not start: this machine's browser socket folder ${dd.root || '?'} would make a socket path of ${dd.bytes || '?'} bytes (the browser driver allows ${dd.max || SOCKET_PATH_MAX}), and the short folder ${dd.dir || '?'} could not be used: ${String(why || 'unknown').slice(0, 200)}. ${dd.fits === false ? 'Starting VibeSpace with a runtime folder (XDG_RUNTIME_DIR) or a shorter home path fixes it.' : dd.refusedKind === 'unanswered' ? `The temp folder ${String(dd.dir || '').replace(/\/[^/]*$/, '') || 'that holds it'} did not answer in time: the next start tries again, with no restart of VibeSpace. Starting VibeSpace with a runtime folder (XDG_RUNTIME_DIR) or a shorter home path avoids the short folder.` : dd.refusedKind === 'unwritable' ? `The temp folder ${String(dd.dir || '').replace(/\/[^/]*$/, '') || 'that holds it'} could not be written (its free space, or this user's permission to write in it): making it writable fixes it, and the next start tries again, with no restart of VibeSpace. Starting VibeSpace with a runtime folder (XDG_RUNTIME_DIR) or a shorter home path fixes it too.` : `Putting that folder right fixes it (nothing at ${dd.dir || 'that path'}, or a real folder of this user's own): the next start tries again, with no restart of VibeSpace. Starting VibeSpace with a runtime folder (XDG_RUNTIME_DIR) or a shorter home path fixes it too.`}`;   // 主开发 r9530 (1) / r9636 (2): the way out each cause has, without a restart
}
/** A shell-safe base for the short directory: our own literal, or a scratch
 *  base a suite hands in. Anything a shell could read as syntax falls back to
 *  the literal — the fragment interpolates it unquoted-by-construction. */
function socketDirBaseOf(base) {
  const b = String(base || SOCKET_DIR_BASE).replace(/\/+$/, '');
  return /^\/[A-Za-z0-9._/-]*$/.test(b) ? (b || '/') : SOCKET_DIR_BASE;
}
/**
 * Does THIS session need `AGENT_BROWSER_SOCKET_DIR`, and where would it point?
 *   @returns {{needed, root, via, bytes, max, dir, dirBytes, fits}}
 *   `needed`  = the CLI's own root would put the socket over the limit
 *   `dir`     = `<base>/vs-ab-<uid>`, the short per-uid directory
 *   `fits`    = that directory itself keeps the path under the limit (a base a
 *               suite hands in could be long; the ORCH refuses to emit a
 *               remedy that does not remedy)
 */
function socketDirDecision({ browserKey, names = null, home, xdgRuntimeDir, socketDir, uid, base } = {}) {
  const r = socketRootFor({ home, xdgRuntimeDir, socketDir });
  const tail = names ? socketTailFor(names) : socketTailBytes(browserKey);   // 主开发 r9426 (B-ae3c): judged by the NAMES a caller runs
  const bytes = utf8Bytes(r.root) + tail;
  const dir = `${socketDirBaseOf(base)}/vs-ab-${Number.isInteger(uid) && uid >= 0 ? uid : 'u'}`;
  const dirBytes = utf8Bytes(dir) + tail;
  return { needed: bytes > SOCKET_PATH_MAX, root: r.root, via: r.via, bytes, max: SOCKET_PATH_MAX, dir, dirBytes, fits: dirBytes <= SOCKET_PATH_MAX };
}

// ── the CLI's own two-file precedence (r3) ─────────────────────────────────
/**
 * `agent-browser` reads TWO files before the environment — `~/.agent-browser/
 * config.json` (user level) and `./agent-browser.json` in the directory a
 * command runs from (project level, HIGHER priority) — and `AGENT_BROWSER_CONFIG`
 * replaces BOTH. Round 2 carried only the first across, so a project-level
 * browsing fence (or its action policy, confirmation list, init scripts…) was
 * still deleted from every local session, and with `dropped: []` there was
 * nothing in the journal about it. Finding ① unfixed for the second file.
 *
 * THE MERGE RULE IS THE CLI'S, MEASURED (2026-09-14, 0.32.0, one variable per
 * arm): a key present in both files takes the PROJECT value — `args` from the
 * project file reached the chromium cmdline and the user file's did not — a
 * key present in one file survives (`userAgent` set only at user level still
 * answered), and `extensions` is the ONE key that is CONCATENATED, user first
 * (`--load-extension=<user>,<project>`; the CLI's own `--help` says "Extensions
 * from user and project configs are merged (not replaced)"). The CLI does NOT
 * walk up: from a subdirectory of the project the fence was absent, so the
 * project file is EXACTLY the one in the directory the command runs from.
 *
 * WHAT THAT MEANS FOR A GENERATED CONFIG, stated rather than hidden: the layer
 * is taken at SPAWN from the session's own directory. Today the file applies
 * per INVOCATION — an agent that cd's into another directory with its own
 * `agent-browser.json` would get that one instead — and under the generated
 * config it does not; the session's directory is the one that applies for the
 * whole session. The journal names the file it layered.
 */
const USER_CONFIG_REL = '.agent-browser/config.json';
const PROJECT_CONFIG_NAME = 'agent-browser.json';
function layerProjectConfig(userConfig = {}, projectConfig = null) {
  const u = userConfig && typeof userConfig === 'object' ? userConfig : {};
  const p = projectConfig && typeof projectConfig === 'object' ? projectConfig : null;
  if (!p) return { ...u };
  const out = { ...u, ...p };
  const ext = (v) => (Array.isArray(v) ? v : (v === undefined || v === null || v === '' ? [] : [v]));
  if ('extensions' in u || 'extensions' in p) out.extensions = [...ext(u.extensions), ...ext(p.extensions)];
  return out;
}

// ── §3.2.3 the bound ───────────────────────────────────────────────────────
/** 15 minutes for a browser nobody leased (§3.2.3's recommendation). P1's
 *  keeper raises it to 0 for the duration of a lease; P0 has no keeper, so this
 *  is the ONLY thing that ever reclaims a browser this feature created, which
 *  is why it is set explicitly instead of inherited. */
const DEFAULT_IDLE_TIMEOUT_MS = 15 * 60 * 1000;

function idleTimeoutMs(setting) {
  const n = Number(setting);
  // An explicit 0 is the CLI's own "never shut down" and a user may mean it;
  // anything unparseable is silence, and silence takes the bound.
  if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  return DEFAULT_IDLE_TIMEOUT_MS;
}
/** 主开发 r14990 / r14991 (E), the owner's answer and «configurable»: a NAMED profile's browser that conversations hold and that no agent
 *  has interacted with for `browser.unusedStopHours` stops by itself (its leases kept). Hours → ms: 0 = the rule is OFF; junk or a
 *  negative value is silence, and silence takes the default (24). PURE. */
const DEFAULT_UNUSED_STOP_HOURS = 24;
function unusedStopMs(setting) {
  const n = Number(setting);
  if (setting !== null && setting !== undefined && setting !== '' && Number.isFinite(n) && n >= 0) return Math.round(n * 3600 * 1000);
  return DEFAULT_UNUSED_STOP_HOURS * 3600 * 1000;
}

// ── the env itself ─────────────────────────────────────────────────────────
/**
 * THE ONE COMPOSITION. Returns `KEY=VALUE` strings, because that is what both
 * spawn paths consume: the local `r6Argv`'s `env` prefix and the remote
 * `buildRemoteExec` `parts` (which shell-quotes them). `hostId` never appears
 * here — it is a parameter of the CALLER's transport choice, never a branch in
 * the decision (the CS separation law).
 *
 * INTEGRATION OFF ⇒ ZERO PAIRS. A session with the integration switched off
 * carries nothing agent-visible, and this is part of that nothing: the negative
 * control in the suite asserts the empty array, not "some smaller set".
 */
function browserEnvFor({ browserKey, enabled = true, variant = VARIANTS.N,
  configPath = null, profileDir = null, idleMs = DEFAULT_IDLE_TIMEOUT_MS, socketDir = null } = {}) {
  if (!enabled || !isBrowserKey(browserKey)) return [];
  // `none` IS a decision — today's shared browser, because the names alone
  // would put every session on one user-data-dir (see variantLadder).
  if (variant === VARIANTS.NONE) return [];
  const name = sessionNameFor(browserKey);
  const pairs = [
    `AGENT_BROWSER_SESSION=${name}`,
    `AGENT_BROWSER_NAMESPACE=${name}`,
    `AGENT_BROWSER_IDLE_TIMEOUT_MS=${idleTimeoutMs(idleMs)}`,
  ];
  if (variant === VARIANTS.D && configPath) pairs.push(`AGENT_BROWSER_CONFIG=${configPath}`);
  else if (variant === VARIANTS.C && profileDir) pairs.push(`AGENT_BROWSER_PROFILE=${profileDir}`);
  // The FIFTH variable, only when the CLI's own socket root is over the 103-byte
  // limit for our names (r4; `socketDirDecision`). The ORCH half decides and
  // owns the directory; this composition only carries what it was handed.
  if (socketDir) pairs.push(`AGENT_BROWSER_SOCKET_DIR=${socketDir}`);
  return pairs;
}

// ── the REMOTE rung: decided on the host, by the host (r3) ─────────────────
/**
 * A remote session cannot take rung (D) or (C) from here: both name a LOCAL
 * object (a file we read back, a directory we sweep). Round 2 therefore sent
 * the three names alone and called it the floor. MEASURED (2026-09-14, 0.32.0):
 * on a host whose config names a `profile`, that is variant (B) — the second
 * concurrent session's chromium dies on `SingletonLock: File exists` where
 * today both launch — while on a host that names no profile the names alone
 * are already ephemeral per daemon. And the directory rung is not safe to send
 * unconditionally either: on a FENCED host (`allowedDomains`, which the CLI
 * forbids beside a profile) an `AGENT_BROWSER_PROFILE` makes every command
 * answer `--allowed-domains is not supported with --profile`.
 *
 * So the decision needs one fact — does THIS host's effective config name a
 * profile — and the fact lives on the host. This fragment asks it there, in
 * the shell that is already running as the ONE remote composition's prelude
 * (`buildRemoteExec`, after its `cd`, so `./agent-browser.json` is the
 * session's own directory, exactly the file the CLI would read):
 *
 *   · names a profile ⇒ export AGENT_BROWSER_PROFILE=$HOME/.vibespace/
 *     browser-profiles/<vs-key>, i.e. rung (C) on that host: a per-key
 *     directory the CLI creates lazily (measured — only when the agent browses)
 *     and that this same prelude SWEEPS on every later spawn once it is older
 *     than REMOTE_SCRATCH_STALE_DAYS and holds no live browser. Both files stay
 *     in force (env overrides only `profile`), so a fence is impossible here —
 *     the CLI already refuses profile+fence in the same config.
 *   · names none ⇒ nothing: rung (N), ephemeral per daemon there already.
 *
 * LIVENESS IS `-L`, NOT `-e`. Chromium's `SingletonLock` is a DANGLING SYMLINK
 * to `<host>-<pid>` while the browser runs (measured: `isSymbolicLink=true`,
 * `existsSync=false`) and is removed at exit; `[ -e ]` follows the link and
 * answers "absent" for a LIVE profile, which would sweep a running browser's
 * directory out from under it.
 *
 * "NAMES A PROFILE" IS THE SAME QUESTION `configNamesProfile` ANSWERS, spelled
 * in awk (r4). Round 3 asked `grep -qs '"profile"[[:space:]]*:'` over both
 * files, which is a LOOSER spelling: it counts `"profile": null` and `""` as
 * naming one (measured on 0.32.0 — a host config `{…, allowedDomains, profile:
 * null}` works bare and answered `✗ --allowed-domains is not supported with
 * --profile` under the exported variable), it counts a key nested inside
 * another value, and it cannot see a project file's `null` OVERRIDING the user
 * file's string. `TOP_LEVEL_PROFILE_AWK` walks the JSON with a depth counter
 * and answers `yes` (a non-empty top-level string), `no` (the key is present
 * but names nothing) or `absent`; the project file is asked FIRST and a `yes`
 * or `no` there is final — the CLI's own per-key precedence, the rule
 * `layerProjectConfig` spells on this side. Driven under every shell AND every
 * awk on the box (mawk, busybox) over ONE table with the PURE predicate.
 *
 * THE SOCKET ROOT RULE RIDES HERE TOO (r4, `socketDirDecision` in shell): the
 * host's own `$HOME` decides, `printf | wc -c` counts BYTES like the kernel,
 * a pre-set `AGENT_BROWSER_SOCKET_DIR` is left alone, `$XDG_RUNTIME_DIR` is
 * honoured as the CLI's own second rung, and the short directory is exported
 * only when it exists, is not a symlink and `-O` says this user owns it.
 *
 * POSIX AND QUOTED: this text runs under `sh -lc` on the ssh terminal path and
 * under `sh -c` on the keeper path (B-3972 (ii-c): both lines are the one
 * builder's, read by sh; before it the keeper path's line was read by the
 * remote user's LOGIN SHELL — zsh on this box, the B-3185 lesson, where an
 * unquoted pattern was a zsh glob group — so the text stays glob-free). No glob
 * is expanded here: the candidate directories come from `find -name`, single-
 * quoted, and the awk program is one single-quoted word with no quote of its
 * own. Every line ends in `; ` like the preludes beside it, and the last
 * statement is an `if` so the fragment leaves `$?` at 0 whether or not the dir
 * existed.
 */
const REMOTE_SCRATCH_DIR_SH = '$HOME/.vibespace/browser-profiles';
const REMOTE_SCRATCH_STALE_DAYS = 7;
/** One line of POSIX awk: does the TOP-LEVEL `profile` key of this JSON file
 *  name a non-empty string? Prints `yes` / `no` / `absent`. Character-by-
 *  character on purpose (no regex over the whole file): a string can hold
 *  braces and escaped quotes, and only depth 1 is the CLI's. No single quote
 *  anywhere in it — the fragment wraps it in single quotes. */
const TOP_LEVEL_PROFILE_AWK = String.raw`{ s = s $0 "\n" }; END { n = length(s); d = 0; q = 0; e = 0; w = "key"; k = ""; t = ""; i = 1; while (i <= n) { c = substr(s, i, 1); if (q) { if (e) { t = t c; e = 0 } else if (c == "\\") { e = 1 } else if (c == "\"") { q = 0; if (d == 1 && w == "key") { k = t; w = "colon" } else if (d == 1 && w == "value") { if (k == "profile") { if (length(t) > 0) print "yes"; else print "no"; exit }; w = "sep" } } else t = t c } else if (c == "\"") { q = 1; t = "" } else if (c == "{" || c == "[") { if (d == 1 && w == "value") { if (k == "profile") { print "no"; exit }; w = "sep" }; d++ } else if (c == "}" || c == "]") { d-- } else if (d == 1) { if (c == ":" && w == "colon") w = "value"; else if (c == ",") w = "key"; else if (w == "value" && c != " " && c != "\t" && c != "\n" && c != "\r") { if (k == "profile") { print "no"; exit }; w = "sep" } }; i++ }; print "absent" }`;
function remoteBrowserPrelude({ browserKey, staleDays = REMOTE_SCRATCH_STALE_DAYS, socketDirBase = SOCKET_DIR_BASE } = {}) {
  if (!isBrowserKey(browserKey)) return '';
  const name = sessionNameFor(browserKey);   // bk-<8 hex> ⇒ no character a shell could read as syntax
  const days = Math.max(1, Math.floor(Number(staleDays) || REMOTE_SCRATCH_STALE_DAYS));
  const base = socketDirBaseOf(socketDirBase);
  const tail = socketTailBytes(browserKey);
  return `vs_ab_d="${REMOTE_SCRATCH_DIR_SH}"; `
    // which file names a profile: project first, its verdict final; else the user file
    + `vs_ab_p() { [ -r "$1" ] && awk '${TOP_LEVEL_PROFILE_AWK}' "$1" 2>/dev/null; }; `
    + `vs_ab_v=$(vs_ab_p ./${PROJECT_CONFIG_NAME}); case "$vs_ab_v" in yes|no) ;; *) vs_ab_v=$(vs_ab_p "$HOME/${USER_CONFIG_REL}");; esac; `
    + `if [ "$vs_ab_v" = yes ]; then export AGENT_BROWSER_PROFILE="$vs_ab_d/${name}"; fi; `
    // the socket root: the CLI's precedence, bytes like the kernel, an owned 0700 dir or nothing
    + `if [ -z "\${AGENT_BROWSER_SOCKET_DIR:-}" ]; then if [ -n "\${XDG_RUNTIME_DIR:-}" ]; then vs_ab_r="$XDG_RUNTIME_DIR/agent-browser"; else vs_ab_r="$HOME/.agent-browser"; fi; `
    + `vs_ab_n=$(printf %s "$vs_ab_r" | wc -c); if [ $(( $vs_ab_n + ${tail} )) -gt ${SOCKET_PATH_MAX} ]; then vs_ab_s="${base}/vs-ab-$(id -u)"; `
    + `mkdir -p -m 700 "$vs_ab_s" 2>/dev/null; if [ -d "$vs_ab_s" ] && [ ! -L "$vs_ab_s" ] && [ -O "$vs_ab_s" ]; then chmod 700 "$vs_ab_s" 2>/dev/null; export AGENT_BROWSER_SOCKET_DIR="$vs_ab_s"; fi; fi; fi; `
    + `if [ -d "$vs_ab_d" ]; then find "$vs_ab_d" -mindepth 1 -maxdepth 1 -type d -name 'vs-bk-*' -mtime +${days} -exec sh -c '[ -L "$1/SingletonLock" ] || [ -e "$1/SingletonLock" ] || rm -rf "$1"' _ {} \\; 2>/dev/null; fi; `;
}

// ── §3.2.5 the pin, and the indirection that makes it live ─────────────────
/**
 * A pinned session points at a PERSISTENT user-data-dir instead of an
 * ephemeral one. The spawn environment of a running shell is immutable, so a
 * mid-task pin can never change a variable — it changes what the variable
 * POINTS AT. This function is the whole of that: given the pin, what should the
 * indirection file/symlink resolve to on the NEXT launch.
 *
 * WHEN IT TAKES EFFECT IS MEASURED, NOT INHERITED (r4). Rounds 1–3 stated the
 * account pool's sentence — "re-pointing does NOT reach a browser that is
 * already running; it takes effect on the NEXT browser launch" — and on 0.32.0
 * that is FALSE in the direction that costs the agent its page: the pin leaves
 * the running chromium untouched (same pid, same ephemeral dir) until the
 * NEXT COMMAND, and that command makes the CLI RELAUNCH chromium onto the
 * pinned directory, discarding the live page — measured 2026-09-14 through the
 * shipped resolver: `open <probe>` ⇒ chromium 1611523 on the ephemeral dir;
 * `repointPin` ⇒ unchanged; `get url` ⇒ `about:blank`, chromium 1611712 on the
 * pinned dir, `get title` empty; the no-pin control keeps the page and the pid.
 * So the honest sentence is `PIN_APPLIES_FROM`: "on the next command, which
 * relaunches the browser — pages open in the running one are lost". Whether a
 * session has a live browser right now is a FACT you can look up, and P1's
 * pin route owes it: `close` the session's browser first or refuse while one
 * is live, rather than let the next command silently throw the page away.
 *
 * `variant` is echoed back because the two variants indirect through different
 * objects — D through the generated config's `profile` key, C through a
 * symlink — and the caller must not have to re-derive which.
 */
const PIN_APPLIES_FROM = 'next command (the CLI relaunches the browser on the new directory; pages open in the running browser are lost)';
function pinResolution({ variant, pinnedDir, ephemeralDir, keptDir = null }) {
  const dir = pinnedDir ? String(pinnedDir) : null;
  return {
    variant,
    // variant D: rewrite the per-session config. `null` means "emit a config
    // with NO profile key" (the binary's own throw-away directory). lane
    // browser-resume (§3.9): with the conversation's browser KEPT, an unpin goes
    // BACK to the conversation's own kept directory (`keptDir`, named by its
    // browser key), never to "no profile" — its logins stay its own.
    configProfile: variant === VARIANTS.D ? (dir || (keptDir ? String(keptDir) : null)) : null,
    // variant C: re-point the symlink at either the pin or the scratch dir.
    linkTarget: variant === VARIANTS.C ? (dir || (ephemeralDir ? String(ephemeralDir) : null)) : null,
    pinned: !!dir,
  };
}

/**
 * The generated config's CONTENT. It REPLACES the user's config files rather
 * than merging with them (measured: with `AGENT_BROWSER_CONFIG` set to a file
 * holding only `args`, the resolved user-data-dir became an ephemeral
 * `/tmp/agent-browser-chrome-<uuid>` instead of the config file's
 * `default-profile`), so anything of the user's that must survive has to be
 * carried across explicitly. `args` is the load-bearing one on this desktop:
 * drop `--no-sandbox` / `--ozone-platform=wayland` and the browser does not
 * start at all.
 *
 * `profile` is present when pinned, or — lane browser-resume (§3.9, the owner's
 * ruling 1: "state survives the process") — when the conversation's own browser
 * is KEPT: `keptDir` = `data/browser-profiles/<browserKey>` (browser-env's
 * `scratchDirFor`), a directory named by the key, kept after the browser stops
 * until the conversation ends or the size bound (src/browser-kept.js). Its
 * ABSENCE is the ephemerality (the setting off, or a fenced config — the CLI
 * refuses a profile beside `allowedDomains`, so a fenced conversation keeps its
 * tabs only).
 *
 * IT IS A DENY, NOT AN ALLOW, AND THE DENY IS DERIVED (r2). Round 1 carried
 * across an enumerated list of seven keys, which SILENTLY DELETED the user's
 * own browsing fence and the whole confirmation/action-policy family from every
 * local session — measured end to end on 0.32.0: with the user's own config a
 * navigation is refused (`Domain '…' is not in the allowed domains list`) and
 * with the generated one it succeeds. The design names that exact anti-pattern
 * (§6.3: the registry must REFUSE a fence "而不是接受一个之后会被悄悄丢掉的
 * 标志") and §3.2.2 sells variant D on "能否带 --allowed-domains: 是", which is
 * a promise the ALLOW list cancelled. A hand-written preserve list is also the
 * tool this repo has already been beaten by six times on one store
 * (usage-cache's carry-forward), so the rule is inverted: carry EVERYTHING and
 * drop, by name, only the keys we exist to drop.
 *
 * THE DENY SET IS THE CLI'S OWN CLASSIFICATION, not ours. `--allowed-domains`
 * is refused beside exactly the flags that mean "this is not a fresh, isolated,
 * controllable context", which is the same property P0 sells; so the deny set
 * is "the keys that make the binary refuse to install a fence". MEASURED,
 * 2026-09-13, agent-browser 0.32.0, one arm per key (config = args + headed +
 * allowedDomains + the candidate; the refusal is an argument check, so nothing
 * launches and `autoConnect` never reaches a real browser):
 *
 *   profile      ✗ not supported with --profile … Chrome may restore existing pages
 *   restore      ✗ not supported with --restore … saved state can replay origins
 *   sessionName  ✗ not supported with --restore   ← the legacy restore key TURNS RESTORE ON
 *   state        ✗ not supported with --state/storageState … replays saved origins
 *   autoConnect  ✗ not supported with --auto-connect … containment cannot be installed
 *   cdp          ✗ not supported with --cdp … containment cannot be installed
 *   extensions / userAgent / downloadPath / engine / initScripts / actionPolicy  ✓ (fence installs)
 *   confirmActions                                                              ✓ (it WORKS: "Confirmation required:")
 *
 * `sessionName` is why this is measured rather than reasoned: "a key, not a
 * switch" was the obvious reading and the binary says otherwise. `session` and
 * `namespace` are deliberately NOT denied — the CLI's documented precedence is
 * config < env < flags and we always set both variables, so a config-file copy
 * cannot win; a smaller deny set is a better deny set.
 *
 * A USER CONFIG THAT THE CLI ALREADY REFUSES STAYS REFUSED. Carrying a
 * badly-typed value through reproduces the user's own situation rather than
 * silently repairing it — and it is not a new failure class: the seven keys the
 * ALLOW list carried had exactly the same property.
 */
const EPHEMERAL_DENY = Object.freeze({
  profile: 'a persistent user-data-dir — its absence IS the ephemerality (D3)',
  restore: 'auto-saves and replays this session\'s cookies + localStorage across launches',
  sessionName: 'the legacy restore key, and it turns restore ON (measured: the CLI answers with the --restore refusal)', // ui-words: an agent-browser flag's refusal reason, not a For-you head
  state: 'loads a saved auth state file, so the session starts from somebody else\'s logged-in origins',
  autoConnect: 'attaches to a Chrome that is ALREADY RUNNING — the interference P0 exists to stop',
  cdp: 'drives an existing browser instead of launching an isolated one',
});

/** The denied keys this user config actually carries — the ORCH half journals
 *  them, so the drop is a STATED decision rather than one made by omission.
 *  `generatedConfig` uses this same function, so the two cannot drift. */
function deniedKeys(userConfig = {}) {
  const src = (userConfig && typeof userConfig === 'object') ? userConfig : {};
  return Object.keys(EPHEMERAL_DENY).filter((k) => Object.prototype.hasOwnProperty.call(src, k));
}

/**
 * A FENCE AND A PIN ARE MUTUALLY EXCLUSIVE AT THE BROWSER LAYER, and §1.5 says
 * so in the design's own words: "任何同时承诺这两样的设计都在撒谎". Once the
 * generated config CARRIES the user's `allowedDomains`, adding `profile` back
 * for a pin produces a browser that refuses EVERY command — measured on 0.32.0,
 * `open` and `get title` alike. §6.3's ruling is to REFUSE with a message
 * rather than accept a flag that will be silently dropped, so this is the
 * refusal, stated here (PURE) and enforced by `repointPin`.
 *
 * An EMPTY `allowedDomains` is measured NOT to be a fence (`[]` + a profile
 * opens the page), so it may not block a pin.
 */
function configFence(userConfig = {}) {
  const v = userConfig && typeof userConfig === 'object' ? userConfig.allowedDomains : null;
  if (Array.isArray(v)) return v.length ? v : null;
  return v ? [String(v)] : null;
}

/** `null` = the pin may be applied; otherwise the reason it may not, in words a
 *  route can hand straight to the user. */
function pinFenceConflict({ userConfig = {}, pinnedDir = null }) {
  if (!pinnedDir) return null;
  const fence = configFence(userConfig);
  if (!fence) return null;
  return {
    key: 'allowedDomains',
    fence,
    why: `this machine's browser config (~/.agent-browser/config.json) restricts browsing to ${fence.join(', ')}, and the CLI refuses `
      + `--allowed-domains together with a profile (Chrome may restore existing pages before network containment is `
      + `installed). A per-task domain allowlist and a persistent logged-in profile are mutually exclusive at the `
      + `browser layer — pinning here would make every command fail. Fence the persistent profile at its proxy `
      + `instead, or remove allowedDomains from ~/.agent-browser/config.json.`,
  };
}

/**
 * THE GENERATED CONFIG (rung D). takeover r3 (finding 2): it is composed by the
 * ONE rule every sanctioned command's config follows (`sanctionedConfig`, in
 * the CLI's own verb table so a remote CLI composes by the same words): the
 * user file carried minus EPHEMERAL_DENY and the raw CDP keys, its `args`
 * minus the raw-debugging / user-data-dir switches, and the PROJECT file
 * (`projectConfig`, the session directory's `./agent-browser.json`) only for
 * the keys that NARROW — r3 of the v2 design layered it whole, so a repo
 * carrying `{"args":"--remote-debugging-port=…"}` opened a raw port on the
 * watched browser (measured). `userConfig` alone (no `projectConfig`) is the
 * pre-r3 call shape and composes the same way.
 */
function generatedConfigParts({ userConfig = {}, projectConfig = null, pinnedDir = null, keptDir = null, headed = null, mark = null, hub = null, holdDialogs = false, automationFlag = false, quietLog = true , signinOff = false, moreArgs = null }) {
  const r = VERBS.sanctionedConfig({ user: userConfig, project: projectConfig, deny: Object.keys(EPHEMERAL_DENY) });
  const out = r.config;
  // OUR value is ours to coerce; the user's rides across verbatim.
  if (headed !== null) out.headed = !!headed;
  // lane browser-stuck (measured on 0.38.1): the daemon auto-accepts alert + beforeunload SILENTLY (a beforeunload
  // accept loses what was typed) — a config VibeSpace launches with holds every page dialog for a decision; the dialog
  // watch (src/server/browser-dialogs.js) reports it and accepts an alert itself. A launch-view key: set at a launch.
  if (holdDialogs) out.noAutoDialog = true;
  if (pinnedDir) out.profile = String(pinnedDir);
  // lane browser-resume (§3.9): the conversation's OWN kept directory — never beside a fence (the CLI refuses a profile
  // with allowedDomains, measured; the caller passes none then, and this belt drops one handed in anyway)
  else if (keptDir && !configFence(out)) out.profile = String(keptDir);
  // lane browser-propose (step 1): the chromium launch stops announcing automation (`browser.automationFlag`, default
  // on — the caller passes the setting) unless the user's own args already spell an AutomationControlled value
  const flag = automationFlagVerdict(out.args, { on: !!automationFlag });
  if (flag.add) out.args = withAutomationFlag(out.args, { on: true });
  // lane H verify r4: the keeper's launch MARK (the browser key this config's browser runs for) — how its Chrome is
  // proven VibeSpace's by its command line after its daemon is gone (a user/project file's own mark was dropped above);
  // B-1789 cure: it rides THE LAUNCH TAIL, Chrome's logging off before it (quietLog: false only for a record launched without)
  if (typeof moreArgs === 'function') out.args = moreArgs(out.args);   // row B-1c15: the language switches of this server's own exit (src/browser-environment.js withEnvironmentArgs), before the tail
  if (mark || quietLog || signinOff) out.args = launchTail(out.args, mark, { quiet: quietLog, hub, signinOff });   // row B-456e U3: + the hub's switch beside the mark; r13289: signinOff = the record's stamp (the guard's give at its launch)
  return { config: out, dropped: r.dropped, automationFlag: flag.why };
}
function generatedConfig(args) { return generatedConfigParts(args).config; }

// ── §3.2.5 the pin ORIGIN ladder ───────────────────────────────────────────
/**
 * WHICH FACT chose this session's profile. P0 ships the mechanism and the two
 * rungs it can actually answer — an explicit pin, and nothing — because the
 * registry that would answer `conversation` / `task-group` is P1. The ladder is
 * written here whole so P1 adds rows to a table instead of inventing a second
 * vocabulary, and so the origin strings are pinned by a test from day one.
 *
 * `task-group` is a FIFTH value in a vocabulary `src/resume-continuity.js`
 * froze at four, and its client mirror (`spawnValueOrigin` in agent-meta.js)
 * whitelists those four and silently mislabels anything else. The design's
 * option (a) — add it to both — is P1's job, in P1's commit. P0 therefore never
 * EMITS 'task-group'; `PIN_ORIGINS` lists it so the suite can assert that what
 * P0 emits is a SUBSET of what both vocabularies already accept.
 */
const PIN_ORIGINS = Object.freeze(['chosen', 'conversation', 'task-group', 'instance', 'harness']);
/** What P0 is allowed to emit today — see above. The suite pins this against
 *  `SPAWN_ORIGINS` and against the client mirror. */
const P0_PIN_ORIGINS = Object.freeze(['chosen', 'conversation', 'instance', 'harness']);

/**
 * P1: the FIVE-rung ladder (§3.2.5's table, verbatim): an explicit choice for
 * THIS session > the profile this CONVERSATION last ran on > the Task Group's
 * default > the instance default > nothing (ephemeral). `task-group` is the
 * fifth value the four-value vocabulary gained in this same commit (the design's
 * option (a): `SPAWN_ORIGINS` + the client's `spawnValueOrigin` whitelist), and
 * it is resolved BEFORE `resumeSpawnPick`-shaped callers ever see it — the
 * generic knob ladder's signature is untouched. `taskGroup` may be omitted: the
 * P0 four-input call shape still answers the same four origins.
 */
function pinPick({ explicit, conversation, taskGroup, instanceDefault }) {
  const s = (v) => (v === undefined || v === null ? '' : String(v).trim());
  if (s(explicit)) return { value: s(explicit), origin: 'chosen' };
  if (s(conversation)) return { value: s(conversation), origin: 'conversation' };
  if (s(taskGroup)) return { value: s(taskGroup), origin: 'task-group' };
  if (s(instanceDefault)) return { value: s(instanceDefault), origin: 'instance' };
  return { value: '', origin: 'harness' };
}
/**
 * WHICH prior applies to THIS create (§3.2.5 + D15): a FORK copies its
 * parent's pin (a pin is a preference; the browser KEY is an identity and a
 * fork mints a new one — `browserKeyFor` says so), a RESUME restores the
 * conversation's own pin, a NEW session has no conversation rung at all.
 */
function pinForCreate({ explicit, prior, forkParent, taskGroup, instanceDefault, resume = false, fork = false } = {}) {
  const conversation = fork ? forkParent : (resume ? prior : '');
  return pinPick({ explicit, conversation, taskGroup, instanceDefault });
}
/** What a mid-session pin can honestly promise. OWNER RULING A (2026-09-26): a pin is this conversation's DEFAULT
 *  ATTACHMENT, never a directory — the next command OPENS the profile through the keeper (joining its browser when
 *  another conversation already runs it), and nothing is relaunched: the temporary browser the conversation has now is
 *  left as it is. (The P1 sentence said the next command "RELAUNCHES the running browser on the new profile" — that
 *  relaunch was a second Chrome on the profile's directory, the study's exit-21 SingletonLock.) `label` = the pin's
 *  name; none ⇒ the unpin sentence. */
function pinApplyNotice({ liveBrowser = false, label = '' } = {}) {
  if (!label) return liveBrowser
    ? 'applies from your next `vibespace-browser` command: a temporary browser of this conversation (the profile\'s own browser keeps running for the conversations that use it)'
    : 'applies from your next `vibespace-browser` command: a temporary browser of this conversation';
  return `applies from your next \`vibespace-browser\` command, which opens "${label}" (its own browser, shared with your other conversations — joined when it is already running, never relaunched)${liveBrowser ? '; the browser you have now is left as it is' : ''}`;
}

// ═══ P1 — THE REGISTRY, THE LEASE AND THE KEEPER'S VERDICTS (§3.3–§3.5) ════
// Every decision the ORCH keeper (src/server/browser-keeper.js) acts on is
// stated here so the fast gate (test-browser-pin) can drive it without a
// process, and so the routes and the CLI speak ONE vocabulary of codes.

// ── §3.3 the profile record ────────────────────────────────────────────────
const PROFILE_ID_RE = /^bp-[0-9a-f]{8}$/;
function mintProfileId(hex8) {
  const h = String(hex8 || '').toLowerCase().replace(/[^0-9a-f]/g, '').slice(0, 8).padStart(8, '0');
  return 'bp-' + h;
}
function isProfileId(v) { return PROFILE_ID_RE.test(String(v || '')); }
/** The user-data-dir NAME for a minted profile: `~/.agent-browser/vs-bp-<id>`.
 *  Adopted directories keep their own path; the LABEL never reaches a path. */
function profileDirName(id) { return 'vs-' + String(id); }
const { BROWSER_BACKENDS } = require('./browser-backends/index.js');

// ═══ P4 — PROVIDERS ARE ROWS, NOT AN `if` CHAIN (§7.1's two tables, §7.2.1,
// §7.3, §7.6). `provider` IS the backend and the TIER is derived from it
// (§3.3) — never stored twice. Every capability a provider lacks is a CELL a
// control reads, so the control is disabled WITH ITS REASON rather than
// failing at use time (the backend-caps discipline). Cells:
//   tier         1 CDP undisguised · 2 fingerprint (still CDP) · 3 no CDP at all
//   wired        this build can START/REACH one — false ⇒ `provider_unavailable`
//                naming why (`unwiredWhy`)
//   keyScope     'none' | 'local-only' (D34: a key-bearing provider is REFUSED
//                on `host != null` — `provider_needs_local_key`)
//   canSwitchTo  §7.4: 'in-place' | 'export-only' | 'no'
//   ownsDir      the record's `dir` is OURS (P5 sweeps exactly these rows —
//                there is deliberately no second `swept` cell, §7.1)
//   leaseKind    'tab' | 'window-target' (§4.9)
//   remote       HOW a paired machine runs it: 'browser-serve' (the device op
//                starts it there) | 'tcp-forward' (somebody else's browser, a
//                loopback port tunnelled) | null (this machine only)
//   starts       we start a process for it ('cdp' starts nothing — §7.1)
//   headed       may draw a window (null = the CLI's own config decides)
//   binary       the executable the machine must have (for the version probe)
//   cdp          it hands out a CDP url (tier 3 does not — §7.6: "has no CDP" is
//                the row's VALUE, and `use --print` / `cdp-url` refuse by name)
//   allowedDomains  it can carry a domain fence (a CDP-side rule; a window on
//                the user's desktop has no such control — the site is what they opened)
//   pinTab       `--pin-tab` pins a CDP target; a window target is leased by handle
//   consent      P10 (D27 (b)): the SETTING that must read true before the row
//                may be used on this machine (`provider_needs_consent` otherwise —
//                a user act with its own confirmation; agents cannot write settings)
// lane dc-browser-providers — THE LAUNCH SHAPE and the build cells, read by every site that used to ask the id
// (src/browser-switch.js launchEnvFor / providerNeedsSeed / integrationIdFor, the keeper's launch + heal, the build
// verdict, the panel / switcher / New profile… models off the /providers rows and the profile view):
//   buildChoice  a Chrome build is choosable for it (Change build…; the chosen build's executable rides the launch env)
//   automationFlag  the launch stamps AUTOMATION_FLAG (a build of ours; a vendor build carries its own patches)
//   launchArgs   the browser's own arguments (agent-browser's AGENT_BROWSER_ARGS); null = the CLI's defaults
//   launchFlags  it is started with flags of its own, so a heal's bare `get cdp-url` never relaunches it
//   integrationId  the integration-registry row its key lives in (null = needs none; cloud rows: their own id)
// (lane engine-spi-egress L3: the seed / own-binary / egress-proxy cells left with the one row that had them — a wrapped
// browser is an engine plugin's, its proxy the keeper's per profile: src/browser-engines.js)
const NO_LAUNCH = Object.freeze({ buildChoice: false, automationFlag: false, launchArgs: null, launchFlags: false, integrationId: null });
/** The provider an empty / absent `provider` means (a record from before providers, a kept directory adopted as it is) —
 *  the FIRST registered backend. */
const DEFAULT_PROVIDER = BROWSER_BACKENDS[0].id;
// lane dc-browser-backends (F4): THE ROWS ARE DECLARED BY THEIR BACKENDS (src/browser-backends/<id>.js, one line each in
// its index.js) — this table is DERIVED: the launch defaults, the backend's cells, its words (i18n keys the client t()s).
const PROVIDERS = Object.freeze(Object.fromEntries(BROWSER_BACKENDS.map((b) => [b.id, Object.freeze({ ...NO_LAUNCH, ...b.row, wired: !!b.row.wired, words: b.words })])));
/** `cloud:<name>` is a FAMILY of rows (§7.1): each vendor's own browser,
 *  reached with a key from the integration store (§7.5). The key half
 *  LANDED (P4 second half): the local `agent-browser` daemon is started with
 *  upstream's own `-p <name>` and the vendor's key in THAT child's env only
 *  (src/browser-switch.js), so `starts` is true (a daemon of ours; the
 *  browser is the vendor's — `ownsDir` false) and the four rows whose env
 *  names the installed binary states are `wired`. `agentcore`'s field set is
 *  UNVERIFIED against upstream (§7.5's table says so), so its row stays
 *  unwired BY NAME — a refusal, never a spawn that fails at the vendor. */
const CLOUD_PROVIDERS = Object.freeze(['browserbase', 'browserless', 'kernel', 'browseruse', 'agentcore']);
const CLOUD_ROW = Object.freeze({ ...NO_LAUNCH, launchFlags: true, tier: 2, wired: true, keyScope: 'local-only', canSwitchTo: 'export-only', ownsDir: false, leaseKind: 'tab', remote: null, starts: true, headed: false, binary: 'agent-browser', cdp: true, allowedDomains: true, pinTab: true, consent: null });
// lane dc-browser-backends (F5): a cloud row's words — the vendor's display name rides as `{vendor}` (the client's
// CLOUD_VENDORS map moved here, beside the family it names)
const CLOUD_VENDOR_NAMES = Object.freeze({ browserbase: 'Browserbase', browserless: 'Browserless', kernel: 'Kernel', browseruse: 'Browser Use', agentcore: 'Amazon Bedrock AgentCore' });
const i18nKey = (s) => s; // extraction marker (scripts/i18n-extract.mjs) — the client words it through t()
const cloudWords = (name) => Object.freeze({ name: i18nKey('{vendor} (cloud)'), chip: i18nKey('{vendor} (cloud)'), blurb: i18nKey("Its saved logins live with {vendor}, so it can't be switched to another browser."), vendor: CLOUD_VENDOR_NAMES[name] || name });
const CLOUD_UNWIRED = Object.freeze({ agentcore: 'its field set (AWS access key / secret / region) is unverified against upstream\'s provider table (§7.5) — the row stays unwired until it is measured' });
/** The row for a provider id, `cloud:<name>` included; null when unknown. */
function providerRow(id) {
  const s = String(id == null || id === '' ? DEFAULT_PROVIDER : id);
  if (PROVIDERS[s]) return PROVIDERS[s];
  const m = /^cloud:([a-z0-9-]+)$/.exec(s);
  if (m && CLOUD_PROVIDERS.includes(m[1])) return Object.freeze({ ...CLOUD_ROW, wired: !CLOUD_UNWIRED[m[1]], unwiredWhy: CLOUD_UNWIRED[m[1]] || null, label: `${m[1]} (cloud, key required)`, cloud: m[1], integrationId: s, words: cloudWords(m[1]) });
  return null;
}
// (lane engine-spi-egress L3: the anti-bot ROW left with the backend that declared it — the proposal targets none in this
// version; L4 derives its target from an engine whose probe declares the `anti-bot` feature, design-desk q-056 §3)
function providerIds() { return [...Object.keys(PROVIDERS), ...CLOUD_PROVIDERS.map((n) => 'cloud:' + n)]; }

/**
 * THE ONE ANSWER to "may this provider be used here" — the typed refusal a
 * disabled control shows, before anything is spawned or resolved:
 *   provider_unknown           not a row
 *   provider_unavailable       the row is not wired (the reason names why)
 *   provider_needs_local_key   keyScope local-only on host != null (D34)
 *   provider_local_only        the row has no remote transport
 *   provider_needs_consent     the row names a consent SETTING and it does not
 *                              read true here (P10: tier 3 is the user's own
 *                              desktop — `desktopConsent` is that setting's
 *                              value as the server reads it; undefined = OFF)
 * `{ok:true, row}` otherwise.
 */
function providerControl(provider, { host = null, desktopConsent = undefined } = {}) {
  const id = provider == null || provider === '' ? DEFAULT_PROVIDER : String(provider);
  const row = providerRow(id);
  if (!row) return { ok: false, code: 'provider_unknown', error: `unknown provider "${id}" — one of ${providerIds().join(', ')}` };
  // The STRUCTURAL refusals first (they never change with a measurement):
  // a key-bearing row on another machine (D34), a row with no remote transport.
  if (host) {
    if (row.keyScope === 'local-only') return { ok: false, code: 'provider_needs_local_key', error: `provider "${id}" needs a key that lives in this instance's registry and has no channel to another machine (D34) — a profile on ${host} may use chromium or cdp` };
    if (!row.remote) return { ok: false, code: 'provider_local_only', error: `provider "${id}" runs only on this machine (no remote transport)` };
  }
  if (!row.wired) return { ok: false, code: 'provider_unavailable', error: `provider "${id}" (${row.label}) cannot be used on this build — ${row.unwiredWhy || 'not wired in this release'}` };
  if (row.consent && desktopConsent !== true) return { ok: false, code: 'provider_needs_consent', error: `provider "${id}" addresses windows on the user's REAL desktop and is off until the user turns on "${row.consent}" (Settings → Desktop apps, a switch with its own confirmation) — nothing on the desktop is listed or addressable before that`, consent: row.consent };
  return { ok: true, row };
}
/** The refusal for ONE control a provider lacks (a disabled button's title):
 *  `capabilityRefusal('cdp', 'start')` → {code:'provider_lacks_capability',
 *  capability, error}; null when the row has it. */
function capabilityRefusal(provider, capability) {
  const id = provider == null || provider === '' ? DEFAULT_PROVIDER : String(provider);
  const row = providerRow(id);
  if (!row) return { code: 'provider_unknown', capability, error: `unknown provider "${id}"` };
  const lacks = (why) => ({ code: 'provider_lacks_capability', capability, error: `provider "${id}" cannot ${capability}: ${why}` });
  switch (capability) {
    case 'start': return row.starts ? null : lacks(row.leaseKind === 'window-target' ? 'a window target is a window already open on the user\'s desktop — nothing is started' : 'the browser is somebody else\'s — nothing is started, only reached');
    case 'stop': return row.starts ? null : lacks('nothing was started, so nothing is stopped — only the tunnel is closed');
    case 'headed': return row.headed === false ? lacks('it has no window of ours to show') : null;
    case 'switch': return row.canSwitchTo === 'no' ? lacks(row.leaseKind === 'window-target' && row.starts ? `it is a desktop browser an agent opens as a WINDOW (no CDP, no domain fence, no egress proxy) — no profile, fenced or not, switches into it; ${DESKTOP_APP_DOOR}` : id === 'cdp' ? 'it is somebody else\'s browser, so "switch to cdp" is really a second profile (§7.4)' : 'its state is the user\'s own browser profile, not a directory we own (§7.6 rule 3) — escalating to tier 3 does not re-point this profile; the user turns on the real-desktop switch and the agent opens a WINDOW TARGET (vibespace-window list / attach)') : null;
    case 'sweep': return row.ownsDir ? null : lacks('it owns no directory of ours (§7.1: swept ⇔ ownsDir)');
    case 'remote': return row.remote ? null : lacks('it has no remote transport');
    // P10 — the three things the tier-3 row cannot do, each refused by name (§7.6, §9's test-browser-tier3 row)
    case 'cdp': return row.cdp === false ? lacks('it has no CDP — a window on the user\'s desktop is addressed through vibespace-window (the accessibility tree and its own pixmap); there is no url to hand out, so `use --print` / `cdp-url` have nothing to print') : null;
    case 'allowed-domains': return row.allowedDomains === false ? lacks('a domain fence (--allowed-domains) is a CDP-side rule on a browser we launch; a window on the user\'s desktop has no such control — the site is whatever the user opened') : null;
    case 'pin-tab': return row.pinTab === false ? lacks('--pin-tab pins a CDP target id; a window target is leased by its handle (vibespace-window attach) and has no target id') : null;
    case 'live-view': return row.leaseKind === 'window-target' && !row.starts ? lacks('VibeSpace draws no live pane for the user\'s own desktop in this version — the user is looking at it; a native Wayland window would need the ScreenCast portal\'s consent click + a PipeWire consumer (not wired)') : null;
    default: return { code: 'bad-request', capability, error: `unknown capability ${JSON.stringify(capability)}` };
  }
}
// ── lane e2a (docs/design-agent-browser-v2 §E2, B-830d): THE DESKTOP-APP RUNG's ONE door ──
const DESKTOP_APP_DOOR = '`vibespace-browser new <label> --backend desktop-app [--url <https://…>] [--keep-profile] [--size WxH] [--mode auto|tree|pixels]` opens a real desktop browser beside your chat — no CDP: drive it with `vibespace-window snapshot / click / type / key / screenshot <handle>` (`vibespace-docs browser` §0)';
/** E2c reserves its flag BY NAME (never silently taken) — the lane that builds it (E2b's `--size` is built: lane e2b). */
const DESKTOP_APP_LACKS = Object.freeze([['proxy', '--proxy'], ['sharing', '--sharing'], ['cdpPort', '--cdp-port'], ['notes', '--notes'], ['adoptDir', '--adopt']]);
/** A flag reserved BY NAME for the lane that builds it (`not_yet`) — empty since lane e2c built `--mode` (e2b: `--size`). */
const NOT_YET_FLAGS = Object.freeze({});
/** `vibespace-browser new <label> [--backend <id> | --provider <id>] [--url <u>] [--keep-profile] [--size] [--mode]` —
 *  PURE. `backend` (the door's word) and `provider` (the older flag) name ONE row. The desktop-app row is not a profile:
 *  → `{ok, door:'desktop-app', label, url, keepProfile, pin}`; every other row → `{ok, door:'profile'}` (createProfile judges
 *  the rest, as before). Refused by name: two different rows (`backend_conflict`), an unknown row (`provider_unknown`),
 *  `--mode` outside auto | tree | pixels (`bad_mode` — lane e2c), `--url` / `--keep-profile` / `--size` / `--mode` on
 *  another row (`desktop_app_only`), a size out
 *  of bounds (src/desktop-pin.js parsePin — lane e2b: `--size WxH` pins the window's pixel size, `auto` = unpinned), a
 *  `host` (`provider_local_only` — v1 is this machine), a url that is not the web (`localSchemeOf`, then the launch
 *  dialog's own http(s) verdict, src/desktop-browser-app.js validateBrowserUrl). */
function desktopAppNewVerdict(src = {}) {
  const s = src && typeof src === 'object' ? src : {};
  const given = (v) => v !== undefined && v !== null && v !== '' && v !== false;
  for (const k of Object.keys(NOT_YET_FLAGS)) if (given(s[k])) return { ok: false, code: 'not_yet', error: `--${k} is not built yet — lane ${NOT_YET_FLAGS[k]} adds it; launch without it` };
  const backend = given(s.backend) ? String(s.backend) : null;
  const provider = given(s.provider) ? String(s.provider) : null;
  if (backend && provider && backend !== provider) return { ok: false, code: 'backend_conflict', error: `--backend ${backend} and --provider ${provider} name two different rows — give one` };
  const id = backend || provider;
  const row = id ? providerRow(id) : null;
  if (id && !row) return { ok: false, code: 'provider_unknown', error: `unknown backend "${id}" — one of ${providerIds().join(', ')}` };
  if (!(row && row.leaseKind === 'window-target' && row.starts)) {
    const extra = given(s.url) ? '--url' : given(s.keepProfile) ? '--keep-profile' : given(s.size) ? '--size' : given(s.mode) ? '--mode' : null;
    return extra ? { ok: false, code: 'desktop_app_only', error: `${extra} belongs to --backend desktop-app (a desktop browser opened beside your chat); a profile opens a page with \`vibespace-browser open <url>\`` } : { ok: true, door: 'profile' };
  }
  if (given(s.host) && s.host !== 'local') return { ok: false, code: 'provider_local_only', error: `"${id}" runs on this machine only in this version — no --host` };
  // r3 (verify r1 #4): the profile family's flags are refused BY NAME on this rung, never silently dropped
  for (const [k, f] of DESKTOP_APP_LACKS) if (given(s[k])) return { ok: false, code: 'desktop_app_lacks', error: `${f} does not apply to --backend desktop-app: this rung has no egress policy, no CDP and no profile of ours to share or adopt — a real Chrome with its own throwaway profile` };
  // lane e2c (§E2.3): `--mode auto | tree | pixels` — the agent's own choice (the engine judges it against the row's tree)
  if (given(s.mode) && !REACH_MODES.includes(String(s.mode))) return { ok: false, code: 'bad_mode', error: `--mode is one of ${REACH_MODES.join(' | ')}` };
  const label = cleanLabel(s.label);
  if (!label) return { ok: false, code: 'bad-request', error: 'a label is required: `vibespace-browser new <label> --backend desktop-app`' };
  let url = null;
  if (given(s.url)) {
    const loc = VERBS.localSchemeOf(String(s.url));
    if (loc) return { ok: false, code: 'bad-url', error: `--url ${loc.scheme}: is not the web — the desktop browser opens http:// or https:// only` };
    const v = DBA.validateBrowserUrl(String(s.url));
    if (!v.ok) return { ok: false, code: v.code, error: v.error };
    url = v.url;
  }
  const pp = given(s.size) ? parsePin(String(s.size)) : { ok: true, pin: null }; // lane e2b (§E2.2): the pinned pixel size
  if (!pp.ok) return { ok: false, code: pp.code, error: `--size: ${pp.error}` };
  // an explicit --size wins; else the MODE's default (lane e2c: the engine re-judges `mode` against the row it picks —
  // a browser with no accessibility tree is pixels-only and pinned unless `size` was given)
  const mode = given(s.mode) ? String(s.mode) : null;
  return { ok: true, door: 'desktop-app', label, url, keepProfile: s.keepProfile === true, mode, size: pp.pin || null, pin: pp.pin || defaultPinFor(mode) };
}
/** Every row with its cells + the local verdict + (with a host) the verdict
 *  for that machine — what `GET /api/browser/providers` and the digest carry. */
function providerRows({ host = null, desktopConsent = undefined } = {}) {
  return providerIds().map((id) => {
    const row = providerRow(id);
    const local = providerControl(id, { desktopConsent });
    const onHost = host ? providerControl(id, { host, desktopConsent }) : null;
    return { id, ...row, control: local.ok ? { ok: true } : { ok: false, code: local.code, error: local.error }, ...(onHost ? { onHost: onHost.ok ? { ok: true, host } : { ok: false, host, code: onHost.code, error: onHost.error } } : {}) };
  });
}

// ── the egress ALLOWLIST — the keeper's per-profile proxy of a wrapped engine (src/server/egress-proxy.js) ────
/** Does the allowlist admit this host? Entries are exact hostnames or
 *  `.suffix` (a leading dot admits every sub-domain — and the bare domain).
 *  Loopback and link-local are NEVER admitted by a rule (the browser must
 *  not reach the hub's own services through the proxy); an empty list admits
 *  nothing (deny by default is the whole point of an allowlist). */
function parseEgressAllowlist(v) {
  const raw = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[\s,]+/);
  const out = [];
  for (const e0 of raw) {
    const e = String(e0 || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/:].*$/, '');
    if (!e || !/^\.?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(e)) continue;
    if (!out.includes(e)) out.push(e);
  }
  return out;
}
function egressVerdict(host, allowlist) {
  const h = String(host || '').trim().toLowerCase().replace(/\.$/, '');
  const list = Array.isArray(allowlist) ? allowlist : parseEgressAllowlist(allowlist);
  // row B-ae8c (主开发 r12154 (2)): each refusal names its CODE beside its sentence — the profile's row says it in a person's words, the journal by code
  if (!h) return { allow: false, code: 'malformed', why: 'no host' };
  if (h === 'localhost' || /^127\./.test(h) || h === '::1' || /^\[?::1\]?$/.test(h) || /^169\.254\./.test(h) || h.endsWith('.localhost') || h === 'host.docker.internal') return { allow: false, code: 'local_address', why: `${h} is loopback/link-local — never admitted by a rule` };
  if (!list.length) return { allow: false, code: 'list_empty', why: 'the egress allowlist is empty — deny by default' };
  for (const e of list) {
    if (e.startsWith('.')) { if (h === e.slice(1) || h.endsWith(e)) return { allow: true, rule: e }; }
    else if (h === e) return { allow: true, rule: e };
  }
  return { allow: false, code: 'not_listed', why: `${h} is not in the egress allowlist (${list.join(', ')})` };
}
const LABEL_MAX = 80;
/** THE ONE label / notes cleaner — and THE BELT (verify r5 F3, lane peer-census). A label an AGENT chose (`vibespace-browser
 *  new <label>` — usable by every conversation of the owner's, pinned by the user onto another) reached every other
 *  conversation raw: `vibespace-browser profiles` / `status` / `pin` print it, the `browser-pin` / `browser-profile` notice
 *  quotes it INSIDE the product's own `<system-reminder>` (a `</system-reminder>` in the label closed it, the words after it
 *  sat at the top level — reproduced over the real keeper), the takeover / handback notices name it. Now: hidden
 *  characters folded (hidden-chars.js: a control / separator a space, a format character out), whitespace collapsed,
 *  trimmed, cut to LABEL_MAX (never inside a surrogate pair — r3 F7), THEN the frame rule (bound, then judged — r2 F1);
 *  idempotent, so `normalizeRegistry` re-judges every stored label at load (a legacy record). */
function cleanLabel(v) {
  const folded = PT.foldHidden(v == null ? '' : String(v), { line: true }).replace(/\s+/g, ' ').trim();
  let n = Math.min(folded.length, LABEL_MAX);
  if (n > 0 && n < folded.length && /[\uD800-\uDBFF]/.test(folded.charAt(n - 1))) n -= 1;
  return PT.toAgentText(folded.slice(0, n), { kind: 'line', max: LABEL_MAX }).trim();
}
// ── A PROFILE'S PROXY (B-8b87, lane cli-update-needs-nothing — THE LAW: a field the form validates reaches the process it
// names, or the form does not show it). The address is `scheme://host:port` for http, https or socks5 (socks5h reads as socks5:
// the name goes upstream either way); its login is NEVER part of it — a user name and password live in the VAULT as a
// `proxy-login:<scheme>://<host>:<port>#<user>` entry the profile names (`proxyCredential`), read by the keeper's forwarder
// alone (src/server/egress-proxy.js upstream; src/server/browser-proxy-logins.js). The browser gets the forwarder's loopback port.
const PROXY_SCHEMES = Object.freeze(['http', 'https', 'socks5']);
const PROXY_DEFAULT_PORT = Object.freeze({ http: 80, https: 443, socks5: 1080 });
const PROXY_URL_RE = /^(https?|socks4a?|socks5h?):\/\/(?:([^@/\s]+)@)?([A-Za-z0-9.\-_]+|\[[0-9A-Fa-f:.]+\])(?::(\d{1,5}))?\/?$/;
/** The parts of a stored address → { scheme, host, port, inline } (`inline` = it carries a user:pass@ — a value saved before
 *  this law), or null when it is no address at all. */
function proxyParts(v) {
  const m = PROXY_URL_RE.exec(String(v == null ? '' : v).trim());
  if (!m) return null;
  const scheme = m[1] === 'socks5h' ? 'socks5' : m[1];
  const host = m[3].replace(/^\[|\]$/g, '').toLowerCase();
  return { scheme, host, port: m[4] ? Number(m[4]) : (PROXY_DEFAULT_PORT[scheme] || 0), inline: !!m[2] };
}
const proxyOrigin = (pp) => `${pp.scheme}://${pp.host.includes(':') ? `[${pp.host}]` : pp.host}:${pp.port}`;
/** A proxy as the form / the API / the CLI give it → `scheme://host:port` (the one stored spelling), or nothing. A login in the
 *  address is refused — it belongs in the vault; socks4 is refused (no name ever goes through it). */
function normalizeProxy(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return { ok: true, value: null };
  const pp = proxyParts(s);
  if (!pp) return { ok: false, error: 'proxy must look like http://host:port, https://host:port or socks5://host:port' };
  if (pp.inline) return { ok: false, code: 'bad_proxy_inline_credential', error: 'a proxy\'s user name and password go in the vault, never in its address — give the address alone and choose its login (the profile\'s «Proxy login»)' };
  if (!PROXY_SCHEMES.includes(pp.scheme)) return { ok: false, error: `${pp.scheme} proxies are not supported — use http, https or socks5 (a socks4 proxy cannot carry a site's name)` };
  if (!(pp.port >= 1 && pp.port <= 65535)) return { ok: false, error: `the proxy's port must be 1–65535 (got ${pp.port})` };
  return { ok: true, value: proxyOrigin(pp) };
}
// THE VAULT ENTRY of a proxy's login — `proxy-login:<scheme>://<host>:<port>#<user>` (src/vault-kinds.js row «proxy-login»)
const PROXY_LOGIN_RE = /^proxy-login:(https?|socks5):\/\/([a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63}){0,20}|\[[0-9a-f:.]{2,45}\]):(\d{1,5})#([^\s#\u0000-\u001f\u007f]{1,128})$/;   // = the vault engine's SECRET_RE head
function proxyLoginName(proxyUrl, user) {
  const pp = proxyParts(proxyUrl);
  const u = String(user == null ? '' : user).trim();
  if (!pp || pp.inline || !PROXY_SCHEMES.includes(pp.scheme) || !u || /[\s#]/.test(u) || u.length > 128) return null;
  const name = `proxy-login:${proxyOrigin(pp)}#${u}`;
  return PROXY_LOGIN_RE.test(name) ? name : null;
}
function parseProxyLoginName(name) {
  const m = PROXY_LOGIN_RE.exec(String(name == null ? '' : name));
  return m ? { scheme: m[1], host: m[2].replace(/^\[|\]$/g, '').toLowerCase(), port: Number(m[3]), user: m[4], origin: `${m[1]}://${m[2].toLowerCase()}:${m[3]}` } : null;
}
/** The profile's `proxyCredential` → the vault entry's name, or nothing. Its proxy must BE the profile's proxy — a login is never
 *  handed to another host than the one it was saved for. */
function normalizeProxyCredential(v, proxyUrl) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return { ok: true, value: null };
  const lp = parseProxyLoginName(s);
  if (!lp) return { ok: false, code: 'bad_proxy_credential', error: 'a proxy login is a vault entry named proxy-login:<scheme>://<host>:<port>#<user>' };
  const pp = proxyParts(proxyUrl);
  if (!pp || pp.inline) return { ok: false, code: 'bad_proxy_credential', error: 'a proxy login needs the proxy\'s address beside it' };
  if (lp.origin !== proxyOrigin(pp)) return { ok: false, code: 'bad_proxy_credential', error: `that login was saved for ${lp.origin}, not for this profile's proxy ${proxyOrigin(pp)} — a login is never sent to another proxy` };
  return { ok: true, value: s };
}
/** THE LAUNCH'S VERDICT on a profile's proxy (every launch road asks it before anything starts) → { ok: true, proxy: null } |
 *  { ok: true, proxy: { scheme, host, port, credential } } | { ok: false, code, error } — the stored values a launch refuses by
 *  name: an address carrying its password (saved before this law: «Move the password to the vault» on its card), a socks4
 *  address, a profile on a paired machine (the forwarder lives on this hub's loopback), a login saved for another proxy. */
/** B-8b87 cure: a cloud browser (`cloud:<vendor>`) runs at its vendor — the hub's loopback forwarder is out of its reach, so its proxy
 *  is refused at the creation, the edit and the start (the paired machine's three moments) */
const PROXY_CLOUD_WHY = 'a cloud browser runs at its vendor, where a profile\'s proxy on this machine cannot reach it — clear the proxy, or set one in the vendor\'s own settings';
const isCloudProfile = (p) => { const row = p && p.provider ? providerRow(p.provider) : null; return !!(row && row.cloud); };
function proxyLaunchVerdict(p, { via = false } = {}) {
  if (p && p.exitVia !== undefined && p.exitVia !== null) return exitViaVerdict(p, via);   // row B-1c15: it goes out by a paired computer
  if (!p || !p.proxy) return { ok: true, proxy: null };
  const label = p.label ? `"${p.label}"` : 'this profile';
  const pp = proxyParts(p.proxy);
  if (!pp) return { ok: false, code: 'proxy_unusable', error: `${label}'s proxy address cannot be read — edit the profile and give it again (http://host:port, https://host:port or socks5://host:port)` };
  if (pp.inline) return { ok: false, code: 'proxy_password_in_profile', profileId: p.id, error: `${label}'s proxy address carries its password — it was never used, and it is not used now. Press «Move the password to the vault» on the profile's card (the vault unlocked), then start the browser again` };
  if (!PROXY_SCHEMES.includes(pp.scheme)) return { ok: false, code: 'proxy_scheme_unsupported', error: `${label}'s proxy is ${pp.scheme}, which cannot carry a site's name — edit the profile and give an http, https or socks5 proxy` };
  if (p.host) return { ok: false, code: 'proxy_off_machine', error: `${label} runs on another machine — a browser profile's proxy works for browsers on this machine only, for now` };
  if (isCloudProfile(p)) return { ok: false, code: 'proxy_cloud_browser', error: `${label}: ${PROXY_CLOUD_WHY}` };
  const c = normalizeProxyCredential(p.proxyCredential, p.proxy);
  if (!c.ok) return { ok: false, code: c.code, error: `${label}: ${c.error}` };
  return { ok: true, proxy: { scheme: pp.scheme, host: pp.host, port: pp.port, credential: c.value } };
}
// ── A PAIRED COMPUTER AS A PROFILE'S EXIT (row B-1c15, 主开发 r18555): `exitVia` = { host: the computer's id, reach } — beside `proxy`, one of the two at a time. The browser stays on this machine, its requests leave by that computer
// (src/exit-proxy.js lendProfile). `reach`: 'public' = public sites alone (what a new one gets), 'network' = that computer's own network too, by a person's tick
const EXIT_REACHES = Object.freeze(['public', 'network']);
/** A SERVER THAT GOES BACK TO A RELEASE BEFORE THIS reads `proxy` alone, and would start such a profile straight from its own address. So the FILE carries a word in `proxy` that the older rule refuses by name (proxy_unusable, and its page
 *  shows the word) for as long as `exitVia` stands: written with the registry (forDisk), taken off as it is read (fromDisk), in no view, and no second way out */
const EXIT_VIA_WORD = 'by a paired computer, chosen in a newer VibeSpace';
const forDisk = (p) => (p && p.exitVia !== undefined && p.exitVia !== null && !p.proxy ? { ...p, proxy: EXIT_VIA_WORD } : p);
const fromDisk = (p) => (p && p.proxy === EXIT_VIA_WORD && p.exitVia !== undefined && p.exitVia !== null ? { ...p, proxy: null } : p);
/** as the form, the API or the file give it → { ok, value: null | { host, reach } } | { ok: false, code, error } */
function normalizeExitVia(v) {
  if (v === undefined || v === null || v === '') return { ok: true, value: null };
  const o = typeof v === 'object' && !Array.isArray(v) ? v : {}, host = typeof o.host === 'string' ? o.host.trim() : '', reach = o.reach === undefined ? 'public' : o.reach;
  if (!/^[A-Za-z0-9._:-]{1,128}$/.test(host) || host === 'local') return { ok: false, code: 'exit_unusable', error: 'a profile\'s exit names a paired computer by its id' };
  if (!EXIT_REACHES.includes(reach)) return { ok: false, code: 'exit_unusable', error: `how far an exit goes is one of ${EXIT_REACHES.join(', ')}` };
  return { ok: true, value: { host, reach } };
}
/** …AS A PERSON GIVES IT to a profile (made or edited) → { ok, value } | refused by name: beside a proxy, and wherever the browser is not one that VibeSpace starts on this machine */
function exitViaFits(v, { proxy = null, host = null, row = null } = {}) {
  const x = normalizeExitVia(v); if (!x.ok || !x.value) return x;
  const no = (code, error) => ({ ok: false, code, error });
  if (proxy) return no('exit_and_proxy', 'a profile goes out by a proxy or by a paired computer — choose one of the two');
  if (host) return no('exit_off_machine', 'a paired computer is an exit for browsers on this machine only, for now — this profile runs on another machine');
  if (row && row.cloud) return no('exit_cloud_browser', 'a cloud browser runs at its vendor, where a paired computer cannot reach it');
  if (row && !row.starts) return no('exit_external_browser', 'this profile attaches to a browser that VibeSpace does not start — that browser leaves by its own settings');
  return x;
}
/** …AT A LAUNCH → { ok: true, proxy: null, via: { host, reach } } | { ok: false, code, error }. NEVER «no proxy» FOR A PROFILE THAT NAMES A COMPUTER: whoever asks and does not say that it knows this road (`via`) is refused, and so is a value
 *  that cannot be read, or that stands beside a proxy; for each of them would send the browser out by this machine, which nobody chose */
function exitViaVerdict(p, knows) {
  const label = p.label ? `"${p.label}"` : 'this profile', x = normalizeExitVia(p.exitVia), no = (code, error) => ({ ok: false, code, error: `${label}: ${error}` });
  if (!x.ok || !x.value) return no('exit_unusable', 'the computer it goes out by cannot be read — edit the profile and choose its exit again');
  if (p.proxy) return no('exit_unusable', 'it names a proxy and a computer to go out by — edit the profile and choose one');
  if (p.host) return no('exit_off_machine', 'it runs on another machine — a paired computer is an exit for browsers on this machine only, for now');
  if (isCloudProfile(p)) return no('exit_cloud_browser', 'a cloud browser runs at its vendor, where a paired computer cannot reach it — choose no exit for it');
  return knows === true ? { ok: true, proxy: null, via: x.value } : no('exit_by_computer', 'it goes out by a paired computer, and this cannot be done for it');
}
/** THE PROXY ROAD OF A LAUNCH — the ONE ranking (B-8b87). Chromium ranks a PAC above --proxy-server and both above the env, so
 *  the keeper adds exactly ONE: the profile's own proxy > the proxy the person's own browser config names > the proxy the
 *  launch's environment names (HTTPS_PROXY / HTTP_PROXY / ALL_PROXY) > the tailnet PAC (only when none of these) > direct.
 *  An engine's egress allowlist is no rung — it fences whatever road wins. → { road, explicit, why } */
function proxyRoadOf({ profileProxy = false, userConfigProxy = false, envProxy = false, tailnet = false } = {}) {
  if (profileProxy) return { road: 'profile', explicit: true, why: 'the profile\'s own proxy' };
  if (userConfigProxy) return { road: 'user-config', explicit: true, why: 'the proxy the person\'s own browser config names' };
  if (envProxy) return { road: 'env', explicit: true, why: 'the proxy the launch\'s environment names' };
  if (tailnet) return { road: 'tailnet', explicit: false, why: 'the tailnet PAC' };
  return { road: 'direct', explicit: false, why: 'no proxy is named' };
}
/** What the forwarder admits for a profile whose proxy is its own (no engine allowlist): every name the proxy may carry —
 *  never loopback / link-local (the forwarder is never a way back into this hub's services). */
function profileProxyVerdict(host) {
  const h = String(host || '').trim().toLowerCase().replace(/\.$/, '');
  if (!h) return { allow: false, code: 'malformed', why: 'no host' };
  if (h === 'localhost' || /^127\./.test(h) || h === '::1' || /^\[?::1\]?$/.test(h) || /^169\.254\./.test(h) || h.endsWith('.localhost') || h === 'host.docker.internal') return { allow: false, code: 'local_address', why: `${h} is loopback/link-local — never through the profile's proxy` };
  return { allow: true, rule: 'the profile\'s proxy' };
}
function proxyPublicView(v) {
  const s = String(v == null ? '' : v);
  if (!s) return null;
  return s.replace(/^([a-z0-9]+:\/\/)[^@/\s]+@/i, '$1***@');
}
/**
 * The ONE validator for a create request (route + CLI + migration). Refusals
 * carry a `code` a route maps to a status and the CLI prints verbatim:
 *   label_required / label_taken / provider_unknown / provider_unavailable /
 *   unsupported-host (v1 is this machine only) / sharing_refused (D6: the
 *   cooperative lease is not a boundary between owners, so `instance` sharing
 *   is a value only where §6.5's mediating proxy exists — `mediation` — and
 *   only on THIS machine; `why` names which) / fence_refused (§3.3/§6.3: a per-task domain
 *   allowlist and a persistent profile are mutually exclusive at the browser
 *   layer — refuse, never accept a flag that would be silently dropped) /
 *   bad_proxy.
 */
function validateProfileInput(input = {}, { existing = [], control = null, mediation = false } = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const label = cleanLabel(src.label);
  if (!label) return { ok: false, code: 'label_required', error: 'a profile needs a label (a human name, never a path)' };
  const taken = (existing || []).find((p) => p && String(p.label || '').toLowerCase() === label.toLowerCase());
  if (taken) return { ok: false, code: 'label_taken', error: `a profile named "${label}" already exists (${taken.id})` };
  const provider = src.provider == null || src.provider === '' ? 'chromium' : String(src.provider);
  // P4 (§7.1/§7.3, D5 (b)): `host` = the PAIRED machine the browser runs on
  // (null = this one). The ROW decides whether that is possible — a
  // key-bearing provider is refused there by name (D34), a local-only one too;
  // whether the id names a machine that is actually paired is the keeper's
  // question (it holds the host registry), asked right after this.
  const host = src.host == null || src.host === '' || src.host === 'local' ? null : String(src.host);
  if (host && !/^[A-Za-z0-9._:-]{1,128}$/.test(host)) return { ok: false, code: 'unsupported-host', error: `host ${JSON.stringify(host)} is not a machine id` };
  // the capability control is INJECTABLE (the keeper hands its own, which a gate may override) — one gate ignoring the override is an inconsistent seam
  const pc = (typeof control === 'function' ? control : providerControl)(provider, { host });
  if (!pc.ok) return { ok: false, code: pc.code, error: pc.error };
  const row = pc.row;
  // P10 (§7.6 rule 3): tier 3 is NOT a profile — escalating to a window on the
  // user's own desktop creates no record and re-points none (a record would
  // have no dir, no seed, nothing the ladder or the sweep could act on, and
  // its lease is the window-target kind keyed on a HANDLE, not a browserKey)
  // lane e2a (§E2.1): the agent's own desktop-app browser is not a profile either — its door launches a window
  if (row.leaseKind === 'window-target' && row.starts) return { ok: false, code: 'desktop_app_not_a_profile', error: `"${provider}" is not a profile: ${DESKTOP_APP_DOOR}` };
  if (row.leaseKind === 'window-target') return { ok: false, code: 'tier3_is_a_window_target', error: `"${provider}" is not a profile: a window on your own desktop is addressed as a WINDOW TARGET (vibespace-window list / attach) once the real-desktop switch is on — no browser profile is created or re-pointed for tier 3 (§7.6 rule 3)` };
  // `cdp`: the browser is somebody else's — its loopback CDP port (on `host`,
  // or on this machine) is the whole configuration; nothing is started.
  let cdpPort = null;
  if (provider === 'cdp') {
    const n = Number(src.cdpPort);
    if (!Number.isInteger(n) || n < 1 || n > 65535) return { ok: false, code: 'cdp_port_required', error: 'a cdp profile names the loopback port the browser\'s --remote-debugging-port listens on (cdpPort 1-65535) — on the paired machine when host is set, else on this one' };
    cdpPort = n;
  } else if (src.cdpPort != null && src.cdpPort !== '') return { ok: false, code: 'bad-request', error: `cdpPort belongs to the cdp provider only (this is ${provider})` };
  // P6 (§6.2 / D6): `instance` is a value only where the mediating proxy
  // exists — the keeper says whether it does (`mediation`), the verdict says why not
  const sv = sharingVerdict({ sharing: src.sharing, host, mediation });
  if (!sv.ok) return { ok: false, code: sv.code, error: sv.error, why: sv.why };
  const sharing = sv.value;
  const fence = configFence({ allowedDomains: src.allowedDomains });
  if (fence) return { ok: false, code: 'fence_refused', error: `a persistent profile cannot carry allowedDomains (${fence.join(', ')}): the CLI refuses a domain fence beside a profile, so the flag would have to be dropped silently — fence at the proxy instead (§6.3)` };
  const proxy = normalizeProxy(src.proxy);
  if (!proxy.ok) return { ok: false, code: proxy.code || 'bad_proxy', error: proxy.error };
  const proxyCredential = normalizeProxyCredential(src.proxyCredential, proxy.value);
  if (!proxyCredential.ok) return { ok: false, code: proxyCredential.code, error: proxyCredential.error };
  if (proxy.value && host) return { ok: false, code: 'proxy_off_machine', error: 'a browser profile\'s proxy works for browsers on this machine only, for now — this profile runs on another machine' };
  if (proxy.value && row.cloud) return { ok: false, code: 'proxy_cloud_browser', error: PROXY_CLOUD_WHY };   // B-8b87 cure
  const via = exitViaFits(src.exitVia, { proxy: proxy.value, host, row }); if (!via.ok) return via;   // row B-1c15: a paired computer it goes out by
  const seed = src.fingerprintSeed == null || src.fingerprintSeed === '' ? null : Number(src.fingerprintSeed);
  // §7.4: a per-profile default backend names a ROW (validated like any other
  // provider id; whether it can be used HERE is the switch's question)
  const defaultBackend = src.defaultBackend == null || src.defaultBackend === '' ? null : String(src.defaultBackend);
  if (defaultBackend && !providerRow(defaultBackend)) return { ok: false, code: 'provider_unknown', error: `defaultBackend "${defaultBackend}" is not a provider — one of ${providerIds().join(', ')}` };
  return {
    ok: true,
    value: {
      label, provider, proxy: proxy.value, proxyCredential: proxyCredential.value, host, sharing, cdpPort, ownsDir: !!row.ownsDir,
      record: !!src.record, notes: cleanLabel(src.notes).slice(0, 400),
      fingerprintSeed: Number.isFinite(seed) ? Math.floor(seed) : null,
      defaultBackend, ...(via.value ? { exitVia: via.value } : {}),
    },
  };
}
/** `dir` is null for a row that owns no directory (`cdp`) and for a profile
 *  on a PAIRED machine (the device composes and owns its directory — the hub
 *  records what the device answered on the BROWSER record, never here). */
function newProfileRecord({ id, label, dir, provider = 'chromium', proxy = null, proxyCredential = null, notes = '', record = false, fingerprintSeed = null, owner = null, legacy = false, now = 0, host = null, cdpPort = null, defaultBackend = null, sharing = null, ephemeral = false, createdBy = null, followsServer = false, exitVia = null } = {}) {
  // takeover C3 (design-browser-takeover §5.1): a MANAGED EPHEMERAL record is
  // owned by its CONVERSATION (kind 'conversation', id = the browser key — a
  // child key included) and by nothing else: never mediated, never legacy,
  // chromium, sharing 'owner'. A record that asks for `ephemeral` without a
  // browser key is not one (the owner is what reaps it).
  if (ephemeral) {
    const key = owner && owner.id != null ? String(owner.id) : '';
    if (!isBrowserKey(key) && !isChildKey(key)) throw new Error('an ephemeral browser record needs its conversation\'s browser key as its owner');
    return {
      id: String(id), label: cleanLabel(label) || ephemeralLabel(''), dir: dir == null ? null : String(dir), provider: 'chromium',
      fingerprintSeed: null, proxy: null, host: null, cdpPort: null, allowedDomains: null,
      owner: { kind: 'conversation', id: key }, sharing: 'owner', record: false, ephemeral: true,
      lastChromiumMajor: null, lastBackend: null, legacy: false, defaultBackend: null, lastSwitchAt: 0,
      createdAt: Number(now) || 0, lastUsedAt: 0, notes: '',
    };
  }
  // OWNER RULING A (2026-09-26, "A吧"): a named profile is usable by ALL of the owner's conversations unless the user's
  // "Who can use it" says otherwise — no owner given ⇒ instance; `createdBy` = the conversation that made it (display and
  // the dialog's row), never an admission fact. The list (2026-09-27): a create writes a WRITE shape — instance, or
  // `only` with its rows normalized (a pre-list single `session` / `task` owner handed in becomes a one-row list)
  const o = ownerForWrite(owner);
  const by = createdBy == null ? null : parentKeyOf(String(createdBy));
  return {
    id: String(id), label: cleanLabel(label), dir: dir == null ? null : String(dir), provider: String(provider),
    fingerprintSeed: fingerprintSeed == null ? null : fingerprintSeed, proxy: proxy || null, proxyCredential: proxy && proxyCredential ? String(proxyCredential) : null, host: host == null || host === '' ? null : String(host),
    cdpPort: Number.isInteger(cdpPort) ? cdpPort : null,
    allowedDomains: null, owner: o, createdBy: by && isBrowserKey(by) ? by : null, sharing: legacy ? 'instance' : (sharing === 'instance' ? 'instance' : 'owner'), record: !!record,
    lastChromiumMajor: null, lastBackend: null, legacy: !!legacy,
    // §7.4: "this profile is for that kind of work" — a per-profile DEFAULT
    // backend, said once; null = the instance's plain chromium
    defaultBackend: defaultBackend == null || defaultBackend === '' ? null : String(defaultBackend), lastSwitchAt: 0,
    createdAt: Number(now) || 0, lastUsedAt: 0, notes: String(notes || ''),
    ...(followsServer === true ? { followsServer: true } : {}),   // row B-1c15: a new one follows this server's own exit while nobody sets its time zone and language (src/browser-environment.js environmentOf)
    ...(exitVia ? { exitVia } : {}),   // row B-1c15: { host, reach }, the paired computer its requests leave by
  };
}
/** The registry document, normalised — a missing or foreign file is an empty
 *  registry, never a crash; unknown keys are dropped on purpose (the file is a
 *  registry, not a copy). `browsers` (the BROWSER records, §3.1) and `pins`
 *  (browserKey → the conversation's pin) live beside the design's three lists. */
/** a waiting cap's create facts as the registry keeps them (the Task Group store's own keys; strings bounded) */
function capFactsOf(f) {
  const s = (x, n) => (typeof x === 'string' && x ? x.slice(0, n) : null), o = {};
  if (!f || typeof f !== 'object') return o;
  for (const [k, n] of [['sessionKey', 300], ['cwd', 4096], ['hostId', 200], ['initialGroupId', 120]]) { const v = s(f[k], n); if (v !== null) o[k] = v; }
  if (Array.isArray(f.initialGroupIds)) o.initialGroupIds = f.initialGroupIds.map((x) => s(x, 120)).filter(Boolean).slice(0, 50);
  return o;
}
/** row B-456e (主开发 r10882): a staged answer of the person about this data folder, its shape checked (a bad one is dropped: never applied) */
function stagedHubAnswerOf(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  const word = (x, n) => typeof x === 'string' && x.length > 0 && x.length <= n;
  if (!o || !word(o.token, 64) || (o.answer !== 'move' && o.answer !== 'copy') || !word(o.id, 96) || !word(o.here, 4096) || !o.here.startsWith('/')) return null;
  const recs = {};
  for (const [k, r] of Object.entries(o.records && typeof o.records === 'object' && !Array.isArray(o.records) ? o.records : {})) {
    if (!isProfileId(k) || !r || typeof r !== 'object') continue;
    const held = r.held && typeof r.held === 'object' && (r.held.whose === 'another' || r.held.whose === 'unproven') ? { whose: r.held.whose, other: word(r.held.other, 4096) ? r.held.other : null, why: word(r.held.why, 4000) ? r.held.why : '' } : null;
    recs[k] = { pid: Number.isInteger(r.pid) ? r.pid : null, start: r.start == null ? null : String(r.start), hub: word(r.hub, 96) ? r.hub : null, held };
  }
  return { token: o.token, answer: o.answer, id: o.id, prior: word(o.prior, 96) ? o.prior : null, here: o.here, from: word(o.from, 4096) ? o.from : null, at: Number.isFinite(Number(o.at)) ? Number(o.at) : 0, records: recs };
}
function normalizeRegistry(doc) {
  const d = doc && typeof doc === 'object' ? doc : {};
  const list = (v, pred) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && pred(x)) : []);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? { ...v } : {});
  return {
    version: 1,
    // takeover C3: a managed ephemeral record is admitted only in its own
    // shape (owner = a conversation's browser key) — a record claiming
    // `ephemeral` with anything else is not ours to reap and is dropped
    // verify r5 F3: every stored label / notes RE-JUDGED at load (a record written before the belt) — cleanLabel is idempotent
    profiles: list(d.profiles, (p) => isProfileId(p.id) && (!p.ephemeral || isEphemeralProfile(p))).map((p) => ({ ...p, label: cleanLabel(p.label), ...(typeof p.notes === 'string' ? { notes: cleanLabel(p.notes) } : {}) })).map((p) => fromDisk(p)),
    leases: list(d.leases, (l) => isProfileId(l.profileId) && (isBrowserKey(l.browserKey) || isChildKey(l.browserKey))),
    siteHints: list(d.siteHints, (h) => typeof h.host === 'string'),
    browsers: obj(d.browsers),
    pins: obj(d.pins),
    // (no `runawayParkedUntil` since 2026-09-25: a browser is never parked by
    // a resource guard — an old file's map is dropped on read, and migration
    // 2026-09-runaway-parks-void removes it from disk)
    // P1 second half (§3.7/§3.8): the CHILD handles a conversation minted for
    // its sub-agents (browserKey → {parent, since, sessionId}) and what each
    // conversation was LAST TOLD about its attachment set (browserKey → the
    // toldView) — the memory layer ①'s one-time refusal fires on.
    children: obj(d.children),
    told: obj(d.told),
    // "Who can use it" (2026-09-27): the tabs the keeper CLOSED when the user took a profile from a conversation
    // (`<profileId>|<browserKey>` → when) — measured on 0.38.1, a session whose bound tab was closed answers `tab_gone`
    // until it binds a new one; the keeper binds one at that conversation's next attach, then drops the mark
    // BROWSE YOURSELF verify r2 (orphan tabs): per live profile, the conversations whose lease was DROPPED while its browser
    // ran (their page stayed) — a tab the user takes marks them, so a session that comes back binds a new tab first
    // (verify r3: a detach and a helper's handle too — a child key rides with its suffix)
    leftTabs: Object.fromEntries(Object.entries(obj(d.leftTabs)).filter(([k, v]) => isProfileId(k) && v && typeof v === 'object' && !Array.isArray(v)).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([bk, at]) => /^bk-[0-9a-f]{8}(\.\d{1,4})?$/.test(bk) && Number.isFinite(Number(at))).slice(-64).map(([bk, at]) => [bk, Number(at)]))]).filter(([, v]) => Object.keys(v).length)),
    tabClosed: Object.fromEntries(Object.entries(obj(d.tabClosed)).filter(([k, v]) => /^bp-[0-9a-f]{8}\|bk-[0-9a-f]{8}(\.\d{1,4})?$/.test(k) && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)])),
    // lane profile-lock-roll (L2): WHY a tabClosed mark stands — `life` (the browser was replaced: a daemon found gone, a
    // boot that could not adopt it, an in-place relaunch) or `closed` (the tab itself was closed: a narrowing, a stop) —
    // the rebind's note says which; an entry without a mark is dropped
    tabLostWhy: Object.fromEntries(Object.entries(obj(d.tabLostWhy)).filter(([k, v]) => /^bp-[0-9a-f]{8}\|bk-[0-9a-f]{8}(\.\d{1,4})?$/.test(k) && (v === 'life' || v === 'closed')).map(([k, v]) => [k, v])),
    // lane profile-lock-roll (L1): the hostname of the machine that WROTE this file (stamped at every save) — the legacy
    // witness for a record from before the per-launch `host`: a lock naming it is a lock this registry's own keeper left
    host: typeof d.host === 'string' && d.host.trim() ? d.host.trim() : null,
    // row B-456e (主开发 r10882): THE PERSON's ANSWER STAGED — written, NOT IN FORCE; read only by the keeper's answer (its step into force, a
    // start's completion): every other reader reads the doubt as it stood. Kept only when present (a registry without one is unchanged)
    ...((x) => (x ? { hubAnswer: x } : {}))(stagedHubAnswerOf(d.hubAnswer)),
    // row B-1c15: THIS SERVER'S OWN EXIT (src/server/server-exit.js; its row is judged at each read by src/browser-exit.js serverExitOf). Kept only when present, as above
    ...((x) => (x && typeof x === 'object' && !Array.isArray(x) ? { serverExit: { kept: x.kept && typeof x.kept === 'object' ? x.kept : null, lastAskAt: Number(x.lastAskAt) || 0, last: x.last && typeof x.last === 'object' ? x.last : null, ...(x.told === true ? { told: true } : {}) } } : {}))(d.serverExit),
    // verify r4 (S26b): the launch hosts per DIRECTORY — the lineage that outlives a retired record (bounded; the keeper prunes
    // directories that are gone at load)
    //  verify r5 (S35): the bound keeps the NEWEST by `at` (never the last by insertion order); (S32a) the inode witness rides along
    //  verify r7 (T1): ONE TOKEN, ONE ENTRY — a file carrying one token under two paths (a hand-copied entry, an older writer) keeps the
    //  NEWEST by `at` (a tie: the first listed); the keeper says what the load dropped (`dirHostsDeduped`)
    dirHosts: dedupeDirHostsByToken(Object.fromEntries(Object.entries(obj(d.dirHosts)).filter(([k, v]) => typeof k === 'string' && k.startsWith('/') && v && typeof v === 'object' && Array.isArray(v.hosts)).map(([k, v]) => [k.replace(/\/+$/, ''), { hosts: v.hosts.map(cleanHost).filter(Boolean).slice(-8), at: Number(v.at) || 0, ...(Number.isInteger(v.ino) && v.ino > 0 ? { ino: v.ino } : {}), ...(isLineageToken(v.tok) ? { tok: v.tok } : {}) }]).filter(([, v]) => v.hosts.length).sort((a, b) => a[1].at - b[1].at).slice(-DIR_HOSTS_MAX))),
    // MULTIVIEW D4: each conversation's EXPLICIT per-conversation browser cap
    // (browserKey → {cap, at}) — conversation-level like `pins`, so a resume
    // keeps it; the session meta carries a copy (`browserCap`)
    // MULTIVIEW D4: per conversation — `cap` = its explicit value, `group` = the Task Group default stamped when it
    // STARTED (lane P verify, finding 5); an entry holding neither is dropped
    // + a cap WAITING for Task Groups to read (the follow-owed read: a restart during the hold kept nothing — the conversation stayed
    // on the instance default for its life): `waiting` with the create's facts the keeper asks again with, kept across a restart
    caps: Object.fromEntries(Object.entries(obj(d.caps)).filter(([k, v]) => isBrowserKey(k) && v && typeof v === 'object' && (clampConversationCap(v.cap) !== null || clampConversationCap(v.group) !== null || v.waiting === true)).map(([k, v]) => [k, { cap: clampConversationCap(v.cap), group: clampConversationCap(v.group), at: Number(v.at) || 0, ...(v.waiting === true ? { waiting: true, facts: capFactsOf(v.facts) } : {}) }])),
    // P4 second half (§7.4): the SEAT reading per key row (integrationId →
    // {tier, total, at, source}) read back from the FIRST REAL LAUNCH, the
    // Chromium major each backend was last seen writing (provider →
    // {major, at}) for the version ladder, and the agent's `blocked` CLAIMS
    // (bounded list; a claim carries who made it, never a detection)
    seats: obj(d.seats),
    majors: obj(d.majors),
    blocked: list(d.blocked, (b) => typeof b.url === 'string' && b.by === 'agent'),
    // lane site-reset step 3: the agent's proposals to clear ONE site's stored login in a SHARED profile (the same record
    // shape as a switch proposal, `kind: 'site-reset'`, `sr-…`; bounded like the claims)
    siteResets: list(d.siteResets, (b) => /^sr-[0-9a-f]{8}$/.test(String(b.id || '')) && b.proposal && typeof b.proposal === 'object' && b.proposal.kind === 'site-reset'),
    // BROWSE YOURSELF verify r1 (H4): the USER's own holder per profile (profileId → {key, since, launched, ownTab, state,
    // awaySince}) — persisted so a server restart inside his keep neither idles the browser out under his page nor
    // orphans his tab; the keeper restores each AWAY (its window re-attaches) and drops one whose browser did not survive
    humans: Object.fromEntries(Object.entries(obj(d.humans)).filter(([k, v]) => isProfileId(k) && v && typeof v === 'object' && v.key === 'hu-' + k.slice(3)).map(([k, v]) => [k, {
      key: v.key, profileId: k, since: Number(v.since) || 0, launched: v.launched === true, ownTab: /^[0-9A-Fa-f]{32}$/.test(String(v.ownTab || '')) ? String(v.ownTab) : null,
      adopted: (Array.isArray(v.adopted) ? v.adopted : []).map(String).filter((x) => /^[0-9A-Fa-f]{32}$/.test(x)).slice(-32), // verify r2: the orphan tabs he took
      state: v.state === 'driving' ? 'driving' : 'away', awaySince: Number(v.awaySince) || 0 }])),
    // lane vault-login (Shape S, r32): persisted tab fences (`{targetId, urlAtFill, origin, at, browserKey?}` — zero login
    // identity, digests, or secret values on disk; legacy `{fences, guards}` records merge into `fences` so every fenced or
    // guarded tab at Hub shutdown stays fenced until top-frame navigation) + scrub entry names (`{name, at}`).
    loginFences: Object.fromEntries(Object.entries(obj(d.loginFences)).filter(([k, v]) => isProfileId(k) && v && typeof v === 'object' && !Array.isArray(v)).map(([k, v]) => [k, normalizeLoginFenceState(v)]).filter(([, v]) => v.fences.length || v.scrubs.length)),
  };
}
/** THE persisted hold, normalized (lane chrome-157, round 32's persisted hold — 主开发's GO 2026-11-15): ONE row per held tab,
 *  `{targetId, urlAtFill, docId, origin, at, browserKey?, hold, refs}` — `hold` a word of browser-login's closed HOLD_WORDS (a row
 *  without one is a shape that never shipped and is NOT READ); `docId` the top frame's loaderId at the fill, '' = unknown (read
 *  as the same document); `urlAtFill` the address at the fill and nothing later; `refs` opaque ids of the names list's entries
 *  (never a name, never a value). Plus `scrubs` — the names list `{name, at, id}` the values come back from after an unlock. */
function normalizeLoginFenceState(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { fences: [], scrubs: [] };
  const isHoldWord = require('./login-hold-words.js').isHoldWord;   // (the dependency-free words — never browser-login, which the device bundle must not carry)
  const refId = (x) => typeof x === 'string' && /^n[0-9a-f]{8}$/.test(x);
  const byTarget = new Map();
  for (const f of (Array.isArray(v.fences) ? v.fences : [])) {
    if (!f || typeof f !== 'object' || typeof f.targetId !== 'string' || !f.targetId || typeof f.origin !== 'string' || !f.origin) continue;
    if (!isHoldWord(f.hold)) continue;
    const tid = String(f.targetId).slice(0, 64);
    byTarget.set(tid, {
      targetId: tid,
      urlAtFill: String(f.urlAtFill || '').slice(0, 2048),
      docId: typeof f.docId === 'string' ? f.docId.slice(0, 128) : '',
      origin: String(f.origin).slice(0, 512),
      at: Number(f.at) || 0,
      ...(typeof f.browserKey === 'string' && f.browserKey ? { browserKey: String(f.browserKey).slice(0, 40) } : {}),
      hold: f.hold,
      refs: (Array.isArray(f.refs) ? f.refs : []).filter(refId).slice(0, 8),
      ...(typeof f.frame === 'string' && f.frame ? { frame: String(f.frame).slice(0, 64) } : {}),   // B-5f2e: a frame's fill — the frame's id only
    });
  }
  const fences = [...byTarget.values()].slice(-32);
  const scrubs = (Array.isArray(v.scrubs) ? v.scrubs : [])
    .filter((s) => s && typeof s === 'object' && typeof s.name === 'string' && s.name.startsWith('web-login:'))
    .slice(-64)
    .map((s) => ({ name: String(s.name).slice(0, 320), at: Number(s.at) || 0, ...(refId(s.id) ? { id: s.id } : {}) }));
  return { fences, scrubs };
}
/** Resolve a profile by id or by label (exact, case-insensitive). */
function findProfile(profiles, ref) {
  const r = String(ref == null ? '' : ref).trim();
  if (!r) return null;
  const byId = (profiles || []).find((p) => p.id === r);
  if (byId) return byId;
  const hits = (profiles || []).filter((p) => String(p.label || '').toLowerCase() === r.toLowerCase());
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) return { ambiguous: hits.map((p) => p.id) };
  return null;
}
/** What a route or the CLI may see of a record: the proxy's secret half is
 *  masked, and `dir` stays (a path is not a secret; the label never becomes one). */
function publicProfileView(p) {
  if (!p) return null;
  // B-8b87: an address saved WITH its password (before the proxy law) is drawn without it, and says so — the card offers
  // «Move the password to the vault»; the password itself never leaves the server
  const pp = p.proxy ? proxyParts(p.proxy) : null;
  return { ...p, proxy: proxyPublicView(p.proxy), ...(pp && pp.inline ? { proxyPasswordInProfile: true } : {}) };
}

// ── §6.2 who may attach ────────────────────────────────────────────────────
/** The two values, and where each one is a value at all (P6, D6). */
const SHARING_VALUES = ['owner', 'instance'];
/**
 * `owner` always. `instance` only when a mediating CDP proxy is available in
 * this process (`mediation` — the keeper's fact; a fresh instance without one
 * is the pre-P6 world and refuses with D6's sentence) AND the profile runs on
 * THIS machine (the proxy serves per-session urls on the hub; a session on a
 * paired machine would reach the browser without it — refused BY NAME, never
 * a silent downgrade to owner). `why` = unknown | mediation_unavailable | host.
 */
function sharingVerdict({ sharing, host = null, mediation = false } = {}) {
  const v = sharing == null || sharing === '' ? 'owner' : String(sharing);
  if (!SHARING_VALUES.includes(v)) return { ok: false, code: 'sharing_refused', why: 'unknown', error: `sharing "${v}" is not a value — one of ${SHARING_VALUES.join(', ')}` };
  if (v === 'owner') return { ok: true, value: 'owner' };
  if (!mediation) return { ok: false, code: 'sharing_refused', why: 'mediation_unavailable', error: 'sharing "instance" is refused: a shared profile\'s CDP endpoint confers authority over every tab in it, so between different owners the lease is not a boundary (D6) — this instance has no mediating CDP proxy, so "owner" is the only value here' };
  if (host) return { ok: false, code: 'sharing_refused', why: 'host', error: `sharing "instance" is refused on a profile that runs on ${host}: the mediating proxy serves per-session urls on THIS machine, and a session on a paired machine would reach that browser without it — keep "owner", or run the profile here` };
  return { ok: true, value: 'instance' };
}
/** Is this record's attachment MEDIATED (each lease its own scoped CDP url,
 *  P6)? `instance` sharing on a record the migration did NOT create — the
 *  legacy "Shared (legacy)" record keeps its cooperative, pre-P6 attachment
 *  (its sessions run the CLI's own default daemon path; it is labelled
 *  legacy and promises no isolation). */
function isMediatedProfile(p) { return !!p && p.sharing === 'instance' && !p.legacy && !p.ephemeral; }

// ── takeover C3 (design-browser-takeover §5): the MANAGED EPHEMERAL browser ──
/** Is this a conversation's managed ephemeral record? The flag AND its shape:
 *  owned by a conversation whose id is a browser key (a child key included). */
function isEphemeralProfile(p) {
  return !!p && p.ephemeral === true && !!p.owner && p.owner.kind === 'conversation' && (isBrowserKey(p.owner.id) || isChildKey(p.owner.id));
}
/** The label a managed ephemeral record carries: `(ephemeral) <session name>`. */
function ephemeralLabel(sessionName) {
  const n = cleanLabel(String(sessionName == null ? '' : sessionName).slice(0, 60));   // verify r5 F3: a session's NAME through the belt (cut, then judged)
  return `(ephemeral) ${n || 'this conversation'}`;
}
/**
 * THE HOLDER ROWS (lane H, 2026-09-25 — design §3.8 / §4.5 / §4.6; the owner
 * watched an agent's ephemeral browser start and saw nothing: no live view, no
 * recorded action). The ONE representation every reader of "which session
 * holds which browser" gets — the keeper's digest `leases`, the status route's
 * `leases`, the live view's auto-bind, the owner dots, the recorder's arming:
 * each NAMED lease as it is, AND a managed ephemeral browser's lease WHILE ITS
 * BROWSER IS READY, marked `ephemeral: true` (+ `child` for a sub-agent's key,
 * `label` = its record's). An ephemeral lease whose browser idled out holds
 * nothing, so its row leaves the digest and COMES BACK when the next verb
 * restarts it — that return is the "it started" event the auto-bind opens on,
 * exactly as a new named lease is. A lease naming no known profile is dropped
 * (never a dangling row). `view` decorates a row (the keeper's `mediated`).
 */
function holderRows({ leases = [], profiles = [], browsers = {}, view = (l) => ({ ...l }), humans = [] } = {}) {
  const byId = new Map((Array.isArray(profiles) ? profiles : []).filter(Boolean).map((p) => [p.id, p]));
  const out = [];
  for (const l of Array.isArray(leases) ? leases : []) {
    const p = l ? byId.get(l.profileId) : null;
    if (!p) continue;
    if (!isEphemeralProfile(p)) { out.push(view(l)); continue; }
    const b = browsers ? browsers[l.profileId] : null;
    if (!b || b.state !== 'ready') continue;
    out.push({ ...view(l), ephemeral: true, child: isChildKey(l.browserKey), label: p.label });
  }
  // BROWSE YOURSELF (B-6ae8): the user's own holder row on a NAMED profile — `human: true`, `holder: 'user'`,
  // `sessionId: null` (no conversation: every reader that needs one — the auto-bind, the owner dots, the phone's
  // auto-open — skips a row without a session id; the picker's attached count filters `!human`)
  for (const h of Array.isArray(humans) ? humans : []) {
    const p = h ? byId.get(h.profileId) : null;
    if (!p || isEphemeralProfile(p) || !h.human || !/^hu-[0-9a-f]{8}$/.test(String(h.browserKey || ''))) continue;
    out.push({ ...h, sessionId: null, holder: 'user', human: true });
  }
  return out;
}
/** The pair list a managed ephemeral browser is started, probed and stopped
 *  under: exactly the session's spawn pairs (never a re-run of the ladder —
 *  the r3 lesson), and only when they NAME this conversation's browser
 *  (`AGENT_BROWSER_SESSION`/`NAMESPACE` = `vs-<key>`). Anything else ⇒ not
 *  managed (the shared rung, a remote rung, no pairs) with the reason. */
function ephemeralPairsVerdict(pairs, browserKey) {
  const list = Array.isArray(pairs) ? pairs.filter((s) => typeof s === 'string' && /^AGENT_BROWSER_[A-Z_]+=/.test(s)) : [];
  if (!list.length) return { ok: false, why: 'no spawn pairs (per-session browsers are off for this session, or it predates them)' };
  const want = sessionNameFor(browserKey);
  const has = (k) => list.includes(`${k}=${want}`);
  if (!has('AGENT_BROWSER_SESSION') || !has('AGENT_BROWSER_NAMESPACE')) return { ok: false, why: `the spawn pairs do not name this conversation's browser (${want})` };
  return { ok: true, pairs: list };
}
/**
 * The idle timeout a session's spawn pairs NAME (`AGENT_BROWSER_IDLE_TIMEOUT_MS`),
 * or null when they name none / a junk value. lane P verify r2 (F2, measured on
 * 0.38.1): the daemon's launch options are part of its identity — a client whose
 * idle differs from the one the daemon was launched with RESTARTS it
 * (`restartedBackground:true`, a new pid carrying the client's value). Every
 * client of a managed ephemeral browser (the agent's verbs, a live view's
 * `stream status`) runs under the PAIRS, so the keeper's launch passes this.
 */
/** B-346d (the owner's live view said «not watching», ECONNREFUSED on the OLD port after its daemon restarted): the cache key of a
 *  conversation's own browser's CDP url is per RUN of that browser — its record's start (else its pid) — so a relaunched daemon (a
 *  new Chrome on a new port) is never answered with the previous run's port. Its verdict's should: the BROWSER's own identity
 *  (its pid + start time, `rec.browser` — the tick and a view's port ask follow an in-place relaunch there) is in the key too, so a
 *  Chrome the same daemon relaunched in place misses as well. `ephs` = the ephemeral profiles, `browsers` = the records by
 *  profile id. PURE. */
function childUrlKey(handle, ephs = [], browsers = {}) {
  const h = String(handle || '');
  const p = (Array.isArray(ephs) ? ephs : []).find((x) => x && x.owner && String(x.owner.id) === h) || null;
  const rec = p && browsers && typeof browsers === 'object' ? browsers[p.id] : null;
  const br = rec && rec.browser && rec.browser.pid ? ':' + rec.browser.pid + '.' + (rec.browser.starttime == null ? '' : rec.browser.starttime) : '';
  return 'child:' + h + '@' + (rec ? String(Number(rec.startedAt) || rec.pid || '') + br : '');
}
function pairsIdleMs(pairs) {
  for (const s of Array.isArray(pairs) ? pairs : []) {
    if (typeof s !== 'string' || !s.startsWith('AGENT_BROWSER_IDLE_TIMEOUT_MS=')) continue;
    const v = s.slice('AGENT_BROWSER_IDLE_TIMEOUT_MS='.length);
    if (!/^\d+$/.test(v)) return null;
    return Number(v);
  }
  return null;
}
/** The directory a managed ephemeral browser writes, when the rung names one:
 *  rung C's per-session scratch dir (the pairs' AGENT_BROWSER_PROFILE), or —
 *  lane browser-resume (§3.9) — rung D's generated config's `profile` when the
 *  CALLER has proven it is the conversation's own kept directory
 *  (`configProfile`: the keeper reads the config the pairs name and accepts it
 *  only when it equals `data/browser-profiles/<browserKey>`); null on N and on a
 *  D config naming none (the CLI's own temp dir). Recorded, never deleted here:
 *  browser-env's sweep and the kept store own it. */
function ephemeralDirOf(pairs, { configProfile = null } = {}) {
  for (const s of Array.isArray(pairs) ? pairs : []) if (typeof s === 'string' && s.startsWith('AGENT_BROWSER_PROFILE=')) return s.slice('AGENT_BROWSER_PROFILE='.length) || null;
  return configProfile ? String(configProfile) : null;
}
// ── OWNER RULING A (2026-09-26, after two naive-user studies failed the same task — "A吧"): a named profile is USABLE
// BY ALL of the owner's conversations by default. WHO MAY USE a profile is ONE field, `owner`; `sharing` is NOT it —
// `instance` there is the P6 TAB ISOLATION (each conversation sees only its own tabs through the mediating proxy), an
// opt-in knob. The study's path A died on a record whose two fields contradicted each other (owner session + sharing
// instance) — the admission read one, the recreate wrote the other. One field, one reader.
//
// "WHO CAN USE IT" IS A LIST (2026-09-27, the owner: "给多个会话和/或任务组"): `owner` is `{kind:'instance'}` (every
// conversation of the owner's — THE DEFAULT) or `{kind:'only', who:[{kind:'session', id:<browser key>} | {kind:'task',
// id:<Task Group id>}]}`. A conversation is its BROWSER KEY (minted once per conversation, kept across restarts and
// resumes; a fork mints its own — another conversation); a Task Group means every conversation that belongs to it NOW
// (the task store's live rule, asked at every command). `whoMayUse` is the ONE reader; `mayAttach` the ONE admission.
// A PIN NEVER AUTHORIZES: the user's pick (New Session, Session properties, the card menu, the UI's attach) WRITES the
// list (`keeper.setPin` / `attach(by:'user')` append the conversation), and a default applied by the spawn ladder (the
// conversation's own, a fork's copy, a Task Group's, the instance's) never does.
//
// ALL AGENTS (lane everyone-principal, 2026-10-02 — the owner: "所有配置权限的地方都加入"所有"这个选项", userW: profiles
// every agent shares): the picker's "All agents" row IS `{kind:'instance'}` — never a second spelling. It KEEPS the
// rows it was given (`owner.who`, never consulted while every conversation may: `whoMayUse` answers `{mode:'all',
// kept}`), so taking All away again restores exactly the conversations and Task Groups picked before it. Admission
// is unchanged: `all` admits every conversation, the kept rows decide nothing.
/** What a WRITE may produce (the pre-list single shapes `session` / `task` are still READ — see whoMayUse). */
const OWNER_KINDS = Object.freeze(['only', 'instance']);
/** The closed set of row kinds of an "only these" list. */
const WHO_KINDS = Object.freeze(['session', 'task', 'peer']);   // 主开发 r7703: the model names every kind a «who may use it» row takes (row B-98ea: a linked VibeSpace, {kind:'peer', peer, of:'everyone'}) — every door resolves each through src/who-rows.js, every reader maps each through its whoRowAs (r7813)
/** At most this many rows in one list (a PATCH over it is refused `too_many`). */
const WHO_MAX = 64;
const TASK_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;
/** One row, normalized — or null (a row of an unknown kind or a malformed id is DROPPED, never trusted). A child
 *  (helper) key is stored as its conversation's. */
function whoRow(r) {
  if (!r || typeof r !== 'object') return null;
  if (r.kind === 'session') { const k = parentKeyOf(String(r.id == null ? '' : r.id)); return isBrowserKey(k) ? { kind: 'session', id: k } : null; }
  if (r.kind === 'task') { const id = String(r.id == null ? '' : r.id); return TASK_ID_RE.test(id) ? { kind: 'task', id } : null; }
  return null;
}
/** A stored list, normalized: closed kinds, well-formed ids, duplicates collapsed (a helper's key = its parent's). */
function normalizeWho(rows) {
  const out = [], seen = new Set();
  for (const r of Array.isArray(rows) ? rows : []) {
    const w = whoRow(r);
    if (!w) continue;
    const k = w.kind + ':' + w.id;
    if (seen.has(k)) continue;
    seen.add(k); out.push(w);
  }
  return out;
}
/**
 * lane grants-unify (2026-10-23): "Who can use it" is a ROW of the ONE grants store (door `browser-profile`, the profile
 * id as the resource — src/server/grants-store.js), judged by the ONE model (src/grant-model.js admits). The keeper keeps
 * each record's row mirrored in memory as `grantUse` (`useOfRows` — refreshed on every change of the store, never written to
 * browser-profiles.json); the record's pre-unify `owner` lists stay on disk one release, never read (the migration
 * `2026-10-grants-unify` carried them over). A conversation is the store's ONE spelling (its conversation id); the
 * panel / the PATCH keep speaking its BROWSER KEY, mapped by the keeper (`browserKey` on each entry; `cid:<id>` for a
 * conversation that has no browser key yet). A Task Group member may be LEFT OUT («除了» — `except`).
 */
/** The store's row of a profile → its in-memory `grantUse` (`{to, except}`, or `{unknown:true}`; no row ⇒ nobody). `browserKeyOf`
 *  = the keeper's map conversation id → its browser key (null when it has none yet). `places` (row B-5418) = what of the row names a place in a team (whoever leads it, a share), as it is: a line of no page yet, and a write that is
 *  silent on it keeps it; `today` = `judgedNow`, the reader of the same row as it holds at this moment, which the verdicts ask and nobody else: who leads changes with no change of the row, so what it answers is never mirrored. */
function useOfRows(rows, { browserKeyOf = () => null, judgedNow = null } = {}) {
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return { to: [], except: [] };
  const n = GM.normRow(list[0]);
  if (!n.ok || n.row.door !== 'browser-profile') return { unknown: true, why: n.ok ? 'not a browser-profile row' : n.why };
  const tag = (e) => { if (e.kind !== 'conversation') return { ...e }; let bk = null; try { bk = browserKeyOf(e.key) || null; } catch { bk = null; } return isBrowserKey(bk) ? { ...e, browserKey: bk } : { ...e }; };
  const places = n.row.to.filter(GM.ofTeam);
  return { to: n.row.to.filter((e) => !GM.ofTeam(e)).map(tag), except: n.row.except.map(tag), ...(places.length ? { places, ...(typeof judgedNow === 'function' ? { today: judgedNow } : {}) } : {}) };
}
/** A row entry in the panel's spelling: a conversation by its browser key (`cid:<id>` while it has none), a Task Group. */
function whoOfEntry(e) {
  if (e.kind === 'peer') return { kind: 'peer', peer: e.peer, of: e.of, ...(e.of === 'conversation' ? { key: e.key, ...(e.name ? { name: e.name } : {}) } : {}) };   // row B-98ea lane A: a linked VibeSpace's row, as the page draws it (unit 3: one conversation of it by its key, the name stored as that instance said it)
  if (e.kind === 'group') return { kind: 'task', id: e.id, ...(e.only === true ? { only: true } : {}) };   // lane lg-group-parents U5b
  // 主开发 r7853 (2): each store kind BY NAME — an entry of a kind the model does not read is said «unknown» (THE ONE MAP's unknown
  // forms), never a conversation (normRow lets only conversation, group and peer entries reach here today)
  if (e.kind === 'conversation') return { kind: 'session', id: isBrowserKey(e.browserKey) ? e.browserKey : `cid:${e.key}`, conversationKey: e.key };
  return { kind: String(e && e.kind), unknown: true };
}
/**
 * WHO MAY USE this record — THE ONE READER (lane grants-unify: of the store's row, never of `owner`):
 *   no record ⇒ null · ephemeral ⇒ its conversation alone (`ephemeral:true` — a conversation's own temporary browser is
 *   no grant; its `owner` IS its identity) · an `everyone` entry ⇒ all (the rows beside it `kept`) · else only [the
 *   rows]; `except` = the members left out (both modes) · a row the model cannot read ⇒ {mode:'unknown'} (admission
 *   refuses by name — fail closed, never "everyone") · no row ⇒ only [] (nobody). `team:true` = some of a team may use it too
 *   (row B-5418: whoever leads it, or one whom another lets use it), who they are not said here.
 */
function whoMayUse(p) {
  if (!p) return null;
  if (isEphemeralProfile(p)) return { mode: 'only', who: [{ kind: 'session', id: parentKeyOf(p.owner.id) }], ephemeral: true };
  const u = p.grantUse && typeof p.grantUse === 'object' ? p.grantUse : { to: [], except: [] };
  if (u.unknown) return { mode: 'unknown' };
  const to = Array.isArray(u.to) ? u.to : [], except = (Array.isArray(u.except) ? u.except : []).map(whoOfEntry);
  const rows = to.filter((e) => e && e.kind !== 'everyone').map(whoOfEntry), team = u.places ? { team: true } : {};
  if (to.some((e) => e && e.kind === 'everyone')) return { mode: 'all', ...(rows.length ? { kept: rows } : {}), except, ...team };
  return { mode: 'only', who: rows, except, ...team };
}
/** The record's row as it is stored, its places in a team left away (null = unreadable): what a page shows and a write starts from. */
function grantRowOf(p) {
  const u = p && p.grantUse && typeof p.grantUse === 'object' ? p.grantUse : { to: [], except: [] };
  if (u.unknown) return null;
  const bare = (e) => GM.bareOf(e);
  // lane lg-group-parents (the U3b read, BLOCKER): «仅本组» rides the judged row — a bare group entry would read a «仅本组» grant as
  // «含子组» once the lineage is fed (an exception never carries it: rule ③)
  const toEntry = (e) => { const b = bare(e); return b && b.kind === 'group' && e.only === true ? { ...b, only: true } : b; };
  return { door: 'browser-profile', resource: String((p && p.id) || '-'), to: (u.to || []).map(toEntry).filter(Boolean), except: (u.except || []).map(bare).filter(Boolean) };
}
/** …AND AS THE MODEL JUDGES IT, at this moment → rows | null (unreadable). Where it names a place in a team, whoever that is now stands in it by name; one that nobody can work out now lets nobody in by it */
function judgedRowsOf(p) {
  const row = grantRowOf(p), u = p && p.grantUse; if (!row || !u || !u.places) return row && [row];
  let now = null; try { now = u.today ? u.today() : null; } catch { now = null; }
  return Array.isArray(now) && now.length ? now : [{ ...row, to: [...row.to, ...u.places] }];
}
/** WHICH 「除了」 took this caller out of `p`'s list (unit what-it-may-use — mayAttach's `excepted` refusal names no entry): the
 *  exception THE model decided by, over the same row and the same facts mayAttach judged with → a bare principal | null. */
function exceptEntryOf(p, { browserKey = '', conversationKeys = [], taskIds = [], inheritedTaskIds = [], groupsUnreadable = false, forkOf = null } = {}) {   // lane lg-group-parents: + the lineage (a parent's 「除了」 covers its children)
  const rows = judgedRowsOf(p);
  const v = rows ? leftOutByKey(grantRowOf(p), browserKey, conversationKeys) || GM.admits(rows, { conversationKeys, groupIds: Array.isArray(taskIds) ? taskIds : [], inheritedGroupIds: Array.isArray(inheritedTaskIds) ? inheritedTaskIds.map(String) : [], groupsUnreadable: !!groupsUnreadable, forkOf }) : null;
  return v && v.code === 'excepted' && v.entry ? GM.bareOf(v.entry) : null;
}
/** row B-8656 (主开发 r18454): AN EXCEPTION THAT NAMES THE BROWSER ITSELF, by its key alone (from before a key was known by its conversation), leaves out whoever browses with it: also the next conversation of a window that has gone on, whose names
 *  are its own id alone, where its list was full and could not name that one. For `to` such a key is nobody's name there → THE model's refusal by it, or null (none; or that key is one of the caller's names, and was asked with them) */
function leftOutByKey(row, browserKey, conversationKeys = []) {
  const K = parentKeyOf(String(browserKey || '')); if (!isBrowserKey(K) || (conversationKeys || []).includes(K)) return null;
  const v = GM.admits([row], { conversationKeys: [K] }); return v.code === 'excepted' ? v : null;
}
/** The closed set of words the digest's `scope` speaks (derived from `owner`, never stored twice). */
const SCOPES = Object.freeze(['all', 'only']);
/** 'all' | 'only' (an ephemeral record, an unknown shape: only), null for no record. */
function scopeOf(p) {
  const U = whoMayUse(p);
  if (!U) return null;
  return U.mode === 'all' ? 'all' : 'only';
}
/** The digest's `use`: keys and ids only (it is the broadcast) — `{mode:'all'[, who: the kept rows]}` |
 *  `{mode:'only', who:[{kind,key|id}]}`. */
const digestRow = (w) => WR.whoRowAs(w, 'digest');   // 主开发 r7813: THE ONE MAP — every kind (a linked VibeSpace's row was a task with no id here)
function useDigestOf(p) {
  const U = whoMayUse(p);
  if (!U) return null;
  const ex = U.except && U.except.length ? { except: U.except.map(digestRow) } : {};   // lane grants-unify: the members left out
  if (U.mode === 'all') return U.kept && U.kept.length ? { mode: 'all', who: U.kept.map(digestRow), ...ex } : { mode: 'all', ...ex };
  if (U.mode === 'unknown') return { mode: 'unknown', who: [] };
  return { mode: 'only', who: U.who.map(digestRow), ...ex, ...(U.team ? { team: true } : {}) };   // row B-5418: whoever has it through a team is no row of the list; that somebody does is said
}
/**
 * The refusal an agent gets for a profile the user kept to some conversations — ONE form (a list is a list): it names
 * the BUTTON the user presses, never a command line (the study's Ask-user card offered `vibespace-browser new work
 * --sharing instance`, which made a second contradictory record and still did not work). An agent relays it; it never
 * proposes a recreate.
 */
function notOwnerRefusal({ label = '' } = {}) {
  const who = `"${label || 'this profile'}"`;
  return {
    ok: false, code: 'not_owner',
    error: `profile ${who} is kept to some of the user's conversations and Task Groups, and yours is not one of them — ask the user to add this conversation (or its Task Group) under "Who can use it" in the Agent browser panel (Change…), or to pick "All agents" there; or pick another profile. Never create a second profile with the same login.`,
    remedy: `ask the user: Agent browser panel → ${who} → Who can use it → Change… → add this conversation, or All agents`,
  };
}
/** The Task Group list could not be read, and a Task Group row might have admitted the asker: refused BY NAME (never
 *  `not_owner` — a store that threw is not "no groups"; a lease already held is KEPT). */
function groupsUnreadableRefusal({ label = '', cause = null, why = 'the Task Group list could not be read' } = {}) {   // `why` (row B-96a4): one group still being read says so (GM.unreadWhy)
  const L = label || 'this profile';
  // UNIT B (主开发 r12441 B4): the SECOND CAUSE is said ONLY on its own road (a stopped owner's job whose folder was never recorded, its
  // conversation gone — the route marks it `job_folder_unknown`), with a remedy that is true there: running it again never helps
  if (cause === 'job_folder_unknown') return {
    ok: false, code: 'groups_unreadable', cause,
    error: `whether "${L}" is yours through a Task Group could not be judged — this background job's conversation is gone and the folder it was made in was never recorded (a job made before that record: only a group that names the conversation itself counts); running it again will not change that`,
    remedy: `ask the user to have a live conversation make this job again (its folder is then recorded), or to give "${L}" to the job's conversation itself rather than through a Task Group`,
  };
  // 主开发 r12505 M3 (a): the hub's list of conversations NOT YET READ this life (its first read still to come, or discovery paused from the
  // start) — where a stopped owner is now is not known yet: said by its own cause, never read as «not listed»; running it again helps
  // r12518 A1: the read is under way (the unread road asked the route for ONE): «in a moment» is true; under a discovery paused from the
  // start its own cause says the pause and what helps
  if (cause === 'conversation_list_unread') return {
    ok: false, code: 'groups_unreadable', cause,
    error: `whether "${L}" is yours through a Task Group could not be judged — this background job's conversation is stopped, and the hub has not read its list of conversations since it started (that read is under way), so where that conversation is now is not known yet; run the same command again in a moment`,
    remedy: 'run the same command again in a moment; if it repeats, tell the user',
  };
  if (cause === 'conversation_list_paused') return {
    ok: false, code: 'groups_unreadable', cause,
    error: `whether "${L}" is yours through a Task Group could not be judged — this background job's conversation is stopped, and the hub's discovery is paused because a storage mount does not answer, so its list of conversations has not been read since it started, or since that conversation ended, and where that conversation is now is not known; running it again will not help until that storage answers`,
    remedy: 'tell the user: a storage mount is not answering and the hub\'s discovery is paused — once it answers (or is removed), run the same command again',
  };
  // row B-6596: a stopped conversation is judged by where it last worked. Two machines are named for that, and no read tells which; or it is still being read
  if (cause === 'job_two_machines') return {
    ok: false, code: 'groups_unreadable', cause,
    error: `whether "${L}" is yours through a Task Group could not be judged — this background job's conversation is stopped, and what the hub keeps names two machines for where it last worked, so which Task Groups it is in is not known; running it again will not change that`,
    remedy: `ask the user to have a conversation that runs on this machine make this job again; where "${L}" is given to Task Groups and leaves none out, giving it to the job's conversation itself helps too`,
  };
  if (cause === 'job_place_unread') return {
    ok: false, code: 'groups_unreadable', cause,
    error: `whether "${L}" is yours through a Task Group could not be judged — this background job's conversation is stopped, or runs on a paired machine that has not answered yet, and the hub is still reading where it last worked; run the same command again in a moment`,
    remedy: 'run the same command again in a moment; if it repeats, tell the user: a paired machine may not be answering',
  };
  return {
    ok: false, code: 'groups_unreadable',
    error: `whether "${L}" is yours through a Task Group could not be judged — ${why}; run the same command again once`,
    remedy: 'run the same command again once; if it repeats, tell the user',
  };
}
/** row B-a64a (主开发 r9152 / r9159 / r9163, the browser profile lease part): A LEASE WHOSE TASK GROUPS CANNOT BE READ HAS A BOUND.
 *  The keeper counts it from the first judgement of THAT lease landing unreadable in this process (never from before a start); past
 *  UNREAD_BOUND_MS its holder is refused by its own closed code — at the resolve, at the act routes and on its channel (the
 *  mediator's pause: every call, reads too, no event forwarded) — the lease, its tab and its grant KEPT, never the words of a revoke.
 *  The window lease (lane bl-windows) carries its own code and constant: two doors, one idea, no shared file. */
const UNREAD_BOUND_MS = 60 * 1000;
/** → true once a lease's Task Groups have stood unread for the bound (`since` = the first unreadable judgement, ms) */
function pastUnreadBound(since, now) { return Number.isFinite(since) && Number.isFinite(now) && now - since >= UNREAD_BOUND_MS; }
const UNREAD_BOUND_CODE = 'groups_unread_bound';
/** the closed refusal past the bound — it tells an agent to stop asking: the lease works again by itself once the list reads */
function unreadBoundRefusal({ label = '', cause = null } = {}) {
  // 主开发 r12518 A2 (lane nl-mounts): a lease marked by a job's CAUSE is never told it «works again by itself»: the keeper's own re-read
  // leaves a stopped owner's lease undecided (its reader says «not live»), so that never happens — past the bound the cause's own
  // words and remedy stand, under the bound's closed code (the mediator's pause, the act routes and the resolve say the same)
  if (typeof cause === 'string' && cause) { const c = groupsUnreadableRefusal({ label, cause }); if (c.cause) return { ...c, code: UNREAD_BOUND_CODE }; }
  return {
    ok: false, code: UNREAD_BOUND_CODE,
    error: `whether "${label || 'this profile'}" is still yours through a Task Group could not be read for 60 s — its Task Group's folder could not be read; nothing was done; your lease is kept and works again by itself once it reads — do not try again until then`,
    remedy: 'do not run it again: the lease works again by itself once its Task Group list reads',
  };
}
/** lane grants-unify — «除了»: the user LEFT THIS CONVERSATION OUT of a Task Group's (or All agents') grant of the profile —
 *  refused BY NAME: the exception, and where the user lifts it; never another conversation or a group title. */
function exceptedRefusal({ label = '' } = {}) {
  const who = `"${label || 'this profile'}"`;
  return {
    ok: false, code: 'excepted',
    error: `the user left this conversation out of who can use ${who} (an exception under "Who can use it" in the Agent browser panel) — ask the user to lift the exception, or to add this conversation itself; or pick another profile. Never create a second profile with the same login.`,
    remedy: `ask the user: Agent browser panel → ${who} → Who can use it → Change… → lift the exception for this conversation`,
  };
}
/**
 * THE ADMISSION (§3 of the spec — the table): `K` = the asker's conversation (a helper's key = its parent's),
 * `taskIds` = the Task Groups it belongs to NOW (asked at every command), `groupsUnreadable` = that read threw.
 *   no record ⇒ not-found · ephemeral ⇒ its own conversation (`via:'own'`), anyone else not_attachable
 *   all / legacy ⇒ ok `via:'all'` · only: K listed ⇒ `via:'conversation'`; one of its Task Groups listed ⇒ `via:'task'`
 *   only, no hit, a Task Group row + an unreadable store ⇒ groups_unreadable · only, no hit ⇒ not_owner
 *   an owner shape this release cannot judge ⇒ not_owner (fail closed)
 * A PIN IS NEVER AN INPUT HERE — the user's pick wrote the list (keeper.setPin); ruling A (4)'s dated pin is gone.
 */
function mayAttach(profile, { browserKey, conversationKeys = null, taskIds = [], inheritedTaskIds = [], groupsUnreadable = false, nameOf = null, peer = null, forkOf = null } = {}) {   // row B-f7b2: + forkOf (a copy that waits: the conversation it was made from, for «left out» alone) · the chain's cure (B): + nameOf (the store's belted name door)   // lane lg-group-parents U3b: + the ancestors of taskIds
  if (!profile) return { ok: false, code: 'not-found', error: 'no such profile' };
  const K = parentKeyOf(String(browserKey || ''));
  // row B-98ea (lane lg-vault-file, 主开发 r6912 / r6919): a LINKED caller — `peer` = its link id, `conversationKeys` = the key that linked
  // VibeSpace states — is judged ONLY by that link's peer entries (src/grant-model.js admits, its two rules) and NEVER by the holder's own
  // browser key: the `unknown-caller` stand-in below would let an «All agents» row admit a linked holder
  const linked = peer !== null && peer !== undefined;
  const U = whoMayUse(profile);
  if (U.ephemeral) {
    if (!linked && K && U.who[0].id === K) return { ok: true, via: 'own' };
    return { ok: false, code: 'not_attachable', error: `"${profile.label}" is another conversation's own temporary browser — it is never shared` };
  }
  const rows = judgedRowsOf(profile);
  if (!rows) return { ok: false, code: 'not_owner', unknown: true, error: `profile "${profile.label}"'s "Who can use it" cannot be read by this release — ask the user to set it again (or to "All agents") in the Agent browser panel` };
  // THE ONE ADMISSION (src/grant-model.js admits) over the store's row: the asker by its conversation key(s) — the keeper
  // maps its browser key to them; one it cannot map is judged by its browser key itself (every conversation may ⇒ it may) —
  // and its live Task Groups, minus the members the user left out
  const keys = (Array.isArray(conversationKeys) ? conversationKeys : []).filter(Boolean).map(String);
  const v = (linked ? null : leftOutByKey(grantRowOf(profile), K, keys)) || GM.admits(rows, linked ? { peer, conversationKeys: keys } : { conversationKeys: keys.length ? keys : [K || 'unknown-caller'], groupIds: Array.isArray(taskIds) ? taskIds : [], inheritedGroupIds: Array.isArray(inheritedTaskIds) ? inheritedTaskIds : [], groupsUnreadable: !!groupsUnreadable, forkOf });
  if (v.ok) return v.via === 'peer' ? { ok: true, via: 'peer' } : v.via === 'everyone' ? { ok: true, via: 'all' } : v.via === 'conversation' ? { ok: true, via: 'conversation' } : { ok: true, via: 'task', taskId: v.entry.id, ...(v.inherited ? { inherited: true, through: GM.lineageWords(v, nameOf) } : {}) };   // the chain's cure (B): «through its parent Task Group X»
  if (v.code === 'groups_unreadable') return groupsUnreadableRefusal({ label: profile.label, cause: typeof groupsUnreadable === 'string' ? groupsUnreadable : null, why: GM.unreadWhy(v) || undefined });   // UNIT B (r12441 B4): the cause the route marked
  // the chain's cure (B): a refusal the lineage decided says so — an exception reached through a parent, a «仅本组» entry that held a child out
  const lw = [GM.lineageWords(v, nameOf), GM.copyWords(v, linked ? null : forkOf)].filter(Boolean).join('; '), withLw = (r) => (lw ? { ...r, error: `${r.error}; ${lw}`, ...(v.only ? { only: { kind: 'group', id: v.only.id } } : {}), ...(v.inherited ? { inherited: true } : {}) } : r);
  if (v.code === 'excepted') return withLw(exceptedRefusal({ label: profile.label }));
  if (v.code === 'unknown_shape') return { ok: false, code: 'not_owner', unknown: true, error: `profile "${profile.label}"'s "Who can use it" cannot be read by this release — ask the user to set it again (or to "All agents") in the Agent browser panel` };
  return withLw(notOwnerRefusal({ label: profile.label }));
}
/**
 * What the AGENT is told about a profile (`GET /api/agent/browser/profiles`, the CLI's `used by:` line): only whether
 * ITS conversation may use it and through what — never the list, never another conversation's key (the owner's
 * default 3, 2026-09-27: the names are the user's). → `{mode:'all'|'only', you, via:'all'|'conversation'|'task'|null,
 * unreadable?}`.
 */
function agentUseOf(p, facts = {}) {
  const U = whoMayUse(p);
  if (!U) return { mode: 'all', you: true, via: 'all' };
  const v = mayAttach(p, facts);
  // lane grants-unify: under All agents a conversation the user LEFT OUT is not "you" (it is told it was left out)
  if (U.mode === 'all') return v.ok ? { mode: 'all', you: true, via: 'all' } : { mode: 'all', you: false, via: null, ...(v.code === 'excepted' ? { excepted: true } : {}), ...(v.code === 'groups_unreadable' ? { unreadable: true } : {}) };
  if (v.ok) return { mode: 'only', you: true, via: v.via === 'task' ? 'task' : 'conversation', ...(v.through ? { through: v.through } : {}) };   // the chain's cure (B)
  if (v.code === 'groups_unreadable') return { mode: 'only', you: false, via: null, unreadable: true };
  if (v.code === 'excepted') return { mode: 'only', you: false, via: null, excepted: true };
  return { mode: 'only', you: false, via: null };
}
/** B-9584 U3 (主开发 r2767) — THE LAW: AN AGENT's VIEW OF A PROFILE IS MADE FROM WHAT AN AGENT MAY SEE, NEVER FROM THE RECORD MINUS WHAT IT
 *  MAY NOT. Every key an agent reads is a ROW here with its reason; a field the code writes that no row names never leaves (the census
 *  leg, scripts/test-browser-environment-dialog.mjs ⑥, feeds a record carrying every field the code writes through this view). NOT
 *  here, on purpose: owner / createdBy / scopeAt (the list's own; `scope` and `use` say what an agent may know of it), lastUsedAt /
 *  recordMine (the person's — browse yourself verify r1 H1), egress (the kept exit — the person's and the engine's), languageTold (the
 *  store's bookkeeping), proxyCredential / proxyLive / proxyLiveLogin (a login's name, the running road — B-8b87), grantUse (it names
 *  other conversations), environment (the person's place and the sites that may read it — B-9584 U3; a later unit that needs a shape
 *  here gives the modes only and the sites as a count, never a coordinate or a site). */
const AGENT_VIEW_ROWS = Object.freeze({
  id: 'the profile\'s id — the name every verb takes',
  label: 'its label — how the person and the agent name it',   // ui-words: a reason row of the agent view's census (never drawn on a page)
  dir: 'its data folder — the agent\'s own browser commands run there',
  provider: 'its browser provider (chromium, an engine) — which verbs apply',
  fingerprintSeed: 'its fingerprint seed — a launch fact the agent\'s driver reads',
  proxy: 'its proxy ADDRESS (the public view: never the login) — an agent needs where its traffic goes at most',
  proxyPasswordInProfile: 'a flag that its saved address still carries a password (the person moves it) — no secret',
  host: 'the paired machine it runs on, or none — where the agent\'s commands land',
  cdpPort: 'its fixed debugging port, if the person set one — a launch fact',
  allowedDomains: 'the sites it is limited to, if any — the agent must know what it may open',
  sharing: 'whether its conversations share it (owner / instance) — how a lease behaves',
  record: 'whether its screen is recorded — the agent is told it is filmed',
  lastChromiumMajor: 'the Chrome major it last ran — a build fact',
  lastBackend: 'the backend it last ran — a build fact',
  legacy: 'a pre-list record — how its sharing reads',
  defaultBackend: 'the backend it is for — which build a verb starts',
  lastSwitchAt: 'when its backend last switched — a build fact',
  exitVia: 'the paired computer its requests leave by, and how far (row B-1c15) — where its traffic goes, as the proxy says it',
  createdAt: 'when it was made',
  notes: 'the person\'s note on what it is for — written for its users',
  ephemeral: 'a conversation\'s own browser, not a named profile',
  browser: 'its build by KIND (a chrome path never — reduced below)',
  buildMissing: 'a build it cannot find, by KIND (a path never — reduced below)',
  kernelLive: 'an engine kernel\'s live fact (reduced below to the fact, never the keeper\'s bookkeeping)',
  lastVerbAt: 'when its browser last served a verb — the browser fact\'s pin_pending',
  verbBeforeAt: 'the verb before that — a daemon gone before this verb (B-346d)',
  renamedFrom: 'the paired machine it was renamed from — the agent\'s old name still resolves',
  mediated: 'the digest\'s derived fact: its CDP goes through the mediator',
  scope: 'what the list makes of it for agents (derived, never the list itself)',
  use: 'whether the ASKING conversation may use it (derived for that asker)',
});
/** B-9584 U3 follow (主开发 r2932 (2)) — ONE LEVEL DOWN: AN OBJECT ROW LEAVES BY ITS NAMED SUB-FIELDS, the rows' own law a level
 *  down: a sub-field the record gains reaches no agent until its shape here names it (the census leg feeds each a planted one). A row
 *  with no shape here passes a plain value only (a string, a number, a boolean, null); an object or a list on it never leaves. Kept
 *  inline so this file stays import-free (browser-builds.agentChoiceView / agentMissingView spell the same rules for their callers). */
const AGENT_VIEW_SHAPES = Object.freeze({
  // verify r1 (F5, lane browser-admin): a build's PATH never reaches an agent — a chrome file the user named is a fact by KIND only
  // (versions cross, paths do not); an engine plugin's id is a public name
  browser: (v) => (v.kind === 'build' ? { kind: 'build', version: v.version } : v.kind === 'path' ? { kind: 'path' } : v.kind === 'plugin' ? { kind: 'plugin', id: v.id } : v.kind === 'default' ? { kind: 'default' } : null),
  // a vanished build is named by kind too: a build's version, never a named file's path
  buildMissing: (v) => ({ kind: v.kind == null ? null : v.kind, what: v.kind === 'path' || v.what == null ? null : v.what, code: v.code == null ? null : v.code, at: v.at == null ? null : v.at }),
  exitVia: (v) => ({ host: v.host, reach: v.reach }),
  renamedFrom: (v) => ({ host: v.host == null ? null : v.host, at: v.at == null ? null : v.at }),
  allowedDomains: (v) => (Array.isArray(v) ? v.filter((d) => typeof d === 'string') : null),
  // B-cf42: the kernel's fact, never the keeper's own bookkeeping (filed, at, the notice id)
  kernelLive: (v) => ({ engine: v.engine, version: v.version, why: v.why, probe: v.probe, live: v.live }),
});
/** r2932 (2): a row's value as an agent may see it — `undefined` = it does not leave. */
function agentRowValue(k, v) {
  if (v === undefined || v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
  const shape = typeof v === 'object' && Object.prototype.hasOwnProperty.call(AGENT_VIEW_SHAPES, k) ? AGENT_VIEW_SHAPES[k] : null;
  return shape ? shape(v) : undefined;
}
/** row B-1c15: a profile's row for whoever is not the person, on a route that is the person's (a server without a sign-in answers an agent's token there): without the paired computer that it goes out by, its name and whether it is there */
const withoutExit = (p) => { if (!p || typeof p !== 'object') return p; const out = { ...p }; for (const k of ['exitVia', 'exitName', 'exitLive']) delete out[k]; return out; };
/** A digest row as an agent may see it: ONLY the rows of AGENT_VIEW_ROWS, from the record's public view and the digest's own
 *  derived fields (`extra`: mediated), each through its shape (one level down), PLUS `scope` and `use` for the asking conversation. */
function agentProfileView(p, facts = {}, extra = {}) {
  if (!p) return null;
  const pub = publicProfileView(p), ex = extra && typeof extra === 'object' ? extra : {};
  const out = {};
  for (const k of Object.keys(AGENT_VIEW_ROWS)) {
    if (k === 'scope' || k === 'use') continue;   // derived below, for this asker
    const from = Object.prototype.hasOwnProperty.call(ex, k) ? ex : Object.prototype.hasOwnProperty.call(pub, k) ? pub : null;
    if (!from) continue;
    const v = agentRowValue(k, from[k]);   // r2932 (2): one level down — an object row by its named sub-fields (AGENT_VIEW_SHAPES)
    if (v !== undefined || from[k] === undefined) out[k] = v;
  }
  out.scope = scopeOf(p);
  out.use = agentUseOf(p, facts);
  const no = out.use.you && typeof facts.exitNo === 'function' ? facts.exitNo(p.id) : false;
  if (!out.use.you || no) delete out.exitVia;   // row B-1c15: which computer it goes out by is told to whom may go out by it (vibespace-exit lists no other either); the refusal of one that may use the profile alone names it
  if (no === true) out.use = { ...out.use, you: false, via: null, computer: true };   // row B-1c15: its own list has this conversation, the computer it goes out by lends it nothing (the keeper's exitRefuses)
  return out;
}
/**
 * A CONVERSATION ON ANOTHER MACHINE NEVER USES A PROFILE (identity verify r2, 2026-09-28): a profile's browser runs on
 * THIS machine and a lease reaches it over the hub's loopback CDP url, which an ssh host or a paired device cannot see
 * — so a remote session's `use` used to take a lease, launch the hub's Chrome and hand a `ws://127.0.0.1:…` of the hub
 * to the other machine, and the user's pin / attach for it wrote its key into "Who can use it" (the same key the PATCH
 * refuses and the picker never offers). ONE refusal, spelled here; the keeper asks it at the ONE admission (`attach`)
 * and at the ONE add (`addConversation`); a remote session keeps its own browser on its machine (rung H).
 */
function remoteSessionRefusal({ label = '' } = {}) {
  return {
    ok: false, code: 'remote_session',
    error: `this conversation runs on another machine — "${label || 'this profile'}"'s browser runs on the VibeSpace machine and a conversation elsewhere cannot reach it; it keeps its own browser on its machine`,
    remedy: 'run the browser commands from a conversation on the VibeSpace machine, or ask the user to open the site there',
  };
}
/** Is this lease / holder / claim / grant row the asking conversation's own (its parent key, a helper's included)? */
function ownRow(row, myKey) { const K = parentKeyOf(String(myKey || '')); return !!K && !!row && parentKeyOf(String(row.browserKey || '')) === K; }
/** A lease row as an AGENT may see it (B-325a, the owner's default 3): its own rows whole; another conversation's row
 *  reduced to what the count needs — the profile, whether it is mediated / a managed ephemeral — never its key, its webui
 *  session id, its handle, its tab or its label (a managed ephemeral's label names the conversation). */
function agentLeaseRow(l, myKey) {
  if (!l) return null;
  // BROWSE YOURSELF verify r1 (H1): the USER's own holder row is never an agent's to read — not even as a count (whether he
  // browses, drives or is away is his fact); every agent answer is byte-identical with and without him
  if (l.human === true || /^hu-[0-9a-f]{8}$/.test(String(l.browserKey || ''))) return null;
  if (ownRow(l, myKey)) return { ...l };
  // r3: another conversation's EPHEMERAL browser is its own record — its id names nothing an agent may act on (no handle,
  // no `use`), and it keyed the digest's `browsers` map to that conversation's pid + namespace; the count needs no id
  if (l.ephemeral) return { ephemeral: true, other: true };
  return { profileId: l.profileId, mediated: !!l.mediated, other: true };
}
/**
 * A browser RECORD as an agent may see it (identity verify r3, 2026-09-28 — the digest's `browsers` map rode WHOLE:
 * every record's pid, daemon namespace (`vs-<key>` = a conversation's bs-session id), socket dir, directory, launch env
 * and `startedBy: "attach <key>"`, another conversation's managed ephemeral records included): the STATE facts only —
 * the CLI reads `state`, the strip `live` / `startedAt` / `endedAt` / `stoppedBy` / `lastError` / `closed.code`. `own`
 * keeps the pid (a conversation's own browser, its helpers' — `status` prints it).
 */
function agentBrowserView(rec, { own = false } = {}) {
  if (!rec || typeof rec !== 'object') return null;
  const closed = rec.closed && typeof rec.closed === 'object' ? { code: rec.closed.code || null, at: Number(rec.closed.at) || 0, ...(rec.closed.unstable ? { unstable: true } : {}) } : null;
  return { profileId: rec.profileId, state: rec.state, startedAt: rec.startedAt || 0, endedAt: rec.endedAt || null, lastError: rec.lastError || null, stoppedBy: rec.stoppedBy || null,
    closed, adopted: !!rec.adoptedAt, external: !!rec.external, hostId: rec.hostId || null, browserLost: !!rec.browserLost, live: rec.live && typeof rec.live === 'object' ? { ...rec.live } : null,
    ...(own && Number.isInteger(rec.pid) ? { pid: rec.pid } : {}) };
}
/**
 * THE DIGEST AS AN AGENT MAY SEE IT (identity verify r2, 2026-09-28 — the `backend` GET of a profile the asker may NOT
 * use answered every other conversation's lease row, key + webui id; the `profiles` digest did for every profile):
 * every profile through `agentProfileView`; `leases` / the mediator's `grants` through `agentLeaseRow`; `ephemerals`
 * = the asker's own browsers (its helpers' included) + a COUNT of the others; a blocked claim of another conversation
 * without its key / session id; `pins` = the asker's own (lane browser-windows: the digest's `drivers` went with the
 * retired drive claim — no conversation's key is relayed to another any more). `profileOf(id)` = the keeper's
 * record (the digest row is a view). Pure over the digest object; never mutates it.
 */
function agentDigestView(d, facts = {}, profileOf = () => null) {
  const me = facts.browserKey;
  const out = { ...(d || {}) };
  out.profiles = (d && Array.isArray(d.profiles) ? d.profiles : []).map((row) => agentProfileView(profileOf(row.id) || row, facts, { mediated: row.mediated }));
  out.leases = (d && Array.isArray(d.leases) ? d.leases : []).map((l) => agentLeaseRow(l, me)).filter(Boolean);
  const eph = d && Array.isArray(d.ephemerals) ? d.ephemerals : [];
  out.ephemerals = eph.filter((e) => ownRow(e, me)).map((e) => ({ ...e }));
  out.ephemeralsOthers = eph.length - out.ephemerals.length;
  // r3: the `browsers` map — a NAMED profile's record reduced to its state; an ephemeral record only when it is the
  // asker's own (its helpers' too), judged by the record the keeper holds (`profileOf`) or by the digest's own ephemeral rows
  if (d && d.browsers && typeof d.browsers === 'object') {
    const ownEph = new Set(eph.filter((e) => ownRow(e, me)).map((e) => e.profileId));
    const otherEph = new Set(eph.filter((e) => !ownRow(e, me)).map((e) => e.profileId));
    out.browsers = {};
    for (const [id, rec] of Object.entries(d.browsers)) {
      const p = profileOf(id);
      const isEph = p ? isEphemeralProfile(p) : otherEph.has(id) || ownEph.has(id);
      const own = ownEph.has(id) || !!(p && isEphemeralProfile(p) && me && parentKeyOf(String(p.owner.id)) === parentKeyOf(String(me)));
      if (isEph && !own) continue;
      out.browsers[id] = agentBrowserView(rec, { own });
    }
  }
  out.blocked = (d && Array.isArray(d.blocked) ? d.blocked : []).map((b) => (ownRow(b, me) ? { ...b } : (({ browserKey, sessionId, ...rest }) => ({ ...rest, other: true }))(b)));
  const med = d && d.mediation && typeof d.mediation === 'object' ? d.mediation : null;
  if (med) out.mediation = { ...med, grants: (Array.isArray(med.grants) ? med.grants : []).map((g) => agentLeaseRow(g, me)).filter(Boolean) };
  out.pins = me && d && d.pins && d.pins[me] ? { [me]: d.pins[me] } : {};
  return out;
}
/**
 * THE SERVER BELT (identity verify r3, 2026-09-28 — round 1 stripped one agent route, round 2 found four more raw
 * answers; a class that returns round after round gets a BELT, not a fifth example). `agentAnswerView` is what the
 * `/api/agent/browser/*` router runs over EVERY body before `res.json` — a route written raw tomorrow still cannot name
 * another conversation: every browser key in any string (`bk-xxxxxxxx`, a helper's `bk-xxxxxxxx.N`, a `vs-bk-…`
 * namespace, an `attach bk-…` line) whose conversation is not the asker's is masked `bk-********`; every other live
 * session's webui id / conversation id (`foreign.ids`) is masked `[another conversation]`; every other conversation's
 * browser pid (`foreign.pids`) becomes null. A string the asker itself SENT (`echoes`: a handle it named, a profile ref)
 * is left as it wrote it — an echo is not a disclosure. NO EXCEPTION (lane browser-windows, 2026-10-01): `$.drivers` — who
 * drove each shared browser, by key, so a `browser_busy` could be relayed — went with the retired drive claim;
 * `BELT_EXCEPTIONS` is empty and the census pins that. Pure: never mutates the body; a non-object body is returned as is.
 */
const BELT_EXCEPTIONS = Object.freeze([]);
// identity verify r4 (2026-09-28): NO word boundaries and NO case — `trace_bk-…`, `xbk-…`, `bk-…f` (a 9th hex digit) and
// `BK-…` slipped the old `\bbk-[0-9a-f]{8}\b`; a key-shaped run anywhere in a string is masked (over-masking is safe)
const KEY_IN_TEXT_RE = /bk-[0-9a-f]{8}(?:\.\d{1,4})?/gi;
// BROWSE YOURSELF verify r1 + the .197 integration: the user's `hu-` key with r4's edges closed too (no word boundary,
// no case) — a key-shaped run anywhere in a string is masked
const HUMAN_KEY_IN_TEXT_RE = /hu-[0-9a-f]{8}/gi;
const MASKED_KEY = 'bk-********';
const MASKED_ID = '[another conversation]';
/** r4: the belt's depth ceiling — a subtree deeper than this is DROPPED (null), never returned unjudged. */
const BELT_MAX_DEPTH = 64;
const escapeRe = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Every string leaf of the given values (a request's body / query / params) — what the asker itself said. */
function echoesOf(...sources) {
  const out = new Set();
  const walk = (v, depth) => {
    if (depth > 6 || v === null || v === undefined) return;
    if (typeof v === 'string') { if (v) out.add(v); return; }
    if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return; }
    if (typeof v === 'object') for (const x of Object.values(v)) walk(x, depth + 1);
  };
  for (const s of sources) walk(s, 0);
  return out;
}
function agentAnswerView(body, { me = null, foreign = null, echoes = null } = {}) {
  const K = parentKeyOf(String(me || '')).toLowerCase();
  const ids = foreign && foreign.ids instanceof Set ? foreign.ids : new Set(Array.isArray(foreign && foreign.ids) ? foreign.ids : []);
  const pids = foreign && foreign.pids instanceof Set ? foreign.pids : new Set(Array.isArray(foreign && foreign.pids) ? foreign.pids : []);
  const said = echoes instanceof Set ? echoes : new Set(Array.isArray(echoes) ? echoes : []);
  // r4: ONE alternation over every id long enough to be nobody else's (≥ 8) that the asker did not say — one pass per
  // string, whatever its length (the old per-id `includes` loop needed a 64 KiB cut-off that returned a long string RAW)
  const longIds = [...ids].filter((id) => typeof id === 'string' && id.length >= 8 && !said.has(id));
  const IDS_RE = longIds.length ? new RegExp(longIds.map(escapeRe).join('|'), 'g') : null;
  const maskText = (s) => {
    if (ids.has(s) && !said.has(s)) return MASKED_ID; // the whole leaf is another session's id
    let t = s.replace(KEY_IN_TEXT_RE, (m) => (K && parentKeyOf(m.toLowerCase()) === K ? m : said.has(m) ? m : MASKED_KEY));
    t = t.replace(HUMAN_KEY_IN_TEXT_RE, (m) => (said.has(m) ? m : MASKED_KEY)); // BROWSE YOURSELF verify r1: the user's key is nobody's to read (a proposal's reason, a raw route tomorrow)
    if (IDS_RE) t = t.replace(IDS_RE, MASKED_ID); // inside a sentence / a path
    return t;
  };
  const walk = (v, depth) => {
    if (depth > BELT_MAX_DEPTH) return null; // r4: fail closed — never a subtree returned unjudged
    if (typeof v === 'string') return v ? maskText(v) : v;
    if (typeof v === 'number') return pids.has(v) ? null : v;
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map((x) => walk(x, depth + 1));
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      // r4: an object KEY is a string too (a map keyed by a conversation's key or webui id); two keys masking to one
      // spelling are told apart by a counter so nothing is silently dropped
      let mk = maskText(k);
      if (mk !== k) { let n = 2; const base = mk; while (Object.prototype.hasOwnProperty.call(out, mk)) mk = `${base}#${n++}`; }
      out[mk] = depth === 0 && BELT_EXCEPTIONS.includes(k) ? x : walk(x, depth + 1);
    }
    return out;
  };
  return walk(body, 0);
}
/**
 * THE WHOLE-LIST RULE (mirror-193): the stamp of what a reader READ — one sorted JSON line per row (`["s", key]` /
 * `["t", id]`) plus the mode line `["m", "all"|"only"|"unknown"]`, joined by `\n` (channel-filter's grainStamp shape).
 * A helper's key reads as its parent's (the same stamp), the order a list is drawn in is not a change.
 */
function useStamp(p) {
  const U = whoMayUse(p) || { mode: 'unknown' };
  const lines = [JSON.stringify(['m', U.mode === 'all' ? 'all' : U.mode === 'only' ? 'only' : 'unknown'])];
  for (const w of U.mode === 'only' ? U.who : U.mode === 'all' ? (U.kept || []) : []) for (const l of WR.whoRowAs(w, 'stamp')) lines.push(JSON.stringify(l));   // 主开发 r7813: THE ONE MAP — a row's lines (a group's «仅本组» line rides; two linked VibeSpaces made ONE stamp before it)
  for (const w of U.except || []) lines.push(JSON.stringify(['x', WR.whoRowAs(w, 'key')]));   // lane grants-unify: an exception is a fact of the list (its key from THE ONE MAP, r7813)
  return lines.sort().join('\n');
}
/** The write's verdict on its base: absent = the hub's own writer, null = a body that says none (the keeper asks what it would give, src/grant-save.js); the stamp of the list as it stands NOW = ok;
 *  anything else is refused `list-changed`, naming the rows that differ (`session:<key>` / `task:<id>` / `mode:<m>`). */
function useBaseVerdict(profile, base) {
  if (base === undefined || base === null) return { ok: true };
  if (typeof base !== 'string') return { ok: false, code: 'bad-request', error: 'base must be the stamp the reader was given (a string)' };
  const now = useStamp(profile);
  if (now === base) return { ok: true };
  const NAMES = { s: 'session', t: 'task', m: 'mode', x: 'except', o: 'only', p: 'peer' };   // 主开发 r7853 (2): + a linked VibeSpace's line (THE ONE MAP's stamp) — a list changed by a linked tick names it   // lane lg-group-parents: + a group's «仅本组»
  const keysOf = (stamp) => new Set(String(stamp).split('\n').map((l) => { try { const v = JSON.parse(l); return Array.isArray(v) && NAMES[v[0]] ? NAMES[v[0]] + ':' + v[1] : null; } catch { return null; } }).filter(Boolean));
  const was = keysOf(base), is = keysOf(now);
  return {
    ok: false, code: 'list-changed',
    error: 'who can use this profile changed since it was read — read it again and save again (nothing was written)',
    added: [...is].filter((k) => !was.has(k)), removed: [...was].filter((k) => !is.has(k)),
  };
}
/** A conversation's key in a `use` body / the panel: its browser key, or `cid:<conversation id>` for one that has none
 *  yet (lane grants-unify: the store names conversations by their id; the panel and the PATCH still speak keys). */
const isUseKey = (k) => isBrowserKey(k) || (/^cid:/.test(String(k)) && GM.CONVERSATION_KEY_RE.test(String(k).slice(4)));
/**
 * The SHAPE of a `use` body (the panel's Save, PATCH /api/browser/profiles/:id) — PURE, before anything is resolved:
 *   {mode:'all'[, who][, except]} | {mode:'only', who:[{kind:'task', id} | {kind:'session', key:'bk-…'|'cid:…'} |
 *   {kind:'session', session:'<webui id>'}][, except:[the same kinds]]}
 * `all` may carry the rows it KEEPS (All agents beside picked rows — restored when All is taken away; empty is fine);
 * `except` (lane grants-unify — «除了») = the members left out of the picked Task Groups / All agents.
 * → `{ok, mode, rows, except}` (rows as given, kind-checked) | a typed refusal (bad-request / empty_list / too_many).
 */
function useShapeVerdict(use) {
  const bad = (error) => ({ ok: false, code: 'bad-request', error });
  if (!use || typeof use !== 'object' || Array.isArray(use)) return bad('`use` must be {mode:"all"} or {mode:"only", who:[…]}');
  if (use.mode !== 'only' && use.mode !== 'all') return bad(`use.mode "${String(use.mode)}" is not a value — one of all, only`);
  const rowOf = (r, what) => {
    if (!r || typeof r !== 'object') return { error: `every row of use.${what} is {kind:"task", id} or {kind:"session", key|session}` };
    if (r.kind === 'task') { const id = String(r.id == null ? '' : r.id); if (!TASK_ID_RE.test(id)) return { error: `task id ${JSON.stringify(r.id)} is not an id` }; return { row: { kind: 'task', id, ...(what !== 'except' && (r.only === true || r.only === false) ? { only: r.only } : {}) } }; }   // lane lg-group-parents U5b: «仅本组» (true) / switched off (false) rides a picked group
    // row B-98ea lane A (主开发 r6995): A LINKED VIBESPACE's row — «All conversations of ‹B›» (of:'everyone'); unit 3 (主开发 r11081): or ONE
    // conversation of it by the key that instance states (of:'conversation', its name as that instance said it), allowed or left out
    if (r.kind === 'peer') {
      const peer = String(r.peer == null ? '' : r.peer);
      if (!GM.PEER_LINK_RE.test(peer)) return { error: 'a linked VibeSpace\'s row is {kind:"peer", peer:"pl-<8 hex>", of:"everyone"|"conversation"[, key]}' };
      if (r.of === 'conversation') {
        const key = String(r.key == null ? '' : r.key);
        if (!GM.CONVERSATION_KEY_RE.test(key) || /^webui:/.test(key)) return { error: 'that conversation of the linked VibeSpace has no lasting id there yet — it can be chosen once it asks again' };
        const name = typeof r.name === 'string' ? r.name.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
        return { row: { kind: 'peer', peer, of: 'conversation', key, ...(name ? { name } : {}) } };
      }
      if (what === 'except') return { error: 'a linked VibeSpace is left out one conversation at a time — untick «All conversations» instead' };
      if (r.of !== 'everyone') return { error: 'a linked VibeSpace\'s row is {kind:"peer", peer:"pl-<8 hex>", of:"everyone"|"conversation"[, key]}' };
      return { row: { kind: 'peer', peer, of: 'everyone' } };
    }
    if (r.kind === 'session') {
      if (typeof r.session === 'string' && r.session && r.key === undefined) return { row: { kind: 'session', session: r.session } };
      const raw = String(r.key == null ? '' : r.key);
      const k = /^cid:/.test(raw) ? raw : parentKeyOf(raw);
      if (!isUseKey(k)) return { error: `session key ${JSON.stringify(r.key)} is not a conversation's browser key` };
      return { row: { kind: 'session', key: k } };
    }
    return { error: `row kind ${JSON.stringify(r.kind)} is not a value — one of ${WHO_KINDS.join(', ')}${r.kind === 'everyone' ? (what === 'except' ? ' (All agents can never be left out)' : ' (All agents is mode "all")') : ''}` };
  };
  const listOf = (list, what) => {
    const out = [];
    for (const r of list) { const x = rowOf(r, what); if (x.error) return { error: x.error }; out.push(x.row); }
    return { rows: out };
  };
  let except = [];
  if (use.except !== undefined && use.except !== null) {
    if (!Array.isArray(use.except)) return bad('use.except must be a list of conversations and Task Groups');
    if (use.except.length > WHO_MAX * 4) return { ok: false, code: 'too_many', error: `at most ${WHO_MAX} exceptions` };
    const x = listOf(use.except, 'except');
    if (x.error) return bad(x.error);
    except = x.rows;
  }
  if (use.mode === 'all' && (use.who === undefined || use.who === null)) return { ok: true, mode: 'all', rows: [], except };
  if (!Array.isArray(use.who)) return bad('use.who must be a list of conversations and Task Groups');
  if (!use.who.length && use.mode === 'only') return { ok: false, code: 'empty_list', error: 'Pick at least one conversation or Task Group, or choose All agents' };
  if (use.who.length > WHO_MAX * 4) return { ok: false, code: 'too_many', error: `at most ${WHO_MAX} conversations and Task Groups` };
  const w = listOf(use.who, 'who');
  if (w.error) return bad(w.error);
  return { ok: true, mode: use.mode, rows: w.rows, except };
}
/**
 * THE WRITE'S VERDICT on the rows (after the route resolved every picked live session to its key — a `session` row
 * still unresolved here is refused): a task id the store does not list is refused `unknown_task` unless it is already
 * in the list (a KEPT dead row); a key must be in the current list, carried by a live session, the profile's
 * `createdBy`, or a lease / pin holder of THIS profile (`knownKey`) — else `unknown_conversation`; then dedup (a
 * helper's key → its conversation's) and the cap. The legacy and ephemeral records have no list.
 * lane grants-unify: the answer is THE ROW the ONE writer stores (`{to, except}` in the grant model's spelling — a
 * browser key mapped to its conversation through the list as read, else `conversationOf(key)`; a `cid:` key is its
 * conversation); a member both picked and left out ⇒ `except_conflicts`.
 * → `{ok, row, now}` | a typed refusal.
 */
function usePatchVerdict({ profile, use, knownTask = () => false, knownKey = () => false, conversationOf = () => null } = {}) {
  if (!profile) return { ok: false, code: 'not-found', error: 'no such profile' };
  if (isEphemeralProfile(profile)) return { ok: false, code: 'not_editable', error: `"${profile.label}" is a conversation's own temporary browser — it has no "Who can use it"` };
  if (profile.legacy) return { ok: false, code: 'bad-request', error: 'the legacy shared profile is always usable by every conversation — adopt it as a new profile to keep it to some' };
  const sv = useShapeVerdict(use);
  if (!sv.ok) return sv;
  const cur = whoMayUse(profile) || { mode: 'unknown' };
  const curRows = [...(cur.who || []), ...(cur.kept || []), ...(cur.except || [])];
  const had = new Set(curRows.map((w) => WR.whoRowAs(w, 'key')));   // 主开发 r7813: THE ONE MAP's keys (every linked VibeSpace's row was «peer:undefined» here)
  const convOfCur = new Map(curRows.filter((w) => w.kind === 'session' && w.conversationKey).map((w) => [w.id, w.conversationKey]));
  const entryOf = (r) => {
    if (r.kind === 'peer') {   // row B-98ea lane A: the store's write judges it again (unit 3: one conversation by its key, with the name that instance gave)
      if (r.of === 'conversation') return { entry: { kind: 'peer', peer: r.peer, of: 'conversation', key: r.key, ...(r.name ? { name: r.name } : {}) }, wire: { kind: 'peer', peer: r.peer, of: 'conversation', key: r.key, ...(r.name ? { name: r.name } : {}) } };
      return { entry: { kind: 'peer', peer: r.peer, of: 'everyone' }, wire: { kind: 'peer', peer: r.peer, of: 'everyone' } };
    }
    if (r.kind === 'task') {
      // `knownTask` answers true / false — or a REFUSAL of its own (lane bl-windows: the Task Groups store held unread — the hold's
      // words, a value through this pure verdict, never a throw out of its callback)
      const known = had.has(WR.whoRowAs({ kind: 'task', id: r.id }, 'key')) ? true : knownTask(r.id);
      if (known && typeof known === 'object') { if (known.refusal) return { refusal: { ...known.refusal, ok: false, taskId: r.id } }; return { refusal: { ok: false, code: 'unknown_task', error: `there is no Task Group ${r.id}`, taskId: r.id } }; }   // any other object is no «known»
      if (!known) return { refusal: { ok: false, code: 'unknown_task', error: `there is no Task Group ${r.id}`, taskId: r.id } };
      return { entry: { kind: 'group', id: r.id, ...(r.only === true || r.only === false ? { only: r.only } : {}) }, wire: { kind: 'task', id: r.id, ...(r.only === true ? { only: true } : {}) } };   // lane lg-group-parents U5b: the ONE writer widens only on an explicit false
    }
    if (r.session !== undefined) return { refusal: { ok: false, code: 'bad-request', error: 'a picked session must be resolved to its conversation before the list is written' } };
    if (!had.has(WR.whoRowAs({ kind: 'session', key: r.key }, 'key')) && !knownKey(r.key)) return { refusal: { ok: false, code: 'unknown_conversation', error: `${r.key} is not a conversation this profile knows (not in its list, not running, not the one that made it, not using it)`, key: r.key } };
    let key = /^cid:/.test(r.key) ? r.key.slice(4) : (convOfCur.get(r.key) || null);
    if (!key) { try { key = conversationOf(r.key) || null; } catch { key = null; } }
    if (!key || !GM.CONVERSATION_KEY_RE.test(String(key))) return { refusal: { ok: false, code: 'unknown_conversation', error: `${r.key} names no conversation this release can find — pick it again from the list`, key: r.key } };
    return { entry: { kind: 'conversation', key: String(key) }, wire: { kind: 'session', id: r.key } };
  };
  const build = (list) => {
    const out = [], wire = [], seen = new Set();
    for (const r of list) {
      const x = entryOf(r);
      if (x.refusal) return { refusal: x.refusal };
      const k = GM.principalKey(x.entry);
      if (seen.has(k)) continue;
      seen.add(k); out.push(x.entry); wire.push(x.wire);
    }
    return { out, wire };
  };
  const who = build(sv.rows);
  if (who.refusal) return who.refusal;
  const ex = build(sv.except || []);
  if (ex.refusal) return ex.refusal;
  const kept = (profile.grantUse && profile.grantUse.places) || [];   // row B-5418: a list with nobody by name on it is still somebody's where a team is on it; written back as it is, for a list that is emptied is emptied whole
  if (!who.out.length && !kept.length && sv.mode === 'only') return { ok: false, code: 'empty_list', error: 'Pick at least one conversation or Task Group, or choose All agents' };
  if (who.out.length > WHO_MAX) return { ok: false, code: 'too_many', error: `at most ${WHO_MAX} conversations and Task Groups (${who.out.length} were sent)` };
  if (ex.out.length > WHO_MAX) return { ok: false, code: 'too_many', error: `at most ${WHO_MAX} exceptions (${ex.out.length} were sent)` };
  const picked = new Set(who.out.map(GM.principalKey));
  const clash = ex.out.find((e) => picked.has(GM.principalKey(e)));
  if (clash) return { ok: false, code: 'except_conflicts', error: 'a conversation or Task Group cannot be both picked and left out — its own place in the list already counts' };
  // ALL AGENTS beside picked rows: every conversation may; the rows are KEPT for when All is taken away
  if (sv.mode === 'all') return { ok: true, row: { to: [{ kind: 'everyone' }, ...who.out], except: ex.out }, now: { mode: 'all', ...(who.wire.length ? { kept: who.wire } : {}) } };
  return { ok: true, row: { to: who.out.length ? who.out : kept, except: ex.out }, now: { mode: 'only', who: who.wire } };
}
/** what a refusal of onListRefuses (src/server/browser-keeper.js) says to the person's page beside its code */
const refusalSays = (no) => ({ ...(no.group ? { group: no.group } : {}), ...(no.under ? { under: true } : {}), ...(no.computer ? { computer: no.computer } : {}), ...(no.oldWay ? { oldWay: true } : {}) });
/** THE PICK WRITES THE LIST: the row a user's pick of this profile for conversation `conversationKey` leaves — the list
 *  plus that conversation (and, lane grants-unify, without it among the exceptions — the user's own pick lifts it), or
 *  null when nothing needs writing (every conversation may, it is already listed, the record has no list / an unreadable
 *  one). */
function rowWithConversation(profile, conversationKey) { return rowWithEntry(profile, { kind: 'conversation', key: String(conversationKey || '') }, conversationKey); }
/** …with `entry` on it: that conversation, or (row B-5418, an ask answered in For you) the place in a team by which it gets the profile; its exception is lifted in both cases */
function rowWithEntry(profile, entry, conversationKey) {
  const U = whoMayUse(profile);
  if (!U || U.ephemeral || profile.legacy || U.mode === 'unknown') return null;
  const K = String(conversationKey || '');
  if (!GM.CONVERSATION_KEY_RE.test(K)) return null;
  const row = grantRowOf(profile);
  if (!row) return null;
  const excepted = row.except.some((e) => e.kind === 'conversation' && e.key === K);
  if (U.mode === 'all' && !excepted) return null;
  const key = GM.principalKey(entry), of = (l) => (l || []).find((e) => GM.principalKey(e) === key), stands = of(profile.grantUse.to) || of(profile.grantUse.places), has = !!stands && !(entry.keeps && !stands.keeps);
  if (!excepted && has) return null;
  const names = new Map([...(profile.grantUse.to || []), ...(profile.grantUse.except || [])].filter((e) => e && e.kind === 'peer' && e.name).map((e) => [GM.principalKey(e), e.name])), as = (e) => (names.has(GM.principalKey(e)) ? { ...e, name: names.get(GM.principalKey(e)) } : e);   // (a linked VibeSpace's conversation keeps the name that instance gave it: nobody here could say it again)
  return { to: (has && of(row.to) ? row.to : [...row.to.filter((e) => GM.principalKey(e) !== key), entry]).map(as), except: row.except.filter((e) => !(e.kind === 'conversation' && e.key === K)).map(as) };
}
/** The `owner` field a NEW record still carries (lane grants-unify: the record's pre-unify field — kept so a downgrade
 *  reads something sane; never read by this release): `instance`, or a non-empty list handed in, normalized. The grant
 *  itself is the store's row (`rowForCreate` / the PATCH's `usePatchVerdict`). */
function ownerForWrite(owner) {
  if (!owner || typeof owner !== 'object' || owner.kind === 'instance') return { kind: 'instance', id: null };
  const who = owner.kind === 'only' ? normalizeWho(owner.who) : (owner.kind === 'session' || owner.kind === 'task') ? normalizeWho([owner]) : [];
  return who.length ? { kind: 'only', who } : { kind: 'instance', id: null };
}
/** The row a CREATE writes when no `use` was chosen (lane grants-unify): every conversation — or, from a caller that
 *  still hands an `owner` (the pre-list `session` / `task` singles, a list), that owner mapped as the migration maps it. */
function rowForCreate(owner, { conversationOf = () => null } = {}) {
  if (!owner || typeof owner !== 'object' || owner.kind === 'instance') return { to: [{ kind: 'everyone' }], except: [] };
  const m = GM.fromBrowserOwner({ owner }, { resolveBrowserKey: conversationOf });   // THE ONE spelling (verify F6): a key no conversation answers for stands for itself — never everyone
  return m && Array.isArray(m.to) && m.to.length ? { to: m.to, except: [] } : { to: [{ kind: 'everyone' }], except: [] };
}
/**
 * The migration `2026-09-browser-profiles-all-conversations` (PURE over the registry document): every NAMED record that
 * is not legacy and not ephemeral and is owned by ONE conversation (kind 'session') becomes {kind:'instance'}, the old
 * owner kept as `createdBy`. HOW "explicitly only this conversation" is told: it cannot have been — before this ruling
 * `new --sharing` took owner|instance (the P6 mediation knob) and 'owner' was ALSO the default, so no record carries an
 * explicit "only this conversation"; every session-owned record was made by an agent's `new`/`--adopt` or the card's
 * adopt. A task-owned record (nothing ever created one) is an explicit Task-Group scope and is left alone. Idempotent:
 * a second pass finds nothing. → `{migrated:[{id,label,from}], kept:[{id,label,why}]}` (the doc is reshaped IN PLACE).
 */
function migrateScopeAll(doc) {
  const out = { migrated: [], kept: [] };
  const list = doc && Array.isArray(doc.profiles) ? doc.profiles : [];
  for (const p of list) {
    if (!p || typeof p !== 'object' || !isProfileId(p.id)) continue;
    if (p.ephemeral) { out.kept.push({ id: p.id, label: p.label, why: 'ephemeral (its conversation\'s own)' }); continue; }
    if (p.legacy) { out.kept.push({ id: p.id, label: p.label, why: 'legacy (already every conversation)' }); continue; }
    const o = p.owner && typeof p.owner === 'object' ? p.owner : null;
    if (!o || o.kind === 'instance') { if (!o) p.owner = { kind: 'instance', id: null }; out.kept.push({ id: p.id, label: p.label, why: 'already every conversation' }); continue; }
    if (o.kind !== 'session') { out.kept.push({ id: p.id, label: p.label, why: `owner kind ${o.kind} (an explicit scope)` }); continue; }
    const from = o.id == null ? null : String(o.id);
    p.owner = { kind: 'instance', id: null };
    if (!p.createdBy && from && isBrowserKey(parentKeyOf(from))) p.createdBy = parentKeyOf(from);
    out.migrated.push({ id: p.id, label: p.label, from });
  }
  return out;
}

/**
 * The migration `2026-09-browser-profiles-who-list` (PURE over the registry document, idempotent; the doc is reshaped IN
 * PLACE): "Who can use it" becomes a LIST.
 *   1. every NAMED record (not legacy, not ephemeral) whose owner is the pre-list single shape — `{kind:'session', id}`
 *      ⇒ `{kind:'only', who:[{kind:'session', id: parentKeyOf(id)}]}`, `{kind:'task', id}` ⇒ `{kind:'only', who:[{kind:
 *      'task', id}]}`;
 *   2. FOR THOSE RECORDS ONLY: every pin that AUTHORIZED yesterday under ruling A (4) — naming this profile, `by` not
 *      'agent', DATED and made no earlier than the record's `scopeAt` (the retired userPinAuthorizes rule as 2.369.195
 *      left it: B-f7ab verify r3 — a pin dated 0 is the late key's LANDING and authorized nothing, even on a narrowed
 *      record with no `scopeAt`; the .196 integration) — whose conversation is not in the list yet is appended: nothing
 *      anyone could open yesterday is refused today, and nothing yesterday refused is opened;
 *   3. instance / legacy / ephemeral / already-`only` records are kept (a second pass converts nothing and folds nothing:
 *      step 2's precondition is step 1's shape).
 * → `{migrated:[{id, label, from, folded:[browserKey…]}], kept:n}`.
 */
function migrateWhoList(doc) {
  const out = { migrated: [], kept: 0 };
  const list = doc && Array.isArray(doc.profiles) ? doc.profiles : [];
  const pins = doc && doc.pins && typeof doc.pins === 'object' && !Array.isArray(doc.pins) ? doc.pins : {};
  for (const p of list) {
    if (!p || typeof p !== 'object' || !isProfileId(p.id)) continue;
    const o = p.owner && typeof p.owner === 'object' ? p.owner : null;
    if (p.ephemeral || p.legacy || !o || (o.kind !== 'session' && o.kind !== 'task')) { out.kept++; continue; }
    const first = whoRow(o);
    if (!first) { out.kept++; continue; } // a malformed single owner stays as it is: the reader refuses it by name (fail closed)
    const who = [first];
    const folded = [];
    for (const [bk, pin] of Object.entries(pins)) {
      if (!pin || typeof pin !== 'object' || pin.profileId !== p.id || pin.by === 'agent') continue;
      const at = Number(pin.at) || 0;
      if (!(at > 0) || at < (Number(p.scopeAt) || 0)) continue; // 2.369.195's rule: a pin dated 0 (a landing) authorized nothing
      const w = whoRow({ kind: 'session', id: bk });
      if (!w || who.some((x) => x.kind === 'session' && x.id === w.id)) continue;
      who.push(w); folded.push(w.id);
    }
    const from = { kind: o.kind, id: o.id == null ? null : String(o.id) };
    p.owner = { kind: 'only', who };
    out.migrated.push({ id: p.id, label: p.label, from, folded });
  }
  return out;
}

// ── §3.4 the lease ─────────────────────────────────────────────────────────
/** A sub-agent's handle is its parent's key plus a suffix (§3.7): the parent's
 *  teardown reaps them by PREFIX. Ordinary rows, not a second record type. */
const CHILD_KEY_RE = /^bk-[0-9a-f]{8}\.\d{1,4}$/;
function isChildKey(v) { return CHILD_KEY_RE.test(String(v || '')); }
function parentKeyOf(v) { const s = String(v || ''); return isChildKey(s) ? s.slice(0, s.indexOf('.')) : s; }
function findLease(leases, profileId, browserKey) {
  return (leases || []).find((l) => l.profileId === profileId && l.browserKey === browserKey) || null;
}
/**
 * ONE lease per (profileId, browserKey) — the unit of ownership is the TAB a
 * conversation holds in a profile's browser. A resume (same key, new session)
 * rewrites `sessionId` IN PLACE; it never creates a second lease. `input` has
 * exactly one holder (`agent` at attach; the live view flips it, P2).
 */
/** row B-98ea lane A: a LINKED HOLDER's facts as a lease keeps them — `{link, key, name}`: the link id (the model's pattern), the
 *  conversation key the linked VibeSpace states, its stated name (another party's words, capped) — or null (not a linked holder).
 *  A malformed one is never «no link»: the caller refuses it by name. */
function peerFactsOf(p) {
  if (!p || typeof p !== 'object') return null;
  const link = String(p.link || ''), key = String(p.key || '');
  if (!GM.PEER_LINK_RE.test(link) || !key || key.length > 200 || /[\u0000-\u001f]/.test(key)) return null;
  return { link, key, name: typeof p.name === 'string' ? p.name.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 120) : '' };
}
/** The lease's own linked facts (its holder is a linked VibeSpace's conversation), or null. */
function leasePeerOf(l) { return l && l.peer ? peerFactsOf(l.peer) : null; }
function decideAttach({ profile, leases, browserKey, sessionId, now = 0, taskIds = [], inheritedTaskIds = [], groupsUnreadable = false, conversationKeys = null, peer = null, forkOf = null } = {}) {
  // row B-98ea lane A (THE UNIT's FIRST LAW, 主开发 r6995 (2)): a linked holder is judged by its LINK's entries only — commit 1's rule
  // through mayAttach, the key its VibeSpace states; never the session-table road («All agents» admits no linked holder)
  const pf = peer === null || peer === undefined ? null : peerFactsOf(peer);
  if ((peer !== null && peer !== undefined) && !pf) return { ok: false, code: 'bad_peer', error: 'a linked holder\'s facts do not read (its link id or its conversation key) — nothing is attached' };
  const may = pf ? mayAttach(profile, { browserKey, conversationKeys: [pf.key], peer: pf.link }) : mayAttach(profile, { browserKey, conversationKeys, taskIds, inheritedTaskIds, groupsUnreadable, forkOf });   // lane grants-unify: the caller's conversation keys (the store names conversations by them)
  if (!may.ok) return may;
  if (!isBrowserKey(browserKey) && !isChildKey(browserKey)) return { ok: false, code: 'bad-request', error: 'a lease needs a browser key' };
  const existing = findLease(leases, profile.id, browserKey);
  const others = (leases || []).filter((l) => l.profileId === profile.id && l.browserKey !== browserKey).length;
  if (existing) {
    if (!pf !== !leasePeerOf(existing) || (pf && leasePeerOf(existing).link !== pf.link)) return { ok: false, code: 'peer_holder', error: 'that browser key holds this profile for another kind of holder — a linked holder and a conversation of this VibeSpace never share a lease' };
    const lease = { ...existing, sessionId: sessionId || existing.sessionId || null, carrierLostAt: null, ...(pf ? { peer: pf } : {}) };
    return { ok: true, lease, created: false, resumed: lease.sessionId !== existing.sessionId, others };
  }
  const lease = { profileId: profile.id, browserKey, sessionId: pf ? null : (sessionId || null), targetId: null, since: Number(now) || 0, input: 'agent', viewers: 0, carrierLostAt: null, ...(pf ? { peer: pf } : {}) };
  return { ok: true, lease, created: true, resumed: false, others };
}
function decideDetach({ leases, profileId, browserKey } = {}) {
  const lease = findLease(leases, profileId, browserKey);
  if (!lease) return { ok: false, code: 'no_lease', error: 'this session holds no lease on that profile' };
  const remaining = (leases || []).filter((l) => !(l.profileId === profileId && l.browserKey === browserKey));
  return { ok: true, lease, remaining, others: remaining.filter((l) => l.profileId === profileId).length };
}
/** THE .229 RULE'S SECOND ORDERING (lane jobs-browser-f11-race; test-jobs-browser F11 red on the rel251/rel253 runners):
 *  a holder's session CLOSE — the narrowing's (rejudgeLeases → closeLeaseSession: its bound tab, its connection, the
 *  lost-tab mark; best effort, never awaited by the refusal) — and THAT holder's next attach on the same browser are ONE
 *  sequence: the attach waits for the close in flight under its key. Measured: the close landed after the re-attach had
 *  bound the session to its NEW window's tab, so it closed that tab and marked the new lease lost; the next verb rebound a
 *  fresh tab whose root replaced the window's, and the job's finalize (it closes what the lease roots) left the window
 *  open. Only the same (profile, key): a parent's and a sibling helper's sessions are their own, another browser's close
 *  never holds it. `closing` = the sessionCloseKey()s in flight (a Map or a Set). → {wait, key} */
function sessionCloseKey(profileId, browserKey) { return `${String(profileId || '')}|${String(browserKey || '')}`; }
function attachWaitVerdict({ closing = null, profileId, browserKey } = {}) {
  const key = sessionCloseKey(profileId, browserKey);
  return { wait: !!(profileId && browserKey && closing && typeof closing.has === 'function' && closing.has(key)), key };
}
/** The leases a browser key holds — a parent's set includes its children. */
function leasesOf(leases, browserKey, { children = false } = {}) {
  return (leases || []).filter((l) => l.browserKey === browserKey || (children && parentKeyOf(l.browserKey) === browserKey && l.browserKey !== browserKey));
}
/** Is this key CARRIED by a live session? A child is carried by its parent. */
function keyCarried(browserKey, liveKeys) {
  const live = liveKeys instanceof Set ? liveKeys : new Set(liveKeys || []);
  return live.has(browserKey) || live.has(parentKeyOf(browserKey));
}
/** A session restart must not cost a cold browser (§3.5): a lease whose
 *  carrier vanished is held this long before it is dropped, EXCEPT at boot
 *  (graceMs 0 — restoreSessions has already run, so "nobody carries it" is
 *  final and must be decided BEFORE anything is kept alive). */
const LEASE_DROP_GRACE_MS = 2 * 60 * 1000;
/**
 * §3.5 boot reconciliation AND the tick's runtime half, ONE rule: a lease
 * nobody carries is dropped (at once when graceMs is 0; after the grace
 * otherwise, stamped once with `carrierLostAt`), a lease somebody carries
 * again is un-stamped. Returns the surviving list plus what was dropped and
 * why — the keeper logs by key and by reason.
 */
function reconcileLeases({ leases, liveKeys, now = 0, graceMs = 0 } = {}) {
  const kept = [], dropped = [], stamped = [];
  for (const l of (leases || [])) {
    if (keyCarried(l.browserKey, liveKeys)) { kept.push(l.carrierLostAt ? { ...l, carrierLostAt: null } : l); continue; }
    if (!(graceMs > 0)) { dropped.push({ lease: l, why: 'no live session carries its browser key' }); continue; }
    if (!l.carrierLostAt) { const s = { ...l, carrierLostAt: Number(now) || 0 }; kept.push(s); stamped.push(s); continue; }
    if ((Number(now) || 0) - l.carrierLostAt >= graceMs) { dropped.push({ lease: l, why: `its browser key has had no live session for ${Math.round(((Number(now) || 0) - l.carrierLostAt) / 1000)} s (grace ${Math.round(graceMs / 1000)} s)` }); continue; }
    kept.push(l);
  }
  return { kept, dropped, stamped };
}

// ── §3.5 the keeper's verdicts ─────────────────────────────────────────────
const LIVE_BROWSER_STATES = Object.freeze(['starting', 'ready']);
function isLiveBrowser(rec) { return !!rec && LIVE_BROWSER_STATES.includes(rec.state); }
/** A browser is idle when it has NO lease: the daemon is launched with the
 *  CLI's own timeout at 0 and the KEEPER owns the clock, so a lease that drops
 *  and returns never restarts anything. `idleMs` 0 = never. */
function browserIdle(rec, leases, now, idleMs) {
  const leased = (leases || []).some((l) => l.profileId === rec.profileId);
  const since = Number(rec.lastLeaseDroppedAt || rec.startedAt) || now;
  const idle = Math.max(0, now - since);
  const limit = Number(idleMs) > 0 ? Number(idleMs) : 0;
  return { leased, idleMs: idle, limit, expired: !leased && !!limit && idle >= limit };
}
// ── OWNER RULING A (1): ONE BROWSER PER PROFILE — a conversation JOINS the running one ──
/**
 * What a start of a profile's browser does, given its record: a live record ('starting' | 'ready') is JOINED (the
 * caller gets that browser — the same process, the same CDP endpoint, the same stream target; never a second launch on
 * its directory, which is Chrome's exit 21 SingletonLock — study path B), a start already in flight is WAITED on, and
 * only a record that is absent / stopped / failed LAUNCHES (after the lane-H lock judgement). → 'join' | 'wait' | 'launch'.
 */
function joinOrLaunch({ record = null, starting = false } = {}) {
  if (isLiveBrowser(record) && !(record.state === 'starting' && starting)) return 'join';
  if (starting) return 'wait';
  return 'launch';
}
// ── OWNER RULING A (2), RETIRED (lane browser-windows, 2026-10-01): NO DRIVER CLAIM BETWEEN CONVERSATIONS ──
// The 90 s "one conversation drives a shared browser at a time" claim (`driveVerdict`, `browser_busy` by agent) is
// DELETED. Measured on 0.38.1 + Chrome 154 (src/browser-windows.js WINDOWS_PROOF): each conversation's session runs its
// OWN daemon — a command of one never waits for another's (4–5 ms beside a running `wait 5000`) — and every holder's tabs
// now open in windows of its own, so nobody's tab hides anybody's page. A window has ONE holder; the only pause left is the
// user's takeover of THAT window (src/browser-takeover.js — `browser_paused`, the leases in that window only).
// ── OWNER RULING A (3): the CAP of a shared browser ──
/** Is this live browser record THIS conversation's? Its own ephemeral / a helper's, or a profile it (or a helper) holds a
 *  lease on — so a SHARED profile's browser counts once in EACH conversation that holds a lease on it (the per-
 *  conversation cap is that conversation's own property: the browser is one of its strip tabs), and once on the machine. */
function ownsLiveBrowser({ profile = null, leases = [], browserKey } = {}) {
  if (!profile) return false;
  const bk = parentKeyOf(String(browserKey || ''));
  if (isEphemeralProfile(profile)) return parentKeyOf(profile.owner.id) === bk;
  return (leases || []).some((l) => l && l.profileId === profile.id && parentKeyOf(l.browserKey) === bk);
}
/** How many LIVE browsers a conversation holds (the strip chip's numerator; the per-conversation cap's count). */
function conversationOwnCount({ browsers = {}, profiles = [], leases = [], browserKey } = {}) {
  const byId = new Map((Array.isArray(profiles) ? profiles : []).filter(Boolean).map((p) => [p.id, p]));
  return Object.values(browsers || {}).filter((r) => isLiveBrowser(r) && ownsLiveBrowser({ profile: byId.get(r.profileId) || null, leases, browserKey })).length;
}
/** The concurrency ceiling (§3.2.3/§3.5): shared with every keeper through
 *  src/keeper-limits.js. Refused LOUDLY, naming the holders and who leases them.
 *  takeover C3 (design-browser-takeover §5.3, D2): `running` includes the
 *  managed EPHEMERAL browsers (they count), `others` are the holders another
 *  keeper reports through the count seam (a desktop app: `{label, kind}`), and
 *  `ephemeral:true` answers the typed `browser_cap` a conversation's FIRST
 *  page verb gets — naming every holder and the two ways out (an idle-out, or
 *  the user stopping one); a named profile's start keeps its `cap` sentence. */
function ceilingVerdict(running, leases, limits, { others = [], ephemeral = false, idleMs = DEFAULT_IDLE_TIMEOUT_MS, browserKey = null } = {}) {
  const cap = Number(limits && limits.CONCURRENT_CAP) || 6;
  const live = (running || []).filter(isLiveBrowser);
  const extra = (Array.isArray(others) ? others : []).filter((o) => o && typeof o === 'object');
  if (live.length + extra.length < cap) return null;
  // MULTIVIEW D4 / B-325a: the refusal names ONLY the asking conversation's
  // own holders (its attachments, its ephemeral browser, its helpers'); every
  // other holder — another conversation's browser, a desktop app — is a COUNT.
  // Another session's name or lease id never reaches an agent through here.
  const bk = browserKey ? parentKeyOf(browserKey) : '';
  const mineOf = (r) => !!bk && (((leases || []).some((l) => l.profileId === r.profileId && parentKeyOf(l.browserKey) === bk)) || (!!r.owner && parentKeyOf(r.owner) === bk));
  const holders = live.filter(mineOf).map((r) => ({ profileId: r.profileId, label: r.label || r.profileId, ephemeral: !!r.ephemeral, sessions: [], kind: r.ephemeral ? 'ephemeral' : 'profile' }));
  const n = live.length + extra.length;
  const othersN = n - holders.length;
  const names = holders.map((h) => h.label);
  const elsewhere = othersN ? `${othersN} ${othersN === 1 ? 'is' : 'are'} in other conversations or desktop apps` : '';
  if (ephemeral) {
    const min = Math.max(1, Math.round((Number(idleMs) > 0 ? Number(idleMs) : DEFAULT_IDLE_TIMEOUT_MS) / 60000));
    const who = names.length ? `yours: ${names.join(', ')}${elsewhere ? '; ' + elsewhere : ''}` : (elsewhere ? `none of them is yours — ${elsewhere}` : 'none of them is yours');
    return { code: 'browser_cap', scope: 'machine', cap, holders, others: othersN, error: `machine ceiling reached — ${n} browsers are running on this machine (the ceiling of ${cap} is shared with desktop apps; ${who}); yours starts when one idles out (${min} min without a command) or is stopped by the user (Agent browser window). \`vibespace-browser status\` shows your own; nothing of yours is queued`, remedy: `wait for an idle-out (${min} min) or ask the user to stop one — then run the same command again` };
  }
  const who = names.length ? `yours: ${names.join(', ')}${elsewhere ? '; ' + elsewhere : ''}` : (elsewhere || 'none of them is yours');
  return { code: 'cap', scope: 'machine', cap, holders, others: othersN, error: `browser ceiling reached (${n}/${cap} running on this machine — ${who}) — stop one first (vibespace-browser detach, or Stop in the Agent browser window)` };
}
// ── MULTIVIEW D4: the PER-CONVERSATION cap (a conversation's own property) ──
// The machine ceiling (CONCURRENT_CAP) stays the hard top; below it every
// conversation has its own cap — its explicit value (the strip's chip, Session
// Properties; kept per conversation like the pin, so a resume keeps it) > its
// Task Group's default > the instance setting `browser.defaultPerConversationCap`
// > 3. A conversation's helpers' browsers count toward it.
const CONVERSATION_CAP_DEFAULT = 3;
const CONVERSATION_CAP_MIN = 1;
const CONVERSATION_CAP_MAX = 6;
/** An integer 1..6, or null (not a cap). */
function clampConversationCap(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.max(CONVERSATION_CAP_MIN, Math.min(CONVERSATION_CAP_MAX, Math.round(n)));
}
/** The effective cap and WHICH fact chose it (the B-6b6d rule: stated, never inferred). */
function conversationCapFor({ explicit = null, taskGroup = null, setting = null } = {}) {
  const e = clampConversationCap(explicit); if (e !== null) return { cap: e, origin: 'conversation' };
  const g = clampConversationCap(taskGroup); if (g !== null) return { cap: g, origin: 'task-group' };
  const s = clampConversationCap(setting); if (s !== null) return { cap: s, origin: 'instance' };
  return { cap: CONVERSATION_CAP_DEFAULT, origin: 'default' };
}
/** Would starting ONE more browser for this conversation exceed ITS cap? */
function conversationCapVerdict({ own = 0, cap = CONVERSATION_CAP_DEFAULT, adding = 1 } = {}) {
  const c = clampConversationCap(cap) ?? CONVERSATION_CAP_DEFAULT;
  const o = Math.max(0, Number(own) || 0);
  if (o + (Number(adding) || 0) <= c) return null;
  return { code: 'browser_cap', scope: 'conversation', cap: c, own: o, holders: [], others: 0,
    error: `this conversation already runs ${o} of its ${c} browser${c === 1 ? '' : 's'} (the cap is this conversation's own; the machine's ceiling is separate)`,
    remedy: `stop one of this conversation's browsers (\`vibespace-browser close\` on one you no longer need), or ask the user to raise this conversation's cap — the ${o}/${c} chip in the Agent browser window, or Session Properties → Browser` };
}
// ── MULTIVIEW B-325a: an ephemeral browser is RELEASED a few minutes after the turn ends ──
const DEFAULT_IDLE_RELEASE_MS = 3 * 60 * 1000;
/** `browser.idleReleaseAfterTurnMs` → a usable number: 0 = never; junk ⇒ the default; a floor of 30 s. */
function idleReleaseMs(setting) {
  if (setting === 0 || setting === '0') return 0;
  const n = Number(setting);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_IDLE_RELEASE_MS;
  return n === 0 ? 0 : Math.max(30000, Math.round(n));
}
/**
 * Release this conversation's LIVE ephemeral (or helper) browser now?
 * `turn` = the owning conversation's turn ('idle'|'running'|'waiting'|null =
 * unknown); `idleSince` = when THIS keeper first saw it idle (null = not yet).
 * Never while a turn runs or waits on the user, never while the USER drives
 * it (takeover), never while somebody WATCHES it (a live view is open — the
 * owner's law: never take away the browser the user is looking at), never
 * with an unknown turn. Returns { release, idleSince, why }.
 */
function idleReleaseVerdict({ live = false, turn = null, idleSince = null, now = 0, releaseMs = DEFAULT_IDLE_RELEASE_MS, takenOver = false, watched = false } = {}) {
  const t = Number(now) || 0;
  if (!live) return { release: false, idleSince: null, why: 'not running' };
  if (turn !== 'idle') return { release: false, idleSince: null, why: turn === null || turn === undefined ? 'turn unknown' : `turn ${turn}` };
  const since = Number.isFinite(Number(idleSince)) && idleSince !== null ? Number(idleSince) : t;
  if (!(Number(releaseMs) > 0)) return { release: false, idleSince: since, why: 'release after the turn is off' };
  if (takenOver) return { release: false, idleSince: since, why: 'the user drives it' };
  if (watched) return { release: false, idleSince: since, why: 'a live view is watching it' };
  if (t - since < Number(releaseMs)) return { release: false, idleSince: since, why: 'turn ended ' + Math.round((t - since) / 1000) + ' s ago' };
  return { release: true, idleSince: since, why: `the turn ended ${Math.round((t - since) / 60000)} min ago` };
}
/**
 * MAY AN AGENT STOP THIS BROWSER? (lane browsers-stop, majordomo piece 6 — `browsers.stop`; the acceptance's musts 2026-11-17)
 * REACH FIRST: a browser this key does not reach answers «not yours» before any live fact is said (whether a person drives,
 * watches or browses in it is more than an existence). Then the facts the idle release refuses on (a turn that runs or is
 * unknown, a person drives it, a live view watches it), a person browsing in it, a page dialog or passkey ceremony in flight,
 * and a LOSS NOT ACCEPTED BEFORE: a browser whose tabs are not kept is stopped only when the call says it accepts that.
 * EVERY UNKNOWN REFUSES. → { stop, code, why } — `code` null when it may stop. A person's own Stop overrides all of it.
 *   live           true | false | null
 *   holders        [{ turn, granted, unknown, unreadable, job }] — the conversations holding it (`job`: 'running' | 'unknown' when the
 *                  lease's key is a Background Work job's handle — r14986 C2; `unknown`: not running here;
 *                  `unreadable`: its Task Groups could not be read, so the reach could not decide — piece 6 meets the hold laws;
 *                  `excepted`: {why, reach} — the grant's EXCEPTION left it out, said in the exception's own words, as the neighbouring doors)
 *   kind           'own' | 'helper' | 'profile' | 'external' — B-e799: a paired machine's browser is a named profile ('profile')
 *                  on its machine (own and helper browsers run only here); it is judged as here, and the keeper's stop asks its
 *                  machine for the structured outcome — a machine that cannot be asked refuses by name there, before anything moves
 *   takenOver / watched / personBrowsing — true | false | null
 *   inFlight       null | what the dialog watch reports in flight on THIS browser (a page dialog, a browser prompt, a passkey ceremony)
 *   tabsKept       true only where the keeper really keeps the tabs (a conversation's own browser, the kept store wired)
 *   closeTabs      the call accepts that the tabs close
 *   主开发 r14958 (D) — THE WORDS OF «NO CONVERSATION HOLDS IT», true for each cause (the keeper's row facts; null = not known):
 *   person         'driving' | 'away' | 'none' — the person's own holder row (BROWSE YOURSELF); null ⇒ read off personBrowsing
 *   awayForMs      how long the person's row has been AWAY · keepMs its keep while away (0 = it never lapses)
 *   idleLimitMs    the idle clock's limit (0 = off) · idleForMs how long it has stood with no holder · settingsHeld the settings unread
 */
const STOP_DOOR = 'A person can stop it from the Browser panel (Stop on its row).';
/** 主开发 r14986 C3: THE LIVE CONVERSATION CARRYING A BROWSER KEY — the NEWEST entry by its own start (`createdAt`) when two carry
 *  it for a moment (a resume's old and new entry; two adopted sockets of one conversation at a boot), so the keeper's reader
 *  (holderOf, through the wiring's liveSessionOf) and the attach road agree; a tie keeps the later entry. `entries` = the live
 *  sessions (an iterable of [id, session], as activeSessions). → its id, or null. PURE. */
function newestCarrierOf(entries, key) {
  if (!key || !entries || typeof entries[Symbol.iterator] !== 'function') return null;
  let best = null, at = -Infinity;
  for (const [id, s] of entries) {
    if (!s || s._browserKey !== key) continue;
    const t = Number(s.createdAt) || 0;
    if (best === null || t >= at) { best = id; at = t; }
  }
  return best;
}
/** A span in the door's words: «under a minute», «N min», «N h», «N days». */
function spanWords(ms) {
  const m = Math.max(0, Number(ms) || 0);
  if (m < 60000) return 'under a minute';
  if (m < 120 * 60000) return `${Math.round(m / 60000)} min`;
  if (m < 48 * 3600000) return `${Math.round(m / 3600000)} h`;
  return `${Math.round(m / 86400000)} days`;
}
/** 主开发 r14958 (D) / lane lg-vault-file's r14948 (4): with NO conversation's lease on it, what holds it or when it ends — each cause
 *  in its own words: a person's own row DRIVING is person_browsing; AWAY says its lapse and what follows; no row says the idle
 *  clock's end, or that it is off. A fact not known keeps the words it knows (never a guess). */
function noHolderWords({ person = null, personBrowsing = null, awayForMs = null, keepMs = null, idleLimitMs = null, idleForMs = null, settingsHeld = false } = {}) {
  const p = person === 'driving' || person === 'away' || person === 'none' ? person : personBrowsing === false ? 'none' : personBrowsing === true ? 'browsing' : null;
  if (p === 'driving' || p === 'browsing') return { code: 'person_browsing', why: 'a person browses in it' };
  const lim = Number.isFinite(idleLimitMs) ? Number(idleLimitMs) : null;
  const clock = lim === 0 ? (settingsHeld ? 'its idle end is off while the settings cannot be read' : 'its idle end is off (browser.idleTimeoutMs is 0)') : null;
  if (p === 'away') {
    const away = Number.isFinite(awayForMs) ? ` (away for ${spanWords(awayForMs)})` : '';
    const keep = Number.isFinite(keepMs) ? Number(keepMs) : null;
    const then = clock ? `it then runs on: ${clock}` : lim > 0 ? `its idle clock stops it ${spanWords(lim)} later` : 'its idle clock then judges it';
    // 主开发 r14986: a keep ALREADY PASSED is said so (the keeper's next look ends the row), never «in under a minute»
    const passed = keep !== null && keep > 0 && Number.isFinite(awayForMs) && awayForMs >= keep;
    const lapse = keep === null ? `when their browsing lapses, ${then}` : passed ? `their browsing's keep (${spanWords(keep)}) has passed: the keeper's next look ends it; ${then}` : keep > 0 ? `their browsing lapses ${spanWords(keep)} after they left${Number.isFinite(awayForMs) ? ` (in ${spanWords(keep - awayForMs)})` : ''}; ${then}` : 'their browsing does not lapse on its own';
    return { code: 'no_holder', why: `no conversation holds it — a person's own browsing holds it${away}; ${lapse}` };
  }
  if (clock) return { code: 'no_holder', why: `no conversation holds it, and ${clock}` };
  if (lim > 0 && Number.isFinite(idleForMs)) return { code: 'no_holder', why: `no conversation holds it — its own idle clock stops it in ${spanWords(lim - idleForMs)}` };
  return { code: 'no_holder', why: 'no conversation holds it — its own idle clock stops it' };
}
function stopVerdict({ live = null, holders = null, kind = null, takenOver = null, watched = null, personBrowsing = null, inFlight = null, tabsKept = null, closeTabs = false, person = null, awayForMs = null, keepMs = null, idleLimitMs = null, idleForMs = null, settingsHeld = false } = {}) {
  const no = (code, why) => ({ stop: false, code, why: `not stopped — ${why}. ${STOP_DOOR}` });
  if (live === false) return { stop: false, code: 'already_stopped', why: 'it is not running — nothing to stop' };
  if (live !== true) return no('browser_unknown', 'whether it runs is unknown');
  // reach first — nothing below is said to a key that does not reach every holder
  if (!Array.isArray(holders)) return no('holder_unknown', 'which conversations hold it is unknown');
  if (holders.length === 0) { const w = noHolderWords({ person, personBrowsing, awayForMs, keepMs, idleLimitMs, idleForMs, settingsHeld }); return no(w.code, w.why); }   // r14958 (D): each cause in its own words
  const known = holders.filter((h) => h && !h.unknown);
  // round wztkervx5 (a): a holder the grant EXCEPTS is refused in the exception's own words (the reach's), as the neighbouring doors say it
  const exc = known.find((h) => h.granted !== true && h.excepted && typeof h.excepted.why === 'string' && h.excepted.why);
  if (exc) return { ...no('excepted', exc.excepted.why), ...(exc.excepted.reach ? { reach: exc.excepted.reach } : {}) };
  { const w = known.find((h) => h.granted !== true && h.team); if (w) return no('team_member', w.team); }   // row B-5418: a member of a team: no key acts on it
  if (known.some((h) => h.granted !== true && h.unreadable !== true)) return no('not_granted', 'it is not yours: a conversation outside this key\'s reach holds it');
  // piece 6 meets the hold laws: a holder whose Task Groups could not be read is UNKNOWN by name — never «it is not yours»
  if (known.some((h) => h.unreadable === true)) return no('groups_unreadable', 'the Task Groups of a conversation holding it could not be read just now, so whether it is yours to stop is unknown — try again in a moment');
  // «a holder is not running here» is said only to a key that reaches a holder; to any other it is simply not its own
  if (known.length < holders.length) return known.length ? no('holder_unknown', 'a conversation holding it is not running here — whether it is yours to stop is unknown') : no('not_granted', 'it is not yours: no conversation within this key\'s reach holds it');
  if (kind === 'external') return no('not_ours', 'it is an attached external browser — a stop only drops its forward; it keeps running');
  if (takenOver === true) return no('person_driving', 'a person drives it (a takeover, or a request open to the person)');
  if (takenOver !== false) return no('person_driving', 'whether a person drives it is unknown');
  if (watched === true) return no('watched', 'a live view is open on it');
  if (watched !== false) return no('watched', 'whether a live view is open is unknown');
  if (personBrowsing === true) return no('person_browsing', 'a person browses in it');
  if (personBrowsing !== false) return no('person_browsing', 'whether a person browses in it is unknown');
  if (inFlight) return no('in_flight', `${inFlight} is in progress on it — a stop would cut it`);
  // 主开发 r14986 C2: A RUNNING JOB IS «IN USE» — a lease whose key is a Background Work job's handle, its run not ended (or not
  // known), refuses a program's stop by name, whatever its owner's turn (a grant is never widened by the holder's re-point)
  const job = holders.find((h) => h && (h.job === 'running' || h.job === 'unknown'));
  if (job) return no('job_running', job.job === 'running' ? 'a running Background Work job uses it' : 'whether the Background Work job using it still runs is unknown');
  const busy = holders.find((h) => h.turn !== 'idle');
  if (busy) return no('holder_busy', busy.turn === 'running' || busy.turn === 'waiting' ? `a holding conversation's turn is ${busy.turn} — it may be mid-command` : 'a holding conversation\'s turn is unknown — it may be mid-command');
  if (tabsKept !== true && closeTabs !== true) return no('tabs_lost', `its tabs would close — ${kind === 'helper' ? 'a helper\'s browser keeps nothing' : kind === 'own' ? 'they are not kept here' : 'a named profile\'s tabs are not reopened (its sign-ins stay)'}; call again with closeTabs: true (vibespace-api browsers stop <id> --close-tabs) to accept that`); // ui-words: an agent-facing refusal — English, as the tree's rule keeps every verb answer
  return { stop: true, code: null, why: 'nobody uses it: every holder is idle and within reach, no person drives, watches or browses in it, nothing is in flight' };
}
// NO RESOURCE VERDICT AND NO PARK HERE (2026-09-25): the per-provider
// thresholds and the verdict live in src/runaway-guard.js, and for a browser a
// person or an agent is using they only REPORT (the owner's ruling) — this
// file's copy compared an RSS SUM with a limit measured in PSS, and its park
// refused a start for an hour after it.
/**
 * Is the recorded daemon pid STILL the process we mean? `pid` + the recorded
 * starttime against what /proc says now. An identity nobody recorded (no
 * starttime, no /proc) is NEVER 'ours' — an unproven pid is never signalled.
 */
function pidVerdict({ alive, sameStart } = {}) {
  if (!alive) return 'gone';
  return sameStart ? 'ours' : 'unproven';
}
/**
 * LANE H VERIFY r2 (L4): a LOCAL record's LIVENESS — finer than `pidVerdict`, which only decides what may be
 * SIGNALLED. A pid that is alive with ANOTHER starttime (both readable) is not the daemon any more (`recycled`) and
 * is as gone as a dead one for "is this browser running". VERIFY r3 (LOW 3): so is a pid whose starttime IS readable now
 * while the record carries none (`unrecorded` — every launch on a machine that reads starttimes records one, so a
 * record without it cannot be proven to name this process; a recycled pid kept such a record `ready` forever). Only
 * when no starttime is readable at all (`unknown` — no /proc: macOS) is a live pid never guessed gone. `stop()` keeps
 * `pidVerdict`: an unproven pid is never signalled either way.
 *   startKnown    = the record has a starttime AND the pid's is readable now
 *   startReadable = the pid's starttime is readable now
 */
function pidLiveness({ alive, sameStart, startKnown, startReadable = false } = {}) {
  if (!alive) return 'gone';
  if (sameStart) return 'ours';
  if (startKnown) return 'recycled';
  return startReadable ? 'unrecorded' : 'unknown';
}
/**
 * A Chrome's `--user-data-dir` values off its /proc cmdline, both spellings (`=value` and a separate word). PURE.
 * VERIFY r3 (MINOR 2): a NUL-separated cmdline is parsed EXACTLY — the value is the whole argv element (a directory
 * with a space in it is one value), and a flag merely MENTIONED inside another argument (a script's code) is not one.
 * Only a cmdline with NO NUL (a Chrome that rewrote its process title — measured on 0.38.1: the daemon's Chrome child
 * is ONE space-joined string) is scanned as words; there a value ends at the first whitespace, so each `known`
 * directory is also looked for WHOLE (the flag, the directory, an optional trailing slash, then whitespace or the end)
 * and answered exactly — the one reading that names a directory with a space off a title-rewritten Chrome.
 */
function userDataDirsOf(cmdline, known = []) {
  const s = String(cmdline == null ? '' : cmdline).replace(/\0+$/, '');
  const out = [];
  const add = (d) => { if (d && !out.includes(d)) out.push(d); };
  if (s.includes('\0')) {
    const argv = s.split('\0');
    for (let j = 0; j < argv.length; j++) {
      const a = argv[j];
      if (a.startsWith('--user-data-dir=')) add(a.slice('--user-data-dir='.length));
      else if (a === '--user-data-dir' && j + 1 < argv.length) add(argv[j + 1]);
    }
    return out;
  }
  const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const k of Array.isArray(known) ? known : [known]) {
    const d = String(k || '').replace(/\/+$/, '');
    if (d && new RegExp(`(?:^|\\s)--user-data-dir(?:=|\\s+)${esc(d)}/*(?=\\s|$)`).test(s)) add(d);
  }
  for (const m of s.matchAll(/(?:^|\s)--user-data-dir(?:=|\s+)(\S+)/g)) { const v = m[1]; if (!out.some((d) => sameDir(d, v) || d.startsWith(v + ' '))) add(v); } // a known dir found whole drops its space-truncated twin
  return out;
}
/** Two spellings of one directory (a trailing slash is not a different directory). */
function sameDir(a, b) { const n = (x) => String(x || '').replace(/\/+$/, ''); return !!n(a) && n(a) === n(b); }
/**
 * LANE H VERIFY r4 (MAJOR 2): THE KEEPER'S LAUNCH MARK on a process's /proc cmdline — the values of every
 * `--vibespace-keeper=<v>` it carries. A NUL-separated cmdline is read EXACTLY (a whole argv element; a mark merely
 * MENTIONED inside another argument is none); a title-rewritten one (the real Chrome's: ONE space-joined string) as
 * words. Ownership of a process is proven by a mark WE put on its command line — never by the directory it sits in.
 */
function keeperMarksOf(cmdline) { return switchValuesOf(cmdline, VERBS.KEEPER_MARK); }
/** The values of one launch switch `<name>=<v>` on a command line — the exact rule both of the keeper's switches are read by. PURE. */
function switchValuesOf(cmdline, name) {
  const s = String(cmdline == null ? '' : cmdline).replace(/\0+$/, '');
  const pre = name + '=';
  const out = [];
  const add = (v) => { if (v && !out.includes(v)) out.push(v); };
  if (s.includes('\0')) { for (const a of s.split('\0')) if (a.startsWith(pre)) add(a.slice(pre.length)); return out; }
  for (const w of s.split(/\s+/)) if (w.startsWith(pre)) add(w.slice(pre.length));
  return out;
}
/** row B-456e U3 (主开发 r10240): THE HUB's SWITCH — the shape src/hub-mark.js mints (HUB_ID_RE: h + ten base32 letters; test-hub-mark
 *  holds the two equal). `--vibespace-hub=<id>` beside the mark, written only by THE LAUNCH TAIL and the attach argv, only for a hub whose
 *  own mark is settled (the keeper hands none otherwise). → the switch, or null for no id of that shape. PURE. */
const HUB_SWITCH_ID_RE = /^h[a-z2-7]{10}$/;
function hubMarkArg(id) { return HUB_SWITCH_ID_RE.test(String(id == null ? '' : id)) ? `${VERBS.HUB_MARK}=${String(id)}` : null; }
/** THE ONE PARSER of the hub's switch (the mark's exact rule): every id a command line carries. Its one reader is the keeper's lock door
 *  (the input of the holder's witness) — test-hub-mark's census holds it there. PURE. */
function hubMarksOf(cmdline) { return switchValuesOf(cmdline, VERBS.HUB_MARK); }
/** The mark switch for one launch: `--vibespace-keeper=<value>` (a profile id, or an ephemeral's browser key). */
function keeperMarkArg(value) { return `${VERBS.KEEPER_MARK}=${String(value)}`; }
/** A config's `args` WITH the keeper's mark for `value` (any other mark — a forged one — dropped first): a string stays
 *  a string (joined the way it is separated), a list a list; nothing ⇒ the mark alone. Row B-456e U3: `hub` (this hub's id, handed only
 *  while its own mark is settled) rides beside it as THE PAIR — the mark, then the hub's switch; a forged switch is dropped like a forged
 *  mark; no hub id ⇒ the mark alone, as before. PURE. */
function withKeeperMark(args, value, hub = null) {
  const mark = keeperMarkArg(value), sw = hubMarkArg(hub);
  const isMark = (x) => { const t = String(x).trim(); return t.startsWith(VERBS.KEEPER_MARK + '=') || t === VERBS.KEEPER_MARK || t.startsWith(VERBS.HUB_MARK + '=') || t === VERBS.HUB_MARK; };
  const pair = sw ? [mark, sw] : [mark];
  if (Array.isArray(args)) return [...args.filter((x) => !isMark(x)), ...pair];
  if (typeof args !== 'string' || !args.trim()) return pair.join(',');
  const sep = args.includes('\n') ? '\n' : ',';
  const kept = args.split(/[,\n]/).map((x) => x.trim()).filter((x) => x && !isMark(x));
  return [...kept, ...pair].join(sep);
}
/** B-1789 cure (主开发 11:12Z: «the switches live where every launch road passes»): THE LAUNCH TAIL — every args list a
 *  VibeSpace launch hands Chrome (a driver config's `args`, an engine's AGENT_BROWSER_ARGS, a provider's own list, a
 *  helper's copy) ENDS with it, composed here and nowhere else: Chrome's logging off (VERBS.QUIET_LOG_ARGS, the PURE rule
 *  src/browser-stderr.js re-exports — a user's own logging switch wins) and then the keeper's launch MARK, last. `quiet: false` only for a record LAUNCHED without the
 *  switches (its stamp — the automationFlag precedent: a different launch view relaunches Chrome, so a browser running at
 *  the update keeps its view until its next launch). No mark (a provider's own list) ⇒ the switches alone. PURE.
 *  test-browser-stderr-pipe's census finds every launch road by what it calls and refuses one that marks a launch, or
 *  quiets one, any other way. (The keeper's own argv road — attachArgv, Chrome started without the driver — composes a
 *  whole argv under its own census and carries QUIET_LOG_ARGS itself.) */
function launchTail(args, mark, { quiet = true, hub = null, signinOff = false } = {}) {
  const a = quiet ? VERBS.withQuietLogging(args) : args;
  const t = signinOff ? VERBS.withSigninOff(a) : a;   // r13289: browser-level sign-in off — only a record STAMPED by the guard (its caller names the stamp)
  return mark ? withKeeperMark(t, mark, hub) : t;   // row B-456e U3: the hub's switch only beside a mark (THE PAIR)
}
/**
 * LANE BROWSER-PROPOSE (step 1, userW's fleet pod 2026-09-30: a FRESH Google sign-in refused with "This browser or app
 * may not be secure"): THE ONE LAUNCH FLAG that stops Chromium announcing automation. A CDP-launched Chromium turns the
 * `AutomationControlled` blink feature on, and that feature is what makes `navigator.webdriver` read true; the upstream
 * CLI names this very switch as its `--args` example and ships no stealth of its own (design §7.6). Measured on
 * agent-browser 0.38.1 (scripts/measure-automation-flag.mjs, the kb entry of browser-env.js): `navigator.webdriver` reads
 * false with it, headed AND headless; true without it. It hides ONE signal — a headless user agent still says
 * `HeadlessChrome` (the keeper's hidden-window rung is the answer to that) — so a site that still refuses is a proposal
 * the agent files (`blocked`), never something this flag promises.
 */
const AUTOMATION_FLAG = '--disable-blink-features=AutomationControlled';
const argListOf = (args) => (Array.isArray(args) ? args.map(String) : (typeof args === 'string' ? args.split(/[,\n]/) : [])).map((x) => x.trim()).filter(Boolean);
/** Should a config's `args` gain the flag? `{add, why}` — `off` (browser.automationFlag is off), `theirs` (the user's own
 *  args already spell an AutomationControlled value: theirs wins, whichever way it points), `their-switch` (their own
 *  `--disable-blink-features=…` switch: Chromium keeps ONE value per switch, so a second one would silently drop theirs —
 *  theirs wins, untouched), `added`. PURE. */
function automationFlagVerdict(args, { on = true } = {}) {
  if (!on) return { add: false, why: 'off' };
  const list = argListOf(args);
  if (list.some((x) => /AutomationControlled/.test(x))) return { add: false, why: 'theirs' };
  if (list.some((x) => /^--disable-blink-features(=|$)/.test(x))) return { add: false, why: 'their-switch' };
  return { add: true, why: 'added' };
}
/** A config's `args` WITH the flag when the verdict adds it — a string stays a string (joined the way it is separated),
 *  a list a list; nothing ⇒ the flag alone. Composed BEFORE `withKeeperMark` (the mark rides last, its rule unchanged). */
function withAutomationFlag(args, { on = true } = {}) {
  if (!automationFlagVerdict(args, { on }).add) return args;
  if (Array.isArray(args)) return [...args, AUTOMATION_FLAG];
  if (typeof args !== 'string' || !args.trim()) return AUTOMATION_FLAG;
  const sep = args.includes('\n') ? '\n' : ',';
  return [...args.split(/[,\n]/).map((x) => x.trim()).filter(Boolean), AUTOMATION_FLAG].join(sep);
}
/** The PRE-MARK fallback (the upgrade window): the browser CLI launches every Chrome with `--remote-debugging-port=0`
 *  (measured on 0.32.0 and 0.38.1) — a Chrome the user opened by hand carries none. Read like the mark: exact on a
 *  NUL-separated cmdline, as a word on a title-rewritten one. */
function launchedByCli(cmdline) {
  const s = String(cmdline == null ? '' : cmdline).replace(/\0+$/, '');
  return s.includes('\0') ? s.split('\0').includes('--remote-debugging-port=0') : s.split(/\s+/).includes('--remote-debugging-port=0');
}
/**
 * LANE H VERIFY r2 (M1) + r3 + r4: WHO HOLDS A PROFILE DIRECTORY'S `SingletonLock` — decided before EVERY launch on it,
 * by the orphan sweep when a daemon is found gone (a Chrome whose daemon died keeps the lock: the relaunch died "Chrome
 * exited early (exit code: 21)"), and before a heal relaunches a closed browser. → `{kind, pid, why, user?}`:
 *   `free`       no lock / a stale one / a recycled pid that does not name the directory (Chrome clears those itself)
 *   `own-orphan` THE KEEPER'S OWN, ended: alive, its command line names the directory, no live browser daemon is its
 *                parent (or grandparent), AND either it is the browser recorded (re-captured) for this record — pid AND
 *                starttime — or (r4) it carries THIS record's launch MARK (`--vibespace-keeper=<mark>`, only the keeper
 *                writes it) — or, on a directory THE KEEPER MINTED and for a launch that predates the mark (the upgrade
 *                window), it carries no mark at all but the browser CLI's own `--remote-debugging-port=0`
 *   `foreign`    anything else, refused `profile_locked` by name and never signalled: another machine's lock, an
 *                unreadable process, a live daemon still holding it, another VibeSpace launch (its mark names another
 *                record) — and (`user: true`, the ONE case whose refusal says it may be the user's own browser) a holder
 *                with no mark of ours, on any directory: a Chrome the human opened on our directory is REPORTED, never
 *                ended (r4 MAJOR 2: r3 ended it on "the directory is minted" alone — three paths, measured).
 * r3: the holder's ENVIRONMENT is no witness at all — the real 0.38.1 scrubs every AGENT_BROWSER_* from its Chrome. r4:
 * nor is the DIRECTORY — it is a property of where the process sits, not of who launched it.
 *   lock   = {host, pid} off the symlink `<host>-<pid>` · holder = the facts of that pid (browser-facts.lockHolderFacts)
 *   minted = the caller's fact that `dir` is a directory the keeper minted · recorded = the record's `browser` {pid, starttime}
 *   mark   = the value this record's launches carry (a named profile's id / an ephemeral's browser key)
 *   launchHosts = the hostnames THIS keeper's registry recorded at ITS launches on this directory (lane profile-lock-roll)
 * LANE PROFILE-LOCK-ROLL (2026-10-01, userW's pod roll): a fleet pod's home is an RWO volume — one pod mounts it at a
 * time — so the lock a pod leaves behind when it dies names a hostname that no longer exists, and Chromium (which judges
 * the lock by hostname) refuses the directory for ever: "profile_locked … names another machine … remove SingletonLock",
 * which his agent did by hand. The RWO fact is NOT assumed; the WITNESS is: a lock whose hostname is not ours but IS a
 * hostname this keeper itself recorded at a launch of this profile ⇒ `stale-previous-host` (the keeper removes the
 * Singleton files and launches). A foreign hostname this keeper never launched on stays `foreign`, refused by name — a
 * volume really shared with another machine is never guessed — with the two hostnames and the one command in the sentence.
 */
function profileLockVerdict(facts = {}) {
  // verify r3 (T1): every verdict names the ladder STEP that decided it — `hostname` (nothing of this machine holds the
  // directory; the lineage rule) or `live-holder` (a holder's own facts, or no lock at all)
  const v = profileLockVerdictCore(facts);
  return v.step ? v : { step: 'live-holder', ...v };
}
function profileLockVerdictCore({ lock = null, holder = null, hostname = '', dir = '', minted = false, recorded = null, mark = null, witnessed = false, markProves = true, preMarkAllowed = true, launchHosts = [], podStartMs = null } = {}) {
  if (!lock || !Number.isInteger(lock.pid) || lock.pid <= 0) return { kind: 'free', pid: null, why: 'no lock' };
  const pid = lock.pid;
  // B-079b N5b (lane bl-tests-a, 主开发 r6798 / r6800): A POD THAT KEEPS ITS HOSTNAME (a container restarted inside one pod, a
  // standing name across a rebuild) finds a lock of the START BEFORE IT naming THIS host and a pid of that dead process table — a
  // pid this start may have given to another program (Chromium's own rule ends a same-named process at that pid). On a pod only
  // (`podStartMs` = this pod's own start, null on every other machine: no verdict changes there), a same-host lock WRITTEN before
  // this start is «stale-previous-start», judged FIRST — before any holder rule, whose pid means nothing in this start. A lock
  // written at or after this start is a live browser's of this start: never touched here, the ladder below judges it as before.
  // r6936 MUST 1 (主开发, the round wf_7d3f0751): THE CLOCK NEVER DECIDES AGAINST A HOLDER THAT LIVES AND NAMES THIS FOLDER — the
  // link's time (a network volume stamps it with the SERVER's clock) and the pod's start (the node's clock, stepped with it) can
  // disagree, with no margin; every process of a dead start is gone, so a live holder that names this folder is of THIS start
  // whatever the times say: the rule is skipped and the ladder below judges it. «Names» is a doubt read as yes: the same text, a
  // value that is not absolute (relative to a cwd nobody read), or the keeper's real-path compare (`holder.namesDir`, unknown
  // counted as the same); an unreadable command line is a doubt too — a doubt goes to «not stale». Equal times are not «before».
  const ofThisStart = !!(holder && holder.alive && (holder.cmdline == null || holder.namesDir === true || (holder.dirs || []).some((d) => sameDir(d, dir) || !String(d).startsWith('/'))));
  if (!ofThisStart && podStartMs != null && Number.isFinite(Number(podStartMs)) && lock.writtenMs != null && Number.isFinite(Number(lock.writtenMs)) && Number(lock.writtenMs) < Number(podStartMs)) {
    const h0 = cleanHost(lock.host);
    if (h0 && hostname && h0 === cleanHost(hostname)) {
      const lockPath = `${dir ? dir.replace(/\/+$/, '') + '/' : ''}SingletonLock`;
      return { step: 'pod-start', kind: 'stale-previous-start', pid, host: h0, writtenAt: Number(lock.writtenMs), podStartAt: Number(podStartMs), why: `the lock (${lockPath}) names this machine (${h0}) but was written before this pod started — by a browser of the start before it; its pid ${pid} names nothing of this start: removed (Singleton files only), then launched`, whyJournal: `the lock (${lockPath}) names this machine but was written before this pod started — by a browser of the start before it; its pid ${pid} names nothing of this start: removed (Singleton files only), then launched` };
    }
  }
  // r4 LOW 6: the remedy that EXISTS — a lock written on another hostname is also what a renamed machine (a pod restarted
  // under a new name, a persistent home) leaves behind, and no browser on "that machine" will ever close it
  // verify r1 (F1): the HOSTNAME rule decides only when the lock's pid is NOT a live process of THIS machine naming this
  // directory. A machine renamed under a running browser (hostnamectl, a DHCP-derived macOS name, a container rename)
  // leaves a lock whose name is ours-of-yesterday and whose pid is a browser alive HERE; unlinking it would put a second
  // Chrome on the directory — Chrome's own fence refuses ANY existing lock (measured on 154: exit 21 even under a foreign
  // name), so only our takeover can land two. Alive and naming the directory ⇒ the holder rules below judge it under
  // whatever name (our orphan is ended, the user's browser refused by name); alive but unreadable ⇒ refused, never guessed.
  // verify r1 (F8): the lock's hostname is a symlink target anybody with the directory can write (4 095 bytes, any character)
  // and every sentence below prints it to the agent / the journal / the panel — ONE cleaning (the belt, HOST_MAX) first
  const lockHost = cleanHost(lock.host);
  if (lockHost && hostname && lockHost !== hostname) {
    const liveHere = !!(holder && holder.alive && holder.cmdline != null && (holder.dirs || []).some((d) => sameDir(d, dir)));
    if (!liveHere) {
      const lockPath = `${dir ? dir.replace(/\/+$/, '') + '/' : ''}SingletonLock`;
      const ours = (Array.isArray(launchHosts) ? launchHosts : []).map(cleanHost).filter(Boolean);
      // verify r3 (T1): `step: 'hostname'` — the ladder's second step decided (the first, a live holder's own facts, found none)
      if (holder && holder.alive && holder.cmdline == null) return { step: 'hostname', kind: 'foreign', pid, host: lockHost, why: `the lock (${lockPath}) was written on ${lockHost} and names pid ${pid}, which is alive on this machine but whose command line cannot be read (another user's process?) — not provably free; if nothing of yours holds the directory, remove the lock yourself: rm -f '${lockPath}'`, whyJournal: `the lock (${lockPath}) was written on ${ours.includes(lockHost) ? 'a previous name of this machine' : 'another machine\'s name'} and names pid ${pid}, which is alive on this machine but whose command line cannot be read (another user's process?) — not provably free; if nothing of yours holds the directory, remove the lock yourself: rm -f '${lockPath}'` };
      if (ours.includes(lockHost)) return { step: 'hostname', kind: 'stale-previous-host', pid, host: lockHost, why: `the lock (${lockPath}) names this machine's previous name, ${lockHost} — a launch this keeper recorded there; no browser of that name can hold this directory now: taken over`, whyJournal: `the lock (${lockPath}) names a previous name of this machine — a launch this keeper recorded there; no browser of that name can hold this directory now: taken over` };
      return { step: 'hostname', kind: 'foreign', pid, host: lockHost, why: `the lock (${lockPath}) was written on ${lockHost} and this machine is ${hostname}; no launch of this profile was ever recorded on ${lockHost}, so VibeSpace does not remove it — if a browser on ${lockHost} still uses this directory, close it there; if ${lockHost} was this machine's previous name, remove the lock yourself: rm -f '${lockPath}'`, whyJournal: `the lock (${lockPath}) was written on another machine's name; no launch of this profile was ever recorded under it, so VibeSpace does not remove it — if a browser there still uses this directory, close it there; if that name was this machine's previous one, remove the lock yourself: rm -f '${lockPath}'` };
    }
  }
  if (!holder || !holder.alive) return { kind: 'free', pid, why: 'a stale lock — its process is gone (Chrome clears it)' };
  if (holder.cmdline == null) return { kind: 'foreign', pid, why: 'its command line cannot be read (another user\'s process?)' };
  if (!(holder.dirs || []).some((d) => sameDir(d, dir))) return { kind: 'free', pid, why: 'the process at that pid does not name this directory (a recycled pid — Chrome clears the stale lock)' };
  const identity = !!(recorded && Number(recorded.pid) === pid && recorded.starttime != null && holder.starttime != null && Number(recorded.starttime) === Number(holder.starttime));
  const marks = keeperMarksOf(holder.cmdline);
  const marked = !!(mark && marks.includes(String(mark)));
  const daemonHeld = () => ({ kind: 'foreign', pid, why: `a live browser daemon (pid ${holder.daemonPid || holder.parentPid}) still holds it` });
  if (identity) return holder.parentIsDaemon ? daemonHeld() : { kind: 'own-orphan', pid, why: 'the browser this keeper recorded for it, its daemon gone' };
  // 主开发 r10133 / r10136 (row B-456e U1): A HOLDER IS ENDED ONLY ON A PROOF ABOUT ITSELF — (i) it IS the recorded process (above), or
  // (ii) its own process carries THIS hub's witness (`witnessed`: computed by the keeper's one function from the process's own facts —
  // an attach-road Chrome's output file under this data folder). The launch mark names a PROFILE, which every hub of one user shares
  // (a copy has every id), and the pre-mark shape names nothing: neither proves a holder until the mark names the hub (U3)
  if (witnessed) return holder.parentIsDaemon ? daemonHeld() : { kind: 'own-orphan', pid, why: 'its own process names this data folder (its output file)' };
  // THE PAIRED MACHINE's SIDE keeps the release's form (law 8: keyed by the profile alone there — its own row after U1): `markProves`
  // true is the device's default; the keeper's one door asks with markProves: false
  if (markProves && marked) return holder.parentIsDaemon ? daemonHeld() : { kind: 'own-orphan', pid, why: `it carries this keeper's launch mark (${keeperMarkArg(mark)})${minted ? ` on the directory it created (${dir})` : ''} and no live browser daemon is its parent` };
  if (markProves && minted && preMarkAllowed && !marks.length && launchedByCli(holder.cmdline)) return holder.parentIsDaemon ? daemonHeld() : { kind: 'own-orphan', pid, why: `a launch by the browser CLI from before the launch mark (--remote-debugging-port=0, no mark) on the directory this keeper created (${dir}), no live browser daemon its parent` };
  if (marked) return holder.parentIsDaemon ? daemonHeld() : { kind: 'foreign', pid, mine: true, why: `it carries this profile's launch mark (${keeperMarkArg(mark)}), but nothing proves THIS VibeSpace started it — every VibeSpace of this user shares that mark` };
  if (marks.length) return { kind: 'foreign', pid, why: `another VibeSpace browser holds it (its launch mark names ${marks.join(', ')}, not ${mark || 'this record'})` };
  if (holder.parentIsDaemon) return daemonHeld();
  return { kind: 'foreign', pid, user: true, why: 'VibeSpace did not start it (no VibeSpace launch mark on its command line)' };
}
/** The typed refusal a `foreign` (or a surviving `own-orphan`) lock answers — the pid named, never the raw exit 21; "it
 *  may be your own browser — close it first" ONLY for a holder VibeSpace did not start (r4: no launch mark of ours). */
function profileLockedRefusal({ label = '', dir = '', verdict = {} } = {}) {
  const v = verdict || {};
  const who = `"${label || 'this profile'}"`;
  const error = v.kind === 'survived'
    ? `${who}'s profile directory ${dir} is still held by its own orphaned browser (pid ${v.pid}), which survived SIGKILL — the browser cannot start on it; tell the user`
    // verify r1 (F5): the takeover of a previous name's lock could not remove it (a read-only volume, a directory of another
    // uid) — refused by name with the errno and the one command, never a launch that dies on the lock it left
    : v.kind === 'stale-unremovable'
      ? `${who}'s profile directory ${dir} is locked under this machine's previous name (${v.host}, pid ${v.pid} there) and VibeSpace could not remove the lock (${v.removeError || 'still present'}) — remove it yourself: rm -f '${String(dir).replace(/\/+$/, '')}/SingletonLock' — then run the command again`
    // r6936 (b): a lock of this machine's PREVIOUS START (B-079b N5b) could not be removed — its own kind and its true words (the
    // host is this machine's current name; the lock is the start before's), the same one step
    : v.kind === 'stale-start-unremovable'
      ? `${who}'s profile directory ${dir} is locked by a browser of this machine's previous start (pid ${v.pid} then) and VibeSpace could not remove the lock (${v.removeError || 'still present'}) — remove it yourself: rm -f '${String(dir).replace(/\/+$/, '')}/SingletonLock' — then run the command again`
    // verify r3 (F1): the ended orphan's own lock under a previous name could not be removed — the same shape, its own cause
    : v.kind === 'ended-unremovable'
      ? `${who}'s profile directory ${dir} is still locked under this machine's previous name (${v.host}, pid ${v.pid} there — its own browser, ended now) and VibeSpace could not remove the lock (${v.removeError || 'still present'}) — remove it yourself: rm -f '${String(dir).replace(/\/+$/, '')}/SingletonLock' — then run the command again`
    // verify r3 (F3): a previous name's lock reached the launch (it appeared after the verdict) and the launch failed on it —
    // taken over NOW, named, the one next step said (never a generic "the browser did not start")
    : v.kind === 'stale-taken-over'
      ? `${who}'s profile directory ${dir} was locked under this machine's previous name (${v.host}, pid ${v.pid} there) when the browser was launched and the launch failed on it — VibeSpace took the lock over now; run the command again`
    // lane profile-lock-roll: a lock written under ANOTHER hostname is not known to be held by anybody — the sentence names the
    // two hostnames and the one command (the verdict's `why`), never "held by a browser process"
    : v.host
      ? `${who}'s profile directory ${dir} is locked under another machine's name (${v.host}, pid ${v.pid} there): ${v.why || 'not provably this machine\'s'}. VibeSpace never removes a lock of a machine it did not launch on; then run the command again`
    // 主开发 r10002 (3): a holder the keeper KEPT (alive on this machine, not proven this hub's) — the words say what to do there: close
    // it, or the person's End on its row (the same process, checked again); never ended by VibeSpace itself
    // r10133 ten lines (7): a marked holder this VibeSpace cannot prove its own — no number, what to do there
    : v.mine
      ? `${who}'s profile directory ${dir} is open in a VibeSpace browser of this profile that this VibeSpace cannot prove it started — ${v.endable ? 'End it from its row in the Browser panel if it is yours, or stop it in the VibeSpace that started it' : 'stop it in the VibeSpace that started it, or close it by hand'}; then run the command again`
    : v.user
      ? `${who}'s profile directory ${dir} is open in a browser VibeSpace did not start (pid ${v.pid}) — it may be your own browser — close it first${v.endable ? ', or End it from its row in the Browser panel (VibeSpace checks it is still that same process)' : ''}, then run the command again (VibeSpace never ends ${v.endable ? 'it by itself' : 'a browser it did not start'}; an agent: ask the user, it may be theirs)`
      : `${who}'s profile directory ${dir} is held by another browser process (pid ${v.pid}${v.host ? ' on ' + v.host : ''}) — ${v.why || 'not provably VibeSpace\'s'}. VibeSpace does not end it${v.endable ? ' by itself' : ''}; once it has exited (stop it from the Browser panel if it is VibeSpace's${v.endable ? ', or End it from its row there — VibeSpace checks it is still that same process' : ''}), run the command again`;
  // the row's End is offered only for a holder the keeper KEPT (`endable`) — the person's words say it only then; `mine`: a VibeSpace browser
  // of this profile this one cannot prove (never «a browser VibeSpace did not start»)
  return { code: 'profile_locked', error, holderPid: Number.isInteger(v.pid) ? v.pid : null, ...(v.endable === true ? { endable: true } : {}), ...(v.mine === true ? { mine: true } : {}) };
}
// ── LANE PROFILE-LOCK-ROLL (2026-10-01): the launch-host lineage, and what a takeover leaves on the profile ──
/** The hostnames a profile's browser record says this keeper launched on (`hosts` = every distinct one, newest last;
 *  `host` = the last launch's) — a record from before the stamp inherits the registry FILE's writer (`fileHost`, the
 *  hostname stamped at the file's last save), else none. Never a guess: an empty list refuses every foreign lock. */
/** VERIFY r3 (T1): THE ONE ORDERED VERDICT — the ladder every start walks, in THIS order and no other (test-browser-share-model
 *  ④g pins it; a control that swaps two steps goes red on the ④e leg):
 *    ① live-holder  — a LIVE process naming the directory is judged by its own facts (our orphan ⇒ ended; a user's browser ⇒
 *                     refused by name; an unreadable one ⇒ refused) BEFORE any hostname rule: a machine renamed under a running
 *                     browser leaves a lock named yesterday's name at a browser alive here (r1 F1)
 *    ② hostname     — nothing of this machine holds it: a previous name of this machine (the lineage witness) ⇒ taken over;
 *                     a foreign name ⇒ refused by name; ours / none ⇒ launch
 *    ③ ended-orphan — our own orphan ENDED under a previous name left its lock: THAT lock (its pid) is removed; a removal
 *                     that fails ⇒ refused by name (r1 F5's shape — never a launch into a lock Chromium hangs on, r3 F1); a
 *                     lock that is no longer the orphan's ⇒ left for the launch's judgement (r3 F2)
 *    ④ launch
 *    ⑤ post-launch  — a launch that FAILED (or a birth death) judges the lock AGAIN: a holder not ours ⇒ named (r2 F1); a
 *                     previous name's lock that reached the launch ⇒ taken over now and named (r3 F3); else the launch's own failure
 *  `lockVerdict(facts)` answers the step the facts are at (`facts.phase`: before | ended | after-launch) with `{step, kind, …}`;
 *  the keeper only ACTS on it (ends, removes, launches, refuses). */
const LOCK_LADDER = Object.freeze([
  Object.freeze({ step: 'live-holder', phase: 'before', what: 'a live process naming the directory is judged by its own facts (our orphan ⇒ ended; a user\'s ⇒ refused by name; unreadable ⇒ refused)' }),
  Object.freeze({ step: 'hostname', phase: 'before', what: 'nothing of this machine holds it: a previous name of this machine (the lineage witness) ⇒ taken over; a foreign name ⇒ refused by name; ours or none ⇒ launch' }),
  Object.freeze({ step: 'ended-orphan', phase: 'ended', what: 'our orphan ended under a previous name left its lock: that lock (its pid) ⇒ removed; a removal that fails ⇒ refused by name; another\'s lock ⇒ left for the launch\'s judgement' }),
  Object.freeze({ step: 'launch', phase: 'launch', what: 'the launch' }),
  Object.freeze({ step: 'post-launch', phase: 'after-launch', what: 'a failed launch / a birth death judges the lock again: a holder not ours ⇒ named; a previous name\'s lock that reached the launch ⇒ taken over and named; else the launch\'s own failure' }),
]);
/** Step ③ after our orphan was ENDED (`endedPid`): `clear` = remove the three symlinks (THAT lock: a previous name's, dead,
 *  the orphan's own pid); `leave` = not the orphan's lock any more (alive, or another pid — a writer between the end and the
 *  clear: a relaunch in place, a stranger) — judged again at the launch; `none` = nothing to do (no lock; our own name's stale
 *  lock is Chromium's to clear). Never a lineage question: the proof was the LIVE command line judged before the end. */
function endedOrphanLockVerdict({ lock = null, hostname = '', alive = false, endedPid = null } = {}) {
  const base = { step: 'ended-orphan' };
  if (!lock || !Number.isInteger(lock.pid) || lock.pid <= 0) return { ...base, kind: 'none', pid: null, why: 'no lock left (the browser removed its own)' };
  const host = cleanHost(lock.host);
  if (!host || host === hostname) return { ...base, kind: 'none', pid: lock.pid, host, why: 'a lock under this machine\'s own name — Chromium clears a same-host stale lock itself' };
  if (alive) return { ...base, kind: 'leave', pid: lock.pid, host, why: `the lock now names ${host}-${lock.pid} and that pid is alive here — not the ended orphan's lock; judged again at the launch`, whyJournal: `the lock now names pid ${lock.pid} under a name other than this machine's, and that pid is alive here — not the ended orphan's lock; judged again at the launch` };
  if (endedPid != null && Number(lock.pid) !== Number(endedPid)) return { ...base, kind: 'leave', pid: lock.pid, host, why: `the lock now names ${host}-${lock.pid}, not the orphan ended (pid ${endedPid}) — left alone; judged again at the launch`, whyJournal: `the lock now names pid ${lock.pid} under a name other than this machine's, not the orphan ended (pid ${endedPid}) — left alone; judged again at the launch` };
  return { ...base, kind: 'clear', pid: lock.pid, host, why: `the ended orphan's lock named this machine's previous name ${host}`, whyJournal: 'the ended orphan\'s lock named a previous name of this machine' };
}
/** Step ⑤ after a FAILED launch / a birth death: `refuse` (a holder that is not ours — the verdict's refusal names it),
 *  `take-over` (a previous name's lock reached the launch: taken over now, named), `none` (the launch's own failure stands). */
function afterLaunchVerdict(facts = {}) {
  const v = profileLockVerdict(facts);
  if (v.kind === 'foreign') return { step: 'post-launch', kind: 'refuse', verdict: v };
  if (v.kind === 'stale-previous-host') return { step: 'post-launch', kind: 'take-over', verdict: v };
  return { step: 'post-launch', kind: 'none', verdict: v };
}
/** THE ONE entry: the facts carry their phase. */
function lockVerdict(facts = {}) {
  const phase = facts && facts.phase ? String(facts.phase) : 'before';
  if (phase === 'ended') return endedOrphanLockVerdict(facts);
  if (phase === 'after-launch') return afterLaunchVerdict(facts);
  return profileLockVerdict(facts);
}
/** A hostname as the product prints it: THE belt (peer-text), bounded at HOST_MAX (a kernel hostname is ≤ 64; a lock symlink's
 *  target is anybody's 4 095 bytes) — verify r1 (F8). */
const HOST_MAX = 255;
function cleanHost(h) { return PT.toAgentText(typeof h === 'string' ? h : (h == null ? '' : String(h)), { kind: 'line', max: HOST_MAX }).trim(); }
function launchHostsOf(rec, fileHost = null) {
  const r = rec && typeof rec === 'object' ? rec : null;
  const out = [];
  const add = (h) => { const s = cleanHost(h); if (s && !out.includes(s)) out.push(s); };
  if (r) { for (const h of Array.isArray(r.hosts) ? r.hosts : []) add(h); add(r.host); }
  if (!out.length) add(fileHost);
  return out;
}
/** VERIFY r4 (T1 S26b / T2 4): THE LINEAGE OUTLIVES THE RECORD. A conversation's own browser runs on a KEPT directory (the PVC)
 *  that outlives its record: the keeper RETIRES an ephemeral record whose conversation is not live, and a rolled pod's boot finds
 *  NOTHING live — every ephemeral record goes, its lineage with it, while the old pod's lock stays in the directory. The first
 *  life was saved by the FILE's writer (the old pod); one restart later (an Update — the remedy W3 was given) the file's writer
 *  was THIS pod and the conversation's own directory was refused as FOREIGN (userW's class on the ephemeral row, reproduced:
 *  plv4-t1.mjs S26b). `dirHosts` = the launch hosts per DIRECTORY, remembered at every launch stamp and before a record is
 *  removed, read when the record (or no record) carries none — before the file witness. Bounded; a gone directory is pruned. */
/** VERIFY r5 (T1 S32a / S34 / S35 / S36 / S42): the key is the directory's IDENTITY — the keeper passes its real path (the fleet's
 *  home is reached through a symlink, /home/vibe → /home/<name>, and the spelling flips once at the personalization: remembered
 *  under one, read under the other = the lineage orphaned, reproduced); an `ino` witness rides along (a fresh directory at a
 *  forgotten one's path is NOT that directory — a mismatch answers none); the bound is 512 (200 kept directories at one roll's
 *  boot evicted 72 lineages at 128) and what it evicts is handed back (`dirHostsEvicted`) so the keeper SAYS it; the keeper
 *  prunes on ENOENT only (a flapping PVC's EACCES / EIO at one load pruned the lineage) and says every prune.
 *  VERIFY r6 (T1 S43 / S44 / S48 / S54): the inode is NOT the witness — ext4 hands a removed directory's inode to the next mkdir
 *  (measured 20/20 on the fleet's RBD ext4; tmpfs never), so a stranger's directory put at a forgotten path was taken over; a
 *  file-level restore (every inode new, the same paths) orphaned every kept directory's lineage — the fleet's disaster-recovery
 *  path refused each as foreign; a tree under two MOUNTS (bindfs: one inode, two real paths) was two identities. THE DIRECTORY'S
 *  OWN MARKER is the witness now: `<dir>/LINEAGE_MARKER` holds a token written ONCE by the keeper at the first remember, stored on
 *  the entry as `tok`; an entry with `tok` is answered only when the directory says the same token (a restore / a copy keeps it,
 *  a fresh directory has none, a stranger's another); an entry without one (r5-era) keeps the inode rule until its next remember;
 *  a path miss with a marker is found by the token (two spellings / two mounts / a directory moved aside = ONE identity, ONE entry). */
const DIR_HOSTS_MAX = 512;
const LINEAGE_MARKER = '.vibespace-lineage';
const isLineageToken = (s) => typeof s === 'string' && /^[0-9a-f]{16,64}$/.test(s);
function rememberDirHosts(map, dir, hosts, now = Date.now(), max = DIR_HOSTS_MAX, { ino = null, tok = null } = {}) {
  const m = map && typeof map === 'object' && !Array.isArray(map) ? { ...map } : {};
  const d = typeof dir === 'string' ? dir.replace(/\/+$/, '') : '';
  const hs = (Array.isArray(hosts) ? hosts : []).map(cleanHost).filter(Boolean).slice(-8);
  if (!d || !hs.length) return m;
  const t = isLineageToken(tok) ? tok : null;
  if (t) for (const k of Object.keys(m)) if (k !== d && m[k] && m[k].tok === t) delete m[k]; // one directory, one entry — its newest spelling
  m[d] = { hosts: hs, at: Number(now) || Date.now(), ...(Number.isInteger(ino) && ino > 0 ? { ino } : {}), ...(t ? { tok: t } : {}) };
  const ks = Object.keys(m);
  if (ks.length > max) for (const k of ks.sort((a, b) => ((m[a] && m[a].at) || 0) - ((m[b] && m[b].at) || 0)).slice(0, ks.length - max)) delete m[k];
  return m;
}
/** verify r7 (T1): one token ⇒ one entry at load — among entries sharing a `tok`, the NEWEST by `at` stays (a tie: the first listed). */
function dedupeDirHostsByToken(map) {
  const m = map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  const best = new Map(); // tok → key
  for (const k of Object.keys(m)) { const e = m[k]; if (!e || !isLineageToken(e.tok)) continue; const have = best.get(e.tok); if (!have || (Number(e.at) || 0) > (Number(m[have].at) || 0)) best.set(e.tok, k); }
  const out = {};
  for (const k of Object.keys(m)) { const e = m[k]; if (e && isLineageToken(e.tok) && best.get(e.tok) !== k) continue; out[k] = e; }
  return out;
}
/** The entries a load's token dedupe dropped (`{key, keptAs}` each) — the keeper says them. */
function dirHostsDeduped(raw) {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const kept = dedupeDirHostsByToken(Object.fromEntries(Object.entries(r).filter(([k, v]) => typeof k === 'string' && v && typeof v === 'object').map(([k, v]) => [k.replace(/\/+$/, ''), v])));
  const byTok = Object.fromEntries(Object.keys(kept).filter((k) => kept[k] && isLineageToken(kept[k].tok)).map((k) => [kept[k].tok, k]));
  return Object.keys(r).map((k) => k.replace(/\/+$/, '')).filter((k) => !(k in kept) && r[k] && typeof r[k] === 'object' && isLineageToken(r[k].tok)).map((k) => ({ key: k, keptAs: byTok[r[k].tok] || null }));
}
/** The directories `next` no longer remembers (what a remember's bound evicted) — the keeper says them. */
function dirHostsEvicted(prev, next) {
  const p = prev && typeof prev === 'object' ? prev : {}, n = next && typeof next === 'object' ? next : {};
  return Object.keys(p).filter((k) => !(k in n));
}
/** A lineage remembered under one spelling moved to the directory's identity (hosts united newest-last, the newer `at`, the inode and the token either). */
function rekeyDirHosts(map, from, to) {
  const m = map && typeof map === 'object' && !Array.isArray(map) ? { ...map } : {};
  const f = typeof from === 'string' ? from.replace(/\/+$/, '') : '', t = typeof to === 'string' ? to.replace(/\/+$/, '') : '';
  if (!f || !t || f === t || !m[f]) return m;
  const a = m[f], b = m[t] || null;
  const hosts = []; for (const h of [...((b && b.hosts) || []), ...(a.hosts || [])]) { const s = cleanHost(h); if (s && !hosts.includes(s)) hosts.push(s); }
  m[t] = { hosts: hosts.slice(-8), at: Math.max(Number(a.at) || 0, (b && Number(b.at)) || 0), ...(Number.isInteger(a.ino) && a.ino > 0 ? { ino: a.ino } : (b && Number.isInteger(b.ino) && b.ino > 0 ? { ino: b.ino } : {})), ...(isLineageToken(a.tok) ? { tok: a.tok } : (b && isLineageToken(b.tok) ? { tok: b.tok } : {})) };
  delete m[f];
  return m;
}
/** VERIFY r7 (T1 the marker table / T2 ①): A TOKEN IS HONOURED FOR AT MOST ONE DIRECTORY AT A TIME. r6 found a path miss by the
 *  token anywhere in the map and the next remember deleted every OTHER entry with that token ("one directory, one entry") — so an
 *  agent's `cp -a` of a profile directory (the marker rides along) was honoured beside its original, its remember STOLE the
 *  original's entry, and once the copy was deleted the original's own old-pod lock was refused as FOREIGN (reproduced: plv7-t1
 *  S56 / S56b / S56c / S61 — a stranger's directory carrying a copy of OUR marker took the lineage the same way). The RULE that
 *  tells a restore from a copy is the token's BEARER — the directory at the entry's own path, asked NOW (`bearer(key)` → its
 *  marker + inode, null when gone): the bearer gone or carrying another / no token ⇒ the token moved here (a rename, a restore
 *  elsewhere, a re-keyed spelling) ⇒ honoured, via `token`; the bearer still says the token with the SAME inode ⇒ one tree under
 *  two mounts (bindfs: one inode, two devices — the owner's box) ⇒ honoured, via `token` / `mount`; the bearer still says it with
 *  ANOTHER inode ⇒ a COPY ⇒ `none`, `why: 'copy'`, `key` = the original, `fresh: true` (the keeper mints the copy its OWN marker at
 *  its first remember, so no remember ever deletes the original's entry). A reader that asks about the token without answering for
 *  the bearer is FAIL-CLOSED on a path miss (`why: 'bearer-unknown'`): the keeper always answers for it. The marker never outranks a
 *  LIVE holder: this is the lineage read at ladder step ② only — step ① (a live process naming the directory) ran before it.
 *  → `{hosts, via: 'path'|'token'|'none', key, why, fresh}` — `why`: path | r5era | inode | marker-absent | marker-stranger |
 *  no-entry | moved | mount | copy | bearer-unknown. */
function lineageVerdict(map, dir, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {}; const { ino = null, tok = null, bearer = null } = o;
  const asked = Object.prototype.hasOwnProperty.call(o, 'tok'); // a reader that ASKS about the marker is held to it (the keeper always asks); a bare read keeps the r5 rule
  const none = (why, key = null) => ({ hosts: [], via: 'none', key, why, fresh: why === 'copy' });
  const d = typeof dir === 'string' ? dir.replace(/\/+$/, '') : '';
  const m = map && typeof map === 'object' && !Array.isArray(map) ? map : null;
  if (!m) return none('no-entry');
  const t = isLineageToken(tok) ? tok : null;
  const hostsOf = (e) => (Array.isArray(e.hosts) ? e.hosts.map(cleanHost).filter(Boolean) : []);
  const e = d ? m[d] || null : null;
  let miss = 'no-entry';
  if (e) {
    if (asked && isLineageToken(e.tok)) {
      if (e.tok === t) return { hosts: hostsOf(e), via: 'path', key: d, why: 'path', fresh: false };
      miss = t ? 'marker-stranger' : 'marker-absent';
    } else if (Number.isInteger(ino) && ino > 0 && Number.isInteger(e.ino) && e.ino > 0 && e.ino !== ino) miss = 'inode';
    else return { hosts: hostsOf(e), via: 'path', key: d, why: 'r5era', fresh: false };
  }
  if (!t) return none(miss);
  const k = Object.keys(m).find((x) => x !== d && m[x] && m[x].tok === t);
  if (!k) return none(miss === 'no-entry' ? 'no-entry' : miss);
  if (typeof bearer !== 'function') return none('bearer-unknown', k);
  let b = null; try { b = bearer(k); } catch { b = null; }
  const bt = b && isLineageToken(b.tok) ? b.tok : null;
  if (!b || bt !== t) return { hosts: hostsOf(m[k]), via: 'token', key: k, why: 'moved', fresh: false };
  const bi = b && Number.isInteger(b.ino) && b.ino > 0 ? b.ino : null;
  if (bi && Number.isInteger(ino) && ino > 0 && bi === ino) return { hosts: hostsOf(m[k]), via: 'token', key: k, why: 'mount', fresh: false };
  return none('copy', k);
}
/** The launch hosts remembered for a directory (none ⇒ []) — `lineageVerdict`'s hosts (r6's reader, kept for every caller). */
function dirHostsOf(map, dir, opts = {}) { return lineageVerdict(map, dir, opts).hosts; }
/** VERIFY r7 (T2 ③, userW's EXACT upgrade): THE ONE WITNESS A 2.369.199 REGISTRY LEFT. A fleet pod's checkout is pulled at the
 *  boot after a roll, so the first run of this code is on the NEW pod against the OLD file — no `host`, no `dirHosts`, no marker
 *  (read on userW's pod: 2.369.199, `host: null`, every record `hosts: null`); the file's writer is NOBODY and every kept directory
 *  with the old pod's lock was refused as foreign (plv7-t1 S59a / S59a-eph — his original incident, once more, on the upgrade
 *  itself). What .199 DID record is its own browser: `rec.browser = {pid, starttime, dir}` — and the lock the dead pod left is
 *  `<oldPod>-<that pid>` in that directory. A lock naming the pid THIS keeper recorded as its own browser on THIS directory was
 *  written by that browser; the hostname on it is the name this volume was under then ⇒ a previous name of this machine. Bounded
 *  to a LEGACY record (no launch-host lineage at all — the upgrade window) on its own directory; never a guess about the volume.
 *  VERIFY r8 (T2 ⑥, the fleet's OTHER order): the new pod's boot pull can be REFUSED — userW's package-lock.json is dirty against
 *  .199 (read on his pod, 2026-10-02) and every bump touches it, so `git pull --ff-only` refuses and the .199 keeper boots FIRST on
 *  the new pod; .199's own boot NULLS `rec.browser` (reapOrphan: the Chrome is dead) and REMOVES every ephemeral record (reconcile)
 *  before .200 ever runs (plv8-t1 S70, reproduced with the real .199 keeper). What .199 leaves on a NAMED record then is `rec.cdpUrl`
 *  (its boot never touches it), and what Chrome leaves in the directory is `DevToolsActivePort` (`<port>\n/devtools/browser/<GUID>`)
 *  — MEASURED on 0.38.1 + Chrome 154: equal to the record's cdpUrl, written by the same launch 176 ms after the lock, both surviving
 *  a SIGKILL. A directory whose DevToolsActivePort is the record's own CDP endpoint was last launched by that record's browser, so the
 *  lock beside it is that launch's ⇒ the second witness form (`devtools`). (The ephemeral record is gone with every witness: refused
 *  by name and said — held.) VERIFY r8 (T2 ①): a witness fact is this record's only if it was written DURING the record's own life —
 *  the lock's ctime / the port file's mtime ≥ `rec.startedAt` − `slackMs` (5 s: the record is stamped BEFORE its daemon spawns and
 *  Chrome writes the lock after, on the same node's clock — a lock that predates the record could not be its browser's: a reused pid;
 *  plv8-t1 S71) — `lockAt` / `devtools.at` are the keeper's lstat facts, absent ⇒ not judged.
 *  (Since 2.369.397 no boot pulls on any pod — the «boot pull» above is the fleet's order as it was, before lane hub-sync-holds 12a.)
 *  → `{host, form: 'pid' | 'devtools'}` (the host cleaned) or null. */
function legacyLockWitness({ rec = null, lock = null, lockAt = null, devtools = null, dir = '', hostname = '', slackMs = 5000 } = {}) {
  const r = rec && typeof rec === 'object' ? rec : null;
  if (!r || launchHostsOf(r).length) return null;
  if (!lock || !Number.isInteger(Number(lock.pid)) || Number(lock.pid) <= 0) return null;
  const b = r.browser && typeof r.browser === 'object' ? r.browser : null;
  const own = (b && typeof b.dir === 'string' && b.dir) || (typeof r.dir === 'string' && r.dir) || '';
  if (!dir || (own && !sameDir(own, dir))) return null;
  const h = cleanHost(lock.host);
  if (!h || h === cleanHost(hostname)) return null;
  const started = Number(r.startedAt);
  const inLife = (at) => !(Number.isFinite(started) && started > 0 && Number.isFinite(Number(at)) && Number(at) > 0 && Number(at) < started - slackMs);
  if (!inLife(lockAt)) return null; // the lock predates the record's own life: not its browser's
  if (b && Number.isInteger(Number(b.pid)) && Number(b.pid) > 0 && Number(lock.pid) === Number(b.pid)) return { host: h, form: 'pid' };
  const ep = cdpEndpointOf(r.cdpUrl); const dt = devtools && typeof devtools === 'object' ? devtools : null;
  if (ep && dt && Number(dt.port) === ep.port && typeof dt.path === 'string' && dt.path === ep.path && inLife(dt.at)) return { host: h, form: 'devtools' };
  return null;
}
/** `DevToolsActivePort` as Chrome writes it into a profile directory (`<port>\n/devtools/browser/<GUID>\n`) → {port, path} | null. */
function parseDevToolsActivePort(text) {
  const t = String(text || '').split('\n').map((x) => x.trim()); const port = Number(t[0]); const p = t[1] || '';
  return Number.isInteger(port) && port > 0 && port < 65536 && /^\/devtools\/browser\/[A-Za-z0-9-]{8,}$/i.test(p) ? { port, path: p } : null;
}
/** A loopback CDP url (the record's `cdpUrl`) → its endpoint {port, path} | null. */
function cdpEndpointOf(url) {
  const m = /^wss?:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):(\d+)(\/devtools\/browser\/[A-Za-z0-9-]{8,})\/?$/i.exec(String(url || '').trim());
  return m ? { port: Number(m[1]), path: m[2] } : null;
}
/** The record's lineage WITH this launch's hostname (distinct, newest last, bounded). */
function withLaunchHost(rec, hostname, { max = 8 } = {}) {
  const h = cleanHost(hostname);
  const hosts = launchHostsOf(rec).filter((x) => x !== h);
  if (h) hosts.push(h);
  return { host: h || null, hosts: hosts.slice(-max) };
}
/** How long the panel says "renamed from <old>" after a takeover. */
const RENAMED_SHOWN_MS = 24 * 3600 * 1000;
/** The takeover a profile carries while it is worth showing: `{host, at}` for RENAMED_SHOWN_MS after it, else null. */
function renamedFromFact(p, now = Date.now()) {
  const r = p && p.renamedFrom && typeof p.renamedFrom === 'object' ? p.renamedFrom : null;
  const host = r ? cleanHost(r.host) : '';
  if (!host) return null;
  const at = Number(r.at) || 0;
  if (!(at > 0) || (Number(now) || 0) - at > RENAMED_SHOWN_MS) return null;
  return { host, at };
}
/**
 * OWNER RULING A — the pre-upgrade case: a conversation PINNED to a profile before this version was handed the
 * profile's DIRECTORY, so its own temporary browser may hold the directory's lock right now (its launch mark names the
 * conversation's browser key, not the profile). The keeper never ends it by itself (a used browser is never killed); the
 * refusal names the BUTTON — and that it also stops by itself a few minutes after that conversation's turn ends (the
 * B-325a release). `holderKey` = the browser key the holder's mark names.
 */
function ephemeralHolderRefusal({ label = '', holderPid = null, holderName = '' } = {}) {
  const who = `"${label || 'this profile'}"`;
  const conv = holderName ? `the conversation "${holderName}"` : 'a conversation';
  return { code: 'profile_locked', holderPid: Number.isInteger(holderPid) ? holderPid : null,
    error: `${who} is open in ${conv}'s own browser (a pin from before this version handed it this profile's folder, or the folder was adopted while that browser ran) — ask the user to press Stop on that browser in the Agent browser panel (Temporary browsers), then run the command again; it also stops by itself a few minutes after that conversation's turn ends` };
}
// ── LANE H VERIFY r5 (2026-09-25) MAJOR 1: A HEAL IS EVIDENCE-BOUND AND BUDGETED ──
// r4's heal (the keeper's own `get cdp-url` relaunching a closed profile browser in its live daemon) remembered nothing but
// the failed-heal gate, and cleared its evidence after every answer: a Chrome that died ~1 s after every relaunch was
// relaunched on EVERY tick, forever (12/12 real ticks in 60 s, ≈600 CPU-s/h, `ready`, no notice), and one that died before
// the recapture left `ready` with no browser and no verdict (nothing healed it again). The rules: a relaunch is COUNTED in a
// per-record ledger that is persisted with the record; HEAL_BUDGET relaunches inside HEAL_WINDOW_MS and the next closure is
// `browser_unstable` — no more relaunches, ONE For-you notice, until a stop (the panel's Stop) ends the record; a heal (or a
// start) after which no browser process is identified is `browser_closed` by name, retried after HEAL_RETRY_MS by the tick
// (a verb at once). Never a loop.
/** Relaunches a record may make inside HEAL_WINDOW_MS before it is `browser_unstable`. */
const HEAL_BUDGET = 3;
const HEAL_WINDOW_MS = 10 * 60 * 1000;
// ── B-47f9 (lane browser-reliability, 2026-10-02): A SECOND, LONGER TIER ──
// The 10-minute window slides: a browser closing every 4 minutes never had 3 relaunches inside it, so it was restarted
// on every closure for as long as a lease held it — 6/6 in 24 minutes, never unstable, nobody told (lane H's verify LOW 2,
// "a known bound"). A second tier counts the same attempts over a day: HEAL_DAY_BUDGET relaunches inside HEAL_DAY_MS ⇒
// the same `browser_unstable`, the same ONE notice (its words name the day). The ledger keeps a day of attempts.
/** Relaunches a record may make inside HEAL_DAY_MS (the slow closer's tier) before it is `browser_unstable`. */
const HEAL_DAY_BUDGET = 10;
const HEAL_DAY_MS = 24 * 60 * 60 * 1000;
/** A closure a relaunch attempt made (a failed relaunch, a browser that died before it was identified) is retried by the
 *  tick after this — counted from THAT close; a refusal that attempted nothing (another browser holds the directory, a
 *  provider that cannot start) never arms it. A verb retries at once. */
const HEAL_RETRY_MS = 30000;
// ── LANE H VERIFY r6 (2026-09-25) MINOR 1: A FAILED RELAUNCH ASK IS NOT A RELAUNCH ──
// r5 counted the attempt BEFORE `get cdp-url`, so an ask the binary refused (no CDP url — "Chrome exited early", nothing
// started) spent the budget like a relaunch that spawned a Chrome: three of them (93 s on the 30 s gate) and the profile was
// `browser_unstable` with words about a browser that "closed each time" — a transient fault (the binary mid-reinstall, the
// profile folder unreadable, a full disk) turned a self-retrying state into a manual Stop. Now an ATTEMPT is a relaunch whose
// url answered (a browser was produced, whether or not it then died); a failed ask keeps the 30 s gate and its OWN streak
// (`failed: {count, since}`, ended by the next url answered) with its OWN cap and words: HEAL_FAIL_BUDGET consecutive failed
// asks spanning at least HEAL_FAIL_SPAN_MS ⇒ `browser_unstable` "could not be started". A count AND a span: a verb retries
// at once, so a burst of commands during a short fault reaches the count in seconds and never the span; the tick asks once
// per HEAL_RETRY_MS, so ten tick-paced asks reach both together.
/** Consecutive failed relaunch ASKS (nothing started) before `browser_unstable` "could not be started"… */
const HEAL_FAIL_BUDGET = 10;
/** …and the least time they must span (what HEAL_FAIL_BUDGET asks paced by the tick's gate take: 4.5 min). */
const HEAL_FAIL_SPAN_MS = (HEAL_FAIL_BUDGET - 1) * HEAL_RETRY_MS;
// ── lane browser-unstable-rejudge (the owner's instance, 2026-10-06: systemd-oomd killed the GNOME session at 01:44, both
// profiles' Chromes were Wayland clients and died with it; every relaunch ask went to a 42-h-old daemon whose FROZEN env
// named the dead compositor, ten failed, both parked `failing` — and the verdict outlived the compositor's return at 03:36
// and the 16:32 restart for 15 h): A PARKED VERDICT IS RE-JUDGED WHEN ITS FACT CHANGES OR THE WORLD RESTARTS, and A RELAUNCH
// NEVER REUSES A FROZEN LAUNCH ENV. The fact = the display (src/browser-display.js displayKey): `failing` records the key it
// was parked under (`heals.unstableDisplay`); a key now that differs, or the boot that adopted the daemon, earns ONE fresh
// ask (a new daemon, the display probed now) — never a timer, never the ten-ask budget. The B-47f9 `closing` tiers unchanged.
/** The failed relaunch ask that is made by a FRESH daemon instead (its 2 predecessors went to the daemon) — when the display
 *  that daemon was launched under is not the display now (its env is stale: its relaunch can never find the display). */
const HEAL_FRESH_AT = 3;
/** A record's heal ledger as stored (a hand-edited store never throws): attempt times (finite, positive, the newest 20),
 *  the last outcome, when the unstable notice was filed, the count the unstable verdict named, (r6) the failed-ask streak
 *  `{count, since}` (null when none), and which verdict the unstable record carries — `unstableKind` 'failing' (the asks
 *  kept failing, `unstableSpanMs` the time they spanned) or null (the browser kept closing — every record from before r6). */
function healLedger(x) {
  const h = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const num = (v) => { const n = typeof v === 'number' ? v : NaN; return Number.isFinite(n) && n > 0 ? n : null; };
  const attempts = (Array.isArray(h.attempts) ? h.attempts : []).map(num).filter((n) => n !== null).slice(-(HEAL_DAY_BUDGET * 2));
  const f = h.failed && typeof h.failed === 'object' && !Array.isArray(h.failed) ? h.failed : null;
  const failed = f && Number.isInteger(f.count) && f.count > 0 && num(f.since) !== null ? { count: f.count, since: num(f.since) } : null;
  return { attempts, lastOutcome: typeof h.lastOutcome === 'string' && h.lastOutcome ? h.lastOutcome : null, noticedAt: num(h.noticedAt), unstableCount: Number.isInteger(h.unstableCount) && h.unstableCount > 0 ? h.unstableCount : null,
    failed, unstableKind: h.unstableKind === 'failing' ? 'failing' : null, unstableSpanMs: num(h.unstableSpanMs), unstableWindowMs: num(h.unstableWindowMs),
    unstableDisplay: typeof h.unstableDisplay === 'string' && h.unstableDisplay ? h.unstableDisplay : null, noticeId: typeof h.noticeId === 'string' && h.noticeId ? h.noticeId : null }; // lane browser-unstable-rejudge
}
/** May a record relaunch its browser NOW? → `{ok, count, recent, kept, windowMs}`: `recent` = the attempts inside the short
 *  window, `kept` = those inside the day (the ledger keeps these), `count` / `windowMs` = the tier that judged; budget
 *  attempts in the short window, or (B-47f9) dayBudget in the day ⇒ ok:false (`browser_unstable`). */
function healBudgetVerdict({ attempts = [], now = 0, budget = HEAL_BUDGET, windowMs = HEAL_WINDOW_MS, dayBudget = HEAL_DAY_BUDGET, dayMs = HEAL_DAY_MS } = {}) {
  const t = Number(now) || 0;
  const valid = (Array.isArray(attempts) ? attempts : []).filter((a) => typeof a === 'number' && Number.isFinite(a));
  const recent = valid.filter((a) => a > t - windowMs);
  const kept = valid.filter((a) => a > t - Math.max(windowMs, dayMs));
  if (recent.length >= budget) return { ok: false, code: 'browser_unstable', count: recent.length, recent, kept, windowMs };
  if (kept.length >= dayBudget) return { ok: false, code: 'browser_unstable', count: kept.length, recent, kept, windowMs: dayMs };
  return { ok: true, code: null, count: recent.length, recent, kept, windowMs };
}
/** r6 MINOR 1: may a record keep ASKING its daemon to relaunch after `failed` (the streak of consecutive asks the binary
 *  refused)? → `{ok, count, spanMs}`; HEAL_FAIL_BUDGET of them spanning ≥ HEAL_FAIL_SPAN_MS ⇒ ok:false (`browser_unstable`). */
function failedAskVerdict({ failed = null, now = 0, budget = HEAL_FAIL_BUDGET, spanMs = HEAL_FAIL_SPAN_MS } = {}) {
  const f = failed && Number.isInteger(failed.count) && failed.count > 0 && Number.isFinite(failed.since) ? failed : null;
  const count = f ? f.count : 0;
  const span = f ? Math.max(0, (Number(now) || 0) - f.since) : 0;
  return count >= budget && span >= spanMs ? { ok: false, code: 'browser_unstable', count, spanMs: span } : { ok: true, code: null, count, spanMs: span };
}
/** lane browser-unstable-rejudge: is a PARKED record asked once more? → `{ask, why, seed}`. Only a `failing` verdict (the asks
 *  failed — a fact of the world, not of the browser) is re-judged: at the BOOT that adopted its daemon (a restart is a new
 *  world) ⇒ ask, why 'boot'; when the display key now differs from the one it was parked under ⇒ ask, why 'display'; a
 *  record parked before this lane (no key) and no boot ⇒ no ask, `seed` (the key now is recorded); else none. Each ask
 *  records the key it was made under, so one change earns one ask — never a timer, never a loop. */
function rejudgeVerdict({ unstable = null, parked = null, now = null, boot = false } = {}) {
  if (unstable !== 'failing') return { ask: false, why: null, seed: false };
  if (boot === true) return { ask: true, why: 'boot', seed: false };
  if (typeof parked !== 'string' || !parked) return { ask: false, why: null, seed: typeof now === 'string' && !!now };
  if (typeof now === 'string' && now && now !== parked) return { ask: true, why: 'display', seed: false };
  return { ask: false, why: null, seed: false };
}
/** lane browser-unstable-rejudge: is THIS failed-ask rung a FRESH daemon? → true when the streak so far (`failed`) makes this
 *  the HEAL_FRESH_AT-th ask or later AND the display the daemon was launched under (`launched`, a displayKey) is not the
 *  display now (`now`) — a relaunch through that daemon carries its frozen env and is not a relaunch. Unknown keys ⇒ false. */
function freshDaemonDue({ failed = null, launched = null, now = null, at = HEAL_FRESH_AT } = {}) {
  const n = failed && Number.isInteger(failed.count) && failed.count > 0 ? failed.count : 0;
  return n + 1 >= at && typeof launched === 'string' && !!launched && typeof now === 'string' && !!now && launched !== now;
}
const windowWords = (ms) => { const m = Number(ms) || HEAL_WINDOW_MS; return m >= 2 * 3600e3 ? `${Math.round(m / 3600e3)} h` : `${Math.max(1, Math.round(m / 60000))} min`; };
/** The refusal a lease / a view / an attach gets while a profile's browser is `browser_unstable` — `kind` 'closing' (it was
 *  started again and closed each time) or (r6) 'failing' (every ask to start it again failed: no browser was started). */
function unstableText({ label = '', count = HEAL_BUDGET, windowMs = HEAL_WINDOW_MS, kind = 'closing', spanMs = null } = {}) {
  if (kind === 'failing') return `"${label || 'this profile'}"'s browser could not be started — VibeSpace asked for it ${count} times in ${windowWords(spanMs || HEAL_FAIL_SPAN_MS)} and every ask failed (no browser started), so it stopped trying by itself (never a loop). Press Stop on it in the Browser panel (⚙ → Tools → Agent browser…) — that resets it — then run the command again; if it still cannot start, something keeps it from starting (the browser program missing or being reinstalled, its profile folder unreadable, a full disk)`;
  return `"${label || 'this profile'}"'s browser keeps closing — it was started again ${count} times in ${windowWords(windowMs)} and closed each time, so VibeSpace stopped starting it by itself (never a loop). Press Stop on it in the Browser panel (⚙ → Tools → Agent browser…) — that resets it — then run the command again; if it keeps closing, something ends it (a page that crashes it, its window being closed, too little memory)`;
}
/** The ONE For-you notice (origin browser) a profile's unstable browser files — the profile and the count named. */
function unstableNotice({ label = '', count = HEAL_BUDGET, windowMs = HEAL_WINDOW_MS, kind = 'closing', spanMs = null } = {}) {
  const who = `"${label || 'this profile'}"`;
  if (kind === 'failing') {
    const span = windowWords(spanMs || HEAL_FAIL_SPAN_MS);
    return {
      text: `Agent browser ${who} could not be started — VibeSpace stopped trying after ${count} failed attempts in ${span}`,
      detail: `Its browser closed, and VibeSpace asked for it again ${count} times in ${span}; every ask failed and no browser started — the browser program missing or being reinstalled, its profile folder unreadable, or a full disk. VibeSpace no longer tries by itself, and an agent's browser commands on it answer browser_unstable. Press Stop on ${who} in ⚙ → Tools → Agent browser… (that resets it); the next command then starts it fresh.`,
    };
  }
  return {
    text: `Agent browser ${who} keeps closing — VibeSpace stopped starting it again after ${count} restarts in ${windowWords(windowMs)}`,
    detail: `Its browser was started again ${count} times in ${windowWords(windowMs)} and closed each time — a page that crashes it, its window being closed, or too little memory. VibeSpace no longer restarts it by itself, and an agent's browser commands on it answer browser_unstable. Press Stop on ${who} in ⚙ → Tools → Agent browser… (that resets it); the next command then starts it fresh.`,
  };
}

/** Boot ADOPTION: a browser record comes back `ready` only when its daemon is
 *  the recorded process (pid AND starttime) AND the CLI says that namespace is
 *  active; otherwise it is recorded ended with the reason, and an unproven pid
 *  is left alone. */
function adoptVerdict(rec, { verdict, active } = {}) {
  if (!rec || !isLiveBrowser(rec)) return null;
  if (verdict === 'gone') return { state: 'stopped', lastError: 'the browser daemon exited while VibeSpace was down' };
  if (verdict === 'unproven') return { state: 'stopped', lastError: `pid ${rec.pid} is not provably the recorded daemon (starttime differs or is unreadable) — left alone, never signalled` };
  if (!active) return { state: 'stopped', lastError: 'the recorded daemon is alive but its namespace no longer answers' };
  return { state: 'ready', adopted: true };
}
/** The environment a session attached to a profile browses WITH: the
 *  profile's daemon namespace + the session's OWN context inside it (§3.4 —
 *  the tab is the unit, the browser is shared) + the keeper browser's CDP url
 *  (naive study 2: never the profile's directory — see below).
 *  `AGENT_BROWSER_SESSION` stays the session's key so `close` is scoped to it. */
/** A LOOPBACK CDP url (ws/http on 127.0.0.1 / localhost / [::1]) — the only kind a session is ever handed (§6.1). */
function isLoopbackCdpUrl(u) { return !!u && /^(ws|http)s?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?(\/|$)/.test(String(u)); }
/**
 * The env an ATTACHED session's commands run under: its OWN session name in
 * the profile's namespace, reaching the keeper's ONE browser over a LOOPBACK
 * CDP url (a local launch's own, or the hub-side forward of a paired /
 * external one, §6.1 / §7.3), so it gets its own tab in that browser.
 * NAIVE STUDY 2 (2026-09-25 — the "bank" profile never started): THE KEEPER IS
 * THE ONLY LAUNCHER OF A PROFILE BROWSER, so the profile DIRECTORY is never
 * handed to a session. Measured on the real 0.38.1: a second session given
 * `AGENT_BROWSER_PROFILE` on a directory the keeper's browser holds starts its
 * OWN Chrome there and dies on `SingletonLock: File exists` (exit 21), every
 * launch, and the live view's `stream status` included; given the CDP url,
 * two sessions each get their own tab in the one Chrome. No loopback CDP url
 * ⇒ `null`: the caller refuses BY NAME (`browser_no_cdp`), never a directory
 * fallback. (`profileDir` is accepted and ignored — the old signature.)
 */
function attachedEnvFor({ browserKey, profileId, cdpUrl = null, socketDir = null }) {
  if (!isProfileId(profileId)) return [];
  if (!isLoopbackCdpUrl(cdpUrl)) return null;
  return [
    `AGENT_BROWSER_SESSION=${sessionNameFor(String(browserKey || ''))}`,
    `AGENT_BROWSER_NAMESPACE=${sessionNameFor(profileId)}`,
    `AGENT_BROWSER_CDP=${cdpUrl}`,
    'AGENT_BROWSER_IDLE_TIMEOUT_MS=0',
    // lane one-browser-b1: a browser on the ATTACH road names its config's own socket root (the keeper's calls run there
    // too — the CLI sets it on the child last, src/routes/browser.js envBasis), so `close --all` never crosses configs
    ...(typeof socketDir === 'string' && socketDir.startsWith('/') ? [`AGENT_BROWSER_SOCKET_DIR=${socketDir}`] : []),
  ];
}
/** Is this env pair the CDP endpoint (the ONE pair `use --print` withholds —
 *  §5.1: `use` never prints a CDP url; the subshell and the `--` form carry it
 *  without printing it)? */
function isCdpPair(kv) { return /^AGENT_BROWSER_CDP=/.test(String(kv || '')); }
/** Re-point a loopback CDP url at the hub's forward of it: the scheme and
 *  the path survive, only host:port changes (`ws://127.0.0.1:9222/devtools/…`
 *  → `ws://127.0.0.1:<localPort>/devtools/…`). A bare port becomes an http
 *  endpoint (agent-browser resolves /json/version itself). */
function forwardedCdpUrl(remote, localPort) {
  const lp = Number(localPort);
  if (!Number.isInteger(lp) || lp < 1 || lp > 65535) return null;
  const s = String(remote == null ? '' : remote).trim();
  if (/^\d{1,5}$/.test(s) || !s) return `http://127.0.0.1:${lp}`;
  const m = /^((?:ws|http)s?):\/\/[^/]+(\/.*)?$/.exec(s);
  if (!m) return null;
  return `${m[1]}://127.0.0.1:${lp}${m[2] || ''}`;
}
/** The port a loopback CDP url names, or null. */
function cdpPortOf(url) {
  const m = /^(?:ws|http)s?:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):(\d{1,5})(?:\/|$)/.exec(String(url || '').trim());
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n > 0 && n < 65536 ? n : null;
}

// ═══ P1 second half — THE ATTACHMENT SET, HANDLES, THE TWO REFUSALS, THE AUDIT
// (§3.7 + §3.8). A session holds a SET of attachments (its leases on
// profiles, each with a short alias) of which at most ONE is the default; a
// bare command lands on the default, and once the set has two or more
// members a command must NAME a handle — a typed refusal, never a guess.
// PURE: the keeper asks these with its own registry, the suite drives them
// with a literal one, and the CLI prints the codes verbatim.

// ── §3.7 aliases ──────────────────────────────────────────────────────────
const ALIAS_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;
/** A label's slug, made unique against `taken`: "Work account" → `work-account`,
 *  then `work-account-2`. Never empty (a label with no usable character gets
 *  the profile id itself). */
function aliasFor(label, taken = [], fallback = '') {
  let base = String(label == null ? '' : label).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
  if (!base) base = String(fallback || 'profile').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'profile';
  const used = new Set((taken || []).map((a) => String(a).toLowerCase()));
  if (!used.has(base)) return base;
  for (let n = 2; n < 1000; n++) { const c = `${base}-${n}`; if (!used.has(c)) return c; }
  return `${base}-${Date.now().toString(36)}`;
}
function isAlias(v) { return ALIAS_RE.test(String(v || '')); }
/** A child handle for a sub-agent: `bk-<parent>.<n>` (§3.7 / D23). */
function childHandleFor(parentKey, n) { return `${parentKeyOf(parentKey)}.${Math.max(1, Math.floor(Number(n) || 1))}`; }
/** Does this string look like a FILESYSTEM PATH rather than a registry handle?
 *  `agent-browser`'s own `--profile` takes a name OR a path (§1.4) — ours takes
 *  a handle only, and the two must be told apart LOUDLY (§3.7's last row). */
function looksLikePath(v) {
  const s = String(v == null ? '' : v).trim();
  return !!s && (s.startsWith('/') || s.startsWith('./') || s.startsWith('../') || s.startsWith('~') || s.includes('/') || s.startsWith('\\') || /^[A-Za-z]:[\\/]/.test(s));
}

// ── §3.7 the attachment set ───────────────────────────────────────────────
/**
 * The attachment set of ONE browser key, derived from the registry: its
 * leases (children EXCLUDED — a child is its own handle, listed beside the
 * set), each named by its alias (stored on the lease, else the label's slug),
 * and the DEFAULT: the pin when it is among the attachments, else the only
 * attachment when there is exactly one, else NONE (two or more with no pin
 * among them ⇒ every command must name a handle). `fingerprint` is what
 * §3.8's layer ① watches: it moves when the default moves, when a member is
 * added and when one is removed — and on nothing else.
 *
 *   @returns {{browserKey, attachments:[{profileId, alias, label, dir, since, isDefault}],
 *              children:[{handle, since}], defaultId, fingerprint, handles:[…]}}
 */
function attachmentsFor({ leases = [], profiles = [], browserKey, pin = null, children = [] } = {}) {
  const bk = String(browserKey || '');
  // takeover C3: the managed EPHEMERAL browser's lease is not an attachment —
  // it carries no handle, a bare command still lands on it (`kind:'none'`),
  // and it never counts toward `profile_required`
  const byId = new Map((profiles || []).filter((p) => p && !isEphemeralProfile(p)).map((p) => [p.id, p]));
  const mine = (leases || []).filter((l) => l.browserKey === bk && byId.has(l.profileId))
    .slice().sort((a, b) => (Number(a.since) || 0) - (Number(b.since) || 0));
  const taken = [];
  const attachments = mine.map((l) => {
    const p = byId.get(l.profileId);
    const alias = isAlias(l.alias) ? String(l.alias) : aliasFor(p.label, taken, p.id);
    taken.push(alias);
    return { profileId: p.id, alias, label: p.label, dir: p.dir, since: Number(l.since) || 0, isDefault: false };
  });
  const pinId0 = pin && pin.profileId ? String(pin.profileId) : '';
  // owner ruling A: the pin is this conversation's DEFAULT ATTACHMENT — `pinId` names it when it is a live record (a
  // pin on a profile that is gone names nothing: the dangling-pin half is lane S2's), attached or not yet
  const pinId = pinId0 && byId.has(pinId0) ? pinId0 : '';
  let defaultId = null;
  if (pinId && attachments.some((a) => a.profileId === pinId)) defaultId = pinId;
  else if (attachments.length === 1) defaultId = attachments[0].profileId;
  for (const a of attachments) a.isDefault = a.profileId === defaultId;
  const kids = (children || []).filter((c) => c && parentKeyOf(c.handle) === bk && c.handle !== bk)
    .map((c) => ({ handle: String(c.handle), since: Number(c.since) || 0, ...(c.job ? { job: String(c.job) } : {}) })); // accept-fixes-jobs F10: a job's handle keeps its tag (the strip names the row by the job's name)
  const fingerprint = `${defaultId || '-'}|${attachments.map((a) => a.profileId).sort().join(',')}`;
  const handles = [
    ...attachments.map((a) => ({ handle: a.alias, profileId: a.profileId, label: a.label, isDefault: a.isDefault, kind: 'attachment' })),
    ...kids.map((c) => ({ handle: c.handle, profileId: null, label: 'child (own ephemeral browser)', isDefault: false, kind: 'child' })),
  ];
  return { browserKey: bk, attachments, children: kids, defaultId, fingerprint, handles, pinId: pinId || null };
}
/** The one-line spelling of a handle list, for refusals and answers. */
function handlesText(handles) {
  const list = (handles || []).map((h) => `${h.handle}${h.profileId ? ' (' + h.profileId + ')' : ''}${h.isDefault ? ' [default]' : ''}`);
  return list.length ? list.join(', ') : '(none)';
}

// ── §3.7 handle resolution + the named refusals ───────────────────────────
/**
 * WHICH browser does this command act on. `handle` is the `--profile` value
 * (or `VIBESPACE_BROWSER`), or nothing for a bare command.
 *
 *   ok, kind 'pin'         owner ruling A: a bare command with NO attachment, and this conversation's PIN names a
 *                          profile ⇒ the caller attaches it THROUGH THE KEEPER (joining its running browser — never a
 *                          directory handed to this session, the study's path B) and it becomes the one attachment; an
 *                          attachment the agent made itself is never displaced (the pin's move detaches only the lease
 *                          the pin made — the route's rule)
 *   ok, kind 'none'        no attachment at all ⇒ the session's OWN ephemeral browser (§3.2)
 *   ok, kind 'attachment'  one attachment resolved (the default, or the named one)
 *   ok, kind 'child'       a child handle (its own ephemeral browser, §3.7 / D23)
 *   refused profile_path_refused   `--profile` was a filesystem PATH — the refusal
 *                                  carries the command that turns a path into a handle
 *   refused profile_required       ≥2 attachments and no handle: EVERY handle is
 *                                  listed and the default is marked (the only
 *                                  diagnostic the agent gets); `subagent:true`
 *                                  adds the diagnostic ASIDE and never the reason
 *   refused not_attached           a handle naming a profile this session is not
 *                                  attached to — refused, never silently attached
 *   refused ambiguous              a handle two attachments answer to (label case)
 */
function resolveHandle({ set, handle = '', subagent = false } = {}) {
  const S = set || attachmentsFor({});
  const h = String(handle == null ? '' : handle).trim();
  const handles = S.handles;
  if (h) {
    if (looksLikePath(h)) {
      return { ok: false, code: 'profile_path_refused', handles, error: `--profile takes a registry HANDLE (an alias or a profile id), never a filesystem path — ${JSON.stringify(h)} looks like a path. Register it first: \`vibespace-browser new <label> --adopt ${h}\`, then \`vibespace-browser use <label>\`.` };
    }
    const kid = S.children.find((c) => c.handle === h);
    if (kid) return { ok: true, kind: 'child', handle: kid.handle, child: kid, handles };
    const hits = S.attachments.filter((a) => a.alias === h || a.profileId === h || String(a.label || '').toLowerCase() === h.toLowerCase());
    if (hits.length === 1) return { ok: true, kind: 'attachment', handle: hits[0].alias, attachment: hits[0], handles };
    if (hits.length > 1) return { ok: false, code: 'ambiguous', handles, error: `${JSON.stringify(h)} names ${hits.length} attachments (${hits.map((a) => a.alias).join(', ')}) — use the alias or the id` };
    return { ok: false, code: 'not_attached', handles, error: `this session is not attached to ${JSON.stringify(h)} — attach first: \`vibespace-browser use ${h}\` (attached: ${handlesText(handles)})` };
  }
  if (!S.attachments.length && S.pinId) return { ok: true, kind: 'pin', profileId: S.pinId, handle: null, handles };
  if (!S.attachments.length) return { ok: true, kind: 'none', handle: null, handles };
  if (S.attachments.length === 1) return { ok: true, kind: 'attachment', handle: S.attachments[0].alias, attachment: S.attachments[0], handles };
  const d = S.attachments.find((a) => a.isDefault);
  const aside = subagent ? ' (a sub-agent seems to be running in this session right now — a sub-agent gets its own browser with `vibespace-browser new-child`, or is handed one of these handles by its parent)' : '';
  return {
    ok: false, code: 'profile_required', handles, default: d ? d.alias : null,
    error: `this session holds ${S.attachments.length} browsers — name one with --profile <handle> (or export VIBESPACE_BROWSER=<handle>): ${handlesText(handles)}${d ? '' : '; no default is set (`vibespace-browser pin <handle>` sets one)'}${aside}`,
  };
}
/** §3.8 layer ①: the typed one-time refusal when the set's fingerprint moved
 *  since this session was last told. `was`/`now` are attachment-set views. */
function profileChangedRefusal({ was, now } = {}) {
  const d = (S) => (S && S.attachments ? (S.attachments.find((a) => a.isDefault) || null) : null);
  const spell = (S) => (S ? `${d(S) ? d(S).alias + ' [default]' : 'no default'} of ${S.attachments.length ? S.attachments.map((a) => a.alias).join(', ') : '(none)'}` : 'unknown');
  return {
    ok: false, code: 'profile_changed',
    was: was ? { default: d(was) ? d(was).alias : null, handles: was.handles } : null,
    now: { default: d(now) ? d(now).alias : null, handles: now ? now.handles : [] },
    handles: now ? now.handles : [],
    error: `this session's browser attachments changed since your last command (was: ${spell(was)}; now: ${spell(now)}) — this command did NOT run; re-issue it${now && now.attachments.length > 1 ? ' with --profile <handle>' : ''} and the new default applies from here on`,
  };
}
/** §3.8 layer ②: the free notice that rides the user's next message. */
function profileChangeNotice({ was = '', now = '', at = 0, by = 'user', handles = [], archived = null } = {}) {   // row B-96a4: `archived` = the Task Group whose archive ended the hold, by its belted name
  return { kind: 'browser-profile', was: was || null, now: now || null, at: Number(at) || 0, by, ...(archived ? { archived: String(archived) } : {}), handles: Array.isArray(handles) ? handles.map((h) => (typeof h === 'string' ? h : h.handle)) : [] };
}
/** lane browser-display-holders (the owner 2026-10-25): THE CONVERSATIONS HOLDING a profile — one row per conversation
 *  (a lease's session, else its key), never the person's own browsing row (`human`). A browser display's `holders` is
 *  this count; the person's stop of that display tells each of them once. → [{ sessionId, browserKey }] */
function attachedHolders(leases) {
  const seen = new Set(), out = [];
  for (const l of Array.isArray(leases) ? leases : []) {
    if (!l || l.human || !l.browserKey) continue;
    const who = l.sessionId || l.browserKey;
    if (seen.has(who)) continue;
    seen.add(who); out.push({ sessionId: l.sessionId || null, browserKey: l.browserKey });
  }
  return out;
}
/** lane browser-display-holders: the free notice a HOLDING conversation gets when the person stops the browser's display
 *  window (its Stop, a second ✕, the Desktop list's Close) — a `browser-profile` notice naming the event. */
function userStoppedNotice({ label = '', profileId = null, at = 0 } = {}) {
  return { kind: 'browser-profile', event: 'user-stopped', was: label || null, now: null, profileId: profileId || null, at: Number(at) || 0, by: 'user', handles: [] };
}
function renderProfileChangeNotice(n) {
  if (n.event === 'user-stopped') { // lane browser-display-holders: a person's stop, never a crash — the next command starts it
    return '<system-reminder>\n'
      + `the person stopped the browser "${n.was || 'agent browser'}" (its display window's Stop) — every tab of it is gone; your next \`vibespace-browser\` command starts it again (a new browser: open your page again).\n`
      + '</system-reminder>';
  }
  const was = n.was || 'ephemeral (no profile)';
  const now = n.now || 'ephemeral (no profile)';
  const list = n.handles && n.handles.length ? ` Attached now: ${n.handles.join(', ')}.` : '';
  return '<system-reminder>\n'
    + `browser profile changed: ${was} → ${now} (${n.archived ? `the Task Group "${n.archived}" is archived` : `by ${n.by || 'user'}`}).${list}\n`
    + 'Your next `vibespace-browser` command lands on the NEW default after being refused once with profile_changed so you notice. `vibespace-browser status` shows the current set.\n'
    + '</system-reminder>';
}

// ── §3.7 the audit line ───────────────────────────────────────────────────
/** `{at, sessionId, browserKey, profileId, verb, ok}` and NOTHING else — a
 *  `fill`'s content is never recorded, only the verb (§3.7: this is an audit
 *  of who used a live credential, not telemetry). */
function auditVerbOf(argv) {
  const a = (Array.isArray(argv) ? argv : []).map((x) => String(x)).filter((x) => !x.startsWith('-'));
  return (a[0] || '').slice(0, 32) || null;
}
function auditLine({ at = 0, sessionId = null, browserKey = null, profileId = null, verb = null, ok = true, peer = null, conversation = null, count = null, shown = null } = {}) {   // row B-a64a: + a count (the events a paused channel did not forward) and apart what the person's own view let through
  return JSON.stringify({ at: Number(at) || 0, sessionId: sessionId == null ? null : String(sessionId), browserKey: browserKey == null ? null : String(browserKey), profileId: profileId == null ? null : String(profileId), verb: verb == null ? null : String(verb).slice(0, 32), ok: !!ok, ...(peer ? { peer: String(peer).slice(0, 16), conversation: conversation == null ? null : String(conversation).slice(0, 200) } : {}), ...(Number.isSafeInteger(count) && count >= 0 ? { count } : {}), ...(Number.isSafeInteger(shown) && shown >= 0 ? { shown } : {}) });   // row B-98ea lane A: a linked holder's line names its link and the key its VibeSpace states
}

// ── §3.8 layer ① bookkeeping: what a session was LAST TOLD ────────────────
/** The memory a one-time refusal needs: the fingerprint, and the words to
 *  spell "was" (aliases + which one was the default). Stored per browserKey
 *  in the registry's `told`. */
function toldView(set, at = 0) {
  const S = set || attachmentsFor({});
  return {
    fingerprint: S.fingerprint,
    attachments: S.attachments.map((a) => ({ profileId: a.profileId, alias: a.alias, label: a.label, isDefault: a.isDefault })),
    handles: S.handles.map((h) => ({ ...h })),
    at: Number(at) || 0,
  };
}
/**
 * Does THIS command get the one-time `profile_changed` refusal? `told` is the
 * view recorded when the session was last told (null = never: its first
 * command is told now and never refused — there is nothing it could have
 * believed instead). Same fingerprint ⇒ nothing to say. The caller records
 * `toldView(set)` in BOTH outcomes, so the refusal speaks exactly once per
 * change and never once per command.
 */
function blindnessVerdict({ told, set } = {}) {
  const S = set || attachmentsFor({});
  if (!told || typeof told !== 'object' || !told.fingerprint) return null;
  if (told.fingerprint === S.fingerprint) return null;
  return profileChangedRefusal({ was: { attachments: told.attachments || [], handles: told.handles || [] }, now: S });
}
/** The lowest child suffix not yet minted under a parent (1-based). */
function nextChildN(children, parentKey) {
  const used = new Set(Object.keys(children || {}).filter((k) => parentKeyOf(k) === parentKey && isChildKey(k)).map((k) => Number(k.slice(k.indexOf('.') + 1))));
  let n = 1; while (used.has(n)) n++;
  return n;
}
/**
 * A child's OWN ephemeral browser (§3.7 / D23): its own session AND its own
 * daemon, named by the child key. The sub-agent inherits the parent's
 * environment (VibeSpace spawns no sub-agent), so this is what it exports in
 * its own tool call. `unset` names the parent variables that would put the
 * child INSIDE the parent's browser: on the per-session-directory rung (C)
 * the inherited `AGENT_BROWSER_PROFILE` symlink is the parent's scratch dir,
 * and two daemons on one dir die on SingletonLock (P0's measured reject).
 *
 * RUNG D IS NOT EXEMPT (2026-09-21, the verifier's finding): the inherited
 * `AGENT_BROWSER_CONFIG` is the parent's generated config, and once the
 * parent is PINNED that file names the pinned directory — a second namespace
 * resolving the SAME user-data-dir is the SingletonLock shape again (or, with
 * the parent's browser stopped, the child silently browsing in the parent's
 * cookie jar). So on rung D the child gets a config of its OWN
 * (`childConfigPath`, written by browser-env from the parent's with `profile`
 * deleted and the fence kept); when none could be written, a parent config
 * that NAMES a profile is unset (the child falls to the CLI's own defaults —
 * never the parent's directory), and one that names none is safe to inherit
 * (each daemon then gets the CLI's own ephemeral dir). `why` says which.
 */
function childEnvFor({ childKey, parentVariant = null, childConfigPath = null, parentNamesProfile = null } = {}) {
  if (!isChildKey(childKey)) return { pairs: [], unset: [], why: null };
  const pairs = [`AGENT_BROWSER_SESSION=${sessionNameFor(childKey)}`, `AGENT_BROWSER_NAMESPACE=${sessionNameFor(childKey)}`, `VIBESPACE_BROWSER=${childKey}`];
  const v = String(parentVariant || '');
  if (v === VARIANTS.C) return { pairs, unset: ['AGENT_BROWSER_PROFILE'], why: 'rung C: the inherited profile symlink is the parent\'s scratch dir' };
  if (v === VARIANTS.D) {
    if (typeof childConfigPath === 'string' && childConfigPath) return { pairs: [...pairs, `AGENT_BROWSER_CONFIG=${childConfigPath}`], unset: [], why: 'rung D: the child browses on its own generated config (no profile, the fence kept)' };
    if (parentNamesProfile === true) return { pairs, unset: ['AGENT_BROWSER_CONFIG'], why: 'rung D: no child config could be written and the parent\'s names a pinned directory — unset, never the parent\'s dir' };
    return { pairs, unset: [], why: 'rung D: the inherited config names no profile — safe to share (each daemon gets its own ephemeral dir)' };
  }
  return { pairs, unset: [], why: null };
}

/** takeover C3: the FULL pair list a child handle's browser runs under — the
 *  parent's spawn pairs, minus what `childEnvFor` unsets, overridden by the
 *  child's own — i.e. exactly the environment the CLI composes for a child
 *  command, so the keeper starts and probes the SAME daemon. */
function childPairsOver(parentPairs, child) {
  const drop = new Set((child && child.unset) || []);
  const out = new Map();
  for (const s of Array.isArray(parentPairs) ? parentPairs : []) { const i = String(s).indexOf('='); if (i > 0 && !drop.has(s.slice(0, i))) out.set(s.slice(0, i), s); }
  for (const s of (child && child.pairs) || []) { const i = String(s).indexOf('='); if (i > 0) out.set(s.slice(0, i), s); }
  return [...out.values()].filter((s) => /^AGENT_BROWSER_[A-Z_]+=/.test(s));
}

/** An absolute path with `.`/`..`/empty segments folded — the PURE module
 *  imports nothing, so path.resolve is spelled here (a `..` inside an adoptable
 *  root must not walk out of it). */
function normAbsPath(p) {
  const out = [];
  for (const seg of String(p || '').split('/')) { if (!seg || seg === '.') continue; if (seg === '..') { out.pop(); continue; } out.push(seg); }
  return '/' + out.join('/');
}
/**
 * May THIS session register `dir` as a profile it owns (`new --adopt <dir>`)?
 * (2026-09-21, the verifier's finding: ANY existing directory — the user's own
 * Chrome profile, the legacy shared jar — could be registered as session-owned,
 * handed to the agent's env and idle-managed by the keeper.) Adoptable = strictly
 * inside `~/.agent-browser/` or `data/browser-profiles/` (rung C's scratch
 * dirs); the legacy `~/.agent-browser/default-profile` is the migration's
 * "Shared (legacy)" record, never a session's; a directory another owner already
 * registered is theirs (`use` it by handle); one THIS session already owns is
 * idempotent. Every refusal is typed and carries the remedy.
 *
 * THE REAL PATH IS JUDGED (lane browser-resume verify F1): a symlink under ~/.agent-browser/ pointing at another
 * conversation's kept directory passed the lexical prefix test and registered that conversation's logins as a profile
 * every conversation may use. The route hands `realDir` (the realpath of the EXISTING directory; null = it does not
 * exist / cannot be resolved) and the roots' own realpaths (`realHomeDir` / `realDataDir`); every rule is judged on
 * the spelling AND on the real path (either spelling of a root counts), and the answer's `dir` is the CANONICAL path —
 * what the keeper registers, so every later "is this directory a profile's" compare sees one identity. `realDir`
 * undefined = a caller with no filesystem (the lexical rules alone — never the route).
 */
function adoptDirVerdict({ dir, realDir, homeDir = null, dataDir = null, realHomeDir = null, realDataDir = null, existing = null, browserKey = null } = {}) {
  const raw = typeof dir === 'string' ? dir : '';
  if (!raw || !raw.startsWith('/')) return { ok: false, code: 'adopt_failed', error: 'adopt needs an absolute directory path' };
  const d = normAbsPath(raw);
  const uniq = (xs) => [...new Set(xs.filter((x) => typeof x === 'string' && x.startsWith('/')).map(normAbsPath))];
  const homes = uniq([homeDir, realHomeDir]), datas = uniq([dataDir, realDataDir]);
  const roots = [...homes.map((h) => h + '/.agent-browser'), ...datas.map((x) => x + '/browser-profiles')];
  if (!roots.length) return { ok: false, code: 'adopt_failed', error: 'no adoptable roots are configured on this instance' };
  // owner ruling A: THIS conversation's own adopt (it is the record's creator, or the one it is kept to) is idempotent; a
  // directory registered by anybody else is theirs — attach it by handle (it is usable by every conversation unless the
  // user kept it to one)
  const bk = browserKey ? parentKeyOf(String(browserKey)) : '';
  /** One spelling judged against every root spelling → a refusal or null. `said` names the path in the words. */
  const refusalFor = (x, said) => {
    if (!roots.some((r) => x.startsWith(r + '/'))) return { ok: false, code: 'adopt_outside_roots', error: `${said} is outside the adoptable roots (${roots.join(', ')}) — a profile a session owns lives under ~/.agent-browser/; a browser directory of the user's own is theirs to keep, never a session's to register` };
    if (homes.some((h) => x === h + '/.agent-browser/default-profile')) return { ok: false, code: 'adopt_legacy_refused', error: `${said} is the legacy shared profile — the migration's "Shared (legacy)" record, never a session's; \`vibespace-browser use "Shared (legacy)"\` attaches it` };
    // lane browser-resume (§3.9): `data/browser-profiles/<key>` is the KEPT browser of the conversation that key names —
    // its logins. Another conversation never registers it (a session's own is adopted through the user's adopt route)
    for (const dr of datas) {
      const pr = dr + '/browser-profiles/';
      const seg = x.startsWith(pr) ? x.slice(pr.length).split('/')[0] : '';
      if (isBrowserKey(parentKeyOf(seg)) && parentKeyOf(seg) !== bk) return { ok: false, code: 'adopt_not_yours', error: `${said} is another conversation's own kept browser — never a profile of yours to register; \`vibespace-browser new <label>\` makes one of your own` };
    }
    return null;
  };
  const lex = refusalFor(d, raw);
  if (lex) return lex;
  let canon = d;
  if (realDir !== undefined) {
    if (typeof realDir !== 'string' || !realDir.startsWith('/')) return { ok: false, code: 'adopt_failed', error: `${raw} does not exist (or cannot be resolved) — adopt registers a directory that is already there` };
    canon = normAbsPath(realDir);
    if (canon !== d) { const real = refusalFor(canon, `${raw} (it resolves to ${canon})`); if (real) return real; }
  }
  const mine = !!(existing && bk && ((existing.owner && existing.owner.kind === 'session' && existing.owner.id === bk) || existing.createdBy === bk));
  if (existing && !mine) return { ok: false, code: 'adopt_registered', error: `${raw} is already registered as "${existing.label}" (${existing.id}) — \`vibespace-browser use ${existing.id}\` attaches it; it is not yours to adopt again` };
  return { ok: true, code: null, error: null, dir: canon };
}

// ── D1: the version floor ──────────────────────────────────────────────────
/**
 * 0.34.0 brought the persistent session→tab binding (`--pin-tab`) that makes
 * "several sessions, one shared profile" safe; 0.35.2 the reverse-proxy origin
 * hardening; 0.37.0 recording. D1's ruling is to pin 0.37.1 and CHECK the floor
 * at runtime rather than assume it.
 *
 * The floor gates the SHARED-PROFILE half only. P0's own isolation (four env
 * vars) works on the installed 0.32.0 — measured end to end — so a too-old
 * binary must degrade by capability with one honest notice, never crash and
 * never go quiet.
 */
const FLOOR_VERSION = VERBS.AGENT_BROWSER_CLI.floor; // the one version row (src/browser-verbs.js)

/** Numeric-segment compare. Returns -1/0/1; an unparseable version is `null`
 *  and a null is NEVER treated as "old enough" by the callers below. */
function cmpVersion(a, b) {
  const pa = parseVersion(a), pb = parseVersion(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i++) { if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1; }
  return 0;
}
function parseVersion(v) {
  const m = String(v || '').match(/(\d+)\.(\d+)\.(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/**
 * Three outcomes, each with a name, because "we could not tell" is not "too
 * old" and neither is "not installed":
 *
 *   ok          — at or above the floor; the shared-profile half is available
 *   too-old     — installed and below the floor; ONE notice, capability off
 *   absent      — no binary; say nothing (an agent that never browses should
 *                 not be nagged about a tool it does not use)
 *   unknown     — a binary that would not state its version (or one never
 *                 asked yet); treated like too-old for CAPABILITY (fail closed
 *                 on the feature) but NOT YET KNOWN for the notice (B-0b8c):
 *                 `settled` only once the owner's probe ladder is exhausted —
 *                 one failed probe never decides for ever
 */
function floorVerdict(installed, floor = FLOOR_VERSION, probe = null) {
  // `null` = THERE IS NO BINARY. `''` = there is one and it would not state a
  // version — a different fact, and only one of them deserves a sentence, so
  // they may not collapse into the same answer. B-0b8c: `undefined` = NEVER
  // ASKED — not yet known (it read 'absent', a fact nobody had measured).
  if (installed === undefined) return { state: 'unknown', installed: null, floor, sharedProfiles: false, settled: false };
  if (installed === null) return { state: 'absent', installed: null, floor, sharedProfiles: false };
  const c = installed === '' ? null : cmpVersion(installed, floor);
  if (c === null) {
    // B-0b8c: the probe's STATE rides the verdict — `settled` (the ladder is exhausted: the notice may be filed), the tries,
    // why the last one gave no version and the span they covered; without a probe (a one-shot reader) it never settles
    const p = probe && typeof probe === 'object' && probe.ok === false ? probe : null;
    return { state: 'unknown', installed: String(installed), floor, sharedProfiles: false, settled: !!(p && p.exhausted),
      ...(p ? { attempts: Number(p.attempts) || 1, why: p.why || null, spanMs: Math.max(0, Number(p.at) - Number(p.since)) || 0 } : {}) };
  }
  if (c < 0) return { state: 'too-old', installed: String(installed), floor, sharedProfiles: false };
  return { state: 'ok', installed: String(installed), floor, sharedProfiles: true };
}

/** The user-facing sentence, so the suite asserts the SENTENCE and the notice
 *  channel cannot drift from the verdict. Returns null when there is nothing
 *  honest to say. */
function floorNotice(v) {
  if (!v || v.state === 'ok' || v.state === 'absent') return null;
  if (v.state === 'too-old') {
    return `Your agent-browser is too old for shared profiles — ${v.installed} is installed, ${v.floor} or newer is needed. `
      + `Per-session isolation is on and working; profiles several sessions can share stay off until you upgrade (npm install -g agent-browser@${v.floor}).`;
  }
  // B-0b8c: 'unknown' is NOT YET KNOWN until the owner's ladder is exhausted — nothing is said while it still asks
  if (!v.settled) return null;
  const n = Number(v.attempts) || 1;
  return `Could not read the agent-browser version after ${n} ${n === 1 ? 'try' : 'tries'} over ${probeSpanWords(v.spanMs)}${v.why ? ` (${v.why})` : ''}: shared profiles stay off until it answers. `
    + `Per-session isolation is on and working; \`npm ls -g agent-browser\` shows what is installed.`;
}
/** B-0b8c: the span a probe ladder covered, in words ("8 seconds", "14 minutes"). */
function probeSpanWords(ms) {
  const s = Math.max(1, Math.round((Number(ms) || 0) / 1000));
  if (s < 90) return `${s} second${s === 1 ? '' : 's'}`;
  const m = Math.round(s / 60);
  return `${m} minute${m === 1 ? '' : 's'}`;
}
/** B-0b8c: the For-you notice's detail (the settled 'unknown' — `floorNotice` is its text): when it asked, how long each
 *  try waited, what Check again does, and that the notice withdraws itself. `retryMs` / `timeoutMs` = the ladder's. */
function floorNoticeDetail(v, { retryMs = [], timeoutMs = 0 } = {}) {
  if (!v || v.state !== 'unknown' || !v.settled) return null;
  const w = (ms) => (ms < 1000 ? `${ms} ms` : ms < 60e3 ? `${Math.round(ms / 1000)} s` : `${Math.round(ms / 60e3)} min`);
  const rungs = (retryMs || []).map(w);
  const asked = rungs.length ? `VibeSpace asked, then asked again ${rungs.length > 1 ? rungs.slice(0, -1).join(', ') + ' and ' + rungs[rungs.length - 1] : rungs[0]} after each miss` : 'VibeSpace asked once';
  return `${asked}${timeoutMs > 0 ? `, each time waiting up to ${w(timeoutMs)} for an answer` : ''}. `
    + 'Each conversation\'s own browser keeps working meanwhile; only profiles several conversations share wait for the answer. '
    + 'Check again asks once more now — this notice goes away by itself the moment the version reads.';
}

module.exports = {
  maskSignIns,   // r9966 (iii): the hub masks a device's words again with it
  HELD_AGENT_WORDS, HELD_AGENT_WORDS_REMOTE, HELD_AGENT_WORDS_TAKE, withoutOtherComputer, heldRefusalText, unsettledPairedText, HUB_DOUBT_TEXT, HUB_DOUBT_DETAIL, hubDoubtItem,   // row B-456e U1
  sessionCloseKey, attachWaitVerdict, // lane jobs-browser-f11-race: a holder's session close, then its next attach — one sequence
  desktopAppNewVerdict, DESKTOP_APP_DOOR, NOT_YET_FLAGS, // lane e2a (§E2): the desktop-app rung's door
  sessionNameFor, mintBrowserKey, isBrowserKey, BROWSER_KEY_RE,
  browserKeyFor, LATE_KEY_WHYS, lateKeyVerdict, lateKeyRefusal, lateDefaultPin, isPinWitness, isEmptyPinWitness, witnessCap, // B-f7ab: the late key (first use); r2: the witnessed default (a PREFERENCE — the list admits)
  VARIANTS, REJECTED_VARIANTS, ISOLATED_VARIANTS, isolatedVariant, variantLadder, fencedRungReason, configNamesProfile,
  driverFailText, SOCKET_PATH_MAX, SOCKET_DIR_BASE, socketTailFor, KEEPER_SOCKET_NAMES, socketRootRefusal, SUN_PATH_LIMIT, CHROME_SINGLETON_TAIL, BROWSER_TMP_SHORT_BASE, browserTmpDir, launchFatalOf, START_BOUND_MS, START_TIMED_OUT, START_NO_ANSWER, startUnreadyOf, startSentence, configRefusalOf, utf8Bytes, socketTailBytes, socketRootFor, socketDirBaseOf, socketDirDecision,
  USER_CONFIG_REL, PROJECT_CONFIG_NAME, layerProjectConfig,
  DEFAULT_IDLE_TIMEOUT_MS, idleTimeoutMs, DEFAULT_UNUSED_STOP_HOURS, unusedStopMs, childUrlKey,
  browserEnvFor,
  REMOTE_SCRATCH_DIR_SH, REMOTE_SCRATCH_STALE_DAYS, TOP_LEVEL_PROFILE_AWK, remoteBrowserPrelude,
  PIN_APPLIES_FROM, pinResolution, generatedConfig, generatedConfigParts,
  EPHEMERAL_DENY, deniedKeys, configFence, pinFenceConflict,
  PIN_ORIGINS, P0_PIN_ORIGINS, pinPick, pinForCreate, pinApplyNotice,
  FLOOR_VERSION, cmpVersion, parseVersion, floorVerdict, floorNotice, floorNoticeDetail, // B-0b8c: + the settled-unknown notice's detail
  // P1 (§3.3–§3.5): the registry, the lease and the keeper's verdicts
  PROFILE_ID_RE, mintProfileId, isProfileId, profileDirName, PROVIDERS, OWNER_KINDS, LABEL_MAX, cleanLabel,
  forDisk, withoutExit, EXIT_VIA_WORD, normalizeProxy, proxyPublicView, proxyParts, proxyLoginName, parseProxyLoginName, normalizeProxyCredential, proxyLaunchVerdict, normalizeExitVia, exitViaFits, EXIT_REACHES, isCloudProfile, PROXY_CLOUD_WHY, proxyRoadOf, profileProxyVerdict, PROXY_SCHEMES, PROXY_LOGIN_RE, validateProfileInput, newProfileRecord, normalizeRegistry, normalizeLoginFenceState, findProfile, publicProfileView,
  SHARING_VALUES, sharingVerdict, isMediatedProfile, isEphemeralProfile, ephemeralLabel, holderRows, ephemeralPairsVerdict, pairsIdleMs, ephemeralDirOf, mayAttach, peerFactsOf, leasePeerOf, CHILD_KEY_RE, isChildKey, parentKeyOf, findLease, decideAttach, decideDetach, leasesOf, keyCarried,
  LEASE_DROP_GRACE_MS, reconcileLeases,
  LIVE_BROWSER_STATES, isLiveBrowser, browserIdle, ceilingVerdict,
  // MULTIVIEW D4 / B-325a: the per-conversation cap + the release after the turn
  CONVERSATION_CAP_DEFAULT, CONVERSATION_CAP_MIN, CONVERSATION_CAP_MAX, clampConversationCap, conversationCapFor, conversationCapVerdict, DEFAULT_IDLE_RELEASE_MS, idleReleaseMs, idleReleaseVerdict, stopVerdict, STOP_DOOR, newestCarrierOf,
  pidVerdict, adoptVerdict, attachedEnvFor, isLoopbackCdpUrl,
  pidLiveness, userDataDirsOf, sameDir, profileLockVerdict, profileLockedRefusal, // lane H verify r2: liveness vs signalling, the orphaned-browser lock
  launchHostsOf, withLaunchHost, renamedFromFact, RENAMED_SHOWN_MS, cleanHost, HOST_MAX, // lane profile-lock-roll: the launch-host lineage, the takeover a profile shows for a day
  LOCK_LADDER, lockVerdict, endedOrphanLockVerdict, afterLaunchVerdict, // verify r3 (T1): THE ONE ordered verdict over a profile's lock (five steps, one function)
  rememberDirHosts, dirHostsOf, DIR_HOSTS_MAX, dirHostsEvicted, rekeyDirHosts, LINEAGE_MARKER, isLineageToken, // verify r4 (S26b): the lineage per DIRECTORY, outliving a retired record; r5: keyed by identity, the evictions handed back; r6: the directory's own marker is the witness (the inode is an r5-era fallback)
  lineageVerdict, legacyLockWitness, dedupeDirHostsByToken, dirHostsDeduped, // verify r7: one token ⇒ ONE directory (the bearer tells a restore from a copy), the .199 record's own browser pid as the upgrade's witness, one token ⇒ one entry at load
  parseDevToolsActivePort, cdpEndpointOf, // verify r8: the second legacy witness — the record's cdpUrl vs the directory's DevToolsActivePort (what a .199 boot on the new pod leaves)
  keeperMarksOf, keeperMarkArg, withKeeperMark, launchTail, launchedByCli, hubMarkArg, hubMarksOf, HUB_SWITCH_ID_RE, // row B-456e U3: the hub's switch (maker + its one parser) // lane H verify r4: the keeper's launch mark (ownership by cmdline, never by directory)
  AUTOMATION_FLAG, automationFlagVerdict, withAutomationFlag, // lane browser-propose: the one launch flag that stops Chromium announcing automation
  HEAL_BUDGET, HEAL_WINDOW_MS, HEAL_DAY_BUDGET, HEAL_DAY_MS, HEAL_RETRY_MS, HEAL_FRESH_AT, healLedger, healBudgetVerdict, rejudgeVerdict, freshDaemonDue, unstableText, unstableNotice, // lane H verify r5: the heal ledger + budget
  HEAL_FAIL_BUDGET, HEAL_FAIL_SPAN_MS, failedAskVerdict, // lane H verify r6: a failed relaunch ask is not a relaunch — its own streak + cap
  // P4 (§7.1–§7.3): provider rows + capability gating, the §7.2.1 egress record, the cdp env pair
  DEFAULT_PROVIDER, CLOUD_PROVIDERS, CLOUD_UNWIRED, providerRow, providerIds, providerControl, capabilityRefusal, providerRows,

  isCdpPair, forwardedCdpUrl, cdpPortOf,
  parseEgressAllowlist, egressVerdict,
  // P1 second half (§3.7/§3.8): the attachment set, handles, the two refusals, the audit line
  ALIAS_RE, aliasFor, isAlias, childHandleFor, looksLikePath, attachmentsFor, handlesText, resolveHandle,
  profileChangedRefusal, profileChangeNotice, renderProfileChangeNotice, auditVerbOf, auditLine,
  attachedHolders, userStoppedNotice, // lane browser-display-holders: who holds a profile's display; a person's stop told once to each
  toldView, blindnessVerdict, nextChildN, childEnvFor, childPairsOver, adoptDirVerdict, normAbsPath,
  // OWNER RULING A (2026-09-26): who may use a profile (one field), one browser per profile, one driver at a time, the cap
  SCOPES, scopeOf, notOwnerRefusal, migrateScopeAll, joinOrLaunch,
  // "Who can use it" is a LIST (2026-09-27): the ONE reader, the admission's words, the agent's view, the whole-list rule,
  // the write's verdicts, the pick that writes the list, the migration
  AGENT_VIEW_ROWS, WHO_KINDS, whoRowAs: WR.whoRowAs /* 主开发 r7813: THE ONE MAP, re-exported beside the kinds */, WHO_MAX, whoRow, normalizeWho, whoMayUse, useDigestOf, groupsUnreadableRefusal, UNREAD_BOUND_MS, UNREAD_BOUND_CODE, pastUnreadBound, unreadBoundRefusal, agentUseOf, agentProfileView,
  remoteSessionRefusal, ownRow, agentLeaseRow, agentDigestView, // identity verify r2 (2026-09-28): a remote session never uses a profile; the agent's digest
  freshBrowserKey, FRESH_KEY_TRIES, // identity verify r4 (2026-09-28): the fresh-key rule — a key the store still names is never minted again
  agentBrowserView, agentAnswerView, echoesOf, BELT_EXCEPTIONS, MASKED_KEY, MASKED_ID, KEY_IN_TEXT_RE, BELT_MAX_DEPTH, // identity verify r3 (2026-09-28): the browser record's view + THE SERVER BELT every agent answer passes
  useStamp, useBaseVerdict, useShapeVerdict, usePatchVerdict, refusalSays, rowWithConversation, rowWithEntry, rowForCreate, ownerForWrite, migrateWhoList,
  useOfRows, whoOfEntry, grantRowOf, judgedRowsOf, exceptEntryOf, exceptedRefusal, isUseKey,   // lane grants-unify; exceptEntryOf: unit what-it-may-use
  ownsLiveBrowser, conversationOwnCount, ephemeralHolderRefusal,
};
